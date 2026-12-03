import type { PartSelection } from './vehicle-design.model';

export interface OrderLine {
  readonly partName: string;
  readonly styleId: string;
  readonly styleName: string;
  readonly color: string;
  readonly priceEur: number;
}

export interface Order {
  readonly id: string;
  userId: string;
  designSnapshot: PartSelection[];
  lines: OrderLine[];
  totalPriceEur: number;
  weightKg: number;
  powerHp: number;
  createdAt: string;
}
