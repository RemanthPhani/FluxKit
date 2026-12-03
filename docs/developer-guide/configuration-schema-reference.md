# Configuration Schema Reference

FluxKit is driven by three developer-managed configuration files.

## 1. Platform Configuration

**File:** `frontend/public/assets/config/platform.config.json`

| Field | Type | Required | Constraints |
|---|---|---|---|
| `platformType` | string | Yes | Must match a key in `PLATFORM_REGISTRY` |
| `siteName` | string | Yes | 1–100 characters |

**Example:**
```json
{
  "platformType": "learning-game",
  "siteName": "FluxKit Academy"
}
```

## 2. Course Configuration

**Location:** Any `*.json` file in `COURSES_CONFIG_DIR`

| Field | Type | Required | Constraints |
|---|---|---|---|
| `courseTitle` | string | Yes | 1–200 characters |
| `gameFormat` | string | Yes | Must match a key in `GAME_FORMAT_REGISTRY` |
| `topics` | array | Yes | 1–100 items |

Each topic:

| Field | Type | Required | Constraints |
|---|---|---|---|
| `topicTitle` | string | Yes | 1–200 characters |
| `topicSummary` | string | No | 0–2000 characters; defaults to `""` |

## 3. Vehicle Parts Configuration

**File:** Path from `VEHICLE_CONFIG_PATH` env var

| Field | Type | Required | Constraints |
|---|---|---|---|
| `vehicleType` | string | Yes | `"car"` or `"bike"` |
| `parts` | array | Yes | 1–20 items |

Each part:

| Field | Type | Required | Constraints |
|---|---|---|---|
| `partName` | string | Yes | 1–50 characters |
| `styleTypes` | array | Yes | 1–20 items |

Each styleType:

| Field | Type | Required | Constraints |
|---|---|---|---|
| `styleId` | string | Yes | 1–50 chars, unique within part |
| `styleName` | string | Yes | 1–50 characters |
| `colors` | array | Yes | 1–20 `#RRGGBB` hex strings |
