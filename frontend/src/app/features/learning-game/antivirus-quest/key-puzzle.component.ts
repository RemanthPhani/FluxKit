import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, signal } from '@angular/core';

@Component({
  selector: 'fk-key-puzzle',
  standalone: true,
  imports: [],
  templateUrl: './key-puzzle.component.html',
  styleUrl: './key-puzzle.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fk-halloween-theme' },
})
export class KeyPuzzleComponent {
  @Input() keyWord: string = '';
  @Input() keyIndex: number = 1;
  @Input() totalKeys: number = 1;
  @Output() readonly keyCollected = new EventEmitter<string>();

  onCollect(): void { this.keyCollected.emit(this.keyWord); }
}
