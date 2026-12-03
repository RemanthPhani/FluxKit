import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'fk-not-found',
  standalone: true,
  template: `
    <main>
      <h1>404 — Page Not Found</h1>
      <p>The page you requested does not exist or is not available on this platform.</p>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {}
