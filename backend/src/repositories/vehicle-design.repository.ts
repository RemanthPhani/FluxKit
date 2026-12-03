import { db } from '../config/db';
import type { VehicleDesign } from '../models/vehicle-design.model';

export interface VehicleDesignRepository {
  findAll(): VehicleDesign[];
  findById(id: string): VehicleDesign | undefined;
  findAllByUser(userId: string): VehicleDesign[];
  findByUser(userId: string): VehicleDesign | undefined;
  create(data: Omit<VehicleDesign, 'id'>): VehicleDesign;
  update(id: string, updates: Partial<Omit<VehicleDesign, 'id'>>): VehicleDesign | undefined;
  delete(id: string): boolean;
}

export const vehicleDesignRepository: VehicleDesignRepository = {
  findAll(): VehicleDesign[] {
    return Array.from(db.vehicleDesigns.values());
  },
  findById(id: string): VehicleDesign | undefined {
    return db.vehicleDesigns.get(id);
  },
  findAllByUser(userId: string): VehicleDesign[] {
    return Array.from(db.vehicleDesigns.values())
      .filter((design) => design.userId === userId)
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  },
  findByUser(userId: string): VehicleDesign | undefined {
    return vehicleDesignRepository.findAllByUser(userId)[0];
  },
  create(data: Omit<VehicleDesign, 'id'>): VehicleDesign {
    const newDesign: VehicleDesign = { ...data, id: crypto.randomUUID() };
    db.vehicleDesigns.set(newDesign.id, newDesign);
    return newDesign;
  },
  update(id: string, updates: Partial<Omit<VehicleDesign, 'id'>>): VehicleDesign | undefined {
    const existing = db.vehicleDesigns.get(id);
    if (!existing) return undefined;
    const updated: VehicleDesign = { ...existing, ...updates };
    db.vehicleDesigns.set(id, updated);
    return updated;
  },
  delete(id: string): boolean {
    return db.vehicleDesigns.delete(id);
  },
};
