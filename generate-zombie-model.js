'use strict';
const fs   = require('fs');
const path = require('path');

function buildBox(cx, cy, cz, w, h, d) {
  const hw = w / 2, hh = h / 2, hd = d / 2;
  const faces = [
    { n: [ 0,  0,  1], vs: [[-hw,-hh, hd],[ hw,-hh, hd],[ hw, hh, hd],[-hw, hh, hd]] },
    { n: [ 0,  0, -1], vs: [[ hw,-hh,-hd],[-hw,-hh,-hd],[-hw, hh,-hd],[ hw, hh,-hd]] },
    { n: [-1,  0,  0], vs: [[-hw,-hh,-hd],[-hw,-hh, hd],[-hw, hh, hd],[-hw, hh,-hd]] },
    { n: [ 1,  0,  0], vs: [[ hw,-hh, hd],[ hw,-hh,-hd],[ hw, hh,-hd],[ hw, hh, hd]] },
    { n: [ 0,  1,  0], vs: [[-hw, hh, hd],[ hw, hh, hd],[ hw, hh,-hd],[-hw, hh,-hd]] },
    { n: [ 0, -1,  0], vs: [[-hw,-hh,-hd],[ hw,-hh,-hd],[ hw,-hh, hd],[-hw,-hh, hd]] },
  ];
  const positions = [];
  const normals   = [];
  const indices   = [];
  let base = 0;
  for (const { n, vs } of faces) {
    for (const [x, y, z] of vs) {
      positions.push(cx + x, cy + y, cz + z);
      normals.push(n[0], n[1], n[2]);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    base += 4;
  }
  return { positions, normals, indices };
}

const parts = [
  buildBox( 0.00,  1.75,  0.00,  0.40, 0.40, 0.40),
  buildBox( 0.00,  1.20,  0.00,  0.50, 0.60, 0.30),
  buildBox(-0.35,  1.20,  0.00,  0.20, 0.50, 0.20),
  buildBox( 0.35,  1.20,  0.00,  0.20, 0.50, 0.20),
  buildBox(-0.14,  0.60,  0.00,  0.22, 0.60, 0.22),
  buildBox( 0.14,  0.60,  0.00,  0.22, 0.60, 0.22),
];

const allPos = [];
const allNrm = [];
const allIdx = [];
let vertOffset = 0;
for (const p of parts) {
  allPos.push(...p.positions);
  allNrm.push(...p.normals);
  for (const i of p.indices) allIdx.push(i + vertOffset);
  vertOffset += p.positions.length / 3;
}

const vertCount = allPos.length / 3;
const idxCount  = allIdx.length;
console.log(`Vertices: ${vertCount}  Indices: ${idxCount}`);

const posF32 = new Float32Array(allPos);
const nrmF32 = new Float32Array(allNrm);
const idxU16 = new Uint16Array(allIdx);
const posBuf = Buffer.from(posF32.buffer.slice(posF32.byteOffset, posF32.byteOffset + posF32.byteLength));
const nrmBuf = Buffer.from(nrmF32.buffer.slice(nrmF32.byteOffset, nrmF32.byteOffset + nrmF32.byteLength));
const idxBuf = Buffer.from(idxU16.buffer.slice(idxU16.byteOffset, idxU16.byteOffset + idxU16.byteLength));
const idxPad = idxBuf.length % 4 === 0 ? idxBuf : Buffer.concat([idxBuf, Buffer.alloc(4 - (idxBuf.length % 4))]);
const binary = Buffer.concat([posBuf, nrmBuf, idxPad]);
const dataUri = 'data:application/octet-stream;base64,' + binary.toString('base64');

let minX= Infinity,minY= Infinity,minZ= Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
for (let i = 0; i < allPos.length; i += 3) {
  if (allPos[i]  <minX)minX=allPos[i]; if (allPos[i]  >maxX)maxX=allPos[i];
  if (allPos[i+1]<minY)minY=allPos[i+1]; if (allPos[i+1]>maxY)maxY=allPos[i+1];
  if (allPos[i+2]<minZ)minZ=allPos[i+2]; if (allPos[i+2]>maxZ)maxZ=allPos[i+2];
}

const gltf = {
  asset: { version: '2.0', generator: 'FluxKit Zombie Generator' },
  scene: 0,
  scenes: [{ name: 'Scene', nodes: [0] }],
  nodes:  [{ name: 'Zombie', mesh: 0 }],
  meshes: [{ name: 'ZombieBody', primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0, mode: 4 }] }],
  materials: [{ name: 'ZombieSkin', pbrMetallicRoughness: { baseColorFactor: [0.267, 0.667, 0.267, 1.0], metallicFactor: 0.0, roughnessFactor: 0.9 }, doubleSided: false }],
  accessors: [
    { name: 'positions', bufferView: 0, byteOffset: 0, componentType: 5126, count: vertCount, type: 'VEC3', min: [minX,minY,minZ], max: [maxX,maxY,maxZ] },
    { name: 'normals',   bufferView: 1, byteOffset: 0, componentType: 5126, count: vertCount, type: 'VEC3' },
    { name: 'indices',   bufferView: 2, byteOffset: 0, componentType: 5123, count: idxCount,  type: 'SCALAR' },
  ],
  bufferViews: [
    { name: 'positionView', buffer: 0, byteOffset: 0,                        byteLength: posBuf.length, target: 34962 },
    { name: 'normalView',   buffer: 0, byteOffset: posBuf.length,            byteLength: nrmBuf.length, target: 34962 },
    { name: 'indexView',    buffer: 0, byteOffset: posBuf.length+nrmBuf.length, byteLength: idxBuf.length, target: 34963 },
  ],
  buffers: [{ name: 'mainBuffer', byteLength: binary.length, uri: dataUri }],
};

const json = JSON.stringify(gltf, null, 2);
const targets = [
  path.join(__dirname, 'frontend', 'public', 'assets', '3d-models', 'characters', 'zombie-github'),
  path.join(__dirname, 'resources', '3d-models', 'characters', 'zombie-github'),
];
for (const dir of targets) {
  fs.mkdirSync(dir, { recursive: true });
  const outPath = path.join(dir, 'scene.gltf');
  fs.writeFileSync(outPath, json, 'utf8');
  console.log(`Written: ${outPath}`);
}
console.log('Done.');
