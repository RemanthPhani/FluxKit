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
  });
});

describe('Protected routes — no Authorization header → 401', () => {
  it('GET /api/v1/courses returns 401', async () => { expect401Unauthenticated(await request(app).get('/api/v1/courses')); });
  it('GET /api/v1/design returns 401', async () => { expect401Unauthenticated(await request(app).get('/api/v1/design')); });
  it('POST /api/v1/orders returns 401', async () => { expect401Unauthenticated(await request(app).post('/api/v1/orders')); });
  it('GET /api/v1/vehicle-config returns 401', async () => { expect401Unauthenticated(await request(app).get('/api/v1/vehicle-config')); });
  it('POST /api/v1/auth/logout returns 401', async () => { expect401Unauthenticated(await request(app).post('/api/v1/auth/logout')); });
});

describe('Protected routes — invalidated token → 401', () => {
  it('GET /api/v1/courses returns 401 with invalidated token', async () => {
    const token = createInvalidatedToken();
    expect401Unauthenticated(await request(app).get('/api/v1/courses').set('Authorization', `Bearer ${token}`));
  });
  it('GET /api/v1/design returns 401 with invalidated token', async () => {
    const token = createInvalidatedToken();
    expect401Unauthenticated(await request(app).get('/api/v1/design').set('Authorization', `Bearer ${token}`));
  });
});
