import type * as THREE from 'three';

export interface SnapPose {
  readonly parent: THREE.Object3D;
  readonly position: THREE.Vector3;
  readonly quaternion: THREE.Quaternion;
  readonly scale: number;
}

export interface SnapDragItem {
  readonly id: string;
  readonly object: THREE.Object3D;
  readonly pickTargets: readonly THREE.Object3D[];
  readonly draggable: boolean;
  readonly rest?: SnapPose;
  readonly slot?: SnapPose;
  readonly snapRadius?: number;
}

export interface SnapDragAttachOptions {
  readonly camera: THREE.Camera;
  readonly canvas: HTMLCanvasElement;
  readonly eventTarget: HTMLElement;
  readonly scene: THREE.Object3D;
  readonly onEvent: (event: SnapDragEvent) => void;
}

export type SnapDragEvent =
  | { readonly type: 'hover'; readonly id: string | null; readonly clientX: number; readonly clientY: number }
  | { readonly type: 'click'; readonly id: string | null }
  | { readonly type: 'doubleClick'; readonly id: string }
  | { readonly type: 'dragStart'; readonly id: string }
  | { readonly type: 'nearSlot'; readonly id: string; readonly near: boolean }
  | { readonly type: 'dragEnd'; readonly id: string; readonly snapped: boolean }
  | { readonly type: 'installed'; readonly id: string }
  | { readonly type: 'returned'; readonly id: string };
