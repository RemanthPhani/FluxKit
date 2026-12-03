import * as THREE from 'three';
import type { CarMaterials } from './car-materials';
export type WheelStyle = 'alloy'|'spoke';
import { bevelExtrude, cylinder, latheX, place, roundedBox } from './car-geometry';

const LATHE_SEGMENTS = 72;
const ALLOY_SPOKE_COUNT = 10;
const WIRE_SPOKE_COUNT = 32;
const LUG_COUNT = 5;
const MODEL_RADIUS = 0.34;
const RIM_RADIUS = 0.229;
const HALF = 0.118;

export interface WheelOptions { readonly radius: number; readonly style: WheelStyle; }

export function buildWheel(materials: CarMaterials, side: 1|-1, axle: 'front'|'rear', options: WheelOptions): THREE.Group {
  const wheel = new THREE.Group(); wheel.name = `wheel-${axle}-${side>0?'left':'right'}`;
  const body = new THREE.Group(); const scale = options.radius/MODEL_RADIUS;
  body.scale.set(side*scale, scale, scale); wheel.add(body);
  addTyre(body, materials); addRim(body, materials);
  if (options.style === 'spoke') addWireSpokes(body, materials); else addAlloySpokes(body, materials);
  addHub(body, materials, options.style);
  place(body, latheX([[0.09,-HALF+0.02],[RIM_RADIUS-0.012,-HALF+0.02]], 36), materials.trimBlack);
  wheel.traverse((obj) => { if (obj instanceof THREE.Mesh) { obj.castShadow = true; obj.receiveShadow = true; } });
  return wheel;
}

function addTyre(body: THREE.Group, materials: CarMaterials): void {
  const radius = MODEL_RADIUS;
  const sidewall = (s: 1|-1): Array<[number,number]> => {
    const points: Array<[number,number]> = [[RIM_RADIUS-0.004,s*(HALF-0.004)],[RIM_RADIUS+0.02,s*(HALF+0.004)],[RIM_RADIUS+0.06,s*(HALF+0.012)],[0.3,s*(HALF+0.01)],[0.326,s*(HALF-0.002)],[radius-0.002,s*(HALF-0.016)]];
    return s > 0 ? points : points.reverse();
  };
  place(body, latheX(sidewall(1), LATHE_SEGMENTS), materials.rubber);
  place(body, latheX(sidewall(-1), LATHE_SEGMENTS), materials.rubber);
  const band: Array<[number,number]> = []; for (let i = 0; i <= 10; i++) { const t = i/10; const x = HALF-0.016-t*(HALF-0.016)*2; band.push([radius-0.004+0.004*Math.sin(t*Math.PI), x]); }
  place(body, latheX(band, LATHE_SEGMENTS), materials.tread);
  for (const x of [-0.05,-0.017,0.017,0.05]) { const groove = new THREE.TorusGeometry(radius-0.0045,0.0035,4,LATHE_SEGMENTS); groove.rotateY(Math.PI/2); place(body, groove, materials.rubber, [x,0,0]); }
  const letterRing = new THREE.TorusGeometry(0.29,0.0025,4,LATHE_SEGMENTS); letterRing.rotateY(Math.PI/2); place(body, letterRing, materials.rubber, [HALF+0.012,0,0]);
}

function addRim(body: THREE.Group, materials: CarMaterials): void {
  place(body, latheX([[RIM_RADIUS+0.012,HALF+0.004],[RIM_RADIUS+0.014,HALF-0.006],[RIM_RADIUS-0.006,HALF-0.012],[RIM_RADIUS-0.01,-HALF+0.012],[RIM_RADIUS+0.012,-HALF]], LATHE_SEGMENTS), materials.rim);
  place(body, latheX([[RIM_RADIUS+0.012,HALF+0.004],[RIM_RADIUS+0.002,HALF+0.008],[RIM_RADIUS-0.012,HALF-0.004]], LATHE_SEGMENTS), materials.chrome);
}

function addAlloySpokes(body: THREE.Group, materials: CarMaterials): void {
  const spoke = new THREE.Shape();
  spoke.moveTo(0.075,-0.014); spoke.lineTo(RIM_RADIUS-0.012,-0.026); spoke.lineTo(RIM_RADIUS-0.012,0.026); spoke.lineTo(0.075,0.014); spoke.closePath();
  const geometry = bevelExtrude(spoke, 0.03, 0.006, 3); geometry.rotateY(Math.PI/2);
  for (let i = 0; i < ALLOY_SPOKE_COUNT; i++) { const angle = (i/ALLOY_SPOKE_COUNT)*Math.PI*2; place(body, geometry, materials.rim, [HALF-0.035-(i%2)*0.008,0,0], [angle,0,0]); }
}

function addWireSpokes(body: THREE.Group, materials: CarMaterials): void {
  const hubRadius = 0.06; const rimEnd = RIM_RADIUS-0.012; const outerX = HALF-0.03; const innerX = HALF-0.075;
  const geometry = cylinder(0.0035, 1, 'y', 6); const up = new THREE.Vector3(0,1,0);
  for (let i = 0; i < WIRE_SPOKE_COUNT; i++) {
    const start = (i/WIRE_SPOKE_COUNT)*Math.PI*2; const end = start+(i%4<2?0.5:-0.5);
    const a = new THREE.Vector3(i%2===0?outerX:innerX, Math.cos(start)*hubRadius, Math.sin(start)*hubRadius);
    const b = new THREE.Vector3(HALF-0.05, Math.cos(end)*rimEnd, Math.sin(end)*rimEnd);
    const direction = b.clone().sub(a); const mesh = place(body, geometry, materials.chrome);
    mesh.position.copy(a).addScaledVector(direction, 0.5); mesh.scale.y = direction.length(); mesh.quaternion.setFromUnitVectors(up, direction.normalize());
  }
  for (const x of [outerX, innerX]) place(body, cylinder(hubRadius+0.008, 0.008, 'x', 32), materials.rim, [x,0,0]);
  place(body, cylinder(0.035, outerX-innerX, 'x', 24), materials.chrome, [(outerX+innerX)/2,0,0]);
}

function addHub(body: THREE.Group, materials: CarMaterials, style: WheelStyle): void {
  if (style === 'spoke') {
    place(body, latheX([[0,HALF+0.022],[0.03,HALF+0.014],[0.045,HALF-0.03],[0,HALF-0.03]], 24), materials.chrome);
    for (const angle of [0, Math.PI]) place(body, roundedBox(0.014,0.12,0.024,0.006,2), materials.chrome, [HALF+0.006,Math.cos(angle)*0.055,Math.sin(angle)*0.055], [angle,0,0]);
    return;
  }
  place(body, latheX([[0,HALF-0.06],[0.085,HALF-0.06],[0.09,HALF-0.035],[0.07,HALF-0.02],[0,HALF-0.02]], 36), materials.rim);
  place(body, latheX([[0,HALF-0.004],[0.032,HALF-0.012],[0.04,HALF-0.022],[0,HALF-0.022]], 24), materials.gloss);
  const lugNut = cylinder(0.011,0.022,'x',6);
  for (let i = 0; i < LUG_COUNT; i++) { const angle = (i/LUG_COUNT)*Math.PI*2+Math.PI/10; place(body, lugNut, materials.chrome, [HALF-0.02,Math.cos(angle)*0.055,Math.sin(angle)*0.055]); }
}

export function buildBrake(materials: CarMaterials, side: 1|-1, axle: 'front'|'rear', tyreRadius: number): THREE.Group {
  const brake = new THREE.Group(); brake.name = 'brake';
  place(brake, latheX([[0.06,-0.013],[0.175,-0.013],[0.18,-0.008],[0.18,0.008],[0.175,0.013],[0.1,0.013],[0.095,0.04],[0.06,0.045]], LATHE_SEGMENTS), materials.brakeDisc);
  const caliperAngle = axle === 'front' ? 2.3 : 0.85;
  place(brake, roundedBox(0.07,0.15,0.08,0.018,3), materials.caliper, [0.005,Math.sin(caliperAngle)*0.15,Math.cos(caliperAngle)*0.15], [caliperAngle-Math.PI/2,0,0]);
  const scale = tyreRadius/MODEL_RADIUS; brake.scale.set(side*scale, scale, scale);
  brake.traverse((obj) => { if (obj instanceof THREE.Mesh) obj.castShadow = true; });
  return brake;
}
