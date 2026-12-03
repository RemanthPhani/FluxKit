import { TestBed } from '@angular/core/testing';
import { OrderPreviewBannerComponent } from './order-preview-banner.component';

describe('OrderPreviewBannerComponent', () => {
  async function create() {
    await TestBed.configureTestingModule({ imports: [OrderPreviewBannerComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OrderPreviewBannerComponent);
    fixture.componentRef.setInput('orderId', 'abcdef12-3456'); fixture.componentRef.setInput('createdAt', '2026-01-01T10:00:00.000Z'); fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement, component: fixture.componentInstance };
  }
  it('shows the short order id and read-only label', async () => { const { el } = await create(); expect(el.textContent).toContain('#ABCDEF12'); expect(el.textContent).toContain('(read-only)'); });
  it('emits back when clicked', async () => { const { el, component } = await create(); const spy = jest.fn(); component.back.subscribe(spy); el.querySelector<HTMLButtonElement>('button[aria-label="Back to my design"]')!.click(); expect(spy).toHaveBeenCalled(); });
  it('emits useAsDesign when clicked', async () => { const { el, component } = await create(); const spy = jest.fn(); component.useAsDesign.subscribe(spy); el.querySelector<HTMLButtonElement>('button[aria-label="Use this order as my design"]')!.click(); expect(spy).toHaveBeenCalled(); });
});
