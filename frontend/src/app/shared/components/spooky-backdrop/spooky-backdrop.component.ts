import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * SpookyBackdropComponent
 *
 * Purely decorative, full-viewport haunted-night scene rendered with CSS.
 * aria-hidden so screen readers skip it.
 */
@Component({
  selector: 'fk-spooky-backdrop',
  standalone: true,
  imports: [],
  templateUrl: './spooky-backdrop.component.html',
  styleUrl: './spooky-backdrop.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class SpookyBackdropComponent {
  readonly bats: readonly number[] = [1, 2, 3, 4];
  readonly embers: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8];
}
