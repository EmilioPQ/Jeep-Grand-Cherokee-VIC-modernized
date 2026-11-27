# Jeep Grand Cherokee VIC

A Tesla-style vehicle information screen for a 1997 Jeep Grand Cherokee ZJ. A 3D Jeep sits in the middle of a bar display sized for the original VIC opening (about 217 × 86 mm). Open doors, the hood, and the liftgate swing open, and warning icons light up for headlights, fog lights, seatbelt, engine, coolant, oil, washer fluid, and brake lamps.

The screen currently runs on simulated data. Live values from the CCD bus and OBD-II are planned.

## Run it

Requires Node.js 18 or newer.

```
npm install
npm run dev
```

Open the address it prints, usually `http://localhost:5173`. The controls under the screen open doors and turn warnings on.

Add `?theme=dark` for a dark screen, or `?color=#2f4f3a` to change the paint. Live data can be sent as JSON over a WebSocket by opening the page with `?ws=ws://HOST:8765`. The fields are listed in `src/state.js`.
