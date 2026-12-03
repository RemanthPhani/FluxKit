import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import type { BuildSpecs } from '../../assembly/build-specs';
import type { OrderSummaryLine } from '../../assembly/order-summary';
import { BuildSpecsCardComponent } from '../build-specs-card/build-specs-card.component';
import { ElementRef, OnChanges, SimpleChanges, ViewChild } from '@angular/core';

@Component({
  selector: 'fk-order-review-dialog',
  standalone: true,
  imports: [DecimalPipe, BuildSpecsCardComponent],
  templateUrl: './order-review-dialog.component.html',
  styleUrls: ['./order-review-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderReviewDialogComponent implements OnChanges {
  @Input() open = false;
  @Input({ required: true }) lines: readonly OrderSummaryLine[] = [];
  @Input() specs: BuildSpecs | null = null;
  @Input() unsavedChanges = false;
  @Input() hasSavedDesign = false;
  @Input() placing = false;
  @Input() errorMessage: string | null = null;

  @Output() readonly confirmed = new EventEmitter<{ saveFirst: boolean }>();
  @Output() readonly cancelled = new EventEmitter<void>();

  @ViewChild('dialog', { static: true })
  private readonly dialogRef!: ElementRef<HTMLDialogElement>;

  private returnFocusTo: HTMLElement | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['open']) return;
    const dialog = this.dialogRef.nativeElement;
    if (this.open && !dialog.open) {
      this.returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (!this.open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      this.returnFocusTo?.focus();
      this.returnFocusTo = null;
    }
  }

  onCancel(event: Event): void {
    event.preventDefault();
    if (!this.placing) this.cancelled.emit();
  }

  get total(): number {
    return this.lines.reduce((sum, line) => sum + line.priceEur, 0);
  }
}
