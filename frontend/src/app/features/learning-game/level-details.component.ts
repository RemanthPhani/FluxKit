import { ChangeDetectionStrategy, Component, DestroyRef, EventEmitter, OnInit, Output, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { LoaderComponent } from '../../modules/ui/loader';
import { SpookyBackdropComponent } from '../../shared/components/spooky-backdrop/spooky-backdrop.component';
import { LearningGameService } from './learning-game.service';
import type { Course, Level, LevelStatus, Topic } from '../../shared/models/course.model';
import type { LearnerProgress } from '../../shared/models/learner-progress.model';

export interface LevelActivatedEvent {
  readonly levelIndex: number;
  readonly topic: Topic;
}

@Component({
  selector: 'fk-level-details',
  standalone: true,
  imports: [LoaderComponent, SpookyBackdropComponent],
  templateUrl: './level-details.component.html',
  styleUrl: './level-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fk-halloween-theme' },
})
export class LevelDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);
  private readonly service = inject(LearningGameService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly course = signal<Course | null>(null);
  readonly progress = signal<LearnerProgress | null>(null);

  @Output() readonly levelActivated = new EventEmitter<LevelActivatedEvent>();

  signOut(): void { this.authService.logout().subscribe({ complete: () => this.router.navigate(['/login']) }); }
  goToCourses(): void { this.router.navigate(['/courses']); }

  ngOnInit(): void {
    const courseId = this.route.snapshot.paramMap.get('courseId') ?? '';
    forkJoin([this.service.loadCourse(courseId), this.service.loadProgress(courseId)])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ([course, progress]) => { this.course.set(course); this.progress.set(progress); this.isLoading.set(false); },
        error: () => { this.errorMessage.set('Could not load course details. Please refresh the page and try again.'); this.isLoading.set(false); },
      });
  }

  get courseCompleted(): boolean { const p = this.progress(); if (!p || p.levels.length === 0) return false; return p.levels.every((l) => l.status === 'completed'); }
  getLevelStatus(levelIndex: number): LevelStatus { return this.progress()?.levels[levelIndex]?.status ?? 'locked'; }
  getLevel(levelIndex: number): Level | undefined { return this.progress()?.levels[levelIndex]; }

  activateLevel(levelIndex: number): void {
    const course = this.course();
    if (!course) return;
    if (this.getLevelStatus(levelIndex) === 'locked') return;
    const topic = course.topics[levelIndex];
    if (!topic) return;
    this.levelActivated.emit({ levelIndex, topic });
  }

  onChipSpace(event: Event, levelIndex: number): void { event.preventDefault(); this.activateLevel(levelIndex); }
}
