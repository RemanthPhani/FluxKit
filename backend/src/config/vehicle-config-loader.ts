import * as fs from 'fs';
import type { VehiclePartsConfig, VehiclePart, VehicleStyleType } from '../models/vehicle-parts-config.model';

export let vehicleConfig: VehiclePartsConfig | null = null;

export function initVehicleConfig(): void {
  const filePath = process.env['VEHICLE_CONFIG_PATH'];
  if (!filePath) {
    console.error('[VehicleConfigLoader] VEHICLE_CONFIG_PATH environment variable is not set — cannot start server.');
    process.exit(1);
  }
  vehicleConfig = loadVehicleConfig(filePath);
  console.log(`[VehicleConfigLoader] Loaded vehicle config from "${filePath}" (vehicleType: ${vehicleConfig.vehicleType}, parts: ${vehicleConfig.parts.length}).`);
}

export function loadVehicleConfig(filePath: string): VehiclePartsConfig {
  let raw: string;
  try { raw = fs.readFileSync(filePath, 'utf-8'); }
  catch (err) { console.error(`[VehicleConfigLoader] Cannot read file "${filePath}": ${(err as Error).message} — halting startup.`); process.exit(1); }
  let parsed: unknown;
  try { parsed = JSON.parse(raw); }
  catch { console.error(`[VehicleConfigLoader] "${filePath}" contains invalid JSON — halting startup.`); process.exit(1); }
  return validateVehiclePartsConfig(filePath, parsed);
}

export function validateVehiclePartsConfig(source: string, raw: unknown): VehiclePartsConfig {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) { console.error(`[VehicleConfigLoader] "${source}": root value must be a JSON object — halting startup.`); process.exit(1); }
  const obj = raw as Record<string, unknown>;
  if (obj['vehicleType'] !== 'car' && obj['vehicleType'] !== 'bike') { console.error(`[VehicleConfigLoader] "${source}": "vehicleType" must be exactly "car" or "bike" (got ${JSON.stringify(obj['vehicleType'])}) — halting startup.`); process.exit(1); }
  const vehicleType = obj['vehicleType'] as 'car' | 'bike';
  if (!Array.isArray(obj['parts'])) { console.error(`[VehicleConfigLoader] "${source}": "parts" must be an array — halting startup.`); process.exit(1); }
  const partsRaw = obj['parts'] as unknown[];
  if (partsRaw.length < 1 || partsRaw.length > 20) { console.error(`[VehicleConfigLoader] "${source}": "parts" must contain 1–20 items (found ${partsRaw.length}) — halting startup.`); process.exit(1); }
  const parts: VehiclePart[] = [];
  for (let i = 0; i < partsRaw.length; i++) parts.push(validatePart(source, i, partsRaw[i]));
  return { vehicleType, parts };
}

function validatePart(source: string, index: number, raw: unknown): VehiclePart {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) { console.error(`[VehicleConfigLoader] "${source}": parts[${index}] must be an object — halting startup.`); process.exit(1); }
  const obj = raw as Record<string, unknown>;
  if (typeof obj['partName'] !== 'string' || obj['partName'].trim() === '') { console.error(`[VehicleConfigLoader] "${source}": parts[${index}].partName is missing or empty — halting startup.`); process.exit(1); }
  if (obj['partName'].length > 50) { console.error(`[VehicleConfigLoader] "${source}": parts[${index}].partName exceeds 50 characters — halting startup.`); process.exit(1); }
  const partName = obj['partName'];
  if (!Array.isArray(obj['styleTypes'])) { console.error(`[VehicleConfigLoader] "${source}": parts[${index}].styleTypes must be an array — halting startup.`); process.exit(1); }
  const styleTypesRaw = obj['styleTypes'] as unknown[];
  if (styleTypesRaw.length < 1 || styleTypesRaw.length > 20) { console.error(`[VehicleConfigLoader] "${source}": parts[${index}].styleTypes must contain 1–20 items (found ${styleTypesRaw.length}) — halting startup.`); process.exit(1); }
  const seenStyleIds = new Set<string>();
  const styleTypes: VehicleStyleType[] = [];
  for (let j = 0; j < styleTypesRaw.length; j++) {
    const styleType = validateStyleType(source, index, j, styleTypesRaw[j]);
    if (seenStyleIds.has(styleType.styleId)) { console.error(`[VehicleConfigLoader] "${source}": parts[${index}].styleTypes[${j}].styleId "${styleType.styleId}" is duplicated within part "${partName}" — halting startup.`); process.exit(1); }
    seenStyleIds.add(styleType.styleId);
    styleTypes.push(styleType);
  }
  return { partName, styleTypes };
}

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function validateStyleType(source: string, partIndex: number, styleIndex: number, raw: unknown): VehicleStyleType {
  const loc = `parts[${partIndex}].styleTypes[${styleIndex}]`;
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) { console.error(`[VehicleConfigLoader] "${source}": ${loc} must be an object — halting startup.`); process.exit(1); }
  const obj = raw as Record<string, unknown>;
  if (typeof obj['styleId'] !== 'string' || obj['styleId'].trim() === '') { console.error(`[VehicleConfigLoader] "${source}": ${loc}.styleId is missing or empty — halting startup.`); process.exit(1); }
  if (obj['styleId'].length > 50) { console.error(`[VehicleConfigLoader] "${source}": ${loc}.styleId exceeds 50 characters — halting startup.`); process.exit(1); }
  const styleId = obj['styleId'];
  if (typeof obj['styleName'] !== 'string' || obj['styleName'].trim() === '') { console.error(`[VehicleConfigLoader] "${source}": ${loc}.styleName is missing or empty — halting startup.`); process.exit(1); }
  if (obj['styleName'].length > 50) { console.error(`[VehicleConfigLoader] "${source}": ${loc}.styleName exceeds 50 characters — halting startup.`); process.exit(1); }
  const styleName = obj['styleName'];
  if (!Array.isArray(obj['colors'])) { console.error(`[VehicleConfigLoader] "${source}": ${loc}.colors must be an array — halting startup.`); process.exit(1); }
  const colorsRaw = obj['colors'] as unknown[];
  if (colorsRaw.length < 1 || colorsRaw.length > 20) { console.error(`[VehicleConfigLoader] "${source}": ${loc}.colors must contain 1–20 items (found ${colorsRaw.length}) — halting startup.`); process.exit(1); }
  for (let k = 0; k < colorsRaw.length; k++) {
    const color = colorsRaw[k];
    if (typeof color !== 'string' || !HEX_COLOR_RE.test(color)) { console.error(`[VehicleConfigLoader] "${source}": ${loc}.colors[${k}] must be a 7-character hex color in #RRGGBB format (got ${JSON.stringify(color)}) — halting startup.`); process.exit(1); }
  }
  const specs: { price?: number; weightKg?: number; powerHp?: number } = {};
  for (const key of ['price', 'weightKg', 'powerHp'] as const) {
    const value = obj[key];
    if (value === undefined) continue;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) { console.error(`[VehicleConfigLoader] "${source}": ${loc}.${key} must be a non-negative number when present (got ${JSON.stringify(value)}) — halting startup.`); process.exit(1); }
    specs[key] = value;
  }
  return { styleId, styleName, colors: colorsRaw as string[], ...specs };
}
