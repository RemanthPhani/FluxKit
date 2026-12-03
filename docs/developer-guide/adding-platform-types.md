# Adding a New Platform Type — Developer Guide

This guide walks through every file you need to touch to add a new platform type to FluxKit. After following these steps the platform will be selectable from `platform.config.json` without any further TypeScript changes.

## Step 1: Register the new type

Open `frontend/src/app/core/platform-registry.ts` and add your identifier:

```ts
export const PLATFORM_REGISTRY: Record<string, true> = {
  'learning-game': true,
  'vehicle-platform': true,
  'recipe-planner': true,   // ← your new entry
};
```

## Step 2: Update the platform config JSON

```json
{
  "platformType": "recipe-planner",
  "siteName": "FluxKit Kitchen"
}
```

## Step 3: Create the feature component

In `frontend/src/app/features/<your-platform>/`, create a standalone Angular component.

## Step 4: Create the view component(s)

In `frontend/src/app/views/<your-platform>/`, create thin wrappers that import the feature component.

## Step 5: Wire the route

In `frontend/src/app/app.routes.ts`, add routes with both `authGuard` and `platformGuard('your-new-type')`.

## Checklist

| Step | File |
|---|---|
| Add registry entry | `frontend/src/app/core/platform-registry.ts` |
| Update platform config | `frontend/public/assets/config/platform.config.json` |
| Create feature component | `frontend/src/app/features/<your-platform>/` |
| Create view component(s) | `frontend/src/app/views/<your-platform>/` |
| Add route(s) with guards | `frontend/src/app/app.routes.ts` |
