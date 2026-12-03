import type { DesignState, VehicleConfig } from '../../../shared/models/vehicle-config.model';

export interface OrderSummaryLine {
  readonly partName: string;
  readonly styleName: string;
  readonly color: string;
  readonly showColor: boolean;
  readonly priceEur: number;
}

export function buildOrderSummary(config: VehicleConfig, design: DesignState | null): OrderSummaryLine[] {
  return config.parts.map((part) => {
    const selection = design?.parts.find((p) => p.partName === part.partName);
    const style = part.styleTypes.find((s) => s.styleId === selection?.selectedStyleId) ?? part.styleTypes[0];
    return {
      partName: part.partName,
      styleName: style?.styleName ?? '',
      color: selection?.selectedColor ?? style?.colors[0] ?? '',
      showColor: (style?.colors.length ?? 0) > 1,
      priceEur: style?.price ?? 0,
    };
  });
}
