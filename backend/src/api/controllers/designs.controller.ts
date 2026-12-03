import type { Request, Response, NextFunction } from 'express';
import { designService } from '../../services/design.service';
import { formatSuccess } from '../../utils/response';

interface DesignBody { name?: unknown; parts?: unknown; installedParts?: unknown; }

export const listDesignsHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const designs = await designService.listDesigns(req.userId!);
    res.status(200).json(formatSuccess(designs));
  } catch (err) { next(err); }
};

export const createDesignHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, parts, installedParts } = (req.body ?? {}) as DesignBody;
    const design = await designService.createDesign(req.userId!, name, parts, installedParts);
    res.status(201).json(formatSuccess(design));
  } catch (err) { next(err); }
};

export const updateDesignHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, parts, installedParts } = (req.body ?? {}) as DesignBody;
    const design = await designService.updateDesign(req.userId!, req.params.id, name, parts, installedParts);
    res.status(200).json(formatSuccess(design));
  } catch (err) { next(err); }
};

export const deleteDesignHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await designService.deleteDesign(req.userId!, req.params.id);
    res.status(204).end();
  } catch (err) { next(err); }
};
