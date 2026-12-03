export type LevelStatus = 'locked' | 'available' | 'completed';

export interface Level {
  readonly levelIndex: number;
  readonly status: LevelStatus;
}

export interface Topic {
  readonly topicTitle: string;
  readonly topicSummary: string;
  readonly gameFormat: string;
}

export interface Course {
  readonly courseId: string;
  readonly courseTitle: string;
  readonly topics: readonly Topic[];
  readonly topicCount: number;
}
