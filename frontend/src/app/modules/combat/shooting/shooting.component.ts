import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnDestroy, OnInit, Output, signal } from '@angular/core';
import type { HitEvent } from './shooting.model';

@Component({
  selector: 'fk-shooting',
  standalone: true,
  imports: [],
  templateUrl: './shooting.component.html',
  styleUrl: './shooting.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShootingComponent implements OnInit, OnDestroy {
  @Input() ammo: number = 30;
  @Input() fireRateMs: number = 250;
  @Output() readonly fired = new EventEmitter<void>();
  @Output() readonly hit = new EventEmitter<HitEvent>();
  @Output() readonly miss = new EventEmitter<void>();

  readonly isFiring = signal(false);
  private lastFireTime = 0;
  private flashTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly onClick = (e: MouseEvent): void => { if (e.button === 0) this.fire(); };
  private readonly onKeydown = (e: KeyboardEvent): void => { if (e.code === 'Space' && !e.repeat) this.fire(); };

  ngOnInit(): void { window.addEventListener('click', this.onClick); window.addEventListener('keydown', this.onKeydown); }
  ngOnDestroy(): void { window.removeEventListener('click', this.onClick); window.removeEventListener('keydown', this.onKeydown); if (this.flashTimer !== null) clearTimeout(this.flashTimer); }

  private fire(): void {
    const now = performance.now();
    if (now - this.lastFireTime < this.fireRateMs) return;
    if (this.ammo <= 0) return;
    this.lastFireTime = now;
    this.isFiring.set(true);
    this.fired.emit();
    if (this.flashTimer !== null) clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => { this.isFiring.set(false); this.flashTimer = null; }, Math.min(this.fireRateMs * 0.55, 140));
    this.miss.emit();
  }
}
