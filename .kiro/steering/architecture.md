# FluxKit — Architecture & Folder Structure

## Top-Level Structure

```
FluxKit/
├── backend/          # Node.js REST API server
├── frontend/         # Angular single-page application
├── resources/        # Binary assets (3D models, audio, video)
├── docs/             # Architecture diagrams, API docs, module docs
└── .kiro/            # Kiro configuration and steering files
```

## Backend Structure (`backend/`)

```
backend/
├── src/
│   ├── api/
│   │   ├── routes/         # Express route definitions (one file per domain)
│   │   ├── controllers/    # Request handlers; thin, delegate to services
│   │   └── middleware/     # Auth, validation, error handling middleware
│   ├── services/           # Business logic; no HTTP concerns here
│   ├── repositories/       # Data access layer; all DB queries live here
│   ├── models/             # TypeScript interfaces and data-shape types
│   ├── config/             # Environment config, DB init, app settings
│   └── utils/              # Pure helper functions (no side effects)
└── tests/                  # Jest test files mirroring src/ structure
```

## Frontend Structure (`frontend/src/app/`)

```
frontend/src/app/
├── core/                   # Singleton services, guards, interceptors (imported once in AppModule)
│   ├── guards/
│   ├── interceptors/
│   └── services/
├── shared/                 # Reusable UI pieces used across multiple features
│   ├── components/
│   ├── directives/
│   ├── pipes/
│   └── models/
├── modules/                # Self-contained feature modules (the building blocks)
│   ├── character/
│   │   ├── man-running/
│   │   ├── zombie-running/
│   │   └── zombie-screaming/
│   ├── combat/
│   │   └── shooting/
│   ├── interaction/
│   │   ├── drag-and-drop/
│   └── car-part-selector/
│   ├── engine/
│   │   ├── three-js-scene/
│   │   └── unity-bridge/
│   └── ui/
│       ├── hud/
│       └── loader/
├── features/               # Use-case orchestrators; they compose modules
│   ├── learning-game/
│   └── car-configurator/
└── views/                  # Routed page components (thin wrappers around features)
    ├── home/
    ├── learning-game/
    ├── car-studio/
    └── not-found/
```

## Styles Structure (`frontend/src/styles/`)

```
styles/
├── base/           # Reset, typography, variables, breakpoints
├── themes/         # Per-use-case or dark/light theme overrides
├── components/     # Component-scoped style overrides for Bootstrap
└── utilities/      # Custom utility classes (gap helpers, z-index scale, etc.)
```

## Resources Structure (`resources/`)

```
resources/
├── 3d-models/
│   ├── characters/     # Player, NPC, zombie models (.glb, .gltf)
│   ├── vehicles/       # Car body, wheels, interior parts
│   └── environments/   # Game levels, backgrounds
├── audio/
│   ├── music/          # Background tracks
│   └── sfx/            # Sound effects (footsteps, shooting, screams)
├── video/
│   ├── cutscenes/      # In-game video sequences
│   └── tutorials/      # Onboarding and how-to videos
└── unity-builds/       # Exported Unity WebGL builds per scene
```

## Architectural Rules

1. **Views are dumb.** A view only imports a feature component and passes route params. No business logic.
2. **Features orchestrate.** A feature component composes modules and owns the use-case-specific state.
3. **Modules are isolated.** A module must not import from another module. Shared logic goes to `shared/` or `core/`.
4. **Repositories own data.** No service or controller writes raw DB queries. All DB access flows through the repository layer.
5. **Resources stay out of `src/`.** Binary files (models, audio, video) live in `resources/`, never committed into the app source.
