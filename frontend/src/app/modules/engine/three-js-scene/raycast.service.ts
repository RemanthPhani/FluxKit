import { Injectable } from '@angular/core';
import * as THREE from 'three';
import type { MeshHitEvent } from './three-js-scene.model';

@Injectable()
export class RaycastService {
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private scene: THREE.Scene | null = null;
  private camera: THREE.Camera | null = null;
  private canvas: HTMLCanvasElement | null = null;

  initRaycaster(scene: THREE.Scene, camera: THREE.Camera, canvas: HTMLCanvasElement): void {
    this.scene = scene;
    this.camera = camera;
    this.canvas = canvas;
  }

  performRaycast(event: PointerEvent): MeshHitEvent | null {
    if (!this.scene || !this.camera || !this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    if (intersects.length === 0) return null;
    const hit = intersects[0];
    return { meshName: hit.object.name, userData: hit.object.userData as Record<string, unknown>, intersection: hit };
  }
}
