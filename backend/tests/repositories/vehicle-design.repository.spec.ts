import { vehicleDesignRepository } from '../../src/repositories/vehicle-design.repository';
import { db } from '../../src/config/db';
import type { VehicleDesign } from '../../src/models/vehicle-design.model';

beforeEach(() => { db.vehicleDesigns.clear(); });

function seedDesign(overrides: Partial<Omit<VehicleDesign, 'id'>> = {}): VehicleDesign {
  return vehicleDesignRepository.create({ userId: 'user-1', name: 'Test design', parts: [{ partName: 'body', styleId: 'sport', color: '#ff0000' }], savedAt: '2024-01-01T00:00:00.000Z', ...overrides });
}

describe('vehicleDesignRepository.findByUser', () => {
  it('returns design for the user', () => { const d = seedDesign(); expect(vehicleDesignRepository.findByUser('user-1')).toEqual(d); });
  it('returns undefined when user has no designs', () => { expect(vehicleDesignRepository.findByUser('user-99')).toBeUndefined(); });
  it('returns most recently saved design', () => {
    seedDesign({ savedAt: '2024-01-01T00:00:00.000Z' });
    const latest = seedDesign({ savedAt: '2024-03-01T00:00:00.000Z' });
    expect(vehicleDesignRepository.findByUser('user-1')).toEqual(latest);
  });
});

describe('vehicleDesignRepository.findAllByUser', () => {
  it('sorts designs newest first', () => {
    const old = seedDesign({ savedAt: '2024-01-01T00:00:00.000Z' });
    const newest = seedDesign({ savedAt: '2024-05-01T00:00:00.000Z' });
    expect(vehicleDesignRepository.findAllByUser('user-1').map((d) => d.id)).toEqual([newest.id, old.id]);
  });
});

describe('vehicleDesignRepository.create', () => {
  it('stores record with generated id', () => { const d = seedDesign(); expect(d.id).toBeDefined(); });
});

describe('vehicleDesignRepository.delete', () => {
  it('removes record and returns true', () => { const d = seedDesign(); expect(vehicleDesignRepository.delete(d.id)).toBe(true); });
  it('returns false for unknown id', () => { expect(vehicleDesignRepository.delete('nonexistent')).toBe(false); });
});
