/**
 * Angular environment configuration.
 *
 * Values here configure runtime-variable behaviour that must not be hardcoded
 * in TypeScript source files. Switch the active Unity build version or model
 * base URL by editing this file — no component or service changes are needed.
 *
 * Requirements: 16.1, 16.6 (unity build path), architecture 3D-and-game-engine rules.
 */
export const environment = {
  production: false,

  /**
   * Base path to the active Unity WebGL build folder.
   * The build folder must contain:
   *   Build/<buildName>.loader.js
   *   Build/<buildName>.data
   *   Build/<buildName>.framework.js
   *   Build/<buildName>.wasm
   *   StreamingAssets/  (if present)
   *
   * Update this path when deploying a new Unity build version.
   * Example: '/assets/unity-builds/antivirus-quest-v2'
   */
  unityBuildPath: '/assets/unity-builds/antivirus-quest-v1',

  /**
   * Base URL for all 3D model files (Requirement 16.1, 16.7).
   * All model filenames are resolved relative to this URL.
   * Must not be empty — required before any Three.js scene can load a model.
   */
  modelBaseUrl: '/assets/3d-models',

  /**
   * Fully resolved URL for the primary vehicle GLB model loaded by the
   * car configurator on startup (Requirement 16.2, 16.7).
   * In production, replace with the versioned asset path served from the CDN.
   * The actual `.glb` file lives in `resources/3d-models/vehicles/` and is
   * served via `/assets/` by the Angular CLI asset pipeline.
   */
  vehicleModelUrl: '/assets/3d-models/vehicles/car-body-sport.glb',
};
