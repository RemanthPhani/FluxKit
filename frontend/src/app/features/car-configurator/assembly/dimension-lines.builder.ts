import * as THREE from 'three';
import type { BodyProfile } from '../car-model/car-body-profile';

const LINE_COLOR = 0xd9c8ff;

export function buildDimensionLines(p: BodyProfile): THREE.Group {
  const group = new THREE.Group();
  group.name = 'dimension-lines';
  const material = new THREE.LineBasicMaterial({ color: LINE_COLOR, transparent: true, opacity: 0.9, depthTest: false });
  const { halfLength, axleZ, roof } = p.body;
  const x = p.halfWidth(0.5) + 0.45;
  const clearance = p.bottomY(0.5);

  const line = (points: THREE.Vector3[]): void => {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
    l.renderOrder = 10;
    group.add(l);
  };
  const tick = 0.08;

  line([new THREE.Vector3(x, 0.02, -halfLength), new THREE.Vector3(x, 0.02, halfLength)]);
  for (const z of [-halfLength, halfLength]) line([new THREE.Vector3(x - tick, 0.02, z), new THREE.Vector3(x + tick, 0.02, z)]);
  group.add(label(`Length ${(halfLength * 2).toFixed(2)} m`, new THREE.Vector3(x + 0.05, 0.18, 0)));

  const xw = x + 0.4;
  line([new THREE.Vector3(xw, 0.02, -axleZ), new THREE.Vector3(xw, 0.02, axleZ)]);
  for (const z of [-axleZ, axleZ]) line([new THREE.Vector3(xw - tick, 0.02, z), new THREE.Vector3(xw + tick, 0.02, z)]);
  group.add(label(`Wheelbase ${(axleZ * 2).toFixed(2)} m`, new THREE.Vector3(xw + 0.05, 0.18, axleZ * 0.4)));

  const zh = -halfLength - 0.35;
  line([new THREE.Vector3(x, 0, zh), new THREE.Vector3(x, roof, zh)]);
  for (const y of [0, roof]) line([new THREE.Vector3(x, y, zh - tick), new THREE.Vector3(x, y, zh + tick)]);
  group.add(label(`Height ${roof.toFixed(2)} m`, new THREE.Vector3(x, roof + 0.18, zh)));

  const xc = p.halfWidth(0.5) + 0.08;
  line([new THREE.Vector3(xc, 0, 0), new THREE.Vector3(xc, clearance, 0)]);
  group.add(label(`Clearance ${(clearance * 1000).toFixed(0)} mm`, new THREE.Vector3(xc + 0.15, clearance + 0.12, 0)));

  return group;
}

function label(text: string, position: THREE.Vector3): THREE.Object3D {
  if (typeof document === 'undefined') return new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 96;
  let ctx: CanvasRenderingContext2D | null = null;
  try { ctx = canvas.getContext('2d'); } catch { ctx = null; }
  if (!ctx) return new THREE.Group();
  ctx.fillStyle = 'rgba(20, 14, 36, 0.82)';
  ctx.beginPath(); ctx.roundRect(4, 4, 504, 88, 24); ctx.fill();
  ctx.strokeStyle = '#9b5cff'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#f1eaff'; ctx.font = '600 44px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 50);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true });
  material.addEventListener('dispose', () => texture.dispose());
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.2, 0.225, 1);
  sprite.position.copy(position);
  sprite.renderOrder = 11;
  return sprite;
}
