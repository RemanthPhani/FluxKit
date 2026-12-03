import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { registerHandler, loginHandler, logoutHandler } from '../controllers/auth.controller';

export const authRoutes = Router();
authRoutes.post('/register', registerHandler);
authRoutes.post('/login', loginHandler);
authRoutes.post('/logout', authMiddleware, logoutHandler);
