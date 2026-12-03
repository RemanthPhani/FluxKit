import { Injectable } from '@angular/core';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const LOAD_TIMEOUT_MS = 15_000;

/**
 * ModelCacheService
 *
 * Singleton service that loads and caches Three.js Object3D models by URL.
 * Requirements: 16.3, 16.8
 */
@Injectable({ providedIn: 'root' })
export class ModelCacheService {
  private readonly cache = new Map<string, THREE.Object3D>();
  private readonly inFlight = new Map<string, Promise<THREE.Object3D>>();

  loadModel(url: string): Promise<THREE.Object3D> {
    const cached = this.cache.get(url);
    if (cached !== undefined) return Promise.resolve(cached);

    const existing = this.inFlight.get(url);
    if (existing !== undefined) return existing;

    let resolveFn!: (value: THREE.Object3D) => void;
    let rejectFn!: (reason?: unknown) => void;

    const promise = new Promise<THREE.Object3D>((resolve, reject) => {
      resolveFn = resolve;
      rejectFn = reject;
    });

    this.inFlight.set(url, promise);

    const loader = new GLTFLoader();

    const timeoutId = setTimeout(() => {
      this.inFlight.delete(url);
      rejectFn(new Error(`ModelCacheService: loading "${url}" timed out after ${LOAD_TIMEOUT_MS / 1_000} seconds.`));
    }, LOAD_TIMEOUT_MS);

    loader.load(
      url,
      (gltf) => {
        clearTimeout(timeoutId);
        const model: THREE.Object3D = gltf.scene;
        this.cache.set(url, model);
        this.inFlight.delete(url);
        resolveFn(model);
      },
      undefined,
      (err: unknown) => {
        clearTimeout(timeoutId);
        this.inFlight.delete(url);
        rejectFn(err instanceof Error ? err : new Error(`ModelCacheService: failed to load "${url}".`));
      },
    );

    return promise;
  }

  clearCache(): void {
    this.cache.clear();
    this.inFlight.clear();
  }
}
