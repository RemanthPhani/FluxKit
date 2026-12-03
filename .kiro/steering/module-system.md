# FluxKit — Module System

## What a Module Is

A module is a self-contained, independently testable unit of functionality. Each module encapsulates one discrete behavior or interaction — nothing more. Modules do not know about use cases; they just expose a clean component or service API.

Examples of correct module scope:
- `man-running` — handles the animation loop, input bindings, and mesh transitions for a running character.
- `drag-and-drop` — handles pointer events, element cloning, drop-zone detection, and emits events on drop.
- `zombie-screaming` — plays the scream animation, triggers the audio cue, and emits a `screamComplete` event.
- `shooting` — handles aim, fire input, raycasting, hit detection, and emits hit/miss events.

## Module Folder Structure

Every module folder must follow this layout:

```
modules/
└── <group>/
    └── <module-name>/
        ├── <module-name>.component.ts       # The Angular component (if UI)
        ├── <module-name>.component.html     # Template
        ├── <module-name>.component.scss     # Styles
        ├── <module-name>.module.ts          # NgModule declaration and exports
        ├── <module-name>.service.ts         # Module-local logic service (if needed)
        ├── <module-name>.model.ts           # TypeScript interfaces for this module
        ├── <module-name>.component.spec.ts  # Unit tests
        └── index.ts                         # Public API — only export what consumers need
```

## The `index.ts` Rule

Every module must have an `index.ts` that is the single export surface. Consumers import from the index, never from internal files.

```ts
// modules/character/man-running/index.ts
export { ManRunningModule } from './man-running.module';
export { ManRunningComponent } from './man-running.component';
export type { ManRunningConfig } from './man-running.model';
```

## Module Communication

Modules communicate **only through inputs, outputs, and shared services**. Never:
- Import a module directly into another module's component.
- Use direct DOM manipulation to coordinate modules.
- Share mutable state via global variables.

Preferred patterns:
1. `@Input()` / `@Output()` for parent-child communication.
2. A feature-level service (in `features/`) that acts as a mediator between modules on the same screen.
3. Angular's EventBus pattern via a `core/services/event-bus.service.ts` for cross-feature events.

## Module Categories

| Group | Folder | What goes here |
|---|---|---|
| `character` | `modules/character/` | All character animation and movement modules |
| `combat` | `modules/combat/` | Shooting, melee, hit effects |
| `interaction` | `modules/interaction/` | Drag-drop, selectors, pickers |
| `engine` | `modules/engine/` | Three.js scene wrapper, Unity WebGL bridge |
| `ui` | `modules/ui/` | HUD, loader, overlays, notifications |

## Feature Composition Example

A feature like `learning-game` composes modules like this:

```ts
// features/learning-game/learning-game.component.ts
@Component({
  selector: 'fk-learning-game',
  template: `
    <fk-three-js-scene [config]="sceneConfig">
      <fk-man-running [speed]="playerSpeed" (positionChanged)="onPlayerMove($event)" />
      <fk-zombie-running *ngFor="let z of zombies" [zombieData]="z" />
      <fk-shooting (hit)="onZombieHit($event)" />
      <fk-hud [score]="score" [health]="health" />
    </fk-three-js-scene>
  `
})
export class LearningGameComponent { ... }
```

Each module is unaware of the others. The feature component wires them together.

## Adding a New Module

1. Create the folder under the appropriate group in `modules/`.
2. Use Angular CLI: `ng generate module modules/<group>/<name> --route` (if routed) or without `--route` for non-routed.
3. Add the full folder structure listed above.
4. Write the `index.ts` before wiring it into any feature.
5. Write at least one unit test before marking the module as ready.
