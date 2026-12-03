import type { Request, Response, NextFunction } from 'express';
import { orderService } from '../../services/order.service';
import { formatSuccess } from '../../utils/response';
import { ValidationError } from '../../utils/errors';

export const placeOrderHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const designId: unknown = (req.body as { designId?: unknown } | undefined)?.designId;
    if (designId !== undefined && typeof designId !== 'string') throw new ValidationError('"designId" must be a string.');
    const order = await orderService.placeOrder(req.userId!, designId || undefined);
    res.status(201).json(formatSuccess(order));
  } catch (err) { next(err); }
};

export const listOrdersHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orders = await orderService.listOrders(req.userId!);
    res.status(200).json(formatSuccess(orders));
  } catch (err) { next(err); }
};
