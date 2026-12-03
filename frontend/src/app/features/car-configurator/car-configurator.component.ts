import { ChangeDetectionStrategy, Component, DestroyRef, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import type { Observable } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

import { ThreeJsSceneComponent } from '../../modules/engine/three-js-scene';
import { LoaderComponent } from '../../modules/ui/loader';
import { SpookyBackdropComponent } from '../../shared/components/spooky-backdrop/spooky-backdrop.component';
import type { DesignState, VehicleConfig } from '../../shared/models/vehicle-config.model';
import type { Order } from '../../shared/models/order.model';
import type { SavedDesign } from '../../shared/models/saved-design.model';
import { CarConfiguratorService } from './car-configurator.service';
import { VehicleDesignService, partsToDesignState } from './vehicle-design.service';
import { AuthService } from '../../core/services/auth.service';
import { Router } from '@angular/router';
import { CAR_VIEWER_SCENE_CONFIG } from './car-viewer-scene.config';
import { ASSEMBLY_PARTS, PAINT_LINKED_PARTS, SKELETON_ID, SKELETON_NAME, normaliseDesign, partDef, syncPaint } from './assembly/assembly-catalogue';
import type { AssemblyPartId, ConfigPartName } from './assembly/assembly-catalogue';
import { computeBuildSpecs } from './assembly/build-specs';
import { CarAssemblyScene } from './assembly/car-assembly-scene';
import type { CameraPreset } from './assembly/car-assembly-scene';
import { buildPartInfo } from './assembly/part-info';
import { buildOrderSummary } from './assembly/order-summary';
import { MyOrdersComponent } from './components/my-orders/my-orders.component';
import { SavedDesignsComponent } from './components/saved-designs/saved-designs.component';
import { OrderPreviewBannerComponent } from './components/order-preview-banner/order-preview-banner.component';
import { OrderReviewDialogComponent } from './components/order-review-dialog/order-review-dialog.component';
import { AssemblyToolbarComponent } from './components/assembly-toolbar/assembly-toolbar.component';
import { BuildSpecsCardComponent } from './components/build-specs-card/build-specs-card.component';
import { PartDetailsComponent } from './components/part-details/part-details.component';
import type { PartColorChange, PartOptionChange } from './components/part-details/part-details.component';

const HOVER_OFFSET = 18;

@Component({
  selector: 'fk-car-configurator',
  standalone: true,
  imports: [ThreeJsSceneComponent, LoaderComponent, SpookyBackdropComponent, AssemblyToolbarComponent, BuildSpecsCardComponent, PartDetailsComponent, OrderReviewDialogComponent, MyOrdersComponent, SavedDesignsComponent, OrderPreviewBannerComponent],
  templateUrl: './car-configurator.component.html',
  styleUrls: ['./car-configurator.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class CarConfiguratorComponent {
  private readonly carConfiguratorService = inject(CarConfiguratorService);
  readonly vehicleDesignService = inject(VehicleDesignService);
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly CAR_VIEWER_SCENE_CONFIG = CAR_VIEWER_SCENE_CONFIG;
  readonly totalParts = ASSEMBLY_PARTS.length;
  readonly partList = [{ id: SKELETON_ID, name: SKELETON_NAME }, ...ASSEMBLY_PARTS.map((p) => ({ id: p.id, name: p.name }))];

  readonly vehicleConfig = signal<VehicleConfig | null>(null);
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly isPlacingOrder = signal(false);
  readonly confirmedOrderId = signal<string | null>(null);
  readonly saveConfirmation = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isResetting = signal(false);
  readonly hasSavedDesign = computed(() => this.vehicleDesignService.savedDesign$() !== null);
  readonly hasUnsavedChanges = computed(() => {
    if (this.vehicleDesignService.hasUnsavedChanges$()) return true;
    const saved = this.vehicleDesignService.activeDesign$()?.installedParts;
    return saved !== undefined && !this.isBuilding() && !sameIds(saved, this.installed());
  });
  readonly reviewOpen = signal(false);
  readonly orderError = signal<string | null>(null);
  readonly orders = signal<readonly Order[]>([]);
  readonly ordersLoading = signal(false);
  readonly ordersError = signal<string | null>(null);
  readonly savedDesigns = signal<readonly SavedDesign[]>([]);
  readonly savedDesignsLoading = signal(false);
  readonly savedDesignsError = signal<string | null>(null);
  readonly activeDesign = computed(() => this.vehicleDesignService.activeDesign$());
  @ViewChild(SavedDesignsComponent) private savedDesignsPanel?: SavedDesignsComponent;
  readonly previewOrder = signal<Order | null>(null);
  readonly isPreviewing = computed(() => this.previewOrder() !== null);
  private stashedDesign: DesignState | null = null;
  private stashedInstalled: readonly string[] = [];
  private pendingInstalled: readonly string[] | null = null;
  readonly orderSummary = computed(() => { const config = this.vehicleConfig(); return config ? buildOrderSummary(config, this.vehicleDesignService.currentDesign$()) : []; });
  readonly isBuilding = signal(true);
  readonly installed = signal<ReadonlySet<AssemblyPartId>>(new Set());
  readonly openParts = signal<ReadonlySet<AssemblyPartId>>(new Set());
  readonly hover = signal<{ id: string; x: number; y: number } | null>(null);
  readonly selectedId = signal<string | null>(null);
  readonly draggingId = signal<string | null>(null);
  readonly hintText = signal<string | null>(null);
  private readonly hintPartId = signal<AssemblyPartId | null>(null);
  readonly dimensionsOn = signal(false);
  readonly headlightsOn = signal(false);
  readonly cinematic = signal(false);
  readonly completeMessage = signal<string | null>(null);
  readonly canUndo = signal(false);
  readonly installedCount = computed(() => this.installed().size);
  readonly allInstalled = computed(() => this.installedCount() === this.totalParts);
  readonly headlightsInstalled = computed(() => this.installed().has('headlights'));
  readonly specs = computed(() => { const config = this.vehicleConfig(); return config ? computeBuildSpecs(config, this.currentDesign) : null; });
  readonly selectedInfo = computed(() => buildPartInfo(this.selectedId(), this.vehicleConfig(), this.vehicleDesignService.currentDesign$(), this.installed(), this.openParts()));
  readonly hoverInfo = computed(() => { const hover = this.hover(); if (!hover || this.draggingId()) return null; const info = buildPartInfo(hover.id, this.vehicleConfig(), this.vehicleDesignService.currentDesign$(), this.installed(), this.openParts()); return info ? { info, x: hover.x, y: hover.y } : null; });
  assembly: CarAssemblyScene | null = null;
  private scenePanel: HTMLElement | null = null;

  constructor() {
    this.loadInitialData();
    effect(() => { const design = this.vehicleDesignService.currentDesign$(); this.assembly?.applyDesign(design); });
    this.destroyRef.onDestroy(() => { this.assembly?.dispose(); this.assembly = null; });
  }

  get currentDesign(): DesignState | null { return this.vehicleDesignService.currentDesign$(); }

  private loadInitialData(): void {
    forkJoin({ config: this.carConfiguratorService.loadVehicleConfig(), design: this.vehicleDesignService.loadDesign().pipe(catchError(() => of(null))) }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ config, design }) => {
        this.vehicleConfig.set(config);
        this.vehicleDesignService.replaceDesign(normaliseDesign(design, config));
        this.restoreInstalled(this.vehicleDesignService.activeDesign$()?.installedParts ?? []);
        this.isLoading.set(false);
        this.loadOrders();
        this.loadSavedDesigns();
      },
      error: () => { this.isLoading.set(false); this.errorMessage.set('Failed to load the vehicle configurator. Please refresh the page.'); },
    });
  }

  onSceneReady(scene: ThreeJsSceneComponent, panel: HTMLElement): void {
    this.scenePanel = panel;
    setTimeout(() => {
      if (this.assembly) return;
      this.assembly = new CarAssemblyScene(scene, panel, this.currentDesign, {
        hover: (id, x, y) => this.hover.set(id ? { id, x, y } : null),
        click: (id) => this.select(id),
        installedChange: (installed) => this.onInstalledChange(installed),
        dragChange: (id) => this.draggingId.set(id),
        complete: () => this.completeMessage.set('Build complete! Every part is installed.'),
        cinematicChange: (active) => this.cinematic.set(active),
        openChange: (id, open) => { const next = new Set(this.openParts()); if (open) next.add(id); else next.delete(id); this.openParts.set(next); },
      });
      if (this.pendingInstalled) this.assembly.setInstalled(this.pendingInstalled);
      this.pendingInstalled = null;
      this.isBuilding.set(false);
    }, 0);
  }

  private onInstalledChange(installed: ReadonlySet<AssemblyPartId>): void {
    this.installed.set(installed);
    this.canUndo.set(installed.size > 0);
    const hinted = this.hintPartId();
    if (hinted && installed.has(hinted)) { this.hintText.set(null); this.hintPartId.set(null); }
    if (installed.size < this.totalParts) this.completeMessage.set(null);
    if (!installed.has('headlights') && this.headlightsOn()) this.setHeadlights(false);
  }

  get hoverLeft(): number { const rect = this.scenePanel?.getBoundingClientRect(); return (this.hover()?.x ?? 0) - (rect?.left ?? 0) + HOVER_OFFSET; }
  get hoverTop(): number { const rect = this.scenePanel?.getBoundingClientRect(); return (this.hover()?.y ?? 0) - (rect?.top ?? 0) + HOVER_OFFSET; }

  select(id: string | null): void { this.selectedId.set(id); this.assembly?.select(id); }
  onPartListChange(event: Event): void { const value = (event.target as HTMLSelectElement).value; this.select(value || null); }

  onOptionSelected({ part, styleId }: PartOptionChange): void {
    if (this.isPreviewing()) return;
    const config = this.vehicleConfig(); const design = this.currentDesign;
    if (!config || !design) return;
    const style = config.parts.find((p) => p.partName === part)?.styleTypes.find((s) => s.styleId === styleId);
    if (!style) return;
    const current = design.parts.find((p) => p.partName === part)?.selectedColor ?? '';
    const color = style.colors.includes(current) ? current : (style.colors[0] ?? '');
    const parts = design.parts.map((p) => (p.partName === part ? { partName: part, selectedStyleId: styleId, selectedColor: color } : p));
    this.vehicleDesignService.replaceDesign(syncPaint({ parts }, config));
  }

  onColorSelected({ part, color }: PartColorChange): void {
    if (this.isPreviewing()) return;
    const config = this.vehicleConfig(); const design = this.currentDesign;
    if (!config || !design) return;
    const parts = design.parts.map((p) => (p.partName === part ? { ...p, selectedColor: color } : p));
    const next = { parts };
    this.vehicleDesignService.replaceDesign(part === 'Body' || PAINT_LINKED_PARTS.includes(part as ConfigPartName) ? syncPaint(next, config) : next);
  }

  installSelected(): void { const id = this.selectedInfo()?.partId; if (id) this.assembly?.install(id); }
  uninstallSelected(): void { const id = this.selectedInfo()?.partId; if (id) this.assembly?.uninstall(id); }
  toggleOpenSelected(): void { const id = this.selectedInfo()?.partId; if (id) this.assembly?.toggleOpen(id); }

  showHint(): void {
    const id = this.assembly?.showHint() ?? null; this.hintPartId.set(id);
    const def = id ? partDef(id) : undefined;
    this.hintText.set(def ? `Next: ${def.name}. ${def.hint}` : 'Every part is installed.');
    if (id) this.select(id);
  }

  undo(): void { this.assembly?.undo(); }
  rotate(direction: -1 | 1): void { this.assembly?.rotate(direction); }
  toggleDimensions(): void { this.dimensionsOn.set(!this.dimensionsOn()); this.assembly?.setDimensionsVisible(this.dimensionsOn()); }
  toggleHeadlights(): void { this.setHeadlights(!this.headlightsOn()); }
  private setHeadlights(on: boolean): void { this.headlightsOn.set(on); this.assembly?.setHeadlights(on); }
  flyTo(preset: CameraPreset): void { this.assembly?.flyTo(preset); }
  assembleAll(): void { this.hintText.set(null); this.assembly?.clearHint(); this.assembly?.assembleAll(); }
  resetAssembly(): void { this.hintText.set(null); this.assembly?.clearHint(); this.assembly?.resetAssembly(); }

  onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT','SELECT','TEXTAREA'].includes(target.tagName)) return;
    if (!this.assembly || this.reviewOpen()) return;
    if (event.key === 'Escape') { if (this.cinematic()) this.assembly.stopCinematic(); else if (!this.draggingId()) { this.select(null); this.hintText.set(null); this.assembly.clearHint(); } }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); this.rotate(-1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); this.rotate(1); }
    else if (event.key === 'h' || event.key === 'H') { this.showHint(); }
    else if ((event.ctrlKey || event.metaKey) && (event.key === 'z' || event.key === 'Z')) { event.preventDefault(); this.undo(); }
  }

  saveDesign(): void {
    const design = this.currentDesign;
    if (!design || this.isPreviewing()) return;
    const active = this.activeDesign();
    if (!active) { this.savedDesignsPanel?.showSaveForm(); return; }
    this.runSave(this.vehicleDesignService.updateDesign(active.id, active.name, design, this.installedIds()));
  }

  onSaveAsNew(name: string): void {
    const design = this.currentDesign;
    if (!design || this.isPreviewing()) return;
    this.runSave(this.vehicleDesignService.createDesign(name, design, this.installedIds()));
  }

  private runSave(save$: Observable<SavedDesign>): void {
    this.isSaving.set(true); this.saveConfirmation.set(false); this.errorMessage.set(null);
    save$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.isSaving.set(false); this.saveConfirmation.set(true); this.loadSavedDesigns(); },
      error: (err: unknown) => { this.isSaving.set(false); this.errorMessage.set(apiErrorMessage(err) ?? 'Failed to save your design. Please try again.'); },
    });
  }

  loadSavedDesigns(): void {
    this.savedDesignsLoading.set(true); this.savedDesignsError.set(null);
    this.vehicleDesignService.listDesigns().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (designs) => { this.savedDesignsLoading.set(false); this.savedDesigns.set(designs); },
      error: () => { this.savedDesignsLoading.set(false); this.savedDesignsError.set('Could not load your saved designs.'); },
    });
  }

  onOpenDesign(id: string): void {
    const config = this.vehicleConfig(); const saved = this.savedDesigns().find((d) => d.id === id);
    if (!config || !saved || this.isPreviewing()) return;
    this.saveConfirmation.set(false); this.confirmedOrderId.set(null); this.select(null); this.hintText.set(null);
    this.vehicleDesignService.openDesign({ ...saved, design: normaliseDesign(saved.design, config) });
    this.restoreInstalled(saved.installedParts);
  }

  private installedIds(): string[] { return [...this.installed()].sort(); }

  private restoreInstalled(ids: readonly string[]): void {
    if (this.assembly) { this.assembly.setInstalled(ids); this.pendingInstalled = null; }
    else { this.pendingInstalled = ids; }
  }

  onDeleteDesign(id: string): void {
    if (this.isPreviewing()) return;
    this.savedDesignsError.set(null);
    this.vehicleDesignService.deleteDesign(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.loadSavedDesigns(),
      error: () => this.savedDesignsError.set('Could not delete the design. Please try again.'),
    });
  }

  onViewOrder(order: Order): void {
    const config = this.vehicleConfig();
    if (!config) return;
    if (!this.isPreviewing()) { this.stashedDesign = this.currentDesign; this.stashedInstalled = this.installedIds(); }
    this.select(null); this.previewOrder.set(order);
    this.vehicleDesignService.replaceDesign(normaliseDesign(partsToDesignState(order.designSnapshot), config));
    this.assembleAll();
  }

  onBackToDesign(): void {
    if (!this.isPreviewing()) return;
    if (this.stashedDesign) this.vehicleDesignService.replaceDesign(this.stashedDesign);
    this.restoreInstalled(this.stashedInstalled);
    this.stashedDesign = null; this.stashedInstalled = [];
    this.previewOrder.set(null);
  }

  onUseOrderAsDesign(): void {
    if (!this.isPreviewing()) return;
    this.stashedDesign = null; this.stashedInstalled = []; this.previewOrder.set(null);
    this.saveConfirmation.set(false); this.vehicleDesignService.clearActiveDesign();
  }

  placeOrder(): void {
    if (!this.allInstalled() || this.isPlacingOrder() || this.isPreviewing()) return;
    this.orderError.set(null); this.confirmedOrderId.set(null); this.reviewOpen.set(true);
  }

  closeReview(): void { if (!this.isPlacingOrder()) this.reviewOpen.set(false); }

  confirmOrder({ saveFirst }: { saveFirst: boolean }): void {
    const design = this.currentDesign;
    if (!design || this.isPreviewing()) return;
    this.isPlacingOrder.set(true); this.orderError.set(null); this.errorMessage.set(null);
    const active = this.activeDesign();
    const designId$: Observable<string | undefined> = !saveFirst ? of(active?.id) :
      (active ? this.vehicleDesignService.updateDesign(active.id, active.name, design, this.installedIds()) : this.vehicleDesignService.createDesign(defaultOrderDesignName(), design, this.installedIds()))
        .pipe(map((saved) => saved.id));
    const order$ = designId$.pipe(switchMap((id) => this.carConfiguratorService.placeOrder(id)));
    order$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ orderId }) => { this.isPlacingOrder.set(false); this.reviewOpen.set(false); this.confirmedOrderId.set(orderId); if (saveFirst) { this.saveConfirmation.set(true); this.loadSavedDesigns(); } this.loadOrders(); },
      error: (err: unknown) => { this.isPlacingOrder.set(false); this.orderError.set(apiErrorMessage(err) ?? 'Failed to place your order. Please try again.'); },
    });
  }

  loadOrders(): void {
    this.ordersLoading.set(true); this.ordersError.set(null);
    this.carConfiguratorService.loadOrders().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (orders) => { this.ordersLoading.set(false); this.orders.set([...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))); },
      error: () => { this.ordersLoading.set(false); this.ordersError.set('Could not load your orders.'); },
    });
  }

  resetToDefaults(): void {
    if (this.isPreviewing()) return;
    this.isResetting.set(true); this.errorMessage.set(null);
    this.vehicleDesignService.loadDesign().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (design) => { this.isResetting.set(false); const config = this.vehicleConfig(); if (config) this.vehicleDesignService.replaceDesign(normaliseDesign(design, config)); this.restoreInstalled(this.vehicleDesignService.activeDesign$()?.installedParts ?? []); },
      error: () => { this.isResetting.set(false); this.errorMessage.set('Failed to reset the design. Please try again.'); },
    });
  }

  signOut(): void { this.authService.logout().subscribe({ complete: () => this.router.navigate(['/login']) }); }

  get orderTooltip(): string { return this.allInstalled() ? '' : 'Install all 24 parts before placing an order'; }
}

function sameIds(a: readonly string[], b: ReadonlySet<string>): boolean {
  const unique = new Set(a);
  return unique.size === b.size && [...unique].every((id) => b.has(id));
}

function defaultOrderDesignName(): string {
  return `Design for order ${new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`;
}

function apiErrorMessage(err: unknown): string | null {
  const body = (err as { error?: { error?: { message?: unknown } } } | null)?.error;
  const message = body?.error?.message;
  return typeof message === 'string' && message.length > 0 ? message : null;
}
