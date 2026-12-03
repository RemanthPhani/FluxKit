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
      providers: [provideRouter([]), { provide: PlatformConfigService, useValue: { configError: mockConfigError } }],
    }).compileComponents();
  });

  it('should create the app', () => {
    expect(TestBed.createComponent(AppComponent).componentInstance).toBeTruthy();
  });

  it('renders router-outlet when no config error', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('router-outlet')).toBeTruthy();
  });

  it('renders fk-startup-failure when configError is set', () => {
    mockConfigError.set('Platform configuration file could not be loaded.');
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('fk-startup-failure')).toBeTruthy();
  });
});
