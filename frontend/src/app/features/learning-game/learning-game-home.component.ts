import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of, switchMap } from 'rxjs';
import { LoaderComponent } from '../../modules/ui/loader';
import { CoursePanelComponent } from './course-panel.component';
import { SpookyBackdropComponent } from '../../shared/components/spooky-backdrop/spooky-backdrop.component';
import { LearningGameService } from './learning-game.service';
import type { Course } from '../../shared/models/course.model';
import type { LearnerProgress } from '../../shared/models/learner-progress.model';

@Component({
  selector: 'fk-learning-game-home',
  standalone: true,
  imports: [LoaderComponent, CoursePanelComponent, SpookyBackdropComponent],
  templateUrl: './learning-game-home.component.html',
  styleUrl: './learning-game-home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fk-halloween-theme' },
})
export class LearningGameHomeComponent implements OnInit {
  private readonly service = inject(LearningGameService);
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly courses = signal<Course[]>([]);
  readonly progressMap = signal<Map<string, LearnerProgress>>(new Map());

  ngOnInit(): void {
    this.service.loadCourses().pipe(takeUntilDestroyed(this.destroyRef), switchMap((courses) => {
      this.courses.set(courses);
      if (courses.length === 0) return of([] as LearnerProgress[]);
      return forkJoin(courses.map((c) => this.service.loadProgress(c.courseId)));
    })).subscribe({
      next: (progressList) => {
        const map = new Map<string, LearnerProgress>();
        progressList.forEach((p) => map.set(p.courseId, p));
        this.progressMap.set(map);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Could not load courses. Please refresh the page and try again.');
        this.isLoading.set(false);
      },
    });
  }

  getProgress(courseId: string): LearnerProgress | null {
    return this.progressMap().get(courseId) ?? null;
  }

  signOut(): void { this.authService.logout().subscribe({ complete: () => this.router.navigate(['/login']) }); }

  navigateToCourse(course: Course): void {
    this.router.navigate(['/courses', course.courseId, 'levels']);
  }
}
