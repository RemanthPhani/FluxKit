import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CarConfiguratorComponent } from '../../features/car-configurator/car-configurator.component';

@Component({
  selector: 'fk-car-studio',
  standalone: true,
  imports: [CarConfiguratorComponent],
  template: `<main class="fk-car-studio"><fk-car-configurator /></main>`,
  styles: [`:host { display: block; height: 100%; } .fk-car-studio { height: 100%; }`],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarStudioComponent {}
