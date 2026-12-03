import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { VehicleConfig } from '../../shared/models/vehicle-config.model';
import type { Order } from '../../shared/models/order.model';
import { CarConfiguratorService } from './car-configurator.service';

const FAKE_VEHICLE_CONFIG: VehicleConfig = { vehicleType: 'car', parts: [{ partName: 'body', styleTypes: [{ styleId: 'sport', styleName: 'Sport', colors: ['#FF0000', '#0000FF'] }, { styleId: 'sedan', styleName: 'Sedan', colors: ['#FFFFFF'] }] }, { partName: 'wheels', styleTypes: [{ styleId: 'alloy', styleName: 'Alloy', colors: ['#C0C0C0'] }] }] };
const FAKE_ORDER: Order = { id: 'order-001', userId: 'user-001', designSnapshot: [{ partName: 'body', styleId: 'sport', color: '#FF0000' }], createdAt: '2024-06-01T10:00:00.000Z' };
const FAKE_ORDER_2: Order = { id: 'order-002', userId: 'user-001', designSnapshot: [], createdAt: '2024-06-02T11:00:00.000Z' };

describe('CarConfiguratorService', () => {
  let service: CarConfiguratorService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [CarConfiguratorService, provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CarConfiguratorService);
    httpMock = TestBed.inject(HttpTestingController);
  });
  afterEach(() => { httpMock.verify(); TestBed.resetTestingModule(); });

  describe('loadVehicleConfig()', () => {
    it('sends GET to /api/v1/vehicle-config and unwraps response', () => {
      let result: VehicleConfig | undefined;
      service.loadVehicleConfig().subscribe((c) => { result = c; });
      const req = httpMock.expectOne('/api/v1/vehicle-config');
      expect(req.request.method).toBe('GET');
      req.flush({ data: FAKE_VEHICLE_CONFIG });
      expect(result).toEqual(FAKE_VEHICLE_CONFIG);
    });
  });

  describe('placeOrder()', () => {
    it('sends POST to /api/v1/orders with empty body when no designId', () => {
      service.placeOrder().subscribe();
      const req = httpMock.expectOne('/api/v1/orders');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({});
      req.flush({ data: FAKE_ORDER });
    });
    it('sends { designId } when designId is given', () => {
      service.placeOrder('design-42').subscribe();
      const req = httpMock.expectOne('/api/v1/orders');
      expect(req.request.body).toEqual({ designId: 'design-42' });
      req.flush({ data: FAKE_ORDER });
    });
    it('returns { orderId }', () => {
      let result: { orderId: string } | undefined;
      service.placeOrder().subscribe((r) => { result = r; });
      httpMock.expectOne('/api/v1/orders').flush({ data: FAKE_ORDER });
      expect(result).toEqual({ orderId: 'order-001' });
    });
  });

  describe('loadOrders()', () => {
    it('sends GET to /api/v1/orders and returns Order[]', () => {
      let result: Order[] | undefined;
      service.loadOrders().subscribe((o) => { result = o; });
      httpMock.expectOne('/api/v1/orders').flush({ data: [FAKE_ORDER, FAKE_ORDER_2] });
      expect(result).toHaveLength(2);
    });
    it('returns empty array when no orders', () => {
      let result: Order[] | undefined;
      service.loadOrders().subscribe((o) => { result = o; });
      httpMock.expectOne('/api/v1/orders').flush({ data: [] });
      expect(result).toEqual([]);
    });
  });
});
