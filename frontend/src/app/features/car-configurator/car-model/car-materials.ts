import * as THREE from 'three';

export interface CarMaterials {
  readonly paint: THREE.MeshPhysicalMaterial;
  readonly rim: THREE.MeshPhysicalMaterial;
  readonly upholsteryFront: THREE.MeshStandardMaterial;
  readonly upholsteryRear: THREE.MeshStandardMaterial;
  readonly steeringTrim: THREE.MeshStandardMaterial;
  readonly ambient: THREE.MeshStandardMaterial;
  readonly engineCover: THREE.MeshPhysicalMaterial;
  readonly exhaustTip: THREE.MeshStandardMaterial;
  readonly glass: THREE.MeshPhysicalMaterial;
  readonly chrome: THREE.MeshStandardMaterial;
  readonly aluminium: THREE.MeshStandardMaterial;
  readonly castMetal: THREE.MeshStandardMaterial;
  readonly bareSteel: THREE.MeshStandardMaterial;
  readonly trimBlack: THREE.MeshStandardMaterial;
  readonly gloss: THREE.MeshPhysicalMaterial;
  readonly rubber: THREE.MeshStandardMaterial;
  readonly tread: THREE.MeshStandardMaterial;
  readonly cabin: THREE.MeshStandardMaterial;
  readonly brakeDisc: THREE.MeshStandardMaterial;
  readonly caliper: THREE.MeshPhysicalMaterial;
  readonly headLens: THREE.MeshPhysicalMaterial;
  readonly headLamp: THREE.MeshStandardMaterial;
  readonly tailLens: THREE.MeshPhysicalMaterial;
  readonly indicator: THREE.MeshStandardMaterial;
  readonly plate: THREE.MeshStandardMaterial;
  readonly mirror: THREE.MeshStandardMaterial;
  readonly radiatorCore: THREE.MeshStandardMaterial;
  readonly hvOrange: THREE.MeshStandardMaterial;
  readonly copper: THREE.MeshStandardMaterial;
  readonly screen: THREE.MeshStandardMaterial;
  readonly gaugeFace: THREE.MeshStandardMaterial;
  readonly stitching: THREE.MeshStandardMaterial;
  readonly pick: THREE.MeshBasicMaterial;
}

export function createCarMaterials(): CarMaterials {
  const named = <T extends THREE.Material>(material: T, name: string): T => { material.name = name; return material; };
  return {
    paint: named(new THREE.MeshPhysicalMaterial({ color: 0xb00010, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04 }), 'carPaint'),
    rim: named(new THREE.MeshPhysicalMaterial({ color: 0xc0c0c0, metalness: 1, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.08 }), 'rimAlloy'),
    upholsteryFront: named(new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.75 }), 'upholsteryFront'),
    upholsteryRear: named(new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.75 }), 'upholsteryRear'),
    steeringTrim: named(new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.6 }), 'steeringTrim'),
    ambient: named(new THREE.MeshStandardMaterial({ color: 0x3d7bff, emissive: 0x3d7bff, emissiveIntensity: 2.2 }), 'ambientLight'),
    engineCover: named(new THREE.MeshPhysicalMaterial({ color: 0x1a1a1a, metalness: 0.3, roughness: 0.35, clearcoat: 0.8 }), 'engineCover'),
    exhaustTip: named(new THREE.MeshStandardMaterial({ color: 0xe8eaed, metalness: 1, roughness: 0.12 }), 'exhaustTip'),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x070a0d, metalness: 0.1, roughness: 0.02, transparent: true, opacity: 0.72, clearcoat: 1, clearcoatRoughness: 0, side: THREE.DoubleSide, depthWrite: false }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xf2f4f7, metalness: 1, roughness: 0.06 }),
    aluminium: new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 1, roughness: 0.35 }),
    castMetal: new THREE.MeshStandardMaterial({ color: 0x5a5d62, metalness: 0.8, roughness: 0.55 }),
    bareSteel: new THREE.MeshStandardMaterial({ color: 0x9a9ea4, metalness: 0.85, roughness: 0.42 }),
    trimBlack: new THREE.MeshStandardMaterial({ color: 0x111214, metalness: 0.1, roughness: 0.55 }),
    gloss: new THREE.MeshPhysicalMaterial({ color: 0x050506, metalness: 0.2, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.88 }),
    tread: new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.95 }),
    cabin: new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.9, side: THREE.DoubleSide }),
    brakeDisc: new THREE.MeshStandardMaterial({ color: 0x77797c, metalness: 0.9, roughness: 0.45 }),
    caliper: new THREE.MeshPhysicalMaterial({ color: 0xc4161c, metalness: 0.2, roughness: 0.35, clearcoat: 1 }),
    headLens: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transparent: true, opacity: 0.25, clearcoat: 1, depthWrite: false }),
    headLamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeaf2ff, emissiveIntensity: 1.2, roughness: 0.2 }),
    tailLens: new THREE.MeshPhysicalMaterial({ color: 0x9a0a10, emissive: 0xff1018, emissiveIntensity: 0.9, roughness: 0.1, clearcoat: 1 }),
    indicator: new THREE.MeshStandardMaterial({ color: 0xffa020, emissive: 0xff9010, emissiveIntensity: 0.6, roughness: 0.2 }),
    plate: new THREE.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.4 }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xbfc6cc, metalness: 1, roughness: 0.02 }),
    radiatorCore: new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.7, roughness: 0.6 }),
    hvOrange: new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.5 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 1, roughness: 0.35 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x0a1020, emissive: 0x1d3a7a, emissiveIntensity: 0.9, roughness: 0.15 }),
    gaugeFace: new THREE.MeshStandardMaterial({ color: 0x101216, emissive: 0x2a3550, emissiveIntensity: 0.6, roughness: 0.4 }),
    stitching: new THREE.MeshStandardMaterial({ color: 0xc4161c, roughness: 0.6 }),
    pick: new THREE.MeshBasicMaterial({ visible: false }),
  };
}

export function disposeCarMaterials(materials: CarMaterials): void {
  for (const material of Object.values(materials) as THREE.Material[]) material.dispose();
}
