import * as THREE from 'three';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { DesignState } from '../../shared/models/vehicle-config.model';
import { VehicleDesignService, partsToDesignState } from './vehicle-design.service';

const FAKE_RESPONSE = { data: { id: 'design-001', userId: 'user-001', parts: [{ partName: 'body', styleId: 'sport', color: '#FF0000' },{ partName: 'wheels', styleId: 'alloy', color: '#000000' }], savedAt: '2024-01-01T00:00:00.000Z' } };
const FAKE_STATE: DesignState = { parts: [{ partName: 'body', selectedStyleId: 'sport', selectedColor: '#FF0000' },{ partName: 'wheels', selectedStyleId: 'alloy', selectedColor: '#000000' }] };

describe('VehicleDesignService', () => {
  let service: VehicleDesignService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [VehicleDesignService, provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(VehicleDesignService); httpMock = TestBed.inject(HttpTestingController);
  });
  afterEach(() => { httpMock.verify(); TestBed.resetTestingModule(); });

  it('currentDesign$ starts as null', () => { expect(service.currentDesign$()).toBeNull(); });

  describe('loadDesign()', () => {
    it('sends GET to /api/v1/design and maps backend fields to frontend', () => {
      let result: DesignState | undefined;
      service.loadDesign().subscribe((s) => { result = s; });
      const req = httpMock.expectOne('/api/v1/design'); expect(req.request.method).toBe('GET');
      req.flush(FAKE_RESPONSE);
      expect(result?.parts[0].selectedStyleId).toBe('sport');
      expect(result?.parts[0].selectedColor).toBe('#FF0000');
      expect(service.currentDesign$()).toEqual(FAKE_STATE);
    });
  });

  describe('saveDesign()', () => {
    it('sends PUT to /api/v1/design with mapped body', () => {
      service.saveDesign(FAKE_STATE).subscribe();
      const req = httpMock.expectOne('/api/v1/design'); expect(req.request.method).toBe('PUT');
      expect(req.request.body.parts[0].styleId).toBe('sport');
      expect(req.request.body.parts[0].color).toBe('#FF0000');
      req.flush(FAKE_RESPONSE);
    });
    it('updates currentDesign$ and savedDesign$ on success', () => {
      service.saveDesign(FAKE_STATE).subscribe();
      httpMock.expectOne('/api/v1/design').flush(FAKE_RESPONSE);
      expect(service.currentDesign$()).toEqual(FAKE_STATE);
      expect(service.savedDesign$()).toEqual(FAKE_STATE);
    });
  });

  describe('updatePartSelection()', () => {
    it('updates a single part in currentDesign$ without HTTP', () => {
      service.loadDesign().subscribe();
      httpMock.expectOne('/api/v1/design').flush(FAKE_RESPONSE);
      service.updatePartSelection('body', 'suv', '#0000FF');
      const updated = service.currentDesign$();
      expect(updated?.parts[0].selectedStyleId).toBe('suv');
      expect(updated?.parts[0].selectedColor).toBe('#0000FF');
    });
    it('is a no-op when currentDesign$ is null', () => {
      service.updatePartSelection('body', 'suv', '#0000FF');
      expect(service.currentDesign$()).toBeNull();
    });
  });

  describe('partsToDesignState()', () => {
    it('converts backend parts to DesignState', () => {
      const result = partsToDesignState([{ partName: 'body', styleId: 'sport', color: '#FF0000' }]);
      expect(result.parts[0]).toEqual({ partName: 'body', selectedStyleId: 'sport', selectedColor: '#FF0000' });
    });
  });

  describe('listDesigns()', () => {
    it('sends GET to /api/v1/designs', () => {
      service.listDesigns().subscribe();
      httpMock.expectOne('/api/v1/designs').flush({ data: [] });
    });
  });

  describe('deleteDesign()', () => {
    it('sends DELETE to /api/v1/designs/:id', () => {
      service.deleteDesign('design-001').subscribe();
      httpMock.expectOne('/api/v1/designs/design-001');
    });
  });
});
