import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'fk-hud',
  standalone: true,
  imports: [],
  templateUrl: './hud.component.html',
  styleUrl: './hud.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HudComponent {
  @Input() health: number = 100;
  @Input() maxHealth: number = 100;
  @Input() keyCount: number = 0;
  @Input() totalKeys: number = 0;
  @Input() score: number = 0;

  get healthPercent(): number {
    if (this.maxHealth <= 0) return 0;
    return Math.min(100, Math.max(0, (this.health / this.maxHealth) * 100));
  }
}
