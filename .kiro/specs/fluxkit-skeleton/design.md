# Design Document

## Overview

FluxKit Skeleton is a configuration-driven, multi-platform web application template. A single Angular 17+ / Node.js codebase activates one of two complete website experiences — the **Learning Game Platform** or the **Vehicle Design & Order Platform** — by editing a single JSON file with zero TypeScript source changes.

Three core mechanisms drive this design:

1. **Bootstrap-time platform selection.** An Angular `APP_INITIALIZER` reads `platform.config.json` before any route renders. It validates `platformType` against a developer-editable `PLATFORM_REGISTRY`, then configures routing guards so each platform's routes are exclusively accessible. Invalid or missing config renders a startup failure screen and halts routing.

2. **Server-side configuration loading.** Course content (learning) and vehicle parts (vehicle) live in developer-managed JSON files the Express backend reads at startup. The frontend receives this data through REST API calls, never imports it directly, so new courses or vehicle configurations are added without touching TypeScript.

3. **Pluggable game format registry.** An Angular-side `GAME_FORMAT_REGISTRY` maps string identifiers to `GameFormat` component types. `GameFormatLauncherComponent` dynamically instantiates the correct format using `ViewContainerRef.createComponent`. Adding a new game format requires no changes to the core learning platform or any existing format.

Both platform types share: a common Angular application shell, a unified open-access authentication system (name/email login, session-token auth), common engine modules (Three.js scene, Unity WebGL bridge), common UI modules (HUD, loader), and a single in-memory data store backed by JavaScript `Map` collections.

---

## Architecture

### System Overview

```mermaid
graph TB
    subgraph "Developer Config Files"
        PC["platform.config.json\n(platformType, siteName)"]
        CC["courses/*.json\n(courseTitle, topics, gameFormat)"]
        VC["vehicle-parts.json\n(vehicleType, parts, styleTypes, colors)"]
    end

    subgraph "Frontend — Angular 17+"
        INIT["APP_INITIALIZER\nPlatformConfigService.load()"]
        ROUTES["PlatformGuard + AuthGuard\nRoute Activation"]

        subgraph "Views"
            AV["AuthView\n/login"]
            LV["LearningHomeView\n/courses"]
            LDV["LevelDetailsView\n/courses/:id/levels"]
            VSV["CarStudioView\n/car-studio"]
        end

        subgraph "Features"
            LGF["LearningGameFeature\n(composes modules)"]
            CCF["CarConfiguratorFeature\n(composes modules)"]
        end

        subgraph "Modules"
            ENG["engine/\nThreeJsScene  UnityBridge"]
            CHAR["character/\nManRunning  ZombieRunning  ZombieScreaming"]
            COMB["combat/\nShooting"]
            INTER["interaction/\nDragAndDrop  CarPartSelector"]
            UI["ui/\nHud  Loader"]
        end
    end

    subgraph "Backend — Node.js / Express"
        SRV["Express Server\n:3000"]
        MW["Middleware\nCORS  json  auth"]
        ROUT["Routes /api/v1/\n9 endpoint groups"]
        CTRL["Controllers\n(thin — req/res only)"]
        SVC["Services\n(business logic)"]
        REPO["Repositories\n(data access)"]
        DB[("In-Memory Maps\nusers sessions\nlearnerProgress\nvehicleDesigns orders")]
        SEED["seed.ts\n(dev data)"]
        CLOAD["Config Loaders\nCourseLoader  VehicleConfigLoader"]
    end

    PC -->|"fetch /assets/config/platform.config.json"| INIT
    INIT --> ROUTES --> LV & LDV & VSV & AV
    LV --> LGF
    LDV --> LGF
    VSV --> CCF
    LGF --> ENG & CHAR & COMB & UI
    CCF --> ENG & INTER & UI

    SRV --> MW --> ROUT --> CTRL --> SVC --> REPO --> DB
    SEED --> DB
    CC --> CLOAD --> SVC
    VC --> CLOAD --> SVC
    CCF & LGF -->|"HTTP REST /api/v1/"| SRV
```

### Bootstrap Sequence

```mermaid
sequenceDiagram
    participant Browser
    participant main as main.ts
    participant AppInit as APP_INITIALIZER
    participant PCS as PlatformConfigService
    participant Router as Angular Router
    participant Title as Title Service

    Browser->>main: Load index.html → bootstrap Angular
    main->>AppInit: Run all APP_INITIALIZER tokens
    AppInit->>PCS: load() — fetch /assets/config/platform.config.json
    PCS-->>PCS: Validate platformType against PLATFORM_REGISTRY
    PCS-->>PCS: Validate siteName (1–100 chars)

    alt Config valid
        PCS-->>AppInit: resolve()
        AppInit->>Title: setTitle(siteName)
        AppInit->>Router: Routes activate via PlatformGuard
        Router-->>Browser: Redirect unauthenticated → /login
    else Config invalid or absent
        PCS-->>AppInit: set configError signal
        AppInit-->>Browser: AppComponent renders StartupFailureComponent\n(router-outlet replaced)
    end
```

### Config-Driven Platform Selection

**Frontend mechanism:** `PlatformConfigService` is provided in root and loaded before any route is activated. `AppComponent` reads a `configError` signal: if set, it renders `StartupFailureComponent` in place of `<router-outlet>`. All platform-specific routes are registered in `app.routes.ts` but wrapped in `platformGuard(type)` — a functional guard that reads the loaded `platformType` and redirects to the not-found view on mismatch. This means direct navigation to a cross-platform URL always renders the not-found view.

```ts
// core/services/platform-config.service.ts (outline)
@Injectable({ providedIn: 'root' })
export class PlatformConfigService {
  readonly configError = signal<string | null>(null);
  private config!: PlatformConfig;

  load(): Promise<void> {
    return fetch('/assets/config/platform.config.json')
      .then(r => r.json() as Promise<unknown>)
      .then(raw => {
        const result = validatePlatformConfig(raw); // throws on failure
        if (!(result.platformType in PLATFORM_REGISTRY)) {
          throw new Error(`Unknown platformType "${result.platformType}". Valid: ${Object.keys(PLATFORM_REGISTRY).join(', ')}`);
        }
        this.config = result;
      })
      .catch(err => {
        this.configError.set(err.message);
      });
  }

  get platformType(): string { return this.config.platformType; }
  get siteName(): string { return this.config.siteName; }
}
```

**Backend mechanism:** The Express server reads `PLATFORM_TYPE` from the environment (or falls back to the same `platform.config.json`) at startup, but it loads **all** config files regardless — `CourseLoader` and `VehicleConfigLoader` run independently. The API endpoints for each platform type are always registered. The frontend simply calls only the endpoints relevant to its platform type.

### Backend Startup Sequence

```mermaid
sequenceDiagram
    participant index as index.ts
    participant env as dotenv / .env
    participant CL as CourseLoader
    participant VL as VehicleConfigLoader
    participant Seed as seed.ts
    participant DB as In-Memory Maps
    participant App as Express app

    index->>env: Load .env (PORT, COURSES_CONFIG_DIR, VEHICLE_CONFIG_PATH, etc.)
    index->>CL: loadAll(COURSES_CONFIG_DIR) — read & validate each *.json
    CL-->>index: courseMap: Map<courseId, Course> (bad files logged + skipped)
    index->>VL: load(VEHICLE_CONFIG_PATH) — read & validate vehicle config
    VL-->>index: VehiclePartsConfig (startup halt on failure)
    index->>Seed: run(DB) — populate dev records
    Seed->>DB: insert users, learnerProgress, vehicleDesigns
    index->>App: register middleware + routes, listen on PORT
```

### Backend API Endpoints

All endpoints are under `/api/v1/`. Protected endpoints require `Authorization: Bearer <token>` with a valid, non-invalidated session in the in-memory store.

| Method | Path | Auth | Controller | Description |
|---|---|---|---|---|
| `POST` | `/api/v1/auth/login` | Public | `authController.login` | Log in (find or create user), receive session token |
| `POST` | `/api/v1/auth/logout` | Protected | `authController.logout` | Invalidate session token |
| `GET` | `/api/v1/progress/:courseId` | Protected | `progressController.get` | Retrieve learner progress for course |
| `PATCH` | `/api/v1/progress/:courseId/levels/:levelIndex` | Protected | `progressController.updateLevel` | Mark level completed or available |
| `GET` | `/api/v1/designs` | Protected | `designController.getForUser` | Get current user's saved vehicle design |
| `PUT` | `/api/v1/designs/:id` | Protected | `designController.save` | Create or overwrite saved design |
| `POST` | `/api/v1/orders` | Protected | `orderController.create` | Submit manufacturing order |
| `GET` | `/api/v1/orders` | Protected | `orderController.getAll` | Retrieve all orders (manufacturing tooling) |

**Middleware stack order:** `cors(originsFromEnv)` → `express.json()` → route handlers (auth routes are public; all others pass through `authMiddleware` before the controller).

**CORS:** `ALLOWED_ORIGINS` env var contains a comma-separated list of allowed origins. If absent or empty, the CORS middleware rejects all cross-origin requests.

### Extensibility Patterns

#### Adding a New Platform Type

1. Create a feature component in `features/<platform-name>/` implementing the platform's UI.
2. Add a view in `views/<platform-name>/` that hosts the feature component.
3. Add the route entry in `app.routes.ts` wrapped in `platformGuard('<platform-name>')`.
4. Register the new identifier in `PLATFORM_REGISTRY` (`core/platform-registry.ts`).
5. Set `"platformType": "<platform-name>"` in `platform.config.json`.

No changes to `LearningGameFeature`, `CarConfiguratorFeature`, `AuthSystem`, or `PlatformConfigService` are required.

#### Adding a New Game Format

1. Create an Angular component that implements the `GameFormat` interface (see Components section).
2. Register it in `GAME_FORMAT_REGISTRY` with a unique identifier matching `[a-zA-Z0-9-]{1,50}`.
3. Use the identifier as `gameFormat` in a `Course_Configuration` JSON file.

No changes to `AntivirusQuestComponent`, `GameFormatLauncherComponent`, or the learning platform are required.

#### Swapping or Adding 3D Models

1. Place the `.glb` or `.gltf` file in `resources/3d-models/`.
2. Reference the filename (without base path) in `Platform_Configuration` or `Vehicle_Parts_Configuration`.
3. `MODEL_BASE_URL` from the environment resolves the full URL at runtime.

`ModelCacheService` deduplicates fetches: the same resolved URL is loaded at most once per browser session.

---

## Components and Interfaces

### Frontend Module Breakdown

#### `modules/engine/three-js-scene/`

The Three.js rendering container. All `THREE.WebGLRenderer` instances are created here and nowhere else.

| File | Responsibility |
|---|---|
| `three-js-scene.component.ts` | Hosts `<canvas role="img" [attr.aria-label]="sceneLabel">`; creates renderer, camera, scene; runs animation loop via `requestAnimationFrame`; disposes all resources on `ngOnDestroy` |
| `three-js-scene.service.ts` | Scene-level API: `addObject()`, `removeObject()`, `updateMaterial()`, `setLighting()` |
| `raycast.service.ts` | Wraps `THREE.Raycaster`; on pointer events, emits `meshHit: MeshHitEvent` with the first intersected mesh name and user-data payload |
| `three-js-scene.model.ts` | `ThreeJsSceneConfig` (lighting, shadows, fog, camera position), `MeshHitEvent` |
| `index.ts` | Exports `ThreeJsSceneComponent`, type `ThreeJsSceneConfig`, type `MeshHitEvent` |

Disposal contract (enforced in `ngOnDestroy`):

```ts
ngOnDestroy(): void {
  cancelAnimationFrame(this.animationFrameId);
  this.renderer.dispose();
  this.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      (Array.isArray(obj.material) ? obj.material : [obj.material])
        .forEach((m: THREE.Material) => m.dispose());
    }
  });
}
```

#### `modules/engine/unity-bridge/`

Embeds a Unity WebGL build and exposes a bidirectional message channel.

| File | Responsibility |
|---|---|
| `unity-bridge.component.ts` | Dynamically loads Unity loader script; renders `<canvas id="unity-canvas">`; includes a visually-hidden `<span>` for screen readers with the scene description |
| `unity-bridge.service.ts` | Registers `window.onUnityEvent`; dispatches received messages via `EventBusService`; exposes `sendToUnity(gameObject, method, payload)` |
| `unity-bridge.model.ts` | `UnityBridgeConfig` (buildPath, canvasId), `UnityMessage` |
| `index.ts` | Exports `UnityBridgeComponent`, `UnityBridgeService`, type `UnityBridgeConfig` |

The global `window.onUnityEvent` handler is **removed** in `ngOnDestroy` to prevent memory leaks across route navigations.

#### `modules/character/man-running/`

Handles the animation loop, keyboard input bindings (WASD / arrows), and mesh transitions for the player character in Three.js contexts. Exports `ManRunningComponent` and type `ManRunningConfig`.

#### `modules/character/zombie-running/`

Renders a zombie character with walk/run animation. Accepts `@Input() zombieData: ZombieData` (position, type, health). Exports `ZombieRunningComponent`.

#### `modules/character/zombie-screaming/`

Triggers scream animation and audio cue on a zombie instance. Emits `@Output() screamComplete: EventEmitter<void>`. Exports `ZombieScreamingComponent`.

#### `modules/combat/shooting/`

Handles aim, fire input (mouse click / spacebar), raycasting for hit detection, and fire-rate gating. Emits `@Output() hit: HitEvent` and `@Output() miss`. Fire-rate is enforced by `@Input() fireRateMs: number` (minimum interval between shots). Exports `ShootingComponent`.

#### `modules/interaction/drag-and-drop/`

| Export | Purpose |
|---|---|
| `DraggableDirective` | Marks an element as draggable; emits `@Output() dragStart: DragPayload` on drag begin |
| `DropZoneDirective` | Marks a DOM element as a valid drop target for a named type; emits `@Output() dropped: DragPayload` on successful drop |
| `DragAndDropService` | Tracks the active drag payload; coordinates highlight/reject state across directives |
| `DragAndDropModule` | NgModule grouping both directives for use in feature lazy-loaded bundles |

#### `modules/interaction/car-part-selector/`

Renders the full parts panel from a `@Input() vehicleConfig: VehicleConfig`. Emits `@Output() styleSelected: StyleSelectionEvent` and `@Output() colorSelected: ColorSelectionEvent`. Internally composed of one `fk-part-section` per part, with style-type items (each `fkDraggable`) and color swatches. Exports `CarPartSelectorComponent`.

#### `modules/ui/hud/`

Overlay HUD displaying player health, key count, and score. Accepts `@Input() health: number`, `@Input() maxHealth: number`, `@Input() keyCount: number`, `@Input() totalKeys: number`, `@Input() score: number`. Uses `OnPush` change detection. Exports `HudComponent`.

#### `modules/ui/loader/`

Full-panel loading indicator, shown during 3D model loading and scene initialisation. Accepts `@Input() message: string`. Exports `LoaderComponent`.

---

### Feature Components

#### `features/learning-game/`

```
features/learning-game/
├── learning-game-home.component.ts     # Course grid + Halloween theme host
├── level-details.component.ts          # Level list with status and launch control
├── game-format-launcher.component.ts   # Resolves + instantiates Game Format dynamically
└── learning-game.service.ts            # Fetches course list + learner progress from API
```

**`LearningGameHomeComponent`** renders a responsive Bootstrap grid of `CoursePanelComponent` cards (one per course). Applies the Halloween theme via the `fk-halloween-theme` CSS class defined in `styles/themes/halloween.scss`. Fetches the course list from `GET /api/v1/courses` (a backend endpoint that serves loaded course metadata) via `LearningGameService`. Handles the zero-valid-courses state with a placeholder message.

**`LevelDetailsComponent`** shows each Level's title and a status chip (`locked` / `available` / `completed`). Locked levels have a disabled button with a lock icon. Available and completed levels have an active launch button. On first visit, it calls `GET /api/v1/progress/:courseId`; if no progress record exists the backend creates one with level 0 `available`.

**`GameFormatLauncherComponent`** resolves the game format component type via `GameFormatSystemService.resolve(formatId)`, creates it via `ViewContainerRef.createComponent`, calls `instance.initialize(topicTitle, topicSummary, levelIndex)`, subscribes to `instance.levelComplete$`, and on completion calls `PATCH /api/v1/progress/:courseId/levels/:levelIndex` then navigates back to the Level_Details_Page.

#### `features/car-configurator/`

```
features/car-configurator/
├── car-configurator.component.ts       # Two-panel layout host
├── vehicle-design.service.ts           # Current design state (styleId + color per part)
└── car-configurator.service.ts         # API calls: load config, save design, place order
```

**`CarConfiguratorComponent`** implements the two-panel layout: `ThreeJsSceneComponent` left, `CarPartSelectorComponent` right (stacked below 992 px). It wires drag-drop events from the selector to the scene: a `DragAndDropService` drop event on a valid zone mesh calls `VehicleDesignService.applyStyle()`, which emits a new `DesignState` read by `ThreeJsSceneComponent` to update materials in real time. The reset button calls `VehicleDesignService.reset()`, restoring factory defaults. The save button calls `PUT /api/v1/designs/:id` and disables the place-order button while unsaved.

---

### View Components

| View | Path | Description |
|---|---|---|
| `AuthView` | `/login` | Single "Name or Email" input; redirects authenticated users to platform home |
| `LearningHomeView` | `/courses` | Thin wrapper around `LearningGameHomeComponent` |
| `LevelDetailsView` | `/courses/:courseId/levels` | Thin wrapper around `LevelDetailsComponent` |
| `CarStudioView` | `/car-studio` | Thin wrapper around `CarConfiguratorComponent` |
| `NotFoundView` | `**` | Rendered for unrecognised routes and cross-platform navigations |

Views contain no business logic. They extract route params via `ActivatedRoute` and pass them as `@Input()` to the feature component.

---

### Angular Routing Strategy

```ts
// app.routes.ts
export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./views/auth/auth.component').then(m => m.AuthComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      // — Learning Platform —
      {
        path: 'courses',
        canActivate: [platformGuard('learning-game')],
        loadComponent: () =>
          import('./views/learning-game/learning-home.component').then(m => m.LearningHomeComponent),
      },
      {
        path: 'courses/:courseId/levels',
        canActivate: [platformGuard('learning-game')],
        loadComponent: () =>
          import('./views/learning-game/level-details.component').then(m => m.LevelDetailsViewComponent),
      },
      // — Vehicle Platform —
      {
        path: 'car-studio',
        canActivate: [platformGuard('vehicle-platform')],
        loadComponent: () =>
          import('./views/car-studio/car-studio.component').then(m => m.CarStudioComponent),
      },
      // — Default redirect —
      { path: '', redirectTo: 'courses', pathMatch: 'full' },
    ],
  },
  {
    path: '**',
    loadComponent: () =>
      import('./views/not-found/not-found.component').then(m => m.NotFoundComponent),
  },
];
```

`authGuard` redirects to `/login` if `AuthService.hasToken()` is false. `platformGuard(type)` is a factory returning a functional guard that redirects to `**` (not-found) when `PlatformConfigService.platformType !== type`. All feature routes are lazy-loaded via `loadComponent`.

---

### Configuration Schemas

#### Platform Configuration (`/assets/config/platform.config.json`)

```json
{
  "platformType": "learning-game",
  "siteName": "FluxKit Academy"
}
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| `platformType` | `string` | Required; must match a key in `PLATFORM_REGISTRY` | Activates the named platform type |
| `siteName` | `string` | Required; 1–100 characters | Applied as the browser tab title on every page |

Absent file, missing field, empty `siteName`, `siteName` > 100 chars, or unrecognised `platformType` all halt application initialisation and render `StartupFailureComponent`.

#### Course Configuration (one file per course in `COURSES_CONFIG_DIR`)

The file name without extension is used as the `courseId` in progress API endpoints.

```json
{
  "courseTitle": "Introduction to Cybersecurity",
  "gameFormat": "antivirus-quest",
  "topics": [
    {
      "topicTitle": "What is a Virus?",
      "topicSummary": "A virus is malicious code that replicates itself across files."
    },
    {
      "topicTitle": "How Firewalls Work",
      "topicSummary": "A firewall filters network traffic using a set of rules."
    }
  ]
}
```

| Field | Type | Constraints |
|---|---|---|
| `courseTitle` | `string` | Required; 1–200 characters |
| `gameFormat` | `string` | Required; must match a `GAME_FORMAT_REGISTRY` key |
| `topics` | `Topic[]` | Required; 1–100 items; ordered array |
| `topics[n].topicTitle` | `string` | Required; 1–200 characters |
| `topics[n].topicSummary` | `string` | Optional (defaults `""`); up to 2000 characters |

Invalid JSON syntax or any missing required field causes the file to be skipped (logged, excluded from course list at startup).

#### Vehicle Parts Configuration (`VEHICLE_CONFIG_PATH`)

```json
{
  "vehicleType": "car",
  "parts": [
    {
      "partName": "Body",
      "styleTypes": [
        {
          "styleId": "sport",
          "styleName": "Sport",
          "colors": ["#FF0000", "#0000FF", "#FFFFFF"]
        },
        {
          "styleId": "classic",
          "styleName": "Classic",
          "colors": ["#000000", "#888888"]
        }
      ]
    }
  ]
}
```

| Field | Type | Constraints |
|---|---|---|
| `vehicleType` | `"car" \| "bike"` | Required; exactly one of these two values |
| `parts` | `Part[]` | Required; 1–20 items |
| `parts[n].partName` | `string` | Required; 1–50 characters |
| `parts[n].styleTypes` | `StyleType[]` | Required; 1–20 items |
| `parts[n].styleTypes[m].styleId` | `string` | Required; 1–50 characters; unique within the parent part's `styleTypes` array |
| `parts[n].styleTypes[m].styleName` | `string` | Required; 1–50 characters |
| `parts[n].styleTypes[m].colors` | `string[]` | Required; 1–20 items; each exactly 7 characters in `#RRGGBB` hex format |

Any schema violation — absent file, invalid JSON, wrong `vehicleType`, empty arrays, duplicate `styleId`, malformed hex color — halts server startup with a descriptive error message.

---

### Game Format System

#### `GameFormat` Interface

```ts
// features/learning-game/game-format.model.ts
import type { Observable } from 'rxjs';

/**
 * Contract every Game Format module must satisfy.
 * See docs/game-format-developer-guide.md for full implementation guidance.
 */
export interface GameFormat {
  /**
   * Called once per Level launch. Implementations start the game experience here.
   * @param topicTitle  Display title of the Level (from Course_Configuration)
   * @param topicSummary Source text for in-game content (words become Keys)
   * @param levelIndex  Zero-based position of this Level within its Course
   */
  initialize(topicTitle: string, topicSummary: string, levelIndex: number): void;

  /**
   * Emits exactly once when the player successfully completes the Level.
   * The Game Format System subscribes to this and updates learner progress.
   */
  readonly levelComplete$: Observable<void>;
}
```

#### Game Format Registry

```ts
// features/learning-game/game-format-registry.ts
import type { Type } from '@angular/core';
import type { GameFormat } from './game-format.model';
import { AntivirusQuestComponent } from './antivirus-quest/antivirus-quest.component';

/**
 * Developer-editable registry. Add new entries here to register new game formats.
 * Identifiers must match [a-zA-Z0-9-]{1,50}. Duplicate keys throw at startup.
 */
export const GAME_FORMAT_REGISTRY: Readonly<Record<string, Type<GameFormat>>> = {
  'antivirus-quest': AntivirusQuestComponent,
} as const;
```

`GameFormatSystemService.validate()` runs at service construction: iterates registry keys, checks for duplicate identifiers and invalid characters, and throws `Error` if violated — preventing application initialisation.

#### Dynamic Component Instantiation

```ts
// features/learning-game/game-format-launcher.component.ts (outline)
@Component({ selector: 'fk-game-format-launcher', standalone: true, template: '' })
export class GameFormatLauncherComponent implements OnInit {
  private vcr = inject(ViewContainerRef);
  private systemService = inject(GameFormatSystemService);
  private destroyRef = inject(DestroyRef);

  @Input({ required: true }) formatId!: string;
  @Input({ required: true }) topicTitle!: string;
  @Input({ required: true }) topicSummary!: string;
  @Input({ required: true }) levelIndex!: number;
  @Output() levelCompleted = new EventEmitter<void>();
  @Output() launchFailed = new EventEmitter<string>();

  ngOnInit(): void {
    try {
      const componentType = this.systemService.resolve(this.formatId);
      const ref = this.vcr.createComponent(componentType);
      const instance = ref.instance;
      instance.initialize(this.topicTitle, this.topicSummary, this.levelIndex);
      instance.levelComplete$
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.levelCompleted.emit());
    } catch (err) {
      this.launchFailed.emit((err as Error).message);
    }
  }
}
```

#### Duplicate-Key Guard

At `GameFormatSystemService` construction, before any launch:

```ts
private validateRegistry(): void {
  const keys = Object.keys(GAME_FORMAT_REGISTRY);
  const seen = new Set<string>();
  for (const key of keys) {
    if (seen.has(key)) throw new Error(`Duplicate Game Format identifier: "${key}"`);
    if (!/^[a-zA-Z0-9-]{1,50}$/.test(key)) throw new Error(`Invalid Game Format identifier: "${key}"`);
    seen.add(key);
  }
}
```

---

### Authentication System

#### Frontend

**`AuthService`** (`core/services/auth.service.ts`) — Provided in root. Stores session token in `localStorage`. Exposes:
- `login(identifier: string): Observable<void>` — calls `POST /api/v1/auth/login` with the name/email value; the backend finds or auto-creates the user, stores the returned token, and navigates to the platform home
- `logout(): Observable<void>` — calls `POST /api/v1/auth/logout`, clears localStorage token, navigates to `/login`
- `hasToken(): boolean` — returns `true` if a token string exists in `localStorage`
- `currentUser$: Signal<User | null>` — updated after successful login

**`AuthInterceptor`** (`core/interceptors/auth.interceptor.ts`) — Functional HTTP interceptor. Reads the stored token from `AuthService` and adds `Authorization: Bearer <token>` to every outgoing request.

**`authGuard`** (`core/guards/auth.guard.ts`) — Functional `CanActivateFn`. Returns `true` if `AuthService.hasToken()`, otherwise redirects to `/login`.

#### Backend

**`auth.middleware.ts`** — Reads `Authorization: Bearer <token>`, calls `sessionRepository.findById(token)`. If the session is not found or is invalidated, returns `401 { error: { code: "UNAUTHENTICATED", message: "..." } }`. Otherwise, attaches `req.userId: string` for downstream handlers.

**`AuthService` (backend)** — `login(identifier)`: finds user by identifier or auto-creates one; creates a session and returns the token. No password stored or checked. `logout(token)`: calls `sessionRepository.invalidate(token)`.

#### Auth Flow

```mermaid
sequenceDiagram
    participant Browser
    participant AuthSvc as AuthService
    participant API as /api/v1/auth/login
    participant UserRepo as UserRepository
    participant SessionRepo as SessionRepository

    Browser->>AuthSvc: login(identifier)
    AuthSvc->>API: POST { email: identifier }
    API->>UserRepo: findByEmail(identifier)
    UserRepo-->>API: User | undefined
    alt User not found
        API->>UserRepo: create({ email: identifier, displayName: identifier })
        UserRepo-->>API: new User
    end
    API->>SessionRepo: create(userId)
    SessionRepo-->>API: Session { id: token, userId }
    API-->>AuthSvc: 200 { data: { token, user } }
    AuthSvc->>Browser: Store token, navigate to home
```

---

### Antivirus Quest Integration

The `AntivirusQuestComponent` satisfies the `GameFormat` interface. It hosts the Unity WebGL build for all gameplay and acts as a thin Angular shell: computing pre-launch data, passing it to Unity, and listening for the level-complete signal.

#### Angular-Side Responsibilities

`AntivirusQuestService` (`features/learning-game/antivirus-quest/antivirus-quest.service.ts`) exposes pure-function helpers:

```ts
@Injectable({ providedIn: 'root' })
export class AntivirusQuestService {
  /**
   * Splits topicSummary on whitespace, clamps to [1, 50].
   * Implements requirement 7.4.
   */
  countKeys(topicSummary: string): number {
    const words = topicSummary.trim().split(/\s+/).filter(w => w.length > 0);
    return Math.max(1, Math.min(50, words.length));
  }

  /**
   * Returns the environment index for a given level using modulo cycling.
   * Implements requirement 9.1.
   */
  getEnvironmentIndex(levelIndex: number): number {
    return levelIndex % 5;
  }

  /**
   * Returns the ordered word array from topicSummary (up to 50 words).
   * Used both for key count and to send canonical word order to Unity.
   */
  extractKeys(topicSummary: string): readonly string[] {
    return topicSummary.trim().split(/\s+/).filter(w => w.length > 0).slice(0, 50);
  }

  /**
   * Returns true iff the submission array matches the canonical word sequence.
   * Implements requirement 7.10.
   */
  validateKeyArrangement(submission: readonly string[], topicSummary: string): boolean {
    const canonical = this.extractKeys(topicSummary);
    if (submission.length !== canonical.length) return false;
    return submission.every((word, i) => word === canonical[i]);
  }
}
```

#### Angular → Unity

On `initialize()`, `AntivirusQuestComponent` calls `AntivirusQuestService` to build the level payload, then sends it via `UnityBridgeService`:

```ts
unityBridgeService.sendToUnity('GameManager', 'InitLevel', JSON.stringify({
  topicTitle,
  levelIndex,
  environmentIndex: this.aqService.getEnvironmentIndex(levelIndex),
  keys: this.aqService.extractKeys(topicSummary),   // ordered word array
  keyCount: this.aqService.countKeys(topicSummary),
}));
```

#### Unity → Angular

Unity signals level completion by calling the global JS function registered by `UnityBridgeService`:

```
// Unity C# side:
Application.ExternalCall("onUnityEvent", "OnLevelComplete:");
```

`UnityBridgeService` receives this, routes it through `EventBusService` with event name `"OnLevelComplete"`. `AntivirusQuestComponent` subscribes to this event and emits on `levelComplete$`.

#### Unity WebGL Build Configuration

The build path is read from `environment.ts`:

```ts
// environment.ts
export const environment = {
  antivirusQuestBuildPath: '/assets/unity-builds/antivirus-quest-v1/',
};
```

Switching Unity build versions requires changing only `environment.ts` — no source code changes.

#### Unity-Internal Game Flow

All first-person gameplay runs entirely within the Unity WebGL build. The `InitLevel` message triggers the following Unity-internal sequence:
- Instantiate Level_Environment at `environmentIndex % 5`
- Spawn boxes at distinct positions (one per word in `keys` array)
- Enable combat, zombie spawning, and player movement
- On all keys collected: reveal final door and prompt arrangement input
- Validate arrangement server-side by comparing to `keys` array
- On Boss_Zombie defeat: fire `OnLevelComplete` → Angular shell

---

### Vehicle Configurator Design

#### Three.js Scene Setup

`ThreeJsSceneComponent` for the car configurator is configured via `@Input() config: ThreeJsSceneConfig`:

```ts
const carSceneConfig: ThreeJsSceneConfig = {
  cameraPosition: { x: 0, y: 1.5, z: 4 },
  lookAt: { x: 0, y: 0.5, z: 0 },
  ambientLight: { color: 0xffffff, intensity: 0.4 },
  directionalLight: { color: 0xffffff, intensity: 0.8, castShadow: true },
  enableShadows: true,
  shadowMapType: THREE.PCFSoftShadowMap,
  enableOrbitControls: true,
  orbitControlsConfig: {
    minPolarAngle: 0,
    maxPolarAngle: Math.PI / 2,     // prevent going below ground
    horizontalRotationUnrestricted: true,
  },
};
```

Vehicle model loading sequence:
1. `LoaderComponent` renders in place of the canvas.
2. `ModelCacheService.load(MODEL_BASE_URL + vehicleModelFile)` — returns cached `THREE.Object3D` or fetches via `GLTFLoader`.
3. On load success: add model to scene, hide `LoaderComponent`, emit `modelLoaded`.
4. On load failure (file not found or timeout > 15 s): hide `LoaderComponent`, show error panel in model viewport, emit `loadError`.

#### Drag-and-Drop to 3D Interaction

```mermaid
sequenceDiagram
    participant Panel as CarPartSelectorComponent
    participant DnD as DragAndDropService
    participant Scene as ThreeJsSceneComponent
    participant Raycast as RaycastService
    participant Design as VehicleDesignService

    Panel->>DnD: dragStart({ styleId, partName, styleType })
    DnD->>Scene: highlightDropZones(partName) — highlight matching meshes
    Note over Scene: Valid zones: visually highlighted\nInvalid zones: rejection indicator on hover
    Panel->>Raycast: pointerup over canvas
    Raycast-->>DnD: meshHit { meshName, userData: { fkPart } }
    alt fkPart matches partName
        DnD->>Design: applyStyle({ partName, styleId })
        Design-->>Scene: emit DesignState (via @Input signal)
        Scene->>Scene: traverse → update MeshStandardMaterial.color (< 100 ms)
        DnD->>Scene: clearDropZoneHighlights()
    else fkPart mismatch or no mesh hit
        DnD->>Scene: clearDropZoneHighlights()
        DnD->>Scene: revertToPreDragState()
    end
```

Each vehicle part mesh in the GLTF file must carry `userData = { fkPart: "<partName>" }` matching the `partName` values in `Vehicle_Parts_Configuration`. The `RaycastService` reads this to identify which drop zone was hit.

#### Real-Time Material Updates

When `VehicleDesignService` emits a new `DesignState`, `ThreeJsSceneComponent` applies the update synchronously in the same animation frame:

```ts
applyDesignState(state: DesignState): void {
  this.scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const partName: string | undefined = obj.userData['fkPart'];
    if (!partName) return;
    const part = state.find(p => p.partName === partName);
    if (!part?.applied) return;
    const mat = obj.material as THREE.MeshStandardMaterial;
    mat.color.set(part.color);
    mat.needsUpdate = true;
  });
}
```

The `DesignState` is a signal input on `ThreeJsSceneComponent`; `OnPush` change detection triggers re-render only when the signal value changes.

#### Factory Defaults and Reset

On component initialisation, `VehicleDesignService` builds the initial `DesignState` from the vehicle config: for each part, the first `styleType` entry is selected as `styleId`, the first color in that style's `colors` array is selected as `color`, and `applied` is set to `false` (no drag-drop yet). The reset button calls `VehicleDesignService.reset()`, which reinstates this initial state.

---

## Data Models

### Backend Models (`backend/src/models/`)

```ts
// user.model.ts
export interface User {
  readonly id: string;
  readonly email: string;           // up to 254 chars; unique in users map
  readonly displayName: string;     // 1–50 chars
  readonly passwordHash: string;    // bcrypt hash
  readonly createdAt: string;       // ISO 8601
}

// session.model.ts
export interface Session {
  readonly id: string;              // token value — crypto.randomUUID()
  readonly userId: string;
  readonly createdAt: string;       // ISO 8601
  readonly invalidatedAt?: string;  // ISO 8601; set on logout
}

// learner-progress.model.ts
export type LevelStatus = 'locked' | 'available' | 'completed';

export interface LevelProgress {
  readonly levelIndex: number;
  status: LevelStatus;              // mutable: transitions locked → available → completed
}

export interface LearnerProgress {
  readonly id: string;
  readonly userId: string;
  readonly courseId: string;
  levels: LevelProgress[];          // array length = course topic count; ordered by index
  courseCompleted: boolean;
}

// vehicle-design.model.ts
export interface PartSelection {
  readonly partName: string;
  readonly styleId: string;
  readonly color: string;           // #RRGGBB
}

export interface VehicleDesign {
  readonly id: string;
  readonly userId: string;
  parts: PartSelection[];           // one entry per configured vehicle part
  savedAt: string;                  // ISO 8601; updated on each PUT
}

// order.model.ts
export interface Order {
  readonly id: string;
  readonly userId: string;
  readonly designSnapshot: PartSelection[];  // copy of VehicleDesign.parts at order time
  readonly createdAt: string;               // ISO 8601
}
```

### Frontend Models (`frontend/src/app/shared/models/`)

```ts
// course.model.ts
export interface Topic {
  readonly topicTitle: string;
  readonly topicSummary: string;
}

export interface Course {
  readonly courseId: string;        // derived: config filename without extension
  readonly courseTitle: string;
  readonly topics: readonly Topic[];
  readonly gameFormat: string;
}

// level.model.ts
export type LevelStatus = 'locked' | 'available' | 'completed';

export interface Level {
  readonly levelIndex: number;
  readonly title: string;           // = course.topics[levelIndex].topicTitle
  readonly topicSummary: string;    // = course.topics[levelIndex].topicSummary
  status: LevelStatus;
}

// vehicle-config.model.ts
export interface StyleType {
  readonly styleId: string;
  readonly styleName: string;
  readonly colors: readonly string[];
}

export interface VehiclePart {
  readonly partName: string;
  readonly styleTypes: readonly StyleType[];
}

export interface VehicleConfig {
  readonly vehicleType: 'car' | 'bike';
  readonly parts: readonly VehiclePart[];
}

// design-state.model.ts
export interface PartDesignState {
  readonly partName: string;
  styleId: string;    // currently selected style type for this part
  color: string;      // currently selected color (#RRGGBB)
  applied: boolean;   // true once a successful drag-drop has been completed
}

export type DesignState = PartDesignState[];
```

### Repository Interfaces (`backend/src/repositories/`)

```ts
// user.repository.ts
export interface UserRepository {
  findAll(): User[];
  findById(id: string): User | undefined;
  findByEmail(email: string): User | undefined;
  create(data: Omit<User, 'id'>): User;
  update(id: string, updates: Partial<Omit<User, 'id'>>): User | undefined;
  delete(id: string): boolean;
}

// session.repository.ts
export interface SessionRepository {
  findAll(): Session[];
  findById(id: string): Session | undefined;    // undefined for invalidated sessions
  create(userId: string): Session;              // generates UUID as token
  invalidate(id: string): Session | undefined;  // sets invalidatedAt
  delete(id: string): boolean;
}

// learner-progress.repository.ts
export interface LearnerProgressRepository {
  findAll(): LearnerProgress[];
  findById(id: string): LearnerProgress | undefined;
  findByUserAndCourse(userId: string, courseId: string): LearnerProgress | undefined;
  create(data: Omit<LearnerProgress, 'id'>): LearnerProgress;
  update(id: string, updates: Partial<Omit<LearnerProgress, 'id'>>): LearnerProgress | undefined;
  delete(id: string): boolean;
}

// vehicle-design.repository.ts
export interface VehicleDesignRepository {
  findAll(): VehicleDesign[];
  findById(id: string): VehicleDesign | undefined;
  findByUser(userId: string): VehicleDesign | undefined;  // one design per user
  create(data: Omit<VehicleDesign, 'id'>): VehicleDesign;
  update(id: string, updates: Partial<Omit<VehicleDesign, 'id'>>): VehicleDesign | undefined;
  delete(id: string): boolean;
}

// order.repository.ts
export interface OrderRepository {
  findAll(): Order[];
  findById(id: string): Order | undefined;
  findByUser(userId: string): Order[];
  create(data: Omit<Order, 'id'>): Order;
  delete(id: string): boolean;
}
```

Each interface has a concrete in-memory implementation (e.g., `inMemoryUserRepository`) in the same file. When migrating to PostgreSQL, only these implementation files change; services and controllers remain untouched.

### In-Memory DB Singleton (`backend/src/config/db.ts`)

```ts
import type { User }            from '../models/user.model';
import type { Session }         from '../models/session.model';
import type { LearnerProgress } from '../models/learner-progress.model';
import type { VehicleDesign }   from '../models/vehicle-design.model';
import type { Order }           from '../models/order.model';

export const db = {
  users:           new Map<string, User>(),
  sessions:        new Map<string, Session>(),
  learnerProgress: new Map<string, LearnerProgress>(),
  vehicleDesigns:  new Map<string, VehicleDesign>(),
  orders:          new Map<string, Order>(),
} as const;
```

The `db` object is a singleton. Only repository files import it.

### Seed Module (`backend/src/config/seed.ts`)

Runs once on server startup. Inserts:

| Collection | Record description |
|---|---|
| `users` | Dev user: `email: "dev@fluxkit.dev"`, `displayName: "Dev User"`, hashed `"password123"` |
| `learnerProgress` | For the dev user + first loaded courseId; level 0 `available`, all others `locked` |
| `vehicleDesigns` | For the dev user; first styleType + first color pre-selected for each part |

All `id` fields use `crypto.randomUUID()`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The following properties target the pure-function layer of the FluxKit Skeleton: key counting, environment cycling, arrangement validation, level derivation, response formatting, and progress state transitions. These functions have no I/O side-effects, vary meaningfully across input ranges, and benefit from 100+ randomised iterations to surface boundary errors.

### Property 1: Key Count Clamping and Word Splitting

*For any* `topicSummary` string, `AntivirusQuestService.countKeys(topicSummary)` returns the count of non-empty whitespace-delimited tokens clamped to the range [1, 50]. Specifically: an empty string or whitespace-only string returns 1; a string with 1–50 non-empty words returns exactly that word count; a string with more than 50 non-empty words returns 50.

**Validates: Requirements 7.4**

### Property 2: Level Environment Period-Five Cycling

*For any* non-negative integer `levelIndex`, `AntivirusQuestService.getEnvironmentIndex(levelIndex)` returns the same value as `AntivirusQuestService.getEnvironmentIndex(levelIndex + 5)`, and the returned value is always in the range [0, 4]. The environment sequence repeats with period 5 regardless of how large `levelIndex` grows.

**Validates: Requirements 9.1**

### Property 3: Key Arrangement Round-Trip and Ordering

*For any* `topicSummary` string, calling `AntivirusQuestService.validateKeyArrangement(extractKeys(topicSummary), topicSummary)` returns `true` — the canonical extraction of a summary always validates against itself (round-trip). *For any* permutation of `extractKeys(topicSummary)` that is not the identity permutation (when the word count is greater than 1), `validateKeyArrangement` returns `false` — only the original word order is accepted.

**Validates: Requirements 7.10, 7.11**

### Property 4: Course Topic-to-Level Count and Content Preservation

*For any* valid `Course` object with N topics (1 ≤ N ≤ 100), `deriveLevels(course)` returns exactly N `Level` objects in the same order as the `topics` array, where each `Level` at index `i` has `title` equal to `course.topics[i].topicTitle` and `topicSummary` equal to `course.topics[i].topicSummary`. No topics are dropped, duplicated, or reordered.

**Validates: Requirements 4.2, 4.3, 4.4**

### Property 5: API Response Shape Invariant

*For any* value `v`, `formatSuccess(v)` returns an object whose `data` property strictly equals `v` and that contains no `error` key. *For any* non-empty strings `code` and `message`, `formatError(code, message)` returns an object with `error.code === code` and `error.message === message` and no `data` key. These two shapes are mutually exclusive and exhaustive for all valid API responses.

**Validates: Requirements 15.2**

### Property 6: Level Completion State Transition

*For any* `LearnerProgress` record and a `completedIndex` that is a valid level index within that record, calling `computeProgressAfterCompletion(progress, completedIndex)` produces a new record where the level at `completedIndex` has status `completed`. *For any* `completedIndex` that is not the last level in the course, the level at `completedIndex + 1` transitions to `available`. *For any* `completedIndex` that is the last level in the course, `courseCompleted` is set to `true`. No other level statuses are modified by a single completion event.

**Validates: Requirements 5.3, 5.4, 5.7**

---

## Error Handling

### Backend Error Types (`backend/src/utils/errors.ts`)

All typed errors extend a base `AppError` class:

```ts
export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super('VALIDATION_ERROR', message, 400);
  }
}

export class AuthenticationError extends AppError {
  constructor() {
    super('UNAUTHENTICATED', 'Authentication required.', 401);
  }
}

export class NotFoundError extends AppError {
  constructor(entity: string) {
    super('NOT_FOUND', `${entity} not found.`, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super('CONFLICT', message, 409);
  }
}
```

### Backend Error Middleware (`api/middleware/error.middleware.ts`)

The final Express middleware catches all errors forwarded via `next(err)`:

```ts
export const errorMiddleware: ErrorRequestHandler = (err, req, res, next) => {
  console.error('[FluxKit Error]', err);           // server-side logging only

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message },
    });
  }

  // Unknown error — never expose internals
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
  });
};
```

Stack traces, file paths, and internal implementation details are never included in HTTP responses.

### Backend Validation

All request bodies are validated in controller functions before calling any service. Invalid JSON triggers a `400 INVALID_REQUEST` response from the `express.json()` parse-error handler registered in `index.ts`. Missing or malformed fields produce `400 VALIDATION_ERROR` with the specific field name and reason.

### Frontend Error Handling

| Scenario | Error Source | Behaviour |
|---|---|---|
| Config file absent or invalid | `PlatformConfigService.load()` | Populates `configError` signal; `AppComponent` renders `StartupFailureComponent` |
| HTTP 401 from any API call | `AuthInterceptor` | Clears localStorage token; navigates to `/login` |
| HTTP 500 from any API call | Service-level `catchError` | Emits error message to component via `errorMessage` signal |
| Course config parse failure | `CourseLoader` (backend) | Logs file name + field; excludes course from list; application continues |
| Vehicle parts config failure | `VehicleConfigLoader` (backend) | Logs error + halts server startup |
| 3D model not found / timeout | `ThreeJsSceneComponent` | Removes `LoaderComponent`; renders in-viewport error message; emits `loadError` output |
| Game format launch failure | `GameFormatLauncherComponent` | Emits `launchFailed`; `LevelDetailsComponent` shows error message, stays on page |
| Unity build fails to load | `UnityBridgeComponent` | Renders error state inside bridge canvas area; `AntivirusQuestComponent` emits `launchFailed` |
| `levelComplete$` from wrong format | `GameFormatSystemService` | Logs warning; takes no state-change action |
| Repository operation on missing ID | Concrete repository implementation | Returns `undefined` or `false` as defined by the `[Entity]Repository` interface; never throws |
| `PUT /api/v1/designs/:id` DB failure | `DesignService` | Throws `AppError`; previously saved design unchanged; `500 INTERNAL_ERROR` returned |

---

## Testing Strategy

### Dual Testing Approach

The testing strategy combines **unit tests** for concrete examples and integration checks with **property-based tests** for universal algorithmic invariants.

Unit tests (Jest) cover: specific examples that document intended behaviour, integration points between components, error conditions, and infrastructure wiring. They are the primary vehicle for testing backend routes, Angular services, authentication flows, and UI interactions.

Property-based tests (Jest + **fast-check**) cover the six correctness properties identified above. Each test runs a minimum of 100 iterations with randomly generated inputs to uncover boundary errors that example tests miss.

> **Note:** `fast-check` is not yet in the approved tech stack. Confirm with the user before installing it (`npm install --save-dev fast-check`).

### Unit Test Targets

**Backend (`backend/tests/`)** — mirrors `src/` structure:

| Target | Focus |
|---|---|
| `repositories/` | CRUD operations on each Map; `findById` returns `undefined` for missing IDs; `delete` returns `false` for missing IDs |
| `services/auth.service` | Signup validation, password hashing, login credential matching, session creation + invalidation |
| `services/progress.service` | Level status transitions, course completion flag, `findByUserAndCourse` creates default record on miss |
| `services/design.service` | Save overwrites existing design; order creation snapshots current parts; order button enabled only when design saved |
| `config/course-loader` | Valid files load; invalid JSON excluded; missing required fields excluded; correct `courseId` derived from filename |
| `config/vehicle-config-loader` | Valid config loads; each invalid field condition halts startup |
| `api/middleware/auth.middleware` | Valid token passes; invalidated token rejects; missing header rejects |
| `utils/errors` | Error instances have correct `code`, `message`, `statusCode` |

**Frontend (`frontend/src/app/`) ** — using Jest + Angular Testing Library:

| Target | Focus |
|---|---|
| `core/services/auth.service` | `hasToken()` reflects localStorage state; login stores token; logout clears token |
| `core/services/platform-config.service` | Valid config populates fields; unknown `platformType` sets `configError`; missing `siteName` sets `configError` |
| `features/learning-game/antivirus-quest.service` | `countKeys`, `getEnvironmentIndex`, `extractKeys`, `validateKeyArrangement` (also covered by PBT below) |
| `features/learning-game/game-format-system.service` | Duplicate identifier throws at construction; unknown identifier throws on `resolve()` |
| `features/car-configurator/vehicle-design.service` | `reset()` restores factory defaults; `applyStyle()` updates correct part; pending color applied on next drop |
| `modules/engine/three-js-scene` | `ngOnDestroy` calls `renderer.dispose()` and disposes all geometries + materials |

### Property-Based Tests (fast-check)

Each property test file is tagged with the design property it implements. Minimum 100 runs per test.

```ts
// antivirus-quest.service.spec.ts (property tests)

// Feature: fluxkit-skeleton, Property 1: Key Count Clamping
it('countKeys: returns word count clamped to [1, 50]', () => {
  fc.assert(fc.property(fc.string(), (s) => {
    const count = service.countKeys(s);
    const wordCount = s.trim().split(/\s+/).filter(w => w.length > 0).length;
    expect(count).toBeGreaterThanOrEqual(1);
    expect(count).toBeLessThanOrEqual(50);
    if (wordCount >= 1 && wordCount <= 50) expect(count).toBe(wordCount);
  }), { numRuns: 100 });
});

// Feature: fluxkit-skeleton, Property 2: Environment Period-Five Cycling
it('getEnvironmentIndex: period-5 cycling with result in [0, 4]', () => {
  fc.assert(fc.property(fc.nat({ max: 10000 }), (n) => {
    const idx = service.getEnvironmentIndex(n);
    expect(idx).toBe(service.getEnvironmentIndex(n + 5));
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(idx).toBeLessThanOrEqual(4);
  }), { numRuns: 100 });
});

// Feature: fluxkit-skeleton, Property 3: Key Arrangement Round-Trip
it('validateKeyArrangement: canonical extraction always validates', () => {
  fc.assert(fc.property(fc.string(), (s) => {
    const canonical = service.extractKeys(s);
    expect(service.validateKeyArrangement([...canonical], s)).toBe(true);
  }), { numRuns: 100 });
});
```

```ts
// level-derivation.spec.ts (property test)

// Feature: fluxkit-skeleton, Property 4: Topic-to-Level Count Preservation
it('deriveLevels: output length equals topics length, content preserved', () => {
  fc.assert(fc.property(
    fc.array(
      fc.record({ topicTitle: fc.string({ minLength: 1 }), topicSummary: fc.string() }),
      { minLength: 1, maxLength: 100 }
    ),
    (topics) => {
      const course: Course = { courseId: 'test', courseTitle: 'Test', topics, gameFormat: 'x' };
      const levels = deriveLevels(course);
      expect(levels.length).toBe(topics.length);
      levels.forEach((l, i) => {
        expect(l.title).toBe(topics[i].topicTitle);
        expect(l.topicSummary).toBe(topics[i].topicSummary);
        expect(l.levelIndex).toBe(i);
      });
    }
  ), { numRuns: 100 });
});
```

```ts
// api-response.spec.ts (property test)

// Feature: fluxkit-skeleton, Property 5: API Response Shape Invariant
it('formatSuccess: output has data key equal to input, no error key', () => {
  fc.assert(fc.property(fc.anything(), (v) => {
    const result = formatSuccess(v);
    expect(result).toHaveProperty('data', v);
    expect(result).not.toHaveProperty('error');
  }), { numRuns: 100 });
});

it('formatError: output has error.code and error.message, no data key', () => {
  fc.assert(fc.property(
    fc.string({ minLength: 1 }),
    fc.string({ minLength: 1 }),
    (code, message) => {
      const result = formatError(code, message);
      expect(result.error.code).toBe(code);
      expect(result.error.message).toBe(message);
      expect(result).not.toHaveProperty('data');
    }
  ), { numRuns: 100 });
});
```

```ts
// progress.service.spec.ts (property test)

// Feature: fluxkit-skeleton, Property 6: Level Completion State Transition
it('computeProgressAfterCompletion: correct level transitions, no unintended side-effects', () => {
  fc.assert(fc.property(
    fc.nat({ max: 49 }).chain(totalLevels =>
      fc.nat({ max: totalLevels }).map(completedIndex => ({ totalLevels: totalLevels + 1, completedIndex }))
    ),
    ({ totalLevels, completedIndex }) => {
      const progress = makeProgress(totalLevels);
      const after = computeProgressAfterCompletion(progress, completedIndex);

      expect(after.levels[completedIndex].status).toBe('completed');

      if (completedIndex < totalLevels - 1) {
        expect(after.levels[completedIndex + 1].status).toBe('available');
        expect(after.courseCompleted).toBe(false);
      } else {
        expect(after.courseCompleted).toBe(true);
      }

      // No other levels should change status
      after.levels
        .filter((_, i) => i !== completedIndex && i !== completedIndex + 1)
        .forEach((l, i) => {
          expect(l.status).toBe(progress.levels[i < completedIndex ? i : i + 1 < totalLevels ? i + 1 : i].status);
        });
    }
  ), { numRuns: 100 });
});
```

### Integration Tests (Backend Routes)

Each endpoint group gets an integration test suite using `supertest` against the full Express app (in-memory DB, no mocks):

| Endpoint group | Key scenarios |
|---|---|
| `POST /api/v1/auth/register` | Valid signup creates user; duplicate email returns 409; invalid fields return 400 |
| `POST /api/v1/auth/login` | Valid credentials return token; wrong password returns 401 (generic message); unknown email returns 401 |
| Protected routes | Missing token → 401; invalidated token → 401; valid token → 200 |
| `GET /api/v1/progress/:courseId` | Returns existing record; creates default record on first access |
| `PATCH /api/v1/progress/:courseId/levels/:levelIndex` | Marks level complete; unlocks next level; sets courseCompleted on last level |
| `PUT /api/v1/designs/:id` | Saves design; second save overwrites; order button enabled after save |
| `POST /api/v1/orders` | Creates order with snapshot; returns order ID; fails gracefully on DB error |

### Coverage Targets

| Layer | Target |
|---|---|
| `backend/src/services/` | 80%+ line coverage |
| `backend/src/repositories/` | 80%+ line coverage |
| `frontend/core/services/` | 80%+ line coverage |
| `features/*/` pure-function services | 100% property coverage (all 6 properties) |
| Property-based tests | Minimum 100 runs per test |

### Test File Conventions

- Backend tests mirror `src/` under `backend/tests/`.
- Frontend unit tests sit alongside the source file: `*.spec.ts`.
- Property-based test files are named `*.property.spec.ts` and tagged with `Feature:` and `Property N:` comments as shown above.
- Repository unit tests use the concrete in-memory implementations directly (no mocks needed; Maps are fast and deterministic).
- Service unit tests mock repositories using manual mock objects typed to the repository interfaces.
