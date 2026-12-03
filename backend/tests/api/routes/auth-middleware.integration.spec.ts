import request from 'supertest';
import { app } from '../../../src/app';
import { db } from '../../../src/config/db';
import { userRepository } from '../../../src/repositories/user.repository';
import { sessionRepository } from '../../../src/repositories/session.repository';

function createInvalidatedToken(): string {
  const user = userRepository.create({ email: 'invalidated@example.com', displayName: 'Invalidated User', passwordHash: 'irrelevant-hash' });
  const session = sessionRepository.create(user.id);
  sessionRepository.invalidate(session.id);
  return session.id;
}

beforeEach(() => { db.users.clear(); db.sessions.clear(); db.learnerProgress.clear(); db.vehicleDesigns.clear(); db.orders.clear(); });

function expect401Unauthenticated(res: request.Response): void {
  expect(res.status).toBe(401);
  expect(res.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
}

describe('GET /api/v1/health (unprotected)', () => {
  it('returns 200 with no Authorization header', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ data: { status: 'ok' } });
  });
});

describe('Protected routes — no Authorization header → 401', () => {
  it('GET /api/v1/courses returns 401', async () => { expect401Unauthenticated(await request(app).get('/api/v1/courses')); });
  it('GET /api/v1/courses/:courseId returns 401', async () => { expect401Unauthenticated(await request(app).get('/api/v1/courses/some-course')); });
  it('GET /api/v1/courses/:courseId/progress returns 401', async () => { expect401Unauthenticated(await request(app).get('/api/v1/courses/some-course/progress')); });
  it('POST /api/v1/courses/:courseId/progress/complete-level returns 401', async () => { expect401Unauthenticated(await request(app).post('/api/v1/courses/some-course/progress/complete-level').send({ levelIndex: 0 })); });
  it('GET /api/v1/design returns 401', async () => { expect401Unauthenticated(await request(app).get('/api/v1/design')); });
  it('PUT /api/v1/design returns 401', async () => { expect401Unauthenticated(await request(app).put('/api/v1/design').send({ parts: [] })); });
  it('POST /api/v1/orders returns 401', async () => { expect401Unauthenticated(await request(app).post('/api/v1/orders')); });
  it('GET /api/v1/orders returns 401', async () => { expect401Unauthenticated(await request(app).get('/api/v1/orders')); });
  it('GET /api/v1/vehicle-config returns 401', async () => { expect401Unauthenticated(await request(app).get('/api/v1/vehicle-config')); });
  it('POST /api/v1/auth/logout returns 401', async () => { expect401Unauthenticated(await request(app).post('/api/v1/auth/logout')); });
});

describe('Protected routes — invalidated token → 401', () => {
  it('GET /api/v1/courses returns 401', async () => { const t = createInvalidatedToken(); expect401Unauthenticated(await request(app).get('/api/v1/courses').set('Authorization', `Bearer ${t}`)); });
  it('GET /api/v1/design returns 401', async () => { const t = createInvalidatedToken(); expect401Unauthenticated(await request(app).get('/api/v1/design').set('Authorization', `Bearer ${t}`)); });
  it('POST /api/v1/orders returns 401', async () => { const t = createInvalidatedToken(); expect401Unauthenticated(await request(app).post('/api/v1/orders').set('Authorization', `Bearer ${t}`)); });
  it('POST /api/v1/auth/logout returns 401', async () => { const t = createInvalidatedToken(); expect401Unauthenticated(await request(app).post('/api/v1/auth/logout').set('Authorization', `Bearer ${t}`)); });
});
