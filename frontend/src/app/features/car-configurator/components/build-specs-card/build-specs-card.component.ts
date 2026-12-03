import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import type { BuildSpecs } from '../../assembly/build-specs';

@Component({
  selector: 'fk-build-specs-card',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './build-specs-card.component.html',
  styleUrls: ['./build-specs-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuildSpecsCardComponent {
  @Input({ required: true }) specs!: BuildSpecs;
}
