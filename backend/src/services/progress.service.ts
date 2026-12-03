import { learnerProgressRepository } from '../repositories/learner-progress.repository';
import type { LearnerProgress, LevelProgress } from '../models/learner-progress.model';

export function computeProgressAfterCompletion(progress: LearnerProgress, completedIndex: number): LearnerProgress {
  const newLevels: LevelProgress[] = progress.levels.map((level) => ({ ...level }));
  newLevels[completedIndex].status = 'completed';
  const isLastLevel = completedIndex + 1 >= newLevels.length;
  if (!isLastLevel) newLevels[completedIndex + 1].status = 'available';
  return { ...progress, levels: newLevels, courseCompleted: isLastLevel ? true : progress.courseCompleted, updatedAt: new Date().toISOString() };
}

export const progressService = {
  async getOrCreate(userId: string, courseId: string, topicCount: number): Promise<LearnerProgress> {
    const existing = learnerProgressRepository.findByUserAndCourse(userId, courseId);
    if (existing) return existing;
    const levels: LevelProgress[] = Array.from({ length: topicCount }, (_, i) => ({ levelIndex: i, status: i === 0 ? 'available' : 'locked' as 'available' | 'locked' }));
    const now = new Date().toISOString();
    return learnerProgressRepository.create({ userId, courseId, levels, courseCompleted: false, createdAt: now, updatedAt: now });
  },
};
