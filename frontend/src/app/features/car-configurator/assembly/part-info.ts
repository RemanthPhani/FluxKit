import type { DesignState, VehicleConfig } from '../../../shared/models/vehicle-config.model';
import { SKELETON_ID, SKELETON_NAME, partDef } from './assembly-catalogue';
import type { AssemblyPartId, ConfigPartName } from './assembly-catalogue';
import { ROTATE_LEFT_ID, ROTATE_RIGHT_ID } from './car-assembly-scene';

const MAX_OPTIONS = 3;

export interface PartOptionView { readonly styleId: string; readonly name: string; readonly selected: boolean; }
export interface PartColorView { readonly value: string; readonly selected: boolean; }

export interface PartInfo {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly status: string;
  readonly partId: AssemblyPartId | null;
  readonly installed: boolean;
  readonly optionsPart: ConfigPartName | null;
  readonly options: readonly PartOptionView[];
  readonly colorPart: ConfigPartName | null;
  readonly colorLabel: string;
  readonly colors: readonly PartColorView[];
  readonly openable: boolean;
  readonly open: boolean;
}

export function buildPartInfo(
  id: string | null,
  config: VehicleConfig | null,
  design: DesignState | null,
  installed: ReadonlySet<AssemblyPartId>,
  open: ReadonlySet<AssemblyPartId>,
): PartInfo | null {
  if (!id || !config) return null;
  if (id === ROTATE_LEFT_ID || id === ROTATE_RIGHT_ID) {
    return control(id, id === ROTATE_LEFT_ID ? 'Rotate left' : 'Rotate right', 'Click to turn the turntable 45°.');
  }

  const optionsFor = (part: ConfigPartName | null): PartOptionView[] => {
    if (!part) return [];
    const configPart = config.parts.find((p) => p.partName === part);
    const selected = design?.parts.find((p) => p.partName === part)?.selectedStyleId;
    const styles = configPart?.styleTypes ?? [];
    if (styles.length < 2) return [];
    return styles.slice(0, MAX_OPTIONS).map((s) => ({ styleId: s.styleId, name: s.styleName, selected: s.styleId === selected }));
  };

  const colorsFor = (part: ConfigPartName | null): PartColorView[] => {
    if (!part) return [];
    const selection = design?.parts.find((p) => p.partName === part);
    const style = config.parts.find((p) => p.partName === part)?.styleTypes.find((s) => s.styleId === selection?.selectedStyleId);
    const colors = style?.colors ?? [];
    if (colors.length < 2) return [];
    return colors.map((value) => ({ value, selected: value === selection?.selectedColor }));
  };

  if (id === SKELETON_ID) {
    return {
      id, name: SKELETON_NAME, description: 'The bare body the parts are fitted to.', status: 'Always on the car',
      partId: null, installed: true, optionsPart: 'Body', options: optionsFor('Body'),
      colorPart: 'Body', colorLabel: 'Paint', colors: colorsFor('Body'), openable: false, open: false,
    };
  }

  const def = partDef(id);
  if (!def) return null;
  const optionsPart = def.configPart ?? null;
  const colorPart: ConfigPartName | null = def.colorSource === 'paint' ? 'Body' : def.colorSource === 'own' ? optionsPart : null;
  const isInstalled = installed.has(def.id);
  return {
    id, name: def.name, description: def.description, status: isInstalled ? 'Installed' : 'On its pad: drag it onto the car',
    partId: def.id, installed: isInstalled, optionsPart, options: optionsFor(optionsPart),
    colorPart, colorLabel: colorLabel(def.colorSource, optionsPart), colors: colorsFor(colorPart),
    openable: !!def.openable, open: open.has(def.id),
  };
}

function colorLabel(source: string, part: ConfigPartName | null): string {
  if (source === 'paint') return 'Paint (shared by all panels)';
  switch (part) {
    case 'Engine': return 'Engine cover';
    case 'Exhaust': return 'Tip finish';
    case 'Wheels': return 'Rim (all four wheels)';
    case 'Dashboard': return 'Ambient light';
    case 'Steering Wheel': return 'Rim trim';
    default: return 'Upholstery';
  }
}

function control(id: string, name: string, description: string): PartInfo {
  return { id, name, description, status: '', partId: null, installed: false, optionsPart: null, options: [], colorPart: null, colorLabel: '', colors: [], openable: false, open: false };
}
