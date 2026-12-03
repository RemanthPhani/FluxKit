import request from 'supertest';
import { app } from '../../../src/app';
import { db } from '../../../src/config/db';
import { courseMap } from '../../../src/config/course-loader';
import { userRepository } from '../../../src/repositories/user.repository';
import { sessionRepository } from '../../../src/repositories/session.repository';
import type { Course } from '../../../src/models/course.model';

const TEST_COURSE_ID = 'test-intro-course';
const TEST_COURSE: Course = {
  courseId: TEST_COURSE_ID,
  courseTitle: 'Introduction to Testing',
  topics: [
    { topicTitle: 'What is Testing?', topicSummary: 'An overview of testing concepts.' },
    { topicTitle: 'Unit Tests', topicSummary: 'Writing your first unit test.' },
    { topicTitle: 'Integration Tests', topicSummary: 'Testing components together.' },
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
    authToken = sessionRepository.create(user.id).id;
  });

  describe('GET /api/v1/courses', () => {
    it('returns 401 when no auth token is provided', async () => {
      const res = await request(app).get('/api/v1/courses');
      expect(res.status).toBe(401);
    });
    it('returns 200 with a course list where each entry contains topicCount', async () => {
      const res = await request(app).get('/api/v1/courses').set('Authorization', `Bearer ${authToken}`);
      expect(res.status).toBe(200);
      const summary = (res.body.data as Array<Record<string, unknown>>).find((c) => c['courseId'] === TEST_COURSE_ID);
      expect(summary!['topicCount']).toBe(TEST_COURSE.topics.length);
      expect(summary!['topics']).toBeUndefined();
    });
  });

  describe('GET /api/v1/courses/:courseId', () => {
    it('returns 200 with the full course including topics array', async () => {
      const res = await request(app).get(`/api/v1/courses/${TEST_COURSE_ID}`).set('Authorization', `Bearer ${authToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.topics).toHaveLength(TEST_COURSE.topics.length);
      expect(res.body.data.gameFormat).toBeUndefined();
    });
    it('returns 404 NOT_FOUND for an unknown courseId', async () => {
      const res = await request(app).get('/api/v1/courses/unknown-id').set('Authorization', `Bearer ${authToken}`);
      expect(res.status).toBe(404);
    });
  });

  describe('GET /api/v1/courses/:courseId/progress', () => {
    it('creates default progress on first access', async () => {
      const res = await request(app).get(`/api/v1/courses/${TEST_COURSE_ID}/progress`).set('Authorization', `Bearer ${authToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.userId).toBe(userId);
      expect(res.body.data.levels[0].status).toBe('available');
    });
    it('returns the same record on second access', async () => {
      const first = await request(app).get(`/api/v1/courses/${TEST_COURSE_ID}/progress`).set('Authorization', `Bearer ${authToken}`);
      const second = await request(app).get(`/api/v1/courses/${TEST_COURSE_ID}/progress`).set('Authorization', `Bearer ${authToken}`);
      expect(second.body.data.id).toBe(first.body.data.id);
      expect(db.learnerProgress.size).toBe(1);
    });
  });

  describe('POST /api/v1/courses/:courseId/progress/complete-level', () => {
    it('marks level 0 as completed and unlocks level 1', async () => {
      const res = await request(app).post(`/api/v1/courses/${TEST_COURSE_ID}/progress/complete-level`).set('Authorization', `Bearer ${authToken}`).send({ levelIndex: 0 });
      expect(res.status).toBe(200);
      const levels = res.body.data.levels as Array<{ status: string }>;
      expect(levels[0].status).toBe('completed');
      expect(levels[1].status).toBe('available');
    });
    it('returns 400 when levelIndex is negative', async () => {
      const res = await request(app).post(`/api/v1/courses/${TEST_COURSE_ID}/progress/complete-level`).set('Authorization', `Bearer ${authToken}`).send({ levelIndex: -1 });
      expect(res.status).toBe(400);
    });
  });
});
