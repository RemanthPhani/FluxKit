import { inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';

import { validatePlatformConfig, type ValidatedPlatformConfig } from '../validate-platform-config';

/**
 * PlatformConfigService
 *
 * Loaded once via APP_INITIALIZER before any route is activated.
 * Requirements: 1.1, 1.2, 1.5, 1.7, 1.8
 */
@Injectable({ providedIn: 'root' })
export class PlatformConfigService {
  readonly configError = signal<string | null>(null);

  private readonly titleService = inject(Title);
  private config: ValidatedPlatformConfig | null = null;

  load(): Promise<void> {
    return fetch('/assets/config/platform.config.json')
      .then((response) => {
        if (!response.ok) {
          throw new Error(
            `Platform configuration file could not be loaded (HTTP ${response.status}). ` +
              `Ensure "public/assets/config/platform.config.json" exists.`,
          );
        }
        return response.json() as Promise<unknown>;
      })
      .then((raw) => { this.validateAndApply(raw); })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        this.configError.set(message);
        console.error('[PlatformConfigService]', message);
      });
  }

  get platformType(): string { return this.config?.platformType ?? ''; }
  get siteName(): string { return this.config?.siteName ?? ''; }

  private validateAndApply(raw: unknown): void {
    const result = validatePlatformConfig(raw);
    if ('error' in result) throw new Error(result.error);
    this.config = result;
    this.titleService.setTitle(result.siteName);
  }
}
