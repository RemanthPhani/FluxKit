# App 1 — Learning Game Platform

**FluxKit Academy** — an educational website where learners complete courses by playing 3D games.

## What it is

Concepts are taught through interactive gameplay rather than passive reading. Players navigate a zombie-shooter arena called **Antivirus Quest**, collect words as loot, and reconstruct lesson sentences to complete each level.

The first course teaches **Kiro** itself: steering, specs, agents, hooks, and MCP — one level per topic.

## How to run this app

1. Copy `platform.config.json` from this folder into `../frontend/public/assets/config/`
2. From the repo root, start the servers:

```bash
# Windows
start-backend.bat
start-frontend.bat

# macOS / Linux
./start-backend.sh
./start-frontend.sh
```

3. Open http://localhost:4200
4. Sign in with any name or use `dev@fluxkit.dev`

## Platform config

The `platform.config.json` in this folder contains:

```json
{
  "platformType": "learning-game",
  "siteName": "FluxKit Academy"
}
```

This is the **only difference** between this app and the Car Studio. The skeleton detects the `platformType` at startup, loads the correct routes, and gates all pages via the platform guard.

## Adding a new course

Create a new JSON file in `../backend/courses/`:

```json
{
  "courseTitle": "My Course",
  "gameFormat": "antivirus-quest",
  "topics": [
    {
      "topicTitle": "Topic 1",
      "topicSummary": "Each word in this summary becomes one collectible key in the game."
    }
  ]
}
```

Restart the backend. The course appears on the home page immediately — no code changes.

## Key source files

| File | Purpose |
|------|---------|
| `frontend/src/app/features/learning-game/` | Course grid, level progress, game launcher |
| `frontend/src/app/features/learning-game/antivirus-quest/` | The 3D zombie shooter game |
| `backend/courses/` | Course config JSON files |
| `backend/src/api/routes/course.routes.ts` | Course and progress API |
