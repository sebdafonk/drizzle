// Drizzle scenes: one small weather picture per engine and per effect. They react to the level, the notes and the four dials.
self.Scenes = (() => {
  // main, hot, third, deep shade, middle shade: every scene has its own neon set
  const PINK = '#FF3D9A', LIME = '#C4FF1F', CYAN = '#1FE5FF', YEL = '#FFE81F', VIO = '#9B6BFF', ORA = '#FF7A1F', MINT = '#1FFFB0', RED = '#FF4A4A';
  const PAL = [[MINT, PINK, CYAN, '#0B4A38', '#12805E'], [CYAN, PINK, YEL, '#0B3F4A', '#12758A'], [VIO, YEL, MINT, '#2E1C66', '#5B3BB0'], [CYAN, ORA, VIO, '#0B3F4A', '#12758A'], [PINK, YEL, CYAN, '#5A1238', '#A32263'], [LIME, PINK, CYAN, '#3C5200', '#6E9400'], [ORA, YEL, PINK, '#5A2606', '#A8480C'],
    [YEL, PINK, CYAN, '#5A5106', '#A3940C'], [CYAN, LIME, VIO, '#0B3F4A', '#12758A'], [LIME, ORA, MINT, '#3C5200', '#6E9400'], [VIO, YEL, CYAN, '#38217A', '#6A45CC'], [PINK, LIME, CYAN, '#5A1238', '#A32263'], [CYAN, YEL, PINK, '#0A3A5C', '#1276B8'], [ORA, LIME, PINK, '#5A2606', '#A8480C']];
  let LIL, SAF, PIN, DK, MDK; const INK = '#FFFFFF', DIM = '#2C3033', MID = '#6A7278', TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, exp, PI } = Math;
  const rnd = (i) => { const x = sin(i * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
  let g, W, H, t, lv, hits, v;
  const line = (p, c, w = 2, close) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); g.stroke(); };
  const area = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(.1, r), 0, TAU); g.fill(); };
  const oval = (x, y, a, b, c, w = 2) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), 0, 0, TAU); g.stroke(); };
  const age = (h) => t - h.t, kick = (k = 4) => hits.reduce((s, h) => max(s, exp(-age(h) * k)), 0);
  const drop = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r * 1.7); g.quadraticCurveTo(x + r * 1.4, y + r * .2, x, y + r); g.quadraticCurveTo(x - r * 1.4, y + r * .2, x, y - r * 1.7); g.fill(); };
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

  const engines = [
    function web() { // String: a spider's web with dew, shaken by each note
      const cx = W / 2, cy = H / 2, R = H * .5, A = 14, shake = kick(4.5 - 3.8 * v[3]) * 9 + lv * 7, sway = v[2] * .16 * sin(t * 1.3);
      const at = (i, r) => { const a = i / A * TAU + sway, q = R * r + shake * sin(t * 31 + r * 9 + i * 2) * sin(r * PI); return [cx + cos(a) * q * 1.75, cy + sin(a) * q]; };
      for (let i = 0; i < A; i++) line([[cx, cy], at(i, 1.08)], MID, 1.5);
      for (let r = 1; r <= 6; r++) { g.strokeStyle = LIL; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= A; i++) { const [x, y] = at(i % A, r / 6.4), p = at((i || A) - 1, r / 6.4), s = .72 + .26 * v[0], mx = cx + ((x + p[0]) / 2 - cx) * s, my = cy + ((y + p[1]) / 2 - cy) * s; i ? g.quadraticCurveTo(mx, my, x, y) : g.moveTo(x, y); } g.stroke(); }
      const n = 6 + v[1] * 40; for (let i = 0; i < n; i++) { const [x, y] = at(floor(rnd(i) * A), (1 + floor(rnd(i + 90) * 6)) / 6.4); dot(x, y, 2 + rnd(i + 7) * 3, i % 7 ? INK : SAF); }
    },
    function flock() { // Cluster: a flock of swallows
      const n = 5 + floor(v[1] * 34), cx = W / 2 + sin(t * .35) * W * .13, cy = H / 2 + sin(t * .53) * H * .08, K = kick(3);
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + t * .12, r = Math.sqrt((i + .4) / n) * (.28 + .72 * v[0]) + K * .06, w = v[3] * 22, x = cx + cos(a) * r * W * .4 + sin(t * 1.1 + i) * w, y = cy + sin(a) * r * H * .4 + cos(t * 1.4 + i * 1.7) * w * .6;
        const s = 7 + 5 * rnd(i) + v[2] * 5, f = sin(t * (7 + rnd(i) * 4) + i) * (.35 + lv * 1.3) * s; g.strokeStyle = i < K * 6 ? SAF : i % 3 ? LIL : INK; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - s * 1.5, y - f); g.quadraticCurveTo(x - s * .5, y - s * .5, x, y); g.quadraticCurveTo(x + s * .5, y - s * .5, x + s * 1.5, y - f); g.stroke();
      }
    },
    function moons() { // FM: a moon whose path is bent by a second one
      const cx = W / 2, cy = H / 2, q = [.5, 1, 1.5, 2, 3, 3.5, 4, 5, 6, 7, 9, 11][floor(v[0] * 11.99)], R = H * .33, K = kick(2 + 4 * (1 - v[3])), D = H * .14 * v[1] * (.6 + K * .8 + lv);
      const P = (a) => { const r = R + D * sin(a * q + v[2] * 2 * sin(a * q * 2)); return [cx + cos(a) * r * 1.9, cy + sin(a) * r]; }, turns = q % 1 ? 2 : 1;
      line(range(361, (i) => P(i / 360 * TAU * turns)), LIL, 2.5); dot(cx, cy, H * .13 + K * 5, SAF); g.save(); g.beginPath(); g.arc(cx, cy, H * .13 + K * 5, 0, TAU); g.clip(); dot(cx + H * .07, cy - H * .03, H * .13, '#0A0B0C'); g.restore();
      const a = t * .8, [x, y] = P(a), b = a * q; dot(x, y, 11, INK); dot(x + cos(b) * 23, y + sin(b) * 23, 4.5, PIN); for (let i = 0; i < 24; i++) dot(rnd(i) * W, rnd(i + 50) * H, 1.2, MID);
    },
    function sea() { // Waves: the swell takes the shape of the sound, a boat rides it
      const w = .5 + .42 * v[1], f = (p) => { p -= floor(p); const a = sin(p * TAU), b = 1 - 4 * abs(p - .5), c = 1 - 2 * p, d = p < w ? .8 : -.8, m = v[0] * 3; return m < 1 ? a + (b - a) * m : m < 2 ? b + (c - b) * (m - 1) : c + (d - c) * (m - 2); };
      const smooth = (p) => { const s = .09 * (1 - v[2]) + .012; return (f(p - s) + f(p - s * .7) + f(p - s * .35) + f(p) + f(p + s * .35) + f(p + s * .7) + f(p + s)) / 7; }, K = kick(3), A = H * (.06 + .05 * K + .1 * lv), Y = (r, x) => H * (.4 + r * .16) + smooth(x / W * (1.6 + r * .35) - t * (.12 + .05 * r) + sin(t * .4 + r) * v[3] * .15) * A * (.7 + r * .25);
      dot(W * .8, H * .2, H * .09, SAF); const C = [MDK, PIN, LIL, INK], bx = W * .36, by = Y(2, bx), an = Math.atan2(Y(2, bx + 26) - Y(2, bx - 26), 52);
      for (let r = 0; r < 4; r++) { const p = range(241, (i) => [i / 240 * W, Y(r, i / 240 * W)]); area([[0, H], ...p, [W, H]], '#0A0B0C'); line(p, C[r], r === 2 ? 4 : 2.5);
        if (r === 1) { g.save(); g.translate(bx, by - 3); g.rotate(max(-.5, min(.5, an))); area([[-27, -9], [27, -9], [17, 7], [-17, 7]], SAF); line([[0, -9], [0, -54]], INK, 2.5); area([[4, -52], [4, -15], [27, -15]], INK); area([[-4, -44], [-4, -15], [-19, -15]], MID); g.restore(); } }
    },
    function city() { // Digital: windows of a town at night
      const n = 7 + floor(v[0] * 6), bw = W / n, c = 7 + floor(v[2] * 11), K = kick(4), clock = floor(t * (2 + v[1] * 14)), on = .16 + .45 * lv + .4 * K;
      for (let b = 0; b < n; b++) { const h = H * (.35 + .55 * rnd(b + 3)), x = b * bw + 3, w = bw - 6; g.fillStyle = '#1C1F21'; g.fillRect(x, H - h, w, h); const nx = max(1, floor((w - 8) / (c + 5))), ny = floor((h - 10) / (c + 6)), ox = (w - nx * (c + 5) + 5) / 2;
        for (let i = 0; i < nx * ny; i++) { const r = rnd(i * 3.1 + b * 71 + floor((clock + b * 3 + i) / 5) * 1.7); g.fillStyle = r < on * .4 ? SAF : r < on ? LIL : DIM; g.fillRect(x + ox + (i % nx) * (c + 5) + (rnd(b) > .5 ? v[3] * 3 : 0), H - h + 9 + floor(i / nx) * (c + 6), c, c); } if (b % 3 === 1) line([[x + w / 2, H - h], [x + w / 2, H - h - 16]], MID, 2); }
    },
    function umbrellas() { // Drums: 24 umbrellas seen from above, one per sound
      const cw = W / 8, ch = H / 3, R = min(cw, ch) * .42, S = 6 + floor(v[0] * 5);
      for (let i = 0; i < 24; i++) { const h = [...hits].reverse().find((x) => ((x.n % 24) + 24) % 24 === i), K = h ? exp(-age(h) * (7 - 4 * v[1])) : 0, x = (i % 8 + .5) * cw, y = (2 - floor(i / 8) + .5) * ch, r = R * (.8 + .3 * K), a0 = i + K * 1.2, C = [LIL, PIN, MDK][floor(i / 8)];
        for (let s = 0; s < S; s++) { const a = a0 + s / S * TAU, b = a0 + (s + 1) / S * TAU, m = (a + b) / 2; g.fillStyle = K > .06 ? (s % 2 ? SAF : INK) : s % 2 ? C : '#1C1F21'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * r, y + sin(a) * r); g.quadraticCurveTo(x + cos(m) * r * .86, y + sin(m) * r * .86, x + cos(b) * r, y + sin(b) * r); g.fill(); }
        if (K > .05) for (let s = 0; s < 8; s++) { const a = s / 8 * TAU + i, q = r + (1 - K) * R * .55; dot(x + cos(a) * q, y + sin(a) * q, 2.4 * K + .4, INK); } dot(x, y, 2.5, '#0A0B0C'); }
    },
    function lake(c) { // Sampler: the sample is a mountain range mirrored in a lake
      const p = c.pk || [], n = p.length || 1, Y = H * .56, a = v[1] * .95, b = a + (1 - a) * (.01 + .99 * v[2]), top = p.map((q, i) => [i / (n - 1) * W, Y - 5 - q * H * .47 * (.5 + .32 * abs(sin(i * .19 + 1)) + .18 * rnd(i))]), h = hits[hits.length - 1];
      const pos = h ? a + age(h) * c.rate(h.n) / c.len : -1; if (pos >= a && pos < b) { const x = pos * W, y = Y - H * .5 * sin(PI * (pos - a) / (b - a)); dot(x, y + 14, 15 + lv * 8, SAF); }
      const cutp = (lo, hi) => top.filter(([x]) => x >= lo * W - 6 && x <= hi * W + 6), hill = (q, col) => q.length > 1 && area([[q[0][0], Y], ...q, [q[q.length - 1][0], Y]], col); hill(top, DIM); hill(cutp(a, b), LIL);
      g.save(); g.globalAlpha = .4; g.translate(0, Y * 2); g.scale(1, -1); hill(cutp(a, b), PIN); g.restore(); for (let i = 0; i < 9; i++) { const y = Y + 6 + i * (H - Y) / 9, s = sin(t * 1.2 + i * 2) * 14; line([[s, y], [W + s, y]], '#0A0B0C', 3 + lv * 5); } line([[0, Y], [W, Y]], INK, 2);
    }];

  const effects = [
    function lanterns() { // Echo: each note sends paper lanterns down a river, the copies grow fainter
      const Y = H * .7, gap = .3 + v[0] * .8, fb = .25 + v[2] * .65, sp = W * (.12 + v[1] * .16), L = hits.slice(-5); if (!L.length) L.push({ t: t - (t * .6 % 4) - .3, n: 60 });
      for (let i = 0; i < 6; i++) line(range(41, (j) => [j / 40 * W, Y + 8 + i * 13 + sin(j * .5 + t * 1.4 + i) * (2 + lv * 7)]), i ? DIM : PIN, i ? 2 : 3);
      for (const h of L) for (let j = 5; j >= 0; j--) { const a = age(h) - j * gap; if (a < 0) continue; const x = W * .06 + a * sp, y = Y - 17 + sin(t * 2 + j + h.n) * 4 - (h.n % 6) * H * .062, al = fb ** j * min(1, a * 5) * max(0, 1 - a / 5); if (al < .03 || x > W + 30) continue;
        g.globalAlpha = al; const s = 1 - j * .07; area([[x - 15 * s, y + 13], [x - 18 * s, y - 15 * s], [x + 18 * s, y - 15 * s], [x + 15 * s, y + 13]], j ? LIL : SAF); line([[x - 21 * s, y + 14], [x + 21 * s, y + 14]], INK, 3); drop(x, y + 2, 5 * s, '#FFF6DC'); g.globalAlpha = al * .3; area([[x - 15 * s, y + 20], [x + 15 * s, y + 20], [x + 9 * s, y + 48], [x - 9 * s, y + 48]], j ? LIL : SAF); g.globalAlpha = 1; }
    },
    function cave() { // Spring: a cave, drops fall from the stalactites and ring in the pool
      const n = 7 + floor(v[1] * 9), P = H * .82, L = (i) => H * (.12 + .3 * rnd(i + 5)) * (.7 + .5 * v[0]), X = (i) => (i + .5) * W / n, life = 1.2 + 2.6 * (1 - v[2]);
      area([[0, 0], ...range(n, (i) => [[X(i) - W / n * .42, H * .05], [X(i), L(i)], [X(i) + W / n * .42, H * .05]]).flat(), [W, 0]], DIM); line([[0, P], [W, P]], PIN, 2.5);
      const D = hits.map((h) => ({ i: h.n * 5 % n, a: age(h), c: SAF })); for (let i = 0; i < 3; i++) { const c = floor(t / 2.3 + i / 3); D.push({ i: floor(rnd(c * 7 + i) * n), a: (t / 2.3 + i / 3 - c) * 2.3, c: INK }); }
      for (const d of D) { const x = X(d.i), y0 = L(d.i) + 6, f = .45, q = d.a / f; if (q < 1) drop(x, y0 + (P - y0) * q * q, 6, d.c); else for (let r = 0; r < 3; r++) { const a = (d.a - f - r * .2) / life; if (a > 0 && a < 1) { g.globalAlpha = (1 - a) * (.4 + .6 * v[3]); oval(x, P + 6, 10 + a * W * .19, 2 + a * H * .09, d.c === SAF ? LIL : MID, 3); } } g.globalAlpha = 1; }
    },
    function meadow() { // Grid: rows of grass, every note is a gust that crosses the field
      const nx = 10 + floor(v[0] * 22), ny = 3 + floor(v[1] * 6);
      for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) { const x = (i + .5 + (r % 2 ? .25 : -.25)) * W / nx, y = H * (.24 + .74 * (r + 1) / ny) - 4, h = H * (.13 + .1 * r / ny); let b = .12 * sin(t * 1.5 + i * .5 + r); let lit = 0;
        for (const q of hits) { const a = age(q), hx = (q.n * 7 % 24) / 24 * W, d = Math.hypot(x - hx, (y - H * .6) * 1.6), w = exp(-(((d - a * W * .42) / 46) ** 2)) * exp(-a * (2.2 - 1.8 * v[2])); b += (x > hx ? 1 : -1) * w * (.4 + v[3]); lit = max(lit, w); }
        g.strokeStyle = lit > .3 ? SAF : r % 2 ? PIN : LIL; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * .6, x + h * b * 1.1, y - h * (1 - abs(b) * .35)); g.stroke(); if ((i * 5 + r * 3) % 11 === 0) dot(x + h * b * 1.1, y - h * (1 - abs(b) * .35), 4, lit > .3 ? INK : SAF); }
    },
    function storm() { // Drive: a thundercloud, louder means more lightning
      const cy = H * (.36 - .14 * v[0]), K = kick(5), P = min(1, K + lv * (1 + v[3])), sl = 9 + v[2] * 14;
      for (let i = 0; i < 46; i++) { const a = (t * (1.1 + rnd(i)) + rnd(i + 9)) % 1, x = rnd(i + 30) * W * 1.1, y = cy + a * (H - cy); line([[x, y], [x - sl * .6, y + sl]], DIM, 2); }
      const N = P > .12 ? 1 + floor(P * (1 + v[3] * 4)) : 0, s = floor(t * 11); for (let b = 0; b < N; b++) { let x = W * (.2 + .6 * rnd(s + b * 13)), y = cy + 20; const p = [[x, y]]; for (let i = 0; y < H * .97 && i < 14; i++) { x += (rnd(s * 3 + i + b * 41) - .5) * (30 + 60 * v[1]); y += H * .09; p.push([x, y]); if (rnd(i + s + b) < v[1] * .6) line([[x, y], [x + (rnd(i + b) - .5) * 90, y + 28]], LIL, 2); } line(p, b ? INK : SAF, 5 - min(3, b)); }
      for (let i = 0; i < 11; i++) dot(W / 2 + (i - 5) * W * .066, cy + sin(i * 1.9 + t * .6) * 7 - (i % 2) * 15, H * (.1 + .045 * rnd(i)) * (1 + P * .1), P > .5 && i % 3 === s % 3 ? INK : i % 2 ? MDK : LIL);
    },
    function wires() { // Phone: birds on a line, they hop and stutter
      const n = 4 + floor(v[1] * 6), Yw = (w, x) => H * (.34 + w * .2) + sin(PI * x / W) * H * .09 + sin(t * 30 + x * .05) * lv * 5;
      for (const x of [W * .04, W * .96]) { line([[x, H * .14], [x, H]], MID, 7); for (let w = 0; w < 3; w++) line([[x - 17, H * (.34 + w * .2)], [x + 17, H * (.34 + w * .2)]], MID, 5); } for (let w = 0; w < 3; w++) line(range(41, (i) => [W * (.04 + .92 * i / 40), Yw(w, i / 40 * W)]), DIM, 2.5);
      const rep = 1 + floor(v[2] * 5); for (let w = 0; w < 3; w++) for (let i = 0; i < n; i++) { const id = w * n + i, x = W * (.12 + .76 * (i + .5 * rnd(id)) / n), h = [...hits].reverse().find((q) => q.n * 5 % (n * 3) === id); let up = 0; if (h) { const a = age(h) / .26; if (a < rep) up = sin((a % 1) * PI) * 30 * (1 - floor(a) / rep * .6); }
        const y = Yw(w, x) - 11 - up, d = rnd(id + 4) > .5 ? 1 : -1, C = up > 1 ? SAF : id % 3 ? LIL : INK; g.fillStyle = C; g.beginPath(); g.ellipse(x, y, 12, 8.5, -.3 * d, 0, TAU); g.fill(); dot(x + d * 9, y - 8, 6, C); area([[x + d * 14, y - 10], [x + d * 21, y - 7], [x + d * 14, y - 5]], up > 1 ? INK : SAF); area([[x - d * 9, y], [x - d * 25, y + 6], [x - d * 10, y + 6]], C); dot(x + d * 10, y - 9, 1.5, '#0A0B0C');
        if (up > 1) line([[x - 5, y - up * .1 + 20], [x + 5, y - up * .1 + 20]], MID, 2); }
    },
    function breaker() { // Impact: a wave breaks on a rock
      const K = kick(3.2), P = min(1, K + lv), rx = W * (.5 + .28 * v[0]), Y = H * .72, sw = (x) => Y + sin(x / W * 9 - t * 1.7) * H * .035 - exp(-(((x - rx + 92) / 66) ** 2)) * H * (.08 + .34 * P * (.4 + .6 * v[1]));
      const N = 18 + floor(v[3] * 40), F = hits.slice(-4); for (const h of F) { const a = age(h); if (a > 1.7) continue; for (let i = 0; i < N; i++) { const vx = (rnd(i + h.n) - .62) * W * .5, vy = -H * (.7 + 1.1 * rnd(i * 2 + h.n)) * (.6 + .5 * v[1]), x = rx - 36 + vx * a, y = Y - H * .15 + vy * a + H * 1.35 * a * a; if (y < H) dot(x, y, (2 + 4 * rnd(i + 3)) * (1 - a / 1.9), i % 5 ? INK : SAF); } }
      area([[rx - 46, H], [rx - 32, H * .5], [rx - 6, H * .3], [rx + 32, H * .36], [rx + 50, H * .58], [rx + 88, H]], '#3B4044'); line([[rx - 6, H * .3], [rx + 6, H * .5], [rx - 9, H * .66]], '#0A0B0C', 3); line([[rx + 32, H * .36], [rx + 27, H * .56]], '#0A0B0C', 3);
      const p = range(101, (i) => [i / 100 * W, sw(i / 100 * W)]); area([[0, H], ...p, [W, H]], DK); line(p, LIL, 4); for (let r = 1; r < 3; r++) line(p.map(([x, y]) => [x, y + r * H * .085 + sin(x * .02 + t + r) * 4]), MDK, 2);
    },
    function kite() { // Tilt: a kite that leans with the pitch shift, ghosts follow it
      const K = kick(2.5), lean = -.5 + v[0] * 1.6 + sin(t * .9) * .08, gN = 1 + floor(v[2] * 5), wide = .12 + .24 * v[3];
      for (let i = 0; i < 9; i++) { const x = ((rnd(i) * W + t * (22 + 34 * rnd(i + 2))) % (W + 120)) - 60; line([[x, H * (.1 + .09 * i)], [x + 46 + lv * 50, H * (.1 + .09 * i)]], DIM, 3); }
      const pos = (q) => [W * (.55 + wide * sin(q * .7)), H * (.42 - .16 * sin(q * 1.1)) - K * 16]; line([[0, H], [W * .2, H * .93], [W * .3, H]], PIN, 3); 
      for (let j = gN; j >= 0; j--) { const q = t - j * (.08 + v[1] * .5), [x, y] = pos(q), a = lean + cos(q * .7) * .35, s = 1.1; g.globalAlpha = j ? .42 * (1 - j / (gN + 1)) : 1; if (!j) { g.strokeStyle = MID; g.lineWidth = 2; g.beginPath(); g.moveTo(W * .17, H * .95); g.quadraticCurveTo(W * .36, H * .86, x, y); g.stroke(); }
        g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); area([[0, -48], [31, -8], [0, 0]], j ? LIL : SAF); area([[0, -48], [-31, -8], [0, 0]], j ? LIL : INK); area([[31, -8], [0, 46], [0, 0]], j ? LIL : LIL); area([[-31, -8], [0, 46], [0, 0]], j ? LIL : MDK); if (!j) { const T = range(9, (i) => [sin(t * 4 - i * .8) * (3 + i * 1.5), 46 + i * 10]); line(T, INK, 2); for (const i of [3, 5, 7]) area([[T[i][0] - 8, T[i][1] - 5], [T[i][0] + 8, T[i][1] + 5], [T[i][0] + 8, T[i][1] - 5], [T[i][0] - 8, T[i][1] + 5]], SAF); } g.restore(); } g.globalAlpha = 1;
    }];

  return { pal: (eng, fx) => PAL[fx >= 0 ? 7 + fx : eng], draw(ctx, w, h, k, c) { g = ctx; W = w; H = h; t = c.t; lv = c.lv; hits = c.hits; v = c.v; [LIL, SAF, PIN, DK, MDK] = PAL[c.fx >= 0 ? 7 + c.fx : c.eng]; g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.beginPath(); g.roundRect(0, 0, W, H, 14); g.clip(); g.lineCap = g.lineJoin = 'round'; (c.fx >= 0 ? effects[c.fx] : engines[c.eng])(c); g.restore(); } };
})();
