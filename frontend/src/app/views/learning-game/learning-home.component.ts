import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LearningGameHomeComponent } from '../../features/learning-game/learning-game-home.component';

@Component({
  selector: 'fk-learning-home',
  standalone: true,
  imports: [LearningGameHomeComponent],
  template: `<fk-learning-game-home />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearningHomeComponent {}
