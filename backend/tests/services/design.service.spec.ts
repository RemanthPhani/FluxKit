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

const validParts = [{ partName: 'body', styleId: 'sport', color: '#ff0000' }, { partName: 'wheels', styleId: 'alloy', color: '#cccccc' }];

describe('designService.getDesign', () => {
  it('returns default design when no design exists', async () => {
    const result = await designService.getDesign('user-1');
    expect(result.parts).toHaveLength(MOCK_CONFIG.parts.length);
    expect(result.parts[0].styleId).toBe('sport');
    expect(result.parts[0].color).toBe('#ff0000');
  });
  it('does NOT persist the default design', async () => {
    await designService.getDesign('user-1');
    expect(vehicleDesignRepository.findByUser('user-1')).toBeUndefined();
  });
  it('returns saved design when one exists', async () => {
    const saved = vehicleDesignRepository.create({ userId: 'user-2', name: 'Saved', parts: [{ partName: 'body', styleId: 'classic', color: '#0000ff' }, { partName: 'wheels', styleId: 'alloy', color: '#888888' }], savedAt: '2024-05-01T10:00:00.000Z' });
    const result = await designService.getDesign('user-2');
    expect(result).toEqual(saved);
  });
});

describe('designService.saveDesign — validation', () => {
  it('accepts valid parts', async () => { await expect(designService.saveDesign('user-1', validParts)).resolves.toBeDefined(); });
  it('throws ValidationError for unknown partName', async () => { await expect(designService.saveDesign('user-1', [{ partName: 'nonexistent', styleId: 'sport', color: '#ff0000' }])).rejects.toThrow(ValidationError); });
  it('throws ValidationError for unknown styleId', async () => { await expect(designService.saveDesign('user-1', [{ partName: 'body', styleId: 'unknown', color: '#ff0000' }])).rejects.toThrow(ValidationError); });
  it('throws ValidationError for invalid color', async () => { await expect(designService.saveDesign('user-1', [{ partName: 'body', styleId: 'sport', color: '#999999' }])).rejects.toThrow(ValidationError); });
});

describe('designService.saveDesign — upsert', () => {
  it('creates new design when none exists', async () => {
    const result = await designService.saveDesign('user-1', validParts);
    expect(result.id).toBeTruthy();
    expect(result.userId).toBe('user-1');
    expect(result.parts).toEqual(validParts);
  });
  it('updates existing design rather than creating a second (Requirement 13.1)', async () => {
    await designService.saveDesign('user-1', validParts);
    const updatedParts = [{ partName: 'body', styleId: 'classic', color: '#0000ff' }, { partName: 'wheels', styleId: 'alloy', color: '#888888' }];
    await designService.saveDesign('user-1', updatedParts);
    const all = vehicleDesignRepository.findAll().filter((d) => d.userId === 'user-1');
    expect(all).toHaveLength(1);
    expect(all[0].parts).toEqual(updatedParts);
  });
});

describe('designService named designs', () => {
  const PARTS_A = [{ partName: 'body', styleId: 'sport', color: '#ff0000' }, { partName: 'wheels', styleId: 'alloy', color: '#cccccc' }];
  const PARTS_B = [{ partName: 'body', styleId: 'classic', color: '#0000ff' }, { partName: 'wheels', styleId: 'alloy', color: '#888888' }];

  it('creates named design and lists it', async () => {
    const created = await designService.createDesign('user-1', 'Red sport', PARTS_A);
    expect(created.name).toBe('Red sport');
    const list = await designService.listDesigns('user-1');
    expect(list).toHaveLength(1);
  });

  it('rejects empty name', async () => { await expect(designService.createDesign('user-1', '', PARTS_A)).rejects.toBeInstanceOf(ValidationError); });
  it('rejects name over 60 characters', async () => { await expect(designService.createDesign('user-1', 'x'.repeat(61), PARTS_A)).rejects.toBeInstanceOf(ValidationError); });

  it('updates design name and parts', async () => {
    const created = await designService.createDesign('user-1', 'A', PARTS_A);
    const updated = await designService.updateDesign('user-1', created.id, 'A2', PARTS_B);
    expect(updated.id).toBe(created.id);
    expect(updated.name).toBe('A2');
    expect(updated.parts).toEqual(PARTS_B);
  });

  it('another user cannot touch a design', async () => {
    const created = await designService.createDesign('user-1', 'A', PARTS_A);
    await expect(designService.getDesignById('user-2', created.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(designService.updateDesign('user-2', created.id, 'Hijack', PARTS_B)).rejects.toBeInstanceOf(NotFoundError);
    await expect(designService.deleteDesign('user-2', created.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('deletes owned design', async () => {
    const created = await designService.createDesign('user-1', 'A', PARTS_A);
    await designService.deleteDesign('user-1', created.id);
    expect(await designService.listDesigns('user-1')).toEqual([]);
  });

  it('stores installed parts de-duplicated on create', async () => {
    const d = await designService.createDesign('user-1', 'A', PARTS_A, ['wheelFL', 'bonnet', 'wheelFL']);
    expect(d.installedParts).toEqual(['wheelFL', 'bonnet']);
  });
});
