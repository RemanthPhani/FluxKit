import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { getVehicleConfigHandler } from '../controllers/vehicle-config.controller';

export const vehicleConfigRoutes = Router();
vehicleConfigRoutes.get('/', authMiddleware, getVehicleConfigHandler);
