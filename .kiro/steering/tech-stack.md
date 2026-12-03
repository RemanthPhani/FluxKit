# FluxKit — Approved Tech Stack

## Frontend

| Technology | Version Target | Role |
|---|---|---|
| Angular | 17+ (standalone components preferred) | SPA framework, routing, DI |
| TypeScript | 5.x | Primary language for all frontend code |
| HTML5 | — | Templates; semantic elements required |
| CSS3 | — | Component styles via Angular's `styleUrls` |
| Bootstrap | 5.x | Responsive grid, utility classes, base components |
| Three.js | r160+ | 3D rendering, scene management, model loading |
| Unity WebGL | 2022 LTS | Complex game scenes exported as WebGL builds |

## Backend

| Technology | Version Target | Role |
|---|---|---|
| Node.js | 20 LTS | Runtime |
| TypeScript | 5.x | Primary language (compiled with `tsc` or `ts-node`) |
| Express | 4.x | HTTP server and routing |
| In-memory DB | `lowdb` or plain JS Maps | Default data store for development and low-data scenarios |
| PostgreSQL | 15+ | Upgrade target when persistent or relational data is needed |

## Dev Tooling

| Tool | Role |
|---|---|
| Angular CLI | Scaffolding, build, serve |
| ESLint + Prettier | Linting and formatting for all TS/HTML files |
| Jest | Unit tests for both frontend and backend |
| Webpack (via Angular) | Frontend bundling |

## Rules for Adding New Technology

- **Never add a new npm package or framework without user confirmation.**
- When a gap is identified (e.g., a physics engine, a charting library, a WebSocket library), propose it to the user, explain the need, and wait for approval.
- After approval, document the addition in this file and generate a steering update if significant.

## Three.js vs Unity — When to Use Which

- **Three.js**: UI-integrated 3D (product configurators, lightweight scenes). Full Angular lifecycle integration. Preferred for the car configurator.
- **Unity WebGL**: Complex, gameplay-heavy scenes (zombie shooter, platformer levels). Embedded via `<canvas>` with a thin Angular bridge service. Preferred for the learning game's game scenes.
- Both can run on the same page via the `unity-bridge` and `three-js-scene` modules.

## Database Upgrade Trigger

Switch from in-memory DB to PostgreSQL when **any** of the following is true:
- Data must survive server restarts
- More than one server instance is needed
- Data relationships require joins across more than two entities
- Dataset exceeds ~50,000 records

Always ask the user before making the switch.
