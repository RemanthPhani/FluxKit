import type { DesignState } from './vehicle-config.model';

export interface SavedDesign {
  readonly id: string;
  readonly name: string;
  readonly savedAt: string;
  readonly design: DesignState;
  readonly installedParts: readonly string[];
}

export interface ActiveDesign {
  readonly id: string;
  readonly name: string;
  readonly savedAt: string;
  readonly installedParts: readonly string[];
}
