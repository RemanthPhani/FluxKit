import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/**
 * SpookyGateComponent
 *
 * Full-screen transition overlay with crypt doors, blinking eyes and a message.
 */
@Component({
  selector: 'fk-spooky-gate',
  standalone: true,
  imports: [],
  templateUrl: './spooky-gate.component.html',
  styleUrl: './spooky-gate.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'status', 'aria-live': 'polite' },
})
export class SpookyGateComponent {
  @Input() message = 'The crypt awakens…';
}
