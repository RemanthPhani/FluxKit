export interface PartSelection {
  partName: string;
  styleId: string;
  color: string;
}

export interface VehicleDesign {
  readonly id: string;
  userId: string;
  name: string;
  parts: PartSelection[];
  installedParts?: string[];
  savedAt: string;
}
