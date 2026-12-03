import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { PlatformConfigService } from './core/services/platform-config.service';
import { StartupFailureComponent } from './shared/components/startup-failure/startup-failure.component';

/**
 * Root application component.
 *
 * Reads the `configError` signal from `PlatformConfigService` (populated by
 * the APP_INITIALIZER before any routes activate).  When a config error is
 * present the app cannot route anywhere meaningful, so we render the
 * StartupFailureComponent instead of the router outlet.
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, StartupFailureComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  protected readonly configError = inject(PlatformConfigService).configError;
}
