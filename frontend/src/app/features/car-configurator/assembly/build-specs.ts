import type { DesignState, VehicleConfig } from '../../../shared/models/vehicle-config.model';
import { SPORT_BODY, SUV_BODY, createBodyProfile } from '../car-model/car-body-profile';
import { selectedStyle } from './assembly-catalogue';

export interface BuildSpecs {
  readonly lengthM: number;
  readonly widthM: number;
  readonly heightM: number;
  readonly wheelbaseM: number;
  readonly clearanceMm: number;
  readonly weightKg: number;
  readonly powerHp: number;
  readonly zeroToHundredS: number;
  readonly priceEur: number;
}

const PROFILES = { sport: createBodyProfile(SPORT_BODY), suv: createBodyProfile(SUV_BODY) };

export function computeBuildSpecs(config: VehicleConfig, design: DesignState | null): BuildSpecs {
  let weightKg = 0;
  let powerHp = 0;
  let priceEur = 0;
  for (const part of config.parts) {
    const styleId = design?.parts.find((p) => p.partName === part.partName)?.selectedStyleId;
    const style = part.styleTypes.find((s) => s.styleId === styleId) ?? part.styleTypes[0];
    weightKg += style?.weightKg ?? 0;
    powerHp += style?.powerHp ?? 0;
    priceEur += style?.price ?? 0;
  }
  const profile = selectedStyle(design, 'Body') === 'body-suv' ? PROFILES.suv : PROFILES.sport;
  const electric = selectedStyle(design, 'Engine') === 'engine-ev';
  const automatic = selectedStyle(design, 'Gearbox') === 'gearbox-auto';
  const kgPerHp = powerHp > 0 ? weightKg / powerHp : 20;
  const launch = (electric ? 0.82 : 1) * (automatic && !electric ? 0.96 : 1);
  const zeroToHundredS = Math.min(16, Math.max(2.8, 0.95 * kgPerHp * launch));
  return {
    lengthM: profile.body.length,
    widthM: profile.halfWidth(0.5) * 2,
    heightM: profile.body.roof,
    wheelbaseM: profile.body.axleZ * 2,
    clearanceMm: Math.round(profile.bottomY(0.5) * 1000),
    weightKg: Math.round(weightKg),
    powerHp: Math.round(powerHp),
    zeroToHundredS: Math.round(zeroToHundredS * 10) / 10,
    priceEur: Math.round(priceEur),
  };
}
