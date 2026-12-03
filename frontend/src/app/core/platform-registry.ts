/**
 * PLATFORM_REGISTRY
 *
 * Developer-editable record of all valid platform type identifiers.
 * To add a new platform, insert a new key: `'my-platform': true`.
 * No other source changes are needed — PlatformConfigService reads this
 * registry at startup and validates the `platformType` field from
 * platform.config.json against it.
 */
export const PLATFORM_REGISTRY: Record<string, true> = {
  'learning-game': true,
  'vehicle-platform': true,
};
