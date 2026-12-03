import * as THREE from 'three';
import type { SnapDragAttachOptions, SnapDragEvent, SnapDragItem, SnapPose } from './part-snap-drag.model';

const DRAG_THRESHOLD_PX = 5;
const CLICK_MAX_MS = 500;
const DOUBLE_CLICK_MS = 350;
const FOLLOW_RATE = 18;
const ALIGN_TIME = 0.45;
const SNAP_DURATION = 0.32;
const RETURN_DURATION = 0.45;

interface Tween {
  readonly object: THREE.Object3D;
  readonly fromPosition: THREE.Vector3;
  readonly fromQuaternion: THREE.Quaternion;
  readonly fromScale: THREE.Vector3;
  readonly to: SnapPose;
  readonly duration: number;
  elapsed: number;
  readonly onDone?: () => void;
}

interface DragState {
  readonly item: SnapDragItem;
  readonly plane: THREE.Plane;
  readonly localOffset: THREE.Vector3;
  readonly startQuaternion: THREE.Quaternion;
  elapsed: number;
  near: boolean;
}

interface PressState {
  readonly pointerId: number;
  readonly x: number;
  readonly y: number;
  readonly time: number;
  readonly item: SnapDragItem | null;
  readonly hitPoint: THREE.Vector3 | null;
}

export class PartSnapDragController {
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly items = new Map<string, SnapDragItem>();
  private readonly targetToItem = new Map<THREE.Object3D, SnapDragItem>();
  private pickTargets: THREE.Object3D[] = [];
  private readonly tweens: Tween[] = [];
  private press: PressState | null = null;
  private drag: DragState | null = null;
  private hoverId: string | null = null;
  private hoverPointer: { x: number; y: number } | null = null;
  private hoverDirty = false;
  private lastClick: { id: string; time: number } | null = null;
  private readonly pointer = { x: 0, y: 0 };
  private enabled = true;

  constructor(private readonly options: SnapDragAttachOptions) {
    const target = options.eventTarget;
    target.addEventListener('pointerdown', this.onPointerDown, { capture: true });
    target.addEventListener('pointermove', this.onHoverMove);
    target.addEventListener('pointerleave', this.onPointerLeave);
    window.addEventListener('keydown', this.onKeyDown);
  }

  setItems(items: readonly SnapDragItem[]): void {
    this.items.clear(); this.targetToItem.clear(); this.pickTargets = [];
    for (const item of items) {
      this.items.set(item.id, item);
      for (const target of item.pickTargets) { this.targetToItem.set(target, item); this.pickTargets.push(target); }
    }
    if (this.drag && !this.items.has(this.drag.item.id)) this.drag = null;
    this.hoverDirty = true;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) { this.cancelDrag(); this.setHover(null, 0, 0); }
  }

  get isDragging(): boolean { return this.drag !== null; }
  get draggingId(): string | null { return this.drag?.item.id ?? null; }
  isAnimating(id: string): boolean { const object = this.items.get(id)?.object; return object !== undefined && this.tweens.some((t) => t.object === object); }

  animateTo(object: THREE.Object3D, pose: SnapPose, duration: number, onDone?: () => void): void {
    this.stopTween(object);
    this.options.scene.attach(object);
    this.tweens.push({ object, fromPosition: object.position.clone(), fromQuaternion: object.quaternion.clone(), fromScale: object.scale.clone(), to: pose, duration: Math.max(0.001, duration), elapsed: 0, onDone });
  }

  stopAnimation(object: THREE.Object3D): void { this.stopTween(object); }

  cancelDrag(): void {
    const drag = this.drag;
    if (!drag) return;
    this.drag = null;
    this.emit({ type: 'dragEnd', id: drag.item.id, snapped: false });
    this.returnToRest(drag.item);
  }

  update(dt: number): void {
    if (this.drag) this.updateDrag(this.drag, dt);
    this.updateTweens(dt);
    if (this.hoverDirty && this.hoverPointer && !this.drag && !this.press) {
      this.hoverDirty = false;
      const hit = this.raycastAt(this.hoverPointer.x, this.hoverPointer.y);
      this.setHover(hit?.item.id ?? null, this.hoverPointer.x, this.hoverPointer.y);
    }
  }

  dispose(): void {
    const target = this.options.eventTarget;
    target.removeEventListener('pointerdown', this.onPointerDown, { capture: true });
    target.removeEventListener('pointermove', this.onHoverMove);
    target.removeEventListener('pointerleave', this.onPointerLeave);
    window.removeEventListener('keydown', this.onKeyDown);
    this.removeWindowListeners();
    this.items.clear(); this.targetToItem.clear(); this.pickTargets = []; this.tweens.length = 0; this.drag = null;
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (!this.enabled || event.button !== 0 || this.press || this.drag) return;
    if (event.target !== this.options.canvas) return;
    const hit = this.raycastAt(event.clientX, event.clientY);
    const item = hit?.item ?? null;
    this.press = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now(), item, hitPoint: hit?.point ?? null };
    if (item?.draggable && !this.isAnimating(item.id)) { event.stopPropagation(); event.preventDefault(); }
    this.setHover(null, event.clientX, event.clientY);
    window.addEventListener('pointermove', this.onWindowMove);
    window.addEventListener('pointerup', this.onWindowUp);
    window.addEventListener('pointercancel', this.onWindowCancel);
  };

  private readonly onWindowMove = (event: PointerEvent): void => {
    const press = this.press;
    if (press && event.pointerId !== press.pointerId) return;
    this.pointer.x = event.clientX; this.pointer.y = event.clientY;
    if (press && !this.drag && press.item?.draggable && press.hitPoint && !this.isAnimating(press.item.id)) {
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > DRAG_THRESHOLD_PX) this.startDrag(press.item, press.hitPoint);
    }
  };

  private readonly onWindowUp = (event: PointerEvent): void => {
    const press = this.press;
    if (press && event.pointerId !== press.pointerId) return;
    this.removeWindowListeners(); this.press = null;
    if (this.drag) { this.finishDrag(this.drag); return; }
    if (!press) return;
    const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    const held = performance.now() - press.time;
    if (moved <= DRAG_THRESHOLD_PX && held <= CLICK_MAX_MS) {
      const id = press.item?.id ?? null;
      this.emit({ type: 'click', id });
      const now = performance.now();
      if (id && this.lastClick?.id === id && now - this.lastClick.time <= DOUBLE_CLICK_MS) { this.emit({ type: 'doubleClick', id }); this.lastClick = null; }
      else { this.lastClick = id ? { id, time: now } : null; }
    }
    this.hoverPointer = { x: event.clientX, y: event.clientY }; this.hoverDirty = true;
  };

  private readonly onWindowCancel = (): void => { this.removeWindowListeners(); this.press = null; this.cancelDrag(); };

  private readonly onHoverMove = (event: PointerEvent): void => {
    if (!this.enabled) return;
    if (event.target !== this.options.canvas) { this.hoverPointer = null; this.setHover(null, event.clientX, event.clientY); return; }
    if (event.buttons !== 0) { if (!this.drag) this.setHover(null, event.clientX, event.clientY); return; }
    this.hoverPointer = { x: event.clientX, y: event.clientY }; this.hoverDirty = true;
  };

  private readonly onPointerLeave = (event: PointerEvent): void => { this.hoverPointer = null; this.setHover(null, event.clientX, event.clientY); };
  private readonly onKeyDown = (event: KeyboardEvent): void => { if (event.key === 'Escape' && this.drag) { event.preventDefault(); this.cancelDrag(); } };
  private removeWindowListeners(): void { window.removeEventListener('pointermove', this.onWindowMove); window.removeEventListener('pointerup', this.onWindowUp); window.removeEventListener('pointercancel', this.onWindowCancel); }

  private startDrag(item: SnapDragItem, hitPoint: THREE.Vector3): void {
    if (!item.slot || !item.rest) return;
    const object = item.object;
    this.stopTween(object); this.options.scene.attach(object); object.updateMatrixWorld(true);
    const normal = new THREE.Vector3();
    this.options.camera.getWorldDirection(normal);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, hitPoint);
    const localOffset = hitPoint.clone().sub(object.position).applyQuaternion(object.quaternion.clone().invert()).divideScalar(object.scale.x || 1);
    this.drag = { item, plane, localOffset, startQuaternion: object.quaternion.clone(), elapsed: 0, near: false };
    this.emit({ type: 'dragStart', id: item.id });
  }

  private updateDrag(drag: DragState, dt: number): void {
    const { item } = drag; const slot = item.slot; if (!slot) return;
    const object = item.object; drag.elapsed += dt;
    const target = worldPose(slot);
    const t = Math.min(1, drag.elapsed / ALIGN_TIME);
    const k = t * t * (3 - 2 * t);
    object.quaternion.slerpQuaternions(drag.startQuaternion, target.quaternion, k);
    const scale = THREE.MathUtils.lerp(object.scale.x, target.scale, 1 - Math.exp(-10 * dt));
    object.scale.setScalar(scale);
    const follow = 1 - Math.exp(-FOLLOW_RATE * dt);
    const hit = this.planeHit(drag.plane, this.pointer.x, this.pointer.y);
    if (hit) { const offset = drag.localOffset.clone().multiplyScalar(scale).applyQuaternion(object.quaternion); object.position.lerp(hit.sub(offset), follow); }
    const near = this.viewDistance(object.position, target.position) <= (item.snapRadius ?? 0.4);
    if (near !== drag.near) { drag.near = near; this.emit({ type: 'nearSlot', id: item.id, near }); }
  }

  private finishDrag(drag: DragState): void {
    this.drag = null; const { item } = drag; const snapped = drag.near && item.slot !== undefined;
    this.emit({ type: 'dragEnd', id: item.id, snapped });
    if (snapped && item.slot) this.animateTo(item.object, item.slot, SNAP_DURATION, () => this.emit({ type: 'installed', id: item.id }));
    else this.returnToRest(item);
  }

  private returnToRest(item: SnapDragItem): void {
    if (!item.rest) return;
    this.animateTo(item.object, item.rest, RETURN_DURATION, () => this.emit({ type: 'returned', id: item.id }));
  }

  private updateTweens(dt: number): void {
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tween = this.tweens[i]; tween.elapsed += dt;
      const t = Math.min(1, tween.elapsed / tween.duration);
      const k = 1 - Math.pow(1 - t, 3);
      const target = worldPose(tween.to);
      tween.object.position.lerpVectors(tween.fromPosition, target.position, k);
      tween.object.quaternion.slerpQuaternions(tween.fromQuaternion, target.quaternion, k);
      tween.object.scale.lerpVectors(tween.fromScale, new THREE.Vector3().setScalar(target.scale), k);
      if (t >= 1) { this.tweens.splice(i, 1); applyPose(tween.object, tween.to); tween.onDone?.(); }
    }
  }

  private stopTween(object: THREE.Object3D): void { const index = this.tweens.findIndex((t) => t.object === object); if (index >= 0) this.tweens.splice(index, 1); }

  private setNdc(clientX: number, clientY: number): void {
    const rect = this.options.canvas.getBoundingClientRect();
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.options.camera);
  }

  private raycastAt(clientX: number, clientY: number): { item: SnapDragItem; point: THREE.Vector3 } | null {
    if (this.pickTargets.length === 0) return null;
    this.setNdc(clientX, clientY);
    for (const hit of this.raycaster.intersectObjects(this.pickTargets, false)) {
      const item = this.targetToItem.get(hit.object);
      if (item && !this.isAnimating(item.id)) return { item, point: hit.point.clone() };
    }
    return null;
  }

  private planeHit(plane: THREE.Plane, clientX: number, clientY: number): THREE.Vector3 | null {
    this.setNdc(clientX, clientY); return this.raycaster.ray.intersectPlane(plane, new THREE.Vector3());
  }

  private viewDistance(part: THREE.Vector3, slot: THREE.Vector3): number {
    const view = this.options.camera.matrixWorldInverse;
    const a = part.clone().applyMatrix4(view); const b = slot.clone().applyMatrix4(view);
    if (!(a.z < 0) || !(b.z < 0)) return Infinity;
    const du = a.x / -a.z - b.x / -b.z; const dv = a.y / -a.z - b.y / -b.z;
    return -b.z * Math.hypot(du, dv);
  }

  private setHover(id: string | null, clientX: number, clientY: number): void {
    if (id === null && this.hoverId === null) return;
    this.hoverId = id; this.emit({ type: 'hover', id, clientX, clientY });
  }

  private emit(event: SnapDragEvent): void { this.options.onEvent(event); }
}

export function worldPose(pose: SnapPose): { position: THREE.Vector3; quaternion: THREE.Quaternion; scale: number } {
  pose.parent.updateWorldMatrix(true, false);
  const parentPosition = new THREE.Vector3();
  const parentQuaternion = new THREE.Quaternion();
  const parentScale = new THREE.Vector3();
  pose.parent.matrixWorld.decompose(parentPosition, parentQuaternion, parentScale);
  return { position: pose.position.clone().applyMatrix4(pose.parent.matrixWorld), quaternion: parentQuaternion.multiply(pose.quaternion), scale: parentScale.x * pose.scale };
}

export function applyPose(object: THREE.Object3D, pose: SnapPose): void {
  pose.parent.add(object); object.position.copy(pose.position); object.quaternion.copy(pose.quaternion); object.scale.setScalar(pose.scale);
}
