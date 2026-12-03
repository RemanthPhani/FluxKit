import { computeProgressAfterCompletion, progressService } from '../../src/services/progress.service';
import { learnerProgressRepository } from '../../src/repositories/learner-progress.repository';
import type { LearnerProgress } from '../../src/models/learner-progress.model';

function makeProgress(overrides: Partial<LearnerProgress> = {}): LearnerProgress {
  return { id: 'test-id', userId: 'user-1', courseId: 'course-1', levels: [{ levelIndex: 0, status: 'available' }, { levelIndex: 1, status: 'locked' }, { levelIndex: 2, status: 'locked' }], courseCompleted: false, createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-01T00:00:00.000Z', ...overrides };
}

describe('computeProgressAfterCompletion', () => {
  it('marks completed level as "completed"', () => { expect(computeProgressAfterCompletion(makeProgress(), 0).levels[0].status).toBe('completed'); });
  it('unlocks the next level', () => { expect(computeProgressAfterCompletion(makeProgress(), 0).levels[1].status).toBe('available'); });
  it('sets courseCompleted true when last level is completed', () => {
    const p = makeProgress({ levels: [{ levelIndex: 0, status: 'completed' }, { levelIndex: 1, status: 'completed' }, { levelIndex: 2, status: 'available' }] });
    expect(computeProgressAfterCompletion(p, 2).courseCompleted).toBe(true);
  });
  it('does not mutate the input', () => {
    const p = makeProgress();
    computeProgressAfterCompletion(p, 0);
    expect(p.levels[0].status).toBe('available');
  });
});

describe('progressService.getOrCreate', () => {
  beforeEach(() => { for (const r of learnerProgressRepository.findAll()) learnerProgressRepository.delete(r.id); });
  it('creates default progress on first call', async () => {
    const result = await progressService.getOrCreate('u1', 'c1', 3);
    expect(result.levels[0].status).toBe('available');
    expect(result.levels[1].status).toBe('locked');
  });
  it('returns existing record on second call without duplicate', async () => {
    const first = await progressService.getOrCreate('u2', 'c2', 3);
    const second = await progressService.getOrCreate('u2', 'c2', 3);
    expect(second.id).toBe(first.id);
  });
});
