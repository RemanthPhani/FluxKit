import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { CarPartSelectorComponent } from './car-part-selector.component';
import { DragAndDropService } from '../drag-and-drop';
import type { VehicleConfig } from '../../../shared/models/vehicle-config.model';

const MOCK_CONFIG: VehicleConfig = {
  vehicleType: 'car',
  parts: [
    { partName: 'hood', styleTypes: [{ styleId: 'sport', styleName: 'Sport', colors: ['#FF0000', '#00FF00'] }, { styleId: 'classic', styleName: 'Classic', colors: ['#0000FF', '#FFFF00'] }] },
    { partName: 'wheels', styleTypes: [{ styleId: 'alloy', styleName: 'Alloy', colors: ['#CCCCCC'] }] },
  ],
};

describe('CarPartSelectorComponent', () => {
  let fixture: ComponentFixture<CarPartSelectorComponent>;
  let component: CarPartSelectorComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [CarPartSelectorComponent], providers: [DragAndDropService] }).compileComponents();
    fixture = TestBed.createComponent(CarPartSelectorComponent);
    component = fixture.componentInstance;
    component.vehicleConfig = MOCK_CONFIG;
    fixture.detectChanges();
  });

  it('should create', () => { expect(component).toBeTruthy(); });
  it('pre-selects first style for every part', () => { for (const part of MOCK_CONFIG.parts) expect(component.isStyleSelected(part.partName, part.styleTypes[0].styleId)).toBe(true); });
  it('emits styleSelected on selectStyle()', () => {
    const emitted: unknown[] = []; component.styleSelected.subscribe(e => emitted.push(e));
    component.selectStyle('hood', 'classic');
    expect(emitted).toHaveLength(1);
  });
  it('renders one section per part', () => { expect(fixture.debugElement.queryAll(By.css('.fk-part-section'))).toHaveLength(MOCK_CONFIG.parts.length); });
  it('getColorsForPart returns colors of selected style', () => {
    component.selectStyle('hood', 'classic');
    expect(component.getColorsForPart(MOCK_CONFIG.parts[0])).toEqual(['#0000FF', '#FFFF00']);
  });
});
