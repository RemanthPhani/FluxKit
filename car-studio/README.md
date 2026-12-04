# App 2 — Vehicle Design Studio

**FluxKit Auto Studio** — a real-time 3D car configurator where customers build their vehicle and place a manufacturing order.

## What it is

Authenticated users see a bare car frame on a glowing turntable surrounded by **24 parts**: engine, gearbox, battery, bumpers, wheels, seats, dashboard, and more. They drag each part onto the frame to build their car, review the specs and price summary, then place an order.

The parts catalogue lives in a text file — a different manufacturer could swap in their own catalogue without touching any code.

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
  "platformType": "vehicle-platform",
  "siteName": "FluxKit Auto Studio"
}
```

This is the **only difference** between this app and the Learning Game Platform. Same skeleton, same backend, same 3D engine — different platformType.

## Parts catalogue

All vehicle parts, prices, weights, and options are defined in:

```
backend/vehicle-parts.json
```

Edit this file to change the catalogue. No code changes required.

## Key source files

| File | Purpose |
|------|---------|
| `frontend/src/app/features/car-configurator/` | 3D assembly scene, part wiring, orders |
| `frontend/src/app/features/car-configurator/assembly/` | 24-part procedural build system |
| `frontend/src/app/features/car-configurator/car-model/` | Car body geometry and materials |
| `backend/vehicle-parts.json` | Parts catalogue (prices, weights, options) |
| `backend/src/api/routes/designs.routes.ts` | Saved designs API |
| `backend/src/api/routes/order.routes.ts` | Manufacturing order API |

## API endpoints used by this app

```
GET    /api/v1/vehicle-config        Get parts catalogue
GET    /api/v1/design                Get active design
PUT    /api/v1/design                Save active design
GET    /api/v1/designs               List saved named designs
POST   /api/v1/designs               Create named design
PUT    /api/v1/designs/:id           Update named design
DELETE /api/v1/designs/:id           Delete named design
POST   /api/v1/orders                Place manufacturing order
GET    /api/v1/orders                List all orders
```
