import { Directive, EventEmitter, HostBinding, HostListener, Input, Output, inject } from '@angular/core';
import { DragAndDropService } from './drag-and-drop.service';
import type { DragPayload } from './drag-and-drop.model';

@Directive({
  selector: '[fkDraggable]',
  standalone: true,
})
export class DraggableDirective {
  @Input({ required: true }) fkDraggable!: DragPayload;
  @Output() readonly dragStart = new EventEmitter<DragPayload>();
  @HostBinding('style.touchAction') readonly touchAction = 'none';
  @HostBinding('style.cursor') readonly cursor = 'grab';

  private readonly dragAndDropService = inject(DragAndDropService);

  @HostListener('pointerdown', ['$event'])
  onPointerDown(event: PointerEvent): void {
    event.preventDefault();
    this.dragAndDropService.setActiveDrag(this.fkDraggable);
    this.dragAndDropService.highlightDropZones(this.fkDraggable.partName);
    this.dragStart.emit(this.fkDraggable);
  }

  @HostListener('document:pointerup')
  onDocumentPointerUp(): void {
    if (this.dragAndDropService.getActiveDrag() !== null) {
      this.dragAndDropService.revertToPreDragState();
      this.dragAndDropService.clearActiveDrag();
      this.dragAndDropService.clearDropZoneHighlights();
    }
  }
}
