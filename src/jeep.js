import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import modelUrl from './assets/jeep-zj.glb?url';

const HALF_W = 0.89;
const GLASS = 0x34414f;
const INTERIOR = 0x0b0d10;

function bodyMaterial(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.25 });
}

function sideProfile() {
  const s = new THREE.Shape();
  const pts = [
    [-2.18, 0.30], [2.12, 0.30], [2.27, 0.38], [2.29, 0.72], [2.20, 0.92],
    [0.95, 1.02], [0.40, 1.62], [-1.95, 1.64], [-2.20, 1.56], [-2.26, 0.80],
  ];
  s.moveTo(...pts[0]);
  pts.slice(1).forEach((p) => s.lineTo(...p));
  s.closePath();
  return s;
}

function polyShape(pts) {
  const s = new THREE.Shape();
  s.moveTo(...pts[0]);
  pts.slice(1).forEach((p) => s.lineTo(...p));
  s.closePath();
  return s;
}

const DOOR_X = {
  front: { front: 0.62, back: -0.38 },
  rear: { front: -0.38, back: -1.42 },
};

function doorOutline(kind) {
  const { front, back } = DOOR_X[kind];
  const top = (x) => {
    if (x > 0.40) return 1.04 + ((0.95 - x) / 0.55) * 0.58;
    return 1.62;
  };
  const pts = [[front, 0.36], [front, top(front) - 0.02]];
  if (front > 0.40) pts.push([0.40, 1.60]);
  pts.push([back, 1.60], [back, 0.36]);
  return pts;
}

function windowOutline(kind) {
  const { front, back } = DOOR_X[kind];
  const lowerY = 1.02;
  const fx = front - 0.07;
  const topY = (x) => (x > 0.40 ? 1.04 + ((0.95 - x) / 0.55) * 0.58 - 0.06 : 1.56);
  const pts = [[fx, lowerY], [fx, topY(fx)]];
  if (fx > 0.42) pts.push([0.43, 1.56]);
  pts.push([back + 0.07, 1.56], [back + 0.07, lowerY]);
  return pts;
}

function makeDoor(kind, side, mat) {
  const sign = side === 'left' ? -1 : 1;
  const hingeX = DOOR_X[kind].front;
  const pivot = new THREE.Group();
  pivot.position.set(hingeX, 0, sign * (HALF_W + 0.012));

  const outline = doorOutline(kind).map(([x, y]) => [x - hingeX, y]);
  const panel = new THREE.Mesh(
    new THREE.ExtrudeGeometry(polyShape(outline), { depth: 0.045, bevelEnabled: false }),
    mat,
  );
  if (sign < 0) panel.position.z = -0.045;
  pivot.add(panel);

  const win = windowOutline(kind).map(([x, y]) => [x - hingeX, y]);
  const glass = new THREE.Mesh(
    new THREE.ShapeGeometry(polyShape(win)),
    new THREE.MeshStandardMaterial({ color: GLASS, roughness: 0.1, metalness: 0.6 }),
  );
  glass.position.z = sign > 0 ? 0.047 : -0.047;
  glass.rotation.y = sign > 0 ? 0 : Math.PI;
  pivot.add(glass);

  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.035, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x0f1114, roughness: 0.6 }),
  );
  handle.position.set(-0.12, 1.0, sign > 0 ? 0.06 : -0.06);
  pivot.add(handle);

  return { pivot, sign, maxAngle: THREE.MathUtils.degToRad(58) };
}

function makeWheel() {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.40, 0.40, 0.3, 40),
    new THREE.MeshStandardMaterial({ color: 0x121315, roughness: 0.95 }),
  );
  tire.rotation.x = Math.PI / 2;
  g.add(tire);
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.32, 24),
    new THREE.MeshStandardMaterial({ color: 0xb9bec6, roughness: 0.3, metalness: 0.8 }),
  );
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.34, 16),
    new THREE.MeshStandardMaterial({ color: 0x2a2d31 }),
  );
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  return g;
}

const FACTORY_CREAM = 0xe8e2d2;

function createStandIn({ color = FACTORY_CREAM } = {}) {
  const root = new THREE.Group();
  const mat = bodyMaterial(color);

  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sideProfile(), {
      depth: HALF_W * 2,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 3,
    }),
    mat,
  );
  body.position.z = -HALF_W;
  root.add(body);

  const interiorMat = new THREE.MeshBasicMaterial({ color: INTERIOR });
  const slope = new THREE.Vector3(-0.55, 0.58, 0).normalize();
  const xAxis = new THREE.Vector3(0, 0, 1);
  const zAxis = new THREE.Vector3().crossVectors(xAxis, slope).normalize();
  const windshield = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, Math.hypot(0.55, 0.58) - 0.14),
    new THREE.MeshStandardMaterial({ color: GLASS, roughness: 0.1, metalness: 0.6, side: THREE.DoubleSide }),
  );
  windshield.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, slope, zAxis));
  windshield.position.set(0.675 + zAxis.x * 0.04, 1.33 + zAxis.y * 0.04, 0);
  root.add(windshield);

  const parts = { doors: {}, hood: null, liftgate: null };

  for (const [side, front, rear] of [['left', 'fl', 'rl'], ['right', 'fr', 'rr']]) {
    const sign = side === 'left' ? -1 : 1;
    for (const [kind, key] of [['front', front], ['rear', rear]]) {
      const { front: fx, back: bx } = DOOR_X[kind];
      const hole = new THREE.Mesh(new THREE.PlaneGeometry(fx - bx - 0.04, 1.18), interiorMat);
      hole.position.set((fx + bx) / 2, 0.96, sign * (HALF_W + 0.036));
      if (sign < 0) hole.rotation.y = Math.PI;
      root.add(hole);

      const door = makeDoor(kind, side, mat);
      root.add(door.pivot);
      parts.doors[key] = door;
    }
  }

  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0.95, 1.03, 0);
  const hoodGeo = new THREE.BoxGeometry(1.32, 0.05, HALF_W * 2 - 0.06);
  hoodGeo.translate(0.66, 0.025, 0);
  const hood = new THREE.Mesh(hoodGeo, mat);
  hoodPivot.add(hood);
  root.add(hoodPivot);
  parts.hood = { pivot: hoodPivot, maxAngle: THREE.MathUtils.degToRad(52) };

  const lgPivot = new THREE.Group();
  lgPivot.position.set(-2.22, 1.60, 0);
  const lgGeo = new THREE.BoxGeometry(0.05, 0.85, HALF_W * 2 - 0.06);
  lgGeo.translate(0, -0.425, 0);
  const lg = new THREE.Mesh(lgGeo, mat);
  lgPivot.add(lg);
  const lgGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF_W * 2 - 0.3, 0.5),
    new THREE.MeshStandardMaterial({ color: GLASS, roughness: 0.1, metalness: 0.6, side: THREE.DoubleSide }),
  );
  lgGlass.rotation.y = -Math.PI / 2;
  lgGlass.position.set(-0.03, -0.32, 0);
  lgPivot.add(lgGlass);
  root.add(lgPivot);
  parts.liftgate = { pivot: lgPivot, maxAngle: THREE.MathUtils.degToRad(72) };

  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.2, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.7 }),
  );
  grille.position.set(2.30, 0.78, 0);
  root.add(grille);

  const lampMat = new THREE.MeshStandardMaterial({ color: 0xf5f1da, emissive: 0x000000, roughness: 0.2 });
  const lamps = [];
  for (const z of [-0.68, 0.68]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.2), lampMat);
    lamp.position.set(2.30, 0.78, z);
    root.add(lamp);
    lamps.push(lamp);
  }
  const bumper = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.16, HALF_W * 2 + 0.05),
    new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.8 }),
  );
  bumper.position.set(2.28, 0.46, 0);
  root.add(bumper);
  const rbumper = bumper.clone();
  rbumper.position.set(-2.26, 0.46, 0);
  root.add(rbumper);

  const railMat = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.6 });
  for (const z of [-0.62, 0.62]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.035, 0.04), railMat);
    rail.position.set(-0.75, 1.70, z);
    root.add(rail);
  }
  for (const x of [-1.6, -0.75, 0.1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 1.28), railMat);
    bar.position.set(x, 1.70, 0);
    root.add(bar);
  }

  const wheelX = [1.38, -1.31];
  for (const x of wheelX) {
    for (const z of [-0.80, 0.80]) {
      const w = makeWheel();
      w.position.set(x, 0.40, z);
      root.add(w);
      const arch = new THREE.Mesh(
        new THREE.CircleGeometry(0.47, 40),
        new THREE.MeshBasicMaterial({ color: 0x08090b }),
      );
      arch.position.set(x, 0.40, z > 0 ? HALF_W + 0.04 : -HALF_W - 0.04);
      if (z < 0) arch.rotation.y = Math.PI;
      root.add(arch);
    }
  }

  const anchors = {
    fl: new THREE.Vector3(0.1, 1.75, -1.55),
    fr: new THREE.Vector3(0.1, 1.75, 1.55),
    rl: new THREE.Vector3(-0.9, 1.75, -1.55),
    rr: new THREE.Vector3(-0.9, 1.75, 1.55),
    hood: new THREE.Vector3(1.7, 1.8, 0),
    liftgate: new THREE.Vector3(-2.6, 2.3, 0),
    lock: new THREE.Vector3(0, 2.15, 0),
  };

  const target = {};
  const current = {};
  const keys = [...Object.keys(parts.doors), 'hood', 'liftgate'];
  keys.forEach((k) => { target[k] = 0; current[k] = 0; });

  function setState(state) {
    for (const k of keys) target[k] = state.doors[k] ? 1 : 0;
    const on = state.lights.head || state.lights.high;
    lampMat.emissive.setHex(on ? 0xffe9a0 : 0x000000);
    lampMat.emissiveIntensity = state.lights.high ? 1.6 : 0.9;
  }

  function update(dt) {
    const k = 1 - Math.exp(-dt * 7);
    for (const key of keys) {
      current[key] += (target[key] - current[key]) * k;
      const v = current[key];
      if (parts.doors[key]) {
        const d = parts.doors[key];
        d.pivot.rotation.y = d.sign * d.maxAngle * v;
      } else if (key === 'hood') {
        parts.hood.pivot.rotation.z = parts.hood.maxAngle * v;
      } else if (key === 'liftgate') {
        parts.liftgate.pivot.rotation.z = -parts.liftgate.maxAngle * v;
      }
    }
  }

  return { root, anchors, setState, update };
}

export function resolveBodyColor(params) {
  const raw = params.get('color');
  if (raw) {
    const hex = raw.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{6}$/.test(hex)) return Number.parseInt(hex, 16);
  }
  return FACTORY_CREAM;
}

function solid(material) {
  material.transparent = false;
  material.opacity = 1;
  material.depthWrite = true;
  material.depthTest = true;
  material.side = THREE.FrontSide;
  material.alphaTest = 0;
  return material;
}

function paintMaterial(color) {
  return solid(new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.26,
    metalness: 0.02,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.85,
  }));
}

function claddingMaterial() {
  return solid(new THREE.MeshStandardMaterial({ color: 0x4e545a, roughness: 0.78, metalness: 0.04, envMapIntensity: 0.25 }));
}

function trimMaterial() {
  return solid(new THREE.MeshStandardMaterial({ color: 0x121416, roughness: 0.42, metalness: 0.35, envMapIntensity: 0.4 }));
}

function tireMaterial() {
  return solid(new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.95, metalness: 0, envMapIntensity: 0.15 }));
}

function rimMaterial() {
  return solid(new THREE.MeshStandardMaterial({ color: 0x2a2e32, roughness: 0.38, metalness: 0.7, envMapIntensity: 0.55 }));
}

function highlightMaterial() {
  return new THREE.MeshBasicMaterial({
    color: 0xe0a100,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
}

function disposeTree(object) {
  const materials = new Set();
  object.traverse((node) => {
    if (node.geometry) node.geometry.dispose();
    const mat = node.material;
    if (!mat) return;
    (Array.isArray(mat) ? mat : [mat]).forEach((m) => materials.add(m));
  });
  materials.forEach((m) => m.dispose());
}

// Doors, hood and liftgate are molded into `body`, so open and ajar states
// are highlights sitting just off the shell rather than separate parts.
function addHighlights(model) {
  const panels = {};
  const mark = (key, mesh, anchor) => {
    model.add(mesh);
    const pin = new THREE.Object3D();
    pin.position.copy(anchor);
    model.add(pin);
    panels[key] = { mesh, pin };
  };
  const door = (w, h) => new THREE.PlaneGeometry(w, h);
  const side = new THREE.Euler(0, Math.PI / 2, 0);
  mark('fl', placed(door(1.85, 2.25), new THREE.Vector3(-2.7, 2.72, 3.15), side), new THREE.Vector3(-3.4, 4.5, 3.15));
  mark('fr', placed(door(1.85, 2.25), new THREE.Vector3(2.7, 2.72, 3.15), side), new THREE.Vector3(3.4, 4.5, 3.15));
  mark('rl', placed(door(1.75, 2.2), new THREE.Vector3(-2.7, 2.72, -0.75), side), new THREE.Vector3(-3.4, 4.5, -0.75));
  mark('rr', placed(door(1.75, 2.2), new THREE.Vector3(2.7, 2.72, -0.75), side), new THREE.Vector3(3.4, 4.5, -0.75));
  mark('hood', placed(new THREE.BoxGeometry(2.9, 0.16, 2.3), new THREE.Vector3(0, 3.22, 4.35), new THREE.Euler(0, 0, 0)), new THREE.Vector3(0, 4.05, 4.6));
  mark('liftgate', placed(new THREE.BoxGeometry(3.3, 2.35, 0.18), new THREE.Vector3(0, 3.15, -5.82), new THREE.Euler(0, 0, 0)), new THREE.Vector3(0, 4.7, -6.2));

  const lampMat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, emissive: 0x000000, roughness: 0.25 });
  for (const x of [-1.55, 1.55]) {
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.4, 18), lampMat);
    lamp.position.set(x, 2.22, 6.02);
    model.add(lamp);
  }
  const fogMat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, emissive: 0x000000, roughness: 0.3 });
  for (const x of [-1.95, 1.95]) {
    const fog = new THREE.Mesh(new THREE.CircleGeometry(0.18, 14), fogMat);
    fog.position.set(x, 1.35, 5.88);
    model.add(fog);
  }
  return { panels, lampMat, fogMat };
}

function placed(geo, position, rotation) {
  const mesh = new THREE.Mesh(geo, highlightMaterial());
  mesh.position.copy(position);
  mesh.rotation.copy(rotation);
  mesh.visible = false;
  mesh.renderOrder = 2;
  return mesh;
}

function fitModel(model) {
  const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
  const length = Math.max(size.z, 0.001);
  model.scale.setScalar(4.5 / length);
  model.rotation.y = Math.PI / 2;
}

const prepared = new WeakMap();

// STL shells come in with random winding and no normals. Point every face
// outward, then smooth only across edges shallower than the crease so panel
// gaps stay sharp and the body does not look faceted or glassy.
function prepareMesh(geometry, creaseDeg = 38) {
  const key = creaseDeg;
  let byAngle = prepared.get(geometry);
  if (!byAngle) { byAngle = new Map(); prepared.set(geometry, byAngle); }
  const cached = byAngle.get(key);
  if (cached) return cached;
  const CREASE = Math.cos(THREE.MathUtils.degToRad(creaseDeg));
  const pos = geometry.attributes.position;
  const index = geometry.index;
  const triCount = index ? index.count / 3 : pos.count / 3;
  const vertCount = pos.count;
  const triAt = (t, k) => (index ? index.getX(t * 3 + k) : t * 3 + k);
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < vertCount; i++) { cx += pos.getX(i); cy += pos.getY(i); cz += pos.getZ(i); }
  cx /= vertCount; cy /= vertCount; cz /= vertCount;
  const faceN = new Float32Array(triCount * 3);
  const flip = new Uint8Array(triCount);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  const mid = new THREE.Vector3();
  for (let t = 0; t < triCount; t++) {
    a.fromBufferAttribute(pos, triAt(t, 0));
    b.fromBufferAttribute(pos, triAt(t, 1));
    c.fromBufferAttribute(pos, triAt(t, 2));
    n.subVectors(b, a).cross(c.clone().sub(a));
    if (n.lengthSq() > 1e-12) n.normalize();
    mid.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    if (n.dot(mid.set(mid.x - cx, mid.y - cy, mid.z - cz)) < 0) {
      flip[t] = 1;
      n.negate();
    }
    faceN[t * 3] = n.x; faceN[t * 3 + 1] = n.y; faceN[t * 3 + 2] = n.z;
  }
  const facesOf = Array.from({ length: vertCount }, () => []);
  for (let t = 0; t < triCount; t++) {
    facesOf[triAt(t, 0)].push(t);
    facesOf[triAt(t, 1)].push(t);
    facesOf[triAt(t, 2)].push(t);
  }
  const cornerN = new Float32Array(triCount * 9);
  const acc = new THREE.Vector3();
  const seed = new THREE.Vector3();
  const fn = new THREE.Vector3();
  for (let t = 0; t < triCount; t++) {
    seed.set(faceN[t * 3], faceN[t * 3 + 1], faceN[t * 3 + 2]);
    for (let k = 0; k < 3; k++) {
      acc.set(0, 0, 0);
      for (const f of facesOf[triAt(t, k)]) {
        fn.set(faceN[f * 3], faceN[f * 3 + 1], faceN[f * 3 + 2]);
        if (fn.dot(seed) >= CREASE) acc.add(fn);
      }
      if (acc.lengthSq() < 1e-10) acc.copy(seed);
      else acc.normalize();
      const o = (t * 3 + k) * 3;
      cornerN[o] = acc.x; cornerN[o + 1] = acc.y; cornerN[o + 2] = acc.z;
    }
  }
  const result = { pos, triAt, triCount, flip, cornerN };
  byAngle.set(key, result);
  return result;
}

function trianglesOf(geometry, pick, creaseDeg = 38) {
  const prep = prepareMesh(geometry, creaseDeg);
  const { pos, triAt, triCount, flip, cornerN } = prep;
  const positions = [];
  const normals = [];
  for (let t = 0; t < triCount; t++) {
    const verts = [0, 1, 2].map((k) => {
      const vi = triAt(t, k);
      return [pos.getX(vi), pos.getY(vi), pos.getZ(vi)];
    });
    const x = (verts[0][0] + verts[1][0] + verts[2][0]) / 3;
    const y = (verts[0][1] + verts[1][1] + verts[2][1]) / 3;
    const z = (verts[0][2] + verts[1][2] + verts[2][2]) / 3;
    if (!pick(x, y, z)) continue;
    const order = flip[t] ? [0, 2, 1] : [0, 1, 2];
    for (const k of order) {
      positions.push(verts[k][0], verts[k][1], verts[k][2]);
      const o = (t * 3 + k) * 3;
      normals.push(cornerN[o], cornerN[o + 1], cornerN[o + 2]);
    }
  }
  if (!positions.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return geo;
}

function replaceWithParts(mesh, parts) {
  const parent = mesh.parent;
  parent.remove(mesh);
  mesh.geometry.dispose();
  if (mesh.material && mesh.material.dispose) mesh.material.dispose();
  for (const [name, geo, material] of parts) {
    if (!geo) continue;
    const part = new THREE.Mesh(geo, material);
    part.name = name;
    parent.add(part);
  }
}

function splitBody(mesh, paint, cladding, trim) {
  const box = new THREE.Box3().setFromObject(mesh);
  const span = box.max.y - box.min.y;
  // Gray stays under the doors: rockers, bumper faces, and the flare lip.
  const rocker = box.min.y + span * 0.125;
  const bumperTop = box.min.y + span * 0.30;
  const wheels = [];
  mesh.parent.traverse((node) => {
    if (node.isMesh && /^wheel_/.test(node.name)) {
      const b = new THREE.Box3().setFromObject(node);
      const r = Math.max(b.max.y - b.min.y, b.max.z - b.min.z) / 2;
      wheels.push({ x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2, z: (b.min.z + b.max.z) / 2, r });
    }
  });
  const flare = (x, y, z) => wheels.some((w) => {
    const d = Math.hypot(x - w.x, z - w.z);
    return d > w.r * 0.82 && d < w.r * 1.18 && y < w.y + w.r * 0.72 && y > w.y - w.r * 0.15;
  });
  const isBumper = (y, z) => Math.abs(z) > box.max.z - 0.9 && y < bumperTop;
  const isTrim = (x, y, z) => z > box.max.z - 0.7 && y > rocker && y < rocker + span * 0.22 && Math.abs(x) < 0.95;
  const isClad = (x, y, z) => !isTrim(x, y, z) && (y < rocker || isBumper(y, z) || flare(x, y, z));
  const paintGeo = trianglesOf(mesh.geometry, (x, y, z) => !isTrim(x, y, z) && !isClad(x, y, z));
  const cladGeo = trianglesOf(mesh.geometry, isClad);
  const trimGeo = trianglesOf(mesh.geometry, isTrim);
  replaceWithParts(mesh, [['body', paintGeo, paint], ['cladding', cladGeo, cladding], ['trim', trimGeo, trim]]);
  return box;
}

function splitWheel(mesh, tire, rim) {
  const box = new THREE.Box3().setFromObject(mesh);
  const cy = (box.min.y + box.max.y) / 2;
  const cz = (box.min.z + box.max.z) / 2;
  const radius = Math.max(box.max.y - box.min.y, box.max.z - box.min.z) / 2;
  const tireR = radius * 0.68;
  const rimGeo = trianglesOf(mesh.geometry, (x, y, z) => Math.hypot(y - cy, z - cz) < tireR, 82);
  const tireGeo = trianglesOf(mesh.geometry, (x, y, z) => Math.hypot(y - cy, z - cz) >= tireR, 82);
  replaceWithParts(mesh, [[mesh.name, tireGeo, tire], [`${mesh.name}_rim`, rimGeo, rim]]);
}

function addBullBar(model, bodyBox) {
  const metal = solid(new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.38, metalness: 0.62, envMapIntensity: 0.45 }));
  const z = bodyBox.max.z + 0.18;
  const y0 = bodyBox.min.y;
  const span = bodyBox.max.y - bodyBox.min.y;
  const bar = new THREE.Group();
  bar.name = 'bullbar';
  const tube = (len, radius, position, rotation) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 14), metal);
    mesh.position.copy(position);
    if (rotation) mesh.rotation.copy(rotation);
    bar.add(mesh);
  };
  const alongX = new THREE.Euler(0, 0, Math.PI / 2);
  tube(3.5, 0.085, new THREE.Vector3(0, y0 + span * 0.3, z), alongX);
  tube(2.7, 0.065, new THREE.Vector3(0, y0 + span * 0.14, z - 0.02), alongX);
  for (const x of [-1.2, 1.2]) {
    tube(0.78, 0.06, new THREE.Vector3(x, y0 + span * 0.22, z - 0.01));
  }
  for (const x of [-1.7, 1.7]) {
    tube(0.55, 0.055, new THREE.Vector3(x, y0 + span * 0.2, z - 0.08), new THREE.Euler(0.55, 0, 0));
  }
  model.add(bar);
}

function addGrille(model, bodyBox) {
  const black = solid(new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.46, metalness: 0.35, envMapIntensity: 0.35 }));
  const span = bodyBox.max.y - bodyBox.min.y;
  const y = bodyBox.min.y + span * 0.48;
  const z = bodyBox.max.z + 0.08;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.62, 0.05), black);
  plate.position.set(0, y, z);
  model.add(plate);
  for (let i = 0; i < 7; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.06), black);
    slot.position.set(-0.48 + i * 0.16, y, z + 0.02);
    model.add(slot);
  }
}

async function loadScannedJeep({ color }) {
  const gltf = await new GLTFLoader().loadAsync(modelUrl);
  const model = gltf.scene;
  const paint = paintMaterial(color);
  const cladding = claddingMaterial();
  const trim = trimMaterial();
  const tire = tireMaterial();
  const rim = rimMaterial();
  const meshes = [];
  model.traverse((node) => { if (node.isMesh) meshes.push(node); });
  let bodyBox = new THREE.Box3();
  for (const mesh of meshes) {
    const name = mesh.name || mesh.parent?.name || '';
    if (name === 'body') bodyBox = splitBody(mesh, paint, cladding, trim);
    else if (/^wheel_/.test(name)) splitWheel(mesh, tire, rim);
  }
  addBullBar(model, bodyBox);
  addGrille(model, bodyBox);
  const { panels, lampMat, fogMat } = addHighlights(model);
  fitModel(model);

  const keys = ['fl', 'fr', 'rl', 'rr', 'hood', 'liftgate'];
  const target = {};
  const current = {};
  keys.forEach((k) => { target[k] = 0; current[k] = 0; });
  const anchors = {};
  keys.concat('lock').forEach((k) => { anchors[k] = new THREE.Vector3(); });
  const lockPin = new THREE.Object3D();
  lockPin.position.set(0, 5.15, 0.2);
  model.add(lockPin);

  function setState(state) {
    for (const k of keys) target[k] = state.doors[k] ? 1 : 0;
    const on = state.lights.head || state.lights.high;
    lampMat.emissive.setHex(on ? 0xffe7a3 : 0x000000);
    lampMat.emissiveIntensity = state.lights.high ? 2.2 : on ? 1.25 : 0;
    lampMat.color.setHex(on ? 0xfff4d2 : 0x2a2c30);
    const fogOn = state.lights.fog;
    fogMat.emissive.setHex(fogOn ? 0xffe7a3 : 0x000000);
    fogMat.emissiveIntensity = fogOn ? 0.9 : 0;
    fogMat.color.setHex(fogOn ? 0xfff4d2 : 0x2a2c30);
  }

  function update(dt) {
    const k = 1 - Math.exp(-dt * 7);
    for (const key of keys) {
      current[key] += (target[key] - current[key]) * k;
      const v = current[key];
      const mesh = panels[key].mesh;
      mesh.visible = v > 0.03;
      mesh.material.opacity = 0.12 + 0.5 * v;
    }
    model.updateWorldMatrix(true, true);
    for (const key of keys) panels[key].pin.getWorldPosition(anchors[key]);
    lockPin.getWorldPosition(anchors.lock);
  }

  return { root: model, anchors, setState, update };
}

export function createJeep(options = {}) {
  const standin = createStandIn(options);
  const holder = new THREE.Group();
  holder.add(standin.root);
  let active = standin;
  const api = {
    root: holder,
    state: null,
    get anchors() { return active.anchors; },
    setState(state) {
      api.state = state;
      active.setState(state);
    },
    update(dt) { active.update(dt); },
  };

  loadScannedJeep(options).then((real) => {
    holder.remove(standin.root);
    disposeTree(standin.root);
    holder.add(real.root);
    active = real;
    if (api.state) real.setState(api.state);
  }).catch((err) => {
    console.warn('ZJ model failed to load; showing the stand-in.', err);
  });

  return api;
}
