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
    it('returns platformType and siteName when both fields are valid', () => {
      const result = validatePlatformConfig({ platformType: 'learning-game', siteName: 'FluxKit Academy' });
      expect(isSuccess(result)).toBe(true);
      if (isSuccess(result)) {
        expect(result.platformType).toBe('learning-game');
        expect(result.siteName).toBe('FluxKit Academy');
      }
    });

    it('accepts every registered platform type', () => {
      for (const type of Object.keys(PLATFORM_REGISTRY)) {
        const result = validatePlatformConfig({ platformType: type, siteName: 'Test' });
        expect(isSuccess(result)).toBe(true);
      }
    });

    it('accepts a siteName exactly 1 character long', () => {
      const result = validatePlatformConfig({ platformType: 'learning-game', siteName: 'X' });
      expect(isSuccess(result)).toBe(true);
    });

    it('accepts a siteName exactly 100 characters long', () => {
      const result = validatePlatformConfig({ platformType: 'learning-game', siteName: 'A'.repeat(100) });
      expect(isSuccess(result)).toBe(true);
    });

    it('does not return an error key on success', () => {
      const result = validatePlatformConfig({ platformType: 'vehicle-platform', siteName: 'FluxKit Cars' });
      expect('error' in result).toBe(false);
    });
  });

  describe('invalid platformType', () => {
    it('returns an error when platformType is absent', () => {
      const result = validatePlatformConfig({ siteName: 'Test' });
      expect(isFailure(result)).toBe(true);
      if (isFailure(result)) expect(result.error).toMatch(/platformType/i);
    });

    it('returns an error when platformType is null', () => {
      const result = validatePlatformConfig({ platformType: null, siteName: 'Test' });
      expect(isFailure(result)).toBe(true);
    });

    it('returns an error when platformType is an empty string', () => {
      const result = validatePlatformConfig({ platformType: '', siteName: 'Test' });
      expect(isFailure(result)).toBe(true);
    });

    it('returns an error when platformType is not a string', () => {
      const result = validatePlatformConfig({ platformType: 42, siteName: 'Test' });
      expect(isFailure(result)).toBe(true);
    });

    it('returns an error when platformType is not in PLATFORM_REGISTRY', () => {
      const result = validatePlatformConfig({ platformType: 'unknown-platform', siteName: 'Test' });
      expect(isFailure(result)).toBe(true);
      if (isFailure(result)) {
        expect(result.error).toContain('unknown-platform');
        for (const key of Object.keys(PLATFORM_REGISTRY)) expect(result.error).toContain(key);
      }
    });
  });

  describe('invalid siteName', () => {
    it('returns an error when siteName is absent', () => {
      const result = validatePlatformConfig({ platformType: 'learning-game' });
      expect(isFailure(result)).toBe(true);
    });

    it('returns an error when siteName is null', () => {
      const result = validatePlatformConfig({ platformType: 'learning-game', siteName: null });
      expect(isFailure(result)).toBe(true);
    });

    it('returns an error when siteName is an empty string', () => {
      const result = validatePlatformConfig({ platformType: 'learning-game', siteName: '' });
      expect(isFailure(result)).toBe(true);
    });

    it('returns an error when siteName is not a string', () => {
      const result = validatePlatformConfig({ platformType: 'learning-game', siteName: 123 });
      expect(isFailure(result)).toBe(true);
    });

    it('returns an error when siteName is 101 characters', () => {
      const result = validatePlatformConfig({ platformType: 'learning-game', siteName: 'A'.repeat(101) });
      expect(isFailure(result)).toBe(true);
      if (isFailure(result)) expect(result.error).toContain('101');
    });
  });

  describe('non-object raw input', () => {
    it.each([null, undefined, 42, 'string', true, []])('returns an error for: %s', (input) => {
      const result = validatePlatformConfig(input);
      expect(isFailure(result)).toBe(true);
    });
  });
});
