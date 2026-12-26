// Drizzle: the slow wave of each synth. Shared by the audio thread and the screen. GPL-3.0-only.
globalThis.DrizzleLFO = (() => {
  const TAU = Math.PI * 2, { floor, sin, cos, PI, min } = Math;
  const SHAPES = ['Sine', 'Triangle', 'Ramp', 'Saw', 'Square', 'Steps', 'Drift'];
  const RATES = [['4 bars', 16], ['2 bars', 8], ['1 bar', 4], ['1/2', 2], ['1/4', 1], ['1/8', .5], ['1/8 T', 1 / 3], ['1/16', .25], ['1/32', .125]]; // in beats
  // key: start again at every note. dest: vol, pitch, p0 to p7 (a dial of the synth), f0.0 to f6.3 (a dial of an effect)
  const fresh = () => ({ on: false, sync: true, key: false, rate: .45, amt: .5, shape: 0, dest: 'vol' });
  const val = (i) => { const x = sin(i * 127.1 + 11.7) * 43758.5453; return (x - floor(x)) * 2 - 1; };
  const rateOf = (o) => RATES[min(RATES.length - 1, floor(o.rate * RATES.length))], hz = (o, bpm) => o.sync ? bpm / 60 / rateOf(o)[1] : .05 * 400 ** o.rate;
  // the wave, from -1 to 1. x counts cycles
  function wave(s, x) {
    const p = x - floor(x);
    if (s === 0) return sin(TAU * p); if (s === 1) return p < .25 ? 4 * p : p < .75 ? 2 - 4 * p : 4 * p - 4; if (s === 2) return 2 * p - 1; if (s === 3) return 1 - 2 * p; if (s === 4) return p < .5 ? 1 : -1;
    const k = floor(x * 4), f = x * 4 - k, a = val(k); return s === 5 ? a : a + (val(k + 1) - a) * (1 - cos(PI * f)) / 2;
  }
  // what the wave does to a dial, to the volume and to the pitch in semitones
  const dial = (v, o, w) => Math.max(0, min(1, v + w * o.amt * .5)), gain = (o, w) => 1 - o.amt * (1 - w) / 2, bend = (o, w) => w * o.amt ** 3 * 12;
  // the picture, 2d canvas in the app and NanoVG in the plugin. A drop circles at the speed of the wave, the wave runs over the sound now playing, and what it moves is on the right
  function draw(g, W, H, { o, at, wv, base, col }) {
    const GR = '#57EFA4', LV = '#CFCBFA', RE = '#FF5266', BL = '#5A84FF', DI = '#352F5C', dim = o.on ? 1 : .4;
    const w = wave(o.shape, at), my = H / 2, R = min(H * .36, W * .085), x0 = W * .24, x1 = W * .74, xm = (x0 + x1) / 2, amp = H * .42, cx = W * .11, dx = W * .885, S = (s, lw = 1.6) => { g.strokeStyle = s; g.lineWidth = lw; g.stroke(); };
    const arc = (x, y, r, a = 0, b = TAU) => { g.beginPath(); g.arc(x, y, Math.max(.1, r), a, b); }, seg = (a, b, c, d) => { g.moveTo(a, b); g.lineTo(c, d); }, drop = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(x, y - r * 1.7); g.quadraticCurveTo(x + r * 1.4, y + r * .2, x, y + r); g.quadraticCurveTo(x - r * 1.4, y + r * .2, x, y - r * 1.7); g.fill(); };
    g.lineCap = g.lineJoin = 'round'; g.globalAlpha = dim; g.beginPath(); for (const [a, b] of [[cx + R + 8, x0 - 8], [x1 + 8, dx - R - 10]]) for (let x = a; x < b; x += 8) seg(x, my, min(b, x + 1.5), my); S(DI, 2);
    // speed: four ticks when it follows the tempo
    const ph = at - floor(at), a0 = ph * TAU - PI / 2; arc(cx, my, R); S(DI); if (ph > .004) { arc(cx, my, R, -PI / 2, a0); S(GR, 2.4); } if (o.sync) { g.beginPath(); for (let i = 0; i < 4; i++) { const x = cos(i * PI / 2), y = sin(i * PI / 2); seg(cx + x * (R - 9), my + y * (R - 9), cx + x * (R - 3), my + y * (R - 3)); } S(GR); } drop(cx + cos(a0) * R, my + sin(a0) * R, 7, GR);
    // the sound now playing, then the wave between the two lines of its amount
    if (wv) { g.beginPath(); for (let i = 0; i < 128; i++) { const x = x0 + i / 127 * (x1 - x0), y = my - Math.max(-1, min(1, wv[i] * 1.5)) * H * .4; i ? g.lineTo(x, y) : g.moveTo(x, y); } S(DI, 2); }
    const Y = (z) => my - z * o.amt * amp; g.beginPath(); for (const s of [1, -1]) seg(x0, Y(s), x1, Y(s)); S(LV, 1); g.beginPath(); for (let i = 0; i <= 360; i++) { const x = x0 + i / 360 * (x1 - x0), y = Y(wave(o.shape, at + (i / 360 - .5) * 3)); i ? g.lineTo(x, y) : g.moveTo(x, y); } S(RE, 2.4); drop(xm, Y(w) - 2, 9, '#F1EFFF');
    // what moves: rings for the volume, a string for the pitch, otherwise the dial itself, turning around where it is set
    if (o.dest === 'vol') { const l = o.on ? gain(o, w) : 1; g.fillStyle = BL; arc(dx, my, R * .22 + R * .2 * l); g.fill(); for (let i = 1; i < 5; i++) { arc(dx, my, R * (.25 + i * .19)); S(l * 4.2 >= i ? BL : DI, 2); } }
    else if (o.dest === 'pitch') { g.beginPath(); for (const s of [-1, 1]) seg(dx - R, my + s * R * .75, dx + R, my + s * R * .75); S(DI, 2); g.beginPath(); for (let i = 0; i <= 60; i++) { const q = i / 60, y = my - sin(q * TAU * (2.5 + (o.on ? w * o.amt : 0) * 1.5)) * R * .5; i ? g.lineTo(dx - R + q * 2 * R, y) : g.moveTo(dx - R, y); } S(BL, 2.4); }
    else { const v = o.on ? dial(base, o, w) : base, A = (z) => PI / 2 + z * TAU, lo = dial(base, o, -1), hi = dial(base, o, 1); arc(dx, my, R); S(DI, 2); if (hi - lo > .004) { arc(dx, my, R, A(lo), A(hi)); S(col, 5); } g.save(); g.translate(dx, my); g.rotate(v * TAU + PI); g.beginPath(); for (let j = 0; j <= 96; j++) { const a = j / 96 * TAU, r = R * (.7 + .07 * cos(a * 8)); j ? g.lineTo(r * sin(a), -r * cos(a)) : g.moveTo(0, -r); } g.fillStyle = col; g.fill(); drop(0, -R * .36, R * .19, '#0A0B0C'); g.restore(); }
    g.globalAlpha = 1;
  }
  return { SHAPES, RATES, fresh, wave, hz, rateOf, dial, gain, bend, draw };
})();
