import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import type { Order } from '../../../../shared/models/order.model';

@Component({
  selector: 'fk-my-orders',
  standalone: true,
  imports: [DatePipe, DecimalPipe],
  templateUrl: './my-orders.component.html',
  styleUrls: ['./my-orders.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyOrdersComponent {
  @Input() orders: readonly Order[] = [];
  @Input() loading = false;
  @Input() errorMessage: string | null = null;
  @Input() highlightId: string | null = null;
  @Input() viewingId: string | null = null;

  @Output() readonly refresh = new EventEmitter<void>();
  @Output() readonly view = new EventEmitter<Order>();

  shortId(id: string): string { return id.slice(0, 8).toUpperCase(); }
}
