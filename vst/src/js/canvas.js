// A small canvas for scenes.js: same calls as in the browser, drawn by the plugin window.
const __c = new Map(), __col = (s) => { let c = __c.get(s); if (!c) { let h = s.slice(1); if (h.length === 3) h = [...h].map((x) => x + x).join(''); c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); __c.set(s, c); } return c; };
const __g = { fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, globalAlpha: 1, lineCap: 'round', lineJoin: 'round', _s: [],
  save() { this._s.push([this.fillStyle, this.strokeStyle, this.lineWidth, this.globalAlpha]); N.save(); },
  restore() { const s = this._s.pop(); if (s) { [this.fillStyle, this.strokeStyle, this.lineWidth, this.globalAlpha] = s; N.restore(); } },
  setTransform() {}, clearRect() {}, clip() {}, beginPath: N.beginPath, closePath: N.closePath, moveTo: N.moveTo, lineTo: N.lineTo, quadraticCurveTo: N.quadTo, bezierCurveTo: N.bezierTo,
  arc(x, y, r, a, b, ccw) { N.arc(x, y, r, a, b, ccw ? 1 : 0); }, ellipse(x, y, a, b) { N.ellipse(x, y, a, b); }, roundRect(x, y, w, h, r) { N.roundRect(x, y, w, h, r || 0); }, rect(x, y, w, h) { N.roundRect(x, y, w, h, 0); },
  translate: N.translate, rotate: N.rotate, scale: N.scale,
  fill() { const c = __col(this.fillStyle); N.fill(c[0], c[1], c[2], this.globalAlpha); }, stroke() { const c = __col(this.strokeStyle); N.stroke(c[0], c[1], c[2], this.globalAlpha, this.lineWidth); },
  strokeRect(x, y, w, h) { N.beginPath(); N.roundRect(x, y, w, h, 0); this.stroke(); }, fillRect(x, y, w, h) { N.beginPath(); N.roundRect(x, y, w, h, 0); this.fill(); } };
let __hits = []; const __pk = __PK__;
globalThis.hit = (n, t) => { __hits.push({ n, t }); if (__hits.length > 24) __hits.shift(); };
globalThis.lfo = (w, h, at, on, sync, amt, shape, dest, base) => { __g._s.length = 0; __g.globalAlpha = 1; const d = dest < 1 ? 'vol' : dest < 2 ? 'pitch' : 'p'; DrizzleLFO.draw(__g, w, h, { o: { on: on > 0, sync: sync > 0, amt, shape, dest: d }, at, wv: null, base, col: ['#57EFA4', '#CFCBFA', '#FF5266', '#5A84FF'][(dest - 2) & 3] }); };
globalThis.voice = (w, h, t, eng, m, port, det, n) => { __g._s.length = 0; __g.globalAlpha = 1; Scenes.voice(__g, w, h, 1, { t, eng, m, port, det, n }); };
globalThis.pal = (e, f, i) => { const c = __col(Scenes.pal(e, f)[i]); return c[0] * 65536 + c[1] * 256 + c[2]; };
globalThis.frame = (w, h, t, lv, eng, fx, ...v) => { while (__hits.length && t - __hits[0].t > 8) __hits.shift(); __g._s.length = 0; __g.globalAlpha = 1; Scenes.draw(__g, w, h, 1, { t, lv, hits: __hits, eng, fx, v, pk: __pk, len: 3, rate: (n) => 2 ** ((n - 60) / 12 + (v[0] - .5) * 2) }); };
