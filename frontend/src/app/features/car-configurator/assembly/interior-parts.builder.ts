import * as THREE from 'three';
import { cylinder, place, roundedBox, tube } from '../car-model/car-geometry';
import type { CarMaterials } from '../car-model/car-materials';
import { FRONT_SEAT_Z, interiorLift, rearSeatZ } from './part-context';
import type { BuiltPart, PartBuildContext } from './part-context';

export function buildDashboard(ctx: PartBuildContext): BuiltPart {
  const { p, m, options } = ctx; const lift = interiorLift(p);
  const pivot: [number,number,number] = [0, 0.84+lift, 0.62];
  const content = new THREE.Group(); const c = new THREE.Group();
  c.position.set(-pivot[0], -pivot[1]+lift, -pivot[2]); content.add(c);
  place(c, roundedBox(1.6,0.2,0.42,0.06,4), m.cabin, [0,0.84,0.62]);
  place(c, roundedBox(1.5,0.05,0.2,0.02,3), m.trimBlack, [0,0.95,0.72]);
  place(c, roundedBox(1.5,0.014,0.014,0.006,2), m.ambient, [0,0.8,0.41]);
  place(c, roundedBox(1.5,0.04,0.02,0.01,2), m.aluminium, [0,0.86,0.415]);
  for (const x of [-0.62,-0.12,0.12,0.62]) {
    place(c, roundedBox(0.14,0.05,0.02,0.01,2), m.gloss, [x,0.9,0.42]);
    for (let i = 0; i < 3; i++) place(c, roundedBox(0.13,0.004,0.022,0.001,1), m.aluminium, [x,0.885+i*0.015,0.42]);
  }
  place(c, roundedBox(0.24,0.24,0.9,0.04,3), m.cabin, [0,0.45,0.1]);
  place(c, roundedBox(0.2,0.012,0.86,0.006,2), m.ambient, [0,0.575,0.1]);
  place(c, roundedBox(0.06,0.1,0.06,0.02,3), m.chrome, [0,0.6,0.15]);
  place(c, roundedBox(0.45,0.006,0.006,0.002,1), m.trimBlack, [-0.4,0.78,0.415]);
  if (options.Dashboard === 'dashboard-digital') {
    place(c, roundedBox(0.9,0.16,0.02,0.012,2), m.screen, [0.15,0.97,0.47], [-0.25,0,0]);
    place(c, roundedBox(0.92,0.18,0.012,0.012,2), m.gloss, [0.15,0.97,0.48], [-0.25,0,0]);
  } else {
    place(c, roundedBox(0.34,0.14,0.08,0.03,3), m.gloss, [0.38,0.98,0.5], [-0.3,0,0]);
    for (const dx of [-0.08,0.08]) { const dial = new THREE.Group(); dial.position.set(0.38+dx,0.98,0.455); dial.rotation.x = -0.3; place(dial, cylinder(0.055,0.006,'z',32), m.gaugeFace); place(dial, new THREE.TorusGeometry(0.056,0.005,6,32), m.chrome); place(dial, roundedBox(0.004,0.045,0.004,0.001,1), m.indicator, [0.012,0.012,0.005], [0,0,-0.8]); c.add(dial); }
    place(c, roundedBox(0.26,0.15,0.02,0.01,2), m.screen, [0,0.93,0.45], [-0.2,0,0]);
  }
  return { content, slot: pivot };
}

export function buildSteeringWheel(ctx: PartBuildContext): BuiltPart {
  const { p, m, options } = ctx; const content = new THREE.Group(); const wheel = new THREE.Group(); wheel.rotation.x = -0.35; content.add(wheel);
  if (options['Steering Wheel'] === 'steering-flat') {
    const arc = new THREE.TorusGeometry(0.18,0.02,12,48,Math.PI*1.6); arc.rotateZ(-Math.PI*0.3); place(wheel, arc, m.steeringTrim);
    place(wheel, cylinder(0.02,0.2,'x',12), m.steeringTrim, [0,-0.146,0]);
    place(wheel, roundedBox(0.03,0.03,0.045,0.008,2), m.stitching, [0,0.18,0]);
  } else { place(wheel, new THREE.TorusGeometry(0.18,0.018,12,48), m.steeringTrim); }
  place(wheel, cylinder(0.05,0.05,'z',24), m.trimBlack); place(wheel, cylinder(0.035,0.012,'z',24), m.chrome, [0,0,-0.028]);
  for (const angle of [Math.PI/2+Math.PI, Math.PI*0.15, Math.PI*0.85]) place(wheel, roundedBox(0.16,0.025,0.015,0.006,2), m.trimBlack, [Math.cos(angle)*0.09,Math.sin(angle)*0.09,0], [0,0,angle]);
  place(wheel, cylinder(0.025,0.3,'z',12), m.trimBlack, [0,0,0.17]);
  return { content, slot: [0.38, 0.9+interiorLift(p), 0.38] };
}

export function buildFrontSeats(ctx: PartBuildContext): BuiltPart {
  const { p, m, options } = ctx; const content = new THREE.Group();
  const sport = options['Front Seats'] === 'front-seats-sport';
  for (const x of [0.38,-0.38]) content.add(buildSeat(m, sport, x));
  return { content, slot: [0, interiorLift(p), FRONT_SEAT_Z] };
}

function buildSeat(m: CarMaterials, sport: boolean, x: number): THREE.Group {
  const u = m.upholsteryFront; const seat = new THREE.Group(); seat.position.x = x;
  const back = new THREE.Group(); back.position.set(0,0.48,-0.24); back.rotation.x = -0.2; seat.add(back);
  place(seat, roundedBox(0.5,0.12,0.52,0.05,4), u, [0,0.42,0.04], [0.05,0,0]);
  if (sport) {
    for (const sx of [-0.21,0.21]) { place(seat, roundedBox(0.1,0.16,0.5,0.05,3), u, [sx,0.5,0.04]); place(back, roundedBox(0.11,0.66,0.16,0.05,3), u, [sx,0.3,0.02]); }
    place(back, roundedBox(0.4,0.86,0.1,0.06,4), u, [0,0.4,-0.01]);
  } else {
    for (const sx of [-0.22,0.22]) { place(seat, roundedBox(0.08,0.1,0.5,0.04,3), u, [sx,0.48,0.04]); place(back, roundedBox(0.08,0.56,0.12,0.04,3), u, [sx,0.28,0.02]); }
    place(back, roundedBox(0.44,0.6,0.12,0.05,4), u, [0,0.28,0]);
    place(back, roundedBox(0.26,0.16,0.1,0.04,3), u, [0,0.72,-0.02]);
    for (const sx of [-0.07,0.07]) place(back, cylinder(0.007,0.1,'y',8), m.chrome, [sx,0.6,-0.02]);
  }
  place(seat, tube([[0,0.3,0.25],[0,0.3,-0.2]], 0.015, 4, 8), m.trimBlack);
  return seat;
}

export function buildRearSeats(ctx: PartBuildContext): BuiltPart {
  const { p, m, options, suv } = ctx; const u = m.upholsteryRear; const content = new THREE.Group();
  if (options['Rear Seats'] === 'rear-seats-individual') {
    for (const x of [-0.4,0.4]) { const seat = new THREE.Group(); seat.position.x = x; place(seat, roundedBox(0.52,0.15,0.5,0.05,4), u, [0,0.42,0.05]); place(seat, roundedBox(0.5,0.56,0.15,0.05,4), u, [0,0.74,-0.17], [-0.2,0,0]); for (const sx of [-0.23,0.23]) place(seat, roundedBox(0.07,0.5,0.18,0.03,3), u, [sx,0.72,-0.15], [-0.2,0,0]); place(seat, roundedBox(0.24,0.15,0.09,0.035,3), u, [0,1.06,-0.25], [-0.2,0,0]); content.add(seat); }
    place(content, roundedBox(0.24,0.28,0.5,0.04,3), m.cabin, [0,0.5,0.0]); place(content, roundedBox(0.2,0.012,0.46,0.006,2), m.ambient, [0,0.645,0.0]);
  } else {
    place(content, roundedBox(1.36,0.14,0.5,0.05,4), u, [0,0.42,0.05]); place(content, roundedBox(1.36,0.5,0.14,0.05,4), u, [0,0.72,-0.17], [-0.2,0,0]);
    for (const x of [-0.45,0,0.45]) place(content, roundedBox(0.22,0.14,0.08,0.035,3), u, [x,1.02,-0.24], [-0.2,0,0]);
  }
  return { content, slot: [0, interiorLift(p)-0.04, rearSeatZ(suv)] };
}
