import { learnerProgressRepository } from '../../src/repositories/learner-progress.repository';
import { db } from '../../src/config/db';
import type { LearnerProgress } from '../../src/models/learner-progress.model';

beforeEach(() => { db.learnerProgress.clear(); });

function seedProgress(overrides: Partial<Omit<LearnerProgress, 'id'>> = {}): LearnerProgress {
  return learnerProgressRepository.create({ userId: 'user-1', courseId: 'course-1', levels: [{ levelIndex: 0, status: 'available' }], courseCompleted: false, createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-01T00:00:00.000Z', ...overrides });
}

describe('learnerProgressRepository.findAll', () => {
  it('returns an empty array when empty', () => { expect(learnerProgressRepository.findAll()).toEqual([]); });
  it('returns all stored records', () => {
    const a = seedProgress({ userId: 'user-1', courseId: 'course-a' });
    const b = seedProgress({ userId: 'user-2', courseId: 'course-b' });
    expect(learnerProgressRepository.findAll()).toEqual(expect.arrayContaining([a, b]));
  });
});

describe('learnerProgressRepository.findByUserAndCourse', () => {
  it('returns the matching record', () => {
    const record = seedProgress({ userId: 'user-1', courseId: 'course-1' });
    expect(learnerProgressRepository.findByUserAndCourse('user-1', 'course-1')).toEqual(record);
  });
  it('returns undefined when no record exists', () => {
    expect(learnerProgressRepository.findByUserAndCourse('user-99', 'course-99')).toBeUndefined();
  });
});

describe('learnerProgressRepository.create', () => {
  it('stores the record and returns it with a generated id', () => {
    const created = seedProgress();
    expect(typeof created.id).toBe('string');
    expect(learnerProgressRepository.findById(created.id)).toEqual(created);
  });
});

describe('learnerProgressRepository.update', () => {
  it('updates specified fields and persists the change', () => {
    const record = seedProgress();
    const updated = learnerProgressRepository.update(record.id, { courseCompleted: true });
    expect(updated!.courseCompleted).toBe(true);
    expect(learnerProgressRepository.findById(record.id)!.courseCompleted).toBe(true);
  });
  it('returns undefined for an unknown id', () => {
    expect(learnerProgressRepository.update('nonexistent', { courseCompleted: true })).toBeUndefined();
  });
});

describe('learnerProgressRepository.delete', () => {
  it('removes the record and returns true', () => {
    const record = seedProgress();
    expect(learnerProgressRepository.delete(record.id)).toBe(true);
    expect(learnerProgressRepository.findById(record.id)).toBeUndefined();
  });
  it('returns false for an unknown id', () => { expect(learnerProgressRepository.delete('nonexistent')).toBe(false); });
});
