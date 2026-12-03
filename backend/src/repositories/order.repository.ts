import { db } from '../config/db';
import type { Order } from '../models/order.model';

export interface OrderRepository {
  findAll(): Order[];
  findById(id: string): Order | undefined;
  findByUser(userId: string): Order[];
  create(data: Omit<Order, 'id'>): Order;
  delete(id: string): boolean;
}

export const orderRepository: OrderRepository = {
  findAll(): Order[] {
    return Array.from(db.orders.values());
  },
  findById(id: string): Order | undefined {
    return db.orders.get(id);
  },
  findByUser(userId: string): Order[] {
    const result: Order[] = [];
    for (const order of db.orders.values()) {
      if (order.userId === userId) result.push(order);
    }
    return result;
  },
  create(data: Omit<Order, 'id'>): Order {
    const newOrder: Order = { ...data, id: crypto.randomUUID() };
    db.orders.set(newOrder.id, newOrder);
    return newOrder;
  },
  delete(id: string): boolean {
    return db.orders.delete(id);
  },
};
