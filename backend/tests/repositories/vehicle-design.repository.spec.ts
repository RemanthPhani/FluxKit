import { vehicleDesignRepository } from '../../src/repositories/vehicle-design.repository';
import { db } from '../../src/config/db';
import type { VehicleDesign } from '../../src/models/vehicle-design.model';

beforeEach(() => { db.vehicleDesigns.clear(); });

function seedDesign(overrides: Partial<Omit<VehicleDesign, 'id'>> = {}): VehicleDesign {
  return vehicleDesignRepository.create({ userId: 'user-1', name: 'Test design', parts: [{ partName: 'body', styleId: 'sport', color: '#ff0000' }], savedAt: '2024-01-01T00:00:00.000Z', ...overrides });
}

describe('vehicleDesignRepository.findByUser', () => {
  it('returns undefined when no design exists', () => { expect(vehicleDesignRepository.findByUser('user-1')).toBeUndefined(); });
  it('returns the most recently saved design when user has several', () => {
    seedDesign({ savedAt: '2024-01-01T00:00:00.000Z' });
    const latest = seedDesign({ savedAt: '2024-03-01T00:00:00.000Z' });
    seedDesign({ savedAt: '2024-02-01T00:00:00.000Z' });
    expect(vehicleDesignRepository.findByUser('user-1')).toEqual(latest);
  });
});

describe('vehicleDesignRepository.findAllByUser', () => {
  it('sorts designs newest savedAt first', () => {
    const old = seedDesign({ savedAt: '2024-01-01T00:00:00.000Z' });
    const newest = seedDesign({ savedAt: '2024-05-01T00:00:00.000Z' });
    const middle = seedDesign({ savedAt: '2024-03-01T00:00:00.000Z' });
    expect(vehicleDesignRepository.findAllByUser('user-1').map((d) => d.id)).toEqual([newest.id, middle.id, old.id]);
  });
});

describe('vehicleDesignRepository.create', () => {
  it('stores and returns the record with a generated id', () => {
    const created = seedDesign();
    expect(typeof created.id).toBe('string');
    expect(vehicleDesignRepository.findById(created.id)).toEqual(created);
  });
});

describe('vehicleDesignRepository.update', () => {
  it('updates specified fields', () => {
    const design = seedDesign();
    const updated = vehicleDesignRepository.update(design.id, { savedAt: '2024-06-01T12:00:00.000Z' });
    expect(updated!.savedAt).toBe('2024-06-01T12:00:00.000Z');
  });
  it('returns undefined for unknown id', () => { expect(vehicleDesignRepository.update('nonexistent', { savedAt: '2024-01-01T00:00:00.000Z' })).toBeUndefined(); });
});

describe('vehicleDesignRepository.delete', () => {
  it('removes and returns true', () => {
    const design = seedDesign();
    expect(vehicleDesignRepository.delete(design.id)).toBe(true);
    expect(vehicleDesignRepository.findById(design.id)).toBeUndefined();
  });
  it('returns false for unknown id', () => { expect(vehicleDesignRepository.delete('nonexistent')).toBe(false); });
});
