import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/auth';
import { Notification } from '../models/Notification';
import { parsePagination } from '../utils/pagination';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.use(requireAuth);

// GET /api/notifications
router.get('/', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { page, limit, skip } = parsePagination(
    req.query as Record<string, string>,
    ['createdAt'],
    'createdAt'
  );

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments({ userId }),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  res.json({
    success: true,
    data: {
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

// PATCH /api/notifications/read-all
router.patch('/read-all', async (req: Request, res: Response) => {
  await Notification.updateMany(
    { userId: req.user!.id, isRead: false },
    { $set: { isRead: true } }
  );

  res.json({
    success: true,
    message: 'All notifications marked as read.',
  });
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid notification ID', 400);
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId: req.user!.id },
    { $set: { isRead: true } },
    { new: true }
  );

  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  res.json({
    success: true,
    data: notification,
  });
});

export default router;
