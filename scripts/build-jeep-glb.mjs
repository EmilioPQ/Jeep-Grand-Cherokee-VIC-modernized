// Copy the prepared ZJ into the app bundle with a light cleanup.
//
//   npm run build:model
//   node scripts/build-jeep-glb.mjs [source.glb] [out.glb]
//
// The source is already hinged, named, and decimated. This step only drops
// unused data and turns off double-sided shading on the exterior shells.
// Glass and the cabin stay as authored so the interior still reads through
// the windows. The output has to stay under Vite's inline limit: the
// encrypted page decrypts the model with the script instead of fetching it.

import { NodeIO } from '@gltf-transform/core';
import { dedup, prune } from '@gltf-transform/functions';
import { mkdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const input = resolve(process.argv[2] || 'models/jeep-zj-original.glb');
const output = resolve(process.argv[3] || 'src/assets/jeep-zj.glb');
const INLINE_LIMIT = 3 * 1024 * 1024;

const io = new NodeIO();
const doc = await io.read(input);

let singleSided = 0;
for (const material of doc.getRoot().listMaterials()) {
  if (keepDoubleSided(material.getName())) continue;
  if (!material.getDoubleSided()) continue;
  material.setDoubleSided(false);
  singleSided += 1;
}

await doc.transform(prune(), dedup());

mkdirSync(dirname(output), { recursive: true });
await io.write(output, doc);

const bytes = statSync(output).size;
const names = doc.getRoot().listNodes().map((node) => node.getName()).filter(Boolean);
console.log(`single-sided materials: ${singleSided}`);
console.log(`nodes: ${names.join(', ')}`);
console.log(`wrote ${output} (${bytes} bytes)`);
if (bytes > INLINE_LIMIT) {
  console.error(`model exceeds the ${INLINE_LIMIT} byte inline limit`);
  process.exit(1);
}

function keepDoubleSided(name) {
  return name === 'glass' || name === 'interior' || name.startsWith('cabin_');
}
