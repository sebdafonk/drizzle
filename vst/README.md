# Drizzle VST3

Windows VST3 instrument with MIDI in, built from Drizzle's own audio core and drawings. GPL-3.0-only, like the rest (see `../LICENSE.txt`).

It has the eight engines, seven effects, one LFO per engine (synced to the tempo of the host), poly, mono, legato or unison voices with portamento and factory presets. The window has a dark and a light metal skin (Skin button, pictures in `../skin`). Not in it yet: tape, sequencers, scales and chords, OP-1 import, own samples.

## Build
From Linux, with `g++-mingw-w64-x86-64-posix`, Python 3 and Node:

```
git clone --recurse-submodules https://github.com/DISTRHO/DPF dpf
git -C dpf checkout 0d33000444d8a09268fc2c4c8360db81c732f293 && git -C dpf submodule update
sh build-windows.sh
```

On Windows, [w64devkit](https://github.com/skeeto/w64devkit) 2.12.1 builds it too: with its `bin` folder, Python and Node in the PATH, run the two `tools` lines of `build-windows.sh`, then `make -C dpf/dgl CC=gcc CXX=g++ AR=ar opengl` and `make CC=gcc CXX=g++ AR=ar WINDRES=windres DPF=dpf`, and copy `../manual/Drizzle-Manual.pdf` to `bin/Drizzle.vst3/Contents/Resources`.

The result is `bin/Drizzle.vst3`. Copy that folder to `C:\Program Files\Common Files\VST3`.

## Files
- `tools/extract.py` turns `../source.txt` into `src/core`; `tools/data.js` takes engines, presets, built-in sounds and `../scenes.js` into `src/data.*`. The build runs both, so changes to the web app follow.
- `src/engine.hpp`: MIDI, sample rate conversion, output. `src/Plugin.cpp`: parameters (only add new ones at the end, saved projects depend on the order). `src/UI.cpp`: window. `src/scenes.hpp`: runs the drawings.

Includes quickjs-ng d1593db5c1a9da7dd94911eaddfb91006b26fe42 (MIT) and the Familjen Grotesk font (OFL, `data/FONT-LICENSE.txt`). Effect cores: Bombest-Audio/op1-fx, unmodified.

The Manual key opens the PDF in `Contents/Resources` (copied from `../manual` by `build-windows.sh`), or the one on the site. The Donate key opens ko-fi.com/dafonk; its icon is `../donate.svg`, redrawn in `src/UI.cpp`.
