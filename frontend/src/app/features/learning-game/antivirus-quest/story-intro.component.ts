import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'fk-story-intro',
  standalone: true,
  imports: [],
  templateUrl: './story-intro.component.html',
  styleUrl: './story-intro.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fk-halloween-theme' },
})
export class StoryIntroComponent {
  @Input() levelIndex: number = 0;
  @Input() topicTitle: string = '';
  @Input() topicSummary: string = '';
  @Output() readonly dismissed = new EventEmitter<void>();

  get displayLevelNumber(): number { return this.levelIndex + 1; }
  onStartLevel(): void { this.dismissed.emit(); }
}
