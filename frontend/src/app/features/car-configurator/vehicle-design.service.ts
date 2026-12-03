import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import type { DesignState, PartDesignState } from '../../shared/models/vehicle-config.model';
import type { ActiveDesign, SavedDesign } from '../../shared/models/saved-design.model';

export interface PartSelectionDto { readonly partName: string; readonly styleId: string; readonly color: string; }
interface VehicleDesignDto { readonly id: string; readonly userId: string; readonly name?: string; readonly parts: readonly PartSelectionDto[]; readonly installedParts?: readonly string[]; readonly savedAt: string; }
interface ApiDataResponse<T> { readonly data: T; }

@Injectable({ providedIn: 'root' })
export class VehicleDesignService {
  private readonly http = inject(HttpClient);
  readonly currentDesign$ = signal<DesignState | null>(null);
  readonly savedDesign$ = signal<DesignState | null>(null);
  readonly activeDesign$ = signal<ActiveDesign | null>(null);
  readonly hasUnsavedChanges$ = computed(() => {
    const current = this.currentDesign$(); const saved = this.savedDesign$();
    return current !== null && (saved === null || !sameDesign(current, saved));
  });

  loadDesign(): Observable<DesignState> {
    return this.http.get<ApiDataResponse<VehicleDesignDto>>('/api/v1/design').pipe(
      tap((response) => { const dto = response.data; this.savedDesign$.set(dto.id ? this.toDesignState(dto) : null); this.activeDesign$.set(dto.id ? toActive(dto) : null); }),
      map((response) => this.toDesignState(response.data)),
      tap((state) => this.currentDesign$.set(state)),
    );
  }

  saveDesign(state: DesignState): Observable<DesignState> {
    const parts: PartSelectionDto[] = state.parts.map((p) => ({ partName: p.partName, styleId: p.selectedStyleId, color: p.selectedColor }));
    return this.http.put<ApiDataResponse<VehicleDesignDto>>('/api/v1/design', { parts }).pipe(
      tap((response) => this.activeDesign$.set(toActive(response.data))),
      map((response) => this.toDesignState(response.data)),
      tap((saved) => { this.currentDesign$.set(saved); this.savedDesign$.set(saved); }),
    );
  }

  updatePartSelection(partName: string, styleId: string, color: string): void {
    const current = this.currentDesign$();
    if (current === null) return;
    const updatedParts: readonly PartDesignState[] = current.parts.map((p) => p.partName === partName ? { partName: p.partName, selectedStyleId: styleId, selectedColor: color } : p);
    this.currentDesign$.set({ parts: updatedParts });
  }

  replaceDesign(state: DesignState): void { this.currentDesign$.set(state); }

  listDesigns(): Observable<SavedDesign[]> {
    return this.http.get<ApiDataResponse<VehicleDesignDto[]>>('/api/v1/designs').pipe(map((response) => response.data.map((dto) => this.toSavedDesign(dto))));
  }

  createDesign(name: string, state: DesignState, installedParts: readonly string[] = []): Observable<SavedDesign> {
    return this.http.post<ApiDataResponse<VehicleDesignDto>>('/api/v1/designs', { name, parts: toPartDtos(state), installedParts: [...installedParts] }).pipe(
      map((response) => this.toSavedDesign(response.data)),
      tap((saved) => this.openDesign(saved)),
    );
  }

  updateDesign(id: string, name: string, state: DesignState, installedParts: readonly string[] = []): Observable<SavedDesign> {
    return this.http.put<ApiDataResponse<VehicleDesignDto>>(`/api/v1/designs/${encodeURIComponent(id)}`, { name, parts: toPartDtos(state), installedParts: [...installedParts] }).pipe(
      map((response) => this.toSavedDesign(response.data)),
      tap((saved) => this.openDesign(saved)),
    );
  }

  deleteDesign(id: string): Observable<void> {
    return this.http.delete<void>(`/api/v1/designs/${encodeURIComponent(id)}`).pipe(tap(() => { if (this.activeDesign$()?.id === id) this.clearActiveDesign(); }));
  }

  openDesign(saved: SavedDesign): void {
    this.currentDesign$.set(saved.design); this.savedDesign$.set(saved.design);
    this.activeDesign$.set({ id: saved.id, name: saved.name, savedAt: saved.savedAt, installedParts: saved.installedParts });
  }

  clearActiveDesign(): void { this.activeDesign$.set(null); this.savedDesign$.set(null); }

  private toDesignState(dto: VehicleDesignDto): DesignState { return partsToDesignState(dto.parts); }
  private toSavedDesign(dto: VehicleDesignDto): SavedDesign { return { ...toActive(dto), design: this.toDesignState(dto) }; }
}

export function partsToDesignState(parts: readonly PartSelectionDto[]): DesignState {
  return { parts: parts.map((p): PartDesignState => ({ partName: p.partName, selectedStyleId: p.styleId, selectedColor: p.color })) };
}

function toPartDtos(state: DesignState): PartSelectionDto[] {
  return state.parts.map((p) => ({ partName: p.partName, styleId: p.selectedStyleId, color: p.selectedColor }));
}

function toActive(dto: VehicleDesignDto): ActiveDesign {
  return { id: dto.id, name: dto.name ?? 'My design', savedAt: dto.savedAt, installedParts: dto.installedParts ?? [] };
}

function sameDesign(a: DesignState, b: DesignState): boolean {
  if (a.parts.length !== b.parts.length) return false;
  return a.parts.every((p) => { const other = b.parts.find((q) => q.partName === p.partName); return other !== undefined && other.selectedStyleId === p.selectedStyleId && other.selectedColor === p.selectedColor; });
}
