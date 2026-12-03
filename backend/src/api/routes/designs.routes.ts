import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { createDesignHandler, deleteDesignHandler, listDesignsHandler, updateDesignHandler } from '../controllers/designs.controller';

export const designsRoutes = Router();
designsRoutes.get('/', authMiddleware, listDesignsHandler);
designsRoutes.post('/', authMiddleware, createDesignHandler);
designsRoutes.put('/:id', authMiddleware, updateDesignHandler);
designsRoutes.delete('/:id', authMiddleware, deleteDesignHandler);
