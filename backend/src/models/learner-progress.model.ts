export type LevelStatus = 'locked' | 'available' | 'completed';

export interface LevelProgress {
  readonly levelIndex: number;
  status: LevelStatus;
}

export interface LearnerProgress {
  readonly id: string;
  userId: string;
  courseId: string;
  levels: LevelProgress[];
  courseCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}
