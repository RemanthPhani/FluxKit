# FluxKit — Database Guidelines

## Current Default: In-Memory DB

FluxKit starts with an in-memory data store. This keeps setup zero-friction for development and demos.

### Implementation

The in-memory store is a singleton module at `backend/src/config/db.ts`.

```ts
// backend/src/config/db.ts
export const db = {
  carConfigs: new Map<string, CarConfig>(),
  players:    new Map<string, Player>(),
  recipes:    new Map<string, Recipe>(),
  ingredients: new Map<string, Ingredient>(),
};
```

### Rules for In-Memory Usage

- **All reads and writes go through repository files only.** No direct `db` import in services or controllers.
- Use `crypto.randomUUID()` to generate IDs (no external package needed).
- Seed data (for development/testing) lives in `backend/src/config/seed.ts`, called once on startup.
- The store is **not persistent across restarts** — that is expected and by design at this stage.

### Repository Pattern (In-Memory)

```ts
// backend/src/repositories/car-config.repository.ts
import { db } from '../config/db';
import type { CarConfig } from '../models/car-config.model';

export const carConfigRepository = {
  findAll: (): CarConfig[] => Array.from(db.carConfigs.values()),
  findById: (id: string): CarConfig | undefined => db.carConfigs.get(id),
  create: (config: Omit<CarConfig, 'id'>): CarConfig => {
    const newConfig: CarConfig = { ...config, id: crypto.randomUUID() };
    db.carConfigs.set(newConfig.id, newConfig);
    return newConfig;
  },
  update: (id: string, updates: Partial<CarConfig>): CarConfig | undefined => {
    const existing = db.carConfigs.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates };
    db.carConfigs.set(id, updated);
    return updated;
  },
  delete: (id: string): boolean => db.carConfigs.delete(id),
};
```

This exact interface is what services call. When switching to PostgreSQL, only this file changes.

---

## Upgrade Path: PostgreSQL

### When to Upgrade

Switch from in-memory to PostgreSQL when **any** of these conditions are met:
- Data must survive server restarts
- More than one backend instance is needed (horizontal scaling)
- Complex relational queries are needed (joins, aggregations)
- Dataset exceeds ~50,000 records
- The user explicitly requests it

**Always confirm with the user before beginning the migration.**

### Migration Strategy (zero-service-change goal)

1. Add a PostgreSQL connection (using `pg` or an ORM — ask user before choosing).
2. Create schema migration files in `backend/src/config/migrations/`.
3. Rewrite repository files to use parameterized SQL queries or the ORM.
4. Keep the same repository interface — services and controllers are **not touched**.
5. Update `backend/src/config/db.ts` to export the PG pool instead of the Maps.
6. Run all existing repository-level tests to verify equivalence.

### PostgreSQL Rules (when active)

- **Always use parameterized queries.** Never concatenate user input into SQL strings.
- Connection strings come from environment variables (`DATABASE_URL`), never hardcoded.
- Run migrations on startup using a migration runner. Never modify the schema by hand in production.
- Use `snake_case` for table and column names (PostgreSQL convention).
- Map between `snake_case` DB columns and `camelCase` TypeScript properties in the repository layer.

---

## Entity Overview (starting schema)

| Entity | In-Memory Map Key | Description |
|---|---|---|
| `CarConfig` | `carConfigs` | Customer car build configuration |
| `Player` | `players` | Learning game player profile and progress |
| `Order` | `orders` | Submitted car build requests |
| `CourseProgress` | `courseProgress` | Player-to-course completion tracking |

New entities require a new Map entry in `db.ts`, a model file in `models/`, and a repository file in `repositories/`. Always do all three together.
