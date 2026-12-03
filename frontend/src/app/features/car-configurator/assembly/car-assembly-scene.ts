import * as THREE from 'three';
import type { ThreeJsSceneComponent } from '../../../modules/engine/three-js-scene';
import { PartSnapDragController } from '../../../modules/interaction/part-snap-drag';
import type { SnapDragEvent, SnapDragItem, SnapPose } from '../../../modules/interaction/part-snap-drag';
import type { DesignState } from '../../../shared/models/vehicle-config.model';
import { SPORT_BODY, SUV_BODY, createBodyProfile } from '../car-model/car-body-profile';
import type { BodyProfile } from '../car-model/car-body-profile';
import { createCarMaterials } from '../car-model/car-materials';
import type { CarMaterials } from '../car-model/car-materials';
import { ASSEMBLY_PARTS, HINT_ORDER, SKELETON_ID, optionsFromDesign } from './assembly-catalogue';
import type { AssemblyPartDef, AssemblyPartId, PartOptions } from './assembly-catalogue';
import { buildDimensionLines } from './dimension-lines.builder';
import { buildPart } from './part-factory';
import { engineCentre, floorY } from './part-context';
import type { BuiltPart, PartBuildContext } from './part-context';
import { buildSkeleton } from './skeleton.builder';
import type { BuiltSkeleton } from './skeleton.builder';
import { buildTurntable } from './turntable.builder';
import type { Pad, Turntable } from './turntable.builder';

export type CameraPreset = 'overview'|'front'|'side'|'rear'|'interior'|'engine';
export const ROTATE_LEFT_ID = 'rotate-left';
export const ROTATE_RIGHT_ID = 'rotate-right';

export interface AssemblySceneCallbacks {
  hover(id: string | null, clientX: number, clientY: number): void;
  click(id: string | null): void;
  installedChange(installed: ReadonlySet<AssemblyPartId>): void;
  dragChange(id: string | null): void;
  complete(): void;
  cinematicChange(active: boolean): void;
  openChange(id: AssemblyPartId, open: boolean): void;
}

interface PartRecord { readonly def: AssemblyPartDef; readonly root: THREE.Group; readonly hinge: THREE.Group; built: BuiltPart; pickTargets: THREE.Object3D[]; bounds: THREE.Box3; optionKey: string; open: boolean; }

const PROFILES: Readonly<Record<'sport'|'suv', BodyProfile>> = { sport: createBodyProfile(SPORT_BODY), suv: createBodyProfile(SUV_BODY) };
const ROTATE_STEP = Math.PI / 4;
const MORPH_DURATION = 0.6;
const CINEMATIC_DURATION = 8;
const INSTALL_DURATION = 0.5;
const SNAP_MARKER_COLOR = 0x9b5cff;
const SNAP_MARKER_NEAR_COLOR = 0x3ddc84;

export class CarAssemblyScene {
  private readonly materials: CarMaterials;
  private readonly turntable: Turntable;
  private readonly controller: PartSnapDragController;
  private readonly parts = new Map<AssemblyPartId, PartRecord>();
  private readonly installed = new Set<AssemblyPartId>();
  private readonly history: AssemblyPartId[] = [];
  private readonly unsubscribeFrame: () => void;
  private options: PartOptions;
  private profile: BodyProfile;
  private skeleton: BuiltSkeleton;
  private dimensions: THREE.Group | null = null;
  private dimensionsVisible = false;
  private lightsOn = false;
  private yaw = 0; private targetYaw = 0;
  private morph: { from: THREE.Vector3; elapsed: number } | null = null;
  private cinematic: { elapsed: number; radius: number; height: number; start: number; target: THREE.Vector3 } | null = null;
  private pendingInstalls: Array<{ id: AssemblyPartId; delay: number }> = [];
  private selectionHelper: THREE.BoxHelper | null = null;
  private selectedId: string | null = null;
  private hintId: AssemblyPartId | null = null;
  private time = 0;
  private readonly snapMarker: THREE.Mesh;
  private readonly snapMarkerMaterial: THREE.MeshBasicMaterial;

  constructor(private readonly view: ThreeJsSceneComponent, eventTarget: HTMLElement, design: DesignState | null, private readonly callbacks: AssemblySceneCallbacks) {
    this.materials = createCarMaterials();
    this.options = optionsFromDesign(design);
    this.profile = this.profileFor(this.options);
    const camera = view.threeCamera;
    const target = view.getCameraTarget();
    const azimuth = Math.atan2(camera.position.x - target.x, camera.position.z - target.z);
    this.turntable = buildTurntable(azimuth);
    view.sceneService.addObject(this.turntable.base);
    view.sceneService.addObject(this.turntable.top);
    this.snapMarkerMaterial = new THREE.MeshBasicMaterial({ color: SNAP_MARKER_COLOR, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending });
    this.snapMarker = new THREE.Mesh(new THREE.BoxGeometry(1,1,1), this.snapMarkerMaterial);
    this.snapMarker.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)), new THREE.LineBasicMaterial({ color: SNAP_MARKER_COLOR, transparent: true, opacity: 0.9 })));
    this.snapMarker.visible = false; this.snapMarker.renderOrder = 5;
    this.turntable.carRoot.add(this.snapMarker);
    this.skeleton = buildSkeleton(this.context());
    this.turntable.carRoot.add(this.skeleton.group);
    for (const def of ASSEMBLY_PARTS) this.createPart(def);
    this.applyColors(design);
    this.controller = new PartSnapDragController({ camera, canvas: view.canvasElement, eventTarget, scene: view.threeScene, onEvent: (event) => this.onControllerEvent(event) });
    this.refreshItems();
    this.unsubscribeFrame = view.onFrame((dt) => this.update(dt));
  }

  get installedParts(): ReadonlySet<AssemblyPartId> { return this.installed; }
  isOpen(id: AssemblyPartId): boolean { return this.parts.get(id)?.open ?? false; }
  get headlightsOn(): boolean { return this.lightsOn; }

  applyDesign(design: DesignState | null): void {
    const next = optionsFromDesign(design);
    if (next.Body !== this.options.Body) { this.options = next; this.rebuildForBody(); }
    else { this.options = next; for (const record of this.parts.values()) { if (this.optionKey(record.def) !== record.optionKey) this.rebuildPart(record); } }
    this.applyColors(design); this.refreshItems();
  }

  select(id: string | null): void {
    this.selectedId = id;
    if (this.selectionHelper) { this.selectionHelper.removeFromParent(); this.selectionHelper.geometry.dispose(); (this.selectionHelper.material as THREE.Material).dispose(); this.selectionHelper = null; }
    const object = this.objectFor(id);
    if (object) { this.selectionHelper = new THREE.BoxHelper(object, 0xc9a7ff); this.view.sceneService.addObject(this.selectionHelper); }
  }

  install(id: AssemblyPartId): void {
    const record = this.parts.get(id);
    if (!record || this.installed.has(id) || this.controller.draggingId === id) return;
    this.controller.animateTo(record.root, this.slotPose(record), INSTALL_DURATION, () => this.markInstalled(id));
  }

  uninstall(id: AssemblyPartId): void {
    const record = this.parts.get(id);
    if (!record || !this.installed.has(id)) return;
    this.installed.delete(id);
    const index = this.history.lastIndexOf(id); if (index >= 0) this.history.splice(index, 1);
    if (record.open) { record.open = false; this.callbacks.openChange(id, false); }
    this.controller.animateTo(record.root, this.restPose(record), INSTALL_DURATION, () => this.refreshItems());
    this.afterInstallChange();
  }

  undo(): AssemblyPartId | null { const id = this.history[this.history.length - 1]; if (!id) return null; this.uninstall(id); return id; }

  assembleAll(): void {
    this.controller.cancelDrag(); let delay = 0; this.pendingInstalls = [];
    for (const id of HINT_ORDER) { if (this.installed.has(id)) continue; this.pendingInstalls.push({ id, delay }); delay += 0.08; }
  }

  setInstalled(ids: Iterable<string>): void {
    this.controller.cancelDrag(); this.pendingInstalls = []; this.stopCinematic(); this.clearHint();
    const wanted = new Set<string>(ids);
    this.installed.clear(); this.history.length = 0;
    for (const { id } of ASSEMBLY_PARTS) { if (wanted.has(id) && this.parts.has(id)) { this.installed.add(id); this.history.push(id); } }
    for (const record of this.parts.values()) {
      this.controller.stopAnimation(record.root);
      if (record.open) { record.open = false; record.hinge.rotation.set(0,0,0); this.callbacks.openChange(record.def.id, false); }
      this.placeAtRestOrSlot(record);
    }
    this.afterInstallChange();
  }

  resetAssembly(): void { this.pendingInstalls = []; this.stopCinematic(); for (const id of [...this.installed]) this.uninstall(id); }

  toggleOpen(id: AssemblyPartId): boolean {
    const record = this.parts.get(id);
    if (!record || !record.built.hinge || !this.installed.has(id)) return false;
    record.open = !record.open; this.callbacks.openChange(id, record.open); return record.open;
  }

  setHeadlights(on: boolean): void { this.lightsOn = on; this.updateLights(); }
  setDimensionsVisible(visible: boolean): void {
    this.dimensionsVisible = visible;
    if (visible && !this.dimensions) { this.dimensions = buildDimensionLines(this.profile); this.turntable.carRoot.add(this.dimensions); }
    if (this.dimensions) this.dimensions.visible = visible;
  }
  rotate(direction: -1 | 1): void { if (this.cinematic) return; this.targetYaw += direction * ROTATE_STEP; }

  showHint(): AssemblyPartId | null { const next = HINT_ORDER.find((id) => !this.installed.has(id)) ?? null; this.hintId = next; this.updateSnapMarker(next, false); return next; }
  clearHint(): void { this.hintId = null; if (!this.controller.isDragging) this.updateSnapMarker(null, false); }

  flyTo(preset: CameraPreset): void {
    if (this.cinematic) this.stopCinematic();
    const p = this.profile; const engine = engineCentre(p); const floor = floorY(p);
    const views: Record<CameraPreset, { position: THREE.Vector3; target: THREE.Vector3; minDistance?: number }> = {
      overview: { position: new THREE.Vector3(4.5,4.4,7.3), target: new THREE.Vector3(0,0.5,0) },
      front: { position: new THREE.Vector3(0.6,1.4,7.4), target: new THREE.Vector3(0,0.6,0) },
      side: { position: new THREE.Vector3(7.6,1.4,0.2), target: new THREE.Vector3(0,0.6,0) },
      rear: { position: new THREE.Vector3(-0.6,1.6,-7.4), target: new THREE.Vector3(0,0.6,0) },
      interior: { position: new THREE.Vector3(0.36,floor+0.86,-0.2), target: new THREE.Vector3(0.3,floor+0.62,1.4), minDistance: 0.05 },
      engine: { position: new THREE.Vector3(0.9,engine[1]+1.5,engine[2]+1.7), target: new THREE.Vector3(engine[0],engine[1],engine[2]), minDistance: 1 },
    };
    const v = views[preset];
    const toWorld = (local: THREE.Vector3): THREE.Vector3 => local.clone().applyAxisAngle(new THREE.Vector3(0,1,0), this.targetYaw);
    this.view.flyCameraTo(toWorld(v.position), toWorld(v.target), 1.1, v.minDistance);
  }

  startCinematic(): void {
    const camera = this.view.threeCamera; const target = this.view.getCameraTarget();
    const offset = camera.position.clone().sub(target);
    this.cinematic = { elapsed: 0, radius: Math.max(6.5, Math.hypot(offset.x, offset.z)), height: Math.max(1.6, offset.y), start: Math.atan2(offset.x, offset.z), target: new THREE.Vector3(0,0.6,0) };
    this.controller.setEnabled(false); this.view.setOrbitControlsEnabled(false); this.callbacks.cinematicChange(true);
  }

  stopCinematic(): void {
    if (!this.cinematic) return;
    this.cinematic = null; this.controller.setEnabled(true); this.view.setOrbitControlsEnabled(true); this.callbacks.cinematicChange(false);
  }

  get cinematicActive(): boolean { return this.cinematic !== null; }

  dispose(): void {
    this.unsubscribeFrame(); this.controller.dispose(); this.select(null);
    for (const object of [this.turntable.base, this.turntable.top]) { this.view.sceneService.removeObject(object); disposeObject(object, true); }
    for (const record of this.parts.values()) { record.root.removeFromParent(); disposeObject(record.root, true); }
    this.turntable.dispose();
    for (const material of Object.values(this.materials) as THREE.Material[]) material.dispose();
  }

  private profileFor(options: PartOptions): BodyProfile { return options.Body === 'body-suv' ? PROFILES.suv : PROFILES.sport; }
  private context(): PartBuildContext { return { p: this.profile, m: this.materials, options: this.options, suv: this.options.Body === 'body-suv' }; }
  private optionKey(def: AssemblyPartDef): string { return def.configPart ? this.options[def.configPart] : ''; }

  private createPart(def: AssemblyPartDef): void {
    const root = new THREE.Group(); root.name = `part-${def.id}`;
    const hinge = new THREE.Group(); root.add(hinge);
    const record: PartRecord = { def, root, hinge, built: null as unknown as BuiltPart, pickTargets: [], bounds: new THREE.Box3(), optionKey: '', open: false };
    this.fillPart(record); this.parts.set(def.id, record);
    const rest = this.restPose(record); rest.parent.add(root);
    root.position.copy(rest.position); root.quaternion.copy(rest.quaternion); root.scale.setScalar(rest.scale);
  }

  private fillPart(record: PartRecord): void {
    for (const child of [...record.hinge.children]) { child.removeFromParent(); disposeObject(child, false); }
    const built = buildPart(record.def.id, this.context()); record.built = built; record.optionKey = this.optionKey(record.def);
    built.content.updateMatrixWorld(true); record.bounds = new THREE.Box3();
    built.content.traverse((obj) => { if (obj instanceof THREE.Mesh && obj.visible) { obj.geometry.computeBoundingBox(); const box = obj.geometry.boundingBox?.clone().applyMatrix4(obj.matrixWorld); if (box) record.bounds.union(box); } });
    if (record.bounds.isEmpty()) record.bounds.set(new THREE.Vector3(-0.2,-0.2,-0.2), new THREE.Vector3(0.2,0.2,0.2));
    record.hinge.add(built.content);
    if (built.pickMeshes?.length) { record.pickTargets = built.pickMeshes; }
    else { const size = record.bounds.getSize(new THREE.Vector3()).max(new THREE.Vector3(0.06,0.06,0.06)); const proxy = new THREE.Mesh(new THREE.BoxGeometry(size.x,size.y,size.z), this.materials.pick); proxy.position.copy(record.bounds.getCenter(new THREE.Vector3())); proxy.visible = false; record.hinge.add(proxy); record.pickTargets = [proxy]; }
    this.updateLights();
  }

  private rebuildPart(record: PartRecord): void {
    const id = record.def.id; if (this.controller.draggingId === id) this.controller.cancelDrag();
    const wasOpen = record.open; record.hinge.rotation.set(0,0,0); this.fillPart(record);
    record.open = wasOpen && !!record.built.hinge; this.placeAtRestOrSlot(record);
    if (this.selectedId === id) this.select(id);
  }

  private rebuildForBody(): void {
    this.controller.cancelDrag(); const old = this.profile; this.profile = this.profileFor(this.options);
    this.skeleton.group.removeFromParent(); disposeObject(this.skeleton.group, false);
    this.skeleton = buildSkeleton(this.context()); this.turntable.carRoot.add(this.skeleton.group);
    if (this.dimensions) { this.dimensions.removeFromParent(); disposeObject(this.dimensions, true); this.dimensions = null; this.setDimensionsVisible(this.dimensionsVisible); }
    for (const record of this.parts.values()) { record.hinge.rotation.set(0,0,0); if (record.open) this.callbacks.openChange(record.def.id, false); record.open = false; this.fillPart(record); this.placeAtRestOrSlot(record); }
    const from = new THREE.Vector3(old.halfWidth(0.5)/this.profile.halfWidth(0.5), old.body.roof/this.profile.body.roof, old.body.length/this.profile.body.length);
    this.turntable.carRoot.scale.copy(from); this.morph = { from, elapsed: 0 };
    if (this.selectedId) this.select(this.selectedId); if (this.hintId) this.updateSnapMarker(this.hintId, false);
  }

  private placeAtRestOrSlot(record: PartRecord): void { const pose = this.installed.has(record.def.id) ? this.slotPose(record) : this.restPose(record); pose.parent.add(record.root); record.root.position.copy(pose.position); record.root.quaternion.copy(pose.quaternion); record.root.scale.setScalar(pose.scale); }

  private slotPose(record: PartRecord): SnapPose { const [x,y,z] = record.built.slot; return { parent: this.turntable.carRoot, position: new THREE.Vector3(x,y,z), quaternion: new THREE.Quaternion(), scale: 1 }; }

  private restPose(record: PartRecord): SnapPose {
    const pad: Pad = this.turntable.pads[record.def.pad];
    const size = record.bounds.getSize(new THREE.Vector3()); const centre = record.bounds.getCenter(new THREE.Vector3());
    const scale = Math.min(1, (pad.size*0.92)/Math.max(size.x,size.z,0.01), 1.1/Math.max(size.y,0.01));
    const quaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0), pad.yaw);
    const offset = new THREE.Vector3(centre.x,0,centre.z).multiplyScalar(scale).applyQuaternion(quaternion);
    const position = new THREE.Vector3(pad.position.x-offset.x, pad.position.y+0.02-record.bounds.min.y*scale, pad.position.z-offset.z);
    return { parent: this.turntable.top, position, quaternion, scale };
  }

  private refreshItems(): void {
    const items: SnapDragItem[] = [];
    for (const record of this.parts.values()) { const installed = this.installed.has(record.def.id); items.push({ id: record.def.id, object: record.root, pickTargets: record.pickTargets, draggable: !installed, rest: this.restPose(record), slot: this.slotPose(record), snapRadius: record.def.snapRadius }); }
    items.push({ id: SKELETON_ID, object: this.skeleton.group, pickTargets: this.skeleton.pickMeshes, draggable: false });
    items.push({ id: ROTATE_LEFT_ID, object: this.turntable.rotateLeft, pickTargets: [this.turntable.rotateLeft], draggable: false });
    items.push({ id: ROTATE_RIGHT_ID, object: this.turntable.rotateRight, pickTargets: [this.turntable.rotateRight], draggable: false });
    this.controller.setItems(items); this.updatePads();
  }

  private onControllerEvent(event: SnapDragEvent): void {
    switch (event.type) {
      case 'hover': this.callbacks.hover(event.id, event.clientX, event.clientY); break;
      case 'click': if (this.cinematic) { this.stopCinematic(); break; } if (event.id === ROTATE_LEFT_ID) this.rotate(-1); else if (event.id === ROTATE_RIGHT_ID) this.rotate(1); else this.callbacks.click(event.id); break;
      case 'doubleClick': if (this.parts.has(event.id as AssemblyPartId)) this.toggleOpen(event.id as AssemblyPartId); break;
      case 'dragStart': this.view.setOrbitControlsEnabled(false); this.updateSnapMarker(event.id as AssemblyPartId, false); this.callbacks.dragChange(event.id); break;
      case 'nearSlot': this.updateSnapMarker(event.id as AssemblyPartId, event.near); break;
      case 'dragEnd': this.view.setOrbitControlsEnabled(true); this.updateSnapMarker(this.hintId, false); this.callbacks.dragChange(null); break;
      case 'installed': this.markInstalled(event.id as AssemblyPartId); break;
      case 'returned': break;
    }
  }

  private markInstalled(id: AssemblyPartId): void {
    if (this.installed.has(id)) return;
    this.installed.add(id); this.history.push(id);
    if (this.hintId === id) this.clearHint();
    this.afterInstallChange();
    if (this.installed.size === ASSEMBLY_PARTS.length) { this.callbacks.complete(); this.startCinematic(); }
  }

  private afterInstallChange(): void { this.refreshItems(); this.updateLights(); this.callbacks.installedChange(new Set(this.installed)); }

  private applyColors(design: DesignState | null): void {
    const color = (part: string): string | undefined => design?.parts.find((p) => p.partName === part)?.selectedColor;
    const m = this.materials;
    const set = (material: THREE.MeshStandardMaterial, value: string | undefined): void => { if (value) material.color.set(value); };
    set(m.paint, color('Body')); set(m.rim, color('Wheels')); set(m.upholsteryFront, color('Front Seats')); set(m.upholsteryRear, color('Rear Seats'));
    set(m.steeringTrim, color('Steering Wheel')); set(m.engineCover, color('Engine'));
    const ambient = color('Dashboard'); if (ambient) { m.ambient.color.set(ambient); m.ambient.emissive.set(ambient); }
    const tip = color('Exhaust'); if (tip) { m.exhaustTip.color.set(tip); const value = m.exhaustTip.color.getHSL({h:0,s:0,l:0}).l; m.exhaustTip.metalness = value < 0.15 ? 0.3 : 1; m.exhaustTip.roughness = value < 0.15 ? 0.45 : 0.14; }
  }

  private updateLights(): void { const on = this.lightsOn && this.installed.has('headlights'); this.parts.get('headlights')?.built.lights?.forEach((light) => (light.visible = on)); this.materials.headLamp.emissiveIntensity = on ? 4 : 1.2; }
  private updatePads(): void { for (const record of this.parts.values()) { const pad = this.turntable.pads[record.def.pad]; const empty = this.installed.has(record.def.id); pad.frame.emissiveIntensity = empty ? 0.35 : 1.6; pad.fill.opacity = empty ? 0.06 : 0.2; } }

  private updateSnapMarker(id: AssemblyPartId | null, near: boolean): void {
    const record = id ? this.parts.get(id) : undefined;
    if (!record) { this.snapMarker.visible = false; return; }
    const size = record.bounds.getSize(new THREE.Vector3()).addScalar(0.04); const centre = record.bounds.getCenter(new THREE.Vector3());
    const [x,y,z] = record.built.slot;
    this.snapMarker.position.set(x+centre.x, y+centre.y, z+centre.z); this.snapMarker.scale.copy(size);
    const color = near ? SNAP_MARKER_NEAR_COLOR : SNAP_MARKER_COLOR;
    this.snapMarkerMaterial.color.setHex(color);
    (this.snapMarker.children[0] as THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>).material.color.setHex(color);
    this.snapMarker.visible = true;
  }

  private objectFor(id: string | null): THREE.Object3D | null { if (!id) return null; if (id === SKELETON_ID) return this.skeleton.group; return this.parts.get(id as AssemblyPartId)?.root ?? null; }

  private update(dt: number): void {
    this.time += dt; this.controller.update(dt);
    if (this.pendingInstalls.length) { for (const pending of this.pendingInstalls) pending.delay -= dt; const due = this.pendingInstalls.filter((p) => p.delay <= 0); this.pendingInstalls = this.pendingInstalls.filter((p) => p.delay > 0); due.forEach((p) => this.install(p.id)); }
    if (Math.abs(this.targetYaw - this.yaw) > 1e-4) { this.yaw += (this.targetYaw - this.yaw) * (1 - Math.exp(-6 * dt)); this.turntable.top.rotation.y = this.yaw; }
    if (this.morph) { this.morph.elapsed += dt; const t = Math.min(1, this.morph.elapsed/MORPH_DURATION); const k = 1 - Math.pow(1-t,3); this.turntable.carRoot.scale.lerpVectors(this.morph.from, new THREE.Vector3(1,1,1), k); if (t >= 1) this.morph = null; }
    for (const record of this.parts.values()) { const hinge = record.built.hinge; if (!hinge) continue; const target = record.open ? hinge.angle : 0; const current = record.hinge.rotation[hinge.axis]; if (Math.abs(target - current) > 1e-4) record.hinge.rotation[hinge.axis] = current + (target - current) * (1 - Math.exp(-8 * dt)); }
    if (this.hintId) { const pad = this.turntable.pads[this.parts.get(this.hintId)!.def.pad]; const pulse = 0.5 + 0.5*Math.sin(this.time*6); pad.frame.emissiveIntensity = 1.6 + pulse*3; pad.fill.opacity = 0.2 + pulse*0.3; this.snapMarkerMaterial.opacity = 0.12 + pulse*0.16; }
    this.selectionHelper?.update();
    if (this.cinematic) { const c = this.cinematic; c.elapsed += dt; const t = Math.min(1, c.elapsed/CINEMATIC_DURATION); const angle = c.start + t*Math.PI*2; const position = new THREE.Vector3(Math.sin(angle)*c.radius, c.target.y+c.height, Math.cos(angle)*c.radius); this.view.setCameraPose(position, c.target); if (t >= 1) this.stopCinematic(); }
  }
}

function disposeObject(root: THREE.Object3D, materials: boolean): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Sprite) { obj.geometry.dispose(); if (materials) { (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m: THREE.Material) => m.dispose()); } }
  });
  if (!materials) { root.traverse((obj) => { if (obj instanceof THREE.Line || obj instanceof THREE.Sprite) (obj.material as THREE.Material).dispose(); }); }
}
