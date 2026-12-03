import { TestBed } from '@angular/core/testing';
import type { Order } from '../../../../shared/models/order.model';
import { MyOrdersComponent } from './my-orders.component';

const ORDER: Order = { id: 'abcdef12-0000', userId: 'u1', designSnapshot: [{ partName: 'Body', styleId: 'body-sport', color: '#ff0000' }], lines: [{ partName: 'Body', styleId: 'body-sport', styleName: 'Sport', color: '#ff0000', priceEur: 1000 }], totalPriceEur: 1000, createdAt: '2026-01-01T10:00:00.000Z' };

describe('MyOrdersComponent', () => {
  async function create(viewingId: string | null = null) {
    await TestBed.configureTestingModule({ imports: [MyOrdersComponent] }).compileComponents();
    const fixture = TestBed.createComponent(MyOrdersComponent);
    fixture.componentRef.setInput('orders', [ORDER]); fixture.componentRef.setInput('viewingId', viewingId); fixture.detectChanges();
    return { el: fixture.nativeElement as HTMLElement, component: fixture.componentInstance };
  }
  it('emits view when "View in 3D" is clicked', async () => {
    const { el, component } = await create(); const spy = jest.fn(); component.view.subscribe(spy);
    el.querySelector<HTMLButtonElement>('button[aria-label="View order #ABCDEF12 in 3D"]')!.click();
    expect(spy).toHaveBeenCalledWith(ORDER);
  });
  it('highlights and disables the order being viewed', async () => {
    const { el } = await create(ORDER.id);
    expect(el.querySelector('.fk-orders__item')!.classList).toContain('fk-orders__item--viewing');
    expect(el.querySelector<HTMLButtonElement>('button[aria-label="View order #ABCDEF12 in 3D"]')!.disabled).toBe(true);
  });
});
