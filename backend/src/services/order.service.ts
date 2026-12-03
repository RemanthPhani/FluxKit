import { designService } from './design.service';
import { orderRepository } from '../repositories/order.repository';
import { vehicleConfig } from '../config/vehicle-config-loader';
import { AppError, ValidationError } from '../utils/errors';
import type { Order, OrderLine } from '../models/order.model';
import type { PartSelection } from '../models/vehicle-design.model';

function priceLines(parts: readonly PartSelection[]): { lines: OrderLine[]; totalPriceEur: number; weightKg: number; powerHp: number } {
  if (!vehicleConfig) throw new Error('vehicleConfig has not been initialised.');
  const lines: OrderLine[] = [];
  let totalPriceEur = 0, weightKg = 0, powerHp = 0;
  for (const selection of parts) {
    const style = vehicleConfig.parts.find((p) => p.partName === selection.partName)?.styleTypes.find((s) => s.styleId === selection.styleId);
    if (!style) throw new ValidationError(`Your saved design has an option that is no longer available ("${selection.partName}" / "${selection.styleId}"). Please save your design again.`);
    const priceEur = style.price ?? 0;
    lines.push({ partName: selection.partName, styleId: selection.styleId, styleName: style.styleName, color: selection.color, priceEur });
    totalPriceEur += priceEur;
    weightKg += style.weightKg ?? 0;
    powerHp += style.powerHp ?? 0;
  }
  return { lines, totalPriceEur, weightKg, powerHp };
}

export const orderService = {
  async placeOrder(userId: string, designId?: string): Promise<Order> {
    const design = designId ? await designService.getDesignById(userId, designId) : await designService.getDesign(userId);
    if (!design.id) throw new ValidationError('Save your design before placing an order.');
    const designSnapshot = design.parts.map((p) => ({ ...p }));
    const priced = priceLines(designSnapshot);
    try { return orderRepository.create({ userId, designSnapshot, ...priced, createdAt: new Date().toISOString() }); }
    catch { throw new AppError('ORDER_CREATE_FAILED', 'Failed to create the order. Please try again.', 500); }
  },
  async listOrders(userId: string): Promise<Order[]> {
    return orderRepository.findByUser(userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
};
