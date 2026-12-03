import { DragAndDropService } from './drag-and-drop.service';
import type { DragPayload } from './drag-and-drop.model';

const SPORT_HOOD: DragPayload = { styleId: 'sport-01', partName: 'hood', styleType: 'sport' };
const CLASSIC_DOOR: DragPayload = { styleId: 'classic-01', partName: 'door', styleType: 'classic' };

describe('DragAndDropService', () => {
  let service: DragAndDropService;
  beforeEach(() => { service = new DragAndDropService(); });

  it('returns null before any drag starts', () => { expect(service.getActiveDrag()).toBeNull(); });
  it('stores the given payload', () => { service.setActiveDrag(SPORT_HOOD); expect(service.getActiveDrag()).toEqual(SPORT_HOOD); });
  it('calls highlightDropZones with payload partName', () => { const spy = jest.spyOn(service, 'highlightDropZones'); service.setActiveDrag(SPORT_HOOD); expect(spy).toHaveBeenCalledWith(SPORT_HOOD.partName); });
  it('clearActiveDrag sets to null', () => { service.setActiveDrag(SPORT_HOOD); service.clearActiveDrag(); expect(service.getActiveDrag()).toBeNull(); });
  it('getPreDragSnapshot returns null initially', () => { expect(service.getPreDragSnapshot()).toBeNull(); });
  it('snapshot returns previous payload after second drag', () => { service.setActiveDrag(SPORT_HOOD); service.setActiveDrag(CLASSIC_DOOR); expect(service.getPreDragSnapshot()).toEqual(SPORT_HOOD); });
  it('emits null initially from highlightedPartName$', () => { const vals: (string | null)[] = []; service.highlightedPartName$.subscribe(v => vals.push(v)); expect(vals).toEqual([null]); });
  it('emits partName after highlightDropZones', () => { const vals: (string | null)[] = []; service.highlightedPartName$.subscribe(v => vals.push(v)); service.highlightDropZones('hood'); expect(vals).toEqual([null, 'hood']); });
  it('revertToPreDragState clears drag and highlights', () => { service.setActiveDrag(SPORT_HOOD); service.revertToPreDragState(); expect(service.getActiveDrag()).toBeNull(); expect(service.isDropZoneHighlighted(SPORT_HOOD.partName)).toBe(false); });
});
