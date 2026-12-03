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
  it('returns 201 with success message on valid input', async () => {
    const res = await request(app).post(REGISTER_URL).send(VALID_USER);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ data: { message: 'Account created.' } });
  });
  it('returns 409 CONFLICT when the email is already registered', async () => {
    await request(app).post(REGISTER_URL).send(VALID_USER);
    const res = await request(app).post(REGISTER_URL).send(VALID_USER);
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ error: { code: 'CONFLICT' } });
  });
  it('returns 400 VALIDATION_ERROR when password is empty', async () => {
    const res = await request(app).post(REGISTER_URL).send({ ...VALID_USER, password: '' });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });
});

describe('POST /api/v1/auth/login', () => {
  it('returns 200 with token and safe user object on correct credentials', async () => {
    await request(app).post(REGISTER_URL).send(VALID_USER);
    const res = await request(app).post(LOGIN_URL).send({ email: VALID_USER.email, password: VALID_USER.password });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ token: expect.any(String), user: { id: expect.any(String) } });
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });
});

describe('POST /api/v1/auth/logout', () => {
  it('returns 200 with success message when a valid Bearer token is supplied', async () => {
    const token = await registerAndLogin();
    const res = await request(app).post(LOGOUT_URL).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { message: 'Logged out.' } });
  });
  it('returns 401 if the same token is used after logout', async () => {
    const token = await registerAndLogin();
    await request(app).post(LOGOUT_URL).set('Authorization', `Bearer ${token}`);
    const res = await request(app).post(LOGOUT_URL).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});
