import type { Request, Response, NextFunction } from 'express';
import { designService } from '../../services/design.service';
import { formatSuccess } from '../../utils/response';
import type { PartSelection } from '../../models/vehicle-design.model';

export const getDesignHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const design = await designService.getDesign(req.userId!);
    res.status(200).json(formatSuccess(design));
  } catch (err) { next(err); }
};

export const saveDesignHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { parts } = req.body as { parts: PartSelection[] };
    const design = await designService.saveDesign(req.userId!, parts);
    res.status(200).json(formatSuccess(design));
  } catch (err) { next(err); }
};
