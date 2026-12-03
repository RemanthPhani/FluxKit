import { ChangeDetectionStrategy, Component, computed, EventEmitter, Input, OnChanges, Output, signal } from '@angular/core';
import type { DangerLevel, DangerLevelChangedEvent } from './zombie-running.model';

@Component({
  selector: 'fk-zombie-running',
  standalone: true,
  imports: [],
  templateUrl: './zombie-running.component.html',
  styleUrl: './zombie-running.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ZombieRunningComponent implements OnChanges {
  @Input() zombieCount: number = 0;
  @Input() maxZombies: number = 3;
  @Output() readonly dangerLevelChanged = new EventEmitter<DangerLevelChangedEvent>();

  readonly count = signal(0);
  readonly max = signal(3);

  readonly dangerLevel = computed<DangerLevel>(() => {
    const c = this.count();
    if (c === 0) return 'clear';
    const ratio = c / Math.max(1, this.max());
    if (ratio >= 0.66 || c >= 3) return 'critical';
    if (ratio >= 0.33 || c >= 2) return 'danger';
    return 'caution';
  });

  readonly hasThreats = computed(() => this.count() > 0);

  readonly levelLabel = computed(() => {
    switch (this.dangerLevel()) {
      case 'critical': return '⚠ CRITICAL';
      case 'danger': return '⚠ DANGER';
      case 'caution': return '! CAUTION';
      default: return '✓ CLEAR';
    }
  });

  private lastLevel: DangerLevel = 'clear';

  ngOnChanges(): void {
    this.count.set(Math.max(0, this.zombieCount));
    this.max.set(Math.max(1, this.maxZombies));
    const next = this.dangerLevel();
    if (next !== this.lastLevel) {
      this.lastLevel = next;
      this.dangerLevelChanged.emit({ level: next, zombieCount: this.zombieCount });
    }
  }
}
