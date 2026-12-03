import { learnerProgressRepository } from '../../src/repositories/learner-progress.repository';
import { db } from '../../src/config/db';
import type { LearnerProgress } from '../../src/models/learner-progress.model';

beforeEach(() => { db.learnerProgress.clear(); });

function seedProgress(overrides: Partial<Omit<LearnerProgress, 'id'>> = {}): LearnerProgress {
  return learnerProgressRepository.create({
    userId: 'user-1', courseId: 'course-1',
    levels: [{ levelIndex: 0, status: 'available' }],
    courseCompleted: false, createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  });
}

describe('learnerProgressRepository.findByUserAndCourse', () => {
  it('returns matching record', () => { const r = seedProgress(); expect(learnerProgressRepository.findByUserAndCourse('user-1', 'course-1')).toEqual(r); });
  it('returns undefined when no record exists', () => { expect(learnerProgressRepository.findByUserAndCourse('user-99', 'course-99')).toBeUndefined(); });
});

describe('learnerProgressRepository.create', () => {
  it('stores record with generated id', () => { const r = seedProgress(); expect(r.id).toBeDefined(); });
});

describe('learnerProgressRepository.update', () => {
  it('updates specified fields', () => { const r = seedProgress(); const u = learnerProgressRepository.update(r.id, { courseCompleted: true }); expect(u!.courseCompleted).toBe(true); });
  it('returns undefined for unknown id', () => { expect(learnerProgressRepository.update('nonexistent', { courseCompleted: true })).toBeUndefined(); });
});

describe('learnerProgressRepository.delete', () => {
  it('removes record and returns true', () => { const r = seedProgress(); expect(learnerProgressRepository.delete(r.id)).toBe(true); });
  it('returns false for unknown id', () => { expect(learnerProgressRepository.delete('nonexistent')).toBe(false); });
});
