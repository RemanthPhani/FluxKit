import express, { type NextFunction, type Request, type Response } from 'express';
import { corsMiddleware } from './api/middleware/cors.middleware';
import { errorMiddleware } from './api/middleware/error.middleware';
import { formatError } from './utils/response';

export const app = express();

app.use(corsMiddleware);
app.use(express.json());

app.use((err: unknown, _req: Request, res: Response, next: NextFunction): void => {
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json(formatError('INVALID_REQUEST', 'Invalid JSON in request body.'));
    return;
  }
  next(err);
});

app.get('/api/v1/health', (_req: Request, res: Response): void => {
  res.json({ data: { status: 'ok' } });
});

import { authRoutes } from './api/routes/auth.routes';
app.use('/api/v1/auth', authRoutes);

import { courseRoutes } from './api/routes/course.routes';
app.use('/api/v1/courses', courseRoutes);

import { progressRoutes } from './api/routes/progress.routes';
app.use('/api/v1/courses', progressRoutes);

import { vehicleConfigRoutes } from './api/routes/vehicle-config.routes';
app.use('/api/v1/vehicle-config', vehicleConfigRoutes);

import { designRoutes } from './api/routes/design.routes';
app.use('/api/v1/design', designRoutes);

import { designsRoutes } from './api/routes/designs.routes';
app.use('/api/v1/designs', designsRoutes);

import { orderRoutes } from './api/routes/order.routes';
app.use('/api/v1/orders', orderRoutes);

app.use(errorMiddleware);
