import { Injectable } from '@angular/core';
import * as THREE from 'three';
import type { LightingConfig } from './three-js-scene.model';

/**
 * ThreeJsSceneService
 *
 * Provides a scene-level API for child directives and feature components.
 * Requirements: 10.3, 12.3
 */
@Injectable()
export class ThreeJsSceneService {
  private scene: THREE.Scene | null = null;

  setScene(scene: THREE.Scene): void { this.scene = scene; }

  addObject(obj: THREE.Object3D): void { this.scene?.add(obj); }
  removeObject(obj: THREE.Object3D): void { this.scene?.remove(obj); }

  updateMaterial(meshName: string, color: string): void {
    if (!this.scene) return;
    const obj = this.scene.getObjectByName(meshName);
    if (!(obj instanceof THREE.Mesh)) return;
    const materials: THREE.Material[] = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const material of materials) {
      const colored = material as THREE.MeshStandardMaterial;
      if (colored.color !== undefined) {
        colored.color.set(color);
        material.needsUpdate = true;
      }
    }
  }

  setLighting(config: LightingConfig): void {
    if (!this.scene) return;
    this.scene.traverse((obj) => {
      if (config.ambientIntensity !== undefined && obj instanceof THREE.AmbientLight) {
        obj.intensity = config.ambientIntensity;
      }
      if (obj instanceof THREE.DirectionalLight) {
        if (config.directionalIntensity !== undefined) obj.intensity = config.directionalIntensity;
        if (config.directionalPosition !== undefined) {
          obj.position.set(config.directionalPosition.x, config.directionalPosition.y, config.directionalPosition.z);
        }
      }
    });
  }
}
