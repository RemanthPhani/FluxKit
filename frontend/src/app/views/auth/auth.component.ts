import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { timer } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { SpookyBackdropComponent } from '../../shared/components/spooky-backdrop/spooky-backdrop.component';
import { SpookyGateComponent } from '../../shared/components/spooky-gate/spooky-gate.component';

export const ENTRY_TRANSITION_MS = 1800;

@Component({
  selector: 'fk-auth',
  standalone: true,
  imports: [SpookyBackdropComponent, SpookyGateComponent],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly identifier = signal('');
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly entering = signal(false);

  onSubmit(event: Event): void {
    event.preventDefault();
    const id = this.identifier().trim();
    if (!id) return;
    this.loading.set(true);
    this.errorMessage.set(null);
    this.authService.login(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.loading.set(false); this.enterApp(); },
      error: () => { this.loading.set(false); this.errorMessage.set('Something went wrong. Please try again.'); },
    });
  }

  private enterApp(): void {
    if (this.prefersReducedMotion()) { void this.router.navigate(['/']); return; }
    this.entering.set(true);
    timer(ENTRY_TRANSITION_MS).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => void this.router.navigate(['/']));
  }

  private prefersReducedMotion(): boolean {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
}
