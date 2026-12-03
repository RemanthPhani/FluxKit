import * as THREE from 'three';
import { OUTER_PAD_COUNT, PAD_COUNT } from './assembly-catalogue';

export const PLATFORM_RADIUS = 5.0;
const OUTER_PAD_RADIUS = 4.2;
const INNER_PAD_RADIUS = 3.15;
const OUTER_PAD_SIZE = 1.15;
const INNER_PAD_SIZE = 0.95;
const GLOW = 0x9b5cff;

export interface Pad { readonly index: number; readonly position: THREE.Vector3; readonly yaw: number; readonly size: number; readonly fill: THREE.MeshBasicMaterial; readonly frame: THREE.MeshStandardMaterial; }
export interface Turntable { readonly base: THREE.Group; readonly top: THREE.Group; readonly carRoot: THREE.Group; readonly pads: readonly Pad[]; readonly rotateLeft: THREE.Mesh; readonly rotateRight: THREE.Mesh; dispose(): void; }

export function buildTurntable(cameraAzimuth: number): Turntable {
  const textures: THREE.Texture[] = [];
  const base = new THREE.Group(); base.name = 'turntable-base';
  const top = new THREE.Group(); top.name = 'turntable-top';
  const carRoot = new THREE.Group(); carRoot.name = 'car-root'; top.add(carRoot);

  const rimTexture = brickTexture(); if (rimTexture) textures.push(rimTexture);
  const rimMaterial = new THREE.MeshStandardMaterial({ color: rimTexture ? 0xffffff : 0x2c2a38, map: rimTexture, roughness: 0.92 });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(PLATFORM_RADIUS+0.12, PLATFORM_RADIUS-0.2, 0.7, 96, 1, true), rimMaterial);
  rim.position.y = -0.38; rim.receiveShadow = true; base.add(rim);
  const underside = new THREE.Mesh(new THREE.CircleGeometry(PLATFORM_RADIUS-0.2, 64), new THREE.MeshStandardMaterial({ color: 0x15141c }));
  underside.rotation.x = Math.PI/2; underside.position.y = -0.73; base.add(underside);

  const stoneTexture = stoneTileTexture(); if (stoneTexture) textures.push(stoneTexture);
  const stone = new THREE.Mesh(new THREE.CylinderGeometry(PLATFORM_RADIUS+0.1, PLATFORM_RADIUS+0.12, 0.06, 96), new THREE.MeshStandardMaterial({ color: stoneTexture ? 0xffffff : 0x2b2a36, map: stoneTexture, roughness: 0.85 }));
  stone.position.y = -0.03; stone.receiveShadow = true; top.add(stone);

  const ringMaterial = new THREE.MeshStandardMaterial({ color: GLOW, emissive: GLOW, emissiveIntensity: 2.4 });
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(PLATFORM_RADIUS-0.1, 0.035, 8, 160), ringMaterial); outerRing.rotation.x = Math.PI/2; outerRing.position.y = 0.01; top.add(outerRing);
  const halo = new THREE.Mesh(new THREE.RingGeometry(PLATFORM_RADIUS-0.35, PLATFORM_RADIUS+0.05, 160), new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })); halo.rotation.x = -Math.PI/2; halo.position.y = 0.004; top.add(halo);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.02, 6, 140), new THREE.MeshStandardMaterial({ color: 0x24212e, emissive: GLOW, emissiveIntensity: 0.6 })); innerRing.rotation.x = Math.PI/2; innerRing.position.y = 0.006; top.add(innerRing);
  const carDisc = new THREE.Mesh(new THREE.CircleGeometry(2.6, 96), new THREE.MeshStandardMaterial({ color: 0x1c1b24, roughness: 0.7 })); carDisc.rotation.x = -Math.PI/2; carDisc.position.y = 0.002; carDisc.receiveShadow = true; top.add(carDisc);

  const pads: Pad[] = [];
  for (let i = 0; i < PAD_COUNT; i++) {
    const outer = i < OUTER_PAD_COUNT;
    const count = outer ? OUTER_PAD_COUNT : PAD_COUNT - OUTER_PAD_COUNT;
    const k = outer ? i : i - OUTER_PAD_COUNT;
    const yaw = (k/count)*Math.PI*2 + (outer ? 0 : Math.PI/count);
    const radius = outer ? OUTER_PAD_RADIUS : INNER_PAD_RADIUS;
    const size = outer ? OUTER_PAD_SIZE : INNER_PAD_SIZE;
    const position = new THREE.Vector3(Math.sin(yaw)*radius, 0.012, Math.cos(yaw)*radius);
    const fill = new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending });
    const frame = new THREE.MeshStandardMaterial({ color: GLOW, emissive: GLOW, emissiveIntensity: 1.6 });
    const pad = new THREE.Group(); pad.name = `pad-${i}`; pad.position.copy(position); pad.rotation.y = yaw;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size), fill); plane.rotation.x = -Math.PI/2; pad.add(plane);
    pad.add(new THREE.Mesh(squareFrame(size, 0.04), frame)); top.add(pad);
    pads.push({ index: i, position, yaw, size, fill, frame });
  }

  const arrowMaterial = new THREE.MeshStandardMaterial({ color: GLOW, emissive: GLOW, emissiveIntensity: 2 });
  const rotateLeft = buildArrow(arrowMaterial, -1); const rotateRight = buildArrow(arrowMaterial, 1);
  for (const [arrow, offset] of [[rotateLeft,-0.28],[rotateRight,0.28]] as const) {
    const angle = cameraAzimuth + offset;
    arrow.position.set(Math.sin(angle)*(PLATFORM_RADIUS+0.03), -0.35, Math.cos(angle)*(PLATFORM_RADIUS+0.03));
    arrow.rotation.y = angle; base.add(arrow);
  }
  return { base, top, carRoot, pads, rotateLeft, rotateRight, dispose: () => textures.forEach((t) => t.dispose()) };
}

function squareFrame(size: number, width: number): THREE.BufferGeometry {
  const half = size/2;
  const shape = new THREE.Shape();
  shape.moveTo(-half,-half); shape.lineTo(half,-half); shape.lineTo(half,half); shape.lineTo(-half,half); shape.closePath();
  const hole = new THREE.Path(); const inner = half-width;
  hole.moveTo(-inner,-inner); hole.lineTo(-inner,inner); hole.lineTo(inner,inner); hole.lineTo(inner,-inner); hole.closePath();
  shape.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false }); geometry.rotateX(-Math.PI/2);
  return geometry;
}

function buildArrow(material: THREE.Material, dir: 1|-1): THREE.Mesh {
  const s = new THREE.Shape();
  s.moveTo(-0.32,-0.04); s.lineTo(0.12,-0.04); s.lineTo(0.12,-0.13); s.lineTo(0.34,0); s.lineTo(0.12,0.13); s.lineTo(0.12,0.04); s.lineTo(-0.32,0.04); s.closePath();
  const geometry = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 });
  if (dir < 0) geometry.scale(-1,1,1); geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material); mesh.name = dir < 0 ? 'rotate-left' : 'rotate-right'; return mesh;
}

function canvasContext(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  let ctx: CanvasRenderingContext2D | null = null;
  try { ctx = canvas.getContext('2d'); } catch { ctx = null; }
  return ctx ? { canvas, ctx } : null;
}

function stoneTileTexture(): THREE.CanvasTexture | null {
  const c = canvasContext(1024, 1024); if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#16151d'; ctx.fillRect(0,0,1024,1024);
  let seed = 7;
  const rand = (): number => { seed = (seed*16807)%2147483647; return seed/2147483647; };
  const cell = 64;
  for (let gy = 0; gy < 1024/cell; gy++) for (let gx = 0; gx < 1024/cell; gx++) {
    const cx = gx*cell+cell/2+(rand()-0.5)*18; const cy = gy*cell+cell/2+(rand()-0.5)*18;
    const shade = 38+Math.floor(rand()*22);
    ctx.fillStyle = `rgb(${shade},${shade-2},${shade+10})`;
    ctx.beginPath(); const sides = 6;
    for (let k = 0; k < sides; k++) { const a = (k/sides)*Math.PI*2+rand()*0.4; const r = cell*(0.42+rand()*0.12); const x = cx+Math.cos(a)*r; const y = cy+Math.sin(a)*r; if (k===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); }
    ctx.closePath(); ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = THREE.RepeatWrapping; texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(2.5,2.5); texture.anisotropy = 4;
  return texture;
}

function brickTexture(): THREE.CanvasTexture | null {
  const c = canvasContext(1024, 128); if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#121119'; ctx.fillRect(0,0,1024,128);
  for (let row = 0; row < 2; row++) for (let col = 0; col < 16; col++) {
    const shade = 34+((col*7+row*13)%18);
    ctx.fillStyle = `rgb(${shade},${shade-1},${shade+8})`;
    const offset = row%2===0 ? 0 : 32; ctx.fillRect(col*64+offset+2, row*64+2, 60, 60);
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = THREE.RepeatWrapping; texture.repeat.set(6,1);
  return texture;
}
