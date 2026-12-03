import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { SavedDesign } from '../../../../shared/models/saved-design.model';
import { SavedDesignsComponent } from './saved-designs.component';

const DESIGNS: SavedDesign[] = [
  { id: 'd1', name: 'Red sport', savedAt: '2026-01-02T10:00:00.000Z', design: { parts: [] }, installedParts: [] },
  { id: 'd2', name: 'Blue SUV', savedAt: '2026-01-01T10:00:00.000Z', design: { parts: [] }, installedParts: [] },
];

describe('SavedDesignsComponent', () => {
  let fixture: ComponentFixture<SavedDesignsComponent>;
  let component: SavedDesignsComponent;
  let el: HTMLElement;

  function setInputs(inputs: Partial<Record<'designs' | 'activeId' | 'hasUnsavedChanges' | 'disabled', unknown>>): void {
    for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
    fixture.detectChanges();
  }
  function button(label: string): HTMLButtonElement {
    const found = el.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    if (!found) throw new Error(`No button labelled "${label}"`);
    return found;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SavedDesignsComponent] }).compileComponents();
    fixture = TestBed.createComponent(SavedDesignsComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
  });

  it('shows empty state when no designs', () => { setInputs({ designs: [] }); expect(el.textContent).toContain('No saved designs yet.'); });
  it('lists designs and marks active one', () => {
    setInputs({ designs: DESIGNS, activeId: 'd1' });
    const items = el.querySelectorAll('.fk-designs__item');
    expect(items).toHaveLength(2);
    expect(items[0].classList).toContain('fk-designs__item--active');
  });
  it('emits open directly when no unsaved changes', () => {
    const spy = jest.fn(); component.open.subscribe(spy);
    setInputs({ designs: DESIGNS, activeId: 'd1', hasUnsavedChanges: false });
    button('Open design Blue SUV').click();
    expect(spy).toHaveBeenCalledWith('d2');
  });
  it('emits delete after confirmation', () => {
    const spy = jest.fn(); component.delete.subscribe(spy);
    setInputs({ designs: DESIGNS });
    button('Delete design Red sport').click(); fixture.detectChanges();
    expect(spy).not.toHaveBeenCalled();
    button('Yes, confirm').click();
    expect(spy).toHaveBeenCalledWith('d1');
  });
  it('emits trimmed name from Save as new and closes form', () => {
    const spy = jest.fn(); component.saveAsNew.subscribe(spy);
    setInputs({ designs: [] });
    button('Save the current design as a new design').click(); fixture.detectChanges();
    component.nameControl.setValue('  Green build  ');
    component.submitSaveAsNew(); fixture.detectChanges();
    expect(spy).toHaveBeenCalledWith('Green build');
    expect(component.formOpen()).toBe(false);
  });
  it('blocks saveAsNew for empty name', () => {
    const spy = jest.fn(); component.saveAsNew.subscribe(spy);
    component.showSaveForm(); component.nameControl.setValue('');
    component.submitSaveAsNew();
    expect(spy).not.toHaveBeenCalled();
    expect(component.formOpen()).toBe(true);
  });
});
