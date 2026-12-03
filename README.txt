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
│       ├── shared/           Reusable components
│       ├── modules/          Self-contained building blocks
│       ├── features/         Use-case orchestrators
│       └── views/            Thin routed page wrappers
│
├── resources/                Binary assets
├── docs/                     Architecture diagrams and API docs
├── start-backend.bat / .sh
├── start-frontend.bat / .sh
├── stop-backend.bat / .sh
└── stop-frontend.bat / .sh


--------------------------------------------------------------------------------
  QUICK START
--------------------------------------------------------------------------------

  1. cd backend && npm install
  2. cd frontend && npm install
  3. Run start-backend.bat (or .sh)
  4. Run start-frontend.bat (or .sh)
  5. Open http://localhost:4200

  Switch platforms by editing:
    frontend/public/assets/config/platform.config.json

================================================================================
  FluxKit Skeleton — Kiroween 2026
================================================================================
