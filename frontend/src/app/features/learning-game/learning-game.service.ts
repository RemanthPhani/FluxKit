import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import type { Course, Topic } from '../../shared/models/course.model';
import type { LearnerProgress } from '../../shared/models/learner-progress.model';

interface CourseSummaryApiResponse {
  readonly courseId: string;
  readonly courseTitle: string;
  readonly topicCount: number;
}

@Injectable({ providedIn: 'root' })
export class LearningGameService {
  private readonly http = inject(HttpClient);

  loadCourse(courseId: string): Observable<Course> {
    return this.http.get<{ data: Course }>(`/api/v1/courses/${courseId}`).pipe(map((r) => r.data));
  }

  loadCourses(): Observable<Course[]> {
    return this.http.get<{ data: CourseSummaryApiResponse[] }>('/api/v1/courses').pipe(
      map((r) => r.data.map((s) => ({ courseId: s.courseId, courseTitle: s.courseTitle, topics: [] as readonly Topic[], topicCount: s.topicCount }))),
    );
  }

  loadProgress(courseId: string): Observable<LearnerProgress> {
    return this.http.get<{ data: LearnerProgress }>(`/api/v1/courses/${courseId}/progress`).pipe(map((r) => r.data));
  }

  completeLevel(courseId: string, levelIndex: number): Observable<LearnerProgress> {
    return this.http.post<{ data: LearnerProgress }>(`/api/v1/courses/${courseId}/progress/complete-level`, { levelIndex }).pipe(map((r) => r.data));
  }
}
