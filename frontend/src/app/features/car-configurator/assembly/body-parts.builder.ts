// See full content in body-parts.builder.ts - this is the complete implementation
import * as THREE from 'three';
import { GLASS_REGIONS, inRegion } from '../car-model/car-body-profile';
import type { RegionName, Side, SurfaceRegion, Vec3 } from '../car-model/car-body-profile';
import { boundaryRuns, cylinder, flipGeometry, gridValues, lathe, place, roundedBox } from '../car-model/car-geometry';
import { SIDES, carSpace, edge, inWheelArch, patch, regionGrid, regionInset, ribbon, surfacePose } from './part-context';
import type { BuiltPart, PartBuildContext } from './part-context';

const PANEL_GAP = 0.004;

function addPanel(ctx: PartBuildContext, parent: THREE.Object3D, region: SurfaceRegion, thickness: number, innerMaterial: THREE.Material, skip?: (u: number, v: number, pt: Vec3) => boolean): void {
  const { p, m } = ctx; const sample = p.surfaces[region.surface];
  const { us, vs } = regionGrid(region);
  const arch = (u: number, v: number, pt: Vec3): boolean => inWheelArch(p, pt) || (skip?.(u, v, pt) ?? false);
  for (const side of region.sides) {
    place(parent, patch(p, { sample, us, vs, side, offset: 0.001, skip: arch }), m.paint);
    place(parent, flipGeometry(patch(p, { sample, us, vs, side, offset: -thickness, skip: arch })), innerMaterial);
    const loop = boundaryRuns(region.u, region.v, 300);
    place(parent, edge(p, sample, loop.runs, loop.closed, side, 0.001, -thickness), m.paint);
  }
}

export function buildDoor(ctx: PartBuildContext, regionName: RegionName, side: Side, front: boolean): BuiltPart {
  const { p, m } = ctx; const region = regionInset(p, regionName, PANEL_GAP);
  const pivot = p.sampleBody(region.u[1], (region.v[0]+region.v[1])/2, side);
  const content = new THREE.Group(); const c = carSpace(content, pivot);
  addPanel(ctx, c, region, 0.05, m.cabin);
  const handleU = region.u[0]+(region.u[1]-region.u[0])*0.22;
  const handle = surfacePose(p, handleU, 0.6, side, 0.006);
  const h = place(c, roundedBox(0.012,0.026,0.13,0.006,3), m.chrome);
  h.position.copy(handle.position); h.quaternion.copy(handle.quaternion);
  const uMid = (region.u[0]+region.u[1])/2;
  const rest = p.sampleBody(uMid, 0.46, side);
  place(c, roundedBox(0.07,0.05,(region.u[1]-region.u[0])*p.body.length*0.7,0.02,3), m.trimBlack, [rest[0]-side*0.1, rest[1], rest[2]]);
  if (front) c.add(buildMirror(ctx, side, region.u[1]-0.035));
  return { content, slot: pivot, hinge: { axis: 'y', angle: -side*1.05 } };
}

function buildMirror(ctx: PartBuildContext, side: Side, u: number): THREE.Group {
  const { p, m, suv } = ctx; const mirror = new THREE.Group();
  const anchor = p.sampleBody(u, p.body.beltV, side);
  mirror.position.set(anchor[0], anchor[1]+0.06, anchor[2]); if (suv) mirror.scale.setScalar(1.2);
  place(mirror, roundedBox(0.1,0.035,0.05,0.012), m.trimBlack, [side*0.05,0,0]);
  place(mirror, roundedBox(0.2,0.11,0.09,0.04,4), m.paint, [side*0.17,0.02,0], [0,side*0.12,0]);
  place(mirror, roundedBox(0.17,0.085,0.006,0.02,3), m.mirror, [side*0.17,0.02,-0.047], [0,side*0.12,0]);
  place(mirror, roundedBox(0.1,0.012,0.01,0.005,2), m.indicator, [side*0.2,0,0.043], [0,side*0.12,0]);
  return mirror;
}

export function buildBonnet(ctx: PartBuildContext): BuiltPart {
  const { p, m, options } = ctx; const region = regionInset(p, 'bonnet', PANEL_GAP);
  const top = p.sampleBody(region.u[0], 1, 1); const pivot: Vec3 = [0, top[1], top[2]];
  const content = new THREE.Group(); const c = carSpace(content, pivot);
  addPanel(ctx, c, region, 0.02, m.paint);
  if (options.Bonnet === 'bonnet-vented') {
    const du = region.u[1]-region.u[0];
    const vent: SurfaceRegion = { ...region, u: [region.u[0]+du*0.3, region.u[0]+du*0.62], v: [0.84, 0.94] };
    const { us, vs } = regionGrid(vent);
    for (const side of SIDES) {
      place(c, patch(p, { sample: p.sampleBody, us, vs, side, offset: 0.004 }), m.gloss);
      for (let i = 1; i < 6; i++) { const u = vent.u[0]+((vent.u[1]-vent.u[0])*i)/6; const run: Array<[number,number]> = []; for (let k = 0; k <= 10; k++) run.push([u, vent.v[0]+((vent.v[1]-vent.v[0])*k)/10]); place(c, ribbon(p, p.sampleBody, [run], false, side, 0.008, 0.007), m.trimBlack); }
    }
  } else {
    const run: Array<[number,number]> = []; for (let k = 0; k <= 30; k++) run.push([region.u[0]+((region.u[1]-region.u[0])*k)/30, 0.93]);
    for (const side of SIDES) place(c, ribbon(p, p.sampleBody, [run], false, side, 0.006, 0.0015), m.paint);
  }
  return { content, slot: pivot, hinge: { axis: 'x', angle: -0.9 } };
}

export function buildBootLid(ctx: PartBuildContext): BuiltPart {
  const { p, m, suv } = ctx; const region = regionInset(p, 'bootLid', PANEL_GAP);
  const top = p.sampleBody(region.u[1], 1, 1); const pivot: Vec3 = [0, top[1], top[2]];
  const content = new THREE.Group(); const c = carSpace(content, pivot);
  addPanel(ctx, c, region, 0.02, m.paint);
  const v = suv ? 0.62 : 0.78;
  const run: Array<[number,number]> = []; for (let k = 0; k <= 20; k++) run.push([region.u[0]+0.004+((region.u[1]-region.u[0])*0.5*k)/20, v]);
  for (const side of SIDES) place(c, ribbon(p, p.sampleBody, [run], false, side, 0.014, 0.004), m.chrome);
  const badge = p.sampleBody(0, suv ? 0.75 : 0.9, 1);
  place(c, roundedBox(0.12,0.04,0.012,0.01,2), m.chrome, [0, badge[1], badge[2]-0.008]);
  return { content, slot: pivot, hinge: { axis: 'x', angle: suv ? 1.1 : 1.0 } };
}

export function buildFrontBumper(ctx: PartBuildContext): BuiltPart {
  const { p, m, options, suv } = ctx; const region = regionInset(p, 'frontBumper', PANEL_GAP);
  const nose = p.sampleBody(1, 0.3, 1); const pivot: Vec3 = [0, nose[1], nose[2]];
  const content = new THREE.Group(); const c = carSpace(content, pivot);
  const sport = options['Front Bumper'] === 'front-bumper-sport';
  const intake: SurfaceRegion = { surface: 'body', u: [region.u[0]+0.012, region.u[0]+0.04], v: [0.13, 0.3], sides: [1,-1] };
  const grille = p.regions.grille;
  addPanel(ctx, c, region, 0.03, m.cabin, (u, v) => inRegion(grille, u, v, 1) || (sport && inRegion(intake, u, v, 1)));
  const g = regionGrid(grille); const slats = suv ? 4 : 6;
  for (const side of SIDES) {
    place(c, patch(p, { sample: p.sampleBody, us: g.us, vs: g.vs, side, offset: -0.01 }), m.gloss);
    for (let i = 1; i < slats; i++) { const v = grille.v[0]+((grille.v[1]-grille.v[0])*i)/slats; const run: Array<[number,number]> = []; for (let k = 0; k <= 30; k++) run.push([grille.u[0]+0.004+(1-grille.u[0]-0.004)*(k/30), v]); place(c, ribbon(p, p.sampleBody, [run], false, side, suv?0.012:0.006, -0.004), m.chrome); }
    const loop = boundaryRuns(grille.u, grille.v, 600); place(c, ribbon(p, p.sampleBody, loop.runs, loop.closed, side, 0.012, 0.004), m.chrome);
  }
  const splitter = p.regions.frontSplitter; const s = regionGrid(splitter);
  for (const side of SIDES) place(c, patch(p, { sample: p.sampleBody, us: s.us, vs: s.vs, side, offset: sport?0.012:0.004 }), suv?m.aluminium:m.trimBlack);
  if (sport) {
    const ig = regionGrid(intake);
    for (const side of SIDES) { place(c, patch(p, { sample: p.sampleBody, us: ig.us, vs: ig.vs, side, offset: -0.015 }), m.gloss); const loop = boundaryRuns(intake.u, intake.v, 600); place(c, edge(p, p.sampleBody, loop.runs, loop.closed, side, 0.001, -0.015), m.trimBlack); }
  } else {
    for (const side of SIDES) { const fog = surfacePose(p, region.u[0]+0.022, 0.2, side, 0.004); const lamp = new THREE.Group(); lamp.position.copy(fog.position); lamp.lookAt(fog.position.clone().add(new THREE.Vector3(side*0.3, 0, 1))); place(lamp, cylinder(0.035,0.02,'z',24), m.chrome); place(lamp, cylinder(0.03,0.022,'z',24), m.headLens, [0,0,0.002]); c.add(lamp); }
  }
  const plate = p.sampleBody(1, 0.18, 1); place(c, roundedBox(0.52,0.12,0.012,0.006), m.plate, [0, plate[1], plate[2]+0.012]);
  return { content, slot: pivot };
}

export function buildRearBumper(ctx: PartBuildContext): BuiltPart {
  const { p, m, options, suv } = ctx; const region = regionInset(p, 'rearBumper', PANEL_GAP);
  const tail = p.sampleBody(0, 0.3, 1); const pivot: Vec3 = [0, tail[1], tail[2]];
  const content = new THREE.Group(); const c = carSpace(content, pivot);
  addPanel(ctx, c, region, 0.03, m.cabin);
  const diffuser = p.regions.rearDiffuser; const d = regionGrid(diffuser);
  for (const side of SIDES) place(c, patch(p, { sample: p.sampleBody, us: d.us, vs: d.vs, side, offset: 0.004 }), suv?m.aluminium:m.trimBlack);
  const bottom = p.bottomY(0.02);
  if (options['Rear Bumper'] === 'rear-bumper-diffuser') { for (const x of [-0.42,-0.21,0,0.21,0.42]) place(c, roundedBox(0.012,0.09,0.34,0.004,1), m.gloss, [x, bottom+0.03, tail[2]+0.2]); }
  else { for (const side of SIDES) { const r = surfacePose(p, 0.035, 0.3, side, 0.004); const reflector = place(c, roundedBox(0.012,0.025,0.12,0.005,2), m.tailLens); reflector.position.copy(r.position); reflector.quaternion.copy(r.quaternion); } }
  const plate = p.sampleBody(0, suv?0.34:0.42, 1); place(c, roundedBox(0.52,0.12,0.012,0.006), m.plate, [0, plate[1], plate[2]-0.012]);
  return { content, slot: pivot };
}

const TINTS: Readonly<Record<string, { color: number; opacity: number }>> = { 'windows-clear': { color: 0x2a3438, opacity: 0.3 }, 'windows-light': { color: 0x0e1418, opacity: 0.55 }, 'windows-dark': { color: 0x050709, opacity: 0.82 } };

export function buildWindows(ctx: PartBuildContext): BuiltPart {
  const { p, m, options } = ctx; const tint = TINTS[options.Windows] ?? TINTS['windows-clear'];
  m.glass.color.setHex(tint.color); m.glass.opacity = tint.opacity;
  const { gh, regions, body } = p; const belt = p.sampleBody(0.5, body.beltV, 1)[1];
  const pivot: Vec3 = [0, (belt+body.roof)/2, p.zAt((gh.u0+gh.u1)/2)];
  const content = new THREE.Group(); const c = carSpace(content, pivot); const pickMeshes: THREE.Object3D[] = [];
  const breaks = p.regionBreaks('greenhouse'); const pad = 0.004;
  for (const name of GLASS_REGIONS) {
    const region = regions[name]; const u: [number,number] = [region.u[0]-pad, region.u[1]+pad]; const v: [number,number] = [Math.max(0,region.v[0]-pad*2), Math.min(1,region.v[1]+pad)];
    const us = gridValues(u, Math.max(12, Math.ceil((u[1]-u[0])*300)), breaks.us); const vs = gridValues(v, 24, breaks.vs);
    for (const side of region.sides) {
      const skip = name === 'sideGlass' ? (cu: number, cv: number): boolean => inRegion(regions.windscreen,cu,cv,side)||inRegion(regions.rearWindow,cu,cv,side)||inRegion(regions.aPillar,cu,cv,side) : undefined;
      const pane = place(c, patch(p, { sample: p.sampleGreenhouse, us, vs, side, offset: -0.004, skip }), m.glass); pane.renderOrder = 2; pickMeshes.push(pane);
      const loop = boundaryRuns(region.u, region.v, 260); place(c, ribbon(p, p.sampleGreenhouse, loop.runs, loop.closed, side, 0.035, 0.0008), m.gloss);
    }
  }
  const uStart = regions.sideGlass.u[0]+0.005; const uEnd = regions.windscreen.u[0]+0.12;
  for (const side of SIDES) { const run: Array<[number,number]> = []; for (let i = 0; i <= 80; i++) run.push([uStart+(uEnd-uStart)*(i/80), 0.02]); place(c, ribbon(p, p.sampleGreenhouse, [run], false, side, 0.012, 0.0015), m.chrome); }
  for (const x of [0.32,-0.2]) { const base = p.sampleGreenhouse(gh.u1-0.012, 0.3, 1); place(c, roundedBox(0.012,0.01,0.5,0.004,2), m.trimBlack, [x, base[1]+0.012, base[2]-0.02], [0, x>0?1.25:1.35, 0]); }
  return { content, slot: pivot, pickMeshes };
}

export function buildHeadlights(ctx: PartBuildContext): BuiltPart {
  const { p, m, options } = ctx; const region = p.regions.headlight;
  const uMid = (region.u[0]+region.u[1])/2; const vMid = (region.v[0]+region.v[1])/2;
  const centre = p.sampleBody(uMid, vMid, 1); const pivot: Vec3 = [0, centre[1], centre[2]];
  const content = new THREE.Group(); const c = carSpace(content, pivot); const lights: THREE.Light[] = [];
  const variant = options.Headlights; m.headLamp.emissive.setHex(variant === 'headlights-halogen' ? 0xfff0c8 : 0xeaf2ff);
  const us = gridValues(region.u, 24); const vs = gridValues(region.v, 12);
  for (const side of SIDES) {
    place(c, patch(p, { sample: p.sampleBody, us, vs, side, offset: 0.002 }), m.gloss);
    const lens = place(c, patch(p, { sample: p.sampleBody, us, vs, side, offset: 0.012 }), m.headLens); lens.renderOrder = 2;
    const n = p.surfaceNormal(p.sampleBody, uMid, vMid, side);
    const facing = new THREE.Vector3(n[0]*0.5, 0, 1).normalize();
    const unitAt = (du: number): THREE.Group => { const pt = p.sampleBody(uMid+du, vMid, side); const g = new THREE.Group(); g.position.set(pt[0]+n[0]*0.004, pt[1]+n[1]*0.004, pt[2]+n[2]*0.004); g.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), facing); c.add(g); return g; };
    const reflector = (radius: number): THREE.BufferGeometry => { const geo = lathe([[0.004,-0.02],[radius*0.5,-0.014],[radius*0.85,-0.004],[radius,0.006]], 24); geo.rotateX(Math.PI/2); return geo; };
    if (variant === 'headlights-halogen') { const unit = unitAt(0); place(unit, reflector(0.042), m.chrome); place(unit, cylinder(0.012,0.03,'z',16), m.headLamp, [0,0,-0.006]); }
    else if (variant === 'headlights-matrix') { for (let i = 0; i < 5; i++) { const unit = unitAt(-0.014+i*0.007); place(unit, roundedBox(0.022,0.022,0.012,0.004,2), m.headLamp); place(unit, roundedBox(0.028,0.028,0.006,0.004,2), m.chrome, [0,0,-0.008]); } }
    else { for (const du of [-0.009,0.009]) { const unit = unitAt(du); place(unit, reflector(0.03), m.chrome); place(unit, cylinder(0.014,0.01,'z',20), m.headLamp, [0,0,-0.004]); } }
    if (variant !== 'headlights-halogen') { const drl: Array<[number,number]> = []; for (let i = 0; i <= 20; i++) drl.push([region.u[0]+0.002+(region.u[1]-region.u[0]-0.004)*(i/20), region.v[0]+0.012]); place(c, ribbon(p, p.sampleBody, [drl], false, side, 0.008, 0.006), m.headLamp); }
    const indicator: Array<[number,number]> = []; for (let i = 0; i <= 10; i++) indicator.push([region.u[0]+0.004+0.012*(i/10), region.v[1]-0.012]); place(c, ribbon(p, p.sampleBody, [indicator], false, side, 0.01, 0.006), m.indicator);
    const pt = p.sampleBody(uMid, vMid, side); const beam = new THREE.SpotLight(variant === 'headlights-halogen' ? 0xfff0c8 : 0xf2f6ff, 60, 0, 0.42, 0.6, 1.4); beam.position.set(pt[0], pt[1], pt[2]+0.05); beam.target.position.set(pt[0]+side*0.4, 0, pt[2]+8); beam.visible = false; c.add(beam, beam.target); lights.push(beam);
  }
  return { content, slot: pivot, lights };
}

export function buildTaillights(ctx: PartBuildContext): BuiltPart {
  const { p, m, options } = ctx;
  if (options['Tail-lights'] === 'taillights-smoked') { m.tailLens.color.setHex(0x2a0608); m.tailLens.emissiveIntensity = 0.45; }
  else { m.tailLens.color.setHex(0x9a0a10); m.tailLens.emissiveIntensity = 0.9; }
  const region = p.regions.taillight; const centre = p.sampleBody(0, (region.v[0]+region.v[1])/2, 1);
  const pivot: Vec3 = [0, centre[1], centre[2]];
  const content = new THREE.Group(); const c = carSpace(content, pivot);
  const us = gridValues(region.u, 20); const vs = gridValues(region.v, 14);
  const v = region.v[1]-0.06; const bar: Array<[number,number]> = []; for (let i = 0; i <= 20; i++) bar.push([region.u[0]-region.u[0]*(i/20), v]);
  for (const side of SIDES) { place(c, patch(p, { sample: p.sampleBody, us, vs, side, offset: 0.004 }), m.tailLens); const loop = boundaryRuns(region.u, region.v, 400); place(c, ribbon(p, p.sampleBody, loop.runs, loop.closed, side, 0.006, 0.006), m.gloss); place(c, ribbon(p, p.sampleBody, [bar], false, side, 0.018, 0.005), m.tailLens); }
  return { content, slot: pivot };
}
