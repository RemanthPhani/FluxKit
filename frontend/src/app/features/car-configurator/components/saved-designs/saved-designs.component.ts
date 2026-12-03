import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { FormErrorComponent } from '../../../../shared/components/form-error/form-error.component';
import type { SavedDesign } from '../../../../shared/models/saved-design.model';

export const MAX_DESIGN_NAME_LENGTH = 60;

function notBlank(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  return typeof value === 'string' && value.length > 0 && value.trim().length === 0 ? { required: true } : null;
}

interface PendingConfirm { readonly kind: 'open' | 'delete'; readonly id: string; readonly name: string; }

@Component({
  selector: 'fk-saved-designs',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, FormErrorComponent],
  templateUrl: './saved-designs.component.html',
  styleUrls: ['./saved-designs.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SavedDesignsComponent {
  @Input() designs: readonly SavedDesign[] = [];
  @Input() activeId: string | null = null;
  @Input() loading = false;
  @Input() saving = false;
  @Input() errorMessage: string | null = null;
  @Input() hasUnsavedChanges = false;
  @Input() disabled = false;

  @Output() readonly open = new EventEmitter<string>();
  @Output() readonly delete = new EventEmitter<string>();
  @Output() readonly saveAsNew = new EventEmitter<string>();
  @Output() readonly refresh = new EventEmitter<void>();

  readonly MAX_NAME = MAX_DESIGN_NAME_LENGTH;
  readonly formOpen = signal(false);
  readonly pending = signal<PendingConfirm | null>(null);
  readonly nameControl = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(MAX_DESIGN_NAME_LENGTH), notBlank] });
  readonly form = new FormGroup({ name: this.nameControl });

  showSaveForm(): void { this.formOpen.set(true); }
  cancelSaveForm(): void { this.formOpen.set(false); this.nameControl.reset(); }

  submitSaveAsNew(): void {
    if (this.nameControl.invalid || this.disabled || this.saving) { this.nameControl.markAsTouched(); return; }
    this.saveAsNew.emit(this.nameControl.value.trim());
    this.cancelSaveForm();
  }

  requestOpen(design: SavedDesign): void {
    if (this.disabled) return;
    if (this.hasUnsavedChanges) this.pending.set({ kind: 'open', id: design.id, name: design.name });
    else this.open.emit(design.id);
  }

  requestDelete(design: SavedDesign): void {
    if (this.disabled) return;
    this.pending.set({ kind: 'delete', id: design.id, name: design.name });
  }

  confirmPending(): void {
    const pending = this.pending();
    this.pending.set(null);
    if (!pending || this.disabled) return;
    if (pending.kind === 'open') this.open.emit(pending.id);
    else this.delete.emit(pending.id);
  }

  cancelPending(): void { this.pending.set(null); }

  get nameErrors(): ValidationErrors | null {
    return this.nameControl.touched ? this.nameControl.errors : null;
  }
}
