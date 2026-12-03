# Game Format Interface — Developer Guide

This guide explains how the **Game Format system** works, what the `GameFormat` interface contract requires, and how to add a new game format to FluxKit without touching any existing code.

## Overview

A **Game Format** is a self-contained Angular component that delivers one interactive educational level. It receives topic content from the platform and signals when the player has completed the level.

### Key Files

| File | Role |
|---|---|
| `frontend/src/app/features/learning-game/game-format.model.ts` | The `GameFormat` TypeScript interface |
| `frontend/src/app/features/learning-game/game-format.registry.ts` | The `GAME_FORMAT_REGISTRY` mapping |
| `frontend/src/app/features/learning-game/game-format-system.service.ts` | Runtime resolver service |
| `frontend/src/app/features/learning-game/game-format-launcher.component.ts` | Dynamic component host |
| `frontend/src/app/features/learning-game/antivirus-quest/antivirus-quest.component.ts` | Reference implementation |

## The `GameFormat` Interface

```ts
export interface GameFormat {
  initialize(topicTitle: string, topicSummary: string, levelIndex: number): void;
  readonly levelComplete$: Observable<void>;
}
```

### `initialize(topicTitle, topicSummary, levelIndex)`

Called immediately after the component is dynamically created. Use this to configure the level session. The method returns `void`; if initialization fails, throw an `Error`.

### `levelComplete$`

An `Observable<void>` that **must emit exactly once** when the player successfully completes the level. The launcher subscribes with `take(1)` and `takeUntilDestroyed()`.

## Implementing a New Game Format

1. Create a standalone Angular component implementing `GameFormat`.
2. Add one entry to `GAME_FORMAT_REGISTRY`.
3. Reference the identifier in a course JSON file.
