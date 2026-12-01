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

const CLAY = 0xe4e4de;

function createStandIn({ color = CLAY } = {}) {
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

  const parts = { doors: {}, liftgate: null };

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

  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.05, HALF_W * 2 - 0.06),
    mat,
  );
  hood.position.set(1.61, 1.055, 0);
  root.add(hood);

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
    liftgate: new THREE.Vector3(-2.6, 2.3, 0),
    lock: new THREE.Vector3(0, 2.15, 0),
  };

  const target = {};
  const current = {};
  const keys = [...Object.keys(parts.doors), 'liftgate'];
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
  return CLAY;
}

// Driver side is +X and the nose is +Z. Door shells extend back from the
// front-edge hinge (local -Z); a negative Y rotation carries that shell
// outward on the driver side. The liftgate hinge is its top edge.
const DOOR_OPEN = THREE.MathUtils.degToRad(56);
const LIFT_OPEN = THREE.MathUtils.degToRad(66);
const DOOR_PARTS = [
  { key: 'fl', node: 'door_FL', swing: -1 },
  { key: 'fr', node: 'door_FR', swing: 1 },
  { key: 'rl', node: 'door_RL', swing: -1 },
  { key: 'rr', node: 'door_RR', swing: 1 },
];

function keepDoubleSided(name) {
  return name === 'glass' || name === 'interior' || name.startsWith('cabin_');
}

function eachMaterial(root, fn) {
  const seen = new Set();
  root.traverse((node) => {
    if (!node.isMesh || !node.material) return;
    const list = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of list) {
      if (!material || seen.has(material)) continue;
      seen.add(material);
      fn(material);
    }
  });
}

function prepareMaterials(root, color) {
  eachMaterial(root, (material) => {
    const name = material.name || '';
    if (name === 'glass') {
      material.transparent = true;
      material.depthWrite = false;
      material.side = THREE.FrontSide;
      return;
    }
    if (name === 'paint') material.color.setHex(color);
    if (keepDoubleSided(name)) return;
    material.side = THREE.FrontSide;
    material.transparent = false;
    material.opacity = 1;
    material.depthWrite = true;
  });
}

function findNode(root, name) {
  let hinge = null;
  let fallback = null;
  root.traverse((node) => {
    if (node.name !== name) return;
    fallback = fallback || node;
    if (node.position.lengthSq() > 1e-8) hinge = node;
  });
  return hinge || fallback;
}

function localBox(object) {
  object.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(object);
  return box.applyMatrix4(new THREE.Matrix4().copy(object.matrixWorld).invert());
}

function addPin(parent, position) {
  const pin = new THREE.Object3D();
  pin.position.copy(position);
  parent.add(pin);
  return pin;
}

function lampMaterials(root, names) {
  const materials = [];
  const seen = new Set();
  for (const name of names) {
    const node = findNode(root, name);
    if (!node) continue;
    node.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const list = Array.isArray(child.material) ? child.material : [child.material];
      for (const material of list) {
        if (!material || seen.has(material)) continue;
        seen.add(material);
        materials.push(material);
      }
    });
  }
  return materials;
}

function setGlow(materials, on, color, intensity) {
  for (const material of materials) {
    material.emissive.setHex(on ? color : 0x000000);
    material.emissiveIntensity = on ? intensity : 0;
  }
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

function fitModel(model) {
  const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
  const length = Math.max(size.z, 0.001);
  model.scale.setScalar(4.5 / length);
  model.rotation.y = Math.PI / 2;
}

async function loadPreparedJeep({ color }) {
  const gltf = await new GLTFLoader().loadAsync(modelUrl);
  const model = gltf.scene;
  prepareMaterials(model, color);

  const doors = {};
  const pins = {};
  for (const part of DOOR_PARTS) {
    const node = findNode(model, part.node);
    if (!node) throw new Error(`missing ${part.node}`);
    doors[part.key] = { node, swing: part.swing };
    const box = localBox(node);
    const x = part.swing < 0 ? box.max.x + 0.04 : box.min.x - 0.04;
    pins[part.key] = addPin(node, new THREE.Vector3(x, box.max.y + 0.06, box.min.z * 0.7));
  }

  const lift = findNode(model, 'liftgate');
  if (!lift) throw new Error('missing liftgate');
  const liftBox = localBox(lift);
  pins.liftgate = addPin(lift, new THREE.Vector3(0.42, liftBox.min.y * 0.62, liftBox.min.z - 0.04));

  const lockPin = addPin(findNode(model, 'body') || model, new THREE.Vector3(0, 1.84, 0.1));
  const headLamps = lampMaterials(model, ['headlight_L', 'headlight_R']);
  const fogLamps = lampMaterials(model, ['fog_L', 'fog_R']);
  const tailLamps = lampMaterials(model, ['taillight_L', 'taillight_R']);

  fitModel(model);

  const keys = [...DOOR_PARTS.map((part) => part.key), 'liftgate'];
  const target = {};
  const current = {};
  keys.forEach((key) => { target[key] = 0; current[key] = 0; });
  const anchors = {};
  keys.concat('lock').forEach((key) => { anchors[key] = new THREE.Vector3(); });

  function setState(state) {
    const doorState = state.doors || {};
    for (const key of keys) target[key] = doorState[key] ? 1 : 0;
    const lights = state.lights || {};
    const hasHead = Object.prototype.hasOwnProperty.call(lights, 'head')
      || Object.prototype.hasOwnProperty.call(lights, 'high');
    if (hasHead) {
      const on = !!(lights.head || lights.high);
      const high = !!lights.high;
      setGlow(headLamps, on, high ? 0xfff6df : 0xffe3a8, high ? 1.55 : 0.78);
      setGlow(tailLamps, on, 0xff3a22, 1.8);
    }
    if (Object.prototype.hasOwnProperty.call(lights, 'fog')) {
      setGlow(fogLamps, !!lights.fog, 0xffd36a, 0.95);
    }
  }

  function update(dt) {
    const ease = 1 - Math.exp(-dt * 7);
    for (const key of keys) {
      current[key] += (target[key] - current[key]) * ease;
      const amount = current[key];
      if (doors[key]) doors[key].node.rotation.y = doors[key].swing * DOOR_OPEN * amount;
      else lift.rotation.x = LIFT_OPEN * amount;
    }
    model.updateWorldMatrix(true, true);
    for (const key of keys) pins[key].getWorldPosition(anchors[key]);
    lockPin.getWorldPosition(anchors.lock);
  }

  update(0);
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

  api.ready = loadPreparedJeep(options).then((real) => {
    holder.remove(standin.root);
    disposeTree(standin.root);
    holder.add(real.root);
    active = real;
    if (api.state) real.setState(api.state);
    return true;
  }).catch((err) => {
    console.warn('ZJ model failed to load; showing the stand-in.', err);
    return false;
  });

  return api;
}
