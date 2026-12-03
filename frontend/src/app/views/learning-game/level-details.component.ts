import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LevelDetailsComponent } from '../../features/learning-game/level-details.component';
import type { LevelActivatedEvent } from '../../features/learning-game/level-details.component';

@Component({
  selector: 'fk-level-details-view',
  standalone: true,
  imports: [LevelDetailsComponent],
  template: `<fk-level-details (levelActivated)="onLevelActivated($event)" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LevelDetailsViewComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  onLevelActivated(event: LevelActivatedEvent): void {
    const courseId = this.route.snapshot.paramMap.get('courseId') ?? '';
    this.router.navigate(['/courses', courseId, 'levels', event.levelIndex, 'play']);
  }
}
