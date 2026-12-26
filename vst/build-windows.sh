#!/bin/sh
# Builds Drizzle.vst3 for 64-bit Windows from Linux (needs g++-mingw-w64-x86-64-posix and a checkout of DISTRHO/DPF in $DPF)
set -e
cd "$(dirname "$0")"
mkdir -p src/core
python3 tools/extract.py ../source.txt src/core && node tools/data.js ../app.js src
X="CC=x86_64-w64-mingw32-gcc-posix CXX=x86_64-w64-mingw32-g++-posix AR=x86_64-w64-mingw32-ar WINDRES=x86_64-w64-mingw32-windres"
make -C "${DPF:-dpf}/dgl" $X opengl -j"$(nproc)"
make $X DPF="${DPF:-dpf}" -j"$(nproc)"
mkdir -p bin/Drizzle.vst3/Contents/Resources && cp ../manual/*.pdf bin/Drizzle.vst3/Contents/Resources/
