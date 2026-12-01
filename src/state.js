// Vehicle snapshot consumed by the screen.
// A later local feed can replace the simulator by calling source.apply()
// with a partial object of this same shape. This module does not open a
// vehicle bus or a WebSocket server.

export const defaultState = {
  doors: { fl: false, fr: false, rl: false, rr: false, liftgate: false },
  locked: true,
  gear: 'P',
  driveMode: '2WD',
  transferCase: '2WD',
  lights: { head: false, fog: false, high: false },
  warnings: {
    seatbelt: false,
    engine: false,
    coolant: false,
    washer: false,
    brakeLamp: false,
    oil: false,
    service4wd: false,
    airbag: false,
    abs: false,
    brake: false,
    checkGauges: false,
    lowFuel: false,
    checkBattery: false,
    oilLevel: false,
    coolantLevel: false,
    coolantSensor: false,
    washerSensor: false,
    rearLamp: false,
    turnSignal: false,
  },
  fuelPct: 62,
  coolantF: 192,
  volts: 13.9,
  outsideF: 72,
  heading: 'NE',
  serviceMiles: 1240,
  range: 248,
  rpm: 0,
  speedMph: 0,
  avgMpg: 18.4,
  instMpg: 15.6,
  elapsedSec: 5025,
};

export const gears = ['P', 'R', 'N', 'D', '2', '1'];

export const doorLabels = {
  fl: 'Driver door',
  fr: 'Passenger door',
  rl: 'Rear left door',
  rr: 'Rear right door',
  liftgate: 'Liftgate',
};

const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

const WARNING_MESSAGES = [
  ['airbag', 'red', 'Airbag'],
  ['brake', 'red', 'Brake'],
  ['checkGauges', 'red', 'Check gauges'],
  ['seatbelt', 'red', 'Seat belt'],
  ['service4wd', 'yellow', 'Service 4WD'],
  ['engine', 'yellow', 'Check engine'],
  ['oil', 'yellow', 'Oil pressure'],
  ['oilLevel', 'yellow', 'Check oil level'],
  ['coolant', 'yellow', 'Coolant'],
  ['coolantLevel', 'yellow', 'Coolant level low'],
  ['checkBattery', 'yellow', 'Check battery'],
  ['lowFuel', 'yellow', 'Low fuel'],
  ['abs', 'yellow', 'ABS'],
  ['washer', 'amber', 'Washer level low'],
  ['washerSensor', 'amber', 'Washer sensor'],
  ['coolantSensor', 'amber', 'Coolant sensor'],
  ['brakeLamp', 'amber', 'Brake lamp'],
  ['rearLamp', 'amber', 'Rear lamp failure'],
  ['turnSignal', 'amber', 'Turn signal on'],
];

export const transferModes = [
  { id: '2WD', label: '2WD', color: 'green', name: '2WD' },
  { id: '4PT', label: '4PT', color: 'yellow', name: '4WD part-time' },
  { id: '4Hi', label: '4HI', color: 'green', name: '4WD high' },
  { id: 'N', label: 'N', color: 'yellow', name: 'Neutral' },
  { id: '4Lo', label: '4LO', color: 'yellow', name: '4Lo' },
];

export function mergeState(target, patch) {
  if (!patch || typeof patch !== 'object') return target;
  for (const [k, v] of Object.entries(patch)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object') {
      mergeState(target[k], v);
    } else {
      target[k] = v;
    }
  }
  return target;
}

export function formatHeading(state) {
  if (typeof state.heading === 'string' && state.heading.trim()) return state.heading.trim().toUpperCase();
  const deg = Number(state.headingDeg ?? state.heading);
  if (!Number.isFinite(deg)) return '—';
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return POINTS[idx];
}

export function formatTemp(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `${Math.round(n)}°F`;
}

export function formatMpg(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return n.toFixed(1);
}

export function formatMiles(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return Math.round(n).toLocaleString('en-US');
}

export function formatElapsed(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function selectMessages(state) {
  const messages = [];
  for (const [key, level, text] of WARNING_MESSAGES) {
    if (state.warnings[key]) messages.push({ level, text });
  }
  for (const [key, label] of Object.entries(doorLabels)) {
    if (state.doors[key]) messages.push({ level: 'amber', text: `${label} ajar` });
  }
  return messages;
}

export function selectService(state) {
  const miles = Number(state.serviceMiles);
  if (!Number.isFinite(miles) || miles <= 0) return { level: 'red', label: 'Service', value: 'Due', unit: '' };
  return { level: 'info', label: 'Service in', value: formatMiles(miles), unit: 'mi' };
}

function takeInput(message) {
  if (!message || typeof message !== 'object' || typeof message.input !== 'string') return null;
  return { action: message.input, value: message.value };
}

function connectLiveFeed(url, apply, onInput) {
  let retry = 0;
  let stopped = false;
  let socket;
  const open = () => {
    if (stopped) return;
    socket = new WebSocket(url);
    socket.onopen = () => { retry = 0; };
    socket.onmessage = (ev) => {
      try {
        const message = JSON.parse(ev.data);
        const press = takeInput(message);
        if (press) {
          onInput?.(press.action, press.value);
          const rest = { ...message };
          delete rest.input;
          delete rest.value;
          if (Object.keys(rest).length) apply(rest);
          return;
        }
        apply(message);
      } catch (e) {
        console.warn('bad vehicle message', e);
      }
    };
    socket.onclose = () => {
      if (!stopped) setTimeout(open, Math.min(5000, 500 * 2 ** retry++));
    };
  };
  open();
  return () => {
    stopped = true;
    if (socket) socket.close();
  };
}

// The screen only talks to this source. `apply` accepts a partial snapshot,
// which is the seam a future local WebSocket feed can write into.
// A message `{ "input": "next" }` or `{ "input": "brightness", "value": 0.4 }`
// is a button or slider event and is not stored on the vehicle.
export function createVehicleSource({ url, onInput } = {}) {
  const state = structuredClone(defaultState);
  const listeners = new Set();
  let elapsedBase = state.elapsedSec;
  let startedAt = Date.now();

  function emit() {
    for (const fn of listeners) fn(state);
  }

  function apply(patch) {
    if (!patch || typeof patch !== 'object') return;
    const previousGear = state.gear;
    mergeState(state, patch);
    if (!gears.includes(state.gear)) state.gear = gears.includes(previousGear) ? previousGear : 'P';
    if (Object.prototype.hasOwnProperty.call(patch, 'elapsedSec')) {
      elapsedBase = Number(state.elapsedSec) || 0;
      startedAt = Date.now();
    }
    emit();
  }

  const timer = setInterval(() => {
    state.elapsedSec = elapsedBase + (Date.now() - startedAt) / 1000;
    emit();
  }, 1000);

  const stopLive = url ? connectLiveFeed(url, apply, onInput) : () => {};

  return {
    state,
    apply,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    destroy() {
      clearInterval(timer);
      stopLive();
      listeners.clear();
    },
  };
}
