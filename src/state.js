export const defaultState = {
  doors: { fl: false, fr: false, rl: false, rr: false, hood: false, liftgate: false },
  locked: true,
  gear: 'P',
  driveMode: '2WD',
  lights: { head: false, fog: false, high: false },
  warnings: { seatbelt: false, engine: false, coolant: false, washer: false, brakeLamp: false, oil: false },
  fuelPct: 62,
  coolantF: 192,
  volts: 13.9,
  outsideF: 72,
  heading: 'NE',
  serviceMiles: 1240,
  range: 248,
  rpm: 0,
  speedMph: 0,
};

export const doorLabels = {
  fl: 'Driver door',
  fr: 'Passenger door',
  rl: 'Rear left door',
  rr: 'Rear right door',
  hood: 'Hood',
  liftgate: 'Liftgate',
};

export function mergeState(target, patch) {
  for (const [k, v] of Object.entries(patch)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object') {
      mergeState(target[k], v);
    } else {
      target[k] = v;
    }
  }
  return target;
}

export function connectLiveData(url, state, onChange) {
  let retry = 0;
  const open = () => {
    const ws = new WebSocket(url);
    ws.onopen = () => { retry = 0; };
    ws.onmessage = (ev) => {
      try {
        mergeState(state, JSON.parse(ev.data));
        onChange();
      } catch (e) {
        console.warn('bad vehicle message', e);
      }
    };
    ws.onclose = () => setTimeout(open, Math.min(5000, 500 * 2 ** retry++));
  };
  open();
}
