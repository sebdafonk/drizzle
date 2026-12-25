# Drizzle for PC

The whole web app in its own Windows window, plus MIDI in: notes, velocity, pitch bend, mod wheel, sustain pedal. GPL-3.0-only, like the rest (see `../LICENSE.txt`).

```
npm install
npm run prepare-app
node tools/package.mjs win32
```

The program is in `dist/Drizzle-win32-x64`.

- `tools/prepare.js` copies the web app from the folder above into `app/` and adapts it: offline font, MIDI button, wording. It stops with an error if the web app changed in a place it adapts.
- `src/midi.js` is added at the end of `app.js`. `src/main.js` opens the window.
- The music is saved in `%APPDATA%\Drizzle`.
