// Rebuild src/assets/jeep-zj.glb from the original scan.
//
//   npm run build:model
//   node scripts/build-jeep-glb.mjs [original.glb] [out.glb]
//
// The dashboard's brush guard was not part of this scan. This step still
// drops a guard if one is present: a narrow run of triangles sticking out
// ahead of the wide front fascia. The bumper, grille, and headlights sit
// on that fascia and are kept. Nothing here is edited by hand in the binary.

import { NodeIO } from '@gltf-transform/core';
import { dedup, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const input = resolve(process.argv[2] || 'models/jeep-zj-original.glb');
const output = resolve(process.argv[3] || 'src/assets/jeep-zj.glb');
const WHEELS = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'];

await MeshoptSimplifier.ready;
const io = new NodeIO();
const source = await io.read(input);
const doc = await io.read(input);

const removed = stripBrushGuard(doc);
console.log(`brush-guard triangles removed: ${removed}`);

await doc.transform(
  weld({ tolerance: 0.0005 }),
  simplify({ simplifier: MeshoptSimplifier, ratio: 0.34, error: 0.003 }),
  prune(),
  dedup(),
);

for (const name of WHEELS) restoreMesh(doc, source, name);

mkdirSync(dirname(output), { recursive: true });
await io.write(output, doc);
console.log(`wrote ${output}`);

function restoreMesh(dstDoc, srcDoc, name) {
  const src = srcDoc.getRoot().listMeshes().find((mesh) => mesh.getName() === name).listPrimitives()[0];
  const dst = dstDoc.getRoot().listMeshes().find((mesh) => mesh.getName() === name).listPrimitives()[0];
  dst.setAttribute('POSITION', cloneAccessor(dstDoc, src.getAttribute('POSITION')));
  dst.setIndices(cloneAccessor(dstDoc, src.getIndices()));
  if (dst.getAttribute('NORMAL')) dst.setAttribute('NORMAL', null);
  if (dst.getAttribute('COLOR_0')) dst.setAttribute('COLOR_0', null);
}

function cloneAccessor(doc, accessor) {
  const array = accessor.getArray();
  return doc.createAccessor().setType(accessor.getType()).setArray(new array.constructor(array));
}

// Front is +Z. The stock fascia is the first nose slice that spans the
// bumper. A brush guard is only the narrower geometry in front of that slice.
function stripBrushGuard(doc) {
  const prim = doc.getRoot().listMeshes().find((mesh) => mesh.getName() === 'body').listPrimitives()[0];
  const position = prim.getAttribute('POSITION');
  const index = prim.getIndices();
  const pos = position.getArray();
  const idx = index.getArray();
  let maxZ = -Infinity;
  for (let i = 2; i < pos.length; i += 3) if (pos[i] > maxZ) maxZ = pos[i];

  const slices = new Map();
  const centroids = new Float64Array((idx.length / 3) * 3);
  for (let t = 0; t < idx.length; t += 3) {
    let x = 0;
    let y = 0;
    let z = 0;
    for (let k = 0; k < 3; k++) {
      const vi = idx[t + k] * 3;
      x += pos[vi];
      y += pos[vi + 1];
      z += pos[vi + 2];
    }
    x /= 3;
    y /= 3;
    z /= 3;
    centroids[(t / 3) * 3] = x;
    centroids[(t / 3) * 3 + 1] = y;
    centroids[(t / 3) * 3 + 2] = z;
    const bin = Math.round((maxZ - z) * 20);
    let slice = slices.get(bin);
    if (!slice) {
      slice = { minX: Infinity, maxX: -Infinity };
      slices.set(bin, slice);
    }
    if (x < slice.minX) slice.minX = x;
    if (x > slice.maxX) slice.maxX = x;
  }

  let fasciaBin = 0;
  for (let bin = 0; bin <= 24; bin += 1) {
    const slice = slices.get(bin);
    if (slice && slice.maxX - slice.minX > 3.2) {
      fasciaBin = bin;
      break;
    }
  }
  const fasciaZ = maxZ - fasciaBin / 20;

  const kept = [];
  let removed = 0;
  for (let tri = 0; tri < idx.length / 3; tri += 1) {
    const z = centroids[tri * 3 + 2];
    const bin = Math.round((maxZ - z) * 20);
    const slice = slices.get(bin);
    const sliceWidth = slice ? slice.maxX - slice.minX : Infinity;
    const aheadOfFascia = z > fasciaZ + 0.02;
    const tubeSlice = sliceWidth < 1.2;
    if (aheadOfFascia && tubeSlice) {
      removed += 1;
      continue;
    }
    const t = tri * 3;
    kept.push(idx[t], idx[t + 1], idx[t + 2]);
  }
  if (removed > 0) index.setArray(new idx.constructor(kept));
  console.log(`fascia Z ${fasciaZ.toFixed(3)}, nose Z ${maxZ.toFixed(3)}`);
  return removed;
}
