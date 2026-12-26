// Drizzle for Windows hosts. GPL-3.0-only.
#include "Plugin.hpp"
#include <xmmintrin.h>
START_NAMESPACE_DISTRHO

DrizzlePlugin::DrizzlePlugin() : Plugin(P_COUNT, 0, 0) {
    for (int i = 0; i < P_COUNT; i++) val[i] = def(i); // all values first: an effect reads its four knobs together
    for (int i = 0; i < P_COUNT; i++) apply(i);
    e.rate(getSampleRate());
}
float DrizzlePlugin::def(int i) {
    static const float ENVD[4] = { .02f, .6f, .7f, .4f };
    if (i == P_ENG) return 0; if (i == P_VOL) return 80; if (i < P_FXON) return ENVD[i - P_ENV] * 100; if (i < P_FX) return 0;
    if (i < P_SYN) return FXD[(i - P_FX) / 4].v[(i - P_FX) % 4] * 100;
    if (i >= P_VOICE) return VDEF[(i - P_VOICE) % NVOICE];
    if (i >= P_LFO) { static const float L[NLFO] = { 0, 1, 0, 45, 50, 0, 0 }; return L[(i - P_LFO) % NLFO]; }
    const int g = std::min(7, (i - P_SYN) / 4); return ENG[g].v[i - P_SYN - g * 4] * 100;
}
void DrizzlePlugin::initParameter(uint32_t i, Parameter& p) {
    static const char* EN[4] = { "Attack", "Decay", "Sustain", "Release" };
    p.hints = kParameterIsAutomatable; p.ranges.min = 0; p.ranges.max = 100; p.ranges.def = def(i); p.symbol = "p" + String(i);
    if (i == P_ENG) { p.name = "Engine"; p.hints |= kParameterIsInteger; p.ranges.max = 7; p.enumValues.count = 8; p.enumValues.restrictedMode = true; auto* v = new ParameterEnumerationValue[8]; for (int k = 0; k < 8; k++) { v[k].label = ENG[k].name; v[k].value = k; } p.enumValues.values = v; }
    else if (i == P_VOL) p.name = "Volume";
    else if (i < P_FXON) p.name = EN[i - P_ENV];
    else if (i < P_FX) { p.name = String(FXD[i - P_FXON].name) + " on"; p.hints |= kParameterIsBoolean | kParameterIsInteger; p.ranges.max = 1; }
    else if (i < P_SYN) p.name = String(FXD[(i - P_FX) / 4].name) + " " + FXD[(i - P_FX) / 4].d[(i - P_FX) % 4];
    else if (i >= P_VOICE) {
        static const char* VN[NVOICE] = { "portamento", "unison detune", "unison voices", "voice mode" }; const int s = (i - P_VOICE) / NVOICE, k = (i - P_VOICE) % NVOICE; p.name = String(ENG[s > 4 ? s + 1 : s].name) + " " + VN[k];
        if (k == V_NUM) { p.hints |= kParameterIsInteger; p.ranges.min = 2; p.ranges.max = 7; }
        if (k == V_MODE) { p.hints |= kParameterIsInteger; p.ranges.max = 3; p.enumValues.count = 4; p.enumValues.restrictedMode = true; auto* v = new ParameterEnumerationValue[4]; for (int j = 0; j < 4; j++) { v[j].value = j; v[j].label = VMODE[j]; } p.enumValues.values = v; }
    }
    else if (i >= P_LFO) {
        static const char* LN[NLFO] = { "on", "sync", "key", "speed", "amount", "shape", "destination" }; const int g = (i - P_LFO) / NLFO, k = (i - P_LFO) % NLFO; p.name = String(ENG[g].name) + " LFO " + LN[k];
        if (k <= L_KEY) { p.hints |= kParameterIsBoolean | kParameterIsInteger; p.ranges.max = 1; }
        else if (k >= L_SHAPE) { const int n = k == L_SHAPE ? NLSHAPE : NDEST; p.hints |= kParameterIsInteger; p.ranges.max = n - 1; p.enumValues.count = n; p.enumValues.restrictedMode = true; auto* v = new ParameterEnumerationValue[n];
            for (int j = 0; j < n; j++) { v[j].value = j; v[j].label = k == L_SHAPE ? String(LSHAPE[j]) : j == 0 ? String("Volume") : j == 1 ? String("Pitch") : j < 10 ? (j - 2 < ENG[g].n ? String(ENG[g].d[j - 2]) : String("None ") + String(j - 1)) : String(FXD[(j - 10) / 4].name) + " " + FXD[(j - 10) / 4].d[(j - 10) % 4]; } p.enumValues.values = v; }
    }
    else { const int g = std::min(7, ((int)i - P_SYN) / 4), k = (int)i - P_SYN - g * 4; p.name = String(ENG[g].name) + " " + ENG[g].d[k]; }
}
void DrizzlePlugin::apply(int i) {
    const float v = val[i] / 100;
    if (i == P_ENG) e.engine(std::max(0, std::min(7, (int)(val[i] + .5f)))); else if (i == P_VOL) e.volume(v); else if (i < P_FXON) e.env(i - P_ENV, v);
    else if (i < P_FX) e.fxOn(i - P_FXON, val[i] > .5f);
    else if (i < P_SYN) { const int x = (i - P_FX) / 4; float q[4]; for (int k = 0; k < 4; k++) q[k] = val[P_FX + x * 4 + k] / 100; e.fx(x, q); }
    else if (i >= P_VOICE) { const int s = (i - P_VOICE) / NVOICE; e.voice(s > 4 ? s + 1 : s, (i - P_VOICE) % NVOICE, val[i]); }
    else if (i >= P_LFO) e.lfo((i - P_LFO) / NLFO, (i - P_LFO) % NLFO, val[i]);
    else { const int g = std::min(7, (i - P_SYN) / 4); e.param(g, i - P_SYN - g * 4, v); }
}
void DrizzlePlugin::setParameterValue(uint32_t i, float v) { if (i < P_COUNT) { val[i] = v; dirty[i] = true; any = true; } }
void DrizzlePlugin::flush() { if (any.exchange(false)) for (int i = 0; i < P_COUNT; i++) if (dirty[i].exchange(false)) apply(i); }
void DrizzlePlugin::run(const float**, float** out, uint32_t frames, const MidiEvent* ev, uint32_t n) {
    const unsigned csr = _mm_getcsr(); _mm_setcsr(csr | 0x8040); // no denormals
    flush(); uint32_t at = 0; { const TimePosition& t = getTimePosition(); const auto& b = t.bbt; e.song(b.valid ? b.beatsPerMinute : 120, t.playing && b.valid, b.valid ? (b.bar - 1) * (double)b.beatsPerBar + b.beat - 1 + (b.ticksPerBeat > 0 ? b.tick / b.ticksPerBeat : 0) : 0); }
    for (uint32_t i = 0; i < n; i++) {
        const uint32_t f = std::min(ev[i].frame, frames); if (f > at) { e.render(out[0] + at, out[1] + at, f - at); at = f; }
        if (ev[i].size <= MidiEvent::kDataSize) e.midi(ev[i].data, ev[i].size);
    }
    if (at < frames) e.render(out[0] + at, out[1] + at, frames - at);
    _mm_setcsr(csr);
}
Plugin* createPlugin() { return new DrizzlePlugin(); }
END_NAMESPACE_DISTRHO
