#pragma once
#include "data.h"
// Parameter list, in a fixed order: saved projects depend on it, so only ever add at the end.
enum { P_ENG = 0, P_VOL, P_ENV, P_FXON = P_ENV + 4, P_FX = P_FXON + 7, P_SYN = P_FX + 28, P_COUNT = P_SYN + 36 };
// engine e, knob k is P_SYN + e * 4 + k: the first seven engines have four knobs, Vapor comes last and has eight
