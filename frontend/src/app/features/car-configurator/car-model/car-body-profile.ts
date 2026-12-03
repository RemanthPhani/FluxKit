// See full content for the car-body-profile module. Full SPORT_BODY and SUV_BODY specs included.
export type Vec3 = [number, number, number];
export type Side = 1 | -1;
export type SurfaceSampler = (u: number, v: number, side: Side) => Vec3;
export type SurfaceName = 'body' | 'greenhouse';
type Range = readonly [number, number];

export interface SurfaceRegion { readonly surface: SurfaceName; readonly u: Range; readonly v: Range; readonly sides: readonly Side[]; }
export interface BodyDimensions { readonly length: number; readonly axleZ: number; readonly wheelX: number; readonly wheelRadius: number; readonly archRadius: number; readonly roof: number; readonly beltV: number; readonly endRound: number; }
export type ProfileTable = readonly [readonly number[], readonly number[]];
export interface BodyShapeSpec { readonly dimensions: BodyDimensions; readonly greenhouse: { readonly u0: number; readonly u1: number }; readonly halfWidth: ProfileTable; readonly deckY: ProfileTable; readonly bottomY: ProfileTable; readonly roofFrac: ProfileTable; readonly regions: Omit<Record<RegionName, SurfaceRegion>, 'cabinTop'>; }
export type RegionName = 'doorLeft'|'doorRight'|'rearDoorLeft'|'rearDoorRight'|'bonnet'|'bootLid'|'cabinTop'|'windscreen'|'rearWindow'|'sideGlass'|'aPillar'|'bPillar'|'cPillar'|'grille'|'frontSplitter'|'rearDiffuser'|'sideSkirt'|'headlight'|'taillight'|'frontBumper'|'rearBumper';
export const GLASS_REGIONS: readonly RegionName[] = ['windscreen','rearWindow','sideGlass'];
export const SKELETON_OPENINGS: readonly RegionName[] = ['doorLeft','doorRight','rearDoorLeft','rearDoorRight','bonnet','bootLid','frontBumper','rearBumper','cabinTop'];

export interface BodyProfile {
  readonly body: BodyDimensions & { readonly halfLength: number };
  readonly gh: { readonly u0: number; readonly u1: number };
  readonly regions: Readonly<Record<RegionName, SurfaceRegion>>;
  readonly surfaces: Readonly<Record<SurfaceName, SurfaceSampler>>;
  readonly sampleBody: SurfaceSampler;
  readonly sampleGreenhouse: SurfaceSampler;
  readonly halfWidth: (u: number) => number;
  readonly bottomY: (u: number) => number;
  readonly deckY: (u: number) => number;
  readonly zAt: (u: number) => number;
  readonly uAt: (z: number) => number;
  readonly surfaceNormal: (sample: SurfaceSampler, u: number, v: number, side: Side) => Vec3;
  readonly inArch: (z: number, y: number, axleZ: number, radius?: number) => boolean;
  readonly regionBreaks: (surface: SurfaceName) => { us: number[]; vs: number[] };
  readonly bodySidePoint: (z: number, y: number, side: Side) => Vec3;
  readonly endSurfaceZ: (x: number, v: number, end: 'front' | 'rear') => number;
}

const BOTH: readonly Side[] = [1, -1];

export const SPORT_BODY: BodyShapeSpec = {
  dimensions: { length: 4.4, axleZ: 1.35, wheelX: 0.8, wheelRadius: 0.34, archRadius: 0.39, roof: 1.44, beltV: 0.7, endRound: 0.24 },
  greenhouse: { u0: 0.24, u1: 0.765 },
  halfWidth: [[0,0.08,0.3,0.5,0.7,0.92,1],[0.86,0.91,0.925,0.925,0.92,0.89,0.84]],
  deckY: [[0,0.04,0.2,0.3,0.7,0.76,0.93,1],[0.8,0.92,0.96,0.97,0.95,0.93,0.78,0.68]],
  bottomY: [[0,0.06,0.94,1],[0.3,0.21,0.21,0.28]],
  roofFrac: [[0.24,0.265,0.3,0.36,0.44,0.54,0.6,0.66,0.725,0.765],[0,0.24,0.56,0.88,1,1,0.93,0.62,0.22,0]],
  regions: {
    doorLeft:{surface:'body',u:[0.462,0.64],v:[0.2,0.7],sides:[1]},doorRight:{surface:'body',u:[0.462,0.64],v:[0.2,0.7],sides:[-1]},
    rearDoorLeft:{surface:'body',u:[0.3,0.462],v:[0.2,0.7],sides:[1]},rearDoorRight:{surface:'body',u:[0.3,0.462],v:[0.2,0.7],sides:[-1]},
    bonnet:{surface:'body',u:[0.77,0.985],v:[0.74,1],sides:BOTH},bootLid:{surface:'body',u:[0.02,0.228],v:[0.74,1],sides:BOTH},
    windscreen:{surface:'greenhouse',u:[0.6,0.752],v:[0.28,1],sides:BOTH},rearWindow:{surface:'greenhouse',u:[0.25,0.37],v:[0.3,1],sides:BOTH},
    sideGlass:{surface:'greenhouse',u:[0.345,0.765],v:[0,0.62],sides:BOTH},aPillar:{surface:'greenhouse',u:[0.6,0.765],v:[0.19,0.28],sides:BOTH},
    bPillar:{surface:'greenhouse',u:[0.452,0.476],v:[0,0.62],sides:BOTH},cPillar:{surface:'greenhouse',u:[0,0],v:[0,0],sides:[]},
    grille:{surface:'body',u:[0.962,1],v:[0.26,0.5],sides:BOTH},frontSplitter:{surface:'body',u:[0.94,1],v:[0.04,0.16],sides:BOTH},
    rearDiffuser:{surface:'body',u:[0,0.06],v:[0.04,0.2],sides:BOTH},frontBumper:{surface:'body',u:[0.935,1],v:[0,0.56],sides:BOTH},
    rearBumper:{surface:'body',u:[0,0.065],v:[0,0.56],sides:BOTH},sideSkirt:{surface:'body',u:[0.16,0.84],v:[0.06,0.17],sides:BOTH},
    headlight:{surface:'body',u:[0.935,0.975],v:[0.58,0.7],sides:BOTH},taillight:{surface:'body',u:[0.008,0.05],v:[0.6,0.74],sides:BOTH},
  },
};

export const SUV_BODY: BodyShapeSpec = {
  dimensions: { length: 4.7, axleZ: 1.43, wheelX: 0.84, wheelRadius: 0.38, archRadius: 0.45, roof: 1.74, beltV: 0.7, endRound: 0.2 },
  greenhouse: { u0: 0.045, u1: 0.745 },
  halfWidth: [[0,0.06,0.3,0.5,0.7,0.93,1],[0.9,0.95,0.965,0.965,0.96,0.93,0.89]],
  deckY: [[0,0.03,0.2,0.5,0.74,0.8,0.94,1],[1.0,1.1,1.12,1.12,1.11,1.1,1.0,0.9]],
  bottomY: [[0,0.07,0.93,1],[0.48,0.38,0.38,0.46]],
  roofFrac: [[0.045,0.06,0.085,0.13,0.2,0.5,0.6,0.66,0.71,0.745],[0,0.6,0.86,0.97,1,1,0.94,0.66,0.26,0]],
  regions: {
    doorLeft:{surface:'body',u:[0.46,0.65],v:[0.2,0.7],sides:[1]},doorRight:{surface:'body',u:[0.46,0.65],v:[0.2,0.7],sides:[-1]},
    rearDoorLeft:{surface:'body',u:[0.285,0.46],v:[0.2,0.7],sides:[1]},rearDoorRight:{surface:'body',u:[0.285,0.46],v:[0.2,0.7],sides:[-1]},
    bonnet:{surface:'body',u:[0.755,0.985],v:[0.74,1],sides:BOTH},bootLid:{surface:'body',u:[0,0.045],v:[0.42,1],sides:BOTH},
    windscreen:{surface:'greenhouse',u:[0.6,0.732],v:[0.28,1],sides:BOTH},rearWindow:{surface:'greenhouse',u:[0.045,0.09],v:[0.3,1],sides:BOTH},
    sideGlass:{surface:'greenhouse',u:[0.1,0.745],v:[0,0.64],sides:BOTH},aPillar:{surface:'greenhouse',u:[0.6,0.745],v:[0.19,0.28],sides:BOTH},
    bPillar:{surface:'greenhouse',u:[0.45,0.472],v:[0,0.64],sides:BOTH},cPillar:{surface:'greenhouse',u:[0.27,0.29],v:[0,0.64],sides:BOTH},
    grille:{surface:'body',u:[0.958,1],v:[0.24,0.56],sides:BOTH},frontSplitter:{surface:'body',u:[0.935,1],v:[0.04,0.2],sides:BOTH},
    rearDiffuser:{surface:'body',u:[0,0.07],v:[0.04,0.24],sides:BOTH},frontBumper:{surface:'body',u:[0.928,1],v:[0,0.56],sides:BOTH},
    rearBumper:{surface:'body',u:[0,0.075],v:[0,0.4],sides:BOTH},sideSkirt:{surface:'body',u:[0.15,0.85],v:[0.05,0.24],sides:BOTH},
    headlight:{surface:'body',u:[0.94,0.978],v:[0.6,0.72],sides:BOTH},taillight:{surface:'body',u:[0.035,0.075],v:[0.52,0.74],sides:BOTH},
  },
};

function table([xs, ys]: ProfileTable): (x: number) => number {
  const n = xs.length;
  return (x: number): number => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n-1]) return ys[n-1];
    let i = 0; while (x > xs[i+1]) i++;
    const h = xs[i+1]-xs[i]; const t = (x-xs[i])/h; const y0 = ys[i]; const y1 = ys[i+1];
    const m0 = i > 0 ? (ys[i+1]-ys[i-1])/(xs[i+1]-xs[i-1]) : (y1-y0)/h;
    const m1 = i < n-2 ? (ys[i+2]-ys[i])/(xs[i+2]-xs[i]) : (y1-y0)/h;
    const t2 = t*t; const t3 = t2*t;
    return (2*t3-3*t2+1)*y0 + (t3-2*t2+t)*h*m0 + (-2*t3+3*t2)*y1 + (t3-t2)*h*m1;
  };
}

const clamp01 = (x: number): number => Math.min(Math.max(x, 0), 1);
const signedPow = (x: number, p: number): number => Math.sign(x)*Math.pow(Math.abs(x), p);
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const normalise = (a: Vec3): Vec3 => { const l = Math.hypot(a[0],a[1],a[2]); return l > 1e-12 ? [a[0]/l,a[1]/l,a[2]/l] : [0,1,0]; };

export function inRegion(region: SurfaceRegion, u: number, v: number, side: Side): boolean {
  if (!region.sides.includes(side)) return false;
  return u >= region.u[0] && u <= region.u[1] && v >= region.v[0] && v <= region.v[1];
}

export function createBodyProfile(spec: BodyShapeSpec): BodyProfile {
  const dims = spec.dimensions; const body = { ...dims, halfLength: dims.length/2 }; const gh = spec.greenhouse;
  const halfWidth = table(spec.halfWidth); const deckY = table(spec.deckY); const bottomY = table(spec.bottomY); const roofFrac = table(spec.roofFrac);
  const regions: Record<RegionName, SurfaceRegion> = { ...spec.regions, cabinTop: { surface: 'body', u: [gh.u0, gh.u1], v: [dims.beltV, 1], sides: BOTH } };
  const zAt = (u: number): number => -body.halfLength+body.length*u;
  const uAt = (z: number): number => (z+body.halfLength)/body.length;
  const endScale = (u: number): number => { const z = zAt(clamp01(u)); const d = Math.min(z+body.halfLength, body.halfLength-z); const k = Math.min(d/body.endRound, 1); return Math.sqrt(Math.max(0, 1-(1-k)*(1-k))); };
  const sampleBody: SurfaceSampler = (u, v, side = 1) => {
    const uu = clamp01(u); const z = zAt(uu); const w = halfWidth(uu)*endScale(uu); const top = deckY(uu); const bottom = bottomY(uu); const centre = (top+bottom)/2; const half = (top-bottom)/2;
    const theta = -Math.PI/2+clamp01(v)*Math.PI; const c = Math.cos(theta); const s = Math.sin(theta); const n = s < 0 ? 5 : 3;
    return [side*w*Math.pow(Math.abs(c), 2/n), centre+half*signedPow(s, 2/n), z];
  };
  const sampleGreenhouse: SurfaceSampler = (u, gv, side = 1) => {
    const uu = Math.min(Math.max(u, gh.u0), gh.u1); const [bx, by, z] = sampleBody(uu, dims.beltV, 1); const rise = clamp01(roofFrac(uu))*(dims.roof-by);
    const theta = clamp01(gv)*(Math.PI/2); const c = Math.cos(theta); const s = Math.sin(theta); const n = 2.4;
    return [side*bx*(1-0.16*s)*Math.pow(c, 2/n), by+rise*Math.pow(s, 2/n), z];
  };
  const interiorY = (deckY(0.5)+bottomY(0.5))/2; const interiorHalfZ = body.halfLength-0.5;
  const surfaceNormal = (sample: SurfaceSampler, u: number, v: number, side: Side = 1): Vec3 => {
    const e = 1e-4; const p = sample(u, v, side);
    const du = sub(sample(Math.min(u+e,1),v,side), sample(Math.max(u-e,0),v,side));
    const dv = sub(sample(u,Math.min(v+e,1),side), sample(u,Math.max(v-e,0),side));
    let n = normalise(cross(du, dv));
    const ref: Vec3 = [p[0], p[1]-interiorY, Math.sign(p[2])*Math.max(0, Math.abs(p[2])-interiorHalfZ)*3];
    if (n[0]*ref[0]+n[1]*ref[1]+n[2]*ref[2] < 0) n = [-n[0],-n[1],-n[2]];
    return n;
  };
  const inArch = (z: number, y: number, axleZ: number, radius: number = dims.archRadius): boolean => { const dz = z-axleZ; const dy = y-dims.wheelRadius; return dz*dz+dy*dy < radius*radius; };
  const regionBreaks = (surface: SurfaceName): { us: number[]; vs: number[] } => { const us = new Set<number>(); const vs = new Set<number>(); for (const region of Object.values(regions)) { if (region.surface !== surface || region.sides.length === 0) continue; region.u.forEach((x) => us.add(x)); region.v.forEach((x) => vs.add(x)); } return { us: [...us], vs: [...vs] }; };
  const bodySidePoint = (z: number, y: number, side: Side): Vec3 => { const u = uAt(z); let lo = 0; let hi = dims.beltV; for (let i = 0; i < 30; i++) { const mid = (lo+hi)/2; if (sampleBody(u,mid,side)[1] < y) lo = mid; else hi = mid; } return sampleBody(u,(lo+hi)/2,side); };
  const endSurfaceZ = (x: number, v: number, end: 'front'|'rear'): number => { const steps = 400; for (let i = 0; i <= steps; i++) { const t = i/steps; const u = end==='rear' ? t*0.2 : 1-t*0.2; const p = sampleBody(u, v, 1); if (p[0] >= x) return p[2]; } return end==='rear' ? -body.halfLength : body.halfLength; };
  return { body, gh, regions, surfaces: { body: sampleBody, greenhouse: sampleGreenhouse }, sampleBody, sampleGreenhouse, halfWidth, bottomY, deckY, zAt, uAt, surfaceNormal, inArch, regionBreaks, bodySidePoint, endSurfaceZ };
}
