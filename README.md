# Drizzle for Windows

The whole app in its own window, offline. No music software needed. Version 2026-12-27 f.

**[Download Drizzle-PC-Windows.7z](https://github.com/sebdafonk/drizzle/raw/downloads/Drizzle-PC-Windows.7z)** (101 MB)

1. Extract the file: right-click it and pick "Extract all" on a recent Windows 11, or use the free [7-Zip](https://www.7-zip.org/).
2. Run **Drizzle.exe** in the "Drizzle PC" folder.

The program is not signed. If Windows blocks it: "More info", then "Run anyway".

SHA-256: `c73c8aafc936c677df4612aafa1047d1cc75727c6fd96c9b466604d6409be41e`

## VST3 plugin

**[Download Drizzle-VST3-Windows.zip](https://github.com/sebdafonk/drizzle/raw/downloads/Drizzle-VST3-Windows.zip)** (6 MB), version 0.5.2

1. Unzip it, then copy the whole `Drizzle.vst3` folder to `C:\Program Files\Common Files\VST3`.
2. Rescan plugins in your music software.

SHA-256: `faba1c2eb958626612a48fb747255024559e970d2ab63ebc8dfaecd345436388`. Built from commit b8f3c37, folder `vst`.

GPL-3.0. Source: the [main branch](https://github.com/sebdafonk/drizzle/tree/main), commit b8f3c37, folder `pc`. Effects based on [op1-fx](https://github.com/Bombest-Audio/op1-fx) by Bombest.

## Test build with Akai Fire support

**[Download Drizzle-PC-Windows-AkaiFire.7z](https://github.com/sebdafonk/drizzle/raw/downloads/Drizzle-PC-Windows-AkaiFire.7z)** (98 MB), version 2027-01-01 b

Extract it and run **Drizzle.exe** in the "Drizzle PC" folder. Then: **MIDI** key, **Akai Fire: pads, keys and colours**. Right-click for **AKAI FIRE HELP**. It only keeps the English and French files of the web engine.

**Never run on Windows nor with an Akai Fire**: only tested on Linux with a simulated Fire. It saves in the same place as the other program (`%APPDATA%\Drizzle`): save your project first.

SHA-256: `8691ca64661b08317b58dd23ebff59ca539e45a2d1d8e245ee5ad23056c30149`. Built from commit 2c24e8c, branch `claude/akai-fire`, folder `pc`.
