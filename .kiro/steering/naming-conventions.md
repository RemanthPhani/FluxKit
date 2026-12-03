# FluxKit — Naming Conventions

## TypeScript / JavaScript (all contexts)

| Thing | Convention | Example |
|---|---|---|
| Variables and functions | `camelCase` | `loadPlayerModel`, `carPartsList` |
| Constants | `SCREAMING_SNAKE_CASE` | `MAX_ZOMBIES`, `DEFAULT_SCENE_FOG_DENSITY` |
| Classes and interfaces | `PascalCase` | `ZombieController`, `CarPartConfig` |
| Interfaces | `PascalCase`, no `I` prefix | `PlayerState`, `IngredientItem` |
| Type aliases | `PascalCase` | `SceneEventType`, `AnimationName` |
| Enums | `PascalCase` for enum, `SCREAMING_SNAKE` for members | `enum ZombieState { IDLE, RUNNING, SCREAMING }` |
| Private class members | `camelCase` with no underscore prefix (use `private` keyword) | `private sceneManager: SceneManager` |

## Angular

| Thing | Convention | Example |
|---|---|---|
| Component class | `PascalCase` + `Component` suffix | `ManRunningComponent` |
| Component selector | `kebab-case` with `fk-` prefix | `fk-man-running`, `fk-car-part-selector` |
| Module class | `PascalCase` + `Module` suffix | `DragAndDropModule`, `ShootingModule` |
| Service class | `PascalCase` + `Service` suffix | `SceneManagerService`, `IngredientService` |
| Guard class | `PascalCase` + `Guard` suffix | `AuthGuard` |
| Pipe class | `PascalCase` + `Pipe` suffix | `QuantityFormatPipe` |
| Directive class | `PascalCase` + `Directive` suffix | `ThreeJsCanvasDirective` |
| Input/Output properties | `camelCase` | `@Input() isActive`, `@Output() partSelected` |
| Template variables | `camelCase` with `#` | `#zombieCanvas`, `#carViewer` |
| Component files | `kebab-case.component.ts` | `man-running.component.ts` |
| Module files | `kebab-case.module.ts` | `shooting.module.ts` |
| Service files | `kebab-case.service.ts` | `scene-manager.service.ts` |
| Style files | `kebab-case.component.scss` | `drag-and-drop.component.scss` |
| Test files | `kebab-case.component.spec.ts` | `zombie-running.component.spec.ts` |

## Node.js / Express (Backend)

| Thing | Convention | Example |
|---|---|---|
| Route files | `kebab-case.routes.ts` | `car-config.routes.ts`, `player.routes.ts` |
| Controller files | `kebab-case.controller.ts` | `car-config.controller.ts` |
| Service files | `kebab-case.service.ts` | `recipe.service.ts` |
| Repository files | `kebab-case.repository.ts` | `ingredient.repository.ts` |
| Model/interface files | `kebab-case.model.ts` | `zombie.model.ts` |
| Middleware files | `kebab-case.middleware.ts` | `auth.middleware.ts` |
| Environment variables | `SCREAMING_SNAKE_CASE` | `PORT`, `DB_PATH`, `UNITY_BUILD_DIR` |

## Folders

| Context | Convention | Example |
|---|---|---|
| All folders | `kebab-case` | `man-running/`, `car-part-selector/`, `three-js-scene/` |
| Feature folders | `kebab-case` matching the route/use case | `learning-game/`, `car-configurator/` |
| Module folders | `kebab-case` matching the behavior | `zombie-screaming/`, `drag-and-drop/` |

## Three.js / Unity

| Thing | Convention | Example |
|---|---|---|
| Three.js scene classes | `PascalCase` + `Scene` suffix | `LearningGameScene`, `CarViewerScene` |
| Three.js object variables | `camelCase` | `playerMesh`, `skyboxGeometry` |
| Unity bridge message names | `PascalCase` strings | `"OnZombieKilled"`, `"OnLevelComplete"` |
| 3D model files | `kebab-case` matching the entity | `zombie-idle.glb`, `car-body-sport.gltf` |
| Audio files | `kebab-case` with type suffix | `zombie-scream-01.mp3`, `bg-music-level1.ogg` |
| Video files | `kebab-case` | `intro-cutscene.mp4`, `cooking-tutorial.mp4` |

## CSS / SCSS

| Thing | Convention | Example |
|---|---|---|
| CSS classes | `kebab-case` with `fk-` prefix for custom classes | `.fk-hud-overlay`, `.fk-ingredient-card` |
| SCSS variables | `kebab-case` with `$` | `$primary-color`, `$hud-z-index` |
| SCSS mixins | `kebab-case` | `@mixin respond-to-mobile` |
| Bootstrap overrides | Keep Bootstrap class names; override in `styles/components/` | — |
