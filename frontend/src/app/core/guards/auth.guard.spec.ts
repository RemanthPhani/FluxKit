import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';

type MockAuthService = { hasToken: jest.Mock<boolean, []> };
type MockRouter = { createUrlTree: jest.Mock };

function setup(hasToken: boolean): { mockAuthService: MockAuthService; mockRouter: MockRouter; fakeUrlTree: UrlTree } {
  const mockAuthService: MockAuthService = { hasToken: jest.fn<boolean, []>().mockReturnValue(hasToken) };
  const fakeUrlTree = {} as UrlTree;
  const mockRouter: MockRouter = { createUrlTree: jest.fn().mockReturnValue(fakeUrlTree) };
  TestBed.configureTestingModule({
    providers: [
      { provide: AuthService, useValue: mockAuthService },
      { provide: Router, useValue: mockRouter },
    ],
  });
  return { mockAuthService, mockRouter, fakeUrlTree };
}

function runGuard(): boolean | UrlTree {
  return TestBed.runInInjectionContext(() =>
    authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  ) as boolean | UrlTree;
}

describe('authGuard', () => {
  afterEach(() => TestBed.resetTestingModule());

  describe('when user holds a session token', () => {
    it('returns true to allow route activation', () => { setup(true); expect(runGuard()).toBe(true); });
    it('does NOT call router.createUrlTree', () => { const { mockRouter } = setup(true); runGuard(); expect(mockRouter.createUrlTree).not.toHaveBeenCalled(); });
  });

  describe('when user has no session token', () => {
    it('returns a UrlTree to trigger a redirect', () => { setup(false); expect(runGuard()).not.toBe(true); });
    it('redirects to /login via router.createUrlTree', () => { const { mockRouter } = setup(false); runGuard(); expect(mockRouter.createUrlTree).toHaveBeenCalledWith(['/login']); });
    it('returns the UrlTree produced by router.createUrlTree', () => { const { mockRouter, fakeUrlTree } = setup(false); expect(runGuard()).toBe(fakeUrlTree); });
    it('calls AuthService.hasToken() exactly once', () => { const { mockAuthService } = setup(false); runGuard(); expect(mockAuthService.hasToken).toHaveBeenCalledTimes(1); });
  });
});
