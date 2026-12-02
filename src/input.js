// Logical controls for the physical buttons and brightness slider.
// The screen calls dispatch(). A future GPIO bridge can call the same
// function, or send { "input": "<action>", "value": <number> } on the
// vehicle WebSocket.

export const INPUT_ACTIONS = ['next', 'prev', 'up', 'down', 'select', 'menu', 'brightness', 'language', 'daynight'];

const STEP = 0.08;

function clamp01(n) {
  return Math.min(1, Math.max(0, n));
}

function keyAction(event) {
  switch (event.key) {
    case 'ArrowLeft': return { action: 'prev' };
    case 'ArrowRight': return { action: 'next' };
    case 'ArrowUp': return { action: 'up' };
    case 'ArrowDown': return { action: 'down' };
    case 'Enter': return { action: 'select' };
    case 'Escape':
    case 'Backspace': return { action: 'menu' };
    case '+':
    case '=': return { action: 'brightness', value: '+' };
    case '-':
    case '_': return { action: 'brightness', value: '-' };
    default: return null;
  }
}

function nextBrightness(current, value) {
  if (value === '+' || value === 'up') return clamp01(current + STEP);
  if (value === '-' || value === 'down') return clamp01(current - STEP);
  const n = Number(value);
  return Number.isFinite(n) ? clamp01(n) : current;
}

export function createDashInput(onAction) {
  let brightness = 1;

  function dispatch(action, value) {
    if (action === 'brightness') {
      brightness = nextBrightness(brightness, value);
      onAction('brightness', brightness);
      return;
    }
    if (!INPUT_ACTIONS.includes(action)) return;
    onAction(action, value);
  }

  function onKey(event) {
    const tag = event.target && event.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const mapped = keyAction(event);
    if (!mapped) return;
    event.preventDefault();
    dispatch(mapped.action, mapped.value);
  }

  window.addEventListener('keydown', onKey);

  return {
    dispatch,
    get brightness() { return brightness; },
    destroy() { window.removeEventListener('keydown', onKey); },
  };
}
