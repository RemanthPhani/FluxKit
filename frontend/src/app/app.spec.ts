import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AppComponent } from './app';
import { PlatformConfigService } from './core/services/platform-config.service';

describe('AppComponent', () => {
  const mockConfigError = signal<string | null>(null);

  beforeEach(async () => {
    mockConfigError.set(null);

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        {
          provide: PlatformConfigService,
          useValue: { configError: mockConfigError },
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render router-outlet when there is no config error', () => {
    mockConfigError.set(null);
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
    expect(compiled.querySelector('fk-startup-failure')).toBeNull();
  });

  it('should render fk-startup-failure when configError is set', () => {
    mockConfigError.set('Platform configuration file could not be loaded.');
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('fk-startup-failure')).toBeTruthy();
    expect(compiled.querySelector('router-outlet')).toBeNull();
  });

  it('should pass the error message to fk-startup-failure', () => {
    const errorMessage = 'Unknown platformType "foo". Valid platform types are: learning-game, vehicle-platform.';
    mockConfigError.set(errorMessage);
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const failureEl = compiled.querySelector('fk-startup-failure');
    expect(failureEl).toBeTruthy();
    expect(failureEl?.textContent).toContain(errorMessage);
  });
});
