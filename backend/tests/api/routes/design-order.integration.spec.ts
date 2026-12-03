import request from 'supertest';
import * as vehicleConfigLoader from '../../../src/config/vehicle-config-loader';
import { app } from '../../../src/app';
import { db } from '../../../src/config/db';
import { userRepository } from '../../../src/repositories/user.repository';
import { sessionRepository } from '../../../src/repositories/session.repository';
import type { VehiclePartsConfig } from '../../../src/models/vehicle-parts-config.model';

const TEST_VEHICLE_CONFIG: VehiclePartsConfig = {
  vehicleType: 'car',
  parts: [
    { partName: 'Body', styleTypes: [{ styleId: 'body-sport', styleName: 'Sport', colors: ['#FF0000', '#0000FF'] }] },
    { partName: 'Wheels', styleTypes: [{ styleId: 'wheels-alloy', styleName: 'Alloy', colors: ['#C0C0C0', '#000000'] }] },
  ],
};

const VALID_PARTS = [
  { partName: 'Body', styleId: 'body-sport', color: '#FF0000' },
  { partName: 'Wheels', styleId: 'wheels-alloy', color: '#C0C0C0' },
];

describe('Vehicle Design and Order Endpoints', () => {
  let authToken: string;
  let userId: string;

  beforeAll(() => { (vehicleConfigLoader as unknown as Record<string, unknown>)['vehicleConfig'] = TEST_VEHICLE_CONFIG; });

  beforeEach(() => {
    db.users.clear(); db.sessions.clear(); db.vehicleDesigns.clear(); db.orders.clear();
    const user = userRepository.create({ email: 'integration@example.com', displayName: 'Integration Tester', passwordHash: 'irrelevant' });
    userId = user.id;
    const session = sessionRepository.create(user.id);
    authToken = session.id;
  });

  it('GET /api/v1/design returns default design when none saved', async () => {
    const res = await request(app).get('/api/v1/design').set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.parts).toHaveLength(TEST_VEHICLE_CONFIG.parts.length);
  });

  it('PUT /api/v1/design saves a valid design', async () => {
    const res = await request(app).put('/api/v1/design').set('Authorization', `Bearer ${authToken}`).send({ parts: VALID_PARTS });
    expect(res.status).toBe(200);
    expect(res.body.data.parts).toEqual(VALID_PARTS);
    expect(res.body.data.userId).toBe(userId);
  });

  it('PUT /api/v1/design returns 400 for invalid partName', async () => {
    const res = await request(app).put('/api/v1/design').set('Authorization', `Bearer ${authToken}`).send({ parts: [{ partName: 'NonExistent', styleId: 'body-sport', color: '#FF0000' }] });
    expect(res.status).toBe(400);
  });

  it('POST /api/v1/orders creates an order after design saved', async () => {
    await request(app).put('/api/v1/design').set('Authorization', `Bearer ${authToken}`).send({ parts: VALID_PARTS });
    const res = await request(app).post('/api/v1/orders').set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(201);
    expect(res.body.data.userId).toBe(userId);
    expect(res.body.data.designSnapshot).toEqual(VALID_PARTS);
  });

  it('GET /api/v1/orders returns empty array when no orders', async () => {
    const res = await request(app).get('/api/v1/orders').set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('GET /api/v1/vehicle-config returns the config when authenticated', async () => {
    const res = await request(app).get('/api/v1/vehicle-config').set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.vehicleType).toBe('car');
  });
});
