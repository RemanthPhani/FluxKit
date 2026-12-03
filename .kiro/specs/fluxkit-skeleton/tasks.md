# Implementation Plan: FluxKit Skeleton

## Overview

Implement the FluxKit Skeleton — a configuration-driven, two-platform web application template — across a Node.js/Express backend and an Angular 17+ frontend. Tasks are ordered so each step builds on the previous and no code is left unintegrated. All implementation is in TypeScript following the FluxKit architecture, naming conventions, and module-system rules.

## Tasks

- [x] 1. Project scaffolding and dev tooling
  - [x] 1.1 Initialize Angular 17+ workspace with standalone components as default using Angular CLI inside `frontend/`
    - Run `ng new frontend --standalone --routing --style=scss --skip-git`
    - Verify `frontend/src/app/app.component.ts` exists as a standalone component
    - _Requirements: 1, 15_
  - [x] 1.2 Initialize Node.js backend package inside `backend/` with TypeScript 5.x and ts-node
    - Run `npm init`, add `typescript`, `ts-node`, `express`, `dotenv`, `cors` as dependencies
    - Create `backend/tsconfig.json` with `"module": "commonjs"`, `"target": "ES2022"`, `"strict": true`, `"outDir": "dist"`
    - _Requirements: 15_
  - [x] 1.3 Configure TypeScript strict mode for both workspaces
    - Set `"strict": true` in `frontend/tsconfig.json` (merge with Angular CLI defaults)
    - Verify `backend/tsconfig.json` already has `"strict": true` from task 1.2
    - _Requirements: 15_
  - [x] 1.4 Set up ESLint + Prettier for both frontend and backend
    - Add `eslint`, `@typescript-eslint/parser`, `@typescript-eslint/eslint-plugin`, `prettier`, `eslint-config-prettier` to both workspaces
    - Create `.eslintrc.json` and `.prettierrc` at `frontend/` and `backend/` roots
    - _Requirements: 15_
  - [x] 1.5 Set up Jest for the backend with ts-jest
    - Add `jest`, `ts-jest`, `@types/jest` as dev dependencies in `backend/`
    - Create `backend/jest.config.ts` with `ts-jest` preset; configure `testMatch` to include `backend/tests/**/*.spec.ts`
    - _Requirements: 15_
  - [x] 1.6 Set up Jest for the frontend with Angular Jest preset
    - Add `jest`, `jest-preset-angular`, `@types/jest` as dev dependencies in `frontend/`
    - Create `frontend/jest.config.ts` and `frontend/setup-jest.ts`; update `frontend/tsconfig.spec.json`
    - _Requirements: 15_
  - [x] 1.7 Verify both Jest configurations run without errors
    - Write one placeholder passing test in `backend/tests/smoke.spec.ts` and one in `frontend/src/app/smoke.spec.ts`
    - Confirm `npm test` succeeds in both workspaces before proceeding

- [x] 2. Backend core infrastructure
  - [x] 2.1 Create backend folder structure matching the architecture guidelines
    - Create `backend/src/api/routes/`, `api/controllers/`, `api/middleware/`, `services/`, `repositories/`, `models/`, `config/`, `utils/`
    - Create `backend/tests/` mirroring `src/` structure
    - _Requirements: 15_
  - [x] 2.2 Implement response formatter utilities in `backend/src/utils/response.ts`
    - Export `formatSuccess<T>(data: T): { data: T }` and `formatError(code: string, message: string): { error: { code: string; message: string } }`
    - Ensure the two shapes are mutually exclusive (no `data` key on error, no `error` key on success)
    - _Requirements: 15.2_
  - [x] 2.3 Implement typed error classes in `backend/src/utils/errors.ts`
    - Create `AppError extends Error` with `code`, `message`, `statusCode`
    - Create `ValidationError` (400), `AuthenticationError` (401), `NotFoundError` (404), `ConflictError` (409) subclasses
    - _Requirements: 15.4, 15.5, 15.6_
  - [x] 2.4 Implement CORS middleware in `backend/src/api/middleware/cors.middleware.ts`
    - Read `ALLOWED_ORIGINS` env var; split by comma into an allowed-origins array
    - Reject all cross-origin requests (CORS error response) when env var is absent or empty
    - _Requirements: 15.7, 15.9_
  - [x] 2.5 Implement error middleware in `backend/src/api/middleware/error.middleware.ts`
    - Catch all errors forwarded via `next(err)`; log server-side; return `AppError` shape or 500 `INTERNAL_ERROR`
    - Never expose stack traces, file paths, or internal details in HTTP responses
    - _Requirements: 15.6_
  - [x] 2.6 Implement Express app bootstrap (`backend/src/index.ts`)
    - Load `.env` via `dotenv`; register middleware in order: CORS → `express.json()` (with JSON parse-error handler returning 400 `INVALID_REQUEST`) → routes → error middleware
    - Call `CourseLoader`, `VehicleConfigLoader`, and `Seed` before `app.listen`; log startup errors and exit on unrecoverable config failures
    - _Requirements: 15.1, 15.8, 1.4, 11.6_
  - [x] 2.7 Write unit tests for error classes and response formatters
    - Test each `AppError` subclass for correct `code`, `statusCode`, and `message`
    - Test `formatSuccess` returns `{ data: v }` and `formatError` returns `{ error: { code, message } }`
    - _Requirements: 15.2, 15.6_
  - [x] 2.8 Write property-based test for Property 5 — API response shape invariant
    - **Property 5: API Response Shape Invariant**
    - **Validates: Requirements 15.2**
    - Use fast-check: for any value `v`, `formatSuccess(v).data === v` and no `error` key; for any non-empty `code`+`message`, `formatError(code,message)` has `error.code === code` and no `data` key

- [x] 3. Backend data layer — models, DB singleton, repositories, seed
  - [x] 3.1 Define TypeScript model interfaces for all five entities in `backend/src/models/`
    - Create `user.model.ts` (`User`), `session.model.ts` (`Session`), `learner-progress.model.ts` (`LearnerProgress`, `LevelProgress`, `LevelStatus`), `vehicle-design.model.ts` (`VehicleDesign`, `PartSelection`), `order.model.ts` (`Order`)
    - All identity fields `readonly`; `LevelStatus` as `'locked' | 'available' | 'completed'` union type
    - _Requirements: 14.1, 14.7_
  - [x] 3.2 Implement In-Memory DB singleton in `backend/src/config/db.ts`
    - Export `const db` with five typed `Map` collections: `users`, `sessions`, `learnerProgress`, `vehicleDesigns`, `orders`
    - Import model interfaces from task 3.1; mark export `as const`; this file is the only file that may hold Map references
    - _Requirements: 14.1, 14.2_
  - [x] 3.3 Implement `UserRepository` interface and in-memory implementation in `backend/src/repositories/user.repository.ts`
    - Interface: `findAll`, `findById`, `findByEmail`, `create`, `update`, `delete`
    - `findByEmail` returns `undefined` for unregistered emails; `create` generates ID via `crypto.randomUUID()`
    - _Requirements: 14.2, 14.4, 14.5, 14.7, 14.8_
  - [x] 3.4 Implement `SessionRepository` interface and in-memory implementation in `backend/src/repositories/session.repository.ts`
    - Interface: `findAll`, `findById`, `create`, `invalidate`, `delete`
    - `findById` returns `undefined` for sessions with `invalidatedAt` set; `invalidate` sets `invalidatedAt` to `new Date().toISOString()`; token value is a `crypto.randomUUID()`
    - _Requirements: 2.9, 2.12, 14.4, 14.7_
  - [x] 3.5 Implement `LearnerProgressRepository` interface and in-memory implementation in `backend/src/repositories/learner-progress.repository.ts`
    - Interface: `findAll`, `findById`, `findByUserAndCourse`, `create`, `update`, `delete`
    - `findByUserAndCourse` returns `undefined` (not throws) when no record exists
    - _Requirements: 5.2, 14.4, 14.7, 14.8_
  - [x] 3.6 Implement `VehicleDesignRepository` interface and in-memory implementation in `backend/src/repositories/vehicle-design.repository.ts`
    - Interface: `findAll`, `findById`, `findByUser`, `create`, `update`, `delete`
    - One design per user (enforced by `findByUser` returning a single record)
    - _Requirements: 13.1, 14.4, 14.7_
  - [x] 3.7 Implement `OrderRepository` interface and in-memory implementation in `backend/src/repositories/order.repository.ts`
    - Interface: `findAll`, `findById`, `findByUser`, `create`, `delete`
    - No `update` method (orders are immutable once created); `findAll` is used by manufacturing tooling endpoint
    - _Requirements: 13.5, 14.4, 14.7_
  - [x] 3.8 Implement Seed module in `backend/src/config/seed.ts`
    - Insert dev `User` record (`email: "dev@fluxkit.dev"`, `displayName: "Dev User"`, hashed `"password123"`), one `LearnerProgress` record (level 0 `available`, all others `locked`), one `VehicleDesign` record with first styleType + first color pre-selected per part
    - All `id` fields use `crypto.randomUUID()`; call this module once from `index.ts` on startup
    - _Requirements: 14.3, 14.6_
  - [x] 3.9 Write unit tests for all five repository implementations
    - Test `findById` returns `undefined` for missing IDs; `delete` returns `false` for missing IDs; `create` stores and returns record with generated UUID; `update` returns `undefined` for missing IDs
    - Test `SessionRepository.findById` returns `undefined` for invalidated sessions; `invalidate` sets `invalidatedAt`
    - _Requirements: 14.4, 14.7, 14.8_

- [x] 4. Backend authentication API
  - [x] 4.1 Implement `AuthService` in `backend/src/services/auth.service.ts`
    - `login`: accept a single `identifier` string; find user by email (treating identifier as email); if not found, auto-create a new user record with identifier as both email and displayName; create session via `SessionRepository`; return token and user (no password stored or checked)
    - `logout`: call `SessionRepository.invalidate(token)`
    - _Requirements: 2.3, 2.7_
  - [x] 4.2 Implement auth middleware in `backend/src/api/middleware/auth.middleware.ts`
    - Extract `Authorization: Bearer <token>` header; call `SessionRepository.findById(token)`; attach `req.userId` on success; return 401 `UNAUTHENTICATED` on missing or invalid token
    - _Requirements: 2.10, 2.11, 15.4_
  - [x] 4.3 Implement `AuthController` in `backend/src/api/controllers/auth.controller.ts`
    - Thin handlers for `login` and `logout`; extract request data, call `AuthService`, send `formatSuccess` response; wrap in try/catch → `next(err)`
    - _Requirements: 2.4, 2.7, 2.12_
  - [x] 4.4 Implement auth routes in `backend/src/api/routes/auth.routes.ts`
    - Register `POST /api/v1/auth/register` and `POST /api/v1/auth/login` as public; `POST /api/v1/auth/logout` behind `authMiddleware`
    - Mount at `/api/v1/` in `index.ts`
    - _Requirements: 15.3_
  - [x] 4.5 Write unit tests for `AuthService`
    - Test signup validation thresholds, password hashing (not stored as plaintext), duplicate email throws `ConflictError`, login with wrong password throws `AuthenticationError`, logout invalidates session
    - _Requirements: 2.4, 2.5, 2.6, 2.7, 2.8, 2.12_
  - [x] 4.6 Write integration tests for auth endpoints
    - Valid signup → 200, session token returned on login; duplicate email → 409; wrong password → 401 (same message as unknown email); missing auth header on protected route → 401 `UNAUTHENTICATED`; invalidated token → 401
    - _Requirements: 2.4, 2.5, 2.7, 2.8, 15.3, 15.4_

- [x] 5. Backend learning configuration and progress API
  - [x] 5.1 Implement `CourseLoader` in `backend/src/config/course-loader.ts`
    - Read all `*.json` files from `COURSES_CONFIG_DIR` env var at startup; derive `courseId` from filename (without extension)
    - Validate each file: required `courseTitle` ≤200 chars, `topics` array 1–100 items each with `topicTitle` ≤200 chars, `topicSummary` ≤ 2000 chars (optional, defaults `""`), `gameFormat` non-empty string; skip + log invalid files; halt is NOT triggered (bad courses are excluded, not fatal)
    - _Requirements: 4.1, 4.9, 4.10, 4.11_
  - [x] 5.2 Implement `ProgressService` in `backend/src/services/progress.service.ts`
    - `getOrCreate(userId, courseId, topicCount)`: retrieve existing `LearnerProgress` or create default (level 0 `available`, all others `locked`) via `LearnerProgressRepository`
    - Extract `computeProgressAfterCompletion(progress, completedIndex)` as a pure function: mark level `completed`; unlock next level if not last; set `courseCompleted` if last
    - _Requirements: 5.2, 5.3, 5.4, 5.7, 5.8_
  - [x] 5.3 Implement `GET /api/v1/courses` endpoint
    - Serve course metadata from the `CourseLoader` map; return array of `{ courseId, courseTitle, gameFormat, topicCount }` objects
    - Protected by `authMiddleware`
    - _Requirements: 3.1, 4.9_
  - [x] 5.4 Implement `ProgressController` and routes in `backend/src/api/`
    - `GET /api/v1/progress/:courseId` → call `ProgressService.getOrCreate`; return `LearnerProgress`
    - `PATCH /api/v1/progress/:courseId/levels/:levelIndex` → validate `levelIndex` is non-negative integer; call `computeProgressAfterCompletion`; persist via repository; return updated record
    - Both routes protected by `authMiddleware`
    - _Requirements: 5.2, 5.3, 5.4, 5.7, 15.3_
  - [x] 5.5 Write unit tests for `CourseLoader`
    - Valid file loads and derives correct `courseId`; invalid JSON excluded; missing `courseTitle` excluded; zero topics excluded; `topicSummary` defaults to `""` when absent
    - _Requirements: 4.1, 4.11_
  - [x] 5.6 Write unit tests for `ProgressService`
    - `getOrCreate` creates default record on first access; `computeProgressAfterCompletion` marks level completed; unlocks next; sets `courseCompleted` on last level; does not modify other levels
    - _Requirements: 5.2, 5.3, 5.4, 5.7_
  - [x] 5.7 Write property-based test for Property 6 — level completion state transition
    - **Property 6: Level Completion State Transition**
    - **Validates: Requirements 5.3, 5.4, 5.7**
    - Use fast-check: for any valid `LearnerProgress` and valid `completedIndex`, `computeProgressAfterCompletion` marks only the target level and (optionally) the next level; no other statuses change

- [x] 6. Backend vehicle configuration, designs, and orders API
  - [x] 6.1 Implement `VehicleConfigLoader` in `backend/src/config/vehicle-config-loader.ts`
    - Read and validate `VEHICLE_CONFIG_PATH` env var file at startup; validate `vehicleType` is `"car"` or `"bike"`, `parts` array 1–20, each part's `styleTypes` 1–20, each `styleId` unique within its part, `colors` 1–20 all matching `/^#[0-9A-Fa-f]{6}$/`
    - Any schema violation → log descriptive error + **halt server startup** (call `process.exit(1)`)
    - _Requirements: 11.1, 11.6_
  - [x] 6.2 Implement `DesignService` in `backend/src/services/design.service.ts`
    - `getByUser(userId)`: return saved design or `undefined`
    - `save(userId, parts)`: create new design if none exists; overwrite existing via `update` (preserving `id`); update `savedAt` to current ISO 8601 timestamp
    - Throw `AppError` on repository write failure (design unchanged on failure)
    - _Requirements: 13.1, 13.6, 13.8_
  - [x] 6.3 Implement `OrderService` in `backend/src/services/order.service.ts`
    - `create(userId, designParts)`: snapshot `designParts` as `designSnapshot`; create `Order` record with `crypto.randomUUID()` id and ISO 8601 `createdAt`; throw `AppError` on repository write failure
    - `getAll()`: return all `Order` records via `OrderRepository.findAll()`
    - _Requirements: 13.2, 13.5_
  - [x] 6.4 Implement `DesignController`, `OrderController`, and their routes
    - `GET /api/v1/designs` → return current user's design or empty; `PUT /api/v1/designs/:id` → save design; `POST /api/v1/orders` → create order (requires saved design); `GET /api/v1/orders` → return all orders
    - All routes protected by `authMiddleware`
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.9, 15.3_
  - [x] 6.5 Write unit tests for `DesignService` and `OrderService`
    - `save` creates on first call, overwrites on second; `save` leaves existing design unchanged on repository error; `create` snapshots parts array; `create` does not create record on repository error
    - _Requirements: 13.1, 13.6, 13.8, 13.9_
  - [x] 6.6 Write integration tests for vehicle design and order endpoints
    - Save design → 200; second save → overwrites, same id; place order without saved design → error; place order with saved design → 200 with order id; `GET /api/v1/orders` returns all orders
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.7, 15.3_

- [x] 7. Checkpoint — Ensure all backend tests pass, ask the user if questions arise.

- [x] 8. Frontend application bootstrap
  - [x] 8.1 Create frontend app folder structure as per architecture guidelines
    - Create `frontend/src/app/core/guards/`, `core/interceptors/`, `core/services/`, `shared/components/`, `shared/models/`, `shared/pipes/`, `shared/directives/`, `modules/`, `features/`, `views/`
    - Create `frontend/src/styles/base/`, `styles/themes/`, `styles/components/`, `styles/utilities/`
    - _Requirements: 1, 7, 10_
  - [x] 8.2 Implement `PlatformConfigService` and `PLATFORM_REGISTRY` in `frontend/src/app/core/services/`
    - `load()`: fetch `/assets/config/platform.config.json`; validate `platformType` exists in `PLATFORM_REGISTRY` and `siteName` is 1–100 chars; on any failure set `configError` signal with descriptive message
    - `PLATFORM_REGISTRY`: developer-editable `Record<string, true>` in `core/platform-registry.ts`; initial entries: `'learning-game'`, `'vehicle-platform'`
    - Register `load()` as `APP_INITIALIZER`; call `Title.setTitle(siteName)` on success
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.7, 1.8_
  - [x] 8.3 Implement `AppComponent` and `StartupFailureComponent`
    - `AppComponent`: standalone; reads `configError` signal from `PlatformConfigService`; renders `<fk-startup-failure>` when set, `<router-outlet>` otherwise
    - `StartupFailureComponent` (`fk-startup-failure`): displays error message; no router links
    - _Requirements: 1.4, 1.5_
  - [x] 8.4 Implement `AuthService` in `frontend/src/app/core/services/auth.service.ts`
    - `login`, `signup`, `logout` as `Observable<void>` calling the backend auth API endpoints
    - `hasToken(): boolean` checks `localStorage`; `currentUser$` as `Signal<User | null>`; store/clear token in `localStorage`
    - _Requirements: 2.7, 2.10, 2.11, 2.12_
  - [x] 8.5 Implement `AuthInterceptor` in `frontend/src/app/core/interceptors/auth.interceptor.ts`
    - Functional HTTP interceptor; read token via `AuthService.hasToken()`; add `Authorization: Bearer <token>` to every outgoing request
    - On 401 response: clear localStorage token and redirect to `/login`
    - _Requirements: 2.10, 2.11_
  - [x] 8.6 Implement `authGuard` and `platformGuard` in `frontend/src/app/core/guards/`
    - `authGuard`: functional `CanActivateFn`; returns `true` when `AuthService.hasToken()`, otherwise redirects to `/login`
    - `platformGuard(type)`: factory returning a functional guard; redirects to `**` (not-found) when `PlatformConfigService.platformType !== type`
    - _Requirements: 2.11, 1.2, 1.3_
  - [x] 8.7 Configure app routing in `frontend/src/app/app.routes.ts`
    - Lazy-load all views with `loadComponent`; wrap `/courses` and `/courses/:courseId/levels` with `platformGuard('learning-game')`; wrap `/car-studio` with `platformGuard('vehicle-platform')`; all protected routes under `authGuard`; `**` → `NotFoundComponent`
    - _Requirements: 1.2, 1.3, 2.11_
  - [x] 8.8 Create `EventBusService` in `frontend/src/app/core/services/event-bus.service.ts`
    - Provided in root; exposes `emit(eventName: string, payload: string): void` and `on(eventName: string): Observable<string>`
    - Used by `UnityBridgeService` to route Unity messages to Angular feature components
    - _Requirements: 8.10_
  - [x] 8.9 Write unit tests for `PlatformConfigService`, `AuthService`, `authGuard`, `platformGuard`
    - `PlatformConfigService`: valid config → fields populated; unknown `platformType` → `configError` set; missing/too-long `siteName` → `configError` set
    - `authGuard` redirects to `/login` when `hasToken()` is false; `platformGuard` redirects to `**` on mismatch
    - _Requirements: 1.1–1.8, 2.11_

- [x] 9. Shared authentication UI feature
  - [x] 9.1 Create shared `fk-form-error` component in `frontend/src/app/shared/components/form-error/`
    - Standalone component accepting `@Input() errors: ValidationErrors | null`; renders inline error messages per error key (e.g. `required`, `minlength`, `maxlength`, `email`)
    - _Requirements: 2.2, 2.3, 2.6_
  - [x] 9.2 Implement `AuthView` in `frontend/src/app/views/auth/` with reactive login and signup forms
    - Signup form: email (required, email format, ≤254 chars), displayName (required, 1–50 chars), password (required, 8–128 chars); client-side validation using `FormBuilder`; display `fk-form-error` per field
    - Login form: email and password fields; submit calls `AuthService.login()`
    - On signup success: redirect to login form with visible success notice; on login success: navigate to platform home
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.6, 2.7, 2.8_
  - [x] 9.3 Write unit tests for `AuthView` form validation
    - Empty email field shows error; password shorter than 8 chars shows error; displayName over 50 chars shows error; valid form calls `AuthService.signup()`
    - _Requirements: 2.2, 2.3, 2.6_

- [x] 10. Engine modules — Three.js scene and Unity bridge
  - [x] 10.1 Implement `ThreeJsSceneComponent` in `frontend/src/app/modules/engine/three-js-scene/`
    - Standalone component with `<canvas [attr.role]="'img'" [attr.aria-label]="sceneLabel">`; create `THREE.WebGLRenderer`, camera, and scene in `ngAfterViewInit`; run animation loop via `requestAnimationFrame`
    - `ngOnDestroy` disposal contract: `cancelAnimationFrame`, `renderer.dispose()`, traverse scene and `dispose()` all geometries + materials; use `takeUntilDestroyed()` for all subscriptions
    - Accept `@Input() config: ThreeJsSceneConfig` and `@Input() sceneLabel: string`
    - _Requirements: 16.4, 16.5_
  - [x] 10.2 Implement `ThreeJsSceneService` in `modules/engine/three-js-scene/three-js-scene.service.ts`
    - Scene-level API: `addObject(obj)`, `removeObject(obj)`, `updateMaterial(meshName, color)`, `setLighting(config)`
    - Provided at component level (not root)
    - _Requirements: 10.3, 12.3_
  - [x] 10.3 Implement `RaycastService` in `modules/engine/three-js-scene/raycast.service.ts`
    - Wraps `THREE.Raycaster`; on `pointerup` over canvas, cast ray and emit `@Output() meshHit: EventEmitter<MeshHitEvent>` with first-hit mesh name and `userData` payload
    - Used for vehicle drop zone detection
    - _Requirements: 12.1_
  - [x] 10.4 Implement `ModelCacheService` in `frontend/src/app/core/services/model-cache.service.ts`
    - Provided in root; cache `THREE.Object3D` results by resolved URL; use `GLTFLoader`; enforce 15-second timeout (reject with load error if exceeded); same URL returns cached result without re-fetching
    - _Requirements: 16.3, 16.8_
  - [x] 10.5 Implement `UnityBridgeComponent` in `frontend/src/app/modules/engine/unity-bridge/`
    - Standalone; dynamically inject Unity WebGL loader `<script>` from build path in `environment.ts`; render `<canvas id="unity-canvas">`; include visually-hidden `<span>` for screen readers with scene description
    - Accept `@Input() config: UnityBridgeConfig`
    - _Requirements: 8.10, 16.6_
  - [x] 10.6 Implement `UnityBridgeService` in `modules/engine/unity-bridge/unity-bridge.service.ts`
    - Register `window['onUnityEvent']` on init; parse `"EventName:payload"` and route via `EventBusService.emit`; expose `sendToUnity(gameObject, method, value)` calling `window.unityInstance?.SendMessage`
    - Remove `window['onUnityEvent']` in `ngOnDestroy` to prevent leaks
    - _Requirements: 8.10_
  - [x] 10.7 Create `index.ts` files for `three-js-scene` and `unity-bridge` modules
    - Export `ThreeJsSceneComponent`, `ThreeJsSceneService`, `RaycastService`, `MeshHitEvent`, `ThreeJsSceneConfig` from three-js-scene index
    - Export `UnityBridgeComponent`, `UnityBridgeService`, `UnityBridgeConfig` from unity-bridge index
    - _Requirements: 16.1_
  - [x] 10.8 Write unit tests for engine module disposal and message routing
    - `ThreeJsSceneComponent.ngOnDestroy` calls `renderer.dispose()` and disposes all traversed geometries and materials
    - `ModelCacheService` returns cached result on second call with same URL; rejects after 15 s timeout
    - `UnityBridgeService.ngOnDestroy` removes `window['onUnityEvent']`
    - _Requirements: 16.3, 16.4_

- [x] 11. UI modules — HUD and Loader
  - [x] 11.1 Implement `HudComponent` in `frontend/src/app/modules/ui/hud/`
    - Standalone with `OnPush` change detection; `@Input() health`, `@Input() maxHealth`, `@Input() keyCount`, `@Input() totalKeys`, `@Input() score`; render health bar, key count display, score display
    - Create `index.ts` exporting `HudComponent`
    - _Requirements: 8.8_
  - [x] 11.2 Implement `LoaderComponent` in `frontend/src/app/modules/ui/loader/`
    - Standalone; full-panel overlay with spinner and `@Input() message: string`; shown while 3D model loads or scene initialises
    - Create `index.ts` exporting `LoaderComponent`
    - _Requirements: 10.8, 16.8_
  - [x] 11.3 Write unit tests for `HudComponent` and `LoaderComponent`
    - `HudComponent` renders correct health, key count, score for given inputs
    - `LoaderComponent` displays provided `message`
    - _Requirements: 8.8_

- [x] 12. Interaction modules — drag-and-drop and car-part-selector
  - [x] 12.1 Implement `DraggableDirective` and `DropZoneDirective` in `frontend/src/app/modules/interaction/drag-and-drop/`
    - `DraggableDirective` (`fkDraggable`): on `pointerdown` start drag; emit `@Output() dragStart: EventEmitter<DragPayload>` where `DragPayload = { styleId, partName, styleType }`
    - `DropZoneDirective` (`fkDropZone`): accept `@Input() fkDropZoneType: string`; emit `@Output() dropped: EventEmitter<DragPayload>` on successful drop within zone
    - _Requirements: 12.1, 12.7_
  - [x] 12.2 Implement `DragAndDropService` in `modules/interaction/drag-and-drop/drag-and-drop.service.ts`
    - Track active drag payload; expose `highlightDropZones(partName)` and `clearDropZoneHighlights()`; expose `revertToPreDragState()` for cancelled drops; coordinate highlight/reject visual state across directives
    - _Requirements: 12.1, 12.6, 12.7_
  - [x] 12.3 Implement `DragAndDropModule` and `index.ts` for drag-and-drop module
    - `NgModule` grouping `DraggableDirective` and `DropZoneDirective` for use in feature lazy-loaded bundles
    - `index.ts` exports `DragAndDropModule`, `DragAndDropService`, `DragPayload` type
    - _Requirements: 12.1_
  - [x] 12.4 Implement `CarPartSelectorComponent` in `frontend/src/app/modules/interaction/car-part-selector/`
    - Standalone; accepts `@Input() vehicleConfig: VehicleConfig`; renders one section per part with style-type items (each `fkDraggable`) and color swatches per style type
    - Emit `@Output() styleSelected: EventEmitter<StyleSelectionEvent>` and `@Output() colorSelected: EventEmitter<ColorSelectionEvent>`; pre-select first style + first color per part on render
    - _Requirements: 11.2, 11.3, 11.7_
  - [x] 12.5 Create `index.ts` for `car-part-selector` module
    - Export `CarPartSelectorComponent`, `StyleSelectionEvent`, `ColorSelectionEvent`
    - _Requirements: 11.2_
  - [x] 12.6 Write unit tests for drag-and-drop directives, service, and car-part-selector
    - `DraggableDirective` emits `dragStart` with correct payload on pointerdown
    - `DragAndDropService.highlightDropZones` and `clearDropZoneHighlights` toggle highlight state correctly
    - `CarPartSelectorComponent` pre-selects first style + first color on render
    - _Requirements: 11.2, 11.7, 12.1_

- [x] 13. Checkpoint — Ensure all foundation module tests pass, ask the user if questions arise.

- [x] 14. Learning platform feature
  - [x] 14.1 Define `Course`, `Topic`, `Level`, `LevelStatus` frontend models in `frontend/src/app/shared/models/`
    - `course.model.ts`: `Course` (courseId, courseTitle, topics, gameFormat), `Topic` (topicTitle, topicSummary) — all fields `readonly`
    - `level.model.ts`: `Level` (levelIndex, title, topicSummary, status), `LevelStatus` union type
    - _Requirements: 4.2, 4.3, 5.1_
  - [x] 14.2 Implement `LearningGameService` in `features/learning-game/learning-game.service.ts`
    - `getCourses()`: call `GET /api/v1/courses`; map response to `Course[]`
    - `getOrCreateProgress(courseId)`: call `GET /api/v1/progress/:courseId`; return `LevelProgress[]`
    - `deriveLevels(course, progressLevels)`: pure function mapping topics to `Level[]` preserving order, applying status from progress
    - _Requirements: 4.2, 4.3, 4.4, 5.1, 5.8_
  - [x] 14.3 Implement `CoursePanelComponent` as a focusable, keyboard-activatable course card
    - Standalone; displays `@Input() course: Course` title; emits `@Output() activated: EventEmitter<Course>` on click or Enter key; `role="button"`, `tabindex="0"`, `aria-label` from course title
    - _Requirements: 3.1, 3.4, 3.5_
  - [x] 14.4 Implement `LearningGameHomeComponent` in `features/learning-game/learning-game-home.component.ts`
    - Responsive Bootstrap grid: 1 column < 576 px, 2 columns 576–767 px, 3 columns ≥ 768 px; apply `fk-halloween-theme` CSS class to host element
    - Render one `CoursePanelComponent` per valid course from `LearningGameService.getCourses()`; display "no courses available" placeholder when empty
    - On panel activation navigate to `/courses/:courseId/levels`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.7, 3.8_
  - [x] 14.5 Create Halloween theme SCSS in `frontend/src/styles/themes/halloween.scss`
    - Define dark background surfaces (`$fk-halloween-bg: #0d0d0d`), Halloween typography (`$fk-halloween-font`), at least one seasonal decorative element (e.g. pumpkin SVG background or border pattern) applied by `.fk-halloween-theme`
    - _Requirements: 3.2_
  - [x] 14.6 Implement `LevelDetailsComponent` in `features/learning-game/level-details.component.ts`
    - Display levels in ascending order; for each level render title + status chip (`locked` / `available` / `completed`); locked levels: `disabled` button + lock icon; available/completed: active launch button
    - On launch: emit level data to `GameFormatLauncherComponent`; on first visit with no progress: backend creates default record (level 0 available)
    - Display course-completion indicator when all levels are `completed`
    - _Requirements: 5.1, 5.2, 5.5, 5.6, 5.7, 5.8_
  - [x] 14.7 Implement `GameFormat` interface and `GAME_FORMAT_REGISTRY` in `features/learning-game/`
    - `game-format.model.ts`: `GameFormat` interface with `initialize(topicTitle, topicSummary, levelIndex): void` and `readonly levelComplete$: Observable<void>`
    - `game-format-registry.ts`: `GAME_FORMAT_REGISTRY: Readonly<Record<string, Type<GameFormat>>>` with `'antivirus-quest'` entry pointing to `AntivirusQuestComponent`
    - _Requirements: 6.1, 6.2, 6.3_
  - [x] 14.8 Implement `GameFormatSystemService` in `features/learning-game/game-format-system.service.ts`
    - On construction: validate all registry keys match `/^[a-zA-Z0-9-]{1,50}$/` and are unique; throw `Error` on duplicate or invalid identifier
    - `resolve(formatId)`: return `Type<GameFormat>` or throw if not found
    - _Requirements: 6.2, 6.3, 6.4, 6.7_
  - [x] 14.9 Implement `GameFormatLauncherComponent` in `features/learning-game/game-format-launcher.component.ts`
    - Use `ViewContainerRef.createComponent` to dynamically instantiate the resolved `GameFormat` type; call `instance.initialize()`; subscribe to `instance.levelComplete$` with `take(1)` and `takeUntilDestroyed()`
    - On completion: call `PATCH /api/v1/progress/:courseId/levels/:levelIndex` then navigate back to level-details page
    - On launch error: emit `@Output() launchFailed: EventEmitter<string>`; `LevelDetailsComponent` shows error message and stays on page
    - _Requirements: 6.4, 6.5, 6.6, 6.8, 5.6, 5.9_
  - [x] 14.10 Create `LearningHomeView` and `LevelDetailsView` thin view wrappers in `frontend/src/app/views/learning-game/`
    - Each view is a standalone component that extracts route params via `ActivatedRoute` and passes them as `@Input()` to the feature component; no business logic in views
    - Wire routes in `app.routes.ts` (already scaffolded in task 8.7)
    - _Requirements: 3.1, 5.1_
  - [x] 14.11 Write unit tests for learning platform services and components
    - `LearningGameService.deriveLevels`: output length equals topics length, status applied from progress
    - `GameFormatSystemService`: duplicate registry key throws at construction; unknown `formatId` throws on `resolve()`
    - `LearningGameHomeComponent`: renders zero-course placeholder when course list is empty
    - _Requirements: 4.2, 4.3, 6.2, 6.7, 3.7_
  - [x] 14.12 Write property-based test for Property 4 — course topic-to-level count and content preservation
    - **Property 4: Course Topic-to-Level Count and Content Preservation**
    - **Validates: Requirements 4.2, 4.3, 4.4**
    - Use fast-check: for any `Course` with 1–100 topics, `deriveLevels` returns exactly N levels, each `level.title === topics[i].topicTitle` and `level.topicSummary === topics[i].topicSummary`, in the same order

- [x] 15. Antivirus Quest game format
  - [x] 15.1 Scaffold `AntivirusQuestComponent` in `features/learning-game/antivirus-quest/`
    - Standalone; implements `GameFormat`; has `readonly levelComplete$` backed by a `Subject<void>`; injects `UnityBridgeService`, `AntivirusQuestService`, `EventBusService`
    - Register in `GAME_FORMAT_REGISTRY` with key `'antivirus-quest'`
    - _Requirements: 7.1, 7.2, 8.10_
  - [x] 15.2 Implement `AntivirusQuestService` in `features/learning-game/antivirus-quest/antivirus-quest.service.ts`
    - `countKeys(topicSummary)`: split on whitespace, filter empty tokens, clamp result to [1, 50]
    - `getEnvironmentIndex(levelIndex)`: return `levelIndex % 5`
    - `extractKeys(topicSummary)`: return ordered word array up to 50 words
    - `validateKeyArrangement(submission, topicSummary)`: compare submission array to canonical extraction element-by-element
    - _Requirements: 7.4, 7.10, 7.11, 9.1_
  - [x] 15.3 Implement game story introduction screen overlay
    - Angular standalone overlay component displayed in `AntivirusQuestComponent` on first Level launch of a Course (tracked via flag in service or progress record)
    - Display narrative: virus → zombies → collect ingredients → antivirus; dismiss button transitions to game
    - _Requirements: 7.1, 7.2_
  - [x] 15.4 Implement Key_Puzzle Angular overlay UI
    - On `EventBusService.on('OnKeyPuzzleStart')` from Unity, render puzzle overlay over Unity canvas; dismiss on failure (send `OnKeyPuzzleFailed` to Unity); award key on success (send `OnKeyPuzzleSolved` to Unity and reveal word)
    - _Requirements: 7.6, 7.7, 7.8_
  - [x] 15.5 Implement key inventory and word-ordering UI
    - Display collected key words as draggable chips (using `DragAndDropModule`); allow player to arrange them before the final door opens; submit arrangement for validation via `AntivirusQuestService.validateKeyArrangement`
    - On valid arrangement: send `OnArrangementValid` to Unity via `UnityBridgeService.sendToUnity`; on invalid: show error, preserve inventory, allow retry
    - _Requirements: 7.9, 7.10, 7.11_
  - [x] 15.6 Implement level-completion summary screen
    - Standalone overlay shown when `AntivirusQuestComponent` receives `OnLevelComplete` from Unity before emitting on `levelComplete$`
    - Display ingredient name (derived from `topicTitle`) and `topicSummary` text
    - _Requirements: 7.3, 7.12_
  - [x] 15.7 Wire `initialize()` to send Unity `InitLevel` payload
    - On `initialize(topicTitle, topicSummary, levelIndex)`: call `AntivirusQuestService` helpers to build payload; call `UnityBridgeService.sendToUnity('GameManager', 'InitLevel', JSON.stringify({ topicTitle, levelIndex, environmentIndex, keys, keyCount }))`
    - Load Unity build from path configured in `environment.ts`; show intro screen before Unity canvas becomes interactive
    - _Requirements: 7.4, 8.10, 9.1_
  - [x] 15.8 Subscribe to `EventBusService` `"OnLevelComplete"` to complete the level
    - In `AntivirusQuestComponent`: `EventBusService.on('OnLevelComplete').pipe(take(1), takeUntilDestroyed())` → show level-completion screen → emit on `levelComplete$`
    - _Requirements: 7.12, 8.10_
  - [x] 15.9 Write unit tests for `AntivirusQuestService` pure functions
    - `countKeys("")` returns 1; `countKeys("a b c")` returns 3; `countKeys` with 60 words returns 50
    - `getEnvironmentIndex(0)` returns 0; `getEnvironmentIndex(5)` returns 0; `getEnvironmentIndex(7)` returns 2
    - `validateKeyArrangement(extractKeys(s), s)` returns true for any non-empty string
    - _Requirements: 7.4, 7.10, 9.1_
  - [x] 15.10 Write property-based tests for Properties 1, 2, and 3
    - **Property 1: Key Count Clamping and Word Splitting** — Validates: Requirements 7.4
    - **Property 2: Level Environment Period-Five Cycling** — Validates: Requirements 9.1
    - **Property 3: Key Arrangement Round-Trip and Ordering** — Validates: Requirements 7.10, 7.11
    - Use fast-check with 100+ runs per property

- [x] 16. Vehicle platform feature
  - [x] 16.1 Define `VehicleConfig`, `VehiclePart`, `StyleType`, `DesignState`, `PartDesignState` frontend models in `shared/models/`
    - `vehicle-config.model.ts`: `VehicleConfig` (vehicleType, parts), `VehiclePart` (partName, styleTypes), `StyleType` (styleId, styleName, colors) — all `readonly`
    - `design-state.model.ts`: `PartDesignState` (partName, styleId, color, applied), `DesignState = PartDesignState[]`
    - _Requirements: 11.1, 11.7_
  - [x] 16.2 Implement `VehicleDesignService` in `features/car-configurator/vehicle-design.service.ts`
    - Maintain `DesignState` as an Angular `signal`; build factory-default state from `VehicleConfig` on init (first styleType, first color, `applied: false`)
    - `applyStyle(partName, styleId)`: update styleId, set `applied: true`; apply pending color if one was stored for this styleType
    - `applyColor(partName, color)`: if `applied`, update color immediately; otherwise store as pending color for next drop
    - `reset()`: restore factory-default state
    - _Requirements: 11.7, 12.2, 12.3, 12.5, 12.8_
  - [x] 16.3 Implement `CarConfiguratorService` in `features/car-configurator/car-configurator.service.ts`
    - `loadVehicleConfig()`: call `GET /api/v1/vehicle-config` (or served config endpoint); return `VehicleConfig`
    - `saveDesign(parts)`: call `PUT /api/v1/designs/:id`; enable place-order button on success
    - `placeOrder(parts)`: call `POST /api/v1/orders`; return order id; display confirmation
    - _Requirements: 10.4, 13.1, 13.2, 13.3, 13.4_
  - [x] 16.4 Implement `CarConfiguratorComponent` in `features/car-configurator/car-configurator.component.ts`
    - Two-panel layout: `ThreeJsSceneComponent` left, `CarPartSelectorComponent` right; below 992 px stack with scene above panel
    - Wire `DragAndDropService` drop events to `VehicleDesignService.applyStyle()`; subscribe to `DesignState` signal to update Three.js scene
    - Reset button → `VehicleDesignService.reset()`; save button → `CarConfiguratorService.saveDesign()`; place-order button → `CarConfiguratorService.placeOrder()` (disabled until design saved); display order confirmation with order ID
    - _Requirements: 10.1, 10.2, 10.4, 11.3, 12.4, 12.5, 13.1, 13.2, 13.3, 13.4, 13.7_
  - [x] 16.5 Create `CarStudioView` in `frontend/src/app/views/car-studio/` and wire route
    - Thin standalone wrapper; pass route params to `CarConfiguratorComponent`; render signout control in header
    - Confirm vehicle-platform route in `app.routes.ts` is wired to this view
    - _Requirements: 10.1, 10.6_
  - [x] 16.6 Write unit tests for `VehicleDesignService`
    - `reset()` restores first styleType + first color per part; `applyStyle()` updates only the targeted part; pending color is applied on next successful drop of its style type; color-only change without prior apply stores pending color
    - _Requirements: 11.7, 12.2, 12.3, 12.5, 12.8_

- [x] 17. Vehicle 3D scene integration
  - [x] 17.1 Configure `ThreeJsSceneComponent` for the vehicle configurator
    - Build `ThreeJsSceneConfig` input: camera at `{x:0, y:1.5, z:4}`, `lookAt: {x:0, y:0.5, z:0}`, ambient + directional lights with shadow casting, `OrbitControls` with unrestricted horizontal rotation and `maxPolarAngle: Math.PI / 2`
    - _Requirements: 12.4_
  - [x] 17.2 Implement vehicle model loading sequence in `CarConfiguratorComponent`
    - Show `LoaderComponent` while loading; call `ModelCacheService.load(MODEL_BASE_URL + vehicleModelFile)` with `MODEL_BASE_URL` from environment config; on success: add model to scene, hide loader
    - On failure (not found, 15 s timeout): hide loader, display in-viewport error message, emit `loadError` output
    - _Requirements: 10.3, 10.8, 16.1, 16.2, 16.7, 16.8_
  - [x] 17.3 Implement drop zone highlighting and rejection indicator
    - On drag start: `DragAndDropService.highlightDropZones(partName)` traverses Three.js scene, finds meshes with `userData.fkPart === partName`, applies highlight material; all other meshes get rejection-indicator material on hover
    - On drag end: `clearDropZoneHighlights()` restores original materials
    - _Requirements: 12.1, 12.6_
  - [x] 17.4 Implement real-time material update from `DesignState` signal
    - `applyDesignState(state)`: traverse scene, for each `THREE.Mesh` with `userData.fkPart` match, set `MeshStandardMaterial.color` and `needsUpdate = true`; called synchronously from the `CarConfiguratorComponent` effect on `DesignState` signal change
    - Material update from drop event must complete within 100 ms; color-swatch update must complete within 100 ms
    - _Requirements: 12.2, 12.3_
  - [x] 17.5 Implement reset scene state and factory-defaults restore
    - On `VehicleDesignService.reset()`: re-apply factory-default `DesignState` via `applyDesignState`; full scene material restore within 200 ms
    - _Requirements: 12.5_
  - [x] 17.6 Write unit tests for vehicle 3D scene integration
    - `applyDesignState` updates only meshes whose `userData.fkPart` matches a part in the state; drop zone highlight applies to correct meshes only; model load timeout emits `loadError` after 15 s
    - _Requirements: 12.1, 12.2, 16.8_

- [x] 18. Checkpoint — Ensure all feature tests pass, ask the user if questions arise.

- [x] 19. Configuration schema validators
  - [x] 19.1 Implement `validatePlatformConfig` as a standalone pure function in `frontend/src/app/core/`
    - Accepts `unknown`; throws descriptive `Error` if `platformType` is absent/empty/not in `PLATFORM_REGISTRY`, or `siteName` is absent/empty/exceeds 100 chars; returns typed `PlatformConfig` on success
    - Used by `PlatformConfigService.load()` (refactor to call this validator)
    - _Requirements: 1.1, 1.4, 1.5, 1.7, 1.8_
  - [x] 19.2 Implement `validateCourseConfig` as a pure function in `backend/src/config/course-loader.ts`
    - Extract inline validation logic from `CourseLoader` into a standalone exported function
    - Throws `ValidationError` with field name and reason for each invalid condition
    - _Requirements: 4.1, 4.11_
  - [x] 19.3 Implement `validateVehiclePartsConfig` as a pure function in `backend/src/config/vehicle-config-loader.ts`
    - Extract inline validation from `VehicleConfigLoader` into a standalone exported function; test each constraint independently: `vehicleType` enum, non-empty arrays, hex format, duplicate `styleId`
    - _Requirements: 11.1, 11.6_
  - [x] 19.4 Write unit tests for all three validators
    - Each validator: valid input passes, each invalid field condition produces the expected error message, boundary values (1-char names, 100-char siteName, 20-part array) pass validation
    - _Requirements: 1.7, 1.8, 4.1, 4.11, 11.1, 11.6_

- [x] 20. Developer documentation
  - [x] 20.1 Write `docs/developer-guide/game-format-interface.md`
    - Document the `GameFormat` TypeScript interface (all methods, parameters, return types, `levelComplete$` emission semantics)
    - Describe registration procedure: implement interface, add entry to `GAME_FORMAT_REGISTRY`, use identifier in `Course_Configuration`
    - Include a complete minimal example implementation
    - _Requirements: 17.1, 17.2_
  - [x] 20.2 Write `docs/developer-guide/adding-platform-types.md`
    - Five-step guide: create feature component → create view → add route → register in `PLATFORM_REGISTRY` → set `platformType` in config
    - Explain that no changes to existing platform code are required
    - _Requirements: 17.3_
  - [x] 20.3 Write `docs/developer-guide/configuration-schema-reference.md`
    - Document all three configuration schemas: `Platform_Configuration`, `Course_Configuration`, `Vehicle_Parts_Configuration`
    - For each field: name, type, allowed values, constraints, default (if any), and a usage example
    - _Requirements: 17.4_

- [x] 21. Backend route integration tests
  - [x] 21.1 Write integration tests for auth endpoints using `supertest`
    - `POST /api/v1/auth/register`: valid → 200; duplicate email → 409; invalid fields → 400 `VALIDATION_ERROR`
    - `POST /api/v1/auth/login`: correct credentials → token; wrong password → 401 (same message as unknown email); `POST /api/v1/auth/logout` invalidates token
    - _Requirements: 2.4, 2.5, 2.7, 2.8, 15.3, 15.4, 15.5_
  - [x] 21.2 Write integration tests for learning progress endpoints
    - `GET /api/v1/progress/:courseId` returns existing record; first access creates default (level 0 available)
    - `PATCH` marks level completed, unlocks next, sets `courseCompleted` on last level
    - _Requirements: 5.2, 5.3, 5.4, 5.7, 5.8, 15.3_
  - [x] 21.3 Write integration tests for vehicle design and order endpoints
    - `PUT /api/v1/designs/:id` saves; second save overwrites same record; `POST /api/v1/orders` returns order id with snapshot; `GET /api/v1/orders` returns all orders
    - _Requirements: 13.1, 13.2, 13.4, 13.5, 15.3_
  - [x] 21.4 Write integration tests for auth middleware on protected routes
    - Missing `Authorization` header → 401 `UNAUTHENTICATED`; invalidated token → 401; valid token → request passes through to controller
    - _Requirements: 2.10, 2.11, 15.4_

- [x] 22. Final checkpoint — Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP, but are strongly recommended before shipping
- Property-based tests (tasks 2.8, 5.7, 14.12, 15.10) depend on **fast-check**, which is not yet in the approved tech stack. Install it with `npm install --save-dev fast-check` in the backend workspace before running PBT tasks; confirm with the user before adding the dependency
- Each task references specific requirements for traceability; requirements without a matching task area (e.g. 16.x for 3D extensibility) are addressed inline in the engine module tasks
- Checkpoints 7, 13, 18, and 22 are synchronisation points; do not start the next group until all tests in the preceding group pass
- Unity WebGL build assets are not generated by these coding tasks; the Angular shell (tasks 15.x) provides the bridge; actual Unity project work is out of scope
- `MODEL_BASE_URL` and `ALLOWED_ORIGINS` must be set in `.env` before running integration tests; seed data from task 3.8 provides the dev credentials used in test fixtures

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3"] },
    { "id": 2, "tasks": ["1.4"] },
    { "id": 3, "tasks": ["1.5", "1.6"] },
    { "id": 4, "tasks": ["1.7"] },
    { "id": 5, "tasks": ["2.1", "8.1"] },
    { "id": 6, "tasks": ["2.2", "2.3", "2.4", "3.1", "8.2", "8.8", "10.1", "10.5", "11.1", "11.2"] },
    { "id": 7, "tasks": ["2.5", "3.2", "8.3", "8.4", "10.2", "10.3", "10.6", "12.1"] },
    { "id": 8, "tasks": ["2.6", "3.3", "3.4", "3.5", "3.6", "3.7", "8.5", "8.6", "10.4", "10.7", "11.3", "12.2"] },
    { "id": 9, "tasks": ["2.7", "2.8", "3.8", "3.9", "8.7", "8.9", "9.1", "10.8", "12.3", "12.4"] },
    { "id": 10, "tasks": ["4.1", "4.2", "5.1", "5.2", "6.1", "6.2", "6.3", "9.2", "12.5", "12.6"] },
    { "id": 11, "tasks": ["4.3", "4.5", "5.3", "5.4", "5.5", "5.6", "5.7", "6.4", "6.5"] },
    { "id": 12, "tasks": ["4.4", "6.6", "9.3"] },
    { "id": 13, "tasks": ["4.6"] },
    { "id": 14, "tasks": ["7"] },
    { "id": 15, "tasks": ["13"] },
    { "id": 16, "tasks": ["14.1", "14.5", "16.1"] },
    { "id": 17, "tasks": ["14.2", "14.3", "14.7", "16.2", "16.3"] },
    { "id": 18, "tasks": ["14.4", "14.6", "14.8", "15.1", "15.2", "17.1", "19.1", "19.2", "19.3"] },
    { "id": 19, "tasks": ["14.9", "14.11", "14.12", "15.3", "15.4", "15.5", "15.6", "15.7", "16.4", "17.2", "17.3"] },
    { "id": 20, "tasks": ["14.10", "15.8", "15.9", "15.10", "16.5", "16.6", "17.4", "17.5", "19.4"] },
    { "id": 21, "tasks": ["17.6"] },
    { "id": 22, "tasks": ["18"] },
    { "id": 23, "tasks": ["20.1", "20.2", "20.3", "21.1", "21.2", "21.3", "21.4"] },
    { "id": 24, "tasks": ["22"] }
  ]
}
```
