import { ChangeDetectionStrategy, Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import type { Course } from '../../shared/models/course.model';
import type { LearnerProgress } from '../../shared/models/learner-progress.model';

@Component({
  selector: 'fk-course-panel',
  standalone: true,
  imports: [],
  templateUrl: './course-panel.component.html',
  styleUrls: ['./course-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { tabindex: '0', role: 'button', '[attr.aria-label]': 'ariaLabel', '(click)': 'activate()', '(keydown.enter)': 'activate()' },
})
export class CoursePanelComponent {
  @Input({ required: true }) course!: Course;
  @Input() progress: LearnerProgress | null = null;
  @Output() panelActivated = new EventEmitter<Course>();

  get totalLevels(): number { return this.progress?.levels.length ?? this.course.topicCount; }
  get completedCount(): number { return this.progress?.levels.filter((l) => l.status === 'completed').length ?? 0; }
  get availableCount(): number { return this.progress?.levels.filter((l) => l.status === 'available').length ?? 0; }
  get completionPercentage(): number {
    const total = this.totalLevels;
    if (total === 0) return 0;
    return Math.round((this.completedCount / total) * 100);
  }
  get ariaLabel(): string {
    return `${this.course.courseTitle}: ${this.completedCount} of ${this.totalLevels} levels completed`;
  }

  @HostListener('keydown.space', ['$event'])
  onSpaceKey(event: Event): void { event.preventDefault(); this.activate(); }

  activate(): void { this.panelActivated.emit(this.course); }
}
