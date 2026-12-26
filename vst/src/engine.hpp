// Drizzle engine as heard in the web app, playable at any sample rate. GPL-3.0-only.
#pragma once
#include "core/core.hpp"
#include "data.h"
#include <memory>
#include <vector>
#include <atomic>
#include <algorithm>

class Engine {
    static constexpr int H = 32, PH = 256, SEG = 256;
    std::unique_ptr<Core> c { new Core() };
    std::vector<float> tab, bl, br;
    double ratio = 1, frac = 0; bool same = true;
    struct Wave { bool on = false, sync = true, key = false; float rate = .45f, amt = .5f; int shape = 0, dest = 0; } lf[8];
    float vc[8][4] = {}; // portamento, detune, voices, mode
    float pb[8][8] = {}, fb[7][4] = {}; double clk = 0, bpm = 120, beats = 0; bool rolling = false; // knobs as set, free clock in seconds, tempo and place in the song
    float vol = .8f, volNow = .8f, bendSt = 0, mod = 0, vib = 0; int eng = 0; bool sus = false, down[128] = {}, wait[128] = {};
public:
    // read by the window
    std::atomic<uint32_t> hitN { 0 }, midiN { 0 }, held[4]; std::atomic<uint8_t> hitQ[64]; std::atomic<float> level { 0 }; std::atomic<double> cycle { 0 };

    Engine() {
        for (auto& h : held) h = 0; for (auto& q : hitQ) q = 0;
        c->init(); c->set_tune(0); c->set_bend(0);
        for (int i = 0; i < kitN && i < 44100 * 20; i++) c->drm[i] = kitPcm[i] / 32767.f * KITGAIN;
        for (int i = 0; i < smpDefN && i < 44100 * 20; i++) c->smp[i] = smpPcm[i] / 32767.f * SMPGAIN;
        c->smp_len(1, kitN); c->smp_len(0, smpDefN);
        for (int i = 0; i < 24; i++) c->drum_slot(i, (int)KITSLOT[i][0], (int)KITSLOT[i][1], KITSLOT[i][2], KITSLOT[i][3]);
        for (auto& o : vc) { o[1] = 30; o[2] = 4; }
        rate(44100);
    }
    void rate(double sr) {
        ratio = 44100.0 / sr; same = fabs(sr - 44100) < .01; frac = 0;
        const int need = (int)(SEG * ratio) + 4; bl.assign(H + need, 0); br.assign(H + need, 0); tab.assign((PH + 1) * H, 0);
        const double cut = .94 * std::min(1.0, sr / 44100), pi = 3.14159265358979;
        auto i0 = [](double x) { double s = 1, t = 1; for (int k = 1; k < 24; k++) { t *= x / (2 * k) * x / (2 * k); s += t; } return s; };
        for (int p = 0; p <= PH; p++) { double sum = 0; float* t = &tab[p * H];
            for (int j = 0; j < H; j++) { const double x = j - (H / 2 - 1) - (double)p / PH, w = 1 - x * x / (H * H / 4.0), s = fabs(x) < 1e-9 ? cut : sin(pi * cut * x) / (pi * x); t[j] = (float)(w <= 0 ? 0 : s * i0(7.5 * sqrt(w)) / i0(7.5)); sum += t[j]; }
            for (int j = 0; j < H; j++) t[j] /= (float)sum; }
    }
    void engine(int e) { calm(eng); eng = e; c->set_engine(e); }
    void lfo(int e, int k, float v) { calm(e); Wave& o = lf[e]; const int n = (int)(v + .5f); switch (k) { case 0: o.on = n; break; case 1: o.sync = n; break; case 2: o.key = n; break; case 3: o.rate = v / 100; break; case 4: o.amt = v / 100; break; case 5: o.shape = n; break; case 6: o.dest = n; break; } }
    void song(double tempo, bool play, double beat) { bpm = tempo > 1 ? tempo : 120; rolling = play; beats = beat; }
    void param(int e, int i, float v) { pb[e][i] = v; c->set_param(e, i, v); }
    void voice(int e, int k, float v) { float* o = vc[e]; o[k] = v; c->set_voice(e, (int)(o[3] + .5f), o[0] / 100, o[1] / 100, (int)(o[2] + .5f)); }
    void env(int i, float v) { c->set_env(i, v); }
    void fx(int e, const float* v) { for (int i = 0; i < 4; i++) fb[e][i] = v[i]; c->set_fx(e, v[0], v[1], v[2], v[3]); }
    void fxOn(int e, bool on) { if ((c->fxon[e] != 0) != on) c->fx_on(e, on); }
    void volume(float v) { vol = v; }

    // the drum sounds start at C1 (MIDI 36), as on most pad controllers
    static int map(int e, int n) { return e == Core::DRUMS ? n + 12 : n; }
    void on(int n, float v) {
        if (down[n] || wait[n]) c->note_off(n);
        down[n] = true; wait[n] = false; clk = 0; c->note_on(map(eng, n), v);
        held[n >> 5] |= 1u << (n & 31); hitQ[hitN & 63] = (uint8_t)n; hitN++;
    }
    void off(int n) { down[n] = false; held[n >> 5] &= ~(1u << (n & 31)); if (sus) wait[n] = true; else c->note_off(n); }
    void panic() { c->all_off(); sus = false; for (int i = 0; i < 128; i++) down[i] = wait[i] = false; for (auto& h : held) h = 0; }
    void silence() { panic(); bendSt = mod = 0; for (auto& v : c->V) v.on = 0; recover(); }
    void midi(const uint8_t* d, int size) {
        if (size < 2) return; const int k = d[0] & 0xF0, a = d[1] & 127, b = size > 2 ? d[2] & 127 : 0; midiN++;
        if (k == 0x90 && b) on(a, b / 127.f);
        else if (k == 0x80 || k == 0x90) off(a);
        else if (k == 0xE0) { const int w = size > 2 ? std::min(16383, a | d[2] << 7) : 8192; bendSt = (w - 8192) / 8192.f * 2; } // some hosts reach us with 16384 at full bend
        else if (k == 0xB0) switch (a) {
            case 1: mod = b / 127.f; break;
            case 64: { const bool s = b >= 64; if (!s && sus) for (int i = 0; i < 128; i++) if (wait[i]) { wait[i] = false; c->note_off(i); } sus = s; break; }
            case 120: silence(); break;
            case 123: panic(); break; }
    }
    void render(float* L, float* R, int n) {
        while (n > 0) {
            const int m = std::min(n, SEG);
            if (same) core(L, R, m);
            else {
                const double end = frac + m * ratio; const int need = (int)end; core(&bl[H], &br[H], need);
                for (int i = 0; i < m; i++) { const double p = frac + i * ratio; const int k = (int)p; const float q = (float)((p - k) * PH); const int t = std::min(PH - 1, (int)q); const float f = q - t, *A = &tab[t * H], *B = A + H; float l = 0, r = 0;
                    for (int j = 0; j < H; j++) { const float w = A[j] + (B[j] - A[j]) * f; l += bl[k + j] * w; r += br[k + j] * w; } L[i] = l; R[i] = r; }
                memmove(&bl[0], &bl[need], H * sizeof(float)); memmove(&br[0], &br[need], H * sizeof(float)); frac = end - need;
            }
            L += m; R += m; n -= m;
        }
    }
private:
    /* the slow wave, the same sums as lfo.js and worklet.js in the app */
    static double val(double i) { const double x = sin(i * 127.1 + 11.7) * 43758.5453; const double r = (x - floor(x)) * 2 - 1; return r; }
    static double wave(int s, double x) {
        const double p = x - floor(x), pi = 3.14159265358979;
        switch (s) { case 0: return sin(2 * pi * p); case 1: return p < .25 ? 4 * p : p < .75 ? 2 - 4 * p : 4 * p - 4; case 2: return 2 * p - 1; case 3: return 1 - 2 * p; case 4: return p < .5 ? 1 : -1; }
        const double k = floor(x * 4), f = x * 4 - k, a = val(k); return s == 5 ? a : a + (val(k + 1) - a) * (1 - cos(pi * f)) / 2;
    }
    static float turn(float v, const Wave& o, double w) { return std::max(0.f, std::min(1.f, v + (float)w * o.amt * .5f)); }
    void calm(int e) { // knobs the wave was moving go back to where they are set
        const int d = lf[e].dest; if (d >= 10) { const float* v = fb[(d - 10) / 4]; c->set_fx((d - 10) / 4, v[0], v[1], v[2], v[3]); } else if (d >= 2) c->set_param(e, d - 2, pb[e][d - 2]);
    }
    void waves(int m) {
        const double t = m / 44100.0; clk += t; if (rolling) beats += t * bpm / 60; float bend = bendSt + mod * .4f * sinf(6.2832f * vib), gain = 1;
        for (int e = 0; e < 8; e++) {
            const Wave& o = lf[e]; const bool mine = e == eng; if (!o.on && !mine) continue;
            const double sec = o.key || !rolling ? clk : beats * 60 / bpm, hz = o.sync ? bpm / 60 / LBEATS[std::min(NLRATE - 1, (int)(o.rate * NLRATE))] : .05 * pow(400, o.rate), x = sec * hz;
            if (mine) cycle.store(x, std::memory_order_relaxed); if (!o.on) continue; const double w = wave(o.shape, x); const int d = o.dest;
            if (d == 0) { if (mine) gain = 1 - o.amt * (1 - (float)w) / 2; } else if (d == 1) { if (mine) bend += (float)w * o.amt * o.amt * o.amt * 12; }
            else if (d < 10) c->set_param(e, d - 2, turn(pb[e][d - 2], o, w));
            else if (mine) { const int f = (d - 10) / 4; float v[4]; for (int i = 0; i < 4; i++) v[i] = fb[f][i]; v[(d - 10) % 4] = turn(v[(d - 10) % 4], o, w); c->set_fx(f, v[0], v[1], v[2], v[3]); }
        }
        c->set_bend(bend); c->set_gain(gain);
    }
    static float sat(float x) { return x > 3 ? 1 : x < -3 ? -1 : x * (27 + x * x) / (27 + 9 * x * x); }
    void core(float* L, float* R, int n) {
        while (n > 0) {
            const int m = std::min(n, 128); vib += m * 5.5f / 44100; if (vib > 1) vib -= 1;
            waves(m); c->render(m); float pk = 0, bad = 0;
            for (int i = 0; i < m; i++) { volNow += (vol - volNow) * .002f; float l = c->OL[i], r = c->OR[i]; bad += l * 0 + r * 0; pk = std::max(pk, fabsf(l)); L[i] = sat(l * volNow); R[i] = sat(r * volNow); }
            if (!(bad == 0) || pk > 1e6f) { recover(); memset(L, 0, m * 4); memset(R, 0, m * 4); pk = 0; }
            const float o = level.load(std::memory_order_relaxed); level.store(std::max(pk, o * (1 - m / 4000.f)), std::memory_order_relaxed);
            L += m; R += m; n -= m;
        }
    }
    void recover() { for (auto& v : c->V) v.on = 0; for (int e = 0; e < 7; e++) { const int o = c->fxon[e]; c->fxg[e] = 0; c->fx_on(e, 1); c->fx_on(e, o); } }
};
