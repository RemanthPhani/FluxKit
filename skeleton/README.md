# FluxKit — Skeleton

This is the **shared foundation** that powers both FluxKit applications.

The skeleton is not an app itself — it is the infrastructure both apps are built on top of. Switching between apps requires editing a single JSON file.

## What the skeleton provides

| Layer | What it includes |
|-------|----------------|
| Auth | Sign-in, session tokens, route guards, auth interceptor |
| 3D Engine | Three.js renderer, camera, lights, model cache, raycasting |
| Unity Bridge | WebGL embed and two-way message bus |
| Backend API | Express + in-memory DB, repository pattern (PostgreSQL-ready) |
| Event Bus | Cross-feature communication |
| UI Modules | HUD, loader, form-error, startup-failure |
| Interaction | Drag-and-drop, snap-to-place, part/ingredient pickers |
| Characters | Man-running, zombie-running, zombie-screaming modules |
| Combat | Shooting mechanic module |
| Config loader | Platform type validation, app registry, startup guard |

## Folder structure

```
FluxKit/
├── backend/          Node.js / Express REST API
├── frontend/         Angular 21 SPA
├── resources/        3D models, audio, Unity builds
├── docs/             Architecture docs
├── skeleton/         ← you are here
├── learning-game/    App 1 — Learning Game Platform
└── car-studio/       App 2 — Vehicle Design Studio
```

## The one-file switch

To select which application runs, edit:

```
frontend/public/assets/config/platform.config.json
```

See `learning-game/` and `car-studio/` folders for the exact config for each app.

## Running the skeleton

```bash
# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install

# Start both servers (Windows)
start-backend.bat
start-frontend.bat

# Start both servers (macOS / Linux)
./start-backend.sh
./start-frontend.sh
```

Frontend: http://localhost:4200  
Backend health: http://localhost:3000/api/v1/health

## Tech stack

- **Frontend:** Angular 21, TypeScript 5, Three.js r187+, Bootstrap 5
- **Backend:** Node.js 20 LTS, Express 4, TypeScript 5, in-memory Maps
- **Testing:** Jest (both frontend and backend)
- **Built with:** Kiro AI IDE — spec-first development
