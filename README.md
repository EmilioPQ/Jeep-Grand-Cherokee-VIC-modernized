# Jeep Grand Cherokee VIC

A vehicle information screen for a 1997 Jeep Grand Cherokee ZJ, laid out for an 8.8-inch 1920×480 bar mounted horizontally in the VIC opening. The left side is the VIC: a 3D Jeep, open-door callouts, warning and service messages, and the lamp telltales. The right side is the overhead trip computer: compass, outside temperature, average and instant fuel economy, distance to empty, and elapsed time.

The screen runs on simulated data from `src/state.js`. That module is the snapshot a later local feed can fill by calling `source.apply(partial)` with the same fields, including `transferCase` (`2WD`, `4PT`, `4Hi`, `N`, `4Lo`). Live values from the CCD bus and OBD-II are not wired up.

## Run it

Requires Node.js 18 or newer.

```
npm install
npm run dev
```

Open the address it prints, usually `http://localhost:5173`. The controls under the screen open doors and turn warnings on.

Add `?theme=dark` for a dark screen, or `?color=#2f4f3a` to change the paint. On a 1920×480 display the stage fills the glass with no page scroll. Other window sizes scale that same stage to fit. `?kiosk` hides the simulated-data controls. `?ws=ws://HOST:8765` applies JSON messages of the same shape.
