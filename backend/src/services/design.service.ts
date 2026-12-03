import { vehicleDesignRepository } from '../repositories/vehicle-design.repository';
import { vehicleConfig } from '../config/vehicle-config-loader';
import { NotFoundError, ValidationError } from '../utils/errors';
import type { VehicleDesign, PartSelection } from '../models/vehicle-design.model';

export const MAX_DESIGN_NAME_LENGTH = 60;
export const DEFAULT_DESIGN_NAME = 'My design';

function buildDefaultParts(): PartSelection[] {
  if (!vehicleConfig) throw new Error('vehicleConfig has not been initialised.');
  return vehicleConfig.parts.map((part) => ({ partName: part.partName, styleId: part.styleTypes[0].styleId, color: part.styleTypes[0].colors[0] }));
}

function validateParts(parts: PartSelection[]): void {
  if (!vehicleConfig) throw new Error('vehicleConfig has not been initialised.');
  for (const selection of parts) {
    const part = vehicleConfig.parts.find((p) => p.partName === selection.partName);
    if (part === undefined) throw new ValidationError(`Invalid partName "${selection.partName}": no such part exists in the vehicle configuration.`);
    const styleType = part.styleTypes.find((s) => s.styleId === selection.styleId);
    if (styleType === undefined) throw new ValidationError(`Invalid styleId "${selection.styleId}" for part "${selection.partName}": no such style type exists for this part.`);
    if (!styleType.colors.includes(selection.color)) throw new ValidationError(`Invalid color "${selection.color}" for styleId "${selection.styleId}" on part "${selection.partName}": color is not available for this style type.`);
  }
}

function validatePartsShape(parts: unknown): asserts parts is PartSelection[] {
  const ok = Array.isArray(parts) && parts.every((p) => typeof p === 'object' && p !== null && typeof (p as PartSelection).partName === 'string' && typeof (p as PartSelection).styleId === 'string' && typeof (p as PartSelection).color === 'string');
  if (!ok) throw new ValidationError('"parts" must be an array of { partName, styleId, color } objects.');
}

function validateName(name: unknown): string {
  if (typeof name !== 'string') throw new ValidationError('"name" is required.');
  const trimmed = name.trim();
  if (trimmed.length === 0) throw new ValidationError('"name" must not be empty.');
  if (trimmed.length > MAX_DESIGN_NAME_LENGTH) throw new ValidationError(`"name" must be at most ${MAX_DESIGN_NAME_LENGTH} characters.`);
  return trimmed;
}

const MAX_INSTALLED_PARTS = 100;
const MAX_PART_ID_LENGTH = 40;

function validateInstalledParts(installedParts: unknown): string[] | undefined {
  if (installedParts === undefined) return undefined;
  const ok = Array.isArray(installedParts) && installedParts.length <= MAX_INSTALLED_PARTS && installedParts.every((id) => typeof id === 'string' && id.length > 0 && id.length <= MAX_PART_ID_LENGTH);
  if (!ok) throw new ValidationError(`"installedParts" must be an array of at most ${MAX_INSTALLED_PARTS} part IDs (1–${MAX_PART_ID_LENGTH} characters each).`);
  return [...new Set(installedParts as string[])];
}

function findOwned(userId: string, id: string): VehicleDesign {
  const design = vehicleDesignRepository.findById(id);
  if (design === undefined || design.userId !== userId) throw new NotFoundError('Design not found.');
  return design;
}

export const designService = {
  async listDesigns(userId: string): Promise<VehicleDesign[]> { return vehicleDesignRepository.findAllByUser(userId); },

  async getDesignById(userId: string, id: string): Promise<VehicleDesign> { return findOwned(userId, id); },

  async createDesign(userId: string, name: unknown, parts: unknown, installedParts?: unknown): Promise<VehicleDesign> {
    const validName = validateName(name);
    validatePartsShape(parts);
    validateParts(parts);
    const installed = validateInstalledParts(installedParts) ?? [];
    return vehicleDesignRepository.create({ userId, name: validName, parts, installedParts: installed, savedAt: new Date().toISOString() });
  },

  async updateDesign(userId: string, id: string, name: unknown, parts: unknown, installedParts?: unknown): Promise<VehicleDesign> {
    findOwned(userId, id);
    const validName = validateName(name);
    validatePartsShape(parts);
    validateParts(parts);
    const installed = validateInstalledParts(installedParts);
    return vehicleDesignRepository.update(id, { name: validName, parts, ...(installed !== undefined ? { installedParts: installed } : {}), savedAt: new Date().toISOString() })!;
  },

  async deleteDesign(userId: string, id: string): Promise<void> {
    findOwned(userId, id);
    vehicleDesignRepository.delete(id);
  },

  async getDesign(userId: string): Promise<VehicleDesign> {
    const existing = vehicleDesignRepository.findByUser(userId);
    if (existing !== undefined) return existing;
    const defaultParts = buildDefaultParts();
    return { id: '', userId, name: DEFAULT_DESIGN_NAME, parts: defaultParts, savedAt: new Date().toISOString() };
  },

  async saveDesign(userId: string, parts: PartSelection[]): Promise<VehicleDesign> {
    validateParts(parts);
    const savedAt = new Date().toISOString();
    const existing = vehicleDesignRepository.findByUser(userId);
    if (existing !== undefined) return vehicleDesignRepository.update(existing.id, { parts, savedAt })!;
    return vehicleDesignRepository.create({ userId, name: DEFAULT_DESIGN_NAME, parts, savedAt });
  },
};
