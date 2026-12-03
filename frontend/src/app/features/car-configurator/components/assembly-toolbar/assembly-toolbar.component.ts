import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import type { CameraPreset } from '../../assembly/car-assembly-scene';

interface PresetButton { readonly preset: CameraPreset; readonly label: string; }

@Component({
  selector: 'fk-assembly-toolbar',
  standalone: true,
  templateUrl: './assembly-toolbar.component.html',
  styleUrls: ['./assembly-toolbar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssemblyToolbarComponent {
  @Input() installedCount = 0;
  @Input() total = 24;
  @Input() canUndo = false;
  @Input() dimensionsOn = false;
  @Input() headlightsOn = false;
  @Input() headlightsInstalled = false;

  @Output() readonly hint = new EventEmitter<void>();
  @Output() readonly undo = new EventEmitter<void>();
  @Output() readonly rotate = new EventEmitter<-1 | 1>();
  @Output() readonly dimensionsToggled = new EventEmitter<void>();
  @Output() readonly headlightsToggled = new EventEmitter<void>();
  @Output() readonly cameraPreset = new EventEmitter<CameraPreset>();

  readonly presets: readonly PresetButton[] = [
    { preset: 'overview', label: 'Overview' },
    { preset: 'front', label: 'Front' },
    { preset: 'side', label: 'Side' },
    { preset: 'rear', label: 'Rear' },
    { preset: 'interior', label: 'Interior' },
    { preset: 'engine', label: 'Engine bay' },
  ];
}
