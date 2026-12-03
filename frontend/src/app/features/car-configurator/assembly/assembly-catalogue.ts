import type { DesignState, PartDesignState, VehicleConfig } from '../../../shared/models/vehicle-config.model';

export const CONFIG_PARTS = [
  'Body', 'Engine', 'Gearbox', 'Radiator', 'Battery', 'Exhaust', 'Bonnet',
  'Front Bumper', 'Rear Bumper', 'Windows', 'Headlights', 'Tail-lights', 'Wheels',
  'Dashboard', 'Steering Wheel', 'Front Seats', 'Rear Seats',
] as const;
export type ConfigPartName = (typeof CONFIG_PARTS)[number];
export type PartOptions = Readonly<Record<ConfigPartName, string>>;

export const KNOWN_STYLES: Readonly<Record<ConfigPartName, readonly string[]>> = {
  Body: ['body-sport', 'body-suv'],
  Engine: ['engine-i4', 'engine-v6', 'engine-ev'],
  Gearbox: ['gearbox-manual', 'gearbox-auto'],
  Radiator: ['radiator-standard', 'radiator-performance'],
  Battery: ['battery-standard', 'battery-heavy'],
  Exhaust: ['exhaust-single', 'exhaust-twin', 'exhaust-quad'],
  Bonnet: ['bonnet-standard', 'bonnet-vented'],
  'Front Bumper': ['front-bumper-standard', 'front-bumper-sport'],
  'Rear Bumper': ['rear-bumper-standard', 'rear-bumper-diffuser'],
  Windows: ['windows-clear', 'windows-light', 'windows-dark'],
  Headlights: ['headlights-halogen', 'headlights-led', 'headlights-matrix'],
  'Tail-lights': ['taillights-red', 'taillights-smoked'],
  Wheels: ['wheels-alloy', 'wheels-spoke'],
  Dashboard: ['dashboard-analog', 'dashboard-digital'],
  'Steering Wheel': ['steering-round', 'steering-flat'],
  'Front Seats': ['front-seats-leather', 'front-seats-sport'],
  'Rear Seats': ['rear-seats-bench', 'rear-seats-individual'],
};

export const PAINT_LINKED_PARTS: readonly ConfigPartName[] = ['Bonnet', 'Front Bumper', 'Rear Bumper'];

export type AssemblyPartId =
  | 'engine' | 'gearbox' | 'radiator' | 'battery' | 'exhaust' | 'bonnet' | 'bootLid'
  | 'frontBumper' | 'rearBumper' | 'doorFL' | 'doorFR' | 'doorRL' | 'doorRR'
  | 'windows' | 'headlights' | 'taillights' | 'wheelFL' | 'wheelFR' | 'wheelRL' | 'wheelRR'
  | 'dashboard' | 'steeringWheel' | 'frontSeats' | 'rearSeats';

export type ColorSource = 'own' | 'paint' | 'none';

export interface AssemblyPartDef {
  readonly id: AssemblyPartId;
  readonly name: string;
  readonly description: string;
  readonly hint: string;
  readonly configPart?: ConfigPartName;
  readonly colorSource: ColorSource;
  readonly pad: number;
  readonly snapRadius: number;
  readonly openable?: boolean;
}

export const PAD_COUNT = 24;
export const OUTER_PAD_COUNT = 16;

export const ASSEMBLY_PARTS: readonly AssemblyPartDef[] = [
  { id: 'engine', name: 'Engine', description: 'The power unit that sits in the engine bay.', hint: 'Start with the engine: drop it into the engine bay.', configPart: 'Engine', colorSource: 'own', pad: 0, snapRadius: 0.5 },
  { id: 'doorFL', name: 'Front left door', description: 'Driver-side front door with its mirror and handle.', hint: 'Hang the front left door in its opening.', colorSource: 'paint', pad: 1, snapRadius: 0.5, openable: true },
  { id: 'wheelFL', name: 'Front left wheel', description: 'Tyre and rim for the front left hub.', hint: 'Bolt the front left wheel onto its hub.', configPart: 'Wheels', colorSource: 'own', pad: 2, snapRadius: 0.45 },
  { id: 'bonnet', name: 'Bonnet', description: 'Panel that closes the engine bay, hinged at its rear edge.', hint: 'Close the engine bay with the bonnet.', configPart: 'Bonnet', colorSource: 'paint', pad: 3, snapRadius: 0.55, openable: true },
  { id: 'gearbox', name: 'Gearbox', description: 'Transmission bolted to the back of the engine.', hint: 'Bolt the gearbox to the back of the engine.', configPart: 'Gearbox', colorSource: 'none', pad: 4, snapRadius: 0.45 },
  { id: 'doorRL', name: 'Rear left door', description: 'Rear door on the left side.', hint: 'Hang the rear left door.', colorSource: 'paint', pad: 5, snapRadius: 0.5, openable: true },
  { id: 'frontBumper', name: 'Front bumper', description: 'Front bumper with grille, splitter and number plate.', hint: 'Fit the front bumper across the nose.', configPart: 'Front Bumper', colorSource: 'paint', pad: 6, snapRadius: 0.55 },
  { id: 'exhaust', name: 'Exhaust system', description: 'Pipes, silencer and tailpipes running under the car.', hint: 'Run the exhaust under the car to the rear.', configPart: 'Exhaust', colorSource: 'own', pad: 7, snapRadius: 0.6 },
  { id: 'windows', name: 'Windows', description: 'Windscreen, rear window and side glass.', hint: 'Glaze the cabin: fit the windows.', configPart: 'Windows', colorSource: 'none', pad: 8, snapRadius: 0.6 },
  { id: 'rearBumper', name: 'Rear bumper', description: 'Rear bumper with number plate.', hint: 'Fit the rear bumper across the tail.', configPart: 'Rear Bumper', colorSource: 'paint', pad: 9, snapRadius: 0.55 },
  { id: 'radiator', name: 'Radiator', description: 'Cooling radiator with fan at the front of the engine bay.', hint: 'Fit the radiator at the front of the engine bay.', configPart: 'Radiator', colorSource: 'none', pad: 10, snapRadius: 0.45 },
  { id: 'doorRR', name: 'Rear right door', description: 'Rear door on the right side.', hint: 'Hang the rear right door.', colorSource: 'paint', pad: 11, snapRadius: 0.5, openable: true },
  { id: 'wheelFR', name: 'Front right wheel', description: 'Tyre and rim for the front right hub.', hint: 'Bolt the front right wheel onto its hub.', configPart: 'Wheels', colorSource: 'own', pad: 12, snapRadius: 0.45 },
  { id: 'bootLid', name: 'Boot lid', description: 'Rear lid (tailgate on the SUV), hinged at its top edge.', hint: 'Hang the boot lid at the rear.', colorSource: 'paint', pad: 13, snapRadius: 0.55, openable: true },
  { id: 'rearSeats', name: 'Rear seats', description: 'Rear seating.', hint: 'Bolt the rear seats in behind the front seats.', configPart: 'Rear Seats', colorSource: 'own', pad: 14, snapRadius: 0.5 },
  { id: 'doorFR', name: 'Front right door', description: 'Passenger-side front door with its mirror and handle.', hint: 'Hang the front right door.', colorSource: 'paint', pad: 15, snapRadius: 0.5, openable: true },
  { id: 'battery', name: 'Battery', description: '12 V battery on its tray beside the engine.', hint: 'Set the battery on its tray beside the engine.', configPart: 'Battery', colorSource: 'none', pad: 16, snapRadius: 0.4 },
  { id: 'headlights', name: 'Headlights', description: 'Pair of headlamp units.', hint: 'Fit the headlights into the front corners.', configPart: 'Headlights', colorSource: 'none', pad: 17, snapRadius: 0.5 },
  { id: 'wheelRL', name: 'Rear left wheel', description: 'Tyre and rim for the rear left hub.', hint: 'Bolt the rear left wheel onto its hub.', configPart: 'Wheels', colorSource: 'own', pad: 18, snapRadius: 0.45 },
  { id: 'steeringWheel', name: 'Steering wheel', description: 'Steering wheel and column in front of the driver.', hint: 'Mount the steering wheel in front of the driver seat.', configPart: 'Steering Wheel', colorSource: 'own', pad: 19, snapRadius: 0.4 },
  { id: 'dashboard', name: 'Dashboard', description: 'Dashboard with instruments, centre screen and ambient lighting.', hint: 'Fit the dashboard across the front of the cabin.', configPart: 'Dashboard', colorSource: 'own', pad: 20, snapRadius: 0.5 },
  { id: 'taillights', name: 'Tail-lights', description: 'Pair of tail-lamp clusters with a light bar.', hint: 'Fit the tail-lights into the rear corners.', configPart: 'Tail-lights', colorSource: 'none', pad: 21, snapRadius: 0.5 },
  { id: 'wheelRR', name: 'Rear right wheel', description: 'Tyre and rim for the rear right hub.', hint: 'Bolt the rear right wheel onto its hub.', configPart: 'Wheels', colorSource: 'own', pad: 22, snapRadius: 0.45 },
  { id: 'frontSeats', name: 'Front seats', description: 'Driver and passenger seats.', hint: 'Bolt the front seats into the cabin.', configPart: 'Front Seats', colorSource: 'own', pad: 23, snapRadius: 0.5 },
];

export const HINT_ORDER: readonly AssemblyPartId[] = [
  'engine', 'gearbox', 'radiator', 'battery', 'exhaust', 'dashboard', 'steeringWheel',
  'frontSeats', 'rearSeats', 'windows', 'doorFL', 'doorFR', 'doorRL', 'doorRR',
  'bonnet', 'bootLid', 'frontBumper', 'rearBumper', 'headlights', 'taillights',
  'wheelFL', 'wheelFR', 'wheelRL', 'wheelRR',
];

export const SKELETON_ID = 'skeleton';
export const SKELETON_NAME = 'Body shell';

export function partDef(id: string): AssemblyPartDef | undefined {
  return ASSEMBLY_PARTS.find((p) => p.id === id);
}

export function selectedStyle(design: DesignState | null, part: ConfigPartName): string {
  const id = design?.parts.find((p) => p.partName === part)?.selectedStyleId;
  return id && KNOWN_STYLES[part].includes(id) ? id : KNOWN_STYLES[part][0];
}

export function optionsFromDesign(design: DesignState | null): PartOptions {
  const entries = CONFIG_PARTS.map((part) => [part, selectedStyle(design, part)] as const);
  return Object.fromEntries(entries) as Record<ConfigPartName, string>;
}

export function normaliseDesign(design: DesignState | null, config: VehicleConfig): DesignState {
  const parts: PartDesignState[] = config.parts.map((part) => {
    const current = design?.parts.find((p) => p.partName === part.partName);
    const style = part.styleTypes.find((s) => s.styleId === current?.selectedStyleId) ?? part.styleTypes[0];
    const color = current && style.colors.includes(current.selectedColor) ? current.selectedColor : (style.colors[0] ?? '');
    return { partName: part.partName, selectedStyleId: style.styleId, selectedColor: color };
  });
  return syncPaint({ parts }, config);
}

export function syncPaint(design: DesignState, config: VehicleConfig): DesignState {
  const paint = design.parts.find((p) => p.partName === 'Body')?.selectedColor;
  if (!paint) return design;
  return {
    parts: design.parts.map((p) => {
      if (!PAINT_LINKED_PARTS.includes(p.partName as ConfigPartName)) return p;
      const style = config.parts
        .find((c) => c.partName === p.partName)
        ?.styleTypes.find((s) => s.styleId === p.selectedStyleId);
      return style?.colors.includes(paint) ? { ...p, selectedColor: paint } : p;
    }),
  };
}
