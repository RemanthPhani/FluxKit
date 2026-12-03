import { db } from '../config/db';
import type { Session } from '../models/session.model';

export interface SessionRepository {
  findAll(): Session[];
  findById(id: string): Session | undefined;
  create(userId: string): Session;
  invalidate(id: string): Session | undefined;
  delete(id: string): boolean;
}

export const sessionRepository: SessionRepository = {
  findAll(): Session[] {
    return Array.from(db.sessions.values());
  },
  findById(id: string): Session | undefined {
    const session = db.sessions.get(id);
    if (!session || session.invalidatedAt !== undefined) return undefined;
    return session;
  },
  create(userId: string): Session {
    const newSession: Session = { id: crypto.randomUUID(), userId, createdAt: new Date().toISOString() };
    db.sessions.set(newSession.id, newSession);
    return newSession;
  },
  invalidate(id: string): Session | undefined {
    const existing = db.sessions.get(id);
    if (!existing) return undefined;
    const invalidated: Session = { ...existing, invalidatedAt: new Date().toISOString() };
    db.sessions.set(id, invalidated);
    return invalidated;
  },
  delete(id: string): boolean {
    return db.sessions.delete(id);
  },
};
