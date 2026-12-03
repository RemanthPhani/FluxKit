import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PlatformConfigService } from '../services/platform-config.service';

export const platformGuard = (requiredType: string): CanActivateFn => () => {
  const platformConfigService = inject(PlatformConfigService);
  const router = inject(Router);
  return platformConfigService.platformType === requiredType ? true : router.createUrlTree(['**']);
};
