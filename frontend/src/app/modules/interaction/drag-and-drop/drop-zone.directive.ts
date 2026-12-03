import { DestroyRef, Directive, ElementRef, EventEmitter, HostListener, Input, OnInit, Output, Renderer2, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DragAndDropService } from './drag-and-drop.service';
import type { DragPayload } from './drag-and-drop.model';

const HIGHLIGHT_CLASS = 'fk-drop-zone--highlighted';

@Directive({
  selector: '[fkDropZone]',
  standalone: true,
})
export class DropZoneDirective implements OnInit {
  @Input({ required: true }) fkDropZoneType!: string;
  @Output() readonly dropped = new EventEmitter<DragPayload>();

  private readonly dragAndDropService = inject(DragAndDropService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly renderer = inject(Renderer2);
  private readonly elementRef = inject(ElementRef);

  ngOnInit(): void {
    this.dragAndDropService.highlightedPartName$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((partName) => {
        if (partName === this.fkDropZoneType) {
          this.renderer.addClass(this.elementRef.nativeElement, HIGHLIGHT_CLASS);
        } else {
          this.renderer.removeClass(this.elementRef.nativeElement, HIGHLIGHT_CLASS);
        }
      });
  }

  @HostListener('pointerup', ['$event'])
  onPointerUp(_event: PointerEvent): void {
    const payload = this.dragAndDropService.getActiveDrag();
    if (payload !== null && payload.partName === this.fkDropZoneType) {
      this.dragAndDropService.clearActiveDrag();
      this.dragAndDropService.clearDropZoneHighlights();
      this.dropped.emit(payload);
    }
  }
}
