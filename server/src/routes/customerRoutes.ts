import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { CollectionRequest } from '../models/CollectionRequest';
import { WasteCategory } from '../models/WasteCategory';
import { ServiceArea } from '../models/ServiceArea';
import { Payment } from '../models/Payment';
import { AppError } from '../middleware/errorHandler';
import { createNotification, notifyAllAdmins } from '../utils/notifications';
import { parsePagination } from '../utils/pagination';

const router = Router();

router.use(requireAuth, requireRole('customer'));

const createRequestSchema = z.object({
  areaId: z.string().min(1, 'Service area is required'),
  pickupAddress: z.string().trim().min(5, 'Pickup address is required').max(300),
  preferredDate: z.string().min(1, 'Preferred pickup date is required'),
  preferredTimeSlot: z.string().trim().min(3, 'Preferred time slot is required'),
  instructions: z.string().trim().max(500).optional().default(''),
  items: z
    .array(
      z.object({
        categoryId: z.string().min(1, 'Category ID is required'),
        estimatedWeightKg: z.coerce
          .number()
          .positive('Estimated weight must be greater than 0')
          .max(10000, 'Weight exceeds maximum single-item limit'),
        description: z.string().trim().max(300).optional().default(''),
        wasteImage: z.string().trim().optional().default(''),
      })
    )
    .min(1, 'Select at least one waste category'),
});

const cancelRequestSchema = z.object({
  reason: z.string().trim().max(300).optional().default('Cancelled by customer'),
});

function generateRequestNumber(): string {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const randPart = Math.floor(1000 + Math.random() * 9000);
  return `ECO-${datePart}-${randPart}`;
}

// GET /api/customer/dashboard
router.get('/dashboard', async (req: Request, res: Response) => {
  const customerId = req.user!.id;

  const [statusCounts, wasteAgg, paidAgg, recentRequests] = await Promise.all([
    CollectionRequest.aggregate([
      { $match: { customerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    CollectionRequest.aggregate([
      { $match: { customerId } },
      { $unwind: '$items' },
      {
        $group: {
          _id: null,
          totalActualWeight: { $sum: { $ifNull: ['$items.actualWeightKg', 0] } },
          totalRecycledWeight: { $sum: { $ifNull: ['$items.recyclableWeightKg', 0] } },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { customerId, status: 'PAID' } },
      { $group: { _id: null, totalPaid: { $sum: '$amount' } } },
    ]),
    CollectionRequest.find({ customerId }).sort({ createdAt: -1 }).limit(5),
  ]);

  const statusMap: Record<string, number> = {};
  let totalRequests = 0;
  for (const row of statusCounts) {
    statusMap[row._id] = row.count;
    totalRequests += row.count;
  }

  const pendingRequests =
    (statusMap.REQUESTED || 0) + (statusMap.APPROVED || 0) + (statusMap.AWAITING_PAYMENT || 0);
  const scheduledPickups = statusMap.SCHEDULED || 0;
  const completedCollections = statusMap.COMPLETED || 0;
  const totalWasteCollected = Number((wasteAgg[0]?.totalActualWeight || 0).toFixed(2));
  const totalRecycledWaste = Number((wasteAgg[0]?.totalRecycledWeight || 0).toFixed(2));
  const totalAmountPaid = Number((paidAgg[0]?.totalPaid || 0).toFixed(2));

  res.json({
    success: true,
    data: {
      summary: {
        totalRequests,
        pendingRequests,
        scheduledPickups,
        completedCollections,
        totalWasteCollected,
        totalRecycledWaste,
        totalAmountPaid,
      },
      statusOverview: statusCounts.map((s) => ({ status: s._id, count: s.count })),
      recentRequests,
    },
  });
});

// POST /api/customer/requests
router.post('/requests', async (req: Request, res: Response) => {
  const parsed = createRequestSchema.parse(req.body);

  if (!mongoose.Types.ObjectId.isValid(parsed.areaId)) {
    throw new AppError('Invalid service area ID', 400);
  }

  const area = await ServiceArea.findOne({ _id: parsed.areaId, isActive: true });
  if (!area) {
    throw new AppError('Selected service area is not active or does not exist.', 400);
  }

  const preferredDate = new Date(parsed.preferredDate);
  if (Number.isNaN(preferredDate.getTime())) {
    throw new AppError('Invalid preferred pickup date.', 400);
  }

  const categoryIds = parsed.items.map((i) => i.categoryId);
  const uniqueCategoryIds = [...new Set(categoryIds)];
  if (uniqueCategoryIds.length !== categoryIds.length) {
    throw new AppError('Duplicate waste categories are not allowed in a single request.', 400);
  }

  for (const cid of uniqueCategoryIds) {
    if (!mongoose.Types.ObjectId.isValid(cid)) {
      throw new AppError(`Invalid waste category ID: ${cid}`, 400);
    }
  }

  const categories = await WasteCategory.find({
    _id: { $in: uniqueCategoryIds },
    isActive: true,
  });

  if (categories.length !== uniqueCategoryIds.length) {
    throw new AppError('One or more selected waste categories are inactive or unavailable.', 400);
  }

  const categoryMap = new Map(categories.map((c) => [c._id.toString(), c]));

  let estimatedTotalFee = 0;
  const requestItems = parsed.items.map((item) => {
    const cat = categoryMap.get(item.categoryId)!;
    const lineFee = cat.pricePerKg * item.estimatedWeightKg;
    estimatedTotalFee += lineFee;
    return {
      categoryId: cat._id,
      categoryName: cat.name,
      categoryImage: cat.image,
      unitPrice: cat.pricePerKg,
      estimatedWeightKg: Number(item.estimatedWeightKg.toFixed(2)),
      actualWeightKg: null,
      description: item.description || '',
      wasteImage: item.wasteImage || '',
      recyclableWeightKg: 0,
      nonRecyclableWeightKg: 0,
      processingStatus: 'PENDING' as const,
    };
  });

  estimatedTotalFee = Number(estimatedTotalFee.toFixed(2));

  let requestNumber = generateRequestNumber();
  while (await CollectionRequest.exists({ requestNumber })) {
    requestNumber = generateRequestNumber();
  }

  const created = await CollectionRequest.create({
    requestNumber,
    customerId: req.user!.id,
    customerName: req.user!.name,
    customerEmail: req.user!.email,
    customerPhone: req.user!.phone || '',
    areaId: area._id,
    areaName: area.name,
    city: area.city,
    pickupAddress: parsed.pickupAddress,
    preferredDate,
    preferredTimeSlot: parsed.preferredTimeSlot,
    instructions: parsed.instructions || '',
    items: requestItems,
    estimatedTotalFee,
    finalTotalFee: null,
    status: 'REQUESTED',
    paymentStatus: 'UNPAID',
    statusHistory: [
      {
        status: 'REQUESTED',
        note: 'Collection request submitted by customer.',
        actorId: req.user!.id,
        actorRole: 'customer',
        timestamp: new Date(),
      },
    ],
  });

  await Promise.all([
    notifyAllAdmins(
      'New Waste Collection Request',
      `${req.user!.name} submitted request ${requestNumber} for ${area.name}, ${area.city}.`,
      'REQUEST_CREATED',
      created._id.toString()
    ),
    createNotification({
      userId: req.user!.id,
      title: 'Collection Request Submitted',
      message: `Your request ${requestNumber} has been received and is awaiting admin review.`,
      type: 'REQUEST_CREATED',
      relatedRequestId: created._id.toString(),
    }),
  ]);

  res.status(201).json({
    success: true,
    message: 'Waste collection request submitted successfully.',
    data: created,
  });
});

// GET /api/customer/requests
router.get('/requests', async (req: Request, res: Response) => {
  const customerId = req.user!.id;
  const { search, status } = req.query as Record<string, string>;
  const { page, limit, skip, sort } = parsePagination(
    req.query as Record<string, string>,
    ['createdAt', 'preferredDate', 'estimatedTotalFee'],
    'createdAt'
  );

  const filter: Record<string, unknown> = { customerId };
  if (status && status !== 'ALL') {
    filter.status = status;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ requestNumber: regex }, { areaName: regex }, { pickupAddress: regex }];
  }

  const [requests, total] = await Promise.all([
    CollectionRequest.find(filter).sort(sort).skip(skip).limit(limit),
    CollectionRequest.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      requests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

// GET /api/customer/requests/:id
router.get('/requests/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const request = await CollectionRequest.findOne({
    _id: id,
    customerId: req.user!.id,
  });

  if (!request) {
    throw new AppError('Collection request not found', 404);
  }

  const payments = await Payment.find({
    requestId: request._id,
    customerId: req.user!.id,
  }).sort({ createdAt: -1 });

  res.json({
    success: true,
    data: {
      request,
      payments,
    },
  });
});

// PATCH /api/customer/requests/:id/cancel
router.patch('/requests/:id/cancel', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const { reason } = cancelRequestSchema.parse(req.body || {});

  const request = await CollectionRequest.findOne({
    _id: id,
    customerId: req.user!.id,
  });

  if (!request) {
    throw new AppError('Collection request not found', 404);
  }

  const cancellableStatuses = ['REQUESTED', 'APPROVED', 'SCHEDULED'];
  if (!cancellableStatuses.includes(request.status)) {
    throw new AppError(
      'Cannot cancel request after waste collection has started or completed.',
      400
    );
  }

  request.status = 'CANCELLED';
  request.cancellationReason = reason;
  request.statusHistory.push({
    status: 'CANCELLED',
    note: reason || 'Cancelled by customer before collection.',
    actorId: req.user!.id,
    actorRole: 'customer',
    timestamp: new Date(),
  });

  await request.save();

  const notifyPromises: Promise<void>[] = [
    notifyAllAdmins(
      'Collection Request Cancelled',
      `Customer ${req.user!.name} cancelled request ${request.requestNumber}.`,
      'REQUEST_CANCELLED',
      request._id.toString()
    ),
  ];

  if (request.assignedOperatorId) {
    notifyPromises.push(
      createNotification({
        userId: request.assignedOperatorId,
        title: 'Assigned Pickup Cancelled',
        message: `Request ${request.requestNumber} was cancelled by the customer.`,
        type: 'REQUEST_CANCELLED',
        relatedRequestId: request._id.toString(),
      })
    );
  }

  await Promise.all(notifyPromises);

  res.json({
    success: true,
    message: 'Collection request cancelled successfully.',
    data: request,
  });
});

// GET /api/customer/payments
router.get('/payments', async (req: Request, res: Response) => {
  const customerId = req.user!.id;
  const { status, search } = req.query as Record<string, string>;
  const { page, limit, skip, sort } = parsePagination(
    req.query as Record<string, string>,
    ['createdAt', 'paidAt', 'amount'],
    'createdAt'
  );

  const filter: Record<string, unknown> = { customerId };
  if (status && status !== 'ALL') {
    filter.status = status;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ requestNumber: regex }, { transactionId: regex }];
  }

  const [payments, total] = await Promise.all([
    Payment.find(filter).sort(sort).skip(skip).limit(limit),
    Payment.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      payments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

// GET /api/customer/payments/:id
router.get('/payments/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid payment ID', 400);
  }

  const payment = await Payment.findOne({
    _id: id,
    customerId: req.user!.id,
  });

  if (!payment) {
    throw new AppError('Payment record not found', 404);
  }

  res.json({
    success: true,
    data: payment,
  });
});

export default router;
