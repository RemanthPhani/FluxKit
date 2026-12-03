# FluxKit — Frontend Guidelines

## Angular

### Component Rules

- Prefer **standalone components** (Angular 17+) for new modules. Use `NgModule` only when grouping a set of related components for lazy loading.
- Keep components **small and single-purpose**. If a component template exceeds ~100 lines, split it.
- Use `OnPush` change detection on all leaf components and Three.js-hosting components to prevent unnecessary renders.
- Use `inject()` function for dependency injection in Angular 14+ instead of constructor injection where possible.
- Always unsubscribe from Observables: use `takeUntilDestroyed()` (Angular 16+) or `DestroyRef` rather than manual `ngOnDestroy` subscription management.

### Services

- Services in `core/services/` are provided in root (singletons). Services in `modules/` are provided at the module or component level.
- Never inject `HttpClient` directly into components. All HTTP calls go through a service.

### Routing

- Use **lazy loading** for all feature routes.
- Route paths use `kebab-case`: `/learning-game`, `/car-studio`.
- Use route guards (`core/guards/`) for protected pages.

### Forms

- Use **Reactive Forms** (`FormBuilder`, `FormGroup`, `FormControl`) for forms with validation logic. No Template-driven forms.
- **Exception:** The login form uses a plain Angular signal bound to a native `(submit)` event because it has no validation requirements — any non-empty input is accepted. New forms with validation must still use Reactive Forms.
- Validate at the form-control level. Surface error messages via a shared `fk-form-error` component in `shared/components/`.

## TypeScript

- **Strict mode on**: `"strict": true` in `tsconfig.json`. No exceptions.
- No `any`. Use `unknown` and narrow it, or define a proper type.
- Prefer `interface` over `type` for object shapes. Use `type` for unions, intersections, and mapped types.
- Use `readonly` on properties that should not be mutated after construction.
- Always type function return values explicitly for public methods and service functions.

## HTML Templates

- Use semantic HTML5 elements: `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<header>`, `<footer>`.
- Every interactive element must have an `aria-label` or visible label. No unlabeled buttons or inputs.
- Use Angular's `@if`, `@for`, `@switch` (Angular 17 control flow) instead of `*ngIf`, `*ngFor` where possible.
- Never put business logic in templates. Use `get` accessor properties or pipes instead.

## CSS / SCSS

- Each component has its own `.scss` file scoped via Angular's `ViewEncapsulation.Emulated` (default).
- Global styles live in `frontend/src/styles/`. Component-specific styles never go in global files.
- Use Bootstrap's utility classes first. Write custom CSS only when Bootstrap does not cover the need.
- CSS custom properties (variables) for colors, spacing, and z-index scales are defined in `styles/base/_variables.scss`.
- No inline styles. No `style` attribute in HTML templates.
- Mobile-first: write base styles for mobile, then use Bootstrap breakpoints to extend for larger screens.

## Bootstrap

- Import only needed Bootstrap modules in `styles/base/_bootstrap-imports.scss` to keep bundle size small.
- Override Bootstrap defaults in `styles/base/_variables.scss` using Bootstrap's Sass variable system.
- Do not use Bootstrap's JavaScript (Popper, dropdowns via JS) — use Angular CDK or Angular equivalents instead.

## Accessibility (a11y)

- All images have descriptive `alt` attributes. Decorative images use `alt=""`.
- Focus management: when a dialog opens, focus moves into it; when it closes, focus returns to the trigger.
- Color contrast must meet WCAG 2.1 AA minimums.
- Three.js canvases must have a `role="img"` and `aria-label` describing the 3D content.
- Unity WebGL embeds must have a text fallback for screen readers.

## Performance

- Lazy-load feature routes and large modules.
- Use `trackBy` in `@for` loops with large or frequently updating lists.
- Three.js scenes: dispose of geometries, materials, and textures when the component is destroyed.
- Avoid loading 3D models inside `ngOnInit` on the main thread without a loading state indicator.
