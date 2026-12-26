import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { uploadImageBuffer, uploadMiddleware } from '../utils/cloudinary';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// POST /api/upload
router.post(
  '/',
  requireAuth,
  uploadMiddleware.single('image'),
  async (req: Request, res: Response) => {
    if (!req.file) {
      throw new AppError('No image file uploaded.', 400);
    }

    const folderParam = typeof req.body?.folder === 'string' ? req.body.folder : 'ecopulse';
    const safeFolder = folderParam.replace(/[^a-zA-Z0-9_-]/g, '') || 'ecopulse';

    const result = await uploadImageBuffer(req.file.buffer, req.file.mimetype, safeFolder);

    res.status(201).json({
      success: true,
      data: result,
    });
  }
);

export default router;
