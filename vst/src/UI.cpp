// Drizzle window: same layout, colours and drawings as the web app's Play screen. GPL-3.0-only.
#include "DistrhoUI.hpp"
#include "Plugin.hpp"
#include "scenes.hpp"
#include <chrono>
static double clockS() { return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count(); }
START_NAMESPACE_DISTRHO
static Color hex(int c, float a = 1) { return Color(c >> 16 & 255, c >> 8 & 255, c & 255, a); }
static const int BG = 0xD8DBD8, PAN = 0xF0F2EF, HI = 0xC0C6C1, INK = 0x1B211F, MUT = 0x505A55, SCR = 0x0A0B0C, SI = 0xF1F3F0, SC = 0x26292B, LIL = 0xB9A5F0, LID = 0x1D1436, SAF = 0xF2B632, KEYG = 0x16191A;
static const int KNOB[4] = { 0x57EFA4, 0xCFCBFA, 0xFF5266, 0x5A84FF }, ORDER[8] = { 0, 1, 2, 3, 7, 4, 5, 6 };
static const int WK[14] = { 0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19, 21, 23 }, BK[10][2] = { { 1, 1 }, { 2, 3 }, { 3, 5 }, { 5, 8 }, { 6, 10 }, { 8, 13 }, { 9, 15 }, { 10, 17 }, { 12, 20 }, { 13, 22 } };
static const char* ENVN[4] = { "Attack", "Decay", "Sustain", "Release" };
struct Box { float x, y, w, h; bool in(double a, double b) const { return a >= x && a < x + w && b >= y && b < y + h; } };

class DrizzleUI : public UI {
    static constexpr float W = 1040, H = 680;
    float val[P_COUNT]; int page = 0, fxed = -1, base = 53, drag = -1, knob = 0, note = -1; bool menu = false; float dy = 0, dx = 0, dv = 0, lv = 0; double clickT = 0; int clickK = -1; uint32_t hitAt = 0, midiAt = 0; double midiT = -9;
    FontId md, bd; Scenes scenes; double t0 = clockS(), now = 0, last = 0;
    Engine* en() const { auto* p = static_cast<DrizzlePlugin*>(getPluginInstancePointer()); return p ? &p->e : nullptr; }
    int eng() const { return std::max(0, std::min(7, (int)(val[P_ENG] + .5f))); }
    float k() const { return std::min(getWidth() / W, getHeight() / H); }
    float ox() const { return (getWidth() - W * k()) / 2; } float oy() const { return (getHeight() - H * k()) / 2; }

    // where things are
    Box bEng(int i) const { return { 18, 72 + i * 53.f, 168, 48 }; }
    Box bFx(int i) const { return { 814 + (i % 2) * 106.f, 72 + (i / 2) * 106.f, 102, 101 }; }
    const Box scr { 195, 72, 610, 419 };
    // pages: 0 sound, 1 mix (Vapor only), 2 envelope, 3 LFO
    int tabs() const { return eng() == 7 ? 4 : 3; } int tabPage(int i) const { return tabs() == 4 ? i : i ? i + 1 : 0; }
    Box bTab(int i) const { static const float WD[4] = { 66, 48, 86, 52 }; float x = bPre.x - 8; for (int j = tabs() - 1; j >= i; j--) x -= WD[tabPage(j)] + 4; return { x, scr.y + 14, WD[tabPage(i)], 40 }; }
    Box bWave(int i) const { static const float X[3] = { 0, 60, 126 }, WD[3] = { 56, 62, 56 }; return { scr.x + scr.w - 20 - 182 + X[i], scr.y + 60, WD[i], 34 }; }
    const Box bPic { 211, 170, 578, 220 };
    bool wavy() const { return page == 3 && fxed < 0; } int lp(int k) const { return P_LFO + eng() * NLFO + k; } int lv_(int k) const { return (int)(val[lp(k)] + .5f); }
    // where the wave can go from here: volume, pitch, the knobs of this engine and of the effects that are on
    int dests(int* L) const { int n = 0; L[n++] = 0; L[n++] = 1; for (int i = 0; i < ENG[eng()].n; i++) L[n++] = 2 + i; const int d = lv_(L_DEST); for (int f = 0; f < 7; f++) if (val[P_FXON + f] > .5f || (d >= 10 && (d - 10) / 4 == f)) for (int i = 0; i < 4; i++) L[n++] = 10 + f * 4 + i; return n; }
    int destAt(int* L, int& n) const { n = dests(L); for (int i = 0; i < n; i++) if (L[i] == lv_(L_DEST)) return i; return 0; }
    void destName(char* s, size_t z) const { const int d = lv_(L_DEST); if (d < 2) snprintf(s, z, "%s", d ? "Pitch" : "Volume"); else if (d < 10) snprintf(s, z, "%s", d - 2 < ENG[eng()].n ? ENG[eng()].d[d - 2] : "None"); else snprintf(s, z, "%s %s", FXD[(d - 10) / 4].name, FXD[(d - 10) / 4].d[(d - 10) % 4]); }
    // a knob from 0 to 1, whatever it holds
    float frac(int i) const { if (!wavy() || i < 2) return val[param(i)] / 100; if (i == 2) return (lv_(L_SHAPE) + .5f) / NLSHAPE; int L[NDEST], n; const int a = destAt(L, n); return (a + .5f) / n; }
    void put(int i, float v) { v = std::max(0.f, std::min(1.f, v)); if (!wavy() || i < 2) { set(param(i), v * 100, false); return; } float q; if (i == 2) q = std::min(NLSHAPE - 1, (int)(v * NLSHAPE)); else { int L[NDEST]; const int n = dests(L); q = L[std::min(n - 1, (int)(v * n))]; } if (q != val[param(i)]) set(param(i), q, false); }
    void next(int i) { if (i == 2) set(lp(L_SHAPE), (lv_(L_SHAPE) + 1) % NLSHAPE); else { int L[NDEST], n; const int a = destAt(L, n); set(lp(L_DEST), L[(a + 1) % n]); } }
    const Box bPre { 685, 86, 100, 40 }, bVol { 760, 17, 262, 42 }, bPrev { 176, 16, 44, 44 }, bNext { 448, 16, 44, 44 }, bName { 224, 16, 220, 44 }, bOu { 18, 502, 68, 66 }, bOd { 18, 594, 68, 66 };
    Box bDial(int i) const { return { scr.x + 14 + i * 146.f, scr.y + 326, 144, 86 }; }
    static constexpr float KX = 96, KW = 926, KY = 502, KH = 158;
    Box bWhite(int i) const { const float s = (KW + 5) / 14; return { KX + i * s, KY + 62, s - 5, KH - 62 }; }
    Box bBlack(int i) const { const float s = (KW + 5) / 14; return { KX + BK[i][0] * s - 2.5f - 31, KY, 62, 58 }; }
    Box bItem(int i) const { return { 70 + (i % 3) * 304.f, 132 + (i / 3) * 70.f, 292, 60 }; }

    int param(int i) const { return fxed >= 0 ? P_FX + fxed * 4 + i : page == 3 ? lp(L_RATE + i) : page == 2 ? P_ENV + i : P_SYN + eng() * 4 + i + (page == 1 ? 4 : 0); }
    const char* label(int i) const { static const char* LN[4] = { "Speed", "Amount", "Shape", "Destination" }; return fxed >= 0 ? FXD[fxed].d[i] : page == 3 ? LN[i] : page == 2 ? ENVN[i] : ENG[eng()].d[i + (page == 1 ? 4 : 0)]; }
    void set(int p, float v, bool gesture = true) { if (gesture) editParameter(p, true); val[p] = v; setParameterValue(p, v); if (gesture) editParameter(p, false); repaint(); }
    int preset() const { for (int i = 0; i < NPRESET; i++) { const Preset& q = FACT[i]; if (q.eng != eng()) continue; bool ok = true; for (int j = 0; j < ENG[q.eng].n; j++) ok &= fabsf(val[P_SYN + q.eng * 4 + j] - q.p[j] * 100) < .2f; for (int j = 0; j < 4; j++) ok &= fabsf(val[P_ENV + j] - q.env[j] * 100) < .2f; if (ok) return i; } return -1; }
    void load(int i) { const Preset& q = FACT[(i + NPRESET) % NPRESET]; stopNote(); set(P_ENG, q.eng); for (int j = 0; j < ENG[q.eng].n; j++) set(P_SYN + q.eng * 4 + j, q.p[j] * 100); for (int j = 0; j < 4; j++) set(P_ENV + j, q.env[j] * 100); if (val[lp(L_ON)] > .5f) set(lp(L_ON), 0); fxed = -1; page = 0; menu = false; repaint(); }
    void stopNote() { if (note >= 0) { sendNote(0, note, 0); note = -1; } }
    int keyAt(double x, double y, float& v) const { for (int i = 0; i < 10; i++) { const Box b = bBlack(i); if (b.in(x, y)) { v = (y - b.y) / b.h; return base + BK[i][1]; } } for (int i = 0; i < 14; i++) { const Box b = bWhite(i); if (b.in(x, y)) { v = (y - b.y) / b.h; return base + WK[i]; } } return -1; }

    // drawing helpers
    void box(const Box& b, float r, int c) { beginPath(); roundedRect(b.x, b.y, b.w, b.h, r); fillColor(hex(c)); fill(); }
    void txt(float x, float y, const char* s, float size, int c, int al = ALIGN_LEFT | ALIGN_MIDDLE, bool bold = true) { fontFaceId(bold ? bd : md); fontSize(size); textAlign(al); fillColor(hex(c)); text(x, y, s, nullptr); }
    void roundTB(const Box& b, float t, float q) { beginPath(); moveTo(b.x + t, b.y); lineTo(b.x + b.w - t, b.y); quadTo(b.x + b.w, b.y, b.x + b.w, b.y + t); lineTo(b.x + b.w, b.y + b.h - q); bezierTo(b.x + b.w, b.y + b.h - q * .45f, b.x + b.w - q * .45f, b.y + b.h, b.x + b.w - q, b.y + b.h); lineTo(b.x + q, b.y + b.h); bezierTo(b.x + q * .45f, b.y + b.h, b.x, b.y + b.h - q * .45f, b.x, b.y + b.h - q); lineTo(b.x, b.y + t); quadTo(b.x, b.y, b.x + t, b.y); closePath(); }
    void mid(const Box& b, const char* s, float size, int c) { txt(b.x + b.w / 2, b.y + b.h / 2, s, size, c, ALIGN_CENTER | ALIGN_MIDDLE); }
    void tri(float x, float y, float s, int dir, int c) { beginPath(); const float a = dir * 1.5707963f; for (int i = 0; i < 3; i++) { const float q = a + i * 2.0943951f; const float px = x + cosf(q) * s, py = y + sinf(q) * s; i ? lineTo(px, py) : moveTo(px, py); } closePath(); fillColor(hex(c)); fill(); }
    // the DAFONK mark, redrawn from its official vector file (512 x 512)
    void mark(float x, float y, float size) {
        save(); translate(x, y); scale(size / 512, size / 512); beginPath(); roundedRect(0, 0, 512, 512, 113); fillColor(hex(0x2B0D66)); fill();
        translate(107.5f, 95.5f); scale(1.605f, 1.605f); lineJoin(MITER); lineCap(BUTT); strokeWidth(12);
        for (int i = 0; i < 3; i++) { const float o = 6 + i * 24.f, r = 94 - i * 24.f; beginPath(); moveTo(o, o); lineTo(85, o); arc(85, 100, r, -1.5707963f, 1.5707963f, CW); lineTo(o, 200 - o); closePath(); strokeColor(hex(i == 1 ? 0xF0E6FF : 0xA974FF)); stroke(); }
        restore();
    }
    void dial(int i) {
        const Box b = bDial(i); const int p = param(i); const float v = frac(i), cx = b.x + 40, cy = b.y + 43; const int c = KNOB[i]; const float A = 1.5707963f;
        save(); translate(cx, cy); beginPath(); circle(0, 0, 35); strokeColor(hex(0x352F5C)); strokeWidth(2); stroke();
        beginPath(); arc(0, 0, 35, A, A + std::max(.004f, v) * 6.28318f, CW); strokeColor(hex(c)); strokeWidth(2.5f); lineCap(ROUND); stroke();
        rotate(3.1415927f + 6.2831853f * v); beginPath(); for (int j = 0; j < 96; j++) { const float a = j / 96.f * 6.2831853f, r = 25.5f + 2.6f * cosf(a * 8); j ? lineTo(r * sinf(a), -r * cosf(a)) : moveTo(0, -r); } closePath(); fillColor(hex(c)); fill();
        beginPath(); circle(0, 0, 19); strokeColor(hex(SCR, .28f)); strokeWidth(1.5f); stroke();
        beginPath(); moveTo(0, -23.5f); bezierTo(4, -17, 7, -13, 7, -9); arc(0, -9, 7, 0, 3.1415927f, CW); bezierTo(-7, -13, -4, -17, 0, -23.5f); closePath(); fillColor(hex(SCR)); fill(); restore();
        if (wavy()) {
            char s[48]; if (i == 0) { const float r = val[p] / 100; const double hz = .05 * pow(400, r); if (lv_(L_SYNC)) snprintf(s, 48, "%s", LRATE[std::min(NLRATE - 1, (int)(r * NLRATE))]); else snprintf(s, 48, hz < 1 ? "%.2f Hz" : "%.1f Hz", hz); } else if (i == 1) snprintf(s, 48, "%d", (int)(val[p] + .5f)); else if (i == 2) snprintf(s, 48, "%s", LSHAPE[std::min(NLSHAPE - 1, lv_(L_SHAPE))]); else destName(s, 48);
            fontFaceId(bd); fontSize(i == 1 ? 25 : 15.5f); fillColor(hex(c)); textLineHeight(1); if (i < 3) { textAlign(ALIGN_LEFT | ALIGN_MIDDLE); text(b.x + 84, b.y + 33, s, nullptr); fontFaceId(md); fontSize(14); textAlign(ALIGN_LEFT | ALIGN_TOP); fillColor(hex(SI)); text(b.x + 84, b.y + 47, label(i), nullptr); } else { textAlign(ALIGN_LEFT | ALIGN_TOP); textBox(b.x + 80, b.y + 27, 74, s, nullptr); } return;
        }
        char s[8]; snprintf(s, 8, "%d", (int)(val[p] + .5f)); txt(b.x + 84, b.y + 33, s, 25, c); const char* n = label(i); fontFaceId(md); fontSize(14); textAlign(ALIGN_LEFT | ALIGN_TOP); fillColor(hex(SI)); textLineHeight(.95f); textBox(b.x + 84, b.y + 47, 66, n, nullptr);
    }
public:
    DrizzleUI() : UI(DISTRHO_UI_DEFAULT_WIDTH, DISTRHO_UI_DEFAULT_HEIGHT) {
        for (int i = 0; i < P_COUNT; i++) val[i] = DrizzlePlugin::def(i);
        md = createFontFromMemory("md", fontMd, fontMdN, false); bd = createFontFromMemory("bd", fontBd, fontBdN, false);
        setGeometryConstraints(624, 408, true); const double s = getScaleFactor(); if (s > 1.01) setSize((uint)(W * s), (uint)(H * s)); if (Engine* e = en()) { hitAt = e->hitN; midiAt = e->midiN; }
    }
protected:
    void parameterChanged(uint32_t i, float v) override { if (i < P_COUNT) { val[i] = v; if (page == 1 && eng() != 7) page = 0; repaint(); } }
    void uiIdle() override {
        now = clockS() - t0; if (now - last < .028) return; last = now;
        if (Engine* e = en()) {
            const uint32_t h = e->hitN; if (h - hitAt > 32) hitAt = h - 32; for (; hitAt != h; hitAt++) { const int n = e->hitQ[hitAt & 63]; scenes.hit(n, now); if (n != note) { while (n < base && base > 17) base -= 12; while (n > base + 23 && base < 101) base += 12; } }
            const uint32_t m = e->midiN; if (m != midiAt) { midiAt = m; midiT = now; }
            const float x = std::min(1.f, e->level * 1.6f); lv += (x - lv) * (x > lv ? .6f : .12f);
        }
        repaint();
    }
    void onNanoDisplay() override {
        const int e = eng(); beginPath(); rect(0, 0, getWidth(), getHeight()); fillColor(hex(BG)); fill(); save(); translate(ox(), oy()); scale(k(), k());
        mark(18, 20, 36); txt(63, 38, "Drizzle", 28, INK);
        box(bPrev, 14, PAN); tri(bPrev.x + 23, 38, 8, 2, INK); box(bNext, 14, PAN); tri(bNext.x + 21, 38, 8, 0, INK); box(bName, 14, PAN); const int pr = preset(); mid(bName, pr < 0 ? "Your sound" : FACT[pr].name, 18, INK);
        { const bool on = now - midiT < .18; beginPath(); circle(518, 38, 6); fillColor(hex(on ? SAF : HI)); fill(); txt(532, 38, "MIDI in", 15, MUT); }
        txt(bVol.x - 12, 38, "Volume", 15, MUT, ALIGN_RIGHT | ALIGN_MIDDLE); box(bVol, 14, PAN); { const float v = val[P_VOL] / 100, x = bVol.x + 16, w = bVol.w - 74; box({ x, 35, w, 6 }, 3, HI); box({ x, 35, w * v, 6 }, 3, SAF); beginPath(); circle(x + w * v, 38, 10); fillColor(hex(SAF)); fill(); char s[8]; snprintf(s, 8, "%d", (int)(val[P_VOL] + .5f)); txt(bVol.x + bVol.w - 14, 38, s, 16, INK, ALIGN_RIGHT | ALIGN_MIDDLE); }
        for (int i = 0; i < 8; i++) { const Box b = bEng(i); const bool on = ORDER[i] == e; box(b, 14, on ? LIL : PAN); txt(b.x + 16, b.y + b.h / 2, ENG[ORDER[i]].name, 17, on ? LID : INK); }
        for (int i = 0; i < 7; i++) { const Box b = bFx(i); const bool on = val[P_FXON + i] > .5f; box(b, 14, on ? SAF : PAN); if (i == fxed) { beginPath(); roundedRect(b.x + 1.5f, b.y + 1.5f, b.w - 3, b.h - 3, 12.5f); strokeColor(hex(INK)); strokeWidth(3); stroke(); } txt(b.x + 14, b.y + b.h / 2, FXD[i].name, 16, INK); }
        box(scr, 26, SCR); const int ac = scenes.pal(e, fxed, 0);
        if (wavy()) {
            const int d = lv_(L_DEST); const float bs = d < 2 ? 0 : d < 10 ? val[P_SYN + e * 4 + std::min(d - 2, ENG[e].n - 1)] / 100 : val[P_FX + d - 10] / 100; Engine* q = en();
            save(); translate(bPic.x, bPic.y); lineCap(ROUND); lineJoin(ROUND); scenes.wave(this, bPic.w, bPic.h, q ? q->cycle.load() : now, lv_(L_ON), lv_(L_SYNC), val[lp(L_AMT)] / 100, lv_(L_SHAPE), d, bs); restore();
            for (int i = 0; i < 3; i++) { const bool on = lv_(i); box(bWave(i), 12, on ? 0x57EFA4 : SC); mid(bWave(i), i == 0 ? (on ? "On" : "Off") : i == 1 ? "Sync" : "Key", 15, on ? SCR : SI); }
        } else { float v[8] = {}; for (int i = 0; i < 8; i++) v[i] = fxed >= 0 ? (i < 4 ? val[P_FX + fxed * 4 + i] / 100 : 0) : i < ENG[e].n ? val[P_SYN + e * 4 + i] / 100 : 0;
          const Box s { scr.x + 16, scr.y + 60, scr.w - 32, 262 }; save(); scissor(s.x, s.y, s.w, s.h); translate(s.x, s.y); lineCap(ROUND); lineJoin(ROUND); scenes.draw(this, s.w, s.h, now, lv, e, fxed, v); restore(); }
        txt(scr.x + 20, scr.y + 35, fxed >= 0 ? FXD[fxed].name : ENG[e].name, 33, ac, ALIGN_LEFT | ALIGN_MIDDLE, false);
        for (int i = 0; i < tabs(); i++) { static const char* T[4] = { "Sound", "Mix", "Envelope", "LFO" }; const bool on = fxed < 0 && tabPage(i) == page; box(bTab(i), 14, on ? ac : SC); mid(bTab(i), T[tabPage(i)], 15.5f, on ? SCR : SI); if (tabPage(i) == 3 && !on && lv_(L_ON)) { const Box b = bTab(i); beginPath(); roundedRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 13); strokeColor(hex(0x57EFA4)); strokeWidth(2); stroke(); } }
        box(bPre, 14, menu ? ac : SC); mid(bPre, "Presets", 15.5f, menu ? SCR : SI);
        for (int i = 0; i < 4; i++) dial(i);
        box(bOu, 14, PAN); txt(bOu.x + 25, bOu.y + 33, "Oct", 15, INK, ALIGN_CENTER | ALIGN_MIDDLE); tri(bOu.x + 51, bOu.y + 35, 7, 3, INK); box(bOd, 14, PAN); txt(bOd.x + 25, bOd.y + 33, "Oct", 15, INK, ALIGN_CENTER | ALIGN_MIDDLE); tri(bOd.x + 51, bOd.y + 31, 7, 1, INK);
        { char s[24]; snprintf(s, 24, "F%d - E%d", base / 12 - 2, (base + 23) / 12 - 2); txt(52, 581, s, 13, INK, ALIGN_CENTER | ALIGN_MIDDLE, false); }
        Engine* q = en(); auto down = [&](int n) { return n == note || (q && n >= 0 && n < 128 && (q->held[n >> 5].load() >> (n & 31) & 1)); };
        for (int i = 0; i < 14; i++) { const Box b = bWhite(i); roundTB(b, 20, 8); fillColor(hex(down(base + WK[i]) ? SAF : 0xFCFDFB)); fill(); if (WK[i] % 12 == 0 || WK[i] % 12 == 7) txt(b.x + b.w / 2, b.y + b.h - 17, WK[i] % 12 ? "C" : "F", 14, INK, ALIGN_CENTER | ALIGN_MIDDLE); }
        for (int i = 0; i < 10; i++) { const Box b = bBlack(i); roundTB(b, 8, 20); fillColor(hex(down(base + BK[i][1]) ? SAF : KEYG)); fill(); }
        if (menu) { beginPath(); rect(0, 68, W, H - 68); fillColor(hex(BG, .97f)); fill(); txt(70, 104, "Presets", 28, INK); txt(970, 104, "Click outside to close", 15, MUT, ALIGN_RIGHT | ALIGN_MIDDLE, false);
            for (int i = 0; i < NPRESET; i++) { const Box b = bItem(i); const bool on = i == pr; box(b, 14, on ? LIL : PAN); txt(b.x + 16, b.y + 22, FACT[i].name, 18, on ? LID : INK); txt(b.x + 16, b.y + 43, ENG[FACT[i].eng].name, 14, on ? LID : MUT, ALIGN_LEFT | ALIGN_MIDDLE, false); } }
        restore();
    }
    bool onMouse(const MouseEvent& ev) override {
        const double x = (ev.pos.getX() - ox()) / k(), y = (ev.pos.getY() - oy()) / k(); if (ev.button != 1) return false;
        if (!ev.press) { if (drag >= 0) { editParameter(drag, false); drag = -1; } stopNote(); repaint(); return true; }
        if (bPrev.in(x, y)) { const int p = preset(); load(p < 0 ? NPRESET - 1 : p - 1); return true; } if (bNext.in(x, y)) { load(preset() + 1); return true; }
        if (bVol.in(x, y)) { drag = P_VOL; editParameter(drag, true); vol(x); return true; }
        if (bName.in(x, y)) { menu = !menu; repaint(); return true; }
        if (menu) { for (int i = 0; i < NPRESET; i++) if (bItem(i).in(x, y)) { load(i); return true; } menu = false; repaint(); return true; }
        if (bPre.in(x, y)) { menu = true; repaint(); return true; }
        for (int i = 0; i < 8; i++) if (bEng(i).in(x, y)) { set(P_ENG, ORDER[i]); fxed = -1; if (page == 1) page = 0; return true; }
        for (int i = 0; i < 7; i++) if (bFx(i).in(x, y)) { const bool on = val[P_FXON + i] > .5f; if (!on) { set(P_FXON + i, 1); fxed = i; } else if (fxed != i) fxed = i; else { set(P_FXON + i, 0); fxed = -1; } repaint(); return true; }
        for (int i = 0; i < tabs(); i++) if (bTab(i).in(x, y)) { page = tabPage(i); fxed = -1; repaint(); return true; }
        if (wavy()) { for (int i = 0; i < 3; i++) if (bWave(i).in(x, y)) { set(lp(i), lv_(i) ? 0 : 1); return true; } if (bPic.in(x, y)) { const double q = (x - bPic.x) / bPic.w; if (q < .22) set(lp(L_SYNC), lv_(L_SYNC) ? 0 : 1); else next(q < .76 ? 2 : 3); return true; } }
        for (int i = 0; i < 4; i++) if (bDial(i).in(x, y)) { const int p = param(i); if (clickK == p && now - clickT < .35) { set(p, DrizzlePlugin::def(p)); clickK = -1; return true; } clickK = p; clickT = now; drag = p; knob = i; dy = y; dx = x; dv = frac(i); editParameter(p, true); return true; }
        if (bOu.in(x, y)) { if (base < 101) base += 12; repaint(); return true; } if (bOd.in(x, y)) { if (base > 17) base -= 12; repaint(); return true; }
        play(x, y); return true;
    }
    void vol(double x) { set(P_VOL, std::max(0.f, std::min(100.f, (float)((x - bVol.x - 16) / (bVol.w - 74) * 100))), false); }
    void play(double x, double y) { float v = 0; const int n = keyAt(x, y, v); if (n == note) return; stopNote(); if (n >= 0 && n < 128) { note = n; sendNote(0, n, (uint8_t)(64 + 63 * std::min(1.f, v * 1.2f))); } repaint(); }
    bool onMotion(const MotionEvent& ev) override {
        const double x = (ev.pos.getX() - ox()) / k(), y = (ev.pos.getY() - oy()) / k();
        if (drag == P_VOL) vol(x); else if (drag >= 0) { if (fabs(y - dy) + fabs(x - dx) > 3) clickK = -1; const float s = (ev.mod & kModifierShift) ? .25f : 1; put(knob, dv + (float)(dy - y + x - dx) / 220 * s); } else if (note >= 0) play(x, y); else return false; return true;
    }
    bool onScroll(const ScrollEvent& ev) override {
        const double x = (ev.pos.getX() - ox()) / k(), y = (ev.pos.getY() - oy()) / k(); if (menu) return false; const float d = ev.delta.getY() > 0 ? 2 : -2;
        for (int i = 0; i < 4; i++) if (bDial(i).in(x, y)) { const int p = param(i); if (wavy() && i > 1) { editParameter(p, true); if (i == 2) put(2, frac(2) + (d > 0 ? 1.f : -1.f) / NLSHAPE); else { int L[NDEST], n; const int a = destAt(L, n); put(3, (std::max(0, std::min(n - 1, a + (d > 0 ? 1 : -1))) + .5f) / n); } editParameter(p, false); } else set(p, std::max(0.f, std::min(100.f, val[p] + d))); return true; } if (bVol.in(x, y)) { set(P_VOL, std::max(0.f, std::min(100.f, val[P_VOL] + d))); return true; } return false;
    }
};
UI* createUI() { return new DrizzleUI(); }
END_NAMESPACE_DISTRHO
