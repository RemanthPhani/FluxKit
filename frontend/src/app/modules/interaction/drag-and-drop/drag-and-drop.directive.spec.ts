import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DraggableDirective } from './draggable.directive';
import { DropZoneDirective } from './drop-zone.directive';
import { DragAndDropService } from './drag-and-drop.service';
import type { DragPayload } from './drag-and-drop.model';

const SPORT_HOOD: DragPayload = { styleId: 'sport-01', partName: 'hood', styleType: 'sport' };

@Component({ standalone: true, imports: [DraggableDirective], template: `<div [fkDraggable]="payload" (dragStart)="onDragStart($event)">D</div>` })
class DraggableHostComponent { payload: DragPayload = { ...SPORT_HOOD }; lastDragStart: DragPayload | null = null; onDragStart(p: DragPayload): void { this.lastDragStart = p; } }

@Component({ standalone: true, imports: [DropZoneDirective], template: `<div fkDropZone [fkDropZoneType]="zoneType" (dropped)="onDropped($event)">Z</div>` })
class DropZoneHostComponent { zoneType = 'hood'; lastDropped: DragPayload | null = null; onDropped(p: DragPayload): void { this.lastDropped = p; } }

describe('DraggableDirective', () => {
  let fixture: ComponentFixture<DraggableHostComponent>;
  let service: DragAndDropService;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [DraggableHostComponent], providers: [DragAndDropService] }).compileComponents();
    fixture = TestBed.createComponent(DraggableHostComponent);
    service = TestBed.inject(DragAndDropService);
    fixture.detectChanges();
    el = fixture.debugElement.query(By.directive(DraggableDirective)).nativeElement as HTMLElement;
  });

  it('sets touch-action: none on the host element', () => { expect(el.style.touchAction).toBe('none'); });
  it('emits dragStart on pointerdown', () => { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); expect(fixture.componentInstance.lastDragStart).toEqual(SPORT_HOOD); });
  it('registers active drag in service on pointerdown', () => { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); expect(service.getActiveDrag()).toEqual(SPORT_HOOD); });
  it('clears active drag on document pointerup when no drop zone consumed', () => {
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    expect(service.getActiveDrag()).toBeNull();
  });
});

describe('DropZoneDirective', () => {
  let fixture: ComponentFixture<DropZoneHostComponent>;
  let service: DragAndDropService;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [DropZoneHostComponent], providers: [DragAndDropService] }).compileComponents();
    fixture = TestBed.createComponent(DropZoneHostComponent);
    service = TestBed.inject(DragAndDropService);
    fixture.detectChanges();
    el = fixture.debugElement.query(By.directive(DropZoneDirective)).nativeElement as HTMLElement;
  });

  it('emits dropped when partName matches fkDropZoneType', () => { service.setActiveDrag(SPORT_HOOD); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); expect(fixture.componentInstance.lastDropped).toEqual(SPORT_HOOD); });
  it('does NOT emit dropped when no active drag', () => { el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); expect(fixture.componentInstance.lastDropped).toBeNull(); });
  it('clears active drag after successful drop', () => { service.setActiveDrag(SPORT_HOOD); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); expect(service.getActiveDrag()).toBeNull(); });
});
