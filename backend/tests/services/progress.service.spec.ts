import { computeProgressAfterCompletion, progressService } from '../../src/services/progress.service';
import { learnerProgressRepository } from '../../src/repositories/learner-progress.repository';
import type { LearnerProgress } from '../../src/models/learner-progress.model';

function makeProgress(overrides: Partial<LearnerProgress> = {}): LearnerProgress {
  return {
    id: 'test-id', userId: 'user-1', courseId: 'course-1',
    levels: [{ levelIndex: 0, status: 'available' }, { levelIndex: 1, status: 'locked' }, { levelIndex: 2, status: 'locked' }],
    courseCompleted: false, createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('computeProgressAfterCompletion', () => {
  it('marks completed level as completed', () => { const r = computeProgressAfterCompletion(makeProgress(), 0); expect(r.levels[0].status).toBe('completed'); });
  it('unlocks next level', () => { const r = computeProgressAfterCompletion(makeProgress(), 0); expect(r.levels[1].status).toBe('available'); });
  it('sets courseCompleted true when last level', () => { const p = makeProgress({ levels: [{ levelIndex: 0, status: 'available' }] }); expect(computeProgressAfterCompletion(p, 0).courseCompleted).toBe(true); });
  it('does not mutate input', () => { const p = makeProgress(); const orig = p.levels[0].status; computeProgressAfterCompletion(p, 0); expect(p.levels[0].status).toBe(orig); });
  it('returns new object reference', () => { const p = makeProgress(); expect(computeProgressAfterCompletion(p, 0)).not.toBe(p); });
});

describe('progressService.getOrCreate', () => {
  beforeEach(() => { for (const r of learnerProgressRepository.findAll()) learnerProgressRepository.delete(r.id); });

  it('creates default record with level 0 available', async () => {
    const r = await progressService.getOrCreate('u1', 'c1', 3);
    expect(r.levels[0].status).toBe('available');
    expect(r.levels[1].status).toBe('locked');
    expect(r.levels[2].status).toBe('locked');
  });

  it('returns existing record on second call', async () => {
    const first = await progressService.getOrCreate('u2', 'c2', 3);
    const second = await progressService.getOrCreate('u2', 'c2', 3);
    expect(second.id).toBe(first.id);
  });
});
