import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

type MockAuthService = { getToken: jest.Mock<string | null, []>; clearSession: jest.Mock<void, []> };
type MockRouter = { navigateByUrl: jest.Mock<Promise<boolean>, [string]> };

function setup(token: string | null): { httpClient: HttpClient; httpController: HttpTestingController; mockAuthService: MockAuthService; mockRouter: MockRouter } {
  const mockAuthService: MockAuthService = { getToken: jest.fn<string | null, []>().mockReturnValue(token), clearSession: jest.fn<void, []>() };
  const mockRouter: MockRouter = { navigateByUrl: jest.fn<Promise<boolean>, [string]>().mockResolvedValue(true) };
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      { provide: AuthService, useValue: mockAuthService },
      { provide: Router, useValue: mockRouter },
    ],
  });
  return { httpClient: TestBed.inject(HttpClient), httpController: TestBed.inject(HttpTestingController), mockAuthService, mockRouter };
}

describe('authInterceptor', () => {
  afterEach(() => TestBed.resetTestingModule());

  describe('token attachment', () => {
    it('adds Authorization header when token is present', () => {
      const { httpClient, httpController } = setup('my-session-token');
      httpClient.get('/api/v1/courses').subscribe();
      const req = httpController.expectOne('/api/v1/courses');
      expect(req.request.headers.get('Authorization')).toBe('Bearer my-session-token');
      req.flush({});
      httpController.verify();
    });

    it('does NOT add Authorization header when no token stored', () => {
      const { httpClient, httpController } = setup(null);
      httpClient.get('/api/v1/courses').subscribe();
      const req = httpController.expectOne('/api/v1/courses');
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush({});
      httpController.verify();
    });
  });

  describe('401 handling', () => {
    it('calls AuthService.clearSession() on 401', () => {
      const { httpClient, httpController, mockAuthService } = setup('valid-token');
      httpClient.get('/api/v1/progress').subscribe({ error: () => {} });
      const req = httpController.expectOne('/api/v1/progress');
      req.flush({}, { status: 401, statusText: 'Unauthorized' });
      expect(mockAuthService.clearSession).toHaveBeenCalledTimes(1);
      httpController.verify();
    });

    it('redirects to /login on 401', () => {
      const { httpClient, httpController, mockRouter } = setup('valid-token');
      httpClient.get('/api/v1/progress').subscribe({ error: () => {} });
      const req = httpController.expectOne('/api/v1/progress');
      req.flush({}, { status: 401, statusText: 'Unauthorized' });
      expect(mockRouter.navigateByUrl).toHaveBeenCalledWith('/login');
      httpController.verify();
    });
  });
});
