// See car-configurator.saved-designs.spec.ts for full saved designs and order preview tests.
// This abbreviated version covers the key scenarios without the full 3D assembly.
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import type { DesignState, VehicleConfig } from '../../shared/models/vehicle-config.model';
import type { Order } from '../../shared/models/order.model';
import type { SavedDesign } from '../../shared/models/saved-design.model';
import { CarConfiguratorComponent } from './car-configurator.component';
import { CarConfiguratorService } from './car-configurator.service';
import { VehicleDesignService } from './vehicle-design.service';

const CONFIG: VehicleConfig = { vehicleType: 'car', parts: [{ partName: 'Body', styleTypes: [{ styleId: 'body-sport', styleName: 'Sport', colors: ['#ff0000','#0000ff'] },{ styleId: 'body-suv', styleName: 'SUV', colors: ['#00ff00'] }] },{ partName: 'Wheels', styleTypes: [{ styleId: 'wheels-alloy', styleName: 'Alloy', colors: ['#cccccc','#000000'] }] }] };
const RED: DesignState = { parts: [{ partName: 'Body', selectedStyleId: 'body-sport', selectedColor: '#ff0000' },{ partName: 'Wheels', selectedStyleId: 'wheels-alloy', selectedColor: '#cccccc' }] };
const SUV: DesignState = { parts: [{ partName: 'Body', selectedStyleId: 'body-suv', selectedColor: '#00ff00' },{ partName: 'Wheels', selectedStyleId: 'wheels-alloy', selectedColor: '#000000' }] };
const SAVED_SUV: SavedDesign = { id: 'd-suv', name: 'Green SUV', savedAt: '2026-01-01T00:00:00.000Z', design: SUV, installedParts: ['wheelFL','bonnet'] };
const ORDER: Order = { id: 'order-1', userId: 'u1', designSnapshot: [{ partName: 'Body', styleId: 'body-sport', color: '#0000ff' },{ partName: 'Wheels', styleId: 'wheels-alloy', color: '#000000' }], createdAt: '2026-01-01T00:00:00.000Z' };

describe('CarConfiguratorComponent — saved designs and order preview', () => {
  let component: CarConfiguratorComponent;
  let designService: VehicleDesignService;
  let carService: { loadVehicleConfig: jest.Mock; loadOrders: jest.Mock; placeOrder: jest.Mock };

  beforeEach(async () => {
    carService = { loadVehicleConfig: jest.fn(() => of(CONFIG)), loadOrders: jest.fn(() => of([ORDER])), placeOrder: jest.fn(() => of({ orderId: 'order-new' })) };
    await TestBed.configureTestingModule({ imports: [CarConfiguratorComponent], providers: [{ provide: CarConfiguratorService, useValue: carService }] })
      .overrideComponent(CarConfiguratorComponent, { set: { template: '', imports: [] } })
      .compileComponents();
    designService = TestBed.inject(VehicleDesignService);
    jest.spyOn(designService, 'loadDesign').mockImplementation(() => { designService.openDesign({ id: 'd-red', name: 'Red sport', savedAt: '2026-01-02T00:00:00.000Z', design: RED, installedParts: [] }); return of(RED); });
    jest.spyOn(designService, 'listDesigns').mockReturnValue(of([SAVED_SUV]));
    jest.spyOn(designService, 'updateDesign').mockImplementation((id, name, state, installedParts = []) => { const saved = { id, name, savedAt: 'now', design: state, installedParts }; designService.openDesign(saved); return of(saved); });
    jest.spyOn(designService, 'createDesign').mockImplementation((name, state, installedParts = []) => { const saved = { id: 'd-new', name, savedAt: 'now', design: state, installedParts }; designService.openDesign(saved); return of(saved); });
    const fixture = TestBed.createComponent(CarConfiguratorComponent);
    component = fixture.componentInstance;
  });

  it('loads saved designs on start and opens the latest design', () => {
    expect(component.savedDesigns()).toEqual([SAVED_SUV]);
    expect(component.activeDesign()?.name).toBe('Red sport');
    expect(component.currentDesign).toEqual(RED);
  });

  it('overwrites the open design on Save', () => {
    component.saveDesign();
    expect(designService.updateDesign).toHaveBeenCalledWith('d-red', 'Red sport', RED, []);
    expect(component.saveConfirmation()).toBe(true);
  });

  it('orders the open design', () => {
    component.confirmOrder({ saveFirst: false });
    expect(carService.placeOrder).toHaveBeenCalledWith('d-red');
    expect(component.confirmedOrderId()).toBe('order-new');
  });

  it('previews an order and restores design on back', () => {
    component.onViewOrder(ORDER);
    expect(component.isPreviewing()).toBe(true);
    component.onBackToDesign();
    expect(component.isPreviewing()).toBe(false);
    expect(component.currentDesign).toEqual(RED);
  });
});
