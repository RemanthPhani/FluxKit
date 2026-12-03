import type { ThreeJsSceneConfig } from '../../modules/engine/three-js-scene';

/**
 * Three.js scene configuration for the car assembly studio.
 */
export const CAR_VIEWER_SCENE_CONFIG: ThreeJsSceneConfig = {
  cameraPosition: { x: 4.5, y: 4.4, z: 7.3 },
  cameraTarget: { x: 0, y: 0.5, z: 0 },
  fov: 42,
  enableShadows: true,
  fog: { color: '#12041d', near: 16, far: 34 },
  transparentBackground: true,
  environment: { intensity: 1.0 },
  orbitLimits: { minDistance: 2.5, maxDistance: 16 },
  lighting: {
    ambientIntensity: 0.35,
    directionalIntensity: 1.6,
    directionalPosition: { x: 5, y: 10, z: 7 },
  },
};
