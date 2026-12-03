import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import type { Course } from '../../shared/models/course.model';
import type { LearnerProgress } from '../../shared/models/learner-progress.model';
import { LearningGameService } from './learning-game.service';
import { LearningGameHomeComponent } from './learning-game-home.component';

const MOCK_COURSES: Course[] = [
  { courseId: 'ts-intro', courseTitle: 'Intro to TypeScript', topics: [], topicCount: 3 },
  { courseId: 'rxjs-basics', courseTitle: 'RxJS Basics', topics: [], topicCount: 5 },
];
function makeProgress(courseId: string): LearnerProgress {
  return { id: `prog-${courseId}`, userId: 'user-001', courseId, levels: [{ levelIndex: 0, status: 'available' }, { levelIndex: 1, status: 'locked' }], courseCompleted: false };
}
const MOCK_PROGRESS_MAP = new Map(MOCK_COURSES.map((c) => [c.courseId, makeProgress(c.courseId)]));

type ServiceSpy = jest.Mocked<Pick<LearningGameService, 'loadCourses' | 'loadProgress'>>;
function buildServiceSpy(options: { courses?: Course[]; failCourses?: boolean; failProgress?: boolean } = {}): ServiceSpy {
  const courses = options.courses ?? MOCK_COURSES;
  return {
    loadCourses: jest.fn().mockReturnValue(options.failCourses ? throwError(() => new Error('error')) : of(courses)),
    loadProgress: jest.fn().mockImplementation((id: string) => options.failProgress ? throwError(() => new Error('error')) : of(MOCK_PROGRESS_MAP.get(id) ?? makeProgress(id))),
  };
}

describe('LearningGameHomeComponent', () => {
  let component: LearningGameHomeComponent;
  let fixture: ComponentFixture<LearningGameHomeComponent>;
  let host: HTMLElement;
  let serviceSpy: ServiceSpy;
  let router: Router;

  async function setup(opts: Parameters<typeof buildServiceSpy>[0] = {}): Promise<void> {
    serviceSpy = buildServiceSpy(opts);
    await TestBed.configureTestingModule({ imports: [LearningGameHomeComponent], providers: [provideRouter([]), { provide: LearningGameService, useValue: serviceSpy }] }).compileComponents();
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(LearningGameHomeComponent);
    component = fixture.componentInstance;
    host = fixture.nativeElement as HTMLElement;
  }
  afterEach(() => TestBed.resetTestingModule());

  it('isLoading starts true', async () => { await setup(); expect(component.isLoading()).toBe(true); });
  it('calls loadCourses once on init', async () => { await setup(); fixture.detectChanges(); expect(serviceSpy.loadCourses).toHaveBeenCalledTimes(1); });
  it('populates courses signal after load', async () => { await setup(); fixture.detectChanges(); expect(component.courses()).toEqual(MOCK_COURSES); });
  it('renders one course panel per course', async () => { await setup(); fixture.detectChanges(); fixture.detectChanges(); expect(host.querySelectorAll('fk-course-panel')).toHaveLength(MOCK_COURSES.length); });
  it('shows "no courses" message when list is empty', async () => { await setup({ courses: [] }); fixture.detectChanges(); fixture.detectChanges(); expect(host.textContent).toContain('No courses are currently available'); });
  it('sets errorMessage when loadCourses fails', async () => { await setup({ failCourses: true }); fixture.detectChanges(); expect(component.errorMessage()).not.toBeNull(); });
  it('getProgress returns null for unknown courseId', async () => { await setup(); fixture.detectChanges(); expect(component.getProgress('does-not-exist')).toBeNull(); });
  it('navigates to /courses/:courseId/levels on navigateToCourse', async () => { await setup(); fixture.detectChanges(); fixture.detectChanges(); const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true); component.navigateToCourse(MOCK_COURSES[0]); expect(spy).toHaveBeenCalledWith(['/courses', MOCK_COURSES[0].courseId, 'levels']); });
});
