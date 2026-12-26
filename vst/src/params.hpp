#pragma once
#include "data.h"
// Parameter list, in a fixed order: saved projects depend on it, so only ever add at the end.
enum { P_ENG = 0, P_VOL, P_ENV, P_FXON = P_ENV + 4, P_FX = P_FXON + 7, P_SYN = P_FX + 28, P_LFO = P_SYN + 36, P_VOICE = P_LFO + 56, P_COUNT = P_VOICE + 28 };
// the wave of engine e starts at P_LFO + e * 7. Destination: 0 volume, 1 pitch, 2 to 9 a knob of the engine, 10 to 37 a knob of an effect
enum { L_ON, L_SYNC, L_KEY, L_RATE, L_AMT, L_SHAPE, L_DEST, NLFO, NDEST = 38 };
// how engine e shares its voices starts at P_VOICE + slot * 4. Drums always play together, so they have no slot
enum { V_PORT, V_DET, V_NUM, V_MODE, NVOICE };
static const char* const VMODE[4] = { "Poly", "Mono", "Legato", "Unison" }; static const float VDEF[NVOICE] = { 0, 30, 4, 0 };
static inline int vslot(int e) { return P_VOICE + (e > 5 ? e - 1 : e) * NVOICE; }
// engine e, knob k is P_SYN + e * 4 + k: the first seven engines have four knobs, Vapor comes last and has eight
