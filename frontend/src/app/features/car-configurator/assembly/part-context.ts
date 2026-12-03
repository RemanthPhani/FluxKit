import * as THREE from 'three';
import type { BodyProfile, RegionName, Side, SurfaceRegion, SurfaceSampler, Vec3 } from '../car-model/car-body-profile';
import type { CarMaterials } from '../car-model/car-materials';
import { buildPatch, edgeStrip, gridValues, surfaceRibbon } from '../car-model/car-geometry';
import type { PatchOptions } from '../car-model/car-geometry';
import type { PartOptions } from './assembly-catalogue';

export interface PartBuildContext {
  readonly p: BodyProfile;
  readonly m: CarMaterials;
  readonly options: PartOptions;
  readonly suv: boolean;
}

export interface HingeSpec {
  readonly axis: 'x' | 'y';
  readonly angle: number;
}

export interface BuiltPart {
  readonly content: THREE.Group;
  readonly slot: Vec3;
  readonly hinge?: HingeSpec;
  readonly pickMeshes?: THREE.Object3D[];
  readonly lights?: THREE.Light[];
}

export const SIDES: readonly Side[] = [1, -1];
export const SEGMENTS_U = 170;
export const SEGMENTS_V = 56;

export function floorY(p: BodyProfile): number { return p.bottomY(0.5) + 0.09; }
export function interiorLift(p: BodyProfile): number { return floorY(p) - 0.3; }
export function firewallZ(p: BodyProfile): number { return p.zAt(p.regions.bonnet.u[0]) - 0.03; }
export function engineCentre(p: BodyProfile): Vec3 { const z = firewallZ(p) + 0.4; return [0, p.bottomY(p.uAt(z)) + 0.33, z]; }
export function radiatorZ(p: BodyProfile): number { return p.zAt(p.regions.frontBumper.u[0]) - 0.07; }
export function strutX(p: BodyProfile): number { return p.body.wheelX - 0.16; }
export const FRONT_SEAT_Z = -0.12;
export function rearSeatZ(suv: boolean): number { return suv ? -0.78 : -0.66; }

export function patch(p: BodyProfile, options: Omit<PatchOptions, 'normal'>): THREE.BufferGeometry {
  return buildPatch({ ...options, normal: p.surfaceNormal });
}

export function ribbon(p: BodyProfile, sample: SurfaceSampler, runs: ReadonlyArray<ReadonlyArray<[number, number]>>, closed: boolean, side: Side, width: number, lift: number): THREE.BufferGeometry {
  return surfaceRibbon(sample, p.surfaceNormal, runs, closed, side, width, lift);
}

export function edge(p: BodyProfile, sample: SurfaceSampler, runs: ReadonlyArray<ReadonlyArray<[number, number]>>, closed: boolean, side: Side, outer: number, inner: number): THREE.BufferGeometry {
  return edgeStrip(sample, p.surfaceNormal, runs, closed, side, outer, inner);
}

export function regionGrid(region: SurfaceRegion, u = region.u, v = region.v): { us: number[]; vs: number[] } {
  return {
    us: gridValues(u, Math.max(6, Math.ceil((u[1] - u[0]) * SEGMENTS_U))),
    vs: gridValues(v, Math.max(4, Math.ceil((v[1] - v[0]) * SEGMENTS_V))),
  };
}

export function regionInset(p: BodyProfile, name: RegionName, gap: number): SurfaceRegion {
  const r = p.regions[name];
  const arcU = p.body.length;
  const arcV = r.surface === 'body' ? 2.5 : 1.0;
  const shrink = (range: readonly [number, number], g: number): [number, number] => [
    range[0] <= 0 ? 0 : range[0] + g,
    range[1] >= 1 ? 1 : range[1] - g,
  ];
  return { ...r, u: shrink(r.u, gap / arcU), v: shrink(r.v, gap / arcV) };
}

export function carSpace(content: THREE.Group, pivot: Vec3): THREE.Group {
  const g = new THREE.Group();
  g.position.set(-pivot[0], -pivot[1], -pivot[2]);
  content.add(g);
  return g;
}

export function surfacePose(p: BodyProfile, u: number, v: number, side: Side, lift: number): { position: THREE.Vector3; quaternion: THREE.Quaternion } {
  const pt = p.sampleBody(u, v, side);
  const n = p.surfaceNormal(p.sampleBody, u, v, side);
  return {
    position: new THREE.Vector3(pt[0] + n[0] * lift, pt[1] + n[1] * lift, pt[2] + n[2] * lift),
    quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(side, 0, 0), new THREE.Vector3(n[0], n[1], n[2]).normalize()),
  };
}

export function inWheelArch(p: BodyProfile, pt: Vec3, margin = 0): boolean {
  const wellX = p.body.wheelX - 0.22;
  const r = p.body.archRadius + margin;
  return Math.abs(pt[0]) > wellX && (p.inArch(pt[2], pt[1], p.body.axleZ, r) || p.inArch(pt[2], pt[1], -p.body.axleZ, r));
}
