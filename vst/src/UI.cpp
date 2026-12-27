// Drizzle window: same layout, metal front and drawings as the web app's Play screen, in a dark and a light skin. GPL-3.0-only.
#include "DistrhoUI.hpp"
#include "Plugin.hpp"
#include "scenes.hpp"
#include "manual.hpp"
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <string>
#ifdef _WIN32
#include <direct.h>
#else
#include <sys/stat.h>
#endif
static double clockS() { return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count(); }
START_NAMESPACE_DISTRHO
static Color hex(int c, float a = 1) { return Color(c >> 16 & 255, c >> 8 & 255, c & 255, a); }
static const int SCR = 0x0A0B0C, SI = 0xE9E6DE, SC = 0x1D1E22, EDGE = 0x3E4046, AMB = 0xFFAB45, DEEP[4] = { 0x079552, 0x7450D8, 0xE01F38, 0x2457E6 };
static int mixc(int a, int b, float t) { int q = 0; for (int i = 0; i < 24; i += 8) q |= (int)((a >> i & 255) * (1 - t) + (b >> i & 255) * t) << i; return q; }
// the skin is a taste of the user, not part of a song: it lives in a small file, shared by every Drizzle window
static std::string skinFile(bool make) {
#ifdef _WIN32
    const char* h = getenv("APPDATA"); if (!h) return ""; std::string d = std::string(h) + "\\DAFONK"; if (make) _mkdir(d.c_str()); return d + "\\drizzle-vst-skin.txt";
#else
    const char* h = getenv("HOME"); if (!h) return ""; std::string d = std::string(h) + "/.config"; if (make) mkdir(d.c_str(), 0755); return d + "/drizzle-vst-skin.txt";
#endif
}
static bool skinLoad() { FILE* q = fopen(skinFile(false).c_str(), "r"); if (!q) return false; const int c = fgetc(q); fclose(q); return c == 'l'; }
static void skinSave(bool light) { if (FILE* q = fopen(skinFile(true).c_str(), "w")) { fputs(light ? "light" : "dark", q); fclose(q); } }
static const int KNOB[4] = { 0x57EFA4, 0xCFCBFA, 0xFF5266, 0x5A84FF }, ORDER[8] = { 0, 1, 2, 3, 7, 4, 5, 6 };
static const int WK[14] = { 0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19, 21, 23 }, BK[10][2] = { { 1, 1 }, { 2, 3 }, { 3, 5 }, { 5, 8 }, { 6, 10 }, { 8, 13 }, { 9, 15 }, { 10, 17 }, { 12, 20 }, { 13, 22 } };
static const char* ENVN[4] = { "Attack", "Decay", "Sustain", "Release" };
struct Box { float x, y, w, h; bool in(double a, double b) const { return a >= x && a < x + w && b >= y && b < y + h; } };

class DrizzleUI : public UI {
    static constexpr float W = 1040, H = 680;
    float val[P_COUNT]; int page = 0, fxed = -1, base = 53, drag = -1, knob = 0, note = -1; bool menu = false; float dy = 0, dx = 0, dv = 0, lv = 0; double clickT = 0; int clickK = -1; uint32_t hitAt = 0, midiAt = 0; double midiT = -9;
    FontId md, bd; bool light = skinLoad(); NanoImage img[IMG_N]; Scenes scenes; double t0 = clockS(), now = 0, last = 0;
    Engine* en() const { auto* p = static_cast<DrizzlePlugin*>(getPluginInstancePointer()); return p ? &p->e : nullptr; }
    int eng() const { return std::max(0, std::min(7, (int)(val[P_ENG] + .5f))); }
    float k() const { return std::min(getWidth() / W, getHeight() / H); }
    float ox() const { return (getWidth() - W * k()) / 2; } float oy() const { return (getHeight() - H * k()) / 2; }

    // where things are
    Box bEng(int i) const { return { 18, 72 + i * 53.f, 168, 48 }; }
    Box bFx(int i) const { return { 814 + (i % 2) * 106.f, 72 + (i / 2) * 106.f, 102, 101 }; }
    const Box scr { 195, 72, 610, 312 };
    // pages: 0 sound, 1 mix (Vapor only), 2 envelope, 3 LFO, 4 voice (all but Drums)
    int tabs() const { return eng() == 7 ? 5 : eng() == 5 ? 3 : 4; } int tabPage(int i) const { static const int T[3][5] = { { 0, 1, 2, 4, 3 }, { 0, 2, 3 }, { 0, 2, 4, 3 } }; return T[eng() == 7 ? 0 : eng() == 5 ? 1 : 2][i]; }
    void fixPage() { if ((page == 1 && eng() != 7) || (page == 4 && eng() == 5)) page = 0; }
    Box bTab(int i) const { static const float WD[5] = { 66, 48, 86, 52, 60 }; float x = bPre.x - 8; for (int j = tabs() - 1; j >= i; j--) x -= WD[tabPage(j)] + 4; return { x, scr.y + 14, WD[tabPage(i)], 40 }; }
    Box bWave(int i) const { static const float X[3] = { 0, 60, 126 }, WD[3] = { 56, 62, 56 }; return { scr.x + scr.w - 20 - 182 + X[i], scr.y + 60, WD[i], 34 }; }
    Box bMode(int i) const { static const float X[4] = { 0, 56, 118, 184 }; static const float WD[4] = { 52, 58, 62, 66 }; return { scr.x + scr.w - 20 - 250 + X[i], scr.y + 60, WD[i], 34 }; }
    bool voicy() const { return page == 4 && fxed < 0; } int vp(int k) const { return vslot(eng()) + k; } int vv(int k) const { return (int)(val[vp(k)] + .5f); }
    const Box bPic { 211, 170, 578, 200 };
    bool wavy() const { return page == 3 && fxed < 0; } int lp(int k) const { return P_LFO + eng() * NLFO + k; } int lv_(int k) const { return (int)(val[lp(k)] + .5f); }
    // where the wave can go from here: volume, pitch, the knobs of this engine and of the effects that are on
    int dests(int* L) const { int n = 0; L[n++] = 0; L[n++] = 1; for (int i = 0; i < ENG[eng()].n; i++) L[n++] = 2 + i; const int d = lv_(L_DEST); for (int f = 0; f < 7; f++) if (val[P_FXON + f] > .5f || (d >= 10 && (d - 10) / 4 == f)) for (int i = 0; i < 4; i++) L[n++] = 10 + f * 4 + i; return n; }
    int destAt(int* L, int& n) const { n = dests(L); for (int i = 0; i < n; i++) if (L[i] == lv_(L_DEST)) return i; return 0; }
    void destName(char* s, size_t z) const { const int d = lv_(L_DEST); if (d < 2) snprintf(s, z, "%s", d ? "Pitch" : "Volume"); else if (d < 10) snprintf(s, z, "%s", d - 2 < ENG[eng()].n ? ENG[eng()].d[d - 2] : "None"); else snprintf(s, z, "%s %s", FXD[(d - 10) / 4].name, FXD[(d - 10) / 4].d[(d - 10) % 4]); }
    // a knob from 0 to 1, whatever it holds
    float frac(int i) const { if (voicy() && i > 1) return i == 2 ? (vv(V_NUM) - 1.5f) / 6 : (vv(V_MODE) + .5f) / 4; if (!wavy() || i < 2) return val[param(i)] / 100; if (i == 2) return (lv_(L_SHAPE) + .5f) / NLSHAPE; int L[NDEST], n; const int a = destAt(L, n); return (a + .5f) / n; }
    void put(int i, float v) { v = std::max(0.f, std::min(1.f, v)); if (voicy() && i > 1) { const float q = i == 2 ? 2 + std::min(5, (int)(v * 6)) : std::min(3, (int)(v * 4)); if (q != val[param(i)]) set(param(i), q, false); return; } if (!wavy() || i < 2) { set(param(i), v * 100, false); return; } float q; if (i == 2) q = std::min(NLSHAPE - 1, (int)(v * NLSHAPE)); else { int L[NDEST]; const int n = dests(L); q = L[std::min(n - 1, (int)(v * n))]; } if (q != val[param(i)]) set(param(i), q, false); }
    void next(int i) { if (i == 2) set(lp(L_SHAPE), (lv_(L_SHAPE) + 1) % NLSHAPE); else { int L[NDEST], n; const int a = destAt(L, n); set(lp(L_DEST), L[(a + 1) % n]); } }
    const Box bPre { 685, 86, 100, 40 }, bVol { 760, 17, 262, 42 }, bSkin { 606, 16, 72, 44 }, bMan { 920, 390, 102, 46 }, bGive { 920, 444, 102, 46 }, bPrev { 176, 16, 44, 44 }, bNext { 448, 16, 44, 44 }, bName { 224, 16, 220, 44 }, bOu { 18, 502, 68, 66 }, bOd { 18, 594, 68, 66 };
    Box bDial(int i) const { return { scr.x + 14 + i * 146.f, scr.y + 324, 144, 94 }; }
    static constexpr float KX = 96, KW = 926, KY = 502, KH = 158;
    Box bWhite(int i) const { const float s = (KW + 5) / 14; return { KX + i * s, KY + 62, s - 5, KH - 62 }; }
    Box bBlack(int i) const { const float s = (KW + 5) / 14; return { KX + BK[i][0] * s - 2.5f - 31, KY, 62, 58 }; }
    Box bItem(int i) const { return { 70 + (i % 3) * 304.f, 132 + (i / 3) * 70.f, 292, 60 }; }

    int param(int i) const { return fxed >= 0 ? P_FX + fxed * 4 + i : page == 4 ? vp(i) : page == 3 ? lp(L_RATE + i) : page == 2 ? P_ENV + i : P_SYN + eng() * 4 + i + (page == 1 ? 4 : 0); }
    const char* label(int i) const { static const char* LN[4] = { "Speed", "Amount", "Shape", "Destination" }, *VN[4] = { "Portamento", "Detune", "Voices", "Mode" }; return fxed >= 0 ? FXD[fxed].d[i] : page == 4 ? VN[i] : page == 3 ? LN[i] : page == 2 ? ENVN[i] : ENG[eng()].d[i + (page == 1 ? 4 : 0)]; }
    void set(int p, float v, bool gesture = true) { if (gesture) editParameter(p, true); val[p] = v; setParameterValue(p, v); if (gesture) editParameter(p, false); repaint(); }
    int preset() const { for (int i = 0; i < NPRESET; i++) { const Preset& q = FACT[i]; if (q.eng != eng()) continue; bool ok = true; for (int j = 0; j < ENG[q.eng].n; j++) ok &= fabsf(val[P_SYN + q.eng * 4 + j] - q.p[j] * 100) < .2f; for (int j = 0; j < 4; j++) ok &= fabsf(val[P_ENV + j] - q.env[j] * 100) < .2f; if (ok) return i; } return -1; }
    void load(int i) { const Preset& q = FACT[(i + NPRESET) % NPRESET]; stopNote(); set(P_ENG, q.eng); for (int j = 0; j < ENG[q.eng].n; j++) set(P_SYN + q.eng * 4 + j, q.p[j] * 100); for (int j = 0; j < 4; j++) set(P_ENV + j, q.env[j] * 100); if (val[lp(L_ON)] > .5f) set(lp(L_ON), 0); if (q.eng != 5) for (int j = 0; j < NVOICE; j++) if (val[vp(j)] != VDEF[j]) set(vp(j), VDEF[j]); fxed = -1; page = 0; menu = false; repaint(); }
    void stopNote() { if (note >= 0) { sendNote(0, note, 0); note = -1; } }
    int keyAt(double x, double y, float& v) const { for (int i = 0; i < 10; i++) { const Box b = bBlack(i); if (b.in(x, y)) { v = (y - b.y) / b.h; return base + BK[i][1]; } } for (int i = 0; i < 14; i++) { const Box b = bWhite(i); if (b.in(x, y)) { v = (y - b.y) / b.h; return base + WK[i]; } } return -1; }

    // the metal front. Pictures: 3.1 pixels make one unit; each spills its shadow around the piece and stretches as nine slices.
    int ink() const { return light ? 0x0E0F11 : 0xE9E6DE; } int mut() const { return light ? 0x3A3D43 : 0xA4A7AD; } int vio() const { return light ? 0x8E6BFF : 0xA98BFF; }
    void slices(int im, const Box& b, const float (&pad)[4], const float (&cut)[4]) { // left, top, right, bottom, in picture pixels
        const Size<uint> z = img[im].getSize(); const float iw = z.getWidth(), ih = z.getHeight(), u = 3.102f, q = k(); if (iw < 1) return;
        auto X = [&](float v) { return roundf(ox() + v * q); }; auto Y = [&](float v) { return roundf(oy() + v * q); };
        const float dx[4] = { X(b.x - pad[0] / u), X(b.x + (cut[0] - pad[0]) / u), X(b.x + b.w - (cut[2] - pad[2]) / u), X(b.x + b.w + pad[2] / u) }, dy[4] = { Y(b.y - pad[1] / u), Y(b.y + (cut[1] - pad[1]) / u), Y(b.y + b.h - (cut[3] - pad[3]) / u), Y(b.y + b.h + pad[3] / u) };
        const float sx[4] = { 0, cut[0], iw - cut[2], iw }, sy[4] = { 0, cut[1], ih - cut[3], ih };
        save(); resetTransform(); for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) { const float w = dx[i + 1] - dx[i], h = dy[j + 1] - dy[j]; if (w < 1 || h < 1) continue; const float fx = w / (sx[i + 1] - sx[i]), fy = h / (sy[j + 1] - sy[j]);
            beginPath(); rect(dx[i], dy[j], w, h); fillPaint(imagePattern(dx[i] - sx[i] * fx, dy[j] - sy[j] * fy, iw * fx, ih * fy, 0, img[im], 1)); fill(); } restore();
    }
    void pic(int im, float cx, float cy, float size, float sh = 0) { const float h = sh > 0 ? sh : size; beginPath(); rect(cx - size / 2, cy - h / 2, size, h); fillPaint(imagePattern(cx - size / 2, cy - h / 2, size, h, 0, img[im], 1)); fill(); }
    void metal(float x, float y, float w, float h) { const float s = std::max(w / 1332, h / 890); beginPath(); rect(x, y, w, h); fillPaint(imagePattern(x + (w - 1332 * s) / 2, y, 1332 * s, 890 * s, 0, img[light ? IMG_LT_PANEL : IMG_PANEL], 1)); fill(); }
    void halo(const Box& b, int c) { const float g = 14; beginPath(); rect(b.x - g, b.y - g, b.w + 2 * g, b.h + 2 * g); fillPaint(boxGradient(b.x - 2, b.y - 2, b.w + 4, b.h + 4, 10, g, hex(c, .75f), hex(c, 0))); fill(); }
    void rim(const Box& b, int c, float tint) { beginPath(); roundedRect(b.x, b.y, b.w, b.h, 9); fillColor(hex(c, tint)); fill(); beginPath(); roundedRect(b.x - .8f, b.y - .8f, b.w + 1.6f, b.h + 1.6f, 9.5f); strokeColor(hex(c)); strokeWidth(1.7f); stroke(); }
    static constexpr float PAD[4] = { 24, 16, 40, 56 }, CUT[4] = { 56, 48, 72, 92 }, BPAD[4] = { 60, 48, 88, 112 }, BCUT[4] = { 120, 108, 148, 172 };
    void key(const Box& b, int lit = -1) { if (lit >= 0) halo(b, lit); slices(light ? IMG_LT_KEY : IMG_KEY, b, PAD, CUT); if (lit >= 0) rim(b, lit, light ? .45f : .17f); }
    int on(int c) const { return light ? 0x0E0F11 : mixc(0xFFFFFF, c, .78f); }
    void plate(const Box& b, float r) { box(b, r, SCR); beginPath(); roundedRect(b.x + .5f, b.y + .5f, b.w - 1, b.h - 1, r); strokeColor(hex(EDGE)); strokeWidth(1); stroke(); }
    // drawing helpers
    void box(const Box& b, float r, int c) { beginPath(); roundedRect(b.x, b.y, b.w, b.h, r); fillColor(hex(c)); fill(); }
    void txt(float x, float y, const char* s, float size, int c, int al = ALIGN_LEFT | ALIGN_MIDDLE, bool bold = true) { fontFaceId(bold ? bd : md); fontSize(size); textAlign(al); fillColor(hex(c)); text(x, y, s, nullptr); }
    void mid(const Box& b, const char* s, float size, int c) { txt(b.x + b.w / 2, b.y + b.h / 2, s, size, c, ALIGN_CENTER | ALIGN_MIDDLE); }
    void tri(float x, float y, float s, int dir, int c) { beginPath(); const float a = dir * 1.5707963f; for (int i = 0; i < 3; i++) { const float q = a + i * 2.0943951f; const float px = x + cosf(q) * s, py = y + sinf(q) * s; i ? lineTo(px, py) : moveTo(px, py); } closePath(); fillColor(hex(c)); fill(); }
    // the DAFONK mark, redrawn from its official vector file (512 x 512)
    void mark(float x, float y, float size) {
        save(); translate(x, y); scale(size / 512, size / 512); beginPath(); roundedRect(0, 0, 512, 512, 113); fillColor(hex(0x2B0D66)); fill();
        translate(107.5f, 95.5f); scale(1.605f, 1.605f); lineJoin(MITER); lineCap(BUTT); strokeWidth(12);
        for (int i = 0; i < 3; i++) { const float o = 6 + i * 24.f, r = 94 - i * 24.f; beginPath(); moveTo(o, o); lineTo(85, o); arc(85, 100, r, -1.5707963f, 1.5707963f, CW); lineTo(o, 200 - o); closePath(); strokeColor(hex(i == 1 ? 0xF0E6FF : 0xA974FF)); stroke(); }
        restore();
    }
    // the DAFONK Donate icon, redrawn from ../donate.svg (512 x 512): keep the two the same
    void donate(float x, float y, float size) {
        save(); translate(x, y); scale(size / 512, size / 512); beginPath(); roundedRect(0, 0, 512, 512, 113); fillColor(hex(0x2B0D66)); fill();
        beginPath(); moveTo(256, 424); bezierTo(256, 424, 84, 318, 84, 200); bezierTo(84, 146, 124, 108, 172, 108); bezierTo(208, 108, 240, 128, 256, 162); bezierTo(272, 128, 304, 108, 340, 108); bezierTo(388, 108, 428, 146, 428, 200); bezierTo(428, 318, 256, 424, 256, 424); closePath(); strokeColor(hex(0xA974FF)); strokeWidth(30); lineJoin(ROUND); stroke();
        beginPath(); moveTo(256, 354); bezierTo(256, 354, 142, 280, 142, 206); bezierTo(142, 180, 160, 164, 182, 164); bezierTo(214, 164, 240, 188, 256, 222); bezierTo(272, 188, 298, 164, 330, 164); bezierTo(352, 164, 370, 180, 370, 206); bezierTo(370, 280, 256, 354, 256, 354); closePath(); fillColor(hex(0xFF5C78)); fill(); restore();
    }
    void dial(int i) {
        const bool idle = voicy() && (i == 1 || i == 2) && vv(V_MODE) != 3; if (idle) globalAlpha(.4f); dialFace(i); if (idle) globalAlpha(1);
    }
    void dialFace(int i) {
        const Box b = bDial(i); const int p = param(i); const float v = frac(i), cx = b.x + 44, cy = b.y + 50, D = 50; const int lamp = light ? DEEP[i] : KNOB[i], c = light ? ink() : lamp, lit = (int)(v * 10 + .5f);
        lineCap(BUTT); for (int t = 0; t <= 10; t++) { const float a = (135 + 27 * t) * .01745329f, ca = cosf(a), sa = sinf(a); for (int g = t <= lit ? 0 : 1; g < 2; g++) { beginPath(); moveTo(cx + ca * D * .68f, cy + sa * D * .68f); lineTo(cx + ca * D * .82f, cy + sa * D * .82f); strokeColor(t <= lit ? hex(lamp, g ? 1 : .28f) : hex(light ? 0x85888E : 0x80828A)); strokeWidth(g ? 2.3f : 6); stroke(); } }
        pic((light ? IMG_LT_KNOB1 : IMG_KNOB1) + i, cx, cy, D * 116 / 52); // the whole knob in the colour of its ticks
        save(); translate(cx, cy - D * .0923f); rotate((-135 + 270 * v) * .01745329f); scale(D / 52, D / 52); beginPath(); moveTo(0, -21); bezierTo(2.6f, -16.6f, 4.6f, -14, 4.6f, -11.4f); arc(0, -11.4f, 4.6f, 0, 3.1415927f, CW); bezierTo(-4.6f, -14, -2.6f, -16.6f, 0, -21); closePath(); strokeColor(hex(0, .6f)); strokeWidth(.9f); stroke(); fillColor(hex(0xD9DBDF)); fill(); restore();
        if (i == 1 || (!wavy() && !voicy())) { // the name alone, level with the knob: only the words and times of the LFO and Voice pages stay
            fontFaceId(md); fontSize(14); textAlign(ALIGN_LEFT | ALIGN_TOP); fillColor(hex(mut())); textLineHeight(.95f); float r[4]; textBoxBounds(b.x + 92, 0, 57, label(i), nullptr, r); textBox(b.x + 92, cy - (r[3] - r[1]) / 2, 57, label(i), nullptr); return;
        }
        if (wavy()) {
            char s[48]; if (i == 0) { const float r = val[p] / 100; const double hz = .05 * pow(400, r); if (lv_(L_SYNC)) snprintf(s, 48, "%s", LRATE[std::min(NLRATE - 1, (int)(r * NLRATE))]); else snprintf(s, 48, hz < 1 ? "%.2f Hz" : "%.1f Hz", hz); } else if (i == 2) snprintf(s, 48, "%s", LSHAPE[std::min(NLSHAPE - 1, lv_(L_SHAPE))]); else destName(s, 48);
            fontFaceId(bd); fontSize(15.5f); fillColor(hex(c)); textLineHeight(1); if (i < 3) { textAlign(ALIGN_LEFT | ALIGN_MIDDLE); text(b.x + 92, b.y + 40, s, nullptr); fontFaceId(md); fontSize(14); textAlign(ALIGN_LEFT | ALIGN_TOP); fillColor(hex(mut())); text(b.x + 92, b.y + 54, label(i), nullptr); } else { textAlign(ALIGN_LEFT | ALIGN_TOP); textBox(b.x + 90, b.y + 34, 64, s, nullptr); } return;
        }
        char s[24]; if (voicy() && i == 0) { const double q = .01 * pow(300, val[p] / 100); if (val[p] <= 0) snprintf(s, 24, "Off"); else snprintf(s, 24, q < 1 ? "%.0f ms" : "%.1f s", q < 1 ? q * 1000 : q); } else if (voicy() && i == 3) snprintf(s, 24, "%s", VMODE[std::min(3, vv(V_MODE))]); else snprintf(s, 24, "%d", (int)(val[p] + .5f)); txt(b.x + 92, b.y + 40, s, 15.5f, c); const char* n = label(i); fontFaceId(md); fontSize(voicy() && i == 0 ? 12.3f : 14); textAlign(ALIGN_LEFT | ALIGN_TOP); fillColor(hex(mut())); textLineHeight(.95f); textBox(b.x + 92, b.y + 54, 57, n, nullptr);
    }
public:
    DrizzleUI() : UI(DISTRHO_UI_DEFAULT_WIDTH, DISTRHO_UI_DEFAULT_HEIGHT) {
        for (int i = 0; i < P_COUNT; i++) val[i] = DrizzlePlugin::def(i);
        md = createFontFromMemory("md", fontMd, fontMdN, false); bd = createFontFromMemory("bd", fontBd, fontBdN, false);
        for (int i = 0; i < IMG_N; i++) img[i] = createImageFromMemory(imgData[i], imgSize[i], IMAGE_GENERATE_MIPMAPS);
        setGeometryConstraints(624, 408, true); const double s = getScaleFactor(); if (s > 1.01) setSize((uint)(W * s), (uint)(H * s)); if (Engine* e = en()) { hitAt = e->hitN; midiAt = e->midiN; }
    }
protected:
    void parameterChanged(uint32_t i, float v) override { if (i < P_COUNT) { val[i] = v; fixPage(); repaint(); } }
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
        const int e = eng(); beginPath(); rect(0, 0, getWidth(), getHeight()); fillColor(hex(light ? 0xCBCCCE : 0x1C1C1E)); fill(); metal(0, 0, getWidth(), getHeight()); save(); translate(ox(), oy()); scale(k(), k());
        for (int i = 0; i < 4; i++) pic(IMG_SCREW, i & 1 ? W - 9 : 9, i & 2 ? H - 9 : 9, 27);
        mark(26, 20, 36); txt(71, 32, "Drizzle", 28, ink()); { char s[24]; snprintf(s, 24, "v%d.%d.%d", DrizzlePlugin::VER[0], DrizzlePlugin::VER[1], DrizzlePlugin::VER[2]); txt(72, 53, s, 13, mut(), ALIGN_LEFT | ALIGN_MIDDLE, false); }
        key(bPrev); tri(bPrev.x + 23, 37, 8, 2, ink()); key(bNext); tri(bNext.x + 21, 37, 8, 0, ink()); plate(bName, 8); const int pr = preset(); mid(bName, pr < 0 ? "Your sound" : FACT[pr].name, 18, AMB);
        { const bool on = now - midiT < .18; if (on) halo({ 514, 34, 8, 8 }, AMB); beginPath(); circle(518, 38, 6.5f); fillColor(hex(0x050505)); fill(); beginPath(); circle(518, 38, 5); fillColor(hex(on ? AMB : 0x3A2A14)); fill(); txt(531, 38, "MIDI in", 15, mut()); }
        key(bSkin); txt(bSkin.x + bSkin.w / 2, 37, "Skin", 16, ink(), ALIGN_CENTER | ALIGN_MIDDLE);
        txt(bVol.x - 4, 38, "Volume", 15, mut(), ALIGN_RIGHT | ALIGN_MIDDLE); { const float v = val[P_VOL] / 100, x = bVol.x + 16, w = bVol.w - 74; for (int i = 0; i <= 10; i++) { beginPath(); rect(x + w * i / 10 - .5f, 27, 1, 22); fillColor(hex(light ? 0x4A4D52 : 0x82848A)); fill(); } box({ x - 4, 35, w + 8, 6 }, 3, 0x050505); pic(IMG_FADER_CAP, x + w * v + 2.5f, 42, 34, 34 * 208.f / 132); char s[8]; snprintf(s, 8, "%d", (int)(val[P_VOL] + .5f)); txt(bVol.x + bVol.w - 6, 38, s, 16, ink(), ALIGN_RIGHT | ALIGN_MIDDLE); }
        for (int i = 0; i < 8; i++) { const Box b = bEng(i); const bool a = ORDER[i] == e; key(b, a ? vio() : -1); txt(b.x + 16, b.y + b.h / 2 - 1, ENG[ORDER[i]].name, 17, a ? on(vio()) : ink()); }
        for (int i = 0; i < 7; i++) { const Box b = bFx(i); const bool a = val[P_FXON + i] > .5f; key(b, a ? AMB : -1); if (i == fxed) { beginPath(); roundedRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6, 12); strokeColor(hex(light ? 0x0E0F11 : 0xFFFFFF)); strokeWidth(1.4f); stroke(); } txt(b.x + 14, b.y + b.h / 2 - 1, FXD[i].name, 16, a ? on(AMB) : ink()); }
        key(bMan); txt(bMan.x + 37, bMan.y + 22, "Manual", 15, ink()); key(bGive); donate(bGive.x + 10, bGive.y + 12, 20); txt(bGive.x + 37, bGive.y + 22, "Donate", 15, ink());
        { const float x = bMan.x + 10, y = bMan.y + 12; beginPath(); moveTo(x + 10, y + 5.2f); bezierTo(x + 8, y + 3.6f, x + 5.3f, y + 3.2f, x + 2.5f, y + 3.4f); lineTo(x + 2.5f, y + 15.2f); bezierTo(x + 5.3f, y + 15, x + 8, y + 15.4f, x + 10, y + 17); bezierTo(x + 12, y + 15.4f, x + 14.7f, y + 15, x + 17.5f, y + 15.2f); lineTo(x + 17.5f, y + 3.4f); bezierTo(x + 14.7f, y + 3.2f, x + 12, y + 3.6f, x + 10, y + 5.2f); closePath(); moveTo(x + 10, y + 5.2f); lineTo(x + 10, y + 17); strokeColor(hex(ink())); strokeWidth(1.7f); lineJoin(ROUND); stroke(); }
        slices(IMG_BEZEL, scr, BPAD, BCUT); const int ac = scenes.pal(e, fxed, 0);
        if (wavy()) {
            const int d = lv_(L_DEST); const float bs = d < 2 ? 0 : d < 10 ? val[P_SYN + e * 4 + std::min(d - 2, ENG[e].n - 1)] / 100 : val[P_FX + d - 10] / 100; Engine* q = en();
            save(); translate(bPic.x, bPic.y); lineCap(ROUND); lineJoin(ROUND); scenes.wave(this, bPic.w, bPic.h, q ? q->cycle.load() : now, lv_(L_ON), lv_(L_SYNC), val[lp(L_AMT)] / 100, lv_(L_SHAPE), d, bs); restore();
            for (int i = 0; i < 3; i++) { const bool on = lv_(i); box(bWave(i), 7, on ? 0x57EFA4 : SC); mid(bWave(i), i == 0 ? (on ? "On" : "Off") : i == 1 ? "Sync" : "Key", 15, on ? SCR : SI); }
        } else if (voicy()) {
            save(); translate(bPic.x, bPic.y); lineCap(ROUND); lineJoin(ROUND); scenes.voice(this, bPic.w, bPic.h, now, e, vv(V_MODE), val[vp(V_PORT)] / 100, val[vp(V_DET)] / 100, vv(V_NUM)); restore();
            for (int i = 0; i < 4; i++) { const bool on = i == vv(V_MODE); box(bMode(i), 7, on ? 0x57EFA4 : SC); mid(bMode(i), VMODE[i], 15, on ? SCR : SI); }
        } else { float v[8] = {}; for (int i = 0; i < 8; i++) v[i] = fxed >= 0 ? (i < 4 ? val[P_FX + fxed * 4 + i] / 100 : 0) : i < ENG[e].n ? val[P_SYN + e * 4 + i] / 100 : 0;
          const Box s { scr.x + 16, scr.y + 60, scr.w - 32, 240 }; save(); scissor(s.x, s.y, s.w, s.h); translate(s.x, s.y); lineCap(ROUND); lineJoin(ROUND); scenes.draw(this, s.w, s.h, now, lv, e, fxed, v); restore(); }
        txt(scr.x + 20, scr.y + 35, fxed >= 0 ? FXD[fxed].name : ENG[e].name, 33, ac, ALIGN_LEFT | ALIGN_MIDDLE, false);
        for (int i = 0; i < tabs(); i++) { static const char* T[5] = { "Sound", "Mix", "Envelope", "LFO", "Voice" }; const bool on = fxed < 0 && tabPage(i) == page; box(bTab(i), 7, on ? ac : SC); mid(bTab(i), T[tabPage(i)], 15.5f, on ? SCR : SI); if (!on && ((tabPage(i) == 3 && lv_(L_ON)) || (tabPage(i) == 4 && (vv(V_MODE) || val[vp(V_PORT)] > 0)))) { const Box b = bTab(i); beginPath(); roundedRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 6); strokeColor(hex(0x57EFA4)); strokeWidth(2); stroke(); } }
        box(bPre, 7, menu ? ac : SC); mid(bPre, "Presets", 15.5f, menu ? SCR : SI);
        for (int i = 0; i < 4; i++) dial(i);
        key(bOu); txt(bOu.x + 25, bOu.y + 32, "Oct", 15, ink(), ALIGN_CENTER | ALIGN_MIDDLE); tri(bOu.x + 51, bOu.y + 34, 7, 3, ink()); key(bOd); txt(bOd.x + 25, bOd.y + 32, "Oct", 15, ink(), ALIGN_CENTER | ALIGN_MIDDLE); tri(bOd.x + 51, bOd.y + 30, 7, 1, ink());
        { char s[24]; snprintf(s, 24, "F%d - E%d", base / 12 - 2, (base + 23) / 12 - 2); txt(52, 582, s, 13, mut(), ALIGN_CENTER | ALIGN_MIDDLE, false); }
        Engine* q = en(); auto down = [&](int n) { return n == note || (q && n >= 0 && n < 128 && (q->held[n >> 5].load() >> (n & 31) & 1)); };
        for (int i = 0; i < 14; i++) { const Box b = bWhite(i); const bool a = down(base + WK[i]); if (a) halo(b, AMB); slices(a ? IMG_IVORY_DOWN : IMG_IVORY, b, PAD, CUT); if (a) rim(b, AMB, .5f); if (WK[i] % 12 == 0 || WK[i] % 12 == 7) txt(b.x + b.w / 2, b.y + b.h - 19, WK[i] % 12 ? "C" : "F", 14, 0x3A3833, ALIGN_CENTER | ALIGN_MIDDLE); }
        for (int i = 0; i < 10; i++) { const Box b = bBlack(i); const bool a = down(base + BK[i][1]); if (a) halo(b, AMB); slices(a ? IMG_PAD_DOWN : IMG_PAD, b, PAD, CUT); if (a) rim(b, AMB, .4f); }
        if (menu) { save(); resetTransform(); scissor(0, oy() + 68 * k(), getWidth(), getHeight()); metal(0, 0, getWidth(), getHeight()); restore(); txt(70, 104, "Presets", 28, ink()); txt(970, 104, "Click outside to close", 15, mut(), ALIGN_RIGHT | ALIGN_MIDDLE, false);
            for (int i = 0; i < NPRESET; i++) { const Box b = bItem(i); const bool a = i == pr; key(b, a ? vio() : -1); txt(b.x + 16, b.y + 21, FACT[i].name, 18, a ? on(vio()) : ink()); txt(b.x + 16, b.y + 41, ENG[FACT[i].eng].name, 14, a ? on(vio()) : mut(), ALIGN_LEFT | ALIGN_MIDDLE, false); } }
        restore();
    }
    bool onMouse(const MouseEvent& ev) override {
        const double x = (ev.pos.getX() - ox()) / k(), y = (ev.pos.getY() - oy()) / k(); if (ev.button != 1) return false;
        if (!ev.press) { if (drag >= 0) { editParameter(drag, false); drag = -1; } stopNote(); repaint(); return true; }
        if (bPrev.in(x, y)) { const int p = preset(); load(p < 0 ? NPRESET - 1 : p - 1); return true; } if (bNext.in(x, y)) { load(preset() + 1); return true; }
        if (bVol.in(x, y)) { drag = P_VOL; editParameter(drag, true); vol(x); return true; }
        if (bSkin.in(x, y)) { light = !light; skinSave(light); repaint(); return true; }
        if (!menu && bMan.in(x, y)) { openManual(getBundlePath()); return true; } if (!menu && bGive.in(x, y)) { openWeb("https://ko-fi.com/dafonk"); return true; }
        if (bName.in(x, y)) { menu = !menu; repaint(); return true; }
        if (menu) { for (int i = 0; i < NPRESET; i++) if (bItem(i).in(x, y)) { load(i); return true; } menu = false; repaint(); return true; }
        if (bPre.in(x, y)) { menu = true; repaint(); return true; }
        for (int i = 0; i < 8; i++) if (bEng(i).in(x, y)) { set(P_ENG, ORDER[i]); fxed = -1; fixPage(); return true; }
        for (int i = 0; i < 7; i++) if (bFx(i).in(x, y)) { const bool on = val[P_FXON + i] > .5f; if (!on) { set(P_FXON + i, 1); fxed = i; } else if (fxed != i) fxed = i; else { set(P_FXON + i, 0); fxed = -1; } repaint(); return true; }
        for (int i = 0; i < tabs(); i++) if (bTab(i).in(x, y)) { page = tabPage(i); fxed = -1; repaint(); return true; }
        if (voicy()) for (int i = 0; i < 4; i++) if (bMode(i).in(x, y)) { set(vp(V_MODE), i); return true; }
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
        for (int i = 0; i < 4; i++) if (bDial(i).in(x, y)) { const int p = param(i); if (voicy() && i > 1) { const float lo = i == 2 ? 2 : 0, hi = i == 2 ? 7 : 3; set(p, std::max(lo, std::min(hi, val[p] + (d > 0 ? 1 : -1)))); } else if (wavy() && i > 1) { editParameter(p, true); if (i == 2) put(2, frac(2) + (d > 0 ? 1.f : -1.f) / NLSHAPE); else { int L[NDEST], n; const int a = destAt(L, n); put(3, (std::max(0, std::min(n - 1, a + (d > 0 ? 1 : -1))) + .5f) / n); } editParameter(p, false); } else set(p, std::max(0.f, std::min(100.f, val[p] + d))); return true; } if (bVol.in(x, y)) { set(P_VOL, std::max(0.f, std::min(100.f, val[P_VOL] + d))); return true; } return false;
    }
};
UI* createUI() { return new DrizzleUI(); }
END_NAMESPACE_DISTRHO
