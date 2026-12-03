export interface PartSelection {
  readonly partName: string;
  readonly styleId: string;
  readonly color: string;
}

export interface OrderLine {
  readonly partName: string;
  readonly styleId: string;
  readonly styleName: string;
  readonly color: string;
  readonly priceEur: number;
}

export interface Order {
  readonly id: string;
  readonly userId: string;
  readonly designSnapshot: PartSelection[];
  readonly lines?: OrderLine[];
  readonly totalPriceEur?: number;
  readonly weightKg?: number;
  readonly powerHp?: number;
  readonly createdAt: string;
}
