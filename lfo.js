// Drizzle: one slow wave per tape track. Used by the audio thread and by the export, so both sound the same. GPL-3.0-only.
// The wave is worked out from the place on the tape, never from a clock: a bar always sounds the same, and synced waves sit on the bar lines.
globalThis.DrizzleLFO = (() => {
  const SR = 44100, TAU = Math.PI * 2, { floor, sin, cos, PI, min, max } = Math;
  const SHAPES = ['Sine', 'Triangle', 'Ramp', 'Saw', 'Square', 'Steps', 'Drift'], DESTS = ['Volume', 'Pan', 'Filter', 'Pitch'];
  const RATES = [['4 bars', 16], ['2 bars', 8], ['1 bar', 4], ['1/2', 2], ['1/4', 1], ['1/8', .5], ['1/8 T', 1 / 3], ['1/16', .25], ['1/32', .125]]; // in beats
  const fresh = () => ({ on: false, sync: true, rate: .45, amt: .5, shape: 0, dest: 0 });
  const rnd = (i) => { const x = sin(i * 127.1 + 11.7) * 43758.5453; return (x - floor(x)) * 2 - 1; };
  const val = (k) => { const c = floor(k / 4), j = k - c * 4; return j < 2 ? rnd(c * 2 + j) : -rnd(c * 2 + j - 2); }; // every group of four adds up to zero, so pitch never drifts away
  const rateOf = (o) => RATES[min(RATES.length - 1, floor(o.rate * RATES.length))], hz = (o, bpm) => o.sync ? bpm / 60 / rateOf(o)[1] : .05 * 400 ** o.rate;
  // the wave, from -1 to 1. x counts cycles
  function wave(s, x) {
    const p = x - floor(x);
    if (s === 0) return sin(TAU * p); if (s === 1) return p < .25 ? 4 * p : p < .75 ? 2 - 4 * p : 4 * p - 4; if (s === 2) return 2 * p - 1; if (s === 3) return 1 - 2 * p; if (s === 4) return p < .5 ? 1 : -1;
    const k = floor(x * 4), f = x * 4 - k, a = val(k); return s === 5 ? a : a + (val(k + 1) - a) * (1 - cos(PI * f)) / 2;
  }
  // the area under the wave: how far the play head of a track leans ahead or behind when the wave bends its pitch
  function area(s, x) {
    const c = floor(x), p = x - c;
    if (s === 0) return -cos(TAU * p) / TAU; if (s === 1) return (p < .25 ? 2 * p * p : p < .75 ? 2 * p - 2 * p * p - .25 : 2 * p * p - 4 * p + 2) - .125; if (s === 2) return p * p - p + 1 / 6; if (s === 3) return p - p * p - 1 / 6; if (s === 4) return (p < .5 ? p : 1 - p) - .25;
    const j = min(3, floor(p * 4)), f = p * 4 - j, v = (i) => val(c * 4 + i); let sum = 0;
    if (s === 5) { for (let i = 0; i < j; i++) sum += v(i); return (sum + v(j) * f) / 4; }
    for (let i = 0; i < j; i++) sum += (v(i) + v(i + 1)) / 2; const a = v(j); return (v(0) / 2 + sum + a * f + (v(j + 1) - a) * (f - sin(PI * f) / PI) / 2) / 4;
  }
  const read = (ch, p) => { if (p < 0) return 0; const k = floor(p), f = p - k, c = floor(k / SR), j = k - c * SR, d = ch[c], a = d ? d[j] : 0, e = j + 1 < SR ? d : ch[c + 1], b = e ? e[j + 1 < SR ? j + 1 : 0] : 0; return a + (b - a) * f; };
  const HOP = 16, LEAN = 2000; // a slow wave bends the pitch less, so a track never leans more than 45 ms away from the others
  class Voice { // one track being moved. T: ch, on (volume, 0 when muted), pan, lfo
    constructor(l, r) { this.g = 1; this.l = l; this.r = r; this.f = .9; this.m = 0; this.o = 0; this.s1 = this.s2 = 0; this.n = 0; this.left = 40; this.L = this.R = 0; }
    aim(T, p, bpm) {
      const o = T.lfo, A = o.on ? o.amt : 0, x = p / SR * hz(o, bpm), w = wave(o.shape, x), d = o.on ? o.dest : -1; let pan = T.pan;
      this.tg = d === 0 ? 1 - A * (1 - w) / 2 : 1; if (d === 1) pan = max(-1, min(1, pan + A * w)); const a = (pan + 1) * PI / 4; this.tl = T.on * cos(a); this.tr = T.on * sin(a);
      this.tm = d === 2 && A > 0 ? 1 : 0; this.tf = d === 2 ? Math.tan(PI * 14000 * 2 ** (-A * 6 * (1 - w) / 2) / SR) : this.f;
      this.to = d === 3 ? min(A * A * .12, LEAN * hz(o, bpm) / (SR * .5)) * SR / hz(o, bpm) * area(o.shape, x) : 0;
      this.left = o.on ? 40 : this.left - 1; // after switching off, glide back to the plain sound first
    }
    snap(T, p, bpm) { this.aim(T, p, bpm); this.g = this.tg; this.l = this.tl; this.r = this.tr; this.f = this.tf; this.m = this.tm; this.o = this.to; return this; }
    tick(T, p, bpm) {
      if (this.n++ % HOP === 0) this.aim(T, p, bpm); const q = .01;
      this.g += (this.tg - this.g) * q; this.l += (this.tl - this.l) * q; this.r += (this.tr - this.r) * q; this.m += (this.tm - this.m) * q; this.f += (this.tf - this.f) * q; this.o += (this.to - this.o) * q;
      let s = read(T.ch, p + this.o); const g = this.f, a = 1 / (1 + g * (g + .9)), h = (s - this.s2 - this.s1 * (g + .9)) * a, b = h * g + this.s1; this.s1 = h * g + b; const y = b * g + this.s2; this.s2 = b * g + y;
      s = (s + (y - s) * this.m) * this.g; this.L = s * this.l; this.R = s * this.r;
    }
  }
  return { SHAPES, DESTS, RATES, fresh, wave, area, hz, rateOf, Voice };
})();
