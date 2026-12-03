import fc from 'fast-check';
import { computeProgressAfterCompletion } from '../../src/services/progress.service';
import type { LearnerProgress, LevelStatus } from '../../src/models/learner-progress.model';

function buildProgress(levelCount: number): LearnerProgress {
  return {
    id: 'pbt-id', userId: 'pbt-user', courseId: 'pbt-course',
    levels: Array.from({ length: levelCount }, (_, i) => ({ levelIndex: i, status: (i === 0 ? 'available' : 'locked') as LevelStatus })),
    courseCompleted: false, createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-01T00:00:00.000Z',
  };
}

describe('Property 6: Level Completion State Transition', () => {
  it('correct transitions for any valid progress and completedIndex', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20 }).chain((levelCount) =>
          fc.integer({ min: 0, max: levelCount - 1 }).map((completedIndex) => ({ levelCount, completedIndex }))
        ),
        ({ levelCount, completedIndex }) => {
          const progress = buildProgress(levelCount);
          const originalStatuses = progress.levels.map((l) => l.status);
          const result = computeProgressAfterCompletion(progress, completedIndex);
          expect(result.levels[completedIndex].status).toBe('completed');
          if (completedIndex < levelCount - 1) expect(result.levels[completedIndex + 1].status).toBe('available');
          if (completedIndex === levelCount - 1) expect(result.courseCompleted).toBe(true);
          else expect(result.courseCompleted).toBe(false);
          expect(progress.levels.map((l) => l.status)).toEqual(originalStatuses);
        },
      ),
      { numRuns: 100 },
    );
  });
});
