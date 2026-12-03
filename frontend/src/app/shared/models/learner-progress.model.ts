import type { Level } from './course.model';

export interface LearnerProgress {
  readonly id: string;
  readonly userId: string;
  readonly courseId: string;
  readonly levels: readonly Level[];
  readonly courseCompleted: boolean;
}
