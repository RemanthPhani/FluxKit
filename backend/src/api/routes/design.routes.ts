import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { getDesignHandler, saveDesignHandler } from '../controllers/design.controller';

export const designRoutes = Router();
designRoutes.get('/', authMiddleware, getDesignHandler);
designRoutes.put('/', authMiddleware, saveDesignHandler);
