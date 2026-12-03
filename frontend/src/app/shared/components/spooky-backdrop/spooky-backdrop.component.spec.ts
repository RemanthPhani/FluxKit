import { TestBed } from '@angular/core/testing';
import { SpookyBackdropComponent } from './spooky-backdrop.component';

describe('SpookyBackdropComponent', () => {
  it('renders decorative scene hidden from assistive technology', async () => {
    await TestBed.configureTestingModule({ imports: [SpookyBackdropComponent] }).compileComponents();
    const fixture = TestBed.createComponent(SpookyBackdropComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('aria-hidden')).toBe('true');
    expect(host.querySelectorAll('.fk-sb-bat').length).toBe(4);
    expect(host.querySelectorAll('.fk-sb-ember').length).toBe(8);
    expect(host.querySelector('.fk-sb-moon')).not.toBeNull();
  });
});
