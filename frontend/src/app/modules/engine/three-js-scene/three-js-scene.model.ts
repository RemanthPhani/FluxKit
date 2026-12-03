import type * as THREE from 'three';

export interface ThreeJsSceneConfig {
  cameraPosition?: { x: number; y: number; z: number };
  enableShadows?: boolean;
  fog?: { color: string; near: number; far: number } | null;
  background?: string;
  transparentBackground?: boolean;
  environment?: { intensity: number };
  orbitLimits?: { minDistance: number; maxDistance: number };
  fov?: number;
  cameraTarget?: { x: number; y: number; z: number };
  lighting?: {
    ambientIntensity?: number;
    directionalIntensity?: number;
    directionalPosition?: { x: number; y: number; z: number };
  };
}

export type FrameCallback = (deltaSeconds: number) => void;

export interface LightingConfig {
  ambientIntensity?: number;
  directionalIntensity?: number;
  directionalPosition?: { x: number; y: number; z: number };
}

export interface MeshHitEvent {
  meshName: string;
  userData: Record<string, unknown>;
  intersection: THREE.Intersection;
}
