import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';

function setup(hasToken: boolean): { mockAuthService: { hasToken: jest.Mock }; mockRouter: { createUrlTree: jest.Mock }; fakeUrlTree: UrlTree } {
  const fakeUrlTree = {} as UrlTree;
  const mockAuthService = { hasToken: jest.fn().mockReturnValue(hasToken) };
  const mockRouter = { createUrlTree: jest.fn().mockReturnValue(fakeUrlTree) };
  TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: mockAuthService }, { provide: Router, useValue: mockRouter }] });
  return { mockAuthService, mockRouter, fakeUrlTree };
}
function runGuard(): boolean | UrlTree {
  return TestBed.runInInjectionContext(() => authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)) as boolean | UrlTree;
}

describe('authGuard', () => {
  afterEach(() => TestBed.resetTestingModule());
  it('returns true when user holds a token', () => { setup(true); expect(runGuard()).toBe(true); });
  it('redirects to /login when no token', () => {
    const { mockRouter } = setup(false);
    runGuard();
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith(['/login']);
  });
});
