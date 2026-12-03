import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { Course } from '../../shared/models/course.model';
import type { LearnerProgress } from '../../shared/models/learner-progress.model';
import { CoursePanelComponent } from './course-panel.component';

const MOCK_COURSE: Course = { courseId: 'ts-intro', courseTitle: 'Intro to TypeScript', topics: [], topicCount: 4 };
const MOCK_PROGRESS: LearnerProgress = { id: 'prog-001', userId: 'user-001', courseId: 'ts-intro', levels: [{ levelIndex: 0, status: 'completed' }, { levelIndex: 1, status: 'completed' }, { levelIndex: 2, status: 'available' }, { levelIndex: 3, status: 'locked' }], courseCompleted: false };

describe('CoursePanelComponent', () => {
  let component: CoursePanelComponent;
  let fixture: ComponentFixture<CoursePanelComponent>;
  let host: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [CoursePanelComponent] }).compileComponents();
    fixture = TestBed.createComponent(CoursePanelComponent);
    component = fixture.componentInstance;
    host = fixture.nativeElement as HTMLElement;
    component.course = MOCK_COURSE;
    component.progress = null;
  });

  it('displays the course title', () => { fixture.detectChanges(); expect(host.textContent).toContain(MOCK_COURSE.courseTitle); });
  it('shows zero completed count when progress is null', () => { fixture.detectChanges(); expect(component.completedCount).toBe(0); });
  it('shows correct completed count from progress', () => { component.progress = MOCK_PROGRESS; fixture.detectChanges(); expect(component.completedCount).toBe(2); });
  it('calculates completionPercentage correctly', () => { component.progress = MOCK_PROGRESS; fixture.detectChanges(); expect(component.completionPercentage).toBe(50); });
  it('has tabindex="0" and role="button"', () => { fixture.detectChanges(); expect(host.getAttribute('tabindex')).toBe('0'); expect(host.getAttribute('role')).toBe('button'); });
  it('emits panelActivated on click', () => { fixture.detectChanges(); const spy = jest.fn(); component.panelActivated.subscribe(spy); host.click(); expect(spy).toHaveBeenCalledWith(MOCK_COURSE); });
  it('emits panelActivated on Enter key', () => { fixture.detectChanges(); const spy = jest.fn(); component.panelActivated.subscribe(spy); host.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); expect(spy).toHaveBeenCalledWith(MOCK_COURSE); });
});
