import { NgModule } from '@angular/core';
import { DraggableDirective } from './draggable.directive';
import { DropZoneDirective } from './drop-zone.directive';
import { DragAndDropService } from './drag-and-drop.service';

@NgModule({
  imports: [DraggableDirective, DropZoneDirective],
  exports: [DraggableDirective, DropZoneDirective],
  providers: [DragAndDropService],
})
export class DragAndDropModule {}
