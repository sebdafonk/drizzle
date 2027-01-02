# Drizzle for PC

The whole web app in its own Windows window, plus MIDI in (notes, velocity, pitch bend, mod wheel, sustain pedal), ASIO drivers and recent projects. GPL-3.0-only, like the rest (see `../LICENSE.txt`).

```
npm install
npm run prepare-app
node tools/package.mjs win32
```

The program is in `dist/Drizzle-win32-x64`.

- `tools/prepare.js` copies the web app from the folder above into `app/` and adapts it: offline font, MIDI button, wording. It stops with an error if the web app changed in a place it adapts.
- `src/midi.js` is added at the end of `app.js`. `src/main.js` opens the window.
- `src/engine.js` plays through ASIO: it runs `worklet.js` in a process of its own, and the driver asks for each block. The driver access is [audify](https://github.com/almoghamdani/audify) (MIT, with RtAudio); `prepare.js` copies its compiled files into `native/`. `src/preload.js` lists all that the window may ask the program.
- The music is saved in `%APPDATA%\Drizzle`.
- `src/fire.js` drives an Akai Fire (pads, colours, knobs, screen): see [docs/akai-fire.md](docs/akai-fire.md).
- `src/sl.js` drives a Novation SL MK3 (pads, knobs, faders, screens): see [docs/sl-mk3.md](docs/sl-mk3.md). Both are under right-click > MAPPING.
