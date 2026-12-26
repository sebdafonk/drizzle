#pragma once
#include "data.h"
// Parameter list, in a fixed order: saved projects depend on it, so only ever add at the end.
enum { P_ENG = 0, P_VOL, P_ENV, P_FXON = P_ENV + 4, P_FX = P_FXON + 7, P_SYN = P_FX + 28, P_LFO = P_SYN + 36, P_COUNT = P_LFO + 56 };
// the wave of engine e starts at P_LFO + e * 7. Destination: 0 volume, 1 pitch, 2 to 9 a knob of the engine, 10 to 37 a knob of an effect
enum { L_ON, L_SYNC, L_KEY, L_RATE, L_AMT, L_SHAPE, L_DEST, NLFO, NDEST = 38 };
// engine e, knob k is P_SYN + e * 4 + k: the first seven engines have four knobs, Vapor comes last and has eight
