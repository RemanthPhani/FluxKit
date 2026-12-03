import { orderRepository } from '../../src/repositories/order.repository';
import { db } from '../../src/config/db';
import type { Order } from '../../src/models/order.model';

beforeEach(() => { db.orders.clear(); });

function seedOrder(overrides: Partial<Omit<Order, 'id'>> = {}): Order {
  return orderRepository.create({ userId: 'user-1', designSnapshot: [{ partName: 'body', styleId: 'sport', color: '#ff0000' }], lines: [], totalPriceEur: 0, weightKg: 0, powerHp: 0, createdAt: '2024-01-01T00:00:00.000Z', ...overrides });
}

describe('orderRepository.findAll', () => {
  it('returns an empty array when empty', () => { expect(orderRepository.findAll()).toEqual([]); });
  it('returns all stored orders', () => {
    const a = seedOrder({ userId: 'user-1' }); const b = seedOrder({ userId: 'user-2' });
    expect(orderRepository.findAll()).toEqual(expect.arrayContaining([a, b]));
  });
});

describe('orderRepository.findByUser', () => {
  it('returns all orders for the given userId', () => {
    const a = seedOrder({ userId: 'user-1' }); const b = seedOrder({ userId: 'user-1' }); seedOrder({ userId: 'user-2' });
    expect(orderRepository.findByUser('user-1')).toEqual(expect.arrayContaining([a, b]));
  });
  it('returns an empty array when user has no orders', () => { expect(orderRepository.findByUser('user-99')).toEqual([]); });
});

describe('orderRepository.create', () => {
  it('stores and returns the order with a generated UUID', () => {
    const order = seedOrder();
    expect(typeof order.id).toBe('string');
    expect(orderRepository.findById(order.id)).toEqual(order);
  });
});

describe('orderRepository.delete', () => {
  it('removes the order and returns true', () => {
    const order = seedOrder();
    expect(orderRepository.delete(order.id)).toBe(true);
    expect(orderRepository.findById(order.id)).toBeUndefined();
  });
  it('returns false for an unknown id', () => { expect(orderRepository.delete('nonexistent')).toBe(false); });
});
