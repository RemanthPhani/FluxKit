import { db } from '../config/db';
import type { LearnerProgress } from '../models/learner-progress.model';

export interface LearnerProgressRepository {
  findAll(): LearnerProgress[];
  findById(id: string): LearnerProgress | undefined;
  findByUserAndCourse(userId: string, courseId: string): LearnerProgress | undefined;
  create(data: Omit<LearnerProgress, 'id'>): LearnerProgress;
  update(id: string, updates: Partial<Omit<LearnerProgress, 'id'>>): LearnerProgress | undefined;
  delete(id: string): boolean;
}

export const learnerProgressRepository: LearnerProgressRepository = {
  findAll(): LearnerProgress[] {
    return Array.from(db.learnerProgress.values());
  },
  findById(id: string): LearnerProgress | undefined {
    return db.learnerProgress.get(id);
  },
  findByUserAndCourse(userId: string, courseId: string): LearnerProgress | undefined {
    for (const record of db.learnerProgress.values()) {
      if (record.userId === userId && record.courseId === courseId) return record;
    }
    return undefined;
  },
  create(data: Omit<LearnerProgress, 'id'>): LearnerProgress {
    const newRecord: LearnerProgress = { ...data, id: crypto.randomUUID() };
    db.learnerProgress.set(newRecord.id, newRecord);
    return newRecord;
  },
  update(id: string, updates: Partial<Omit<LearnerProgress, 'id'>>): LearnerProgress | undefined {
    const existing = db.learnerProgress.get(id);
    if (!existing) return undefined;
    const updated: LearnerProgress = { ...existing, ...updates };
    db.learnerProgress.set(id, updated);
    return updated;
  },
  delete(id: string): boolean {
    return db.learnerProgress.delete(id);
  },
};
