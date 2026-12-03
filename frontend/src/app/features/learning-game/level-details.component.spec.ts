import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import type { Course } from '../../shared/models/course.model';
import type { LearnerProgress } from '../../shared/models/learner-progress.model';
import { LearningGameService } from './learning-game.service';
import { LevelDetailsComponent, type LevelActivatedEvent } from './level-details.component';

const MOCK_COURSE: Course = { courseId: 'ts-intro', courseTitle: 'Intro to TypeScript', topicCount: 3, topics: [{ topicTitle: 'Variables', topicSummary: 'Covers let, const, and var.', gameFormat: 'antivirus-quest' }, { topicTitle: 'Functions', topicSummary: 'Arrow functions.', gameFormat: 'antivirus-quest' }, { topicTitle: 'Classes', topicSummary: 'OOP in TypeScript.', gameFormat: 'antivirus-quest' }] };
const MOCK_PROGRESS: LearnerProgress = { id: 'prog-001', userId: 'user-001', courseId: 'ts-intro', levels: [{ levelIndex: 0, status: 'completed' }, { levelIndex: 1, status: 'available' }, { levelIndex: 2, status: 'locked' }], courseCompleted: false };
const COMPLETED_PROGRESS: LearnerProgress = { id: 'prog-002', userId: 'user-001', courseId: 'ts-intro', levels: [{ levelIndex: 0, status: 'completed' }, { levelIndex: 1, status: 'completed' }, { levelIndex: 2, status: 'completed' }], courseCompleted: true };

type ServiceSpy = jest.Mocked<Pick<LearningGameService, 'loadCourse' | 'loadProgress'>>;
function buildServiceSpy(options: { course?: Course; progress?: LearnerProgress; failCourse?: boolean; failProgress?: boolean } = {}): ServiceSpy {
  return {
    loadCourse: jest.fn().mockReturnValue(options.failCourse ? throwError(() => new Error('error')) : of(options.course ?? MOCK_COURSE)),
    loadProgress: jest.fn().mockReturnValue(options.failProgress ? throwError(() => new Error('error')) : of(options.progress ?? MOCK_PROGRESS)),
  };
}

async function setup(options: { courseId?: string; course?: Course; progress?: LearnerProgress; failCourse?: boolean; failProgress?: boolean } = {}) {
  const courseId = options.courseId ?? 'ts-intro';
  const serviceSpy = buildServiceSpy(options);
  await TestBed.configureTestingModule({
    imports: [LevelDetailsComponent],
    providers: [{ provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => courseId } } } }, { provide: LearningGameService, useValue: serviceSpy }],
  }).compileComponents();
  const fixture = TestBed.createComponent(LevelDetailsComponent);
  return { fixture, component: fixture.componentInstance, host: fixture.nativeElement as HTMLElement, serviceSpy };
}

describe('LevelDetailsComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('shows loader while loading', async () => { const { fixture } = await setup(); expect(fixture.componentInstance.isLoading()).toBe(true); });
  it('calls loadCourse with courseId', async () => { const { fixture, serviceSpy } = await setup({ courseId: 'ts-intro' }); fixture.detectChanges(); await fixture.whenStable(); expect(serviceSpy.loadCourse).toHaveBeenCalledWith('ts-intro'); });
  it('displays course title after load', async () => { const { fixture, host } = await setup(); fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges(); expect(host.textContent).toContain(MOCK_COURSE.courseTitle); });
  it('renders a chip for each topic', async () => { const { fixture, host } = await setup(); fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges(); expect(host.querySelectorAll('.fk-level-details__chip').length).toBe(MOCK_COURSE.topics.length); });
  it('applies locked class to locked chips', async () => { const { fixture, host } = await setup(); fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges(); expect(host.querySelectorAll('.fk-level-details__chip')[2].classList).toContain('fk-level-details__chip--locked'); });
  it('shows completion banner when all levels completed', async () => { const { fixture, host } = await setup({ progress: COMPLETED_PROGRESS }); fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges(); expect(host.querySelector('.fk-level-details__completion-banner')).not.toBeNull(); });
  it('getLevelStatus returns "available" for index 1', async () => { const { fixture, component } = await setup(); fixture.detectChanges(); await fixture.whenStable(); expect(component.getLevelStatus(1)).toBe('available'); });
  it('emits levelActivated for available level', async () => { const { fixture, component } = await setup(); fixture.detectChanges(); await fixture.whenStable(); const spy = jest.fn<void, [LevelActivatedEvent]>(); component.levelActivated.subscribe(spy); component.activateLevel(1); expect(spy).toHaveBeenCalledTimes(1); expect(spy.mock.calls[0][0].levelIndex).toBe(1); });
  it('does NOT emit levelActivated for locked level', async () => { const { fixture, component } = await setup(); fixture.detectChanges(); await fixture.whenStable(); const spy = jest.fn(); component.levelActivated.subscribe(spy); component.activateLevel(2); expect(spy).not.toHaveBeenCalled(); });
  it('displays error when loadCourse fails', async () => { const { fixture, host } = await setup({ failCourse: true }); fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges(); expect(host.textContent).toContain('Could not load course details'); });
});
