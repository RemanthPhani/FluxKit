import { ChangeDetectionStrategy, Component, computed, EventEmitter, Input, Output, signal } from '@angular/core';
import type { Ingredient } from './ingredient-picker.model';

@Component({
  selector: 'fk-ingredient-picker',
  standalone: true,
  imports: [],
  templateUrl: './ingredient-picker.component.html',
  styleUrl: './ingredient-picker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IngredientPickerComponent {
  @Input()
  set ingredients(value: readonly Ingredient[]) { this._ingredients.set([...value]); }
  get ingredients(): readonly Ingredient[] { return this._ingredients(); }

  @Input() totalCount: number = 0;
  @Output() readonly ingredientSelected = new EventEmitter<string>();

  readonly _ingredients = signal<Ingredient[]>([]);
  readonly collectedCount = computed(() => this._ingredients().filter(i => i.collected).length);
  readonly hasAny = computed(() => this.collectedCount() > 0);

  onVialClick(ingredient: Ingredient): void {
    if (ingredient.collected) this.ingredientSelected.emit(ingredient.word);
  }
}
