export interface VehicleStyleType {
  readonly styleId: string;
  readonly styleName: string;
  readonly colors: readonly string[];
  readonly price?: number;
  readonly weightKg?: number;
  readonly powerHp?: number;
}

export interface VehiclePart {
  readonly partName: string;
  readonly styleTypes: readonly VehicleStyleType[];
}

export interface VehiclePartsConfig {
  readonly vehicleType: 'car' | 'bike';
  readonly parts: readonly VehiclePart[];
}
