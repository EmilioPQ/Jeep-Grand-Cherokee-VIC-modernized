import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createJeep, resolveBodyColor } from './jeep.js';
import { createDashInput } from './input.js';
import { getLanguage, initLanguage, setLanguage, t } from './i18n.js';
import {
  doorKeys,
  gears,
  transferModes,
  createVehicleSource,
  formatElapsed,
  formatHeading,
  formatMiles,
  formatMpg,
  formatTemp,
  selectMessages,
  selectService,
} from './state.js';

const STAGE_W = 1920;
const STAGE_H = 480;
const params = new URLSearchParams(location.search);
if (params.has('kiosk')) document.body.classList.add('kiosk');

const DAYNIGHT_KEY = 'vic.dayNight';
const DAYNIGHT_MODES = ['auto', 'day', 'night'];

function storedDayNight() {
  try {
    const value = localStorage.getItem(DAYNIGHT_KEY);
    if (DAYNIGHT_MODES.includes(value)) return value;
  } catch { /* private mode */ }
  return 'auto';
}

let dayNight = storedDayNight();

function setDayNight(mode) {
  if (!DAYNIGHT_MODES.includes(mode)) return;
  dayNight = mode;
  try { localStorage.setItem(DAYNIGHT_KEY, mode); } catch { /* private mode */ }
}

function cycleDayNight(value) {
  if (DAYNIGHT_MODES.includes(value)) setDayNight(value);
  else setDayNight(DAYNIGHT_MODES[(DAYNIGHT_MODES.indexOf(dayNight) + 1) % DAYNIGHT_MODES.length]);
}

function lightsOn(next) {
  return !!(next.lights && (next.lights.head || next.lights.high));
}

function isNight(next) {
  if (dayNight === 'night') return true;
  if (dayNight === 'day') return false;
  return lightsOn(next);
}

let dashInput;
const initialLanguage = initLanguage(params);
const source = createVehicleSource({
  url: params.get('ws') || '',
  onInput: (action, value) => dashInput?.dispatch(action, value),
});
const state = source.state;
state.language = initialLanguage;

const ICONS = {
  head: '<path d="M10 6c-4 0-6 3-6 6s2 6 6 6c2 0 3-1 3-3V9c0-2-1-3-3-3z"/><path d="M16 8h5M16 12h5M16 16h5"/>',
  fog: '<path d="M10 6c-4 0-6 3-6 6s2 6 6 6c2 0 3-1 3-3V9c0-2-1-3-3-3z"/><path d="M16 8l5 1M16 12l5 0M16 16l5-1"/>',
  seatbelt: '<circle cx="12" cy="5" r="2.2"/><path d="M8 21v-9a4 4 0 0 1 8 0v9"/><path d="M6 11l12 7"/>',
  engine: '<path d="M5 9h3l1-2h6l1 2h3v8H5z"/><path d="M2 12v3M22 12v3"/>',
  coolant: '<path d="M9 4h3v10a3.2 3.2 0 1 1-3 0z"/><path d="M15 8h5M15 12h5"/>',
  washer: '<path d="M3 17c2-7 16-7 18 0z"/><path d="M12 6c-1.5 2-2 3-2 4a2 2 0 0 0 4 0c0-1-.5-2-2-4z"/>',
  brakeLamp: '<circle cx="12" cy="12" r="4.5"/><path d="M12 10v3M12 15.2v.1"/><path d="M5 7a8 8 0 0 0 0 10M19 7a8 8 0 0 1 0 10"/>',
  oil: '<path d="M4 11h11l3-3h3l-3 5v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M8 8h4"/>',
  airbag: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="9.2" r="1.7"/><path d="M8.8 16.2c.7-2 1.8-3 3.2-3s2.5 1 3.2 3"/>',
  brake: '<circle cx="12" cy="12" r="8"/><path d="M12 8.2v4.6M12 15.6v.2"/>',
  checkGauges: '<path d="M5 16a7 7 0 1 1 14 0"/><path d="M12 13.2l3.2-3.2"/><path d="M7 18h10"/>',
  lowFuel: '<path d="M6 19V6h8v13"/><path d="M14 9h2.2L18 11.2V17h-4"/><path d="M7.5 19h6"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

const WARNING_ICONS = [
  ['head', (s) => s.lights.head || s.lights.high, (s) => (s.lights.high ? 'blue' : 'green')],
  ['fog', (s) => s.lights.fog, () => 'yellow'],
  ['seatbelt', (s) => s.warnings.seatbelt, () => 'red'],
  ['engine', (s) => s.warnings.engine, () => 'yellow'],
  ['coolant', (s) => s.warnings.coolant, () => 'yellow'],
  ['oil', (s) => s.warnings.oil, () => 'yellow'],
  ['checkGauges', (s) => s.warnings.checkGauges, () => 'red'],
  ['airbag', (s) => s.warnings.airbag, () => 'red'],
  ['abs', (s) => s.warnings.abs, () => 'yellow'],
  ['brake', (s) => s.warnings.brake, () => 'red'],
  ['lowFuel', (s) => s.warnings.lowFuel, () => 'yellow'],
  ['service4wd', (s) => s.warnings.service4wd, () => 'yellow'],
  ['washer', (s) => s.warnings.washer, () => 'amber'],
  ['brakeLamp', (s) => s.warnings.brakeLamp, () => 'amber'],
];
const TEXT_TELLTALES = { abs: 'ABS', service4wd: '4WD' };

const GEAR_COLOR = { P: 'red', R: 'green', N: 'yellow', D: 'green', 1: 'yellow', 2: 'yellow' };

const $ = (id) => document.getElementById(id);
const warningsEl = $('warnings');
const warningNodes = WARNING_ICONS.map(([name]) => {
  const d = document.createElement('div');
  d.className = 'wicon';
  d.innerHTML = TEXT_TELLTALES[name] ? `<b class="wtxt">${TEXT_TELLTALES[name]}</b>` : svg(name);
  warningsEl.appendChild(d);
  return d;
});
const gearsEl = $('gears');
const gearNodes = gears.map((g) => {
  const s = document.createElement('span');
  s.textContent = g;
  gearsEl.appendChild(s);
  return s;
});
const tcaseEl = $('tcase');
const tcaseNodes = transferModes.map((mode) => {
  const s = document.createElement('span');
  s.textContent = mode.label;
  s.title = t(`tcase.${mode.id}`);
  s.dataset.id = mode.id;
  tcaseEl.appendChild(s);
  return s;
});

const canvas = $('car');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
const homeOffset = new THREE.Vector3(4.7, 1.13, -4.93);
camera.position.copy(homeOffset);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0, 0);
controls.enableZoom = false;
controls.enablePan = false;
controls.enableDamping = true;
controls.minPolarAngle = THREE.MathUtils.degToRad(62);
controls.maxPolarAngle = THREE.MathUtils.degToRad(88);
controls.autoRotate = false;
controls.enableKeys = false;

scene.add(new THREE.HemisphereLight(0xffffff, 0xb8bcc4, 1.25));
const sun = new THREE.DirectionalLight(0xffffff, 1.9);
sun.position.set(4, 7, -5);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xdbe6ff, 0.6);
fill.position.set(-5, 3, 4);
scene.add(fill);

const jeep = createJeep({ color: resolveBodyColor(params) });
jeep.root.position.y = 0.02;
scene.add(jeep.root);

const shadow = new THREE.Mesh(
  new THREE.PlaneGeometry(7, 3.4),
  new THREE.MeshBasicMaterial({ map: radialTexture(), transparent: true, depthWrite: false }),
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = 0.005;
scene.add(shadow);

function radialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0, 'rgba(0,0,0,.42)');
  grad.addColorStop(0.55, 'rgba(0,0,0,.16)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

const frameCorner = new THREE.Vector3();

function modelCorners() {
  const corners = [];
  jeep.root.updateWorldMatrix(true, true);
  jeep.root.traverse((node) => {
    if (!node.isMesh || !node.geometry) return;
    const mats = Array.isArray(node.material) ? node.material : [node.material];
    if (mats.some((m) => m && m.transparent)) return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    const bb = node.geometry.boundingBox;
    for (const x of [bb.min.x, bb.max.x]) {
      for (const y of [bb.min.y, bb.max.y]) {
        for (const z of [bb.min.z, bb.max.z]) {
          corners.push(new THREE.Vector3(x, y, z).applyMatrix4(node.matrixWorld));
        }
      }
    }
  });
  return corners;
}

function frameJeep() {
  const corners = modelCorners();
  if (!corners.length) return;
  const center = new THREE.Vector3();
  for (const corner of corners) center.add(corner);
  center.multiplyScalar(1 / corners.length);
  const dir = homeOffset.clone().normalize();
  const insetX = 0.045;
  const insetTop = 0.07;
  const insetBottom = 0.09;
  const fits = (dist) => {
    camera.position.copy(center).addScaledVector(dir, dist);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    for (const corner of corners) {
      frameCorner.copy(corner).project(camera);
      if (frameCorner.z < -1 || frameCorner.z > 1) return false;
      if (frameCorner.x < -1 + insetX || frameCorner.x > 1 - insetX) return false;
      if (frameCorner.y < -1 + insetBottom || frameCorner.y > 1 - insetTop) return false;
    }
    return true;
  };
  const span = corners.reduce((m, c) => Math.max(m, c.distanceTo(center)), 0);
  let lo = 0.2;
  let hi = Math.max(span * 12, 2);
  if (!fits(hi)) return;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) hi = mid;
    else lo = mid;
  }
  fits(hi);
  controls.target.copy(center);
  controls.update();
}

function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  const stage = $('stage');
  const scale = stage.getBoundingClientRect().width / stage.offsetWidth || 1;
  const w = Math.max(1, r.width / scale);
  const h = Math.max(1, r.height / scale);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  frameJeep();
}

function isBarViewport() {
  if (params.has('kiosk') || document.body.classList.contains('kiosk')) return true;
  const w = window.innerWidth;
  const h = window.innerHeight;
  return h > 0 && w / h >= 3.5 && h <= 560;
}

function fitStage() {
  const bar = isBarViewport();
  document.documentElement.classList.toggle('bar', bar);
  const debug = $('debug');
  const debugH = bar ? 0 : debug.getBoundingClientRect().height;
  const pad = bar ? 0 : 16;
  const availW = window.innerWidth;
  const availH = Math.max(160, window.innerHeight - debugH - pad);
  const scale = Math.min(availW / STAGE_W, availH / STAGE_H);
  const fit = $('fit');
  fit.style.width = `${STAGE_W * scale}px`;
  fit.style.height = `${STAGE_H * scale}px`;
  $('stage').style.transform = `scale(${scale})`;
  controls.enabled = !bar;
  resize();
}
window.addEventListener('resize', fitStage);

const calloutsEl = $('callouts');
const calloutNodes = {};
for (const key of doorKeys) {
  const n = document.createElement('div');
  n.className = 'callout';
  n.style.display = 'none';
  n.innerHTML = '<div class="plate"><small></small><b></b></div><div class="stem"></div>';
  calloutsEl.appendChild(n);
  calloutNodes[key] = n;
}

const messagesEl = $('messages');
const MAX_MESSAGES = 5;

function renderMessages(list) {
  messagesEl.replaceChildren();
  if (!list.length) {
    const n = document.createElement('div');
    n.className = 'msg ok';
    n.textContent = t('none');
    messagesEl.appendChild(n);
    return;
  }
  for (const msg of list.slice(0, MAX_MESSAGES)) {
    const n = document.createElement('div');
    n.className = `msg ${msg.level}`;
    n.textContent = t(msg.key);
    messagesEl.appendChild(n);
  }
  if (list.length > MAX_MESSAGES) {
    const n = document.createElement('div');
    n.className = 'msg more';
    n.textContent = t('more', { n: list.length - MAX_MESSAGES });
    messagesEl.appendChild(n);
  }
}

function renderService(service) {
  const el = $('service');
  el.className = `service ${service.level}`;
  el.replaceChildren();
  const k = document.createElement('span');
  k.className = 'k';
  k.textContent = t(service.labelKey);
  const b = document.createElement('b');
  b.textContent = service.valueKey ? t(service.valueKey) : service.value;
  el.append(k, b);
  if (service.unitKey) {
    const u = document.createElement('span');
    u.className = 'u';
    u.textContent = t(service.unitKey);
    b.append(u);
  }
}

const TRIP_PAGES = [
  { id: 'compass' },
  { id: 'economy' },
  { id: 'range' },
  { id: 'elapsed' },
  { id: 'summary' },
];
const MENU_ITEMS = [
  ...TRIP_PAGES,
  { id: 'language', kind: 'language' },
  { id: 'daynight', kind: 'daynight' },
];
const TRIP_KEY = 'vic.tripPage';

function storedTripPage() {
  try {
    const id = localStorage.getItem(TRIP_KEY);
    const index = TRIP_PAGES.findIndex((page) => page.id === id);
    return index >= 0 ? index : 0;
  } catch {
    return 0;
  }
}

let tripPage = storedTripPage();
let tripMenu = false;
let tripCursor = tripPage;

function rememberTripPage() {
  try { localStorage.setItem(TRIP_KEY, TRIP_PAGES[tripPage].id); } catch { /* private mode */ }
}

function readout(value, label, alert) {
  const el = document.createElement('div');
  el.className = `readout${alert ? ' alert' : ''}`;
  const b = document.createElement('b');
  b.textContent = value;
  const s = document.createElement('span');
  s.textContent = label;
  el.append(b, s);
  return el;
}

function tripFields(next) {
  return {
    heading: formatHeading(next),
    temp: `${formatTemp(next.outsideF)}${t('unit.temp')}`,
    avg: formatMpg(next.avgMpg),
    inst: formatMpg(next.instMpg),
    range: formatMiles(next.range),
    rangeAlert: Number(next.range) < 40,
    elapsed: formatElapsed(next.elapsedSec),
  };
}

function fillTripPage(host, pageId, fields) {
  const page = document.createElement('div');
  if (pageId === 'compass') {
    page.className = 'trip-page dual';
    page.append(readout(fields.heading, t('trip.compass')), readout(fields.temp, t('trip.outside')));
  } else if (pageId === 'economy') {
    page.className = 'trip-page dual';
    page.append(readout(fields.avg, t('trip.avg')), readout(fields.inst, t('trip.instant')));
  } else if (pageId === 'range') {
    page.className = 'trip-page hero';
    page.append(readout(fields.range, t('trip.range'), fields.rangeAlert));
  } else if (pageId === 'elapsed') {
    page.className = 'trip-page hero';
    page.append(readout(fields.elapsed, t('trip.elapsed')));
  } else {
    page.className = 'trip-page summary';
    page.append(
      readout(fields.heading, t('trip.compass')),
      readout(fields.temp, t('trip.outside')),
      readout(fields.avg, t('trip.avg')),
      readout(fields.inst, t('trip.instantShort')),
      readout(fields.range, t('trip.toEmpty'), fields.rangeAlert),
      readout(fields.elapsed, t('trip.elapsed')),
    );
  }
  host.replaceChildren(page);
}

function menuItemLabel(item) {
  if (item.kind === 'language') return t('menu.language');
  if (item.kind === 'daynight') return t('menu.daynight');
  return t(`menu.${item.id}`);
}

function menuItemValue(item) {
  if (item.kind === 'language') return t(`lang.${getLanguage()}`);
  if (item.kind === 'daynight') return t(`daynight.${dayNight}`);
  return '';
}

function fillTripMenu(host) {
  const menu = document.createElement('div');
  menu.className = 'trip-menu';
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-label', t('aria.menu'));
  const k = document.createElement('div');
  k.className = 'k';
  k.textContent = t('menu.title');
  menu.append(k);
  MENU_ITEMS.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = `trip-item${index === tripCursor ? ' on' : ''}`;
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', index === tripCursor ? 'true' : 'false');
    const label = document.createElement('span');
    label.className = 'trip-item-label';
    label.textContent = menuItemLabel(item);
    row.append(label);
    const value = menuItemValue(item);
    if (value) {
      const extra = document.createElement('span');
      extra.className = 'trip-item-value';
      extra.textContent = value;
      row.append(extra);
    }
    menu.append(row);
  });
  host.replaceChildren(menu);
}

function renderTrip(next) {
  const host = $('tripView');
  const fields = tripFields(next);
  fillTripPage(host, TRIP_PAGES[tripPage].id, fields);
  const dots = $('tripDots');
  dots.replaceChildren();
  TRIP_PAGES.forEach((page, index) => {
    const dot = document.createElement('i');
    if (index === tripPage) dot.className = 'on';
    dot.title = t(`menu.${page.id}`);
    dots.append(dot);
  });
  $('trip').setAttribute('aria-label', menuItemLabel(TRIP_PAGES[tripPage]));
  syncMenuOverlay();
}

let menuIdleTimer = 0;
let menuWasOpen = false;

function bumpMenuIdle() {
  clearTimeout(menuIdleTimer);
  if (!tripMenu) return;
  menuIdleTimer = setTimeout(() => {
    if (tripMenu) dashInput.dispatch('menu');
  }, 8000);
}

function syncMenuOverlay() {
  const overlay = $('menuOverlay');
  overlay.hidden = !tripMenu;
  if (!tripMenu) {
    menuWasOpen = false;
    clearTimeout(menuIdleTimer);
    return;
  }
  $('menuTitle').textContent = t('menu.title');
  $('menuClose').setAttribute('aria-label', t('menu.close'));
  $('menuBtn').setAttribute('aria-label', t('aria.menuBtn'));
  const list = $('menuList');
  list.replaceChildren();
  MENU_ITEMS.forEach((item, index) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = `menu-row${index === tripCursor ? ' on' : ''}`;
    row.dataset.index = String(index);
    const label = document.createElement('b');
    label.textContent = menuItemLabel(item);
    row.append(label);
    const value = menuItemValue(item);
    if (value) {
      const extra = document.createElement('small');
      extra.textContent = value;
      row.append(extra);
    }
    list.append(row);
  });
  if (!menuWasOpen) {
    menuWasOpen = true;
    bumpMenuIdle();
  }
}

function onDashAction(action, value) {
  const pageCount = TRIP_PAGES.length;
  const menuCount = MENU_ITEMS.length;
  if (action === 'next' || action === 'prev') {
    const step = action === 'next' ? 1 : -1;
    tripPage = (tripPage + step + pageCount) % pageCount;
    tripCursor = tripPage;
    rememberTripPage();
  } else if (action === 'up' || action === 'down') {
    if (!tripMenu) {
      tripMenu = true;
      tripCursor = tripPage;
    }
    const step = action === 'down' ? 1 : -1;
    tripCursor = (tripCursor + step + menuCount) % menuCount;
  } else if (action === 'select') {
    if (!tripMenu) return;
    const item = MENU_ITEMS[tripCursor];
    if (item.kind === 'language') {
      source.apply({ language: state.language === 'es' ? 'en' : 'es' });
      return;
    }
    if (item.kind === 'daynight') {
      cycleDayNight();
      render(state);
      return;
    }
    tripPage = TRIP_PAGES.findIndex((page) => page.id === item.id);
    tripMenu = false;
    rememberTripPage();
  } else if (action === 'menu') {
    tripMenu = !tripMenu;
    tripCursor = tripPage;
  } else if (action === 'language') {
    const next = value === 'en' || value === 'es' ? value : (state.language === 'es' ? 'en' : 'es');
    source.apply({ language: next });
    return;
  } else if (action === 'daynight') {
    cycleDayNight(value);
  }
  render(state);
}

function applyBrightness(value) {
  const stage = $('stage');
  if (value >= 0.999) {
    stage.classList.remove('dim');
    stage.style.removeProperty('--screen-brightness');
    return;
  }
  stage.classList.add('dim');
  stage.style.setProperty('--screen-brightness', String(value));
}

function renderCallouts() {
  for (const key of doorKeys) {
    const plate = calloutNodes[key].querySelector('.plate');
    plate.querySelector('small').textContent = t('callout.open');
    plate.querySelector('b').textContent = t(`callout.${key}`);
  }
}

function renderDayNight(next) {
  const night = isNight(next);
  document.documentElement.classList.toggle('night', night);
  document.body.classList.toggle('night', night);
  document.documentElement.classList.toggle('dark', night);
  document.body.classList.toggle('dark', night);
  const el = $('daynight');
  const modeLabel = dayNight === 'auto' ? '' : t(`daynight.${dayNight}`);
  const autoLabel = dayNight === 'auto' ? t('daynight.auto') : '';
  el.replaceChildren();
  const icon = document.createElement('span');
  icon.className = 'daynight-icon';
  icon.innerHTML = night
    ? `<svg viewBox="0 0 24 24"><path fill="#FFD23F" d="M16.2 3.2a7.6 7.6 0 1 0 4.4 13.2A6.4 6.4 0 0 1 16.2 3.2z"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/></svg>`;
  el.append(icon);
  if (modeLabel) {
    const b = document.createElement('b');
    b.textContent = modeLabel;
    el.append(b);
  }
  if (autoLabel) {
    const small = document.createElement('small');
    small.textContent = autoLabel;
    el.append(small);
  }
  el.title = t('menu.daynight');
  el.setAttribute('aria-label', `${t('menu.daynight')}: ${t(`daynight.${dayNight}`)}`);
}

function renderChrome(next) {
  if (next.language !== getLanguage()) setLanguage(next.language);
  document.querySelector('.fuel-label').textContent = t('fuel');
  $('vic').setAttribute('aria-label', t('aria.vic'));
  $('tcase').setAttribute('aria-label', t('aria.tcase'));
  tcaseNodes.forEach((node) => {
    node.title = t(`tcase.${node.dataset.id}`);
  });
  renderCallouts();
  renderDayNight(next);
  updateClock();
}

function render(next) {
  renderChrome(next);
  gearNodes.forEach((n) => {
    const on = n.textContent === next.gear;
    const color = GEAR_COLOR[n.textContent] || '';
    n.className = on ? `on${color ? ` ${color}` : ''}` : '';
  });
  tcaseNodes.forEach((n) => {
    const mode = transferModes.find((m) => m.id === n.dataset.id);
    const on = mode.id === next.transferCase;
    n.className = on ? `on ${mode.color}` : '';
  });
  $('fuelFill').style.width = `${Math.max(0, Math.min(100, next.fuelPct))}%`;
  $('fuelPct').textContent = `${Math.round(next.fuelPct)}%`;
  document.querySelector('.fuel').classList.toggle('low', next.fuelPct < 12);
  $('lockState').innerHTML = svg(next.locked ? 'lock' : 'unlock');
  renderTrip(next);
  renderMessages(selectMessages(next));
  renderService(selectService(next));
  WARNING_ICONS.forEach(([, active, color], i) => {
    const on = active(next);
    warningNodes[i].className = `wicon${on ? ` on ${color(next)}` : ''}`;
  });
  jeep.setState(next);
}

function updateClock() {
  const d = new Date();
  const m = String(d.getMinutes()).padStart(2, '0');
  const h = d.getHours() % 12 || 12;
  $('clock').textContent = `${h}:${m} ${d.getHours() >= 12 ? t('clock.pm') : t('clock.am')}`;
}
setInterval(updateClock, 1000);
updateClock();

const tmp = new THREE.Vector3();
function updateCallouts() {
  const w = renderer.domElement.width / renderer.getPixelRatio();
  const h = renderer.domElement.height / renderer.getPixelRatio();
  for (const [key, node] of Object.entries(calloutNodes)) {
    const open = state.doors[key];
    node.style.display = open ? 'flex' : 'none';
    if (!open) continue;
    tmp.copy(jeep.anchors[key]).project(camera);
    const half = Math.max(70, node.offsetWidth / 2);
    const x = Math.min(w - half - 6, Math.max(half + 6, (tmp.x * 0.5 + 0.5) * w));
    const y = Math.min(h - 8, Math.max(node.offsetHeight + 4, (-tmp.y * 0.5 + 0.5) * h - 2));
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
  }
}

const clock = new THREE.Clock();
function tick() {
  const dt = Math.min(0.05, clock.getDelta());
  jeep.update(dt);
  controls.update();
  renderer.render(scene, camera);
  updateCallouts();
  requestAnimationFrame(tick);
}

function buildDebug() {
  const host = $('debugControls');
  const group = (title, items) => {
    const fs = document.createElement('fieldset');
    fs.innerHTML = `<legend>${title}</legend>`;
    items.forEach(([label, get, set]) => {
      const l = document.createElement('label');
      const i = document.createElement('input');
      i.type = 'checkbox';
      i.checked = get();
      i.addEventListener('change', () => { set(i.checked); render(state); });
      l.append(i, label);
      fs.appendChild(l);
    });
    host.appendChild(fs);
  };
  group('Doors', doorKeys.map((k) => [t(`callout.${k}`), () => state.doors[k], (v) => { state.doors[k] = v; }]));
  group('Lights', [['Headlights', () => state.lights.head, (v) => { state.lights.head = v; }], ['High beams', () => state.lights.high, (v) => { state.lights.high = v; }], ['Fog', () => state.lights.fog, (v) => { state.lights.fog = v; }]]);
  group('Warnings', Object.keys(state.warnings).map((k) => [k, () => state.warnings[k], (v) => { state.warnings[k] = v; }]));
  group('Vehicle', [['Locked', () => state.locked, (v) => { state.locked = v; }]]);

  const sel = (title, key, options) => {
    const fs = document.createElement('fieldset');
    fs.innerHTML = `<legend>${title}</legend>`;
    const s = document.createElement('select');
    options.forEach((o) => { const op = document.createElement('option'); op.textContent = o; s.appendChild(op); });
    s.value = state[key];
    s.addEventListener('change', () => { state[key] = s.value; render(state); });
    fs.appendChild(s);
    host.appendChild(fs);
  };
  sel('Gear', 'gear', gears);
  sel('Transfer case', 'transferCase', transferModes.map((m) => m.id));
}

dashInput = createDashInput((action, value) => {
  if (action === 'brightness') applyBrightness(value);
  else onDashAction(action, value);
});

function stageScale() {
  const stage = $('stage');
  return stage.getBoundingClientRect().width / stage.offsetWidth || 1;
}

function bindPress(el) {
  el.addEventListener('pointerdown', () => el.classList.add('pressed'));
  const clear = () => el.classList.remove('pressed');
  el.addEventListener('pointerup', clear);
  el.addEventListener('pointercancel', clear);
  el.addEventListener('pointerleave', clear);
}

function bindTap(el, onTap) {
  let start = null;
  bindPress(el);
  el.addEventListener('pointerdown', (event) => {
    if (event.button && event.button !== 0) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  el.addEventListener('pointerup', (event) => {
    if (!start || event.pointerId !== start.id) return;
    const scale = stageScale();
    const dx = (event.clientX - start.x) / scale;
    const dy = (event.clientY - start.y) / scale;
    start = null;
    if (Math.hypot(dx, dy) > 18) return;
    onTap(event);
  });
  el.addEventListener('pointercancel', () => { start = null; });
}

function bindTripPanel() {
  const trip = $('trip');
  let start = null;
  trip.addEventListener('pointerdown', (event) => {
    if (tripMenu) return;
    if (event.button && event.button !== 0) return;
    if (event.target.closest('#menuBtn')) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY };
    trip.classList.add('pressed');
    trip.setPointerCapture(event.pointerId);
  });
  const finish = (event) => {
    trip.classList.remove('pressed');
    if (!start || event.pointerId !== start.id) return;
    const scale = stageScale();
    const dx = (event.clientX - start.x) / scale;
    const dy = (event.clientY - start.y) / scale;
    start = null;
    if (tripMenu) return;
    if (Math.hypot(dx, dy) <= 18) {
      dashInput.dispatch('next');
      return;
    }
    if (Math.abs(dx) >= 56 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      dashInput.dispatch(dx < 0 ? 'next' : 'prev');
    }
  };
  trip.addEventListener('pointerup', finish);
  trip.addEventListener('pointercancel', () => {
    start = null;
    trip.classList.remove('pressed');
  });
}

function bindMenuOverlay() {
  const overlay = $('menuOverlay');
  overlay.addEventListener('pointerdown', () => bumpMenuIdle());
  overlay.addEventListener('pointerup', (event) => {
    if (event.target === overlay) dashInput.dispatch('menu');
  });
  $('menuClose').addEventListener('pointerup', (event) => {
    event.stopPropagation();
    dashInput.dispatch('menu');
  });
  let rowStart = null;
  $('menuList').addEventListener('pointerdown', (event) => {
    rowStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  $('menuList').addEventListener('pointerup', (event) => {
    const row = event.target.closest('.menu-row');
    if (!row || !rowStart || event.pointerId !== rowStart.id) return;
    const scale = stageScale();
    const moved = Math.hypot(event.clientX - rowStart.x, event.clientY - rowStart.y) / scale;
    rowStart = null;
    if (moved > 18) return;
    tripCursor = Number(row.dataset.index);
    dashInput.dispatch('select');
  });
  bindPress($('menuClose'));
  $('menuList').addEventListener('pointerdown', (event) => {
    const row = event.target.closest('.menu-row');
    if (row) row.classList.add('pressed');
  });
  $('menuList').addEventListener('pointerup', () => {
    $('menuList').querySelectorAll('.pressed').forEach((row) => row.classList.remove('pressed'));
  });
}

bindTap($('daynight'), () => dashInput.dispatch('daynight'));
bindTap($('menuBtn'), () => dashInput.dispatch('menu'));
bindTripPanel();
bindMenuOverlay();
document.addEventListener('contextmenu', (event) => event.preventDefault());
document.addEventListener('gesturestart', (event) => event.preventDefault());

window.dashInput = dashInput;
window.vic = {
  state,
  source,
  render: () => render(state),
  mergeState: (patch) => source.apply(patch),
  ready: jeep.ready,
  get tripPage() { return TRIP_PAGES[tripPage].id; },
  get tripMenu() { return tripMenu; },
  get tripCursor() { return MENU_ITEMS[tripCursor].id; },
  get dayNight() { return dayNight; },
  get language() { return getLanguage(); },
};

source.subscribe(() => render(state));
buildDebug();
render(state);
fitStage();
jeep.ready.then(() => frameJeep());
tick();
