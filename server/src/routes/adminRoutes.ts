import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { WasteCategory } from '../models/WasteCategory';
import { ServiceArea } from '../models/ServiceArea';
import { RecyclingCenter } from '../models/RecyclingCenter';
import { CollectionRequest } from '../models/CollectionRequest';
import { Payment } from '../models/Payment';
import { AppError } from '../middleware/errorHandler';
import {
  countUsersByRole,
  createCredentialUser,
  deleteUserAccount,
  findUserById,
  listUsersByRole,
  updateUserProfile,
} from '../utils/userCollection';
import { createNotification } from '../utils/notifications';
import { parsePagination } from '../utils/pagination';

const router = Router();

router.use(requireAuth, requireRole('admin'));

// Validation Schemas
const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(80),
  description: z.string().trim().min(5, 'Description is required').max(500),
  image: z.string().trim().min(1, 'Category image is required'),
  pricePerKg: z.coerce.number().min(0, 'Price per kg must be 0 or greater').max(10000),
  acceptedExamples: z.array(z.string().trim().min(1)).optional().default([]),
  recyclableGuide: z.string().trim().max(500).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

const operatorCreateSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Valid email address is required'),
  phone: z.string().trim().min(6, 'Phone number is required').max(30),
  password: z.string().min(6, 'Temporary password must be at least 6 characters').max(100),
});

const operatorUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(6).max(30).optional(),
  isActive: z.boolean().optional(),
});

const areaSchema = z.object({
  name: z.string().trim().min(2, 'Area name is required').max(100),
  city: z.string().trim().min(2, 'City or district is required').max(100),
  description: z.string().trim().max(300).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

const centerSchema = z.object({
  name: z.string().trim().min(2, 'Center name is required').max(120),
  address: z.string().trim().min(4, 'Address is required').max(250),
  city: z.string().trim().min(2, 'City is required').max(100),
  acceptedTypes: z.array(z.string().trim()).optional().default([]),
  phone: z.string().trim().max(30).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

const approveRequestSchema = z.object({
  operatorId: z.string().min(1, 'Operator selection is required'),
  note: z.string().trim().max(300).optional().default(''),
});

const rejectRequestSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(5, 'Please provide a clear rejection reason (min 5 characters)')
    .max(500),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ==========================================
// A. ADMIN DASHBOARD OVERVIEW & AGGREGATIONS
// ==========================================
router.get('/dashboard', async (_req: Request, res: Response) => {
  const [
    totalCustomers,
    totalOperators,
    statusCounts,
    wasteTotalsAgg,
    revenueTotalAgg,
    monthlyRequestsAgg,
    monthlyRevenueAgg,
    wasteByCategoryAgg,
    areaStatsAgg,
    centerPerformanceAgg,
    recentRequests,
  ] = await Promise.all([
    countUsersByRole('customer'),
    countUsersByRole('operator'),
    CollectionRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    CollectionRequest.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: null,
          totalWasteCollected: { $sum: { $ifNull: ['$items.actualWeightKg', 0] } },
          totalRecycledWaste: { $sum: { $ifNull: ['$items.recyclableWeightKg', 0] } },
          totalNonRecycledWaste: { $sum: { $ifNull: ['$items.nonRecyclableWeightKg', 0] } },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { status: 'PAID' } },
      { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
    ]),
    CollectionRequest.aggregate([
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          requests: { $sum: 1 },
          collectedWeightKg: {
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
    Payment.aggregate([
      { $match: { status: 'PAID' } },
      {
        $group: {
          _id: {
            year: { $year: { $ifNull: ['$paidAt', '$createdAt'] } },
            month: { $month: { $ifNull: ['$paidAt', '$createdAt'] } },
          },
          revenue: { $sum: '$amount' },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    CollectionRequest.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.categoryName',
          collectedKg: { $sum: { $ifNull: ['$items.actualWeightKg', 0] } },
          recycledKg: { $sum: { $ifNull: ['$items.recyclableWeightKg', 0] } },
          nonRecycledKg: { $sum: { $ifNull: ['$items.nonRecyclableWeightKg', 0] } },
        },
      },
      { $sort: { collectedKg: -1 } },
    ]),
    CollectionRequest.aggregate([
      {
        $group: {
          _id: { areaName: '$areaName', city: '$city' },
          totalRequests: { $sum: 1 },
          completedRequests: {
            $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] },
          },
          totalWeightKg: {
            $sum: {
              $reduce: {
                input: '$items',
                initialValue: 0,
                in: { $add: ['$$value', { $ifNull: ['$$this.actualWeightKg', 0] }] },
              },
            },
          },
          revenue: {
            $sum: {
              $cond: [
                { $eq: ['$paymentStatus', 'PAID'] },
                { $ifNull: ['$finalTotalFee', 0] },
                0,
              ],
            },
          },
        },
      },
      { $sort: { totalRequests: -1 } },
    ]),
    CollectionRequest.aggregate([
      { $unwind: '$items' },
      {
        $match: {
          'items.processingStatus': 'PROCESSED',
          'items.recyclingCenterName': { $nin: [null, ''] },
        },
      },
      {
        $group: {
          _id: '$items.recyclingCenterName',
          itemsProcessed: { $sum: 1 },
          recyclableKg: { $sum: '$items.recyclableWeightKg' },
          nonRecyclableKg: { $sum: '$items.nonRecyclableWeightKg' },
        },
      },
      { $sort: { recyclableKg: -1 } },
    ]),
    CollectionRequest.find({}).sort({ createdAt: -1 }).limit(6),
  ]);

  const statusMap: Record<string, number> = {};
  let totalRequests = 0;
  for (const row of statusCounts) {
    statusMap[row._id] = row.count;
    totalRequests += row.count;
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

  const totalWasteCollected = Number(
    (wasteTotalsAgg[0]?.totalWasteCollected || 0).toFixed(2)
  );
  const totalRecycledWaste = Number(
    (wasteTotalsAgg[0]?.totalRecycledWaste || 0).toFixed(2)
  );
  const totalNonRecycledWaste = Number(
    (wasteTotalsAgg[0]?.totalNonRecycledWaste || 0).toFixed(2)
  );

  res.json({
    success: true,
    data: {
      summary: {
        totalCustomers,
        totalOperators,
        totalRequests,
        pendingRequests: statusMap.REQUESTED || 0,
        scheduledPickups: statusMap.SCHEDULED || 0,
        completedRequests: statusMap.COMPLETED || 0,
        totalWasteCollected,
        totalRecycledWaste,
        totalRevenue: Number((revenueTotalAgg[0]?.totalRevenue || 0).toFixed(2)),
      },
      charts: {
        monthlyRequests: monthlyRequestsAgg.map((m) => ({
          month: `${monthNames[(m._id.month || 1) - 1]} ${m._id.year}`,
          requests: m.requests,
          collectedWeightKg: Number(m.collectedWeightKg.toFixed(2)),
        })),
        monthlyRevenue: monthlyRevenueAgg.map((m) => ({
          month: `${monthNames[(m._id.month || 1) - 1]} ${m._id.year}`,
          revenue: Number(m.revenue.toFixed(2)),
          transactions: m.transactions,
        })),
        wasteByCategory: wasteByCategoryAgg.map((c) => ({
          category: c._id,
          collectedKg: Number(c.collectedKg.toFixed(2)),
          recycledKg: Number(c.recycledKg.toFixed(2)),
          nonRecycledKg: Number(c.nonRecycledKg.toFixed(2)),
        })),
        recycledVsNonRecycled: [
          { name: 'Recycled Waste', value: totalRecycledWaste },
          { name: 'Non-Recycled Waste', value: totalNonRecycledWaste },
        ],
        statusDistribution: statusCounts.map((s) => ({
          status: s._id,
          count: s.count,
        })),
        areaWiseStats: areaStatsAgg.map((a) => ({
          area: `${a._id.areaName}, ${a._id.city}`,
          totalRequests: a.totalRequests,
          completedRequests: a.completedRequests,
          totalWeightKg: Number(a.totalWeightKg.toFixed(2)),
          revenue: Number(a.revenue.toFixed(2)),
        })),
        recyclingCenterPerformance: centerPerformanceAgg.map((c) => ({
          center: c._id,
          itemsProcessed: c.itemsProcessed,
          recyclableKg: Number(c.recyclableKg.toFixed(2)),
          nonRecyclableKg: Number(c.nonRecyclableKg.toFixed(2)),
        })),
      },
      recentRequests,
    },
  });
});

// ==========================================
// B. MANAGE WASTE CATEGORIES
// ==========================================
router.get('/categories', async (req: Request, res: Response) => {
  const { search, status } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = {};
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { description: regex }];
  }

  const categories = await WasteCategory.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, data: categories });
});

router.post('/categories', async (req: Request, res: Response) => {
  const parsed = categorySchema.parse(req.body);
  const slug = slugify(parsed.name);

  const existing = await WasteCategory.findOne({
    $or: [{ name: new RegExp(`^${parsed.name}$`, 'i') }, { slug }],
  });
  if (existing) {
    throw new AppError('A waste category with this name already exists.', 409);
  }

  const created = await WasteCategory.create({
    ...parsed,
    slug,
  });

  res.status(201).json({
    success: true,
    message: 'Waste category created successfully.',
    data: created,
  });
});

router.patch('/categories/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid category ID', 400);
  }

  const parsed = categorySchema.partial().parse(req.body);
  const updates: Record<string, unknown> = { ...parsed };
  if (parsed.name) {
    updates.slug = slugify(parsed.name);
  }

  const updated = await WasteCategory.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!updated) {
    throw new AppError('Waste category not found', 404);
  }

  res.json({
    success: true,
    message: 'Waste category updated successfully.',
    data: updated,
  });
});

router.delete('/categories/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid category ID', 400);
  }

  const category = await WasteCategory.findById(id);
  if (!category) {
    throw new AppError('Waste category not found', 404);
  }

  const isUsed = await CollectionRequest.exists({ 'items.categoryId': category._id });
  if (isUsed) {
    category.isActive = false;
    await category.save();
    res.json({
      success: true,
      deactivated: true,
      message:
        'Category is already used in existing collection records, so it was deactivated instead of deleted.',
      data: category,
    });
    return;
  }

  await WasteCategory.findByIdAndDelete(id);
  res.json({
    success: true,
    deactivated: false,
    message: 'Unused waste category deleted permanently.',
  });
});

// ==========================================
// C. MANAGE OPERATORS
// ==========================================
router.get('/operators', async (req: Request, res: Response) => {
  const { search, status } = req.query as Record<string, string>;
  const isActive = status === 'active' ? true : status === 'inactive' ? false : undefined;

  const operators = await listUsersByRole('operator', { search, isActive });

  const statsAgg = await CollectionRequest.aggregate([
    { $match: { assignedOperatorId: { $ne: null } } },
    {
      $group: {
        _id: '$assignedOperatorId',
        totalAssigned: { $sum: 1 },
        completedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] },
        },
        totalCollectedKg: {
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
  ]);

  const statsMap = new Map(statsAgg.map((s) => [s._id, s]));

  const enriched = operators.map((op) => {
    const stat = statsMap.get(op.id);
    return {
      ...op,
      stats: {
        totalAssigned: stat?.totalAssigned || 0,
        completedCount: stat?.completedCount || 0,
        totalCollectedKg: Number((stat?.totalCollectedKg || 0).toFixed(2)),
      },
    };
  });

  res.json({ success: true, data: enriched });
});

router.get('/operators/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const operator = await findUserById(id);
  if (!operator || operator.role !== 'operator') {
    throw new AppError('Operator not found', 404);
  }

  const assignedRequests = await CollectionRequest.find({
    assignedOperatorId: operator.id,
  }).sort({ createdAt: -1 });

  const completedCount = assignedRequests.filter((r) => r.status === 'COMPLETED').length;
  const totalCollectedKg = assignedRequests.reduce(
    (sum, r) =>
      sum + r.items.reduce((iSum, item) => iSum + (item.actualWeightKg || 0), 0),
    0
  );

  res.json({
    success: true,
    data: {
      operator,
      stats: {
        totalAssigned: assignedRequests.length,
        completedCount,
        totalCollectedKg: Number(totalCollectedKg.toFixed(2)),
      },
      assignedRequests,
    },
  });
});

router.post('/operators', async (req: Request, res: Response) => {
  const parsed = operatorCreateSchema.parse(req.body);

  try {
    const operator = await createCredentialUser({
      name: parsed.name,
      email: parsed.email,
      phone: parsed.phone,
      password: parsed.password,
      role: 'operator',
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Operator account created successfully.',
      data: operator,
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
      throw new AppError('An account with this email address already exists.', 409);
    }
    throw err;
  }
});

router.patch('/operators/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const operator = await findUserById(id);
  if (!operator || operator.role !== 'operator') {
    throw new AppError('Operator not found', 404);
  }

  const parsed = operatorUpdateSchema.parse(req.body);
  const updated = await updateUserProfile(operator.id, parsed);

  res.json({
    success: true,
    message: 'Operator updated successfully.',
    data: updated,
  });
});

router.delete('/operators/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const operator = await findUserById(id);
  if (!operator || operator.role !== 'operator') {
    throw new AppError('Operator not found', 404);
  }

  const hasRequests = await CollectionRequest.exists({
    assignedOperatorId: operator.id,
  });

  if (hasRequests) {
    const deactivated = await updateUserProfile(operator.id, { isActive: false });
    res.json({
      success: true,
      deactivated: true,
      message:
        'Operator has existing collection records, so the account was deactivated instead of deleted.',
      data: deactivated,
    });
    return;
  }

  await deleteUserAccount(operator.id);
  res.json({
    success: true,
    deactivated: false,
    message: 'Unused operator account deleted permanently.',
  });
});

// ==========================================
// D. MANAGE SERVICE AREAS & RECYCLING CENTERS
// ==========================================
router.get('/areas', async (req: Request, res: Response) => {
  const { search } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = {};
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { city: regex }];
  }

  const areas = await ServiceArea.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, data: areas });
});

router.post('/areas', async (req: Request, res: Response) => {
  const parsed = areaSchema.parse(req.body);
  const created = await ServiceArea.create(parsed);
  res.status(201).json({
    success: true,
    message: 'Service area created successfully.',
    data: created,
  });
});

router.patch('/areas/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid service area ID', 400);
  }
  const parsed = areaSchema.partial().parse(req.body);
  const updated = await ServiceArea.findByIdAndUpdate(id, parsed, {
    new: true,
    runValidators: true,
  });
  if (!updated) {
    throw new AppError('Service area not found', 404);
  }
  res.json({
    success: true,
    message: 'Service area updated successfully.',
    data: updated,
  });
});

router.delete('/areas/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid service area ID', 400);
  }

  const area = await ServiceArea.findById(id);
  if (!area) {
    throw new AppError('Service area not found', 404);
  }

  const isUsed = await CollectionRequest.exists({ areaId: area._id });
  if (isUsed) {
    area.isActive = false;
    await area.save();
    res.json({
      success: true,
      deactivated: true,
      message:
        'Service area has existing collection requests, so it was deactivated instead of deleted.',
      data: area,
    });
    return;
  }

  await ServiceArea.findByIdAndDelete(id);
  res.json({
    success: true,
    deactivated: false,
    message: 'Unused service area deleted permanently.',
  });
});

// Recycling Centers CRUD
router.get('/recycling-centers', async (_req: Request, res: Response) => {
  const centers = await RecyclingCenter.find({}).sort({ createdAt: -1 });
  res.json({ success: true, data: centers });
});

router.post('/recycling-centers', async (req: Request, res: Response) => {
  const parsed = centerSchema.parse(req.body);
  const created = await RecyclingCenter.create(parsed);
  res.status(201).json({
    success: true,
    message: 'Recycling center created successfully.',
    data: created,
  });
});

router.patch('/recycling-centers/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid recycling center ID', 400);
  }
  const parsed = centerSchema.partial().parse(req.body);
  const updated = await RecyclingCenter.findByIdAndUpdate(id, parsed, {
    new: true,
    runValidators: true,
  });
  if (!updated) {
    throw new AppError('Recycling center not found', 404);
  }
  res.json({
    success: true,
    message: 'Recycling center updated successfully.',
    data: updated,
  });
});

router.delete('/recycling-centers/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid recycling center ID', 400);
  }
  const center = await RecyclingCenter.findById(id);
  if (!center) {
    throw new AppError('Recycling center not found', 404);
  }
  const isUsed = await CollectionRequest.exists({ 'items.recyclingCenterId': center._id });
  if (isUsed) {
    center.isActive = false;
    await center.save();
    res.json({
      success: true,
      deactivated: true,
      message: 'Recycling center is referenced in processed records and was deactivated.',
      data: center,
    });
    return;
  }
  await RecyclingCenter.findByIdAndDelete(id);
  res.json({
    success: true,
    deactivated: false,
    message: 'Recycling center deleted permanently.',
  });
});

// ==========================================
// E. MANAGE COLLECTION REQUESTS
// ==========================================
router.get('/requests', async (req: Request, res: Response) => {
  const { search, status, paymentStatus } = req.query as Record<string, string>;
  const { page, limit, skip, sort } = parsePagination(
    req.query as Record<string, string>,
    ['createdAt', 'preferredDate', 'estimatedTotalFee', 'finalTotalFee'],
    'createdAt'
  );

  const filter: Record<string, unknown> = {};
  if (status && status !== 'ALL') {
    filter.status = status;
  }
  if (paymentStatus && paymentStatus !== 'ALL') {
    filter.paymentStatus = paymentStatus;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { requestNumber: regex },
      { customerName: regex },
      { customerEmail: regex },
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

router.get('/requests/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const request = await CollectionRequest.findById(id);
  if (!request) {
    throw new AppError('Collection request not found', 404);
  }

  const payments = await Payment.find({ requestId: request._id }).sort({ createdAt: -1 });
  res.json({
    success: true,
    data: { request, payments },
  });
});

router.patch('/requests/:id/approve', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const parsed = approveRequestSchema.parse(req.body);
  const operator = await findUserById(parsed.operatorId);
  if (!operator || operator.role !== 'operator' || !operator.isActive) {
    throw new AppError('Please select a valid active operator.', 400);
  }

  const request = await CollectionRequest.findById(id);
  if (!request) {
    throw new AppError('Collection request not found', 404);
  }

  if (request.status !== 'REQUESTED') {
    throw new AppError('Only requests with REQUESTED status can be approved.', 400);
  }

  request.assignedOperatorId = operator.id;
  request.assignedOperatorName = operator.name;
  request.assignedOperatorPhone = operator.phone || '';
  request.status = 'APPROVED';
  request.statusHistory.push({
    status: 'APPROVED',
    note:
      parsed.note ||
      `Approved by Admin and assigned to Operator ${operator.name}.`,
    actorId: req.user!.id,
    actorRole: 'admin',
    timestamp: new Date(),
  });

  await request.save();

  await Promise.all([
    createNotification({
      userId: request.customerId,
      title: 'Collection Request Approved',
      message: `Your request ${request.requestNumber} has been approved and assigned to ${operator.name}.`,
      type: 'REQUEST_APPROVED',
      relatedRequestId: request._id.toString(),
    }),
    createNotification({
      userId: operator.id,
      title: 'New Pickup Request Assigned',
      message: `You have been assigned request ${request.requestNumber} in ${request.areaName}, ${request.city}.`,
      type: 'OPERATOR_ASSIGNED',
      relatedRequestId: request._id.toString(),
    }),
  ]);

  res.json({
    success: true,
    message: 'Request approved and operator assigned successfully.',
    data: request,
  });
});

router.patch('/requests/:id/reassign', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const parsed = approveRequestSchema.parse(req.body);
  const operator = await findUserById(parsed.operatorId);
  if (!operator || operator.role !== 'operator' || !operator.isActive) {
    throw new AppError('Please select a valid active operator.', 400);
  }

  const request = await CollectionRequest.findById(id);
  if (!request) {
    throw new AppError('Collection request not found', 404);
  }

  if (!['APPROVED', 'SCHEDULED'].includes(request.status)) {
    throw new AppError(
      'Operator can only be reassigned before waste collection starts.',
      400
    );
  }

  const previousOperatorId = request.assignedOperatorId;
  request.assignedOperatorId = operator.id;
  request.assignedOperatorName = operator.name;
  request.assignedOperatorPhone = operator.phone || '';
  request.statusHistory.push({
    status: request.status,
    note: `Reassigned to Operator ${operator.name} by Admin.`,
    actorId: req.user!.id,
    actorRole: 'admin',
    timestamp: new Date(),
  });

  await request.save();

  const notifyPromises: Promise<void>[] = [
    createNotification({
      userId: request.customerId,
      title: 'Operator Reassigned',
      message: `Your request ${request.requestNumber} is now assigned to ${operator.name}.`,
      type: 'OPERATOR_ASSIGNED',
      relatedRequestId: request._id.toString(),
    }),
    createNotification({
      userId: operator.id,
      title: 'Pickup Request Assigned',
      message: `Request ${request.requestNumber} has been assigned to you.`,
      type: 'OPERATOR_ASSIGNED',
      relatedRequestId: request._id.toString(),
    }),
  ];

  if (previousOperatorId && previousOperatorId !== operator.id) {
    notifyPromises.push(
      createNotification({
        userId: previousOperatorId,
        title: 'Pickup Reassigned',
        message: `Request ${request.requestNumber} was reassigned to another operator.`,
        type: 'GENERAL',
        relatedRequestId: request._id.toString(),
      })
    );
  }

  await Promise.all(notifyPromises);

  res.json({
    success: true,
    message: 'Operator reassigned successfully.',
    data: request,
  });
});

router.patch('/requests/:id/reject', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const { rejectionReason } = rejectRequestSchema.parse(req.body);

  const request = await CollectionRequest.findById(id);
  if (!request) {
    throw new AppError('Collection request not found', 404);
  }

  if (!['REQUESTED', 'APPROVED', 'SCHEDULED'].includes(request.status)) {
    throw new AppError(
      'Cannot reject a request after collection has started.',
      400
    );
  }

  request.status = 'REJECTED';
  request.rejectionReason = rejectionReason;
  request.statusHistory.push({
    status: 'REJECTED',
    note: `Rejected by Admin: ${rejectionReason}`,
    actorId: req.user!.id,
    actorRole: 'admin',
    timestamp: new Date(),
  });

  await request.save();

  const notifications: Promise<void>[] = [
    createNotification({
      userId: request.customerId,
      title: 'Collection Request Rejected',
      message: `Your request ${request.requestNumber} was rejected. Reason: ${rejectionReason}`,
      type: 'REQUEST_REJECTED',
      relatedRequestId: request._id.toString(),
    }),
  ];

  if (request.assignedOperatorId) {
    notifications.push(
      createNotification({
        userId: request.assignedOperatorId,
        title: 'Assigned Request Rejected',
        message: `Request ${request.requestNumber} was rejected by Admin.`,
        type: 'REQUEST_REJECTED',
        relatedRequestId: request._id.toString(),
      })
    );
  }

  await Promise.all(notifications);

  res.json({
    success: true,
    message: 'Collection request rejected.',
    data: request,
  });
});

router.delete('/requests/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid request ID', 400);
  }

  const request = await CollectionRequest.findById(id);
  if (!request) {
    throw new AppError('Collection request not found', 404);
  }

  const hasPayment = await Payment.exists({ requestId: request._id });
  if (
    hasPayment ||
    request.collectedAt !== null ||
    request.paymentStatus !== 'UNPAID' ||
    ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'].includes(request.status)
  ) {
    throw new AppError(
      'Cannot delete collection requests that contain collection or payment records.',
      400
    );
  }

  await CollectionRequest.findByIdAndDelete(id);
  res.json({
    success: true,
    message: 'Collection request deleted.',
  });
});

export default router;
