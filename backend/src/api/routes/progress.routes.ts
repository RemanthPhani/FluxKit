import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { getProgressHandler, completeLevelHandler } from '../controllers/progress.controller';

export const progressRoutes = Router();
progressRoutes.get('/:courseId/progress', authMiddleware, getProgressHandler);
progressRoutes.post('/:courseId/progress/complete-level', authMiddleware, completeLevelHandler);
