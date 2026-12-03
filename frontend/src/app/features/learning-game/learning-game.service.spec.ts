import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { Course } from '../../shared/models/course.model';
import type { LearnerProgress } from '../../shared/models/learner-progress.model';
import { LearningGameService } from './learning-game.service';

const FAKE_PROGRESS: LearnerProgress = { id: 'prog-001', userId: 'user-001', courseId: 'intro-ts', levels: [{ levelIndex: 0, status: 'available' }, { levelIndex: 1, status: 'locked' }], courseCompleted: false };
const FAKE_PROGRESS_AFTER_COMPLETE: LearnerProgress = { ...FAKE_PROGRESS, levels: [{ levelIndex: 0, status: 'completed' }, { levelIndex: 1, status: 'available' }] };

describe('LearningGameService', () => {
  let service: LearningGameService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [LearningGameService, provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(LearningGameService);
    httpMock = TestBed.inject(HttpTestingController);
  });
  afterEach(() => { httpMock.verify(); TestBed.resetTestingModule(); });

  describe('loadCourses()', () => {
    it('sends GET to /api/v1/courses', () => {
      service.loadCourses().subscribe();
      const req = httpMock.expectOne('/api/v1/courses');
      expect(req.request.method).toBe('GET');
      req.flush({ data: [] });
    });
    it('maps response to Course[]', () => {
      let result: Course[] | undefined;
      service.loadCourses().subscribe((c) => { result = c; });
      httpMock.expectOne('/api/v1/courses').flush({ data: [{ courseId: 'intro-ts', courseTitle: 'Intro to TypeScript', topicCount: 3 }] });
      expect(result![0].courseId).toBe('intro-ts');
    });
  });

  describe('loadProgress()', () => {
    it('sends GET to correct URL', () => {
      service.loadProgress('intro-ts').subscribe();
      const req = httpMock.expectOne('/api/v1/courses/intro-ts/progress');
      expect(req.request.method).toBe('GET');
      req.flush({ data: FAKE_PROGRESS });
    });
    it('maps response to LearnerProgress', () => {
      let result: LearnerProgress | undefined;
      service.loadProgress('intro-ts').subscribe((p) => { result = p; });
      httpMock.expectOne('/api/v1/courses/intro-ts/progress').flush({ data: FAKE_PROGRESS });
      expect(result).toEqual(FAKE_PROGRESS);
    });
  });

  describe('completeLevel()', () => {
    it('sends POST with levelIndex in body', () => {
      service.completeLevel('intro-ts', 2).subscribe();
      const req = httpMock.expectOne('/api/v1/courses/intro-ts/progress/complete-level');
      expect(req.request.body).toEqual({ levelIndex: 2 });
      req.flush({ data: FAKE_PROGRESS_AFTER_COMPLETE });
    });
  });
});
