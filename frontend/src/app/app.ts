import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { PlatformConfigService } from './core/services/platform-config.service';
import { StartupFailureComponent } from './shared/components/startup-failure/startup-failure.component';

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
