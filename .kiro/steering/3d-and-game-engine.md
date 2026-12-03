# FluxKit — 3D & Game Engine Guidelines

## Overview

FluxKit uses two 3D technologies with distinct roles:

- **Three.js** — UI-integrated 3D scenes (car configurator, lightweight interactive environments). Lives fully within Angular's component lifecycle.
- **Unity WebGL** — Complex game scenes (zombie shooter levels, physics-heavy gameplay). Exported as a WebGL build and embedded via an Angular bridge.

---

## Three.js Guidelines

### Scene Wrapper Module (`modules/engine/three-js-scene/`)

All Three.js scenes are created through the `ThreeJsSceneComponent`. Never instantiate `THREE.WebGLRenderer` outside this module.

#### Lifecycle Rules

- Create renderer, scene, and camera in `ngOnInit` or after `AfterViewInit`.
- Start the animation loop inside `ngAfterViewInit` after the canvas element is available.
- **Destroy everything on `ngOnDestroy`**: call `renderer.dispose()`, dispose all geometries and materials, cancel animation frames.

```ts
ngOnDestroy(): void {
  cancelAnimationFrame(this.animationFrameId);
  this.renderer.dispose();
  this.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach(m => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}
```

#### Model Loading

- Load `.glb` / `.gltf` files using `GLTFLoader`. Always show a loading indicator before the load completes.
- Store loaded models as class properties. Never reload a model that is already in memory — use a `ModelCacheService` in `core/services/`.
- Model file paths are resolved from `resources/3d-models/` via a base URL in environment config.

#### Lighting

- Define a standard lighting setup (ambient + directional) in `ThreeJsSceneComponent`. Child modules override via `@Input()` config.
- Shadow maps only enabled when use case requires them (car configurator: yes; learning game: selectively).

#### Interaction (Raycasting)

- Raycasting for clickable 3D objects is handled in a dedicated `RaycastService` within `modules/engine/three-js-scene/`.
- Emit Angular `@Output()` events when a mesh is hit. Do not handle UI state changes inside the Three.js loop.

#### Camera Controls

- Use Three.js `OrbitControls` for configurator views.
- Write custom camera animation for game views. Never let OrbitControls run in a game context.

---

## Unity WebGL Guidelines

### Unity Bridge Module (`modules/engine/unity-bridge/`)

The `UnityBridgeComponent` embeds a Unity WebGL build inside an `<iframe>` or directly via the Unity WebGL loader script. The Angular app communicates with Unity through `SendMessage` and receives messages via Unity calling `window.dispatchEvent`.

### Embedding a Unity Build

1. Place the exported Unity WebGL build in `resources/unity-builds/<scene-name>/`.
2. Configure the build path in `environment.ts`, not hardcoded.
3. The `UnityBridgeComponent` dynamically loads the Unity loader script.

### Communication Protocol

**Angular → Unity** (call a Unity method):
```ts
// unity-bridge.service.ts
sendToUnity(gameObjectName: string, methodName: string, value: string): void {
  (window as any).unityInstance?.SendMessage(gameObjectName, methodName, value);
}
```

**Unity → Angular** (Unity calls a global JS function):
```ts
// In Unity C#: Application.ExternalCall("onUnityEvent", "OnZombieKilled:5");
// In Angular, listen in unity-bridge.service.ts:
(window as any)['onUnityEvent'] = (data: string) => {
  const [eventName, payload] = data.split(':');
  this.eventBus.emit(eventName, payload);
};
```

- Message names use `PascalCase` strings: `"OnZombieKilled"`, `"OnLevelComplete"`, `"OnPlayerDied"`.
- Always remove the global `window` function in `ngOnDestroy` to prevent memory leaks.

### Unity Build Versioning

- Each Unity scene is versioned in its folder name: `resources/unity-builds/zombie-level-01-v2/`.
- The active version is configured in `environment.ts`. Switching versions does not require a code change.

---

## 3D Asset Standards

### Model Files

- Format: `.glb` (binary GLTF) preferred. Use `.gltf` only if textures must be referenced separately.
- Polygon budget per model: characters ≤ 15,000 triangles; vehicles ≤ 30,000 triangles; environments ≤ 50,000 triangles per LOD level.
- All models must be Y-up, forward Z-negative (Three.js default).
- Origin point: at the center of the base for characters; at the center of the vehicle for cars.

### Textures

- Use `.webp` for all diffuse/albedo textures. Fallback `.png` for transparency-critical textures.
- Max texture resolution: 2048×2048. Use 512×512 for small props.
- PBR workflow: Metalness/Roughness (not Specular/Glossiness).

### Audio Files

- Background music: `.ogg` (smaller; falls back to `.mp3`).
- Sound effects: `.mp3` for maximum compatibility.
- Mono for positional (3D spatialized) sounds; stereo for music and UI sounds.
- Normalize all audio to -3 dB peak.

---

## Performance Targets

| Context | FPS Target | Notes |
|---|---|---|
| Car configurator | 60 fps | Desktop; 30 fps acceptable on mobile |
| Recipe ingredient view | 60 fps | Simple scene, no shadows required || Learning game (Three.js) | 60 fps | Use LOD for environments |
| Unity game scenes | 60 fps desktop / 30 fps mobile | Managed by Unity build settings |
