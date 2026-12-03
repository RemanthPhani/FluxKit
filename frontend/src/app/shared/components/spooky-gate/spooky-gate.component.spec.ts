import { TestBed } from '@angular/core/testing';
import { SpookyGateComponent } from './spooky-gate.component';

describe('SpookyGateComponent', () => {
  it('announces the message through a live region', async () => {
    await TestBed.configureTestingModule({ imports: [SpookyGateComponent] }).compileComponents();
    const fixture = TestBed.createComponent(SpookyGateComponent);
    fixture.componentInstance.message = 'Enter if you dare';
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('role')).toBe('status');
    expect(host.querySelector('.fk-gate__text')?.textContent).toContain('Enter if you dare');
  });
});
