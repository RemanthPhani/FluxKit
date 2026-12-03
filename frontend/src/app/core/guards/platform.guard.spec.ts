import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';

import { PlatformConfigService } from '../services/platform-config.service';
import { platformGuard } from './platform.guard';

type MockPlatformConfigService = { platformType: string };
type MockRouter = { createUrlTree: jest.Mock };

function setup(currentPlatformType: string): { mockPlatformConfigService: MockPlatformConfigService; mockRouter: MockRouter; fakeUrlTree: UrlTree } {
  const mockPlatformConfigService: MockPlatformConfigService = { platformType: currentPlatformType };
  const fakeUrlTree = {} as UrlTree;
  const mockRouter: MockRouter = { createUrlTree: jest.fn().mockReturnValue(fakeUrlTree) };
  TestBed.configureTestingModule({
    providers: [
      { provide: PlatformConfigService, useValue: mockPlatformConfigService },
      { provide: Router, useValue: mockRouter },
    ],
  });
  return { mockPlatformConfigService, mockRouter, fakeUrlTree };
}

function runGuard(requiredType: string): boolean | UrlTree {
  const guard = platformGuard(requiredType);
  return TestBed.runInInjectionContext(() =>
    guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  ) as boolean | UrlTree;
}

describe('platformGuard', () => {
  afterEach(() => TestBed.resetTestingModule());

  describe('when loaded platformType matches', () => {
    it('returns true for learning-game on learning-game deployment', () => { setup('learning-game'); expect(runGuard('learning-game')).toBe(true); });
    it('returns true for vehicle-platform on vehicle-platform deployment', () => { setup('vehicle-platform'); expect(runGuard('vehicle-platform')).toBe(true); });
    it('does NOT call router.createUrlTree', () => { const { mockRouter } = setup('learning-game'); runGuard('learning-game'); expect(mockRouter.createUrlTree).not.toHaveBeenCalled(); });
  });

  describe('when loaded platformType does not match', () => {
    it('returns a UrlTree to trigger a redirect', () => { setup('vehicle-platform'); expect(runGuard('learning-game')).not.toBe(true); });
    it('redirects to ** (not-found)', () => { const { mockRouter } = setup('vehicle-platform'); runGuard('learning-game'); expect(mockRouter.createUrlTree).toHaveBeenCalledWith(['**']); });
  });

  describe('edge cases', () => {
    it('redirects when platformType is empty string', () => { const { mockRouter } = setup(''); runGuard('learning-game'); expect(mockRouter.createUrlTree).toHaveBeenCalledWith(['**']); });
  });
});
