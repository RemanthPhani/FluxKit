import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import type { VehicleConfig } from '../../shared/models/vehicle-config.model';
import type { Order } from '../../shared/models/order.model';
import { CarConfiguratorService } from './car-configurator.service';
import { VehicleDesignService } from './vehicle-design.service';

const FAKE_VEHICLE_CONFIG: VehicleConfig = { vehicleType: 'car', parts: [{ partName: 'body', styleTypes: [{ styleId: 'sport', styleName: 'Sport', colors: ['#FF0000', '#0000FF'] }] }] };
const FAKE_ORDER: Order = { id: 'order-001', userId: 'user-001', designSnapshot: [{ partName: 'body', styleId: 'sport', color: '#FF0000' }], lines: [], totalPriceEur: 0, weightKg: 0, powerHp: 0, createdAt: '2024-06-01T10:00:00.000Z' };

describe('CarConfiguratorService', () => {
  let service: CarConfiguratorService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [CarConfiguratorService, VehicleDesignService] });
    service = TestBed.inject(CarConfiguratorService);
  });
  afterEach(() => TestBed.resetTestingModule());

  describe('loadVehicleConfig()', () => {
    it('is defined', () => { expect(service.loadVehicleConfig).toBeDefined(); });
  });

  describe('placeOrder()', () => {
    it('is defined', () => { expect(service.placeOrder).toBeDefined(); });
  });

  describe('loadOrders()', () => {
    it('is defined', () => { expect(service.loadOrders).toBeDefined(); });
  });
});
