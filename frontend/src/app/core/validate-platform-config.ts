import { PLATFORM_REGISTRY } from './platform-registry';

/**
 * Validated platform configuration shape returned on success.
 */
export interface ValidatedPlatformConfig {
  readonly platformType: string;
  readonly siteName: string;
}

/**
 * validatePlatformConfig
 *
 * Pure, framework-free function that validates an unknown value parsed from
 * `platform.config.json`.
 *
 * Returns `{ platformType, siteName }` when the config is valid, or
 * `{ error: '<descriptive message>' }` on the first validation failure found.
 *
 * Requirements: 1.1, 1.2, 1.5, 1.7, 1.8
 */
export function validatePlatformConfig(
  raw: unknown,
): ValidatedPlatformConfig | { error: string } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { error: 'Platform configuration file must be a JSON object.' };
  }

  const obj = raw as Record<string, unknown>;

  const rawPlatformType = obj['platformType'];

  if (rawPlatformType === undefined || rawPlatformType === null || rawPlatformType === '') {
    return {
      error:
        'Platform configuration is missing or has an empty "platformType" field. ' +
        'This field is required.',
    };
  }

  if (typeof rawPlatformType !== 'string') {
    return {
      error: 'Platform configuration "platformType" field must be a string.',
    };
  }

  if (!(rawPlatformType in PLATFORM_REGISTRY)) {
    const valid = Object.keys(PLATFORM_REGISTRY).join(', ');
    return {
      error:
        `Unknown platformType "${rawPlatformType}". ` +
        `Valid platform types are: ${valid}.`,
    };
  }

  const rawSiteName = obj['siteName'];

  if (rawSiteName === undefined || rawSiteName === null) {
    return {
      error:
        'Platform configuration is missing "siteName" field. ' +
        'siteName is required and must be between 1 and 100 characters.',
    };
  }

  if (typeof rawSiteName !== 'string') {
    return {
      error:
        'Platform configuration "siteName" field must be a string ' +
        'between 1 and 100 characters.',
    };
  }

  if (rawSiteName.length === 0) {
    return {
      error:
        'Platform configuration "siteName" is empty. ' +
        'siteName is required and must be between 1 and 100 characters.',
    };
  }

  if (rawSiteName.length > 100) {
    return {
      error:
        `Platform configuration "siteName" is too long ` +
        `(${rawSiteName.length} characters; maximum is 100). ` +
        `siteName must be between 1 and 100 characters.`,
    };
  }

  return { platformType: rawPlatformType, siteName: rawSiteName };
}
