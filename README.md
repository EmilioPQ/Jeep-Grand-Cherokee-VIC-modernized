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

## Touch

Touch is the main control on the 1920×480 bar. Tap the trip panel to go to the next page, or swipe left and right to change pages. The dots follow the page. Tap the sun or moon to cycle AUTO, day, and night. The menu button opens large tap targets for the trip pages, Language / Idioma, and Day/Night. Close that menu with the X or a tap outside it. It also closes after 8 seconds with no touch.

Physical buttons are an optional backup. They use the same actions as touch. A GPIO or Arduino bridge can call `window.dashInput.dispatch(action, value)` or send the action on the vehicle socket. The keyboard mappings below are only for development. The last page is kept in `localStorage` under `vic.tripPage`.

## Chromium kiosk on the Pi

Run Chromium fullscreen on the 1920×480 touch bar, for example:

```
chromium-browser --kiosk --noerrdialogs --disable-pinch --overscroll-history-navigation=0 --app='http://127.0.0.1:4173/?kiosk'
```

`--disable-pinch` stops pinch zoom. The page also sets `touch-action` and `user-scalable=no`. If the USB touch panel is not seen, check `libinput list-devices` or `xinput list`. If a tap lands in the wrong place, calibrate that device. With X11, `xinput_calibrator` can write a calibration matrix. To apply one by hand:

```
xinput set-prop "DEVICE NAME" "Coordinate Transformation Matrix" 1 0 0 0 1 0 0 0 1
```

If the picture is rotated, rotate the display and give the touch device the matching matrix so a tap on the glass matches the pixel under the finger. On Wayland, use the compositor's touch calibration or output transform for the same pairing. The bar is meant to stay landscape, 1920×480.

## Buttons

These actions are the shared path for touch, the optional button backup, and development keys.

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

On the same WebSocket as the vehicle snapshot, the optional button backup can send:

```json
{ "input": "next" }
{ "input": "brightness", "value": 0.6 }
```
