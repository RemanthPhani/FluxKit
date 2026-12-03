import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

function setup(token: string | null) {
  const mockAuthService = { getToken: jest.fn().mockReturnValue(token), clearSession: jest.fn() };
  const mockRouter = { navigateByUrl: jest.fn().mockResolvedValue(true) };
  TestBed.configureTestingModule({
    providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(), { provide: AuthService, useValue: mockAuthService }, { provide: Router, useValue: mockRouter }],
  });
  return { httpClient: TestBed.inject(HttpClient), httpController: TestBed.inject(HttpTestingController), mockAuthService, mockRouter };
}

describe('authInterceptor', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('adds Authorization header when token is present', () => {
    const { httpClient, httpController } = setup('my-session-token');
    httpClient.get('/api/v1/courses').subscribe();
    const req = httpController.expectOne('/api/v1/courses');
    expect(req.request.headers.get('Authorization')).toBe('Bearer my-session-token');
    req.flush({});
    httpController.verify();
  });

  it('does NOT add Authorization header when no token', () => {
    const { httpClient, httpController } = setup(null);
    httpClient.get('/api/v1/courses').subscribe();
    const req = httpController.expectOne('/api/v1/courses');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
    httpController.verify();
  });

  it('calls clearSession() and redirects to /login on 401', () => {
    const { httpClient, httpController, mockAuthService, mockRouter } = setup('valid-token');
    httpClient.get('/api/v1/test').subscribe({ error: () => {} });
    httpController.expectOne('/api/v1/test').flush({ error: { code: 'UNAUTHENTICATED' } }, { status: 401, statusText: 'Unauthorized' });
    expect(mockAuthService.clearSession).toHaveBeenCalledTimes(1);
    expect(mockRouter.navigateByUrl).toHaveBeenCalledWith('/login');
    httpController.verify();
  });

  it('does NOT call clearSession() on a 403 response', () => {
    const { httpClient, httpController, mockAuthService } = setup('tok');
    httpClient.get('/api/v1/admin').subscribe({ error: () => {} });
    httpController.expectOne('/api/v1/admin').flush({}, { status: 403, statusText: 'Forbidden' });
    expect(mockAuthService.clearSession).not.toHaveBeenCalled();
    httpController.verify();
  });
});
