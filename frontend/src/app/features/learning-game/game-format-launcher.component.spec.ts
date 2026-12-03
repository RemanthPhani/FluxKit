import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import type { Course } from '../../shared/models/course.model';
import type { LearnerProgress } from '../../shared/models/learner-progress.model';
import { GameFormatSystemService } from './game-format-system.service';
import { GameFormatLauncherComponent } from './game-format-launcher.component';
import { LearningGameService } from './learning-game.service';
import type { GameFormat } from './game-format.model';

let lastMockInstance: MockGameFormatComponent | null = null;

@Component({ selector: 'fk-mock-game-format', template: '', standalone: true })
class MockGameFormatComponent implements GameFormat {
  private readonly levelCompleteSubject = new Subject<void>();
  readonly levelComplete$: Observable<void> = this.levelCompleteSubject.asObservable();
  constructor() { lastMockInstance = this; }
  initialize(_topicTitle: string, _topicSummary: string, _levelIndex: number): void {}
  emitLevelComplete(): void { this.levelCompleteSubject.next(); }
}

const MOCK_COURSE: Course = { courseId: 'test-course', courseTitle: 'Test Course', topicCount: 2, topics: [{ topicTitle: 'Topic One', topicSummary: 'Summary one.', gameFormat: 'mock-format' }, { topicTitle: 'Topic Two', topicSummary: 'Summary two.', gameFormat: 'mock-format' }] };
const MOCK_PROGRESS: LearnerProgress = { id: 'prog-001', userId: 'user-001', courseId: 'test-course', levels: [{ levelIndex: 0, status: 'available' }, { levelIndex: 1, status: 'locked' }], courseCompleted: false };
const UPDATED_PROGRESS: LearnerProgress = { ...MOCK_PROGRESS, levels: [{ levelIndex: 0, status: 'completed' }, { levelIndex: 1, status: 'available' }] };

type ServiceSpy = jest.Mocked<Pick<LearningGameService, 'loadCourse' | 'loadProgress' | 'completeLevel'>>;
function buildServiceSpy(options: { failLoad?: boolean; failComplete?: boolean } = {}): ServiceSpy {
  return {
    loadCourse: jest.fn().mockReturnValue(options.failLoad ? throwError(() => new Error('load error')) : of(MOCK_COURSE)),
    loadProgress: jest.fn().mockReturnValue(options.failLoad ? throwError(() => new Error('load error')) : of(MOCK_PROGRESS)),
    completeLevel: jest.fn().mockReturnValue(options.failComplete ? throwError(() => new Error('complete error')) : of(UPDATED_PROGRESS)),
  };
}

async function setup(options: { courseId?: string; levelIndex?: number; failLoad?: boolean; failComplete?: boolean } = {}) {
  const courseId = options.courseId ?? 'test-course';
  const levelIndex = options.levelIndex ?? 0;
  const serviceSpy = buildServiceSpy(options);
  const mockGameFormatSystemService = { resolve: jest.fn().mockReturnValue(MockGameFormatComponent) };
  await TestBed.configureTestingModule({
    imports: [GameFormatLauncherComponent],
    providers: [
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: (key: string) => key === 'courseId' ? courseId : String(levelIndex) } } } },
      { provide: LearningGameService, useValue: serviceSpy },
      { provide: GameFormatSystemService, useValue: mockGameFormatSystemService },
      { provide: Router, useValue: { navigate: jest.fn() } },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(GameFormatLauncherComponent);
  return { fixture, component: fixture.componentInstance, host: fixture.nativeElement as HTMLElement, serviceSpy, router: TestBed.inject(Router) };
}

describe('GameFormatLauncherComponent', () => {
  beforeEach(() => { lastMockInstance = null; });
  afterEach(() => TestBed.resetTestingModule());

  it('starts in loading state', async () => {
    const { component } = await setup();
    expect(component.isLoading()).toBe(true);
  });
  it('calls loadCourse with courseId', async () => {
    const { fixture, serviceSpy } = await setup({ courseId: 'test-course' });
    fixture.detectChanges(); await fixture.whenStable();
    expect(serviceSpy.loadCourse).toHaveBeenCalledWith('test-course');
  });
  it('passes correct topicTitle to initialize()', async () => {
    const initSpy = jest.spyOn(MockGameFormatComponent.prototype, 'initialize');
    const { fixture } = await setup({ levelIndex: 0 });
    fixture.detectChanges(); await fixture.whenStable();
    expect(initSpy).toHaveBeenCalledWith(MOCK_COURSE.topics[0].topicTitle, expect.any(String), expect.any(Number));
    initSpy.mockRestore();
  });
  it('calls completeLevel and navigates on levelComplete$', async () => {
    const { fixture, serviceSpy, router } = await setup({ courseId: 'test-course', levelIndex: 0 });
    fixture.detectChanges(); await fixture.whenStable();
    lastMockInstance!.emitLevelComplete();
    expect(serviceSpy.completeLevel).toHaveBeenCalledWith('test-course', 0);
    expect((router as { navigate: jest.Mock }).navigate).toHaveBeenCalledWith(['/courses', 'test-course', 'levels']);
  });
  it('still navigates when completeLevel fails', async () => {
    const { fixture, router } = await setup({ courseId: 'test-course', levelIndex: 0, failComplete: true });
    fixture.detectChanges(); await fixture.whenStable();
    lastMockInstance!.emitLevelComplete();
    expect((router as { navigate: jest.Mock }).navigate).toHaveBeenCalledWith(['/courses', 'test-course', 'levels']);
  });
  it('sets error message when HTTP loading fails', async () => {
    const { fixture, component } = await setup({ failLoad: true });
    fixture.detectChanges(); await fixture.whenStable();
    expect(component.errorMessage()).toBeTruthy();
    expect(component.isLoading()).toBe(false);
  });
  it('sets error when levelIndex is out of range', async () => {
    const { fixture, component } = await setup({ levelIndex: 99 });
    fixture.detectChanges(); await fixture.whenStable();
    expect(component.errorMessage()).toBeTruthy();
  });
});
