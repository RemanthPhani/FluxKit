import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';

/**
 * Functional route guard that allows activation only when the user holds a
 * valid session token in localStorage.
 *
 * Returns `true` when authenticated; redirects to `/login` otherwise.
 *
 * Requirements: 2.11
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  return authService.hasToken() ? true : router.createUrlTree(['/login']);
};
