import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { WasteCategory } from '../models/WasteCategory';
import { ServiceArea } from '../models/ServiceArea';
import { RecyclingCenter } from '../models/RecyclingCenter';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// GET /api/categories - Active waste categories only
router.get('/categories', async (_req: Request, res: Response) => {
  const categories = await WasteCategory.find({ isActive: true }).sort({ createdAt: 1 });
  res.json({
    success: true,
    data: categories,
  });
});

// GET /api/categories/:id - Single active category details
router.get('/categories/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid category ID', 400);
  }
  const category = await WasteCategory.findOne({ _id: id, isActive: true });
  if (!category) {
    throw new AppError('Waste category not found', 404);
  }
  res.json({
    success: true,
    data: category,
  });
});

// GET /api/areas - Active service areas
router.get('/areas', async (_req: Request, res: Response) => {
  const areas = await ServiceArea.find({ isActive: true }).sort({ city: 1, name: 1 });
  res.json({
    success: true,
    data: areas,
  });
});

// GET /api/recycling-centers - Active recycling centers
router.get('/recycling-centers', async (_req: Request, res: Response) => {
  const centers = await RecyclingCenter.find({ isActive: true }).sort({ name: 1 });
  res.json({
    success: true,
    data: centers,
  });
});

export default router;
