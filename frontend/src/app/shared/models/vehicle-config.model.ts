export interface StyleType {
  readonly styleId: string;
  readonly styleName: string;
  readonly colors: readonly string[];
  readonly price?: number;
  readonly weightKg?: number;
  readonly powerHp?: number;
}

export interface VehiclePart {
  readonly partName: string;
  readonly styleTypes: readonly StyleType[];
}

export interface VehicleConfig {
  readonly vehicleType: 'car' | 'bike';
  readonly parts: readonly VehiclePart[];
}

export interface PartDesignState {
  readonly partName: string;
  readonly selectedStyleId: string;
  readonly selectedColor: string;
}

export interface DesignState {
  readonly parts: readonly PartDesignState[];
}

export interface StyleSelectionEvent {
  readonly partName: string;
  readonly styleId: string;
}

export interface ColorSelectionEvent {
  readonly partName: string;
  readonly styleId: string;
  readonly color: string;
}
