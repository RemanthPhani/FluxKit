import request from 'supertest';
import { app } from '../../../src/app';
import { db } from '../../../src/config/db';
import { courseMap } from '../../../src/config/course-loader';
import { userRepository } from '../../../src/repositories/user.repository';
import { sessionRepository } from '../../../src/repositories/session.repository';
import type { Course } from '../../../src/models/course.model';

const TEST_COURSE_ID = 'test-intro-course';
const TEST_COURSE: Course = {
  courseId: TEST_COURSE_ID, courseTitle: 'Introduction to Testing',
  topics: [
    { topicTitle: 'What is Testing?', topicSummary: 'An overview.' },
    { topicTitle: 'Unit Tests', topicSummary: 'Your first unit test.' },
    { topicTitle: 'Integration Tests', topicSummary: 'Testing together.' },
  ],
  gameFormat: 'quiz',
};

describe('Learning Progress Endpoints', () => {
  let authToken: string;
  let userId: string;

  beforeAll(() => { courseMap.set(TEST_COURSE_ID, TEST_COURSE); });
  afterAll(() => { courseMap.delete(TEST_COURSE_ID); });

  beforeEach(() => {
    db.users.clear(); db.sessions.clear(); db.learnerProgress.clear();
    const user = userRepository.create({ email: 'learner@example.com', displayName: 'Test Learner', passwordHash: 'irrelevant' });
    userId = user.id;
    const session = sessionRepository.create(user.id);
    authToken = session.id;
  });

  it('GET /api/v1/courses returns 200 with topicCount', async () => {
    const res = await request(app).get('/api/v1/courses').set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    const summary = (res.body.data as Array<Record<string, unknown>>).find((c) => c['courseId'] === TEST_COURSE_ID);
    expect(summary!['topicCount']).toBe(TEST_COURSE.topics.length);
    expect(summary!['topics']).toBeUndefined();
  });

  it('GET /api/v1/courses/:courseId returns full course with topics', async () => {
    const res = await request(app).get(`/api/v1/courses/${TEST_COURSE_ID}`).set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.topics).toHaveLength(TEST_COURSE.topics.length);
  });

  it('GET /api/v1/courses/:courseId returns 404 for unknown course', async () => {
    const res = await request(app).get('/api/v1/courses/unknown-id').set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(404);
  });

  it('GET progress creates default with level 0 available', async () => {
    const res = await request(app).get(`/api/v1/courses/${TEST_COURSE_ID}/progress`).set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.userId).toBe(userId);
    expect(res.body.data.levels[0].status).toBe('available');
    expect(res.body.data.levels[1].status).toBe('locked');
  });

  it('POST complete-level marks level 0 completed and unlocks level 1', async () => {
    const res = await request(app).post(`/api/v1/courses/${TEST_COURSE_ID}/progress/complete-level`).set('Authorization', `Bearer ${authToken}`).send({ levelIndex: 0 });
    expect(res.status).toBe(200);
    expect(res.body.data.levels[0].status).toBe('completed');
    expect(res.body.data.levels[1].status).toBe('available');
  });

  it('POST complete-level returns 400 for negative levelIndex', async () => {
    const res = await request(app).post(`/api/v1/courses/${TEST_COURSE_ID}/progress/complete-level`).set('Authorization', `Bearer ${authToken}`).send({ levelIndex: -1 });
    expect(res.status).toBe(400);
  });
});
