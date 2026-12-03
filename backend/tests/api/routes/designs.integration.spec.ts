import request from 'supertest';
import * as vehicleConfigLoader from '../../../src/config/vehicle-config-loader';
import { app } from '../../../src/app';
import { db } from '../../../src/config/db';
import type { VehiclePartsConfig } from '../../../src/models/vehicle-parts-config.model';

const TEST_VEHICLE_CONFIG: VehiclePartsConfig = {
  vehicleType: 'car',
  parts: [
    { partName: 'Body', styleTypes: [{ styleId: 'body-sport', styleName: 'Sport', colors: ['#FF0000', '#0000FF'], price: 1000 }, { styleId: 'body-suv', styleName: 'SUV', colors: ['#00FF00'], price: 2000 }] },
    { partName: 'Wheels', styleTypes: [{ styleId: 'wheels-alloy', styleName: 'Alloy', colors: ['#C0C0C0', '#000000'], price: 100 }] },
  ],
};

const RED_SPORT = [{ partName: 'Body', styleId: 'body-sport', color: '#FF0000' }, { partName: 'Wheels', styleId: 'wheels-alloy', color: '#C0C0C0' }];
const GREEN_SUV = [{ partName: 'Body', styleId: 'body-suv', color: '#00FF00' }, { partName: 'Wheels', styleId: 'wheels-alloy', color: '#000000' }];

async function registerAndLogin(email: string, password = 'secret99'): Promise<string> {
  await request(app).post('/api/v1/auth/register').send({ email, displayName: email, password });
  return login(email, password);
}
async function login(email: string, password = 'secret99'): Promise<string> {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  return res.body.data.token as string;
}
function auth(token: string): [string, string] { return ['Authorization', `Bearer ${token}`]; }

describe('Saved designs endpoints', () => {
  let token: string;

  beforeAll(() => {
    (vehicleConfigLoader as unknown as Record<string, unknown>)['vehicleConfig'] = TEST_VEHICLE_CONFIG;
  });

  beforeEach(async () => {
    db.users.clear(); db.sessions.clear(); db.vehicleDesigns.clear(); db.orders.clear();
    token = await registerAndLogin('alice@example.com');
  });

  it.each([['get', '/api/v1/designs'], ['post', '/api/v1/designs'], ['put', '/api/v1/designs/some-id'], ['delete', '/api/v1/designs/some-id']] as const)('%s %s returns 401 without a token', async (method, url) => {
    const res = await request(app)[method](url);
    expect(res.status).toBe(401);
  });

  it('creates, lists, updates and deletes designs', async () => {
    const created = await request(app).post('/api/v1/designs').set(...auth(token)).send({ name: 'Red sport', parts: RED_SPORT });
    expect(created.status).toBe(201);
    const id = created.body.data.id as string;
    await request(app).post('/api/v1/designs').set(...auth(token)).send({ name: 'Green SUV', parts: GREEN_SUV });
    const list = await request(app).get('/api/v1/designs').set(...auth(token));
    expect(list.body.data.map((d: { name: string }) => d.name).sort()).toEqual(['Green SUV', 'Red sport']);
    const updated = await request(app).put(`/api/v1/designs/${id}`).set(...auth(token)).send({ name: 'Red sport v2', parts: GREEN_SUV });
    expect(updated.body.data.name).toBe('Red sport v2');
    const deleted = await request(app).delete(`/api/v1/designs/${id}`).set(...auth(token));
    expect(deleted.status).toBe(204);
  });

  it('returns 400 for an invalid name', async () => {
    const badName = await request(app).post('/api/v1/designs').set(...auth(token)).send({ name: '  ', parts: RED_SPORT });
    expect(badName.status).toBe(400);
  });

  describe('POST /api/v1/orders with designId', () => {
    it('snapshots the chosen design', async () => {
      const older = await request(app).post('/api/v1/designs').set(...auth(token)).send({ name: 'Old', parts: RED_SPORT });
      await request(app).post('/api/v1/designs').set(...auth(token)).send({ name: 'New', parts: GREEN_SUV });
      const res = await request(app).post('/api/v1/orders').set(...auth(token)).send({ designId: older.body.data.id });
      expect(res.status).toBe(201);
      expect(res.body.data.designSnapshot).toEqual(RED_SPORT);
    });
    it('returns 404 for an unknown designId', async () => {
      const res = await request(app).post('/api/v1/orders').set(...auth(token)).send({ designId: 'missing' });
      expect(res.status).toBe(404);
    });
  });
});
