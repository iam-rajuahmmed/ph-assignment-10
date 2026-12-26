import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { findUserById, updateUserProfile } from '../utils/userCollection';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.use(requireAuth);

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  phone: z.string().trim().min(6, 'Phone number must be at least 6 characters').max(30).optional().or(z.literal('')),
  image: z.string().trim().url('Invalid image URL').optional().or(z.literal('')),
});

// GET /api/profile
router.get('/', async (req: Request, res: Response) => {
  const user = await findUserById(req.user!.id);
  if (!user) {
    throw new AppError('User profile not found', 404);
  }

  res.json({
    success: true,
    data: user,
  });
});

// PATCH /api/profile - Users cannot change their own role or email here
router.patch('/', async (req: Request, res: Response) => {
  const parsed = updateProfileSchema.parse(req.body);

  const updated = await updateUserProfile(req.user!.id, {
    name: parsed.name,
    phone: parsed.phone ?? undefined,
    image: parsed.image ?? undefined,
  });

  if (!updated) {
    throw new AppError('User profile not found', 404);
  }

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: updated,
  });
});

export default router;
