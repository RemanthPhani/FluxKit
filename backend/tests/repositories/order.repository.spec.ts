import { orderRepository } from '../../src/repositories/order.repository';
import { db } from '../../src/config/db';
import type { Order } from '../../src/models/order.model';

beforeEach(() => { db.orders.clear(); });

function seedOrder(overrides: Partial<Omit<Order, 'id'>> = {}): Order {
  return orderRepository.create({
    userId: 'user-1',
    designSnapshot: [{ partName: 'body', styleId: 'sport', color: '#ff0000' }],
    lines: [], totalPriceEur: 0, weightKg: 0, powerHp: 0,
    createdAt: '2024-01-01T00:00:00.000Z', ...overrides,
  });
}

describe('orderRepository.findByUser', () => {
  it('returns all orders for the user', () => { seedOrder(); seedOrder(); seedOrder({ userId: 'user-2' }); expect(orderRepository.findByUser('user-1')).toHaveLength(2); });
  it('returns empty array when user has no orders', () => { expect(orderRepository.findByUser('user-99')).toEqual([]); });
});

describe('orderRepository.create', () => {
  it('creates order with generated id', () => { const o = seedOrder(); expect(o.id).toBeDefined(); });
  it('generates unique IDs', () => { const a = seedOrder(); const b = seedOrder(); expect(a.id).not.toBe(b.id); });
});

describe('orderRepository.delete', () => {
  it('removes order and returns true', () => { const o = seedOrder(); expect(orderRepository.delete(o.id)).toBe(true); });
  it('returns false for unknown id', () => { expect(orderRepository.delete('nonexistent')).toBe(false); });
});
