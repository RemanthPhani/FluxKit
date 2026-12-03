import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { PlatformConfigService } from '../services/platform-config.service';
import { platformGuard } from './platform.guard';

function setup(currentPlatformType: string): { mockRouter: { createUrlTree: jest.Mock }; fakeUrlTree: UrlTree } {
  const fakeUrlTree = {} as UrlTree;
  const mockRouter = { createUrlTree: jest.fn().mockReturnValue(fakeUrlTree) };
  TestBed.configureTestingModule({ providers: [{ provide: PlatformConfigService, useValue: { platformType: currentPlatformType } }, { provide: Router, useValue: mockRouter }] });
  return { mockRouter, fakeUrlTree };
}
function runGuard(requiredType: string): boolean | UrlTree {
  return TestBed.runInInjectionContext(() => platformGuard(requiredType)({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)) as boolean | UrlTree;
}

describe('platformGuard', () => {
  afterEach(() => TestBed.resetTestingModule());
  it('returns true when platform matches', () => { setup('learning-game'); expect(runGuard('learning-game')).toBe(true); });
  it('redirects to ** when platform does not match', () => {
    const { mockRouter } = setup('vehicle-platform');
    runGuard('learning-game');
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith(['**']);
  });
});
