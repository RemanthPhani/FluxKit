import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ValidationErrors } from '@angular/forms';

/**
 * FormErrorComponent
 *
 * Renders inline validation error messages for a reactive form control.
 * Usage: <fk-form-error [errors]="form.get('email')?.errors ?? null" />
 */
@Component({
  selector: 'fk-form-error',
  standalone: true,
  imports: [],
  templateUrl: './form-error.component.html',
  styleUrl: './form-error.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormErrorComponent {
  @Input() errors: ValidationErrors | null = null;

  get errorMessages(): string[] {
    if (!this.errors) return [];
    return Object.entries(this.errors).map(([key, value]) => this.resolveMessage(key, value));
  }

  private resolveMessage(key: string, value: unknown): string {
    switch (key) {
      case 'required': return 'This field is required.';
      case 'email': return 'Please enter a valid email address.';
      case 'minlength': return `Must be at least ${(value as { requiredLength: number }).requiredLength} characters.`;
      case 'maxlength': return `Cannot exceed ${(value as { requiredLength: number }).requiredLength} characters.`;
      default: return 'Invalid value.';
    }
  }
}
