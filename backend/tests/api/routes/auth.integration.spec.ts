import request from 'supertest';
import { app } from '../../../src/app';
import { db } from '../../../src/config/db';

const REGISTER_URL = '/api/v1/auth/register';
const LOGIN_URL = '/api/v1/auth/login';
const LOGOUT_URL = '/api/v1/auth/logout';

const VALID_USER = { email: 'alice@example.com', displayName: 'Alice', password: 'secret99' };

async function registerAndLogin(): Promise<string> {
  await request(app).post(REGISTER_URL).send(VALID_USER);
  const res = await request(app).post(LOGIN_URL).send({ email: VALID_USER.email, password: VALID_USER.password });
  return res.body.data.token as string;
}

beforeEach(() => { db.users.clear(); db.sessions.clear(); });

describe('POST /api/v1/auth/register', () => {
  it('returns 201 on valid input', async () => { const res = await request(app).post(REGISTER_URL).send(VALID_USER); expect(res.status).toBe(201); });
  it('returns 409 on duplicate email', async () => { await request(app).post(REGISTER_URL).send(VALID_USER); const res = await request(app).post(REGISTER_URL).send(VALID_USER); expect(res.status).toBe(409); });
  it('returns 400 on empty password', async () => { const res = await request(app).post(REGISTER_URL).send({ ...VALID_USER, password: '' }); expect(res.status).toBe(400); });
});

describe('POST /api/v1/auth/login', () => {
  it('returns 200 with token on correct credentials', async () => {
    await request(app).post(REGISTER_URL).send(VALID_USER);
    const res = await request(app).post(LOGIN_URL).send({ email: VALID_USER.email, password: VALID_USER.password });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });
  it('returns 401 on wrong password', async () => {
    await request(app).post(REGISTER_URL).send(VALID_USER);
    const res = await request(app).post(LOGIN_URL).send({ email: VALID_USER.email, password: 'wrongpassword' });
    expect(res.status).toBe(401);
  });
});

describe('POST /api/v1/auth/logout', () => {
  it('returns 200 on valid token', async () => {
    const token = await registerAndLogin();
    const res = await request(app).post(LOGOUT_URL).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
  it('returns 401 if token reused after logout', async () => {
    const token = await registerAndLogin();
    await request(app).post(LOGOUT_URL).set('Authorization', `Bearer ${token}`);
    const res = await request(app).post(LOGOUT_URL).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});
