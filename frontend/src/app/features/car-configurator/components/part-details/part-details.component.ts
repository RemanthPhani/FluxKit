import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import type { ConfigPartName } from '../../assembly/assembly-catalogue';
import type { PartInfo } from '../../assembly/part-info';

export interface PartOptionChange { readonly part: ConfigPartName; readonly styleId: string; }
export interface PartColorChange { readonly part: ConfigPartName; readonly color: string; }

@Component({
  selector: 'fk-part-details',
  standalone: true,
  templateUrl: './part-details.component.html',
  styleUrls: ['./part-details.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartDetailsComponent {
  @Input({ required: true }) info!: PartInfo;
  @Input() compact = false;

  @Output() readonly optionSelected = new EventEmitter<PartOptionChange>();
  @Output() readonly colorSelected = new EventEmitter<PartColorChange>();
  @Output() readonly openToggled = new EventEmitter<void>();
  @Output() readonly installRequested = new EventEmitter<void>();
  @Output() readonly uninstallRequested = new EventEmitter<void>();

  selectOption(styleId: string): void {
    if (this.info.optionsPart) this.optionSelected.emit({ part: this.info.optionsPart, styleId });
  }

  selectColor(color: string): void {
    if (this.info.colorPart) this.colorSelected.emit({ part: this.info.colorPart, color });
  }

  get selectedOptionName(): string {
    return this.info.options.find((o) => o.selected)?.name ?? '';
  }
}
