import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { Router } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { platformGuard } from './core/guards/platform.guard';
import { PlatformConfigService } from './core/services/platform-config.service';

const homeRedirect = () => {
  const platformType = inject(PlatformConfigService).platformType;
  const router = inject(Router);
  if (platformType === 'vehicle-platform') return router.createUrlTree(['/car-studio']);
  return router.createUrlTree(['/courses']);
};

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./views/auth/auth.component').then(m => m.AuthComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: 'courses',
        canActivate: [platformGuard('learning-game')],
        loadComponent: () => import('./views/learning-game/learning-home.component').then(m => m.LearningHomeComponent),
      },
      {
        path: 'courses/:courseId/levels',
        canActivate: [platformGuard('learning-game')],
        loadComponent: () => import('./views/learning-game/level-details.component').then(m => m.LevelDetailsViewComponent),
      },
      {
        path: 'courses/:courseId/levels/:levelIndex/play',
        canActivate: [platformGuard('learning-game')],
        loadComponent: () => import('./features/learning-game/game-format-launcher.component').then(m => m.GameFormatLauncherComponent),
      },
      {
        path: 'car-studio',
        canActivate: [platformGuard('vehicle-platform')],
        loadComponent: () => import('./views/car-studio/car-studio.component').then(m => m.CarStudioComponent),
      },
      { path: '', canActivate: [homeRedirect], children: [] },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./views/not-found/not-found.component').then(m => m.NotFoundComponent),
  },
];
