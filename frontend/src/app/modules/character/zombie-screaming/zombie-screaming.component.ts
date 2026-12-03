import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, OnDestroy, Output, signal } from '@angular/core';
import type { ScreamEvent } from './zombie-screaming.model';

@Component({
  selector: 'fk-zombie-screaming',
  standalone: true,
  imports: [],
  templateUrl: './zombie-screaming.component.html',
  styleUrl: './zombie-screaming.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ZombieScreamingComponent implements OnChanges, OnDestroy {
  @Input() isScreaming: boolean = false;
  @Input() displayDurationMs: number = 900;
  @Output() readonly screamComplete = new EventEmitter<ScreamEvent>();

  readonly active = signal(false);
  private dismissTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnChanges(): void {
    if (this.isScreaming && !this.active()) {
      this.active.set(true);
      if (this.dismissTimer !== null) clearTimeout(this.dismissTimer);
      this.dismissTimer = setTimeout(() => {
        this.active.set(false);
        this.dismissTimer = null;
        this.screamComplete.emit({ timestamp: performance.now() });
      }, this.displayDurationMs);
    }
  }

  ngOnDestroy(): void {
    if (this.dismissTimer !== null) clearTimeout(this.dismissTimer);
  }
}
