import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Router } from '@angular/router';
import { AuthComponent, ENTRY_TRANSITION_MS } from './auth.component';
import { AuthService } from '../../core/services/auth.service';

describe('AuthComponent', () => {
  let component: AuthComponent;
  let fixture: ComponentFixture<AuthComponent>;
  let el: HTMLElement;
  let authServiceMock: { login: jest.Mock; signup: jest.Mock; logout: jest.Mock };
  let routerMock: { navigate: jest.Mock };

  beforeEach(async () => {
    authServiceMock = { login: jest.fn().mockReturnValue(of(undefined)), signup: jest.fn().mockReturnValue(of(undefined)), logout: jest.fn().mockReturnValue(of(undefined)) };
    routerMock = { navigate: jest.fn().mockResolvedValue(true) };
    await TestBed.configureTestingModule({
      imports: [AuthComponent],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AuthComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  });

  it('should create', () => { expect(component).toBeTruthy(); });

  it('calls AuthService.login when form submitted with valid identifier', () => {
    component.identifier.set('user@example.com');
    el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(authServiceMock.login).toHaveBeenCalledWith('user@example.com');
  });

  it('does not call login when identifier is blank', () => {
    component.identifier.set('');
    el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(authServiceMock.login).not.toHaveBeenCalled();
  });

  it('plays gate transition then navigates to / after successful login', () => {
    jest.useFakeTimers();
    try {
      component.identifier.set('user@example.com');
      el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();
      expect(component.entering()).toBe(true);
      jest.advanceTimersByTime(ENTRY_TRANSITION_MS);
      expect(routerMock.navigate).toHaveBeenCalledWith(['/']);
    } finally { jest.useRealTimers(); }
  });
});
