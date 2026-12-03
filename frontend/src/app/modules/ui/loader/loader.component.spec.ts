import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoaderComponent } from './loader.component';

describe('LoaderComponent', () => {
  let component: LoaderComponent;
  let fixture: ComponentFixture<LoaderComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [LoaderComponent] }).compileComponents();
    fixture = TestBed.createComponent(LoaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  });

  it('should create', () => { expect(component).toBeTruthy(); });
  it('renders an element with class fk-loader', () => { expect(el.querySelector('.fk-loader')).not.toBeNull(); });
  it('sets role="status" on the overlay element', () => { expect(el.querySelector('.fk-loader')?.getAttribute('role')).toBe('status'); });
  it('displays the default message "Loading\u2026"', () => { expect(el.querySelector('.fk-loader__message')?.textContent?.trim()).toBe('Loading\u2026'); });
  it('displays the provided message', () => { fixture.componentRef.setInput('message', 'Loading scene\u2026'); fixture.detectChanges(); expect(el.querySelector('.fk-loader__message')?.textContent?.trim()).toBe('Loading scene\u2026'); });
  it('sets aria-label to the current message', () => { fixture.componentRef.setInput('message', 'Loading scene\u2026'); fixture.detectChanges(); expect(el.querySelector('.fk-loader')?.getAttribute('aria-label')).toBe('Loading scene\u2026'); });
  it('marks spinner as aria-hidden', () => { expect(el.querySelector('.fk-spinner')?.getAttribute('aria-hidden')).toBe('true'); });
});
