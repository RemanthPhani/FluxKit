import * as THREE from 'three';
import { GLASS_REGIONS, SKELETON_OPENINGS, inRegion } from '../car-model/car-body-profile';
import type { BodyProfile, Side, Vec3 } from '../car-model/car-body-profile';
import { boundaryRuns, cylinder, flipGeometry, gridValues, lathe, latheX, place, roundedBox, tube } from '../car-model/car-geometry';
import { buildBrake } from '../car-model/car-wheel.builder';
import type { CarMaterials } from '../car-model/car-materials';
import { SEGMENTS_U, SEGMENTS_V, SIDES, edge, firewallZ, floorY, inWheelArch, patch, radiatorZ, regionGrid, strutX } from './part-context';
import type { PartBuildContext } from './part-context';

export interface BuiltSkeleton { readonly group: THREE.Group; readonly pickMeshes: THREE.Object3D[]; }

export function buildSkeleton({ p, m, suv }: PartBuildContext): BuiltSkeleton {
  const group = new THREE.Group(); group.name = 'skeleton';
  const pickMeshes: THREE.Object3D[] = [];
  const { body, gh, regions } = p;

  const openings = SKELETON_OPENINGS.map((name) => regions[name]);
  const skinSkip = (side: Side) => (u: number, v: number, pt: Vec3): boolean => openings.some((r) => inRegion(r, u, v, side)) || inWheelArch(p, pt);

  const bodyBreaks = p.regionBreaks('body'); const ghBreaks = p.regionBreaks('greenhouse');
  const glass = GLASS_REGIONS.map((name) => regions[name]);
  const ghSkip = (side: Side) => (u: number, v: number): boolean => glass.some((r) => inRegion(r, u, v, side)) && !inRegion(regions.aPillar, u, v, side);

  for (const side of SIDES) {
    for (const [segU, segV, isPick] of [[SEGMENTS_U,SEGMENTS_V,false],[60,20,true]] as const) {
      const us = gridValues([0,1], segU, bodyBreaks.us); const vs = gridValues([0,1], segV, bodyBreaks.vs);
      const gus = gridValues([gh.u0,gh.u1], Math.ceil(segU*(gh.u1-gh.u0)), ghBreaks.us);
      const gvs = gridValues([0,1], Math.ceil(segV*0.6), ghBreaks.vs);
      const skin = patch(p, { sample: p.sampleBody, us, vs, side, skip: skinSkip(side) });
      const roof = patch(p, { sample: p.sampleGreenhouse, us: gus, vs: gvs, side, skip: ghSkip(side) });
      if (isPick) { for (const g of [skin, roof]) { const mesh = place(group, g, m.pick); mesh.visible = false; pickMeshes.push(mesh); } }
      else {
        place(group, skin, m.paint, [0,0,0], [0,0,0], 'skeleton-skin');
        place(group, roof, m.paint, [0,0,0], [0,0,0], 'skeleton-roof');
        place(group, flipGeometry(patch(p, { sample: p.sampleGreenhouse, us: gus, vs: gvs, side, skip: ghSkip(side), offset: -0.02 })), m.cabin);
      }
    }
  }

  for (const name of SKELETON_OPENINGS) {
    if (name === 'cabinTop') continue;
    const r = regions[name];
    for (const side of r.sides) { const loop = boundaryRuns(r.u, r.v, 300); place(group, edge(p, p.sampleBody, loop.runs, loop.closed, side, 0, -0.03), m.paint); }
  }

  const doors = [regions.doorLeft, regions.doorRight, regions.rearDoorLeft, regions.rearDoorRight];
  const innerWall = (u: [number,number], v: [number,number], side: Side, skipDoors: boolean): THREE.BufferGeometry =>
    flipGeometry(patch(p, { sample: p.sampleBody, us: gridValues(u, Math.ceil((u[1]-u[0])*120)), vs: gridValues(v, 20), side, offset: -0.03, skip: (cu, cv, pt) => (skipDoors && doors.some((r) => inRegion(r, cu, cv, side))) || inWheelArch(p, pt, 0.02) }));
  for (const side of SIDES) {
    place(group, innerWall([gh.u0-0.02, gh.u1+0.02], [0.05, body.beltV], side, true), m.cabin);
    place(group, innerWall([regions.bonnet.u[0]-0.005, regions.frontBumper.u[0]], [0.12, 0.76], side, false), m.paint);
    if (!suv) place(group, innerWall([regions.rearBumper.u[1], regions.bootLid.u[1]+0.005], [0.12, 0.76], side, false), m.paint);
  }

  const fwZ = firewallZ(p); const fwU = p.uAt(fwZ); const fwWidth = p.halfWidth(fwU)*2*0.9; const fwBottom = floorY(p); const fwTop = p.deckY(fwU)-0.02;
  place(group, roundedBox(fwWidth, fwTop-fwBottom, 0.02, 0.008), m.cabin, [0, (fwTop+fwBottom)/2, fwZ]);

  const radZ = radiatorZ(p); const bayLength = radZ-fwZ; const bayFloor = p.bottomY(p.uAt(fwZ+bayLength/2))+0.04;
  place(group, roundedBox(1.2, 0.02, bayLength, 0.008), m.trimBlack, [0, bayFloor, fwZ+bayLength/2]);
  for (const x of [-0.38, 0.38]) place(group, roundedBox(0.07, 0.06, bayLength*0.9, 0.012), m.trimBlack, [x, bayFloor+0.05, fwZ+bayLength/2]);
  const radBottom = p.bottomY(p.uAt(radZ))+0.12; const radTop = p.deckY(p.uAt(radZ))-0.05;
  for (const x of [-0.46, 0.46]) place(group, roundedBox(0.05, radTop-radBottom, 0.04, 0.008), m.bareSteel, [x, (radTop+radBottom)/2, radZ+0.06]);
  place(group, roundedBox(0.97, 0.045, 0.05, 0.01), m.bareSteel, [0, radTop, radZ+0.06]);
  place(group, roundedBox(0.97, 0.05, 0.05, 0.01), m.bareSteel, [0, radBottom, radZ+0.06]);
  const frontBeamZ = p.zAt(regions.frontBumper.u[0])+0.08; const rearBeamZ = p.zAt(regions.rearBumper.u[1])-0.08;
  place(group, roundedBox(1.45, 0.11, 0.08, 0.02), m.bareSteel, [0, p.bottomY(0.97)+0.2, frontBeamZ]);
  place(group, roundedBox(1.45, 0.11, 0.08, 0.02), m.bareSteel, [0, p.bottomY(0.03)+0.2, rearBeamZ]);

  const cabinRear = p.zAt(Math.max(gh.u0, suv ? 0.06 : 0.2));
  place(group, roundedBox(1.62, 0.02, fwZ-cabinRear, 0.008), m.cabin, [0, floorY(p), (fwZ+cabinRear)/2]);
  place(group, roundedBox(1.2, 0.02, body.length-0.8, 0.008), m.trimBlack, [0, p.bottomY(0.5)+0.01, 0]);
  if (!suv) {
    const bootFront = p.zAt(regions.bootLid.u[1]); const bootBack = rearBeamZ+0.06;
    place(group, roundedBox(1.4, 0.02, bootFront-bootBack, 0.006), m.cabin, [0, p.bottomY(0.12)+0.12, (bootFront+bootBack)/2]);
    const shelfZ = p.zAt(p.regions.rearWindow.u[0])+0.12;
    place(group, roundedBox(1.55, 0.015, 0.3, 0.006), m.cabin, [0, p.deckY(p.uAt(shelfZ))-0.03, shelfZ]);
  }

  for (const name of ['bPillar','cPillar','sideSkirt'] as const) {
    const r = regions[name]; if (r.sides.length === 0) continue;
    const sample = p.surfaces[r.surface]; const { us, vs } = regionGrid(r);
    for (const side of r.sides) place(group, patch(p, { sample, us, vs, side, offset: 0.003, skip: (_u,_v,pt) => inWheelArch(p, pt, 0.02) }), name === 'sideSkirt' ? m.trimBlack : m.gloss);
  }

  const lipRadius = suv ? 0.034 : 0.011;
  for (const z of [body.axleZ, -body.axleZ]) for (const side of SIDES) {
    const { liner, lipPoints } = buildArch(p, z, side);
    place(group, liner, m.cabin); place(group, tube(lipPoints, lipRadius, 96, 10), m.trimBlack);
  }

  group.add(buildRunningGear(p, m));
  group.traverse((obj) => { if (obj instanceof THREE.Mesh && obj.visible) { obj.castShadow = true; obj.receiveShadow = true; } });
  return { group, pickMeshes };
}

function buildArch(p: BodyProfile, axleZ: number, side: Side): { liner: THREE.BufferGeometry; lipPoints: Vec3[] } {
  const { archRadius: radius, wheelRadius, wheelX } = p.body;
  const wellX = wheelX-0.22; const underside = p.bottomY(p.uAt(axleZ))+0.01;
  const cut = Math.asin(Math.min(0.95, Math.max(-0.95, (wheelRadius-underside)/radius)));
  const steps = 64; const positions: number[] = []; const indices: number[] = []; const lipPoints: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = -cut+((Math.PI+2*cut)*i)/steps; const z = axleZ+radius*Math.cos(angle); const y = wheelRadius+radius*Math.sin(angle);
    const outer = p.bodySidePoint(z, y, side);
    positions.push(outer[0],outer[1],outer[2], side*(wellX-0.02),y,z); lipPoints.push([outer[0]-side*0.004,outer[1],outer[2]]);
    if (i < steps) { const a = i*2; indices.push(a,a+1,a+2,a+1,a+3,a+2); }
  }
  const liner = new THREE.BufferGeometry();
  liner.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); liner.setIndex(indices); liner.computeVertexNormals();
  return { liner, lipPoints };
}

function buildRunningGear(p: BodyProfile, m: CarMaterials): THREE.Group {
  const gear = new THREE.Group(); gear.name = 'running-gear';
  const { axleZ, wheelX, wheelRadius } = p.body; const sx = strutX(p); const scale = wheelRadius/0.34;
  for (const [z, axle] of [[axleZ,'front'],[-axleZ,'rear']] as const) {
    const deck = p.deckY(p.uAt(z));
    for (const side of SIDES) {
      const hub = new THREE.Group(); hub.position.set(side*(wheelX-0.03*scale), wheelRadius, z); hub.add(buildBrake(m, side, axle, wheelRadius));
      const face = new THREE.Group(); face.scale.set(side*scale, scale, scale);
      place(face, latheX([[0,0.05],[0.07,0.05],[0.075,0.07],[0.06,0.085],[0,0.088]], 24), m.aluminium);
      for (let s = 0; s < 5; s++) { const a = (s/5)*Math.PI*2+Math.PI/10; place(face, cylinder(0.006,0.05,'x',8), m.aluminium, [0.1,Math.cos(a)*0.055,Math.sin(a)*0.055]); }
      place(face, roundedBox(0.05,0.16,0.08,0.015,2), m.castMetal, [-0.045,0.02,0]); hub.add(face); gear.add(hub);
      const bottom = wheelRadius+0.08; const top = axle==='front' ? deck-0.12 : Math.min(deck-0.15, wheelRadius+0.46); const h = top-bottom;
      const strut = new THREE.Group(); strut.position.set(side*sx, bottom+h/2, z);
      place(strut, cylinder(0.025,h,'y',16), m.aluminium); place(strut, cylinder(0.032,h*0.45,'y',16), m.trimBlack, [0,-h*0.25,0]);
      const spring = new THREE.TubeGeometry(new HelixCurve(0.055,h*0.7,6), 160, 0.008, 8, false);
      place(strut, spring, m.caliper, [0,h*0.08,0]);
      for (const y of [-h*0.27,h*0.43]) place(strut, cylinder(0.068,0.008,'y',24), m.aluminium, [0,y,0]);
      gear.add(strut);
      if (axle === 'front') { const tower = lathe([[0.12,top-0.3],[0.115,top-0.18],[0.095,top-0.02],[0.05,top+0.01],[0,top+0.012]], 24); place(gear, tower, m.paint, [side*sx,0,z]); }
      const inner: Vec3 = [side*0.4,wheelRadius-0.06,z+(axle==='front'?-0.05:0.05)];
      place(gear, tube([[side*(wheelX-0.14),wheelRadius-0.04,z],inner], 0.018, 4, 10), m.trimBlack);
      place(gear, cylinder(0.024,0.04,'x',12), m.rubber, inner);
    }
  }
  place(gear, cylinder(0.04,(wheelX-0.16)*2,'x',20), m.trimBlack, [0,wheelRadius-0.02,-axleZ+0.05]);
  return gear;
}

class HelixCurve extends THREE.Curve<THREE.Vector3> {
  constructor(private readonly radius: number, private readonly height: number, private readonly turns: number) { super(); }
  override getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 { const a = t*this.turns*Math.PI*2; return target.set(Math.cos(a)*this.radius, t*this.height-this.height/2, Math.sin(a)*this.radius); }
}
