================================================================================
  FLUXKIT — SKELETON CREW
  A configuration-driven, two-platform web application template
================================================================================

  "Build a skeleton code template lean enough to be clear but flexible enough
   to support various use cases. Show its versatility with two distinct
   applications from your foundation."
                                                        — Skeleton Crew brief


--------------------------------------------------------------------------------
  WHAT IS THIS?
--------------------------------------------------------------------------------

FluxKit Skeleton is a single Angular + Node.js codebase that runs as two
completely different websites — switched by editing ONE JSON file.

  Platform 1 — Learning Game Platform
    A Halloween-themed educational website where learners progress through
    courses by playing a 3D zombie-shooter game (Antivirus Quest). Course
    content is loaded from JSON config files. No code changes required to add
    new courses or new game formats.

  Platform 2 — Vehicle Design & Order Platform
    A real-time 3D car configurator where authenticated users drag and drop
    parts onto a procedurally-built car model, save their design, and place
    a manufacturing order.

Both platforms share:
  - A common authentication system (open-access: name or email, no password)
  - The same in-memory database layer (repository pattern, PostgreSQL-ready)
  - Three.js 3D engine module
  - Unity WebGL bridge module
  - HUD and Loader UI modules
  - Drag-and-drop interaction module
  - One Express REST API backend

The skeleton is the common foundation. The platforms are the two applications
built on top of it.


--------------------------------------------------------------------------------
  PROJECT STRUCTURE
--------------------------------------------------------------------------------

FluxKit/
├── backend/                  Node.js / Express REST API
│   ├── src/
│   │   ├── api/
│   │   │   ├── controllers/  Thin HTTP handlers (no business logic)
│   │   │   ├── middleware/   Auth, CORS, error handling
│   │   │   └── routes/       Express route definitions
│   │   ├── config/           DB singleton, course loader, vehicle config loader
│   │   ├── models/           TypeScript interfaces for all entities
│   │   ├── repositories/     All database reads and writes (in-memory Maps)
│   │   ├── services/         Business logic (no HTTP concerns)
│   │   └── utils/            Error classes, response formatters
│   ├── courses/              Course config JSON files (one file = one course)
│   ├── vehicle-parts.json    Vehicle parts configuration
│   ├── .env                  Environment variables (port, origins, paths)
│   └── tests/                Jest tests mirroring src/ structure
│
├── frontend/                 Angular 21 single-page application
│   ├── public/
│   │   └── assets/
│   │       └── config/
│   │           └── platform.config.json   <-- THE SWITCH (edit this)
│   └── src/app/
│       ├── core/             Singleton services, guards, interceptors
│       ├── shared/           Reusable components (spooky-backdrop, spooky-gate,
│       │                       form-error, startup-failure)
│       ├── modules/          Self-contained building blocks
│       │   ├── character/    man-running, zombie-running, zombie-screaming
│       │   ├── combat/       shooting
│       │   ├── engine/       three-js-scene, unity-bridge
│       │   ├── interaction/  drag-and-drop, car-part-selector, ingredient-picker
│       │   └── ui/           hud, loader
│       ├── features/         Use-case orchestrators
│       │   ├── learning-game/      Course grid, level progress, game launcher,
│       │   │   └── antivirus-quest/  Zombie shooter game format
│       │   └── car-configurator/   3D car assembly, drag-drop wiring, orders
│       └── views/            Thin routed page wrappers
│
├── resources/                Binary assets (3D models, audio, video, Unity builds)
├── docs/                     Architecture diagrams and API docs
│
├── skeleton/                 ← Foundation docs (Skeleton Crew requirement)
├── learning-game/            ← App 1 config + runbook (platformType: learning-game)
├── car-studio/               ← App 2 config + runbook (platformType: vehicle-platform)
│
├── start-backend.bat / .sh   Start the backend server
├── start-frontend.bat / .sh  Start the frontend dev server
├── stop-backend.bat / .sh    Stop the backend server
└── stop-frontend.bat / .sh   Stop the frontend server


--------------------------------------------------------------------------------
  PREREQUISITES
--------------------------------------------------------------------------------

  Node.js    v20 LTS or higher  (tested on v24)
  npm        v9 or higher
  Angular CLI  installed globally is optional — npx handles it via package.json

  Check your versions:
    node --version
    npm --version


--------------------------------------------------------------------------------
  FIRST-TIME SETUP
--------------------------------------------------------------------------------

  Run these once after cloning. You need to install dependencies for both
  the backend and the frontend separately.

  Step 1 — Install backend dependencies
    cd backend
    npm install

  Step 2 — Install frontend dependencies
    cd frontend
    npm install

  That is all. No database setup. No environment services. The backend uses
  an in-memory store that seeds itself on startup.


--------------------------------------------------------------------------------
  CHOOSING YOUR PLATFORM
--------------------------------------------------------------------------------

  Edit this one file to switch between the two platforms:

    frontend/public/assets/config/platform.config.json

  Or copy the ready-made config from the app folders:

    learning-game/platform.config.json   → runs the Learning Game Platform
    car-studio/platform.config.json      → runs the Vehicle Design Studio

  Learning Game Platform (Halloween-themed):
    {
      "platformType": "learning-game",
      "siteName": "FluxKit Academy"
    }

  Vehicle Design Platform:
    {
      "platformType": "vehicle-platform",
      "siteName": "FluxKit Auto Studio"
    }

  Rules:
    - platformType must exactly match a key in frontend/src/app/core/platform-registry.ts
    - siteName must be between 1 and 100 characters
    - If either field is missing or invalid, the app shows a startup failure screen

  The Angular dev server picks up this file as a static asset — no rebuild
  needed when you change it. Just save the file and refresh the browser.


--------------------------------------------------------------------------------
  STARTING THE SERVERS
--------------------------------------------------------------------------------

  You need two terminals: one for the backend, one for the frontend.
  The frontend proxies all /api requests to the backend on port 3000.

  ── OPTION A: Batch scripts (Windows) ──────────────────────────────────────

  Double-click or run from a terminal:

    start-backend.bat     Starts the backend on port 3000
    start-frontend.bat    Starts the frontend dev server on port 4200

  Each script opens in its own window and runs until you close it.

  ── OPTION B: Shell scripts (macOS / Linux / WSL) ──────────────────────────

  Make executable once (if needed):
    chmod +x start-backend.sh start-frontend.sh

  Then run in two separate terminals:
    ./start-backend.sh
    ./start-frontend.sh

  ── OPTION C: Manual commands ───────────────────────────────────────────────

  Terminal 1 — Backend:
    cd backend
    npm run dev

  Terminal 2 — Frontend:
    cd frontend
    npx ng serve --proxy-config proxy.conf.json

  ── Once both are running ───────────────────────────────────────────────────

  Frontend (browser):   http://localhost:4200
  Backend (API):        http://localhost:3000/api/v1/health

  The health endpoint returns: { "data": { "status": "ok" } }


--------------------------------------------------------------------------------
  STOPPING THE SERVERS
--------------------------------------------------------------------------------

  ── Batch scripts (Windows) ─────────────────────────────────────────────────

    stop-backend.bat      Kills the process on port 3000
    stop-frontend.bat     Kills the process on port 4200

  ── Shell scripts (macOS / Linux / WSL) ─────────────────────────────────────

    ./stop-backend.sh
    ./stop-frontend.sh

  ── Manual ──────────────────────────────────────────────────────────────────

  In each terminal window: press Ctrl + C


--------------------------------------------------------------------------------
  BACKEND CONFIGURATION (.env)
--------------------------------------------------------------------------------

  File: backend/.env

    PORT=3000
      Port the Express server listens on.

    ALLOWED_ORIGINS=http://localhost:4200
      Comma-separated list of allowed CORS origins.
      Example for multiple: http://localhost:4200,https://myapp.com

    COURSES_CONFIG_DIR=./courses
      Path to the directory containing course JSON files.
      Relative to the backend/ folder.

    VEHICLE_CONFIG_PATH=./vehicle-parts.json
      Path to the vehicle parts configuration JSON file.
      Relative to the backend/ folder.

  The .env file is not committed to source control. Never commit secrets.


--------------------------------------------------------------------------------
  ADDING A NEW COURSE (Learning Platform)
--------------------------------------------------------------------------------

  1. Create a new JSON file in backend/courses/
     The filename (without .json) becomes the courseId.

     Example: backend/courses/intro-to-networking.json

       {
         "courseTitle": "Introduction to Networking",
         "gameFormat": "antivirus-quest",
         "topics": [
           {
             "topicTitle": "What is TCP/IP?",
             "topicSummary": "TCP IP is the protocol suite that powers the internet."
           },
           {
             "topicTitle": "DNS Explained",
             "topicSummary": "DNS translates domain names into IP addresses."
           }
         ]
       }

  2. Restart the backend server.

  3. The new course appears on the home page immediately. No code changes.

  Field rules:
    courseTitle    Required. 1–200 characters.
    gameFormat     Required. Must match a key in game-format.registry.ts.
    topics         Required. 1–100 items.
    topicTitle     Required per topic. 1–200 characters.
    topicSummary   Optional per topic. Up to 2000 characters.
                   Each word in this string becomes one collectible key in the game.


--------------------------------------------------------------------------------
  ADDING A NEW PLATFORM TYPE
--------------------------------------------------------------------------------

  1. Create a feature component in frontend/src/app/features/<platform-name>/
  2. Create a view in frontend/src/app/views/<platform-name>/
  3. Add the route in frontend/src/app/app.routes.ts wrapped in
     platformGuard('<platform-name>')
  4. Add the identifier to frontend/src/app/core/platform-registry.ts:
       'my-platform': true
  5. Set "platformType": "my-platform" in platform.config.json

  No changes to any existing platform, service, or the bootstrap mechanism.


--------------------------------------------------------------------------------
  ADDING A NEW GAME FORMAT
--------------------------------------------------------------------------------

  1. Create an Angular component that implements the GameFormat interface:
       frontend/src/app/features/learning-game/game-format.model.ts

     The interface requires:
       initialize(topicTitle: string, topicSummary: string, levelIndex: number): void
       readonly levelComplete$: Observable<void>

  2. Register it in:
       frontend/src/app/features/learning-game/game-format.registry.ts

       import { MyFormatComponent } from './my-format/my-format.component';

       export const GAME_FORMAT_REGISTRY = {
         'antivirus-quest': AntivirusQuestComponent,
         'my-format': MyFormatComponent,   // <-- add this
       };

  3. Use the identifier in a course config JSON:
       "gameFormat": "my-format"

  No changes to AntivirusQuestComponent, GameFormatLauncherComponent,
  or the learning platform.


--------------------------------------------------------------------------------
  RUNNING TESTS
--------------------------------------------------------------------------------

  Backend (Jest):
    cd backend
    npm test

  Frontend (Jest with Angular preset):
    cd frontend
    npm test

  Backend test structure mirrors src/:
    backend/tests/services/      Unit tests for business logic
    backend/tests/repositories/  Unit tests for data access
    backend/tests/api/routes/    Integration tests for HTTP endpoints
    backend/tests/utils/         Unit and property-based tests for utilities


--------------------------------------------------------------------------------
  PRODUCTION BUILD
--------------------------------------------------------------------------------

  Frontend:
    cd frontend
    npm run build
    Output: frontend/dist/frontend/browser/

  Backend:
    cd backend
    npm run build
    Output: backend/dist/
    Start with: node dist/index.js  (uses npm start)

  For production deployment, see: deploy.sh and nginx.conf in the project root.
  Process management config (PM2): ecosystem.config.cjs


--------------------------------------------------------------------------------
  API ENDPOINTS REFERENCE
--------------------------------------------------------------------------------

  All endpoints are under /api/v1/. Protected endpoints require:
    Authorization: Bearer <token>

  Auth (public)
    POST  /api/v1/auth/login      Submit name or email to get a session token
    POST  /api/v1/auth/logout     Invalidate the current session token (protected)

  Learning Platform
    GET   /api/v1/courses                              List all courses
    GET   /api/v1/progress/:courseId                   Get or create level progress
    PATCH /api/v1/progress/:courseId/levels/:index     Mark a level completed

  Vehicle Platform
    GET   /api/v1/vehicle-config                       Get vehicle parts config
    GET   /api/v1/design                               Get current active design
    PUT   /api/v1/design                               Save current active design
    GET   /api/v1/designs                              List all saved named designs
    POST  /api/v1/designs                              Create a named design
    PUT   /api/v1/designs/:id                          Update a named design
    DELETE /api/v1/designs/:id                         Delete a named design
    POST  /api/v1/orders                               Place a manufacturing order
    GET   /api/v1/orders                               List all orders

  Health
    GET   /api/v1/health                               Server status check (public)


--------------------------------------------------------------------------------
  DEV SEED DATA
--------------------------------------------------------------------------------

  The backend seeds one development user on every startup:

    Email / Name:  dev@fluxkit.dev
    Password:      (none — any non-empty input logs you in)

  On the login page, type dev@fluxkit.dev (or any name) and press Enter the Crypt.


--------------------------------------------------------------------------------
  TECH STACK SUMMARY
--------------------------------------------------------------------------------

  Frontend
    Angular 21+       Standalone components, signals, lazy routing
    TypeScript 5.x    Strict mode
    Three.js r187+    3D rendering (car configurator, game scenes)
    Bootstrap 5.x     Grid and utility classes
    Unity WebGL       Complex game scenes via UnityBridgeComponent

  Backend
    Node.js v20 LTS   Runtime
    TypeScript 5.x    Strict mode
    Express 4.x       HTTP server and routing
    In-memory Maps    Default data store (no DB setup required)

  Testing
    Jest              Both frontend and backend
    fast-check        Property-based tests for critical logic


--------------------------------------------------------------------------------
  QUICK REFERENCE — SCRIPTS AT A GLANCE
--------------------------------------------------------------------------------

  Windows (.bat)                  macOS / Linux (.sh)
  ───────────────────────────     ───────────────────────────
  start-backend.bat               ./start-backend.sh
  start-frontend.bat              ./start-frontend.sh
  stop-backend.bat                ./stop-backend.sh
  stop-frontend.bat               ./stop-frontend.sh

  npm scripts (run from each folder)
  ────────────────────────────────────
  npm run dev       Start dev server (backend only)
  npm run build     Compile TypeScript to dist/
  npm start         Run compiled build (backend only)
  npm test          Run Jest test suite
  npm run lint      Run ESLint
  npm run format    Run Prettier


================================================================================
  FluxKit Skeleton — Kiroween 2026
================================================================================

  License: MIT — see LICENSE file
  GitHub:  https://github.com/RemanthPhani/FluxKit

  Skeleton folder:      /skeleton/
  App 1 (Learning):     /learning-game/
  App 2 (Car Studio):   /car-studio/
