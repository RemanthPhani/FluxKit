import * as THREE from 'three';
import type { Vec3 } from '../car-model/car-body-profile';
import { cylinder, lathe, latheX, place, roundedBox, tube } from '../car-model/car-geometry';
import { engineCentre, firewallZ, radiatorZ } from './part-context';
import type { BuiltPart, PartBuildContext } from './part-context';

export function buildEngine(ctx: PartBuildContext): BuiltPart {
  const { p, m, options } = ctx; const content = new THREE.Group(); const variant = options.Engine;
  if (variant === 'engine-v6') addV6(content, ctx);
  else if (variant === 'engine-ev') addElectricMotor(content, ctx);
  else addInlineFour(content, ctx);
  if (variant !== 'engine-ev') {
    for (const [x,y,r] of [[0,-0.12,0.07],[0.16,0.02,0.05],[-0.15,-0.02,0.045]] as const) { const pulley = latheX([[0,-0.012],[r,-0.012],[r,0.012],[0,0.012]], 24); pulley.rotateY(Math.PI/2); place(content, pulley, m.trimBlack, [x,y,0.27]); }
    place(content, roundedBox(0.09,0.09,0.12,0.02,2), m.aluminium, [0.2,-0.05,0.2]);
  }
  for (const x of [-0.22,0.22]) place(content, roundedBox(0.06,0.06,0.08,0.01,2), m.rubber, [x,-0.2,0]);
  void p; return { content, slot: engineCentre(ctx.p) };
}

function addInlineFour(g: THREE.Group, { m }: PartBuildContext): void {
  place(g, roundedBox(0.42,0.3,0.5,0.03,3), m.castMetal, [0,-0.08,0]);
  place(g, roundedBox(0.38,0.1,0.48,0.02,3), m.aluminium, [0,0.12,0]);
  place(g, roundedBox(0.32,0.08,0.46,0.03,4), m.engineCover, [0,0.2,0]);
  for (let i = 0; i < 4; i++) { const z = -0.17+i*0.113; place(g, roundedBox(0.05,0.05,0.05,0.01,2), m.trimBlack, [0,0.26,z]); place(g, tube([[0.3,0.18,z*0.6],[0.26,0.2,z],[0.2,0.12,z]], 0.024, 12, 10), m.trimBlack); place(g, tube([[-0.2,0.1,z],[-0.27,0.02,z*0.9],[-0.28,-0.12,z*0.3]], 0.022, 12, 10), m.castMetal); }
  place(g, roundedBox(0.1,0.12,0.4,0.03,3), m.trimBlack, [0.3,0.18,0]); place(g, cylinder(0.02,0.03,'y',16), m.indicator, [-0.08,0.255,0.18]);
}

function addV6(g: THREE.Group, { m }: PartBuildContext): void {
  place(g, roundedBox(0.3,0.24,0.52,0.03,3), m.castMetal, [0,-0.12,0]);
  for (const side of [1,-1]) { const bank = new THREE.Group(); bank.position.set(side*0.13,0.04,0); bank.rotation.z = -side*0.55; place(bank, roundedBox(0.2,0.22,0.5,0.025,3), m.castMetal); place(bank, roundedBox(0.18,0.06,0.48,0.025,3), m.engineCover, [0,0.14,0]); for (let i = 0; i < 3; i++) place(bank, roundedBox(0.04,0.04,0.04,0.01,2), m.trimBlack, [0,0.19,-0.15+i*0.15]); g.add(bank); for (let i = 0; i < 3; i++) { const z = -0.15+i*0.15; place(g, tube([[side*0.27,0.0,z],[side*0.33,-0.1,z*0.8],[side*0.3,-0.2,z*0.4]], 0.02, 12, 10), m.castMetal); place(g, tube([[0,0.24,z*0.8],[side*0.08,0.2,z],[side*0.14,0.13,z]], 0.02, 12, 10), m.aluminium); } }
  place(g, roundedBox(0.16,0.1,0.46,0.04,4), m.engineCover, [0,0.27,0]); place(g, cylinder(0.05,0.08,'z',24), m.aluminium, [0,0.27,0.27]);
}

function addElectricMotor(g: THREE.Group, { m }: PartBuildContext): void {
  place(g, cylinder(0.17,0.46,'x',40), m.aluminium, [0,-0.06,-0.02]);
  for (let i = 0; i < 9; i++) { const fin = new THREE.TorusGeometry(0.172,0.008,6,40); fin.rotateY(Math.PI/2); place(g, fin, m.castMetal, [-0.2+i*0.05,-0.06,-0.02]); }
  place(g, roundedBox(0.14,0.3,0.3,0.05,3), m.castMetal, [0.3,-0.08,0]);
  place(g, roundedBox(0.46,0.12,0.36,0.03,3), m.engineCover, [0,0.18,0]);
  place(g, roundedBox(0.3,0.02,0.22,0.01,2), m.aluminium, [0,0.25,0]);
  for (const x of [-0.12,-0.04,0.04]) place(g, tube([[x,0.2,-0.18],[x,0.22,-0.3],[x*1.4,0.05,-0.42]], 0.014, 16, 8), m.hvOrange);
  place(g, tube([[-0.23,-0.02,0.1],[-0.28,0.08,0.2],[-0.2,0.15,0.3]], 0.016, 12, 8), m.rubber);
}

export function buildGearbox(ctx: PartBuildContext): BuiltPart {
  const { p, m, options } = ctx; const content = new THREE.Group(); const auto = options.Gearbox === 'gearbox-auto';
  const bell = lathe(auto ? [[0,0.1],[0.2,0.1],[0.21,0.02],[0.15,-0.14],[0.12,-0.2]] : [[0,0.1],[0.17,0.1],[0.18,0.02],[0.12,-0.12],[0.1,-0.16]], 32); bell.rotateX(Math.PI/2);
  place(content, bell, m.aluminium, [0,0,0.05]);
  const caseLength = auto ? 0.42 : 0.36;
  place(content, roundedBox(auto?0.22:0.18, auto?0.22:0.18, caseLength, 0.04, 3), m.castMetal, [0,-0.01,-0.12-caseLength/2]);
  if (auto) { for (let i = 0; i < 5; i++) place(content, roundedBox(0.24,0.015,0.02,0.006,1), m.aluminium, [0,0.1,-0.16-i*0.08]); place(content, roundedBox(0.26,0.05,0.3,0.015,2), m.castMetal, [0,-0.14,-0.3]); }
  else { place(content, cylinder(0.012,0.2,'y',8), m.aluminium, [0,0.18,-0.4]); place(content, roundedBox(0.08,0.05,0.1,0.015,2), m.castMetal, [0,0.11,-0.4]); }
  place(content, cylinder(0.04,0.14,'z',16), m.aluminium, [0,-0.01,-0.12-caseLength-0.07]);
  const engine = engineCentre(p);
  return { content, slot: [0, engine[1]-0.06, firewallZ(p)+0.12] };
}

export function buildRadiator(ctx: PartBuildContext): BuiltPart {
  const { p, m, options } = ctx; const content = new THREE.Group();
  const z = radiatorZ(p); const u = p.uAt(z); const bottom = p.bottomY(u)+0.15; const top = p.deckY(u)-0.09; const height = top-bottom; const width = 0.82;
  const performance = options.Radiator === 'radiator-performance';
  place(content, roundedBox(width, height, 0.05, 0.008, 2), m.radiatorCore);
  for (let i = 1; i < 14; i++) place(content, roundedBox(width-0.04, 0.003, 0.054, 0.001, 1), m.aluminium, [0, -height/2+(height*i)/14, 0]);
  for (const side of [1,-1]) place(content, roundedBox(0.05, height+0.02, 0.07, 0.012, 2), performance?m.aluminium:m.trimBlack, [side*(width/2+0.02),0,0]);
  const fans = performance ? [-0.2,0.2] : [0]; const fanRadius = performance ? 0.16 : Math.min(0.2,height/2-0.02);
  for (const x of fans) {
    const fan = new THREE.Group(); fan.position.set(x,0,-0.06);
    place(fan, new THREE.TorusGeometry(fanRadius,0.012,8,40), m.trimBlack); place(fan, cylinder(0.04,0.05,'z',20), m.trimBlack);
    for (let i = 0; i < 7; i++) { const a = (i/7)*Math.PI*2; place(fan, roundedBox(0.03,fanRadius-0.05,0.006,0.004,1), m.trimBlack, [Math.sin(a)*(fanRadius/2),Math.cos(a)*(fanRadius/2),0], [0.3,0,-a]); }
    content.add(fan);
  }
  place(content, tube([[width/2-0.05,height/2-0.05,-0.04],[0.2,height/2,-0.15],[0.05,height/2-0.04,-0.3]], 0.022, 16, 10), m.rubber);
  place(content, tube([[-width/2+0.05,-height/2+0.06,-0.04],[-0.2,-height/2+0.04,-0.15],[-0.08,-height/2+0.05,-0.3]], 0.022, 16, 10), m.rubber);
  return { content, slot: [0, (top+bottom)/2, z] };
}

export function buildBattery(ctx: PartBuildContext): BuiltPart {
  const { p, m, options } = ctx; const content = new THREE.Group(); const heavy = options.Battery === 'battery-heavy';
  const [w,h,d] = heavy ? [0.3,0.22,0.2] : [0.26,0.19,0.18];
  place(content, roundedBox(w+0.03,0.02,d+0.03,0.006), m.trimBlack, [0,0.01,0]);
  place(content, roundedBox(w,h,d,0.012,2), m.trimBlack, [0,0.02+h/2,0]);
  place(content, roundedBox(w-0.02,0.02,d-0.02,0.008,2), heavy?m.indicator:m.castMetal, [0,0.03+h,0]);
  place(content, cylinder(0.014,0.025,'y',12), m.caliper, [w/2-0.04,0.05+h,d/2-0.04]);
  place(content, cylinder(0.014,0.025,'y',12), m.trimBlack, [-w/2+0.04,0.05+h,d/2-0.04]);
  place(content, roundedBox(0.02,0.012,d+0.02,0.004,1), m.aluminium, [0,0.045+h,0]);
  if (heavy) { const handle = new THREE.TorusGeometry(0.05,0.006,6,20,Math.PI); place(content, handle, m.trimBlack, [0,0.045+h,0], [0,Math.PI/2,0]); }
  const engine = engineCentre(p); const y = p.bottomY(p.uAt(engine[2]))+0.36;
  return { content, slot: [0.5,y,engine[2]+0.12] };
}

export function buildExhaust(ctx: PartBuildContext): BuiltPart {
  const { p, m, options } = ctx; const y = p.bottomY(0.5)-0.02;
  const pivot: Vec3 = [0, y, 0]; const content = new THREE.Group();
  const engine = engineCentre(p); const tailZ = p.zAt(p.regions.rearBumper.u[1])-0.05; const x0 = -0.18;
  const path: Vec3[] = [[x0-0.1,engine[1]-y-0.05,engine[2]-pivot[2]],[x0,-0.02,firewallZ(p)-0.1],[x0,0,0.3],[x0,0,tailZ+0.6]];
  place(content, tube(path, 0.03, 48, 12), m.castMetal);
  place(content, roundedBox(0.16,0.12,0.34,0.05,3), m.aluminium, [x0,0,0.75]); place(content, roundedBox(0.16,0.1,0.4,0.04,3), m.castMetal, [x0,0,-0.2]);
  const silencerZ = tailZ+0.35;
  place(content, roundedBox(0.9,0.16,0.3,0.07,4), m.aluminium, [0,0.02,silencerZ]);
  place(content, tube([[x0,0,tailZ+0.6],[x0*0.6,0.01,silencerZ+0.12]], 0.03, 8, 12), m.castMetal);
  const tips = options.Exhaust === 'exhaust-quad' ? [-0.52,-0.38,0.38,0.52] : options.Exhaust === 'exhaust-twin' ? [-0.46,0.46] : [-0.42];
  for (const x of tips) {
    const tipZ = p.endSurfaceZ(Math.abs(x), 0.12, 'rear')+0.03;
    place(content, tube([[x*0.85,0.02,silencerZ-0.1],[x,0.03,tipZ+0.08]], 0.026, 8, 12), m.castMetal);
    const tip = latheX([[0.04,-0.1],[0.045,-0.02],[0.045,0.06],[0.04,0.06],[0.036,-0.08]], 32); tip.rotateY(Math.PI/2);
    place(content, tip, m.exhaustTip, [x,0.03,tipZ]);
  }
  return { content, slot: pivot };
}
