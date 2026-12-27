// Drizzle audio thread: synth core (WebAssembly) + 8-track tape. GPL-3.0-only.
const CH = 44100, SECS = 360, LEN = CH * SECS, NT = 8;
class Drizzle extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const env = { fmod: (a, b) => a % b, exp2: (a) => 2 ** a };
    for (const k of ['sin', 'cos', 'tan', 'tanh', 'exp', 'log', 'pow', 'log2', 'atan', 'log10']) env[k] = Math[k];
    this.x = new WebAssembly.Instance(new WebAssembly.Module(o.processorOptions.wasm), { env }).exports;
    this.x.init();
    this.y = new WebAssembly.Instance(new WebAssembly.Module(o.processorOptions.wasm), { env }).exports; this.y.init(); // a second copy, only for the effects of the master section
    this.TL = new Float32Array(this.y.memory.buffer, this.y.out_l(), 128); this.TR = new Float32Array(this.y.memory.buffer, this.y.out_r(), 128); this.mx = new Array(7).fill(false); this.mt = 0; this.ms = DrizzleMaster.make(); // EQ before them, levels and drive after
    this.L = new Float32Array(this.x.memory.buffer, this.x.out_l(), 128);
    this.R = new Float32Array(this.x.memory.buffer, this.x.out_r(), 128);
    this.tr = Array.from({ length: NT }, () => ({ ch: new Array(SECS), g: 0.8, pan: 0, mute: false, solo: false, gl: 0.57, gr: 0.57, tl: 0.57, tR: 0.57 }));
    this.pos = 0; this.sp = 0; this.speed = 1; this.rev = false; this.play = false; this.rec = false; this.arm = 0;
    this.loop = false; this.in = 0; this.out = CH * 8; this.w = -1; this.prev = 0; this.comp = 0;
    this.undo = []; this.cur = null; this.clip = null; this.n = 0; this.pk = 0; this.click = false; this.bpm = 92; this.ck = 1e9; this.ckf = 0; this.vol = 0.8;
    this.q = { on: false, kind: 'list', steps: [], len: 16, rate: 7190, swing: 0, gate: 0.5, dir: 0, oct: 1, lens: [3, 4, 5, 7], chance: 1, bounce: 0 }; this.held = []; this.lanes = []; this.lane = this.next = this.back = null; this.free = 0; this.qi = null; this.cnt = 0; this.offs = [];
    this.lastDirty = -1; this.als = []; // album sides being played: at most one, plus those fading out
    this.eng = 0; this.P = []; this.F = []; this.lf = []; this.lc = 0; this.lx = 0; this.bd = 0; this.md = 0; this.vb = 0; // the waves: base values of the dials, wave of each synth, free clock, cycle now
    this.port.onmessage = (e) => this.msg(e.data);
  }
  mix() {
    const solo = this.tr.some((t) => t.solo);
    for (const t of this.tr) { const on = !t.mute && (!solo || t.solo) ? t.g : 0, a = (t.pan + 1) * Math.PI / 4; t.tl = on * Math.cos(a); t.tR = on * Math.sin(a); }
  }
  begin(label) { this.cur = { label, map: new Map() }; }
  touch(t, c, make) {
    const T = this.tr[t], key = t * 1000 + c;
    if (this.cur && !this.cur.map.has(key)) this.cur.map.set(key, T.ch[c] ? T.ch[c].slice() : null);
    if (!T.ch[c] && make) T.ch[c] = new Int16Array(CH);
    return T.ch[c];
  }
  send(t, c) { const d = this.tr[t].ch[c]; this.port.postMessage({ k: 'chunk', t, c, d: d ? d.slice() : null }); }
  end() {
    if (!this.cur) return;
    const u = this.cur; this.cur = null; this.lastDirty = -1;
    if (!u.map.size) return;
    for (const key of u.map.keys()) this.send(Math.floor(key / 1000), key % 1000);
    this.undo.push(u); if (this.undo.length > 5) this.undo.shift();
    this.port.postMessage({ k: 'undo', n: this.undo.length });
  }
  setRec(on) {
    if (on === this.rec) return;
    this.rec = on; this.w = -1;
    if (on) this.begin('rec'); else this.end();
    this.port.postMessage({ k: 'state', play: this.play, rec: this.rec });
  }
  range(t, a, b, f) {
    for (let i = a; i < b;) { const c = Math.floor(i / CH), e = Math.min(b, (c + 1) * CH); f(c, i - c * CH, e - c * CH, i - a); i = e; }
  }
  msg(m) {
    const x = this.x;
    switch (m.k) {
      case 'on': this.lc = 0; x.note_on(m.n, m.v); break;
      case 'off': x.note_off(m.n); break;
      case 'panic': x.all_off(); this.offs = []; if (m.all) this.held = []; break;
      case 'seq': { const was = this.q.on; Object.assign(this.q, m.v); if (this.q.on && !was) { this.free = 0; this.qi = null; this.cnt = 0; } if (!this.q.on && was) this.hush(); break; }
      case 'duo': {
        const L = m.lanes, was = this.lanes.length; this.lanes = L; const last = L[L.length - 1] || null, same = (o) => o && L.find((l) => l.id === o.id);
        if (!last) { this.lane = this.next = this.back = null; break; }
        if (!was) { this.lane = last; this.next = this.back = null; this.go(); }
        else { this.lane = same(this.lane) || this.lane; if (this.back) this.back = same(this.back) || this.back; if (m.fresh && last.id !== this.lane.id) this.next = last; else if (this.next) this.next = same(this.next) || this.next; }
        break; }
      case 'held': { const was = this.held.length; this.held = m.ns; if (!was && m.ns.length) this.go(); break; }
      case 'eng': this.calm(this.eng); this.eng = m.e; x.set_engine(m.e); break;
      case 'lfo': this.calm(m.e); this.lf[m.e] = m.v; break;
      case 'par': (this.P[m.e] ||= [])[m.i] = m.v; x.set_param(m.e, m.i, m.v); break;
      case 'env': x.set_env(m.i, m.v); break;
      case 'voice': x.set_voice(m.e, m.v.m, m.v.port, m.v.det, m.v.n); break;
      case 'fx': this.F[m.e] = m.v; x.set_fx(m.e, ...m.v); break;
      case 'fxon': x.fx_on(m.e, m.on ? 1 : 0); break;
      case 'mfx': this.y.set_fx(m.e, ...m.v); break;
      case 'mfxon': this.mx[m.e] = m.on; this.y.fx_on(m.e, m.on ? 1 : 0); this.mt = 4096; break;
      case 'meq': this.ms.eq(m.on, m.v); break;
      case 'mout': this.ms.out(m.on, m.v); break;
      case 'bend': this.bd = m.v; break;
      case 'mod': this.md = m.v; break;
      case 'smp': { const n = Math.min(m.d.length, CH * 20); x.smp_len(m.drum, 0); new Float32Array(x.memory.buffer, x.smp_ptr(m.drum), n).set(m.d.subarray(0, n)); x.smp_len(m.drum, n);
        if (m.slots) m.slots.forEach((s, i) => x.drum_slot(i, Math.max(0, Math.min(n, s[0])), Math.max(0, Math.min(n, s[1])), s[2], s[3])); break; }
      case 'play': if (m.on && !this.play) this.at = true; this.play = m.on; if (!m.on) this.setRec(false); this.port.postMessage({ k: 'state', play: this.play, rec: this.rec }); break;
      case 'rec': if (m.on) { this.rev = false; if (!this.play) this.at = true; this.play = true; } this.setRec(m.on); break;
      case 'arm': this.setRec(false); this.arm = m.t; break;
      case 'seek': this.setRec(false); this.pos = Math.max(0, Math.min(LEN - 1, m.p)); this.at = true; break;
      case 'speed': this.speed = m.v; break;
      case 'rev': if (m.on) this.setRec(false); this.rev = m.on; break;
      case 'loop': this.loop = m.on; this.in = m.a; this.out = Math.max(m.a + 2000, m.b); break;
      case 'trk': Object.assign(this.tr[m.t], m.v); this.mix(); break;
      case 'comp': this.comp = m.v; break;
      case 'click': this.click = m.on; this.bpm = m.bpm; break;
      case 'vol': this.vol = m.v; break;
      case 'alb': this.als.push({ id: m.id, p: m.p, n: m.n, q: [], g: 1, off: false }); break;
      case 'albd': this.als.find((a) => a.id === m.id)?.q.push(m); break;
      case 'albx': { const a = this.als.find((a) => a.id === m.id); if (a) a.off = true; break; }
      case 'wipe': this.setRec(false); this.play = false; for (let t = 0; t < NT; t++) for (let c = 0; c < SECS; c++) if (this.tr[t].ch[c]) { this.tr[t].ch[c] = undefined; this.send(t, c); }
        this.undo = []; this.pos = 0; this.port.postMessage({ k: 'undo', n: 0 }); this.port.postMessage({ k: 'state', play: false, rec: false }); break;
      case 'load': this.tr[m.t].ch[m.c] = m.d; break;
      case 'get': { const d = this.tr[m.t].ch[m.c]; this.port.postMessage({ k: 'got', id: m.id, d: d ? d.slice() : null }); break; }
      case 'lift': case 'cut': {
        this.setRec(false); const { t, a, b } = m, clip = new Int16Array(b - a), cut = m.k === 'cut';
        if (cut) this.begin('cut');
        this.range(t, a, b, (c, i, j, o) => { if (!this.tr[t].ch[c]) return; const d = cut ? this.touch(t, c) : this.tr[t].ch[c]; clip.set(d.subarray(i, j), o); if (cut) d.fill(0, i, j); });
        const n = clip.length, F = Math.min(200, n >> 1);
        for (let i = 0; i < F; i++) { clip[i] *= i / F; clip[n - 1 - i] *= i / F; }
        this.clip = clip; if (cut) this.end(); this.port.postMessage({ k: 'clip', n }); break; }
      case 'paste': {
        if (!this.clip) break; this.setRec(false); this.begin('paste');
        const a = Math.floor(this.pos), b = Math.min(LEN, a + this.clip.length);
        this.range(m.t, a, b, (c, i, j, o) => this.touch(m.t, c, true).set(this.clip.subarray(o, o + j - i), i)); this.end(); break; }
      case 'write': { // import a whole buffer onto a track, second by second
        if (m.first) { this.setRec(false); this.begin('import'); for (let c = 0; c < SECS; c++) if (this.tr[m.t].ch[c]) { this.touch(m.t, c); this.tr[m.t].ch[c] = undefined; } }
        if (m.d) { this.touch(m.t, m.c); this.tr[m.t].ch[m.c] = m.d; }
        if (m.last) this.end(); break; }
      case 'clear': this.setRec(false); this.begin('clear'); for (let c = 0; c < SECS; c++) if (this.tr[m.t].ch[c]) { this.touch(m.t, c); this.tr[m.t].ch[c] = undefined; } this.end(); break;
      case 'undo': { this.setRec(false); const u = this.undo.pop(); if (!u) break;
        for (const [key, d] of u.map) { const t = Math.floor(key / 1000), c = key % 1000; this.tr[t].ch[c] = d || undefined; this.send(t, c); }
        this.port.postMessage({ k: 'undo', n: this.undo.length }); break; }
    }
  }
  /* ---- sequencers: every step is worked out here so timing never depends on the screen ---- */
  hush() { for (const o of this.offs) this.x.note_off(o.n); this.offs = []; }
  hit(ns, v, i) {
    const q = this.q, len = Math.max(300, q.rate * q.gate); this.x.set_tune(q.tune || 0);
    if (ns.length) this.lc = 0; for (const n of ns) { const o = this.offs.find((o) => o.n === n); if (o) { this.x.note_off(n); o.t = len; } else this.offs.push({ n, t: len }); this.x.note_on(n, ns.length > 1 ? v * 0.75 : v); }
    this.x.set_tune(0); this.port.postMessage({ k: 'sq', i, ns });
  }
  step(i) {
    const q = this.q, H = this.held;
    const T = q.trig, play = !T || !T.length || T[i % T.length];
    if (q.kind === 'list') {
      if (!H.length) return;
      const n = q.len, z = Math.max(1, 2 * n - 2), m = i % z, j = q.dir === 1 ? n - 1 - i % n : q.dir === 2 ? (m < n ? m : z - m) : q.dir === 3 ? Math.floor(Math.random() * n) : i % n, ns = q.steps[j] || [];
      if (ns[0] === -1) { for (const o of this.offs) o.t += q.rate; this.port.postMessage({ k: 'sq', i: j, ns: this.offs.map((o) => o.n) }); return; } // tie: keep the last notes sounding
      this.hit(play ? ns : [], j % 4 ? 0.72 : 0.9, j); return;
    }
    if (q.kind === 'duo') { // up to two keys, each with its own 16 steps
      const j = i % 16;
      if (j === 0) { if (this.back) { this.lane = this.back; this.back = null; } if (this.next) { if (q.mode === 2) this.back = this.lane; this.lane = this.next; this.next = null; } }
      const L = q.mode === 0 ? this.lanes : this.lane ? [this.lane] : []; if (!L.length) return;
      this.hit([...new Set(L.flatMap((l) => l.steps[j]))], j % 4 ? 0.72 : 0.9, j); return;
    }
    if (!H.length || (q.kind === 'arp' && !play)) return;
    if (q.kind === 'arp') {
      const p = q.dir === 4 ? [...H] : [...H].sort((a, b) => a - b), a = []; for (let o = 0; o < q.oct; o++) for (const n of p) { a.push(n + 12 * o); if (q.add) a.push(n + 12 * o + q.add); }
      const n = a.length, k = i, z = Math.max(1, 2 * n - 2), m = k % z;
      const j = q.dir === 1 ? n - 1 - (k % n) : q.dir === 2 ? (m < n ? m : z - m) : q.dir === 3 ? Math.floor(Math.random() * n) : k % n;
      this.hit([a[j]], k % 4 ? 0.7 : 0.88, j);
    } else H.slice(0, 8).forEach((n, d) => { // rain: each note falls on its own loop length, then bounces more softly
      const L = q.lens[d % q.lens.length] + (d >= q.lens.length ? 1 : 0), m = i % L, w = [0, -1, 1, 2][m] ?? -1; if (w < 0 || w > q.bounce) return;
      if (Math.random() <= q.chance) this.hit([n], [0.85, 0.5, 0.32][w], d);
    });
  }
  // where we are on the tempo grid: the tape when it runs, a free clock otherwise
  grid() {
    const q = this.q, tape = this.play && !this.rev, c = tape ? this.pos : this.free, two = q.rate * 2, pair = Math.floor(c / two), r = c - pair * two, L = q.rate * (1 + q.swing), odd = r >= L;
    return { tape, i: pair * 2 + (odd ? 1 : 0), into: odd ? r - L : r };
  }
  // a key was pressed: always start from step 1. With the tape running, a press just after a beat starts at once, otherwise it waits for the next step
  go() {
    this.cnt = 0; if (!(this.play && !this.rev)) { this.free = 0; this.qi = null; return; }
    const g = this.grid(); this.qi = g.into < this.q.rate * 0.35 ? null : g.i;
  }
  seq(N) {
    for (let j = this.offs.length - 1; j >= 0; j--) if ((this.offs[j].t -= N) <= 0) { this.x.note_off(this.offs[j].n); this.offs.splice(j, 1); }
    if (!this.q.on) return;
    const { tape, i } = this.grid(); this.free = tape ? 0 : this.free + N;
    const key = tape ? i : -2 - i; if (key !== this.qi) { this.qi = key; this.step(this.cnt++); }
  }
  /* ---- the slow waves: they move dials of the sound itself, so they are part of what gets recorded ---- */
  calm(e) { // put everything the wave of this synth was moving back where the dial stands
    const d = this.lf[e]?.dest; if (!d) return; if (d[0] === 'p' && d !== 'pitch') { const v = this.P[e]?.[+d[1]]; if (v !== undefined) this.x.set_param(e, +d[1], v); } if (d[0] === 'f') { const v = this.F[+d[1]]; if (v) this.x.set_fx(+d[1], ...v); }
  }
  waves(N) {
    const W = DrizzleLFO, x = this.x, tape = this.play && !this.rev; let bend = this.bd, gain = 1; this.lc += N;
    if (this.md) { this.vb = (this.vb + N * 5.5 / CH) % 1; bend += this.md * 0.4 * Math.sin(6.2832 * this.vb); }
    for (let e = 0; e < this.lf.length; e++) {
      const o = this.lf[e], mine = e === this.eng; if (!o || !(o.on || mine)) continue;
      const c = (o.key || !tape ? this.lc : this.pos) / CH * W.hz(o, this.bpm); if (mine) this.lx = c; if (!o.on) continue; const w = W.wave(o.shape, c), d = o.dest;
      if (d === 'vol') { if (mine) gain = W.gain(o, w); } else if (d === 'pitch') { if (mine) bend += W.bend(o, w); }
      else if (d[0] === 'p') { const i = +d[1], v = this.P[e]?.[i]; if (v !== undefined) x.set_param(e, i, W.dial(v, o, w)); }
      else if (mine && this.F[+d[1]]) { const v = [...this.F[+d[1]]], i = +d[3]; v[i] = W.dial(v[i], o, w); x.set_fx(+d[1], ...v); }
    }
    x.set_bend(bend); x.set_gain(gain);
  }
  write(i, v) {
    i -= this.comp; if (i < 0 || i >= LEN) return;
    const c = (i / CH) | 0, d = this.touch(this.arm, c, true), j = i - c * CH, s = d[j] + v * 32767;
    d[j] = s > 32767 ? 32767 : s < -32768 ? -32768 : s;
    if (this.lastDirty >= 0 && this.lastDirty !== c) this.send(this.arm, this.lastDirty);
    this.lastDirty = c;
  }
  album(a, A, B, N) { // true when it is over. A piece that is late makes it wait, not skip
    for (let i = 0; i < N; i++) {
      if (a.off && (a.g -= 0.005) <= 0) return true;
      if (a.p >= a.n) { this.port.postMessage({ k: 'albe', id: a.id }); return true; }
      while (a.q.length && a.p >= a.q[0].at + a.q[0].d.length / 2) a.q.shift();
      const m = a.q[0]; if (!m) { if (a.off) return true; return false; }
      const j = (a.p++ - m.at) * 2; A[i] += m.d[j] / 32768 * a.g; B[i] += m.d[j + 1] / 32768 * a.g;
    }
    return false;
  }
  process(_, outs) {
    const o = outs[0], A = o[0], B = o[1] || o[0], N = A.length;
    this.seq(N); this.waves(N); this.x.render(N);
    const { L, R, TL, TR, tr } = this, target = this.play ? (this.rev ? -this.speed : this.speed) : 0, beat = CH * 60 / this.bpm;
    let pk = this.pk, hit = -1; TL.fill(0); TR.fill(0);
    for (let i = 0; i < N; i++) {
      this.sp += (target - this.sp) * 0.0012; if (Math.abs(target - this.sp) < 1e-4) this.sp = target;
      const m = (L[i] + R[i]) * 0.5; let l = 0, r = 0; // m: what is recorded, always without the tape and its effects
      if (this.sp !== 0) {
        const p = this.pos, k = Math.floor(p), f = p - k, c = (k / CH) | 0, j = k - c * CH;
        for (let t = 0; t < NT; t++) {
          const T = tr[t]; T.gl += (T.tl - T.gl) * 0.002; T.gr += (T.tR - T.gr) * 0.002;
          const d = T.ch[c]; let a = 0, b = 0;
          if (d) a = d[j];
          if (j + 1 < CH) { if (d) b = d[j + 1]; } else { const e = T.ch[c + 1]; if (e) b = e[0]; }
          if (a || b) { const s = (a + (b - a) * f) / 32768 * 1.3; l += s * T.gl; r += s * T.gr; }
        }
        TL[i] = l; TR[i] = r;
        if (this.rec && this.sp > 0) { // write two samples behind the play head so slow tape never re-reads fresh audio
          const z = k - 2;
          if (this.w < 0 || this.w > z) this.w = z;
          else { const span = z - this.w; for (let q = 1; q <= span; q++) this.write(this.w + q, this.prev + (m - this.prev) * q / span); this.w = z; }
        }
        let n = p + this.sp;
        if (this.click) { const b0 = Math.floor(p / beat), b1 = Math.floor(n / beat); if (b0 !== b1 || p === 0 || (this.at && p - b0 * beat < 1.5)) { hit = i; this.ckf = Math.max(b0, b1) % 4 === 0 ? 1760 : 1100; } } this.at = false; // at: starting right on a beat clicks too
        if (this.loop) { if (this.sp > 0 && n >= this.out && p < this.out) { n = this.in; this.w = -1; } else if (this.sp < 0 && n < this.in && p >= this.in) n = this.out - 1; }
        if (n >= LEN - 1 || n < 0) { n = n < 0 ? 0 : LEN - 2; this.play = false; this.sp = 0; this.setRec(false); this.port.postMessage({ k: 'state', play: false, rec: false }); this.pos = n; break; }
        this.pos = n;
      }
      this.prev = m;
    }
    for (let i = 0; i < N; i++) { TL[i] += L[i]; TR[i] += R[i]; } // the synth joins the tape here: the master section works on everything you hear, and never on what is recorded
    this.ms.pre(TL, TR, N); if (this.mx.some(Boolean) || (this.mt -= N) > 0) this.y.fx_run(N); this.ms.post(TL, TR, N);
    for (let i = 0; i < N; i++) {
      let l = TL[i], r = TR[i]; if (i === hit) this.ck = 0;
      if (this.ck < 1500) { const s = Math.sin(this.ck * this.ckf * 2 * Math.PI / CH) * (1 - this.ck / 1500) ** 2 * 0.25; l += s; r += s; this.ck++; }
      l *= this.vol; r *= this.vol;
      l = l > 3 ? 1 : l < -3 ? -1 : l * (27 + l * l) / (27 + 9 * l * l); r = r > 3 ? 1 : r < -3 ? -1 : r * (27 + r * r) / (27 + 9 * r * r);
      A[i] = l; B[i] = r; const q = Math.abs(l); if (q > pk) pk = q;
    }
    if (this.als.length) this.als = this.als.filter((a) => !this.album(a, A, B, N));
    this.pk = pk;
    if ((this.n += N) >= 1408) { this.n = 0; const a = this.als.find((a) => !a.off); this.port.postMessage({ k: 'pos', a: a && [a.id, a.p], x: this.lx, p: this.pos, s: this.sp, v: pk, w: this.L.slice(0, 128) }); this.pk = 0; }
    return true;
  }
}
registerProcessor('drizzle', Drizzle);
