import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import type { DragPayload } from './drag-and-drop.model';

@Injectable()
export class DragAndDropService {
  private activeDrag: DragPayload | null = null;
  private preDragSnapshot: DragPayload | null = null;
  private readonly highlightedPartNameSubject = new BehaviorSubject<string | null>(null);

  readonly highlightedPartName$: Observable<string | null> = this.highlightedPartNameSubject.asObservable();

  setActiveDrag(payload: DragPayload): void {
    this.preDragSnapshot = this.activeDrag;
    this.activeDrag = payload;
    this.highlightDropZones(payload.partName);
  }

  getActiveDrag(): DragPayload | null { return this.activeDrag; }
  clearActiveDrag(): void { this.activeDrag = null; }
  getPreDragSnapshot(): DragPayload | null { return this.preDragSnapshot; }

  highlightDropZones(partName: string): void { this.highlightedPartNameSubject.next(partName); }
  clearDropZoneHighlights(): void { this.highlightedPartNameSubject.next(null); }
  isDropZoneHighlighted(partName: string): boolean { return this.highlightedPartNameSubject.getValue() === partName; }

  revertToPreDragState(): void {
    this.clearActiveDrag();
    this.clearDropZoneHighlights();
  }
}
