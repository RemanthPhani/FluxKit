import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import type { User } from '../../shared/models/user.model';
import { AuthService } from './auth.service';

const TOKEN_KEY = 'fk_auth_token';
const USER_KEY = 'fk_auth_user';

const FAKE_USER: User = { id: 'u-001', email: 'test@example.com', displayName: 'Test User' };

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [AuthService, provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => { httpMock.verify(); localStorage.clear(); TestBed.resetTestingModule(); });

  describe('hasToken()', () => {
    it('returns false when localStorage is empty', () => expect(service.hasToken()).toBe(false));
    it('returns true when token exists', () => { localStorage.setItem(TOKEN_KEY, 'fake-token'); expect(service.hasToken()).toBe(true); });
  });

  describe('login()', () => {
    it('sends POST to /api/v1/auth/login', () => {
      service.login('user@example.com', 'password123').subscribe();
      const req = httpMock.expectOne('/api/v1/auth/login');
      expect(req.request.method).toBe('POST');
      req.flush({ data: { token: 'tok-1', user: FAKE_USER } });
    });

    it('stores token in localStorage on success', () => {
      service.login('user@example.com', 'password123').subscribe();
      httpMock.expectOne('/api/v1/auth/login').flush({ data: { token: 'stored-token', user: FAKE_USER } });
      expect(localStorage.getItem(TOKEN_KEY)).toBe('stored-token');
    });

    it('updates currentUser$ signal on success', () => {
      service.login('user@example.com', 'password123').subscribe();
      httpMock.expectOne('/api/v1/auth/login').flush({ data: { token: 'tok-1', user: FAKE_USER } });
      expect(service.currentUser$()).toEqual(FAKE_USER);
    });
  });

  describe('logout()', () => {
    it('sends POST to /api/v1/auth/logout', () => {
      service.logout().subscribe();
      const req = httpMock.expectOne('/api/v1/auth/logout');
      expect(req.request.method).toBe('POST');
      req.flush({});
    });

    it('removes token and user from localStorage on success', () => {
      localStorage.setItem(TOKEN_KEY, 'active-token');
      localStorage.setItem(USER_KEY, JSON.stringify(FAKE_USER));
      service.logout().subscribe();
      httpMock.expectOne('/api/v1/auth/logout').flush({});
      expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
      expect(localStorage.getItem(USER_KEY)).toBeNull();
    });

    it('resets currentUser$ to null on success', () => {
      service.currentUser$.set(FAKE_USER);
      service.logout().subscribe();
      httpMock.expectOne('/api/v1/auth/logout').flush({});
      expect(service.currentUser$()).toBeNull();
    });
  });
});
