import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoaderComponent } from './loader.component';

describe('LoaderComponent', () => {
  let fixture: ComponentFixture<LoaderComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [LoaderComponent] }).compileComponents();
    fixture = TestBed.createComponent(LoaderComponent);
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  });

  it('should create', () => { expect(fixture.componentInstance).toBeTruthy(); });
  it('renders .fk-loader with role="status"', () => { expect(el.querySelector('.fk-loader')?.getAttribute('role')).toBe('status'); });
  it('displays default message "Loading\u2026"', () => { expect(el.querySelector('.fk-loader__message')?.textContent?.trim()).toBe('Loading…'); });
  it('displays custom message', () => { fixture.componentRef.setInput('message', 'Initialising 3D scene…'); fixture.detectChanges(); expect(el.querySelector('.fk-loader__message')?.textContent?.trim()).toBe('Initialising 3D scene…'); });
  it('sets aria-label to the message', () => { fixture.componentRef.setInput('message', 'Loading scene…'); fixture.detectChanges(); expect(el.querySelector('.fk-loader')?.getAttribute('aria-label')).toBe('Loading scene…'); });
  it('renders .fk-spinner inside .fk-loader__content', () => { expect(el.querySelector('.fk-loader__content .fk-spinner')).not.toBeNull(); });
});
