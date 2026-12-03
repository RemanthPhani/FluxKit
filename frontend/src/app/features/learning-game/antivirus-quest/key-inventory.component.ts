import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, signal, SimpleChanges } from '@angular/core';

@Component({
  selector: 'fk-key-inventory',
  standalone: true,
  imports: [],
  templateUrl: './key-inventory.component.html',
  styleUrl: './key-inventory.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fk-halloween-theme' },
})
export class KeyInventoryComponent implements OnChanges {
  @Input() collectedWords: string[] = [];
  @Input() totalKeys: number = 0;
  @Output() readonly passphraseSubmitted = new EventEmitter<string>();
  readonly orderedWords = signal<string[]>([]);
  private dragFromIndex: number = -1;

  get collectedWordStates(): ReadonlyArray<{ word: string; placed: boolean }> {
    const placedCounts = new Map<string, number>();
    for (const w of this.orderedWords()) placedCounts.set(w, (placedCounts.get(w) ?? 0) + 1);
    return this.collectedWords.map((word) => {
      const count = placedCounts.get(word) ?? 0;
      if (count > 0) { placedCounts.set(word, count - 1); return { word, placed: true }; }
      return { word, placed: false };
    });
  }

  get lockedSlotCount(): number { return Math.max(0, this.totalKeys - this.collectedWords.length); }
  get lockedSlots(): ReadonlyArray<number> { return Array.from({ length: this.lockedSlotCount }, (_, i) => i); }
  get isSubmitEnabled(): boolean { return this.totalKeys > 0 && this.orderedWords().length === this.totalKeys; }

  ngOnChanges(changes: SimpleChanges): void { if (changes['collectedWords']) this.pruneOrderedWords(); }

  private pruneOrderedWords(): void {
    const ordered = this.orderedWords();
    const pool = [...this.collectedWords];
    const valid: string[] = [];
    for (const word of ordered) { const idx = pool.indexOf(word); if (idx !== -1) { valid.push(word); pool.splice(idx, 1); } }
    if (valid.length !== ordered.length) this.orderedWords.set(valid);
  }

  addWord(word: string): void { if (this.orderedWords().length < this.totalKeys) this.orderedWords.update((words) => [...words, word]); }
  removeWord(index: number): void { this.orderedWords.update((words) => words.filter((_, i) => i !== index)); }
  submitPassphrase(): void { if (this.isSubmitEnabled) this.passphraseSubmitted.emit(this.orderedWords().join(' ')); }
  onDragStart(index: number): void { this.dragFromIndex = index; }
  onDragOver(event: DragEvent): void { event.preventDefault(); }
  onDrop(toIndex: number): void {
    if (this.dragFromIndex === -1 || this.dragFromIndex === toIndex) { this.dragFromIndex = -1; return; }
    const words = [...this.orderedWords()];
    const [moved] = words.splice(this.dragFromIndex, 1);
    words.splice(toIndex, 0, moved);
    this.orderedWords.set(words);
    this.dragFromIndex = -1;
  }
  onDragEnd(): void { this.dragFromIndex = -1; }
  trackByIndex(index: number): number { return index; }
}
