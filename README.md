# Jeep Grand Cherokee VIC

A vehicle information screen for a 1997 Jeep Grand Cherokee ZJ, laid out for an 8.8-inch 1920×480 bar mounted horizontally in the VIC opening. The left side is the VIC: a 3D Jeep, open-door callouts, warning and service messages, and the lamp telltales. The right side is a smaller trip screen that shows one page at a time: compass and outside temperature, fuel economy, miles to empty, elapsed time, or a trip summary.

The screen runs on simulated data from `src/state.js`. That module is the snapshot a later local feed can fill by calling `source.apply(partial)` with the same fields, including `transferCase` (`2WD`, `4PT`, `4Hi`, `N`, `4Lo`). `gear` is only `P`, `R`, `N`, `D`, `2`, or `1`. Any other value, including `3`, is ignored. Live values from the CCD bus and OBD-II are not wired up.

## Run it

Requires Node.js 18 or newer.

```
npm install
npm run dev
```

Open the address it prints, usually `http://localhost:5173`. The controls under the screen open doors and turn warnings on.

Add `?theme=dark` for a dark screen, or `?color=#2f4f3a` to change the paint. On a 1920×480 display the stage fills the glass with no page scroll. Other window sizes scale that same stage to fit. `?kiosk` hides the simulated-data controls. `?ws=ws://HOST:8765` applies JSON messages of the same shape.

## Buttons

The trip screen is meant for physical buttons and a brightness slider. `src/input.js` turns those into logical actions. The keyboard below is only for testing. A GPIO or Arduino bridge should call `window.dashInput.dispatch(action, value)` or send the same action on the vehicle socket. The last page is kept in `localStorage` under `vic.tripPage`.

| Action | Keyboard | Effect |
| --- | --- | --- |
| `prev` | Left arrow | Previous trip page |
| `next` | Right arrow | Next trip page |
| `up` | Up arrow | Move the menu highlight up. Opens the menu if it is closed. |
| `down` | Down arrow | Move the menu highlight down. Opens the menu if it is closed. |
| `select` | Enter | Show the highlighted page and close the menu |
| `menu` | Esc or Backspace | Open the menu, or close it without changing the page |
| `brightness` | `+` or `-` | Step the screen brightness. A slider sends a number from 0 to 1. |

```js
window.dashInput.dispatch('next')
window.dashInput.dispatch('menu')
window.dashInput.dispatch('brightness', 0.6)
```

On the same WebSocket as the vehicle snapshot:

```json
{ "input": "next" }
{ "input": "brightness", "value": 0.6 }
```
