import * as vehicleConfigLoader from '../../src/config/vehicle-config-loader';
import { designService } from '../../src/services/design.service';
import { vehicleDesignRepository } from '../../src/repositories/vehicle-design.repository';
import { db } from '../../src/config/db';
import { NotFoundError, ValidationError } from '../../src/utils/errors';
import type { VehiclePartsConfig } from '../../src/models/vehicle-parts-config.model';

const MOCK_CONFIG: VehiclePartsConfig = {
  vehicleType: 'car',
  parts: [
    { partName: 'body', styleTypes: [{ styleId: 'sport', styleName: 'Sport', colors: ['#ff0000', '#00ff00'] }, { styleId: 'classic', styleName: 'Classic', colors: ['#0000ff'] }] },
    { partName: 'wheels', styleTypes: [{ styleId: 'alloy', styleName: 'Alloy', colors: ['#cccccc', '#888888'] }] },
  ],
};

beforeEach(() => {
  Object.defineProperty(vehicleConfigLoader, 'vehicleConfig', { value: MOCK_CONFIG, writable: true, configurable: true });
  db.vehicleDesigns.clear();
});

const VALID_PARTS = [{ partName: 'body', styleId: 'sport', color: '#ff0000' }, { partName: 'wheels', styleId: 'alloy', color: '#cccccc' }];

describe('designService.getDesign — no existing design', () => {
  it('returns default parts matching config', async () => {
    const result = await designService.getDesign('user-1');
    expect(result.parts).toHaveLength(MOCK_CONFIG.parts.length);
    expect(result.parts[0].styleId).toBe('sport');
  });
  it('does NOT persist the default design', async () => {
    await designService.getDesign('user-1');
    expect(vehicleDesignRepository.findByUser('user-1')).toBeUndefined();
  });
});

describe('designService.saveDesign — validation', () => {
  it('throws ValidationError for invalid partName', async () => {
    await expect(designService.saveDesign('user-1', [{ partName: 'nonexistent', styleId: 'sport', color: '#ff0000' }])).rejects.toThrow(ValidationError);
  });
  it('throws ValidationError for invalid color', async () => {
    await expect(designService.saveDesign('user-1', [{ partName: 'body', styleId: 'sport', color: '#999999' }])).rejects.toThrow(ValidationError);
  });
  it('does not persist on validation failure', async () => {
    await expect(designService.saveDesign('user-1', [{ partName: 'body', styleId: 'sport', color: '#999999' }])).rejects.toThrow();
    expect(vehicleDesignRepository.findByUser('user-1')).toBeUndefined();
  });
});

describe('designService.saveDesign — upsert', () => {
  it('creates a new design when none exists', async () => {
    const result = await designService.saveDesign('user-1', VALID_PARTS);
    expect(result.id).toBeTruthy();
    expect(result.parts).toEqual(VALID_PARTS);
  });
  it('updates the existing design rather than creating a second record', async () => {
    await designService.saveDesign('user-1', VALID_PARTS);
    await designService.saveDesign('user-1', [{ partName: 'body', styleId: 'classic', color: '#0000ff' }, { partName: 'wheels', styleId: 'alloy', color: '#888888' }]);
    expect(vehicleDesignRepository.findAll().filter((d) => d.userId === 'user-1')).toHaveLength(1);
  });
});

describe('designService named designs', () => {
  it('creates a design with trimmed name', async () => {
    const created = await designService.createDesign('user-1', '  Red sport  ', VALID_PARTS);
    expect(created.name).toBe('Red sport');
  });
  it('throws ValidationError for empty name', async () => {
    await expect(designService.createDesign('user-1', '', VALID_PARTS)).rejects.toBeInstanceOf(ValidationError);
  });
  it('does not let another user update or delete a design', async () => {
    const created = await designService.createDesign('user-1', 'A', VALID_PARTS);
    await expect(designService.updateDesign('user-2', created.id, 'Hijack', VALID_PARTS)).rejects.toBeInstanceOf(NotFoundError);
    await expect(designService.deleteDesign('user-2', created.id)).rejects.toBeInstanceOf(NotFoundError);
  });
});
