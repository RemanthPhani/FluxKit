export interface Topic {
  readonly topicTitle: string;
  readonly topicSummary: string;
}

export interface Course {
  readonly courseId: string;
  readonly courseTitle: string;
  readonly topics: readonly Topic[];
  readonly gameFormat: string;
}
