import { PLATFORM_REGISTRY } from './platform-registry';
import { validatePlatformConfig } from './validate-platform-config';

function isSuccess(result: ReturnType<typeof validatePlatformConfig>): result is { platformType: string; siteName: string } {
  return !('error' in result);
}
function isFailure(result: ReturnType<typeof validatePlatformConfig>): result is { error: string } {
  return 'error' in result;
}

describe('validatePlatformConfig', () => {
  describe('valid input', () => {
    it('returns platformType and siteName for valid fields', () => {
      const result = validatePlatformConfig({ platformType: 'learning-game', siteName: 'FluxKit Academy' });
      expect(isSuccess(result)).toBe(true);
      if (isSuccess(result)) { expect(result.platformType).toBe('learning-game'); }
    });
    it('accepts every registered platform type', () => {
      for (const type of Object.keys(PLATFORM_REGISTRY)) {
        expect(isSuccess(validatePlatformConfig({ platformType: type, siteName: 'Test' }))).toBe(true);
      }
    });
    it('accepts siteName exactly 100 characters long', () => {
      expect(isSuccess(validatePlatformConfig({ platformType: 'learning-game', siteName: 'A'.repeat(100) }))).toBe(true);
    });
  });
  describe('invalid platformType', () => {
    it('returns error when platformType is absent', () => { expect(isFailure(validatePlatformConfig({ siteName: 'Test' }))).toBe(true); });
    it('returns error for unregistered platformType containing the value and valid types', () => {
      const result = validatePlatformConfig({ platformType: 'unknown-platform', siteName: 'Test' });
      expect(isFailure(result)).toBe(true);
      if (isFailure(result)) {
        expect(result.error).toContain('unknown-platform');
        expect(result.error).toContain('learning-game');
      }
    });
  });
  describe('invalid siteName', () => {
    it('returns error when siteName is absent', () => { expect(isFailure(validatePlatformConfig({ platformType: 'learning-game' }))).toBe(true); });
    it('returns error when siteName exceeds 100 characters', () => {
      expect(isFailure(validatePlatformConfig({ platformType: 'learning-game', siteName: 'A'.repeat(101) }))).toBe(true);
    });
  });
  describe('non-object inputs', () => {
    it.each([null, undefined, 42, 'string', true, []])('returns error for %s', (input) => {
      expect(isFailure(validatePlatformConfig(input))).toBe(true);
    });
  });
});
