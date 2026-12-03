# FluxKit — Backend Guidelines

## Project Setup

- Runtime: Node.js 20 LTS with TypeScript 5.x.
- Entry point: `backend/src/index.ts`, compiled to `backend/dist/`.
- Use `ts-node` for development and `tsc` for production builds.
- Environment variables are loaded via `dotenv` from a `.env` file (never committed — add to `.gitignore`).

## Express Application Structure

```
Request
  → Middleware (auth, validation, error handling)
  → Router (routes/)
  → Controller (controllers/)   ← thin; extracts req/res, calls service
  → Service (services/)         ← business logic; pure TypeScript
  → Repository (repositories/)  ← all DB access
  → Model (models/)             ← TypeScript interfaces and schema types
```

### Controllers

- Controllers only extract request data, call a service method, and send the response.
- No business logic. No DB calls. No conditionals beyond HTTP status selection.
- Always use `async/await`. Wrap in try/catch and delegate to the error middleware.

```ts
// Good
export const getCarConfig = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const config = await carConfigService.getById(req.params.id);
    res.json(config);
  } catch (err) {
    next(err);
  }
};
```

### Services

- Pure business logic. No `req`/`res` imports — services do not know about HTTP.
- Services call repositories, never raw DB clients.
- Throw typed errors (define error classes in `utils/errors.ts`). The error middleware catches and formats them.

### Repositories

- All database reads and writes happen here.
- For in-memory DB: use a Map-based store initialized in `config/db.ts`.
- For PostgreSQL (future): use parameterized queries. No string concatenation in queries.
- Each repository has a corresponding interface (e.g., `ICarConfigRepository`) so it can be swapped without changing services.

## API Design

- RESTful conventions:
  - `GET /api/v1/<resource>` — list
  - `GET /api/v1/<resource>/:id` — single item
  - `POST /api/v1/<resource>` — create
  - `PUT /api/v1/<resource>/:id` — full update
  - `PATCH /api/v1/<resource>/:id` — partial update
  - `DELETE /api/v1/<resource>/:id` — delete
- All responses are JSON.
- Successful responses include a `data` key. Errors include `error.code` and `error.message`.
- API versioning via URL prefix: `/api/v1/`.

## Middleware

- **Error middleware** (`error.middleware.ts`): catches all errors, logs them, returns a consistent JSON error shape.
- **Validation middleware**: validate request bodies with a schema library. Ask user before adding one (e.g., Zod, Joi).
- **CORS middleware**: configure allowed origins from environment variables, not hardcoded.
- Middleware order: CORS → body-parser → routes → error handler.

## Security Basics

- Sanitize and validate all input before processing.
- Never expose stack traces or internal error details in production responses.
- Use `helmet` for HTTP security headers. (Ask user before adding.)
- Rate limiting on public endpoints. (Ask user before adding.)
- No secrets in source code. All credentials via environment variables.

## In-Memory DB Guidelines

- Use a plain `Map<string, T>` or `Map<string, T[]>` per entity, initialized in `config/db.ts`.
- Generate IDs with `crypto.randomUUID()` (Node built-in, no package needed).
- The in-memory store is a singleton exported from `config/db.ts`. Never instantiate it elsewhere.
- Write repository methods that accept and return plain TypeScript objects — not store-specific constructs.
- When migrating to PostgreSQL, only the repository files change. Services and controllers remain untouched.

## Testing

- Use Jest. Test files mirror the `src/` structure under `backend/tests/`.
- Unit test services and repositories. Integration-test routes.
- Mock repositories when unit testing services.
- Aim for 80%+ coverage on `services/` and `repositories/`.
