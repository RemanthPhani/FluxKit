export interface Ingredient {
  readonly index: number;
  readonly word: string;
  readonly collected: boolean;
}

export interface IngredientPickerConfig {
  readonly totalCount: number;
}
