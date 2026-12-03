import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnDestroy, OnInit, Output, signal } from '@angular/core';
import type { MovementDirection } from './man-running.model';

@Component({
  selector: 'fk-man-running',
  standalone: true,
  imports: [],
  templateUrl: './man-running.component.html',
  styleUrl: './man-running.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManRunningComponent implements OnInit, OnDestroy {
  @Input() speed: number = 1;
  @Output() readonly directionChanged = new EventEmitter<MovementDirection>();
  readonly direction = signal<MovementDirection>({ forward: false, backward: false, left: false, right: false });

  get isMoving(): boolean { const d = this.direction(); return d.forward || d.backward || d.left || d.right; }

  private readonly onKeydown = (e: KeyboardEvent): void => { this.updateKey(e.code, true); };
  private readonly onKeyup = (e: KeyboardEvent): void => { this.updateKey(e.code, false); };

  ngOnInit(): void { window.addEventListener('keydown', this.onKeydown); window.addEventListener('keyup', this.onKeyup); }
  ngOnDestroy(): void { window.removeEventListener('keydown', this.onKeydown); window.removeEventListener('keyup', this.onKeyup); }

  private updateKey(code: string, pressed: boolean): void {
    const prev = this.direction();
    let next: MovementDirection;
    switch (code) {
      case 'KeyW': case 'ArrowUp':    next = { ...prev, forward:  pressed }; break;
      case 'KeyS': case 'ArrowDown':  next = { ...prev, backward: pressed }; break;
      case 'KeyA': case 'ArrowLeft':  next = { ...prev, left:     pressed }; break;
      case 'KeyD': case 'ArrowRight': next = { ...prev, right:    pressed }; break;
      default: return;
    }
    if (next.forward !== prev.forward || next.backward !== prev.backward || next.left !== prev.left || next.right !== prev.right) {
      this.direction.set(next);
      this.directionChanged.emit(next);
    }
  }
}
