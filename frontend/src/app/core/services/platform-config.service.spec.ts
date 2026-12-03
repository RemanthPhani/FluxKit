import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { PLATFORM_REGISTRY } from '../platform-registry';
import { PlatformConfigService } from './platform-config.service';

function setupService(): { service: PlatformConfigService; mockSetTitle: jest.Mock } {
  const mockSetTitle = jest.fn();
  TestBed.configureTestingModule({ providers: [PlatformConfigService, { provide: Title, useValue: { setTitle: mockSetTitle } }] });
  return { service: TestBed.inject(PlatformConfigService), mockSetTitle };
}

function mockFetch(body: unknown, ok = true, status = 200): void {
  global.fetch = jest.fn().mockResolvedValue({ ok, status, json: () => Promise.resolve(body) } as Response);
}

describe('PlatformConfigService', () => {
  afterEach(() => { jest.restoreAllMocks(); TestBed.resetTestingModule(); });

  it('populates platformType and siteName on success', async () => {
    mockFetch({ platformType: 'learning-game', siteName: 'FluxKit Academy' });
    const { service } = setupService();
    await TestBed.runInInjectionContext(() => service.load());
    expect(service.platformType).toBe('learning-game');
    expect(service.siteName).toBe('FluxKit Academy');
  });

  it('sets configError for invalid platformType', async () => {
    mockFetch({ platformType: 'unknown-platform', siteName: 'Test' });
    const { service } = setupService();
    await TestBed.runInInjectionContext(() => service.load());
    expect(service.configError()).toMatch(/unknown-platform/);
  });

  it('always resolves - never rejects', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));
    const { service } = setupService();
    await expect(TestBed.runInInjectionContext(() => service.load())).resolves.toBeUndefined();
  });

  it('configError starts as null', () => { const { service } = setupService(); expect(service.configError()).toBeNull(); });
  it('platformType starts as empty string', () => { const { service } = setupService(); expect(service.platformType).toBe(''); });
});
