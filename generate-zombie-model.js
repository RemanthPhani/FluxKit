/**
 * generate-zombie-model.js
 *
 * Generates a valid glTF 2.0 file containing a simple humanoid zombie mesh.
 * The shape mirrors the procedural fallback in ThreeJsGameComponent so the
 * game looks consistent whether it loads the file or falls back.
 *
 * Parts:
 *   Head   — 0.4 × 0.4 × 0.4  at y = 1.75
 *   Torso  — 0.5 × 0.6 × 0.3  at y = 1.20
 *   L Arm  — 0.2 × 0.5 × 0.2  at x = -0.35, y = 1.20
 *   R Arm  — 0.2 × 0.5 × 0.2  at x =  0.35, y = 1.20
 *   L Leg  — 0.22 × 0.6 × 0.22 at x = -0.14, y = 0.60
 *   R Leg  — 0.22 × 0.6 × 0.22 at x =  0.14, y = 0.60
 *
 * Run:  node generate-zombie-model.js
 *
 * Output files:
 *   frontend/public/assets/3d-models/characters/zombie-github/scene.gltf
 *   resources/3d-models/characters/zombie-github/scene.gltf
 */

'use strict';
const fs   = require('fs');
const path = require('path');

// ---------------------------------------------------------------------------
// Geometry builder — produces 24-vertex (per-face-normal) box data
// ---------------------------------------------------------------------------

/**
 * Returns positions, normals, and indices for a box centred at (cx, cy, cz)
 * with half-extents hw × hh × hd.  Uses 24 unique vertices (4 per face) so
 * each face has a hard, flat normal.
 */
function buildBox(cx, cy, cz, w, h, d) {
  const hw = w / 2, hh = h / 2, hd = d / 2;

  // Each face: [nx, ny, nz, [v0, v1, v2, v3]] — CCW winding
  const faces = [
    { n: [ 0,  0,  1], vs: [[-hw,-hh, hd],[ hw,-hh, hd],[ hw, hh, hd],[-hw, hh, hd]] }, // +Z
    { n: [ 0,  0, -1], vs: [[ hw,-hh,-hd],[-hw,-hh,-hd],[-hw, hh,-hd],[ hw, hh,-hd]] }, // -Z
    { n: [-1,  0,  0], vs: [[-hw,-hh,-hd],[-hw,-hh, hd],[-hw, hh, hd],[-hw, hh,-hd]] }, // -X
    { n: [ 1,  0,  0], vs: [[ hw,-hh, hd],[ hw,-hh,-hd],[ hw, hh,-hd],[ hw, hh, hd]] }, // +X
    { n: [ 0,  1,  0], vs: [[-hw, hh, hd],[ hw, hh, hd],[ hw, hh,-hd],[-hw, hh,-hd]] }, // +Y
    { n: [ 0, -1,  0], vs: [[-hw,-hh,-hd],[ hw,-hh,-hd],[ hw,-hh, hd],[-hw,-hh, hd]] }, // -Y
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
    // Two CCW triangles per quad: 0-1-2 and 0-2-3
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    base += 4;
  }

  return { positions, normals, indices };
}

// ---------------------------------------------------------------------------
// Zombie parts definition
// ---------------------------------------------------------------------------

const parts = [
  buildBox( 0.00,  1.75,  0.00,  0.40, 0.40, 0.40), // head
  buildBox( 0.00,  1.20,  0.00,  0.50, 0.60, 0.30), // torso
  buildBox(-0.35,  1.20,  0.00,  0.20, 0.50, 0.20), // left arm
  buildBox( 0.35,  1.20,  0.00,  0.20, 0.50, 0.20), // right arm
  buildBox(-0.14,  0.60,  0.00,  0.22, 0.60, 0.22), // left leg
  buildBox( 0.14,  0.60,  0.00,  0.22, 0.60, 0.22), // right leg
];

// ---------------------------------------------------------------------------
// Merge all parts into single flat arrays
// ---------------------------------------------------------------------------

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

const vertCount = allPos.length / 3;   // 144
const idxCount  = allIdx.length;        // 216

console.log(`Vertices: ${vertCount}  Indices: ${idxCount}`);

// ---------------------------------------------------------------------------
// Pack into typed arrays → Node Buffers
// ---------------------------------------------------------------------------

const posF32  = new Float32Array(allPos);
const nrmF32  = new Float32Array(allNrm);
const idxU16  = new Uint16Array(allIdx);

const posBuf  = Buffer.from(posF32.buffer.slice(posF32.byteOffset, posF32.byteOffset + posF32.byteLength));
const nrmBuf  = Buffer.from(nrmF32.buffer.slice(nrmF32.byteOffset, nrmF32.byteOffset + nrmF32.byteLength));
const idxBuf  = Buffer.from(idxU16.buffer.slice(idxU16.byteOffset, idxU16.byteOffset + idxU16.byteLength));

// Pad idx to 4-byte alignment (required by glTF spec before next accessor)
const idxPad  = idxBuf.length % 4 === 0 ? idxBuf : Buffer.concat([idxBuf, Buffer.alloc(4 - (idxBuf.length % 4))]);

const binary  = Buffer.concat([posBuf, nrmBuf, idxPad]);
const dataUri = 'data:application/octet-stream;base64,' + binary.toString('base64');

console.log(`Buffer size: ${binary.length} bytes`);

// ---------------------------------------------------------------------------
// Compute POSITION bounding box (required by glTF spec)
// ---------------------------------------------------------------------------

let minX =  Infinity, minY =  Infinity, minZ =  Infinity;
let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
for (let i = 0; i < allPos.length; i += 3) {
  if (allPos[i]   < minX) minX = allPos[i];
  if (allPos[i+1] < minY) minY = allPos[i+1];
  if (allPos[i+2] < minZ) minZ = allPos[i+2];
  if (allPos[i]   > maxX) maxX = allPos[i];
  if (allPos[i+1] > maxY) maxY = allPos[i+1];
  if (allPos[i+2] > maxZ) maxZ = allPos[i+2];
}

// ---------------------------------------------------------------------------
// Assemble glTF 2.0 JSON
// ---------------------------------------------------------------------------

const gltf = {
  asset: {
    version: '2.0',
    generator: 'FluxKit Zombie Generator',
    copyright: 'FluxKit — Kiroween 2026',
  },

  scene: 0,
  scenes: [{ name: 'Scene', nodes: [0] }],
  nodes:  [{ name: 'Zombie', mesh: 0 }],

  meshes: [{
    name: 'ZombieBody',
    primitives: [{
      attributes: { POSITION: 0, NORMAL: 1 },
      indices: 2,
      material: 0,
      mode: 4, // TRIANGLES
    }],
  }],

  materials: [{
    name: 'ZombieSkin',
    pbrMetallicRoughness: {
      baseColorFactor: [0.267, 0.667, 0.267, 1.0], // zombie green
      metallicFactor:  0.0,
      roughnessFactor: 0.9,
    },
    doubleSided: false,
  }],

  accessors: [
    {
      name: 'positions',
      bufferView: 0,
      byteOffset: 0,
      componentType: 5126, // FLOAT
      count: vertCount,
      type: 'VEC3',
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
    },
    {
      name: 'normals',
      bufferView: 1,
      byteOffset: 0,
      componentType: 5126, // FLOAT
      count: vertCount,
      type: 'VEC3',
    },
    {
      name: 'indices',
      bufferView: 2,
      byteOffset: 0,
      componentType: 5123, // UNSIGNED_SHORT
      count: idxCount,
      type: 'SCALAR',
    },
  ],

  bufferViews: [
    {
      name: 'positionView',
      buffer: 0,
      byteOffset: 0,
      byteLength: posBuf.length,
      target: 34962, // ARRAY_BUFFER
    },
    {
      name: 'normalView',
      buffer: 0,
      byteOffset: posBuf.length,
      byteLength: nrmBuf.length,
      target: 34962,
    },
    {
      name: 'indexView',
      buffer: 0,
      byteOffset: posBuf.length + nrmBuf.length,
      byteLength: idxBuf.length, // actual data length, not padded
      target: 34963, // ELEMENT_ARRAY_BUFFER
    },
  ],

  buffers: [{
    name: 'mainBuffer',
    byteLength: binary.length,
    uri: dataUri,
  }],
};

// ---------------------------------------------------------------------------
// Write output
// ---------------------------------------------------------------------------

const json = JSON.stringify(gltf, null, 2);

const targets = [
  path.join(__dirname, 'frontend', 'public', 'assets', '3d-models', 'characters', 'zombie-github'),
  path.join(__dirname, 'resources', '3d-models', 'characters', 'zombie-github'),
];

for (const dir of targets) {
  fs.mkdirSync(dir, { recursive: true });
  const outPath = path.join(dir, 'scene.gltf');
  fs.writeFileSync(outPath, json, 'utf8');
  console.log(`Written: ${outPath}  (${json.length} bytes)`);
}

console.log('Done.');
