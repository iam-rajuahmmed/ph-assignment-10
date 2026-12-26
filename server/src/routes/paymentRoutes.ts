import { Router, Request, Response } from 'express';
import express from 'express';
import mongoose from 'mongoose';
import Stripe from 'stripe';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { CollectionRequest } from '../models/CollectionRequest';
import { Payment } from '../models/Payment';
import { AppError } from '../middleware/errorHandler';
import { createNotification, notifyAllAdmins } from '../utils/notifications';

const router = Router();

function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key.startsWith('sk_test_your_')) {
    throw new AppError(
      'Stripe payment gateway is not configured on the server (missing STRIPE_SECRET_KEY).',
      503
    );
  }
  return new Stripe(key);
}

const createSessionSchema = z.object({
  requestId: z.string().min(1, 'Request ID is required'),
});

const verifySessionSchema = z.object({
  sessionId: z.string().min(1, 'Stripe session ID is required'),
});

// Helper: idempotently finalize a verified paid Stripe session
async function finalizeVerifiedStripeSession(session: Stripe.Checkout.Session) {
  const requestId = session.metadata?.requestId;
  const customerId = session.metadata?.customerId;

  if (!requestId || !mongoose.Types.ObjectId.isValid(requestId)) {
    throw new AppError('Invalid payment session metadata.', 400);
  }

  if (session.payment_status !== 'paid') {
    throw new AppError('Payment has not been completed with Stripe yet.', 400);
  }

  const request = await CollectionRequest.findById(requestId);
  if (!request) {
    throw new AppError('Associated collection request not found.', 404);
  }

  if (customerId && request.customerId !== customerId) {
    throw new AppError('Payment session customer mismatch.', 403);
  }

  const expectedAmountCents = Math.round((request.finalTotalFee || 0) * 100);
  if (session.amount_total !== null && Math.abs(session.amount_total - expectedAmountCents) > 1) {
    throw new AppError('Verified payment amount does not match final collection fee.', 400);
  }

  const txId =
    typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.payment_intent?.id || session.id;

  // Idempotency check: prevent duplicate transaction processing
  const existingPaidPayment = await Payment.findOne({
    $or: [{ transactionId: txId }, { requestId: request._id, status: 'PAID' }],
  });

  if (existingPaidPayment) {
    if (request.paymentStatus !== 'PAID' || request.status === 'AWAITING_PAYMENT') {
      request.paymentStatus = 'PAID';
      if (request.status === 'AWAITING_PAYMENT') {
        request.status = 'PAID';
      }
      await request.save();
    }
    return { payment: existingPaidPayment, request, alreadyProcessed: true };
  }

  const paidAmount = Number(((session.amount_total || expectedAmountCents) / 100).toFixed(2));
  const now = new Date();

  const payment = await Payment.findOneAndUpdate(
    { stripeSessionId: session.id },
    {
      $set: {
        requestId: request._id,
        requestNumber: request.requestNumber,
        customerId: request.customerId,
        customerEmail: request.customerEmail,
        transactionId: txId,
        stripeSessionId: session.id,
        amount: paidAmount,
        currency: session.currency || 'usd',
        paymentMethod: 'Stripe Checkout',
        status: 'PAID',
        paidAt: now,
        gatewayResponse: {
          id: session.id,
          payment_status: session.payment_status,
          amount_total: session.amount_total,
          currency: session.currency,
        },
      },
    },
    { new: true, upsert: true }
  );

  // Atomically update request only if not already PAID
  const updatedRequest = await CollectionRequest.findOneAndUpdate(
    {
      _id: request._id,
      paymentStatus: { $ne: 'PAID' },
    },
    {
      $set: {
        paymentStatus: 'PAID',
        status: 'PAID',
      },
      $push: {
        statusHistory: {
          status: 'PAID',
          note: `Payment of $${paidAmount.toFixed(2)} verified via Stripe (TX: ${txId}).`,
          actorId: request.customerId,
          actorRole: 'customer',
          timestamp: now,
        },
      },
    },
    { new: true }
  );

  const finalRequest = updatedRequest || (await CollectionRequest.findById(request._id))!;

  const notifyPromises: Promise<void>[] = [
    createNotification({
      userId: request.customerId,
      title: 'Payment Verified & Completed',
      message: `Your payment of $${paidAmount.toFixed(2)} for request ${
        request.requestNumber
      } has been verified.`,
      type: 'PAYMENT_COMPLETED',
      relatedRequestId: request._id.toString(),
    }),
    notifyAllAdmins(
      'Collection Payment Received',
      `Customer ${request.customerName} paid $${paidAmount.toFixed(2)} for request ${
        request.requestNumber
      }.`,
      'PAYMENT_COMPLETED',
      request._id.toString()
    ),
  ];

  if (request.assignedOperatorId) {
    notifyPromises.push(
      createNotification({
        userId: request.assignedOperatorId,
        title: 'Payment Confirmed — Ready for Recycling',
        message: `Customer completed payment for request ${request.requestNumber}. You can now record waste sorting and recycling.`,
        type: 'PAYMENT_COMPLETED',
        relatedRequestId: request._id.toString(),
      })
    );
  }

  await Promise.all(notifyPromises);

  return { payment, request: finalRequest, alreadyProcessed: false };
}

// POST /api/payments/create-checkout-session (Customer only)
router.post(
  '/create-checkout-session',
  requireAuth,
  requireRole('customer'),
  async (req: Request, res: Response) => {
    const { requestId } = createSessionSchema.parse(req.body);
    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      throw new AppError('Invalid request ID', 400);
    }

    const request = await CollectionRequest.findOne({
      _id: requestId,
      customerId: req.user!.id,
    });

    if (!request) {
      throw new AppError('Collection request not found.', 404);
    }

    if (request.status !== 'AWAITING_PAYMENT') {
      throw new AppError(
        'Payment is only allowed when the request status is AWAITING_PAYMENT.',
        400
      );
    }

    if (request.paymentStatus === 'PAID') {
      throw new AppError('This collection request has already been paid.', 409);
    }

    const existingPaid = await Payment.exists({
      requestId: request._id,
      status: 'PAID',
    });
    if (existingPaid) {
      throw new AppError('A verified successful payment already exists for this request.', 409);
    }

    if (!request.finalTotalFee || request.finalTotalFee <= 0) {
      throw new AppError('Final collection fee has not been finalized yet.', 400);
    }

    const stripe = getStripeClient();
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = request.items.map(
      (item) => {
        const weight = item.actualWeightKg ?? item.estimatedWeightKg;
        const itemTotalCents = Math.max(50, Math.round(weight * item.unitPrice * 100));
        return {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `${item.categoryName} Waste Collection (${weight} kg)`,
              description: `Request ${request.requestNumber} • $${item.unitPrice.toFixed(
                2
              )}/kg`,
            },
            unit_amount: itemTotalCents,
          },
          quantity: 1,
        };
      }
    );

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: req.user!.email,
      line_items: lineItems,
      metadata: {
        requestId: request._id.toString(),
        requestNumber: request.requestNumber,
        customerId: req.user!.id,
      },
      success_url: `${frontendUrl}/dashboard/payments/success?session_id={CHECKOUT_SESSION_ID}&requestId=${request._id.toString()}`,
      cancel_url: `${frontendUrl}/dashboard/payments/cancel?session_id={CHECKOUT_SESSION_ID}&requestId=${request._id.toString()}`,
    });

    await Payment.create({
      requestId: request._id,
      requestNumber: request.requestNumber,
      customerId: req.user!.id,
      customerEmail: req.user!.email,
      transactionId: session.id,
      stripeSessionId: session.id,
      amount: request.finalTotalFee,
      currency: 'usd',
      paymentMethod: 'Stripe Checkout',
      status: 'PENDING',
    });

    request.paymentStatus = 'PENDING';
    await request.save();

    res.json({
      success: true,
      data: {
        sessionId: session.id,
        url: session.url,
      },
    });
  }
);

// POST /api/payments/verify (Customer only — verifies with Stripe server-side)
router.post(
  '/verify',
  requireAuth,
  requireRole('customer'),
  async (req: Request, res: Response) => {
    const { sessionId } = verifySessionSchema.parse(req.body);
    const stripe = getStripeClient();

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.metadata?.customerId && session.metadata.customerId !== req.user!.id) {
      throw new AppError('You are not authorized to verify this payment session.', 403);
    }

    if (session.payment_status !== 'paid') {
      // Mark pending payment as FAILED if unpaid/expired
      await Payment.findOneAndUpdate(
        { stripeSessionId: session.id, status: 'PENDING' },
        { $set: { status: 'FAILED', gatewayResponse: { payment_status: session.payment_status } } }
      );
      if (session.metadata?.requestId && mongoose.Types.ObjectId.isValid(session.metadata.requestId)) {
        await CollectionRequest.findOneAndUpdate(
          { _id: session.metadata.requestId, paymentStatus: { $ne: 'PAID' } },
          { $set: { paymentStatus: 'FAILED' } }
        );
      }
      throw new AppError(
        'Payment was not completed. You can retry payment from your request details.',
        400
      );
    }

    const result = await finalizeVerifiedStripeSession(session);
    res.json({
      success: true,
      message: result.alreadyProcessed
        ? 'Payment was already verified.'
        : 'Payment verified and recorded successfully.',
      data: result,
    });
  }
);

// POST /api/payments/mark-cancelled (Customer only — records user cancellation so they can retry)
router.post(
  '/mark-cancelled',
  requireAuth,
  requireRole('customer'),
  async (req: Request, res: Response) => {
    const { sessionId, requestId } = req.body as { sessionId?: string; requestId?: string };

    if (sessionId) {
      await Payment.findOneAndUpdate(
        { stripeSessionId: sessionId, customerId: req.user!.id, status: 'PENDING' },
        { $set: { status: 'CANCELLED' } }
      );
    }

    if (requestId && mongoose.Types.ObjectId.isValid(requestId)) {
      await CollectionRequest.findOneAndUpdate(
        {
          _id: requestId,
          customerId: req.user!.id,
          paymentStatus: { $ne: 'PAID' },
        },
        { $set: { paymentStatus: 'FAILED' } }
      );
    }

    res.json({
      success: true,
      message: 'Cancelled payment recorded. You can retry anytime.',
    });
  }
);

// Stripe Webhook handler (mounted with express.raw in index.ts)
export const stripeWebhookHandler = async (req: Request, res: Response): Promise<void> => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !webhookSecret || webhookSecret.startsWith('whsec_your_')) {
    res.status(400).send('Webhook configuration missing');
    return;
  }

  try {
    const stripe = getStripeClient();
    const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status === 'paid') {
        await finalizeVerifiedStripeSession(session);
      }
    } else if (event.type === 'checkout.session.expired') {
      const session = event.data.object as Stripe.Checkout.Session;
      await Payment.findOneAndUpdate(
        { stripeSessionId: session.id, status: 'PENDING' },
        { $set: { status: 'FAILED' } }
      );
    }

    res.json({ received: true });
  } catch (err) {
    console.error('Stripe webhook error:', err);
    res.status(400).send(`Webhook Error: ${err instanceof Error ? err.message : 'Unknown'}`);
  }
};

export default router;
