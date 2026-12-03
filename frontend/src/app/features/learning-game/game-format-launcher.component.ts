import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ViewChild, ViewContainerRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventBusService } from '../../core/services/event-bus.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { take } from 'rxjs/operators';
import { LoaderComponent } from '../../modules/ui/loader';
import { GameFormatSystemService } from './game-format-system.service';
import { LearningGameService } from './learning-game.service';

@Component({
  selector: 'fk-game-format-launcher',
  standalone: true,
  imports: [LoaderComponent],
  templateUrl: './game-format-launcher.component.html',
  styleUrl: './game-format-launcher.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fk-halloween-theme' },
})
export class GameFormatLauncherComponent implements AfterViewInit {
  @ViewChild('gameHost', { read: ViewContainerRef })
  private readonly gameHost!: ViewContainerRef;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly learningGameService = inject(LearningGameService);
  private readonly eventBus = inject(EventBusService);
  private readonly gameFormatSystemService = inject(GameFormatSystemService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);

  ngAfterViewInit(): void {
    const courseId = this.route.snapshot.paramMap.get('courseId') ?? '';
    const levelIndex = Number(this.route.snapshot.paramMap.get('levelIndex') ?? '0');

    forkJoin([this.learningGameService.loadCourse(courseId), this.learningGameService.loadProgress(courseId)])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ([course, _progress]) => {
          const topic = course.topics[levelIndex];
          if (!topic) {
            this.errorMessage.set(`Level ${levelIndex} does not exist in course "${courseId}".`);
            this.eventBus.on('OnExitLevel').pipe(take(1), takeUntilDestroyed(this.destroyRef)).subscribe(() => { this.router.navigate(['/courses', courseId, 'levels']); });
            this.isLoading.set(false); return;
          }
          try {
            const formatType = this.gameFormatSystemService.resolve(topic.gameFormat);
            const componentRef = this.gameHost.createComponent(formatType);
            const gameFormatInstance = componentRef.instance;
            gameFormatInstance.initialize(topic.topicTitle, topic.topicSummary, levelIndex);
            gameFormatInstance.levelComplete$.pipe(take(1), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
              this.learningGameService.completeLevel(courseId, levelIndex).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
                next: () => this.router.navigate(['/courses', courseId, 'levels']),
                error: () => this.router.navigate(['/courses', courseId, 'levels']),
              });
            });
            this.eventBus.on('OnExitLevel').pipe(take(1), takeUntilDestroyed(this.destroyRef)).subscribe(() => { this.router.navigate(['/courses', courseId, 'levels']); });
            this.isLoading.set(false);
          } catch (err) {
            this.errorMessage.set(err instanceof Error ? err.message : 'Failed to load game format.');
            this.eventBus.on('OnExitLevel').pipe(take(1), takeUntilDestroyed(this.destroyRef)).subscribe(() => { this.router.navigate(['/courses', courseId, 'levels']); });
            this.isLoading.set(false);
          }
        },
        error: () => { this.errorMessage.set('Could not load level. Please refresh the page and try again.'); this.isLoading.set(false); },
      });
  }
}
