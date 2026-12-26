// Runs the web app's scenes.js inside the plugin window. GPL-3.0-only.
#pragma once
#include "DistrhoUI.hpp"
#include "data.h"
#include "quickjs/quickjs.h"
START_NAMESPACE_DISTRHO
class Scenes {
    JSRuntime* rt; JSContext* cx; JSValue frame, hitF, palF, lfoF, voiceF; static inline thread_local NanoVG* g = nullptr;
    static double D(JSContext* c, JSValueConst v) { double d = 0; JS_ToFloat64(c, &d, v); return d == d ? d : 0; }
#define FN(n, body) static JSValue n(JSContext* c, JSValueConst, int ac, JSValueConst* av) { float a[8] = {}; for (int i = 0; i < ac && i < 8; i++) a[i] = (float)D(c, av[i]); if (g) { body; } return JS_UNDEFINED; }
    FN(f_save, g->save()) FN(f_restore, g->restore()) FN(f_begin, g->beginPath()) FN(f_close, g->closePath()) FN(f_move, g->moveTo(a[0], a[1])) FN(f_line, g->lineTo(a[0], a[1]))
    FN(f_quad, g->quadTo(a[0], a[1], a[2], a[3])) FN(f_bez, g->bezierTo(a[0], a[1], a[2], a[3], a[4], a[5])) FN(f_arc, g->arc(a[0], a[1], a[2], a[3], a[4], a[5] ? NanoVG::CCW : NanoVG::CW))
    FN(f_ell, g->ellipse(a[0], a[1], a[2], a[3])) FN(f_rr, if (a[4] > 0) g->roundedRect(a[0], a[1], a[2], a[3], a[4]); else g->rect(a[0], a[1], a[2], a[3])) FN(f_tr, g->translate(a[0], a[1])) FN(f_rot, g->rotate(a[0])) FN(f_sc, g->scale(a[0], a[1]))
    FN(f_fill, g->fillColor(Color((int)a[0], (int)a[1], (int)a[2], a[3])); g->fill()) FN(f_stroke, g->strokeColor(Color((int)a[0], (int)a[1], (int)a[2], a[3])); g->strokeWidth(a[4]); g->stroke())
#undef FN
    JSValue call(JSValue f, int n, const double* a) {
        JSValue v[20]; for (int i = 0; i < n; i++) v[i] = JS_NewFloat64(cx, a[i]);
        JS_UpdateStackTop(rt); JSValue r = JS_Call(cx, f, JS_UNDEFINED, n, v); if (JS_IsException(r)) report(); return r;
    }
    void report() { JSValue e = JS_GetException(cx); const char* s = JS_ToCString(cx, e); if (!bad) d_stderr2("Drizzle scene: %s", s ? s : "?"); if (s) JS_FreeCString(cx, s); JS_FreeValue(cx, e); bad = true; }
public:
    bool bad = false;
    Scenes() {
        rt = JS_NewRuntime(); JS_SetMaxStackSize(rt, 256 * 1024); JS_SetMemoryLimit(rt, 64 << 20); cx = JS_NewContext(rt);
        JSValue gl = JS_GetGlobalObject(cx), n = JS_NewObject(cx); auto add = [&](const char* k, JSCFunction* f, int len) { JS_SetPropertyStr(cx, n, k, JS_NewCFunction(cx, f, k, len)); };
        add("save", f_save, 0); add("restore", f_restore, 0); add("beginPath", f_begin, 0); add("closePath", f_close, 0); add("moveTo", f_move, 2); add("lineTo", f_line, 2); add("quadTo", f_quad, 4); add("bezierTo", f_bez, 6); add("arc", f_arc, 6); add("ellipse", f_ell, 4); add("roundRect", f_rr, 5); add("translate", f_tr, 2); add("rotate", f_rot, 1); add("scale", f_sc, 2); add("fill", f_fill, 4); add("stroke", f_stroke, 5);
        JS_SetPropertyStr(cx, gl, "N", n); JSValue r = JS_Eval(cx, scenesJs, scenesLen, "scenes.js", JS_EVAL_TYPE_GLOBAL); if (JS_IsException(r)) report(); JS_FreeValue(cx, r);
        frame = JS_GetPropertyStr(cx, gl, "frame"); hitF = JS_GetPropertyStr(cx, gl, "hit"); palF = JS_GetPropertyStr(cx, gl, "pal"); lfoF = JS_GetPropertyStr(cx, gl, "lfo"); voiceF = JS_GetPropertyStr(cx, gl, "voice"); JS_FreeValue(cx, gl);
    }
    ~Scenes() { JS_FreeValue(cx, frame); JS_FreeValue(cx, hitF); JS_FreeValue(cx, palF); JS_FreeValue(cx, lfoF); JS_FreeValue(cx, voiceF); JS_FreeContext(cx); JS_FreeRuntime(rt); }
    void hit(int n, double t) { const double a[2] = { (double)n, t }; JS_FreeValue(cx, call(hitF, 2, a)); }
    int pal(int e, int fx, int i) { const double a[3] = { (double)e, (double)fx, (double)i }; JSValue r = call(palF, 3, a); int32_t v = 0x57EFA4; if (!JS_IsException(r)) JS_ToInt32(cx, &v, r); JS_FreeValue(cx, r); return v; }
    void wave(NanoVG* vg, float w, float h, double at, bool on, bool sync, float amt, int shape, int dest, float base) { if (bad) return; g = vg; const double a[9] = { w, h, at, (double)on, (double)sync, amt, (double)shape, (double)dest, base }; JS_FreeValue(cx, call(lfoF, 9, a)); g = nullptr; }
    void voice(NanoVG* vg, float w, float h, double t, int e, int m, float port, float det, int n) { if (bad) return; g = vg; const double a[8] = { w, h, t, (double)e, (double)m, port, det, (double)n }; JS_FreeValue(cx, call(voiceF, 8, a)); g = nullptr; }
    void draw(NanoVG* vg, float w, float h, double t, float lv, int e, int fx, const float* v) {
        if (bad) return; g = vg; double a[14] = { w, h, t, lv, (double)e, (double)fx }; for (int i = 0; i < 8; i++) a[6 + i] = v[i];
        JS_FreeValue(cx, call(frame, 14, a)); g = nullptr;
    }
};
END_NAMESPACE_DISTRHO
