import { Injectable, type Signal, signal } from '@angular/core';

@Injectable()
export class AntivirusQuestService {
  private readonly scoreSignal = signal<number>(0);
  private readonly healthSignal = signal<number>(100);
  private readonly keyCountSignal = signal<number>(0);
  private readonly totalKeysSignal = signal<number>(0);

  readonly score$: Signal<number> = this.scoreSignal.asReadonly();
  readonly health$: Signal<number> = this.healthSignal.asReadonly();
  readonly keyCount$: Signal<number> = this.keyCountSignal.asReadonly();
  readonly totalKeys$: Signal<number> = this.totalKeysSignal.asReadonly();

  initLevel(totalKeys: number): void {
    this.scoreSignal.set(0);
    this.healthSignal.set(100);
    this.keyCountSignal.set(0);
    this.totalKeysSignal.set(totalKeys);
  }

  addScore(points: number): void { this.scoreSignal.update((s) => s + points); }

  takeDamage(amount: number): void { this.healthSignal.update((h) => Math.max(0, h - amount)); }

  collectKey(): void { this.keyCountSignal.update((k) => Math.min(this.totalKeysSignal(), k + 1)); }

  isPlayerDead(): boolean { return this.healthSignal() === 0; }

  hasAllKeys(): boolean { return this.keyCountSignal() === this.totalKeysSignal(); }

  countKeys(topicSummary: string): number {
    const words = topicSummary.trim().split(/\s+/).filter((w) => w.length > 0);
    return Math.max(1, Math.min(50, words.length));
  }

  getEnvironmentIndex(levelIndex: number): number { return levelIndex % 5; }

  extractKeys(topicSummary: string): readonly string[] {
    return topicSummary.trim().split(/\s+/).filter((w) => w.length > 0).slice(0, 50);
  }

  validateKeyArrangement(submission: readonly string[], topicSummary: string): boolean {
    const canonical = this.extractKeys(topicSummary);
    if (submission.length !== canonical.length) return false;
    return submission.every((word, i) => word === canonical[i]);
  }
}
