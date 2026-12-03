import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Side, SurfaceSampler, Vec3 } from './car-body-profile';

export type NormalFn = (sample: SurfaceSampler, u: number, v: number, side: Side) => Vec3;

export function gridValues(range: readonly [number, number], segments: number, breaks: readonly number[] = []): number[] {
  const [a, b] = range;
  const values: number[] = [];
  for (let i = 0; i <= segments; i++) values.push(a + ((b - a) * i) / segments);
  for (const x of breaks) if (x > a && x < b) values.push(x);
  values.sort((p, q) => p - q);
  return values.filter((x, i) => i === 0 || x - values[i - 1] > 1e-6);
}

export interface PatchOptions {
  readonly sample: SurfaceSampler; readonly normal: NormalFn; readonly us: readonly number[]; readonly vs: readonly number[];
  readonly side: Side; readonly skip?: (u: number, v: number, p: Vec3) => boolean; readonly offset?: number;
}

export function buildPatch({ sample, normal, us, vs, side, skip, offset = 0 }: PatchOptions): THREE.BufferGeometry {
  const nu = us.length; const nv = vs.length;
  const pos = new Float32Array(nu * nv * 3); const nor = new Float32Array(nu * nv * 3); const uv = new Float32Array(nu * nv * 2);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const k = i * nv + j;
    const p = sample(us[i], vs[j], side); const n = normal(sample, us[i], vs[j], side);
    pos[k*3] = p[0]+n[0]*offset; pos[k*3+1] = p[1]+n[1]*offset; pos[k*3+2] = p[2]+n[2]*offset;
    nor[k*3] = n[0]; nor[k*3+1] = n[1]; nor[k*3+2] = n[2];
    uv[k*2] = us[i]; uv[k*2+1] = vs[j];
  }
  const index: number[] = [];
  for (let i = 0; i < nu-1; i++) for (let j = 0; j < nv-1; j++) {
    if (skip) { const uc = (us[i]+us[i+1])/2; const vc = (vs[j]+vs[j+1])/2; if (skip(uc, vc, sample(uc, vc, side))) continue; }
    const a = i*nv+j; const b = (i+1)*nv+j; const c = (i+1)*nv+j+1; const d = i*nv+j+1;
    index.push(a,b,d,b,c,d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  orientToNormals(geometry); geometry.computeBoundingSphere();
  return geometry;
}

export function boundaryRuns(u: readonly [number,number], v: readonly [number,number], steps: number): { runs: Array<Array<[number,number]>>; closed: boolean } {
  const [u0,u1] = u; const [v0,v1] = v;
  const lerp = (a: number, b: number, t: number): number => a+(b-a)*t;
  const nu = Math.max(2, Math.ceil(steps*(u1-u0))); const nv = Math.max(2, Math.ceil(steps*(v1-v0)*0.6));
  const bottom: Array<[number,number]> = [];
  for (let i = 0; i <= nu; i++) bottom.push([lerp(u0,u1,i/nu), v0]);
  for (let j = 1; j <= nv; j++) bottom.push([u1, lerp(v0,v1,j/nv)]);
  if (v1 >= 1) { const rear: Array<[number,number]> = []; for (let j = 0; j <= nv; j++) rear.push([u0, lerp(v0,v1,j/nv)]); return { runs: [bottom, rear], closed: false }; }
  for (let i = nu-1; i >= 0; i--) bottom.push([lerp(u0,u1,i/nu), v1]);
  for (let j = nv-1; j >= 1; j--) bottom.push([u0, lerp(v0,v1,j/nv)]);
  return { runs: [bottom], closed: true };
}

export function surfaceRibbon(sample: SurfaceSampler, normal: NormalFn, runs: ReadonlyArray<ReadonlyArray<[number,number]>>, closed: boolean, side: Side, width: number, lift: number): THREE.BufferGeometry {
  const pos: number[] = []; const nor: number[] = []; const idx: number[] = [];
  for (const run of runs) {
    const base = pos.length/3; const n = run.length;
    for (let i = 0; i < n; i++) {
      const [u,v] = run[i]; const p = sample(u,v,side); const nn = normal(sample,u,v,side);
      const a = closed ? run[(i-1+n)%n] : run[Math.max(0,i-1)]; const b = closed ? run[(i+1)%n] : run[Math.min(n-1,i+1)];
      const pa = sample(a[0],a[1],side); const pb = sample(b[0],b[1],side);
      const t: Vec3 = [pb[0]-pa[0],pb[1]-pa[1],pb[2]-pa[2]];
      let e: Vec3 = [t[1]*nn[2]-t[2]*nn[1],t[2]*nn[0]-t[0]*nn[2],t[0]*nn[1]-t[1]*nn[0]];
      const l = Math.hypot(e[0],e[1],e[2])||1; e = [e[0]/l,e[1]/l,e[2]/l];
      const h = width/2; const cx = p[0]+nn[0]*lift; const cy = p[1]+nn[1]*lift; const cz = p[2]+nn[2]*lift;
      pos.push(cx+e[0]*h,cy+e[1]*h,cz+e[2]*h, cx-e[0]*h,cy-e[1]*h,cz-e[2]*h); nor.push(...nn,...nn);
    }
    const last = closed ? n : n-1;
    for (let i = 0; i < last; i++) { const a = base+i*2; const b = base+((i+1)%n)*2; idx.push(a,a+1,b,b,a+1,b+1); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length/3)*2).fill(0), 2));
  geometry.setIndex(idx); orientToNormals(geometry); return geometry;
}

export function edgeStrip(sample: SurfaceSampler, normal: NormalFn, runs: ReadonlyArray<ReadonlyArray<[number,number]>>, closed: boolean, side: Side, outer: number, inner: number): THREE.BufferGeometry {
  const pos: number[] = []; const nor: number[] = []; const idx: number[] = [];
  for (const run of runs) {
    const base = pos.length/3; const n = run.length;
    for (let i = 0; i < n; i++) {
      const [u,v] = run[i]; const p = sample(u,v,side); const nn = normal(sample,u,v,side);
      const a = closed ? run[(i-1+n)%n] : run[Math.max(0,i-1)]; const b = closed ? run[(i+1)%n] : run[Math.min(n-1,i+1)];
      const pa = sample(a[0],a[1],side); const pb = sample(b[0],b[1],side);
      const t: Vec3 = [pb[0]-pa[0],pb[1]-pa[1],pb[2]-pa[2]];
      let e: Vec3 = [t[1]*nn[2]-t[2]*nn[1],t[2]*nn[0]-t[0]*nn[2],t[0]*nn[1]-t[1]*nn[0]];
      const l = Math.hypot(e[0],e[1],e[2])||1; e = [e[0]/l,e[1]/l,e[2]/l];
      pos.push(p[0]+nn[0]*outer,p[1]+nn[1]*outer,p[2]+nn[2]*outer, p[0]+nn[0]*inner,p[1]+nn[1]*inner,p[2]+nn[2]*inner); nor.push(...e,...e);
    }
    const last = closed ? n : n-1;
    for (let i = 0; i < last; i++) { const a = base+i*2; const b = base+((i+1)%n)*2; idx.push(a,a+1,b,b,a+1,b+1); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length/3)*2).fill(0), 2));
  geometry.setIndex(idx); return geometry;
}

export function shrinkRange(range: readonly [number,number], gap: number): [number,number] {
  return [range[0] <= 0 ? 0 : range[0]+gap, range[1] >= 1 ? 1 : range[1]-gap];
}

export function flipGeometry(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const normals = geometry.attributes['normal'].array as Float32Array;
  for (let i = 0; i < normals.length; i++) normals[i] = -normals[i];
  geometry.attributes['normal'].needsUpdate = true;
  return orientToNormals(geometry);
}

export function orientToNormals(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const index = geometry.index; if (!index) return geometry;
  const p = geometry.attributes['position'].array; const n = geometry.attributes['normal'].array; const idx = index.array;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t]*3; const b = idx[t+1]*3; const c = idx[t+2]*3;
    const e1x = p[b]-p[a]; const e1y = p[b+1]-p[a+1]; const e1z = p[b+2]-p[a+2];
    const e2x = p[c]-p[a]; const e2y = p[c+1]-p[a+1]; const e2z = p[c+2]-p[a+2];
    const fx = e1y*e2z-e1z*e2y; const fy = e1z*e2x-e1x*e2z; const fz = e1x*e2y-e1y*e2x;
    if (fx*n[a]+fy*n[a+1]+fz*n[a+2] < 0) { const tmp = idx[t+1]; idx[t+1] = idx[t+2]; idx[t+2] = tmp; }
  }
  index.needsUpdate = true; return geometry;
}

export function roundedBox(w: number, h: number, d: number, radius = 0.01, segments = 3): THREE.BufferGeometry {
  const r = Math.max(1e-4, Math.min(radius, w/2-1e-4, h/2-1e-4, d/2-1e-4));
  return new RoundedBoxGeometry(w, h, d, segments, r);
}

export function lathe(points: ReadonlyArray<[number,number]>, segments = 64): THREE.BufferGeometry {
  return new THREE.LatheGeometry(points.map(([r,y]) => new THREE.Vector2(Math.max(r,0), y)), segments);
}

export function latheX(points: ReadonlyArray<[number,number]>, segments = 64): THREE.BufferGeometry {
  const geometry = lathe(points, segments); geometry.rotateZ(-Math.PI/2); return geometry;
}

export function cylinder(radius: number, length: number, axis: 'x'|'y'|'z' = 'y', segments = 32): THREE.BufferGeometry {
  const geometry = new THREE.CylinderGeometry(radius, radius, length, segments);
  if (axis === 'x') geometry.rotateZ(-Math.PI/2); else if (axis === 'z') geometry.rotateX(Math.PI/2);
  return geometry;
}

export function bevelExtrude(shape: THREE.Shape, depth: number, bevel = 0.004, bevelSegments = 3): THREE.BufferGeometry {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-4, depth-bevel*2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments, curveSegments: 16 });
  geometry.translate(0, 0, -(depth-bevel*2)/2); return geometry;
}

export function tube(points: readonly Vec3[], radius: number, segments = 48, radial = 12): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0],p[1],p[2])));
  return new THREE.TubeGeometry(curve, segments, radius, radial, false);
}

export function place(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, position: Vec3 = [0,0,0], rotation: Vec3 = [0,0,0], name?: string): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position[0],position[1],position[2]); mesh.rotation.set(rotation[0],rotation[1],rotation[2]);
  if (name) mesh.name = name; parent.add(mesh); return mesh;
}
