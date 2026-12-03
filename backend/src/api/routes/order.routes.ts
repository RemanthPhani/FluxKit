import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { placeOrderHandler, listOrdersHandler } from '../controllers/order.controller';

export const orderRoutes = Router();
orderRoutes.post('/', authMiddleware, placeOrderHandler);
orderRoutes.get('/', authMiddleware, listOrdersHandler);
