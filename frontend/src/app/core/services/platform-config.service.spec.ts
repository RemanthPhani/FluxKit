import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';

import { PLATFORM_REGISTRY } from '../platform-registry';
import { PlatformConfigService } from './platform-config.service';

function setupService(): { service: PlatformConfigService; mockSetTitle: jest.Mock } {
  const mockSetTitle = jest.fn();
  TestBed.configureTestingModule({
    providers: [PlatformConfigService, { provide: Title, useValue: { setTitle: mockSetTitle } }],
  });
  return { service: TestBed.inject(PlatformConfigService), mockSetTitle };
}

function mockFetch(body: unknown, ok = true, status = 200): void {
  global.fetch = jest.fn().mockResolvedValue({ ok, status, json: () => Promise.resolve(body) } as Response);
}

function mockFetchNetworkError(message = 'Network error'): void {
  global.fetch = jest.fn().mockRejectedValue(new Error(message));
}

describe('PlatformConfigService', () => {
  afterEach(() => { jest.restoreAllMocks(); TestBed.resetTestingModule(); });

  describe('load() — valid config', () => {
    it('populates platformType and siteName', async () => {
      mockFetch({ platformType: 'learning-game', siteName: 'FluxKit Academy' });
      const { service } = setupService();
      await TestBed.runInInjectionContext(() => service.load());
      expect(service.platformType).toBe('learning-game');
      expect(service.siteName).toBe('FluxKit Academy');
    });

    it('does NOT set configError when config is valid', async () => {
      mockFetch({ platformType: 'vehicle-platform', siteName: 'FluxKit Cars' });
      const { service } = setupService();
      await TestBed.runInInjectionContext(() => service.load());
      expect(service.configError()).toBeNull();
    });

    it('calls Title.setTitle() with siteName on success', async () => {
      mockFetch({ platformType: 'learning-game', siteName: 'My Academy' });
      const { service, mockSetTitle } = setupService();
      await TestBed.runInInjectionContext(() => service.load());
      expect(mockSetTitle).toHaveBeenCalledWith('My Academy');
    });
  });

  describe('load() — invalid platformType', () => {
    it('sets configError when platformType is not registered', async () => {
      mockFetch({ platformType: 'unknown-platform', siteName: 'Test' });
      const { service } = setupService();
      await TestBed.runInInjectionContext(() => service.load());
      const err = service.configError();
      expect(err).toMatch(/unknown-platform/);
    });
  });

  describe('load() — network errors', () => {
    it('sets configError on non-OK HTTP status', async () => {
      mockFetch(null, false, 404);
      const { service } = setupService();
      await TestBed.runInInjectionContext(() => service.load());
      expect(service.configError()).toMatch(/404/);
    });

    it('always resolves — never rejects', async () => {
      mockFetchNetworkError();
      const { service } = setupService();
      await expect(TestBed.runInInjectionContext(() => service.load())).resolves.toBeUndefined();
    });
  });

  describe('before load()', () => {
    it('configError is null', () => { const { service } = setupService(); expect(service.configError()).toBeNull(); });
    it('platformType is empty string', () => { const { service } = setupService(); expect(service.platformType).toBe(''); });
  });
});
