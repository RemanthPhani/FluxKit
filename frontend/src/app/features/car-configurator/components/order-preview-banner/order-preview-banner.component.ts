import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'fk-order-preview-banner',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './order-preview-banner.component.html',
  styleUrls: ['./order-preview-banner.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderPreviewBannerComponent {
  @Input({ required: true }) orderId = '';
  @Input() createdAt = '';

  @Output() readonly back = new EventEmitter<void>();
  @Output() readonly useAsDesign = new EventEmitter<void>();

  get shortId(): string { return this.orderId.slice(0, 8).toUpperCase(); }
}
