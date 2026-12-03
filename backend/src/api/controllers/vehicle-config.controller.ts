import type { Request, Response, NextFunction } from 'express';
import { vehicleConfig } from '../../config/vehicle-config-loader';
import { formatSuccess } from '../../utils/response';
import { AppError } from '../../utils/errors';

export const getVehicleConfigHandler = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!vehicleConfig) throw new AppError('INTERNAL_ERROR', 'Vehicle configuration has not been loaded.', 500);
    res.status(200).json(formatSuccess(vehicleConfig));
  } catch (err) { next(err); }
};
