import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Router } from '@angular/router';
import { AuthComponent, ENTRY_TRANSITION_MS } from './auth.component';
import { AuthService } from '../../core/services/auth.service';

describe('AuthComponent', () => {
  let component: AuthComponent;
  let fixture: ComponentFixture<AuthComponent>;
  let authServiceMock: { login: jest.Mock };
  let routerMock: { navigate: jest.Mock };

  beforeEach(async () => {
    authServiceMock = { login: jest.fn().mockReturnValue(of(undefined)) };
    routerMock = { navigate: jest.fn().mockResolvedValue(true) };
    await TestBed.configureTestingModule({
      imports: [AuthComponent],
      providers: [{ provide: AuthService, useValue: authServiceMock }, { provide: Router, useValue: routerMock }],
    }).compileComponents();
    fixture = TestBed.createComponent(AuthComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => { expect(component).toBeTruthy(); });

  it('calls AuthService.login with the identifier on submit', () => {
    component.identifier.set('dev@fluxkit.dev');
    component.onSubmit(new Event('submit'));
    expect(authServiceMock.login).toHaveBeenCalledWith('dev@fluxkit.dev');
  });

  it('does NOT call login when identifier is blank', () => {
    component.identifier.set('   ');
    component.onSubmit(new Event('submit'));
    expect(authServiceMock.login).not.toHaveBeenCalled();
  });

  it('plays the gate transition then navigates to "/" after login', () => {
    jest.useFakeTimers();
    try {
      component.identifier.set('user@example.com');
      component.onSubmit(new Event('submit'));
      fixture.detectChanges();
      expect(component.entering()).toBe(true);
      expect(routerMock.navigate).not.toHaveBeenCalled();
      jest.advanceTimersByTime(ENTRY_TRANSITION_MS);
      expect(routerMock.navigate).toHaveBeenCalledWith(['/']);
    } finally { jest.useRealTimers(); }
  });

  it('navigates immediately when prefers-reduced-motion is set', () => {
    const original = window.matchMedia;
    window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    try {
      component.identifier.set('user@example.com');
      component.onSubmit(new Event('submit'));
      expect(component.entering()).toBe(false);
      expect(routerMock.navigate).toHaveBeenCalledWith(['/']);
    } finally { window.matchMedia = original; }
  });
});
