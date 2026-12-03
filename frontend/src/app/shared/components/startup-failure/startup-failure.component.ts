import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/**
 * StartupFailureComponent
 *
 * Rendered by AppComponent when PlatformConfigService.configError is set.
 */
@Component({
  selector: 'fk-startup-failure',
  standalone: true,
  imports: [],
  templateUrl: './startup-failure.component.html',
  styleUrl: './startup-failure.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StartupFailureComponent {
  @Input() message: string = '';
}
