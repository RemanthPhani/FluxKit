import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'fk-level-complete',
  standalone: true,
  imports: [],
  templateUrl: './level-complete.component.html',
  styleUrl: './level-complete.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fk-halloween-theme' },
})
export class LevelCompleteComponent {
  @Input() score: number = 0;
  @Input() isLastLevel: boolean = false;
  @Output() readonly continued = new EventEmitter<void>();

  get headingText(): string { return this.isLastLevel ? 'Course Complete! 🏆' : 'Level Complete! 🎉'; }
  get buttonText(): string { return this.isLastLevel ? 'Return to Courses' : 'Continue to Next Level'; }
  get buttonAriaLabel(): string { return this.buttonText; }
  onContinue(): void { this.continued.emit(); }
}
