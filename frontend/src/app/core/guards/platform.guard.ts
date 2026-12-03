import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { PlatformConfigService } from '../services/platform-config.service';

/**
 * Factory that returns a functional route guard which allows activation only
 * when the loaded `platformType` matches `requiredType`.
 *
 * Returns `true` when the platform matches; redirects to `**` otherwise.
 *
 * Requirements: 1.2, 1.3
 */
export const platformGuard = (requiredType: string): CanActivateFn => () => {
  const platformConfigService = inject(PlatformConfigService);
  const router = inject(Router);
  return platformConfigService.platformType === requiredType
    ? true
    : router.createUrlTree(['**']);
};
