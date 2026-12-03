import type { Observable } from 'rxjs';

export interface GameFormat {
  initialize(topicTitle: string, topicSummary: string, levelIndex: number): void;
  readonly levelComplete$: Observable<void>;
}
