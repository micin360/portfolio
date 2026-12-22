/**
 * Vygeneruje ukázkový 3D model public/models/sample-crystal.glb (glTF 2.0, binární).
 * Low-poly „krystal“ na šestiboké základně – bez závislostí, čistý Node.
 * Model je dílem tohoto repozitáře a je uvolněn jako CC0 1.0 (public domain).
 *
 * Spuštění: node scripts/generate-sample-model.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
};

/** Nezaindexované trojúhelníky s plochými normálami (flat shading). */
function buildPrimitive(tris) {
  const pos = [];
  const nrm = [];
  for (const [a, b, c] of tris) {
    const n = norm(cross(sub(b, a), sub(c, a)));
    pos.push(...a, ...b, ...c);
    nrm.push(...n, ...n, ...n);
  }
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm) };
}

// krystal: dvojitý jehlan s 6 stranami a zkoseným pasem
const sides = 6;
const ring = (r, y, off = 0) =>
  Array.from({ length: sides }, (_, i) => {
    const a = ((i + off) / sides) * Math.PI * 2;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
const top = [0, 2.2, 0];
const bottom = [0, 0.35, 0];
const upper = ring(0.55, 1.45);
const lower = ring(0.62, 0.95, 0.5);
const crystal = [];
for (let i = 0; i < sides; i++) {
  const j = (i + 1) % sides;
  crystal.push([top, upper[j], upper[i]]);
  crystal.push([upper[i], upper[j], lower[i]]);
  crystal.push([upper[j], lower[j], lower[i]]);
  crystal.push([lower[i], lower[j], bottom]);
}

// základna: šestiboký hranol
const bTop = ring(1.0, 0.3);
const bBot = ring(1.1, 0);
const base = [];
for (let i = 0; i < sides; i++) {
  const j = (i + 1) % sides;
  base.push([[0, 0.3, 0], bTop[j], bTop[i]]);
  base.push([bTop[i], bTop[j], bBot[i]]);
  base.push([bTop[j], bBot[j], bBot[i]]);
  base.push([[0, 0, 0], bBot[i], bBot[j]]);
}

const prims = [buildPrimitive(crystal), buildPrimitive(base)];

// binární buffer
const chunks = [];
const bufferViews = [];
const accessors = [];
let offset = 0;
for (const p of prims) {
  for (const arr of [p.pos, p.nrm]) {
    const buf = Buffer.from(arr.buffer);
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: buf.length, target: 34962 });
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < arr.length; i += 3)
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], arr[i + k]);
        max[k] = Math.max(max[k], arr[i + k]);
      }
    accessors.push({
      bufferView: bufferViews.length - 1,
      componentType: 5126,
      count: arr.length / 3,
      type: 'VEC3',
      min,
      max,
    });
    chunks.push(buf);
    offset += buf.length;
  }
}
const bin = Buffer.concat(chunks);

const gltf = {
  asset: {
    version: '2.0',
    generator: 'portfolio/scripts/generate-sample-model.mjs',
    copyright: 'CC0 1.0 – Martin Luskač portfolio sample model',
  },
  scene: 0,
  scenes: [{ name: 'Scene', nodes: [0] }],
  nodes: [{ name: 'SampleCrystal', mesh: 0 }],
  meshes: [
    {
      name: 'SampleCrystal',
      primitives: [
        { attributes: { POSITION: 0, NORMAL: 1 }, material: 0 },
        { attributes: { POSITION: 2, NORMAL: 3 }, material: 1 },
      ],
    },
  ],
  materials: [
    {
      name: 'Accent',
      pbrMetallicRoughness: { baseColorFactor: [0.2, 0.92, 0.65, 1], metallicFactor: 0.1, roughnessFactor: 0.35 },
      emissiveFactor: [0.03, 0.12, 0.08],
    },
    {
      name: 'Base',
      pbrMetallicRoughness: { baseColorFactor: [0.09, 0.1, 0.13, 1], metallicFactor: 0.6, roughnessFactor: 0.5 },
    },
  ],
  buffers: [{ byteLength: bin.length }],
  bufferViews,
  accessors,
};

const pad = (buf, byte) => {
  const rem = buf.length % 4;
  return rem ? Buffer.concat([buf, Buffer.alloc(4 - rem, byte)]) : buf;
};
const json = pad(Buffer.from(JSON.stringify(gltf)), 0x20);
const binPadded = pad(bin, 0);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0); // 'glTF'
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + json.length + 8 + binPadded.length, 8);
const jsonHead = Buffer.alloc(8);
jsonHead.writeUInt32LE(json.length, 0);
jsonHead.writeUInt32LE(0x4e4f534a, 4); // 'JSON'
const binHead = Buffer.alloc(8);
binHead.writeUInt32LE(binPadded.length, 0);
binHead.writeUInt32LE(0x004e4942, 4); // 'BIN\0'

mkdirSync('public/models', { recursive: true });
const out = Buffer.concat([header, jsonHead, json, binHead, binPadded]);
writeFileSync('public/models/sample-crystal.glb', out);
console.log(`public/models/sample-crystal.glb (${out.length} B)`);
