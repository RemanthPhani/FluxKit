import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DraggableDirective } from '../drag-and-drop';
import type { DragPayload } from '../drag-and-drop';
import type { VehicleConfig, VehiclePart, StyleType, StyleSelectionEvent, ColorSelectionEvent } from '../../../shared/models/vehicle-config.model';

interface PartSelection { styleId: string; color: string; }

@Component({
  selector: 'fk-car-part-selector',
  standalone: true,
  imports: [CommonModule, DraggableDirective],
  templateUrl: './car-part-selector.component.html',
  styleUrls: ['./car-part-selector.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarPartSelectorComponent implements OnInit {
  @Input({ required: true }) vehicleConfig!: VehicleConfig;
  @Output() readonly styleSelected = new EventEmitter<StyleSelectionEvent>();
  @Output() readonly colorSelected = new EventEmitter<ColorSelectionEvent>();
  readonly selections = new Map<string, PartSelection>();

  ngOnInit(): void { this.initSelections(); }

  buildDragPayload(part: VehiclePart, styleType: StyleType): DragPayload {
    return { styleId: styleType.styleId, partName: part.partName, styleType: styleType.styleName };
  }

  getColorsForPart(part: VehiclePart): readonly string[] {
    const sel = this.selections.get(part.partName);
    if (!sel) return part.styleTypes[0]?.colors ?? [];
    const found = part.styleTypes.find((s) => s.styleId === sel.styleId);
    return found?.colors ?? [];
  }

  getSelectedStyleId(partName: string): string { return this.selections.get(partName)?.styleId ?? ''; }
  isStyleSelected(partName: string, styleId: string): boolean { return this.selections.get(partName)?.styleId === styleId; }
  isColorSelected(partName: string, styleId: string, color: string): boolean { const sel = this.selections.get(partName); return sel?.styleId === styleId && sel.color === color; }

  selectStyle(partName: string, styleId: string): void {
    const existing = this.selections.get(partName);
    const part = this.vehicleConfig.parts.find((p) => p.partName === partName);
    const style = part?.styleTypes.find((s) => s.styleId === styleId);
    const firstColor = style?.colors[0] ?? existing?.color ?? '';
    this.selections.set(partName, { styleId, color: firstColor });
    this.styleSelected.emit({ partName, styleId });
  }

  selectColor(partName: string, styleId: string, color: string): void {
    const existing = this.selections.get(partName);
    this.selections.set(partName, { styleId: existing?.styleId ?? styleId, color });
    this.colorSelected.emit({ partName, styleId, color });
  }

  private initSelections(): void {
    for (const part of this.vehicleConfig.parts) {
      const firstStyle = part.styleTypes[0];
      if (!firstStyle) continue;
      this.selections.set(part.partName, { styleId: firstStyle.styleId, color: firstStyle.colors[0] ?? '' });
    }
  }
}
