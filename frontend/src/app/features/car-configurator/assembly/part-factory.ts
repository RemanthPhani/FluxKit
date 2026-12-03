import * as THREE from 'three';
import { buildWheel } from '../car-model/car-wheel.builder';
import type { AssemblyPartId } from './assembly-catalogue';
import { buildBonnet, buildBootLid, buildDoor, buildFrontBumper, buildHeadlights, buildRearBumper, buildTaillights, buildWindows } from './body-parts.builder';
import { buildDashboard, buildFrontSeats, buildRearSeats, buildSteeringWheel } from './interior-parts.builder';
import { buildBattery, buildEngine, buildExhaust, buildGearbox, buildRadiator } from './mechanical-parts.builder';
import type { BuiltPart, PartBuildContext } from './part-context';

export function buildPart(id: AssemblyPartId, ctx: PartBuildContext): BuiltPart {
  const part = buildRaw(id, ctx);
  part.content.name = id;
  part.content.traverse((obj) => { if (obj instanceof THREE.Mesh) { obj.castShadow = !(obj.material as THREE.Material).transparent; obj.receiveShadow = true; } });
  return part;
}

function buildRaw(id: AssemblyPartId, ctx: PartBuildContext): BuiltPart {
  switch (id) {
    case 'engine': return buildEngine(ctx);
    case 'gearbox': return buildGearbox(ctx);
    case 'radiator': return buildRadiator(ctx);
    case 'battery': return buildBattery(ctx);
    case 'exhaust': return buildExhaust(ctx);
    case 'bonnet': return buildBonnet(ctx);
    case 'bootLid': return buildBootLid(ctx);
    case 'frontBumper': return buildFrontBumper(ctx);
    case 'rearBumper': return buildRearBumper(ctx);
    case 'doorFL': return buildDoor(ctx, 'doorLeft', 1, true);
    case 'doorFR': return buildDoor(ctx, 'doorRight', -1, true);
    case 'doorRL': return buildDoor(ctx, 'rearDoorLeft', 1, false);
    case 'doorRR': return buildDoor(ctx, 'rearDoorRight', -1, false);
    case 'windows': return buildWindows(ctx);
    case 'headlights': return buildHeadlights(ctx);
    case 'taillights': return buildTaillights(ctx);
    case 'wheelFL': return wheel(ctx, 1, 'front');
    case 'wheelFR': return wheel(ctx, -1, 'front');
    case 'wheelRL': return wheel(ctx, 1, 'rear');
    case 'wheelRR': return wheel(ctx, -1, 'rear');
    case 'dashboard': return buildDashboard(ctx);
    case 'steeringWheel': return buildSteeringWheel(ctx);
    case 'frontSeats': return buildFrontSeats(ctx);
    case 'rearSeats': return buildRearSeats(ctx);
  }
}

function wheel(ctx: PartBuildContext, side: 1 | -1, axle: 'front' | 'rear'): BuiltPart {
  const { p, m, options } = ctx;
  const { wheelRadius, wheelX, axleZ } = p.body;
  const style = options.Wheels === 'wheels-spoke' ? 'spoke' : 'alloy';
  const content = new THREE.Group();
  content.add(buildWheel(m, side, axle, { radius: wheelRadius, style }));
  return { content, slot: [side * wheelX, wheelRadius, axle === 'front' ? axleZ : -axleZ] };
}
