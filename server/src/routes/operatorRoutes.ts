import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { CollectionRequest } from '../models/CollectionRequest';
import { RecyclingCenter } from '../models/RecyclingCenter';
import { AppError } from '../middleware/errorHandler';
import { createNotification, notifyAllAdmins } from '../utils/notifications';
import { parsePagination } from '../utils/pagination';

const router = Router();

router.use(requireAuth, requireRole('operator'));

const scheduleSchema = z.object({
  scheduledDate: z.string().min(1, 'Confirmed pickup date is required'),
  scheduledTimeSlot: z.string().trim().min(3, 'Pickup time slot is required'),
});

const collectSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.string().min(1),
        actualWeightKg: z.coerce
          .number()
          .positive('Actual weight must be greater than 0')
          .max(50000),
      })
    )
    .min(1, 'Actual weight is required for each waste category'),
  collectionProofImage: z.string().trim().optional().default(''),
  collectionNotes: z.string().trim().max(500).optional().default(''),
});

const recyclingSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.string().min(1),
        recyclableWeightKg: z.coerce.number().min(0, 'Recyclable weight cannot be negative'),
        nonRecyclableWeightKg: z.coerce
          .number()
          .min(0, 'Non-recyclable weight cannot be negative'),
        recyclingCenterId: z.string().optional().nullable(),
        processingNotes: z.string().trim().max(400).optional().default(''),
      })
    )
    .min(1),
});

// GET /api/operator/dashboard
router.get('/dashboard', async (req: Request, res: Response) => {
  const operatorId = req.user!.id;

  const [statusCounts, categoryStats, monthlyStats, weightTotals, recentRequests] =
    await Promise.all([
      CollectionRequest.aggregate([
        { $match: { assignedOperatorId: operatorId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      CollectionRequest.aggregate([
        {
          $match: {
            assignedOperatorId: operatorId,
            status: { $in: ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'] },
          },
        },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.categoryName',
            totalWeightKg: { $sum: { $ifNull: ['$items.actualWeightKg', 0] } },
            recyclableKg: { $sum: { $ifNull: ['$items.recyclableWeightKg', 0] } },
          },
        },
        { $sort: { totalWeightKg: -1 } },
      ]),
      CollectionRequest.aggregate([
        {
          $match: {
            assignedOperatorId: operatorId,
            collectedAt: { $ne: null },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$collectedAt' },
              month: { $month: '$collectedAt' },
            },
            collections: { $sum: 1 },
            weightKg: {
              $sum: {
                $reduce: {
                  input: '$items',
                  initialValue: 0,
                  in: { $add: ['$$value', { $ifNull: ['$$this.actualWeightKg', 0] }] },
                },
              },
            },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      CollectionRequest.aggregate([
        { $match: { assignedOperatorId: operatorId } },
        { $unwind: '$items' },
        {
          $group: {
            _id: null,
            totalCollectedWeight: { $sum: { $ifNull: ['$items.actualWeightKg', 0] } },
            totalRecyclableWeight: { $sum: { $ifNull: ['$items.recyclableWeightKg', 0] } },
          },
        },
      ]),
      CollectionRequest.find({ assignedOperatorId: operatorId })
        .sort({ updatedAt: -1 })
        .limit(5),
    ]);

  const statusMap: Record<string, number> = {};
  let totalAssigned = 0;
  for (const row of statusCounts) {
    statusMap[row._id] = row.count;
    totalAssigned += row.count;
  }

  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  res.json({
    success: true,
    data: {
      summary: {
        totalAssigned,
        newAssigned: statusMap.APPROVED || 0,
        scheduledPickups: statusMap.SCHEDULED || 0,
        collectedRequests:
          (statusMap.COLLECTED || 0) +
          (statusMap.AWAITING_PAYMENT || 0) +
          (statusMap.PAID || 0),
        completedRequests: statusMap.COMPLETED || 0,
        totalCollectedWeight: Number((weightTotals[0]?.totalCollectedWeight || 0).toFixed(2)),
        totalRecyclableWeight: Number((weightTotals[0]?.totalRecyclableWeight || 0).toFixed(2)),
      },
      charts: {
        categoryDistribution: categoryStats.map((c) => ({
          name: c._id,
          weightKg: Number(c.totalWeightKg.toFixed(2)),
          recyclableKg: Number(c.recyclableKg.toFixed(2)),
        })),
        collectionStatistics: monthlyStats.map((m) => ({
          month: `${monthNames[(m._id.month || 1) - 1]} ${m._id.year}`,
          collections: m.collections,
          weightKg: Number(m.weightKg.toFixed(2)),
        })),
        statusDistribution: statusCounts.map((s) => ({ status: s._id, count: s.count })),
      },
      recentRequests,
    },
  });
});

// GET /api/operator/requests
router.get('/requests', async (req: Request, res: Response) => {
  const operatorId = req.user!.id;
  const { search, status, processing } = req.query as Record<string, string>;
  const { page, limit, skip, sort } = parsePagination(
    req.query as Record<string, string>,
    ['createdAt', 'preferredDate', 'scheduledDate', 'updatedAt'],
    'createdAt'
  );

  const filter: Record<string, unknown> = { assignedOperatorId: operatorId };
  if (status && status !== 'ALL') {
    filter.status = status;
  }
  if (processing === 'NEEDS_RECYCLING') {
    filter.status = { $in: ['PAID', 'COMPLETED'] };
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { requestNumber: regex },
      { customerName: regex },
      { pickupAddress: regex },
      { areaName: regex },
    ];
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

// GET /api/operator/requests/:id
router.get('/requests/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const request = await CollectionRequest.findOne({
    _id: id,
    assignedOperatorId: req.user!.id,
  });

  if (!request) {
    throw new AppError('Assigned collection request not found', 404);
  }

  res.json({
    success: true,
    data: request,
  });
});

// PATCH /api/operator/requests/:id/schedule
router.patch('/requests/:id/schedule', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const parsed = scheduleSchema.parse(req.body);
  const scheduledDate = new Date(parsed.scheduledDate);
  if (Number.isNaN(scheduledDate.getTime())) {
    throw new AppError('Invalid scheduled pickup date.', 400);
  }

  const request = await CollectionRequest.findOne({
    _id: id,
    assignedOperatorId: req.user!.id,
  });

  if (!request) {
    throw new AppError('Assigned collection request not found', 404);
  }

  if (!['APPROVED', 'SCHEDULED'].includes(request.status)) {
    throw new AppError('Pickup schedule can only be set for APPROVED or SCHEDULED requests.', 400);
  }

  request.scheduledDate = scheduledDate;
  request.scheduledTimeSlot = parsed.scheduledTimeSlot;
  request.status = 'SCHEDULED';
  request.statusHistory.push({
    status: 'SCHEDULED',
    note: `Pickup scheduled for ${scheduledDate.toISOString().slice(0, 10)} (${parsed.scheduledTimeSlot}).`,
    actorId: req.user!.id,
    actorRole: 'operator',
    timestamp: new Date(),
  });

  await request.save();

  await createNotification({
    userId: request.customerId,
    title: 'Pickup Scheduled',
    message: `Operator ${req.user!.name} scheduled pickup for request ${request.requestNumber} on ${scheduledDate
      .toISOString()
      .slice(0, 10)} (${parsed.scheduledTimeSlot}).`,
    type: 'PICKUP_SCHEDULED',
    relatedRequestId: request._id.toString(),
  });

  res.json({
    success: true,
    message: 'Pickup schedule confirmed successfully.',
    data: request,
  });
});

// PATCH /api/operator/requests/:id/collect
router.patch('/requests/:id/collect', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const parsed = collectSchema.parse(req.body);

  const request = await CollectionRequest.findOne({
    _id: id,
    assignedOperatorId: req.user!.id,
  });

  if (!request) {
    throw new AppError('Assigned collection request not found', 404);
  }

  if (!['SCHEDULED', 'COLLECTED'].includes(request.status)) {
    throw new AppError(
      'Waste collection can only be recorded for SCHEDULED or COLLECTED requests.',
      400
    );
  }

  const weightMap = new Map(
    parsed.items.map((entry) => [entry.itemId, Number(entry.actualWeightKg.toFixed(2))])
  );

  for (const item of request.items) {
    const itemIdStr = item._id?.toString() || '';
    const weight = weightMap.get(itemIdStr);
    if (weight === undefined || weight <= 0) {
      throw new AppError(
        `Please enter a valid positive actual weight for category "${item.categoryName}".`,
        400
      );
    }
    item.actualWeightKg = weight;
  }

  request.collectionProofImage = parsed.collectionProofImage || request.collectionProofImage || '';
  request.collectionNotes = parsed.collectionNotes || '';
  request.collectedAt = new Date();
  request.status = 'COLLECTED';
  request.statusHistory.push({
    status: 'COLLECTED',
    note: 'Actual collected waste weights recorded by operator.',
    actorId: req.user!.id,
    actorRole: 'operator',
    timestamp: new Date(),
  });

  await request.save();

  await Promise.all([
    createNotification({
      userId: request.customerId,
      title: 'Waste Collected',
      message: `Waste for request ${request.requestNumber} has been collected. Final fee calculation is underway.`,
      type: 'WASTE_COLLECTED',
      relatedRequestId: request._id.toString(),
    }),
    notifyAllAdmins(
      'Waste Collected',
      `Operator ${req.user!.name} recorded collection for request ${request.requestNumber}.`,
      'WASTE_COLLECTED',
      request._id.toString()
    ),
  ]);

  res.json({
    success: true,
    message: 'Waste collection recorded. Confirm final fee to request customer payment.',
    data: request,
  });
});

// PATCH /api/operator/requests/:id/confirm-fee
router.patch('/requests/:id/confirm-fee', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const request = await CollectionRequest.findOne({
    _id: id,
    assignedOperatorId: req.user!.id,
  });

  if (!request) {
    throw new AppError('Assigned collection request not found', 404);
  }

  if (request.status !== 'COLLECTED') {
    throw new AppError('Final fee can only be confirmed after waste collection is recorded.', 400);
  }

  // Backend-only calculation using saved unitPrice and recorded actualWeightKg
  let finalFee = 0;
  for (const item of request.items) {
    if (item.actualWeightKg === null || item.actualWeightKg <= 0) {
      throw new AppError(`Missing actual weight for ${item.categoryName}.`, 400);
    }
    finalFee += item.actualWeightKg * item.unitPrice;
  }

  request.finalTotalFee = Number(finalFee.toFixed(2));
  request.status = 'AWAITING_PAYMENT';
  request.statusHistory.push({
    status: 'AWAITING_PAYMENT',
    note: `Final collection fee calculated ($${request.finalTotalFee.toFixed(2)}). Awaiting customer payment.`,
    actorId: req.user!.id,
    actorRole: 'operator',
    timestamp: new Date(),
  });

  await request.save();

  await createNotification({
    userId: request.customerId,
    title: 'Final Fee Ready for Payment',
    message: `Final fee for request ${request.requestNumber} is $${request.finalTotalFee.toFixed(
      2
    )}. Please complete your payment.`,
    type: 'AWAITING_PAYMENT',
    relatedRequestId: request._id.toString(),
  });

  res.json({
    success: true,
    message: 'Final fee confirmed and customer notified for payment.',
    data: request,
  });
});

// PATCH /api/operator/requests/:id/recycling
router.patch('/requests/:id/recycling', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const parsed = recyclingSchema.parse(req.body);

  const request = await CollectionRequest.findOne({
    _id: id,
    assignedOperatorId: req.user!.id,
  });

  if (!request) {
    throw new AppError('Assigned collection request not found', 404);
  }

  if (request.status !== 'PAID' || request.paymentStatus !== 'PAID') {
    throw new AppError(
      'Waste sorting and recycling can only be recorded after payment is verified.',
      400
    );
  }

  const centerIds = parsed.items
    .map((i) => i.recyclingCenterId)
    .filter((cid): cid is string => Boolean(cid));

  const centerMap = new Map<string, string>();
  if (centerIds.length > 0) {
    for (const cid of centerIds) {
      if (!mongoose.Types.ObjectId.isValid(cid)) {
        throw new AppError(`Invalid recycling center ID: ${cid}`, 400);
      }
    }
    const centers = await RecyclingCenter.find({
      _id: { $in: centerIds },
      isActive: true,
    });
    for (const center of centers) {
      centerMap.set(center._id.toString(), center.name);
    }
  }

  const inputMap = new Map(parsed.items.map((i) => [i.itemId, i]));

  for (const item of request.items) {
    const itemIdStr = item._id?.toString() || '';
    const entry = inputMap.get(itemIdStr);
    if (!entry) continue;

    const actual = item.actualWeightKg ?? 0;
    const sum = Number((entry.recyclableWeightKg + entry.nonRecyclableWeightKg).toFixed(2));
    if (Math.abs(sum - Number(actual.toFixed(2))) > 0.01) {
      throw new AppError(
        `For "${item.categoryName}", recyclable (${entry.recyclableWeightKg} kg) + non-recyclable (${entry.nonRecyclableWeightKg} kg) must equal actual collected weight (${actual} kg).`,
        400
      );
    }

    if (entry.recyclingCenterId && !centerMap.has(entry.recyclingCenterId)) {
      throw new AppError('Selected recycling center is inactive or not found.', 400);
    }

    item.recyclableWeightKg = Number(entry.recyclableWeightKg.toFixed(2));
    item.nonRecyclableWeightKg = Number(entry.nonRecyclableWeightKg.toFixed(2));
    item.recyclingCenterId = entry.recyclingCenterId
      ? new mongoose.Types.ObjectId(entry.recyclingCenterId)
      : null;
    item.recyclingCenterName = entry.recyclingCenterId
      ? centerMap.get(entry.recyclingCenterId) || null
      : null;
    item.processingNotes = entry.processingNotes || '';
    item.processingStatus = 'PROCESSED';
    item.processedAt = new Date();
  }

  await request.save();

  res.json({
    success: true,
    message: 'Recycling records saved successfully.',
    data: request,
  });
});

// PATCH /api/operator/requests/:id/complete
router.patch('/requests/:id/complete', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const request = await CollectionRequest.findOne({
    _id: id,
    assignedOperatorId: req.user!.id,
  });

  if (!request) {
    throw new AppError('Assigned collection request not found', 404);
  }

  if (request.status !== 'PAID' || request.paymentStatus !== 'PAID') {
    throw new AppError('Only PAID requests can be marked as completed.', 400);
  }

  const unprocessed = request.items.filter((i) => i.processingStatus !== 'PROCESSED');
  if (unprocessed.length > 0) {
    throw new AppError(
      `Please process recycling records for all categories first (${unprocessed
        .map((i) => i.categoryName)
        .join(', ')} pending).`,
      400
    );
  }

  request.status = 'COMPLETED';
  request.completedAt = new Date();
  request.statusHistory.push({
    status: 'COMPLETED',
    note: 'All waste categories sorted and processed. Collection completed.',
    actorId: req.user!.id,
    actorRole: 'operator',
    timestamp: new Date(),
  });

  await request.save();

  await Promise.all([
    createNotification({
      userId: request.customerId,
      title: 'Recycling & Collection Completed',
      message: `Request ${request.requestNumber} is now completed! You can view the full recycling breakdown in your dashboard.`,
      type: 'RECYCLING_COMPLETED',
      relatedRequestId: request._id.toString(),
    }),
    notifyAllAdmins(
      'Collection Request Completed',
      `Operator ${req.user!.name} completed recycling processing for request ${request.requestNumber}.`,
      'RECYCLING_COMPLETED',
      request._id.toString()
    ),
  ]);

  res.json({
    success: true,
    message: 'Collection request marked as COMPLETED.',
    data: request,
  });
});

export default router;
