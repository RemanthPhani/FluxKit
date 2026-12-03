import { db } from '../config/db';
import type { User } from '../models/user.model';

export interface UserRepository {
  findAll(): User[];
  findById(id: string): User | undefined;
  findByEmail(email: string): User | undefined;
  create(data: Omit<User, 'id'>): User;
  update(id: string, updates: Partial<Omit<User, 'id'>>): User | undefined;
  delete(id: string): boolean;
}

export const userRepository: UserRepository = {
  findAll(): User[] {
    return Array.from(db.users.values());
  },
  findById(id: string): User | undefined {
    return db.users.get(id);
  },
  findByEmail(email: string): User | undefined {
    const normalised = email.toLowerCase();
    for (const user of db.users.values()) {
      if (user.email.toLowerCase() === normalised) return user;
    }
    return undefined;
  },
  create(data: Omit<User, 'id'>): User {
    const newUser: User = { ...data, id: crypto.randomUUID() };
    db.users.set(newUser.id, newUser);
    return newUser;
  },
  update(id: string, updates: Partial<Omit<User, 'id'>>): User | undefined {
    const existing = db.users.get(id);
    if (!existing) return undefined;
    const updated: User = { ...existing, ...updates };
    db.users.set(id, updated);
    return updated;
  },
  delete(id: string): boolean {
    return db.users.delete(id);
  },
};
