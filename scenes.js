// Drizzle scenes: one small weather picture per engine and per effect. They react to the level, the notes and the four dials.
self.Scenes = (() => {
  let LIL, SAF, PIN, DK, MDK; const INK = '#F1EFFF', DIM = '#352F5C', MID = '#5C549A', TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, exp, PI } = Math;
  // Fine lines on black, few colours: blue, green, red, a lavender white, and dusky violets for the background
  const AZ = '#5A84FF', AQ = '#57EFA4', AP = '#FF5266', LE = '#CFCBFA', TE = '#35A592', DU = '#766DC2', OR = AP, VI = AZ, HUE = [AZ, TE, AQ, LE, AP, DU], hue = (i) => HUE[((floor(i) % 6) + 6) % 6], BG = '#0A0B0C', ORA = AP, YEL = LE;
  const set = (...c) => [...c, '#3B3468', '#5C549A'];
  const PAL = [set(AQ, OR, AZ), set(AZ, LE, OR), set(VI, LE, AQ), set(AZ, AP, VI), set(OR, LE, AQ), set(LE, OR, AZ), set(AP, AQ, OR), set(AQ, LE, AZ), set(LE, AP, AZ), set(AQ, OR, VI), set(AQ, AP, LE), set(VI, LE, AZ), set(OR, LE, AZ), set(AZ, AP, AQ), set(AP, AQ, VI)];
  const rnd = (i) => { const x = sin(i * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
  let g, W, H, t, lv, hits, v, ph = 0, pt = 0;
  const fine = (w) => w > 10 ? w : w >= 4 ? 1.5 : 1.1; // one thin pen; very wide strokes only mask what is behind
  const ink = (w = 1.2) => { const c = g.fillStyle; g.fillStyle = BG; g.fill(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.fillStyle = c; };
  const line = (p, c, w = 2, close) => { g.strokeStyle = w > 10 ? BG : c; g.lineWidth = fine(w); g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); g.stroke(); };
  const area = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); ink(); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(.1, r > 3.4 ? r : r * .62), 0, TAU); r > 3.4 ? ink() : g.fill(); };
  const oval = (x, y, a, b, c, w = 2) => { g.strokeStyle = c; g.lineWidth = fine(w); g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), 0, 0, TAU); g.stroke(); };
  // several circles joined into one outline: clouds and foam
  const puff = (L) => { for (const [x, y, q, c] of L) { g.strokeStyle = c; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, q, 0, TAU); g.stroke(); } g.fillStyle = BG; for (const [x, y, q] of L) { g.beginPath(); g.arc(x, y, max(.1, q), 0, TAU); g.fill(); } };
  const age = (h) => t - h.t, kick = (k = 4) => hits.reduce((s, h) => max(s, exp(-age(h) * k)), 0);
  const drop = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r * 1.7); g.quadraticCurveTo(x + r * 1.4, y + r * .2, x, y + r); g.quadraticCurveTo(x - r * 1.4, y + r * .2, x, y - r * 1.7); ink(); };
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

  const bez = (p, q) => { const r = 1 - q, f = (i) => r * r * r * p[0][i] + 3 * r * r * q * p[1][i] + 3 * r * q * q * p[2][i] + q * q * q * p[3][i]; return [f(0), f(1)]; };
  const curve = (p, n = 24) => range(n + 1, (i) => bez(p, i / n));
  const engines = [
    function harp() { // String: a harp, the plucked strings swing and throw off sparks
      const u = H / 262, X = (x) => W / 2 + x * u * 1.18, Y = (y) => H / 2 + (y + 6) * u, P = ([x, y]) => [X(x), Y(y)], N = 24, neck = [[-102, -106], [-62, -66], [18, -22], [106, -88]];
      const board = (x) => 106 - (x + 88) * .87, sway = v[2] * 9;
      for (let i = 0; i < 7; i++) if (v[2] > .02) { const y = H * (.12 + i * .13), o = (t * (50 + 60 * v[2]) + i * 170) % (W + 240) - 120; g.globalAlpha = v[2]; line(range(13, (j) => [o + j * 9, y + sin(j * .6 + t * 3 + i) * 5]), DIM, 3); g.globalAlpha = 1; }
      for (let i = 0; i < N; i++) { const q = .06 + .86 * i / (N - 1), top = bez(neck, q), x = top[0], y1 = board(x), h = [...hits].reverse().find((z) => ((z.n % N) + N) % N === i), a = h ? age(h) : 9, K = h ? exp(-a * (4.2 - 3.6 * v[3])) : 0, am = K * 9 * (1.2 - .5 * v[0]) + sway * .25 * sin(t * 2 + i * .5) * .5;
        const on = K > .04; line(range(17, (j) => { const f = j / 16; return P([x + sin(f * PI) * am * (on ? cos(t * (34 + 30 * v[0])) : 1), top[1] + (y1 - top[1]) * f]); }), on ? INK : hue(i / 4), on ? 4 : 2); }
      area([[-96, 114], [-76, 114], [112, -62], [110, -86], [98, -78], [-94, 92]].map(P), DK); line([[-96, 114], [-76, 114], [112, -62], [110, -86], [98, -78], [-94, 92]].map(P), LIL, 3, true);
      line(curve(neck).map(P), DK, 15 * u); line(curve(neck.map(([x, y]) => [x, y - 6])).map(P), LIL, 3.5); line(curve(neck.map(([x, y]) => [x, y + 5])).map(P), LIL, 3.5);
      line([P([-102, -104]), P([-94, 100])], DK, 15 * u); line([P([-107, -104]), P([-99, 100])], LIL, 3.5); line([P([-97, -104]), P([-89, 100])], LIL, 3.5);
      const [tx, ty] = P([-103, -110]); dot(tx, ty, 12 * u, SAF); dot(tx, ty, 5 * u, '#0A0B0C'); area([[-116, 122], [-62, 122], [-72, 108], [-108, 108]].map(P), SAF); for (let i = 0; i < N; i += 2) { const [px, py] = P(bez(neck, .06 + .86 * i / (N - 1))); dot(px, py, 2, INK); }
    },
    function cluster() { // Cluster: a loose cloud of coloured dots, every note sends a ripple through it
      ph += min(.1, max(0, t - pt)) * (.3 + 2.2 * v[3]); pt = t; // own clock, so turning Motion changes the pace without a jump
      const N = 64, sp = .5 + .5 * v[0], rx = min(W * .46, H * 1.15) * sp, ry = H * .43 * sp, on = 14 + v[1] * (N - 14), m = v[3], C = [AZ, AP, TE, AZ, AP, AQ], r0 = H * (.017 + .011 * v[2]);
      const at = (i) => { const q = Math.sqrt((i + .5) / N), a = i * 2.39996 + (rnd(i) - .5) * .2 + ph * .12, w = .015 + .04 * m; return [q * cos(a) + w * sin(ph * (.5 + rnd(i + 9)) + i), q * sin(a) + w * cos(ph * (.45 + rnd(i + 5)) + i * 1.7)]; };
      const rip = hits.filter((h) => age(h) < 2.2).slice(-6).map((h) => { const [x, y] = at((((h.n * 7) % 30) + 30) % 30); return { x, y, a: max(0, age(h)) }; });
      for (let i = 0; i < N; i++) { const s = min(1, max(0, on - (i * 37) % N)); if (!s) continue; let [x, y] = at(i), up = 0;
        for (const h of rip) { const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy) + .001, z = (d - h.a * 1.5) / .2, k = exp(-z * z) * exp(-h.a * 1.7); up = max(up, k); x += dx / d * k * .16; y += dy / d * k * .16; }
        g.globalAlpha = min(1, .5 + .4 * v[2] + .1 * rnd(i + 2) + up); g.fillStyle = C[floor(rnd(i + 3) * 6)]; g.beginPath(); g.arc(W / 2 + x * rx, H / 2 + y * ry, r0 * s * (.85 + .3 * rnd(i + 7) + lv * .25 + up * 1.1), 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    },
    function radio() { // FM: an old radio. Ratio tunes the needle, depth sends wider waves from the aerial, feedback adds static, bite makes the pulse longer
      const u = H / 262, K = kick(1.4 + 4 * (1 - v[3])), P = min(1, K + lv), shake = P * 2.2 * sin(t * 37), X = (x) => W / 2 + (x - 14) * u * 1.12, Y = (y) => (y + shake) * u, box = (x, y, w, h, r, c, lw = 1.6) => { g.fillStyle = c; g.beginPath(); g.roundRect(X(x), Y(y), w * u * 1.12, h * u, r * u); ink(lw); };
      const tx = X(150), ty = Y(26), rings = 7; for (let i = 0; i < rings; i++) { const q = (t * .45 + i / rings) % 1, R = (12 + q * 150) * u + sin(q * 22 - t * 6) * 9 * v[1] * u; g.globalAlpha = (1 - q) * (.25 + .75 * P); g.strokeStyle = hue(i); g.lineWidth = 1.4; for (const [a0, a1] of [[-.75, .75], [PI - .75, PI + .75]]) { g.beginPath(); g.arc(tx, ty, R, a0, a1); g.stroke(); } } g.globalAlpha = 1;
      line([[X(104), Y(92)], [tx, ty]], LE, 4); for (const q of [.34, .66]) { const x = 104 + 46 * q, y = 92 - 66 * q; line([[X(x) - 4, Y(y) - 2], [X(x) + 4, Y(y) + 2]], LE, 2); } dot(tx, ty, (4.5 + P * 2.5) * u, P > .1 ? INK : AP);
      g.strokeStyle = LE; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X(-84), Y(92)); g.bezierCurveTo(X(-80), Y(62), X(56), Y(62), X(60), Y(92)); g.stroke(); // handle
      for (const x of [-104, 96]) area([[X(x), Y(234)], [X(x + 22), Y(234)], [X(x + 17), Y(247)], [X(x + 5), Y(247)]], AP);
      box(-134, 92, 268, 143, 24, AP, 2); box(-124, 101, 248, 125, 17, DU, 1.1);
      const sx = -62, sy = 163; for (let i = 0; i < 6; i++) { const r = (50 - i * 8.4) * (1 + P * .07 * sin(t * 30 - i)); oval(X(sx), Y(sy), r * u * 1.12, r * u * 1.12, i ? hue(i) : LE, i ? 2 : 4); } dot(X(sx), Y(sy), 5 * u, INK);
      for (let i = 0; i < 26 * v[2]; i++) { const a = rnd(i + floor(t * 16)) * TAU, r = rnd(i * 3 + floor(t * 16)) * 48; dot(X(sx + cos(a) * r), Y(sy + sin(a) * r), 1.6, INK); }
      box(8, 112, 106, 50, 8, LE, 1.5); const n = 22; for (let i = 0; i <= n; i++) { const x = 16 + i / n * 90, big = i % 5 === 0; line([[X(x), Y(119)], [X(x), Y(big ? 132 : 126)]], big ? AQ : DU, 2); } line(range(46, (i) => { const q = i / 45; return [X(16 + q * 90), Y(146 + sin(q * (10 + 26 * v[0]) + sin(q * 9 + t * 3) * 5 * v[1] - t * 7) * (1.5 + 6 * P))]; }), AZ, 2);
      const nx = 18 + v[0] * 86 + sin(t * 9) * P * 1.2; line([[X(nx), Y(115)], [X(nx), Y(159)]], AP, 4); dot(X(nx), Y(115), 3.6 * u, AP);
      for (const [x, q, c] of [[36, v[0], AQ], [86, v[1], AZ]]) { dot(X(x), Y(195), 18 * u, c); oval(X(x), Y(195), 11 * u, 11 * u, c, 2); const a = -PI * 1.25 + q * PI * 1.5; line([[X(x) + cos(a) * 5 * u, Y(195) + sin(a) * 5 * u], [X(x) + cos(a) * 16 * u, Y(195) + sin(a) * 16 * u]], INK, 4); }
      drop(X(61), Y(199), 5 * u, P > .1 ? INK : LE);
    },
    function wave() { // Waves: one big breaker, its foam flies on each note; the ripple in front has the shape of the sound
      const u = H / 262, K = kick(2.6), A = min(1, K * .8 + lv * .6), wd = .85 + .75 * v[1], bob = sin(t * 1.1) * 4, cx = W * .46 + sin(t * .5) * 24 * v[3], P = ([x, y]) => [cx + x * u * wd, y * u], cl = v[0] * 26 + A * 12;
      const w = .5 + .42 * v[1], f = (p) => { p -= floor(p); const a = sin(p * TAU), b = 1 - 4 * abs(p - .5), c = 1 - 2 * p, d = p < w ? .8 : -.8, m = v[0] * 3; return m < 1 ? a + (b - a) * m : m < 2 ? b + (c - b) * (m - 1) : c + (d - c) * (m - 2); };
      const top = 40 + bob - A * 16, back = [[-330, 214], [-190, 212], [-128, top + 22], [-6, top]], lip = [[-6, top], [66, top - 12], [136 + cl, top + 22], [130 + cl * .7, top + 92 + cl]], under = [[130 + cl * .7, top + 92 + cl], [118 + cl * .3, top + 58], [74, top + 40], [40, top + 58]], face = [[40, top + 58], [-14, top + 92], [6, 204], [128, 222]];
      const L = curve(back), C = curve(lip), U = curve(under, 16), F = curve(face), all = [...L, ...C, ...U, ...F].map(P);
      area([[0, H], [0, 214 * u], ...all, [W, 218 * u], [W, H]], DK);
      const n = 4 + floor(v[2] * 7); for (let i = 0; i < n; i++) { const q = (i + .5) / n, e = q < .45 ? bez(back, .55 + q) : bez(lip, (q - .45) * 1.35), b = [-210 + q * 250, 232], m = sin(t * 1.4 + i) * 5; line(curve([b, [b[0] + 26 + m, 165], [e[0] - 58 + q * 26, e[1] + 52], [e[0] - 2, e[1] + 11]]).map(P), hue(i), 3.5); }
      area([...U, ...F].map(P), '#0A0B0C');
      line([[0, 214 * u], ...L.map(P)], LIL, 5); line(C.map(P), LIL, 5); line([...U, ...F].map(P), LIL, 4); line([P([128, 222]), [W, 218 * u]], LIL, 4);
      const Q = 9 + floor(v[2] * 9);
      puff(range(Q + 1, (i) => { const q = i / Q, [x, y] = P(bez(lip, .12 + .88 * q)); return [x + sin(t * 3 + i * 2) * 3, y + cos(t * 2.4 + i) * 3, (6 + 8 * rnd(i + 4) + q * 5) * u * (1 + A * .35), INK]; }));
      puff(range(9, (i) => { const [x, y] = P([92 + i * 17 + sin(t * 1.6 + i) * 6, 216 - 5 * rnd(i)]); return [x, y, (6 + 8 * rnd(i + 20)) * u * (1 + A * .4), INK]; }));
      for (const h of hits.slice(-5)) { const a = age(h); if (a > 1.8) continue; for (let i = 0; i < 16; i++) { const [sx, sy] = P(bez(lip, .1 + .9 * rnd(i + h.n))), vx = (30 + 150 * rnd(i * 2 + h.n)) * u, vy = -(60 + 170 * rnd(i * 3 + h.n)) * u; dot(sx + vx * a, sy + vy * a + 210 * u * a * a, (1.6 + 3.4 * rnd(i + 8)) * (1 - a / 1.8), i % 4 ? INK : SAF); } }
      const s = .09 * (1 - v[2]) + .008, R = range(241, (i) => { const p = i / 240 * 3.2 - t * .35; let y = 0; for (let j = -3; j < 4; j++) y += f(p + s * j / 3); return [i / 240 * W, H * .925 + y / 7 * (6 + A * 9) * u]; }); area([[0, H], ...R, [W, H]], '#0A0B0C'); line(R, PIN, 4);
    },
    function city() { // Digital: windows of a town at night
      const n = 7 + floor(v[0] * 6), bw = W / n, c = 7 + floor(v[2] * 11), K = kick(4), clock = floor(t * (2 + v[1] * 14)), on = .16 + .45 * lv + .4 * K;
      for (let b = 0; b < n; b++) { const h = H * (.35 + .55 * rnd(b + 3)), x = b * bw + 3, w = bw - 6; g.strokeStyle = hue(b); g.lineWidth = 1.2; g.strokeRect(x, H - h, w, h + 4); const nx = max(1, floor((w - 8) / (c + 5))), ny = floor((h - 10) / (c + 6)), ox = (w - nx * (c + 5) + 5) / 2;
        for (let i = 0; i < nx * ny; i++) { const r = rnd(i * 3.1 + b * 71 + floor((clock + b * 3 + i) / 5) * 1.7); g.strokeStyle = r < on * .4 ? INK : r < on ? hue(b + 1) : '#211D38'; g.lineWidth = 1.1; g.strokeRect(x + ox + (i % nx) * (c + 5) + (rnd(b) > .5 ? v[3] * 3 : 0), H - h + 9 + floor(i / nx) * (c + 6), c, c); } if (b % 3 === 1) line([[x + w / 2, H - h], [x + w / 2, H - h - 16]], MID, 2); }
    },
    function kit() { // Drums: a drum kit seen from the front, each of the 24 sounds moves its own piece
      const u = H / 268, k = min(1.12, W / (H / 268 * 520)), X = (x) => W / 2 + x * u * k, Y = (y) => y * u, M = 'KKSSSSHHHCFFLRBDHKDSDKFC', big = .94 + .12 * (1 - v[0]), dec = 7 - 4.5 * v[1];
      const hot = (p) => hits.reduce((a, h) => M[((h.n % 24) + 24) % 24] === p ? max(a, exp(-age(h) * dec)) : a, 0), leg = (a, b, c, d) => line([[X(a), Y(b)], [X(c), Y(d)]], MID, 3);
      const el = (x, y, a, b, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), a * u * k, b * u, rot, 0, TAU); ink(); };
      const drum = (p, x, y, a, d, col) => { const h = hot(p), r = a * big, yy = y + h * 5; g.fillStyle = h > .08 ? SAF : col; g.beginPath(); g.moveTo(X(x - r), Y(yy)); g.lineTo(X(x - r * .97), Y(yy + d)); g.ellipse(X(x), Y(yy + d), r * .97 * u * k, r * .25 * u, 0, PI, 0, true); g.lineTo(X(x + r), Y(yy)); ink(); for (const q of [-.6, 0, .6]) line([[X(x + r * q), Y(yy + r * .24)], [X(x + r * q), Y(yy + d + r * .2)]], DIM, 2.5); el(x, yy, r, r * .27, INK); el(x, yy, r * .86, r * .21, h > .08 ? '#FFFFFF' : '#C9D0CC'); if (h > .05) for (let i = 1; i < 3; i++) { g.globalAlpha = h; oval(X(x), Y(yy - (1 - h) * 26 * i), r * (1 + (1 - h) * .4 * i) * u * k, r * .27 * u, i % 2 ? SAF : LIL, 3); g.globalAlpha = 1; } };
      const cym = (p, x, y, a, rot, col) => { const h = hot(p), q = rot + h * .3 * sin(t * 26); el(x, y, a, a * .15, h > .08 ? SAF : col, q); g.strokeStyle = MID; g.lineWidth = 1; g.beginPath(); g.ellipse(X(x), Y(y), a * .62 * u * k, a * .09 * u, q, 0, TAU); g.stroke(); el(x, y - 3, a * .2, a * .1, INK, q); if (h > .05) for (let i = 0; i < 7; i++) { const an = PI + (i + .5) / 7 * PI, r0 = a * .75 + (1 - h) * 26; g.globalAlpha = h; line([[X(x + cos(an) * r0), Y(y + sin(an) * r0 * .55)], [X(x + cos(an) * (r0 + 13)), Y(y + sin(an) * (r0 + 13) * .55)]], i % 2 ? INK : SAF, 3); g.globalAlpha = 1; } };
      oval(X(0), Y(246), 238 * u * k, 12 * u, DIM, 3);
      leg(-206, 112, -206, 226); leg(-206, 224, -228, 246); leg(-206, 224, -184, 246); leg(-128, 44, -112, 236); leg(142, 46, 122, 230); leg(-128, 170, -150, 242); leg(-128, 170, -104, 242); leg(96, 150, 92, 246); leg(170, 150, 175, 246); leg(-26, 112, -34, 84); leg(26, 112, 34, 84);
      const K = hot('K'), R = 65 * big * (1 + K * .07); el(0, 176, R + 7, (R + 7) * k, K > .08 ? SAF : MDK); el(0, 176, R, R * k, '#0A0B0C'); el(0, 176, R - 5, (R - 5) * k, K > .08 ? INK : LIL); el(0, 176, R * .72, R * .72 * k, K > .08 ? SAF : '#0A0B0C'); drop(X(0), Y(182), 17 * u * (1 + K * .3), K > .08 ? INK : LIL); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; dot(X(cos(a) * (R + 3)), Y(176 + sin(a) * (R + 3) * k), 3.4 * u, INK); }
      if (K > .05) for (let i = 1; i < 4; i++) { g.globalAlpha = K * .8; oval(X(0), Y(176), (R + 10 + (1 - K) * 34 * i) * u * k, (R + 10 + (1 - K) * 34 * i) * u * k, i % 2 ? SAF : LIL, 3); g.globalAlpha = 1; }
      drum('L', -50, 62, 43, 40, AZ); drum('R', 50, 62, 43, 40, AQ); drum('S', -128, 146, 47, 27, OR); drum('F', 133, 140, 52, 68, VI);
      const B = hot('B'), bx = 0, by = 58 - B * 6; area([[bx - 7, by - 16], [bx + 7, by - 16], [bx + 12, by + 12], [bx - 12, by + 12]].map(([x, y]) => [X(x), Y(y)]), B > .08 ? SAF : ORA);
      const Hh = hot('H'); cym('H', -206, 116, 43, 0, YEL); cym('H', -206, 105 - Hh * 7, 43, 0, YEL); leg(-206, 100, -206, 84); cym('C', -128, 38, 56, -.16, YEL); cym('D', 146, 40, 62, .14, YEL);
      if (v[3] > .3) for (let i = 0; i < 12; i++) if (rnd(i + floor(t * 14)) < lv * v[3]) line([[X(-230 + i * 42), Y(8)], [X(-222 + i * 42), Y(20)]], SAF, 3);
    },
    function lake(c) { // Sampler: the sample is a mountain range mirrored in a lake
      const p = c.pk || [], n = p.length || 1, Y = H * .56, a = v[1] * .95, b = a + (1 - a) * (.01 + .99 * v[2]), top = p.map((q, i) => [i / (n - 1) * W, Y - 5 - q * H * .47 * (.5 + .32 * abs(sin(i * .19 + 1)) + .18 * rnd(i))]), h = hits[hits.length - 1];
      const pos = h ? a + age(h) * c.rate(h.n) / c.len : -1; if (pos >= a && pos < b) { const x = pos * W, y = Y - H * .5 * sin(PI * (pos - a) / (b - a)); dot(x, y + 14, 15 + lv * 8, SAF); }
      const cutp = (lo, hi) => top.filter(([x]) => x >= lo * W - 6 && x <= hi * W + 6), hill = (q, col) => q.length > 1 && area([[q[0][0], Y], ...q, [q[q.length - 1][0], Y]], col); hill(top, DIM); const ridge = (k) => cutp(a, b).map(([x, y], i) => [x, Y - (Y - y) * (1 - k * .15) * (1 - .12 * sin(i * .33 + k * 2))]); for (let k = 0; k < 6; k++) hill(ridge(k), hue(k));
      g.save(); g.globalAlpha = .45; g.translate(0, Y * 2); g.scale(1, -1); for (let k = 0; k < 6; k += 2) hill(ridge(k), hue(k)); g.restore(); for (let i = 0; i < 9; i++) { const y = Y + 6 + i * (H - Y) / 9, s = sin(t * 1.2 + i * 2) * 14; g.strokeStyle = BG, g.lineWidth = 3 + lv * 5, g.beginPath(), g.moveTo(s, y), g.lineTo(W + s, y), g.stroke(); } line([[0, Y], [W, Y]], INK, 2);
    },
    function lighthouse() { // Vapor: a lighthouse in the mist. Cutoff opens the beam, resonance sharpens it, chorus thickens the fog
      const u = H / 262, bx = W * .3, Y = H * .86, K = kick(1.6), lx = bx, ly = 62 * u, a = sin(t * .55) * .32 + .12, op = .05 + .3 * v[0] + .22 * K * v[2], N = 5 + floor(v[0] * 9), L = W * 1.05;
      for (let i = 0; i < 40; i++) dot(rnd(i + 3) * W, rnd(i + 60) * H * .5, 1.1, i % 5 ? MID : INK);
      for (let i = 0; i < N; i++) { const q = N > 1 ? i / (N - 1) * 2 - 1 : 0, an = a + q * op, e = abs(q) > .99; g.globalAlpha = (e ? 1 : .35 + .5 * v[1] * (1 - abs(q))) * (.55 + .45 * max(K, lv)); line([[lx, ly], [lx + cos(an) * L, ly + sin(an) * L]], e ? INK : hue(i), e ? 4 : 2); g.globalAlpha = 1; }
      const S = [[-25, 224], [-15, 82], [15, 82], [25, 224]].map(([x, y]) => [bx + x * u, y * u]); area(S, LIL); for (let i = 0; i < 5; i++) { const y = 98 + i * 27, w = 15 + (y - 82) / 142 * 10, w2 = 15 + (y - 70) / 142 * 10; line([[bx - w * u, y * u], [bx + w2 * u, (y + 12) * u]], i % 2 ? AP : INK, 2); }
      area([[-20, 82], [20, 82], [20, 76], [-20, 76]].map(([x, y]) => [bx + x * u, y * u]), LIL); area([[-12, 76], [-12, 50], [12, 50], [12, 76]].map(([x, y]) => [bx + x * u, y * u]), LIL); area([[-16, 50], [0, 32], [16, 50]].map(([x, y]) => [bx + x * u, y * u]), AP); dot(lx, ly, (4 + 5 * max(K, lv)) * u, INK);
      area([[bx - 86 * u, Y + 6], [bx - 52 * u, Y - 12 * u], [bx + 38 * u, Y - 14 * u], [bx + 78 * u, Y + 6]], AZ);
      const M = 2 + floor(v[3] * 7); for (let r = 0; r < M; r++) { const y = H * (.5 + .44 * (r + .5) / M), o = t * (9 + r * 4) * (r % 2 ? 1 : -1); g.globalAlpha = .75; line(range(61, (i) => [i / 60 * W, y + sin(i * .21 + o * .06 + r) * (5 + 7 * v[3]) + sin(i * .5 - o * .04) * 3 * (1 + lv * 2)]), hue(r + 1), 2); g.globalAlpha = 1; }
    }];

  let far = 0, roadT = 0; // how far the car has gone
  const effects = [
    function lanterns() { // Echo: each note sends paper lanterns down a river, the copies grow fainter
      const Y = H * .7, gap = .3 + v[0] * .8, fb = .25 + v[2] * .65, sp = W * (.12 + v[1] * .16), L = hits.slice(-5); if (!L.length) L.push({ t: t - (t * .6 % 4) - .3, n: 60 });
      for (let i = 0; i < 6; i++) line(range(41, (j) => [j / 40 * W, Y + 8 + i * 13 + sin(j * .5 + t * 1.4 + i) * (2 + lv * 7)]), i ? DIM : PIN, i ? 2 : 3);
      for (const h of L) for (let j = 5; j >= 0; j--) { const a = age(h) - j * gap; if (a < 0) continue; const x = W * .06 + a * sp, y = Y - 17 + sin(t * 2 + j + h.n) * 4 - (h.n % 6) * H * .062, al = fb ** j * min(1, a * 5) * max(0, 1 - a / 5); if (al < .03 || x > W + 30) continue;
        g.globalAlpha = al; const s = 1 - j * .07; area([[x - 15 * s, y + 13], [x - 18 * s, y - 15 * s], [x + 18 * s, y - 15 * s], [x + 15 * s, y + 13]], j ? hue(j + 2) : SAF); line([[x - 21 * s, y + 14], [x + 21 * s, y + 14]], INK, 3); drop(x, y + 2, 5 * s, LE); g.globalAlpha = al * .3; area([[x - 15 * s, y + 20], [x + 15 * s, y + 20], [x + 9 * s, y + 48], [x - 9 * s, y + 48]], j ? LIL : SAF); g.globalAlpha = 1; }
    },
    function springs() { // Spring: weights on coil springs, each note pulls one. Turns sets the coils, damp how soon they settle, tone their width, level how far they go
      const u = H / 262, N = 5, turns = 5 + floor(v[1] * 11), top = 22 * u, wd = (11 + 11 * v[0]) * u; for (let i = 0; i < 22; i++) line([[W * .06 + i * W * .04, top], [W * .06 + i * W * .04 + 11, top - 11]], MID, 2); line([[W * .06, top], [W * .94, top]], LE, 4);
      for (let i = 0; i < N; i++) { const x = W * (.14 + .18 * i), c = hue([0, 2, 3, 4, 1][i]); let pull = sin(t * 1.3 + i * 1.7) * 3 * u, swing = 0, glow = 0;
        for (const h of hits) if (((h.n % N) + N) % N === i) { const a = age(h), e = exp(-a * (.7 + 3.6 * v[2])); pull += sin(a * (9.5 + i)) * e * (20 + 42 * v[3]) * u; swing += sin(a * 5.2) * e * 9 * u; glow = max(glow, e); }
        pull += lv * sin(t * 21 + i) * 2.5 * u; const len = max(48 * u, (92 + (i % 2) * 24) * u + pull), M = turns * 14, end = top + 12 * u + len, at = (q) => x + swing * q * q;
        const coil = (front) => { g.strokeStyle = glow > .12 ? INK : c; g.globalAlpha = front ? 1 : .42; g.lineWidth = front ? 1.7 : 1.1; for (let k = 0; k < turns; k++) { g.beginPath(); for (let j = 0; j <= 14; j++) { const f = (j / 14 + (front ? 0 : 1)) * PI, q = (k * TAU + f) / (turns * TAU), px = at(q) + cos(f) * wd, py = top + 12 * u + q * len; j ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } g.globalAlpha = 1; };
        line([[x, top], [x, top + 6 * u], [x + wd, top + 12 * u]], c, 2); coil(false); coil(true); const bx = at(1.05), by = end + 9 * u, r = (13 + (i % 3) * 3) * u; line([[at(1) + wd, end], [bx, by - 4 * u], [bx, by + 3 * u]], c, 2); drop(bx, by + r * 1.7 + 3 * u, r, glow > .12 ? INK : c); g.globalAlpha = .6; oval(bx - r * .15, by + r * 1.85 + 3 * u, r * .5, r * .5, c, 2); g.globalAlpha = 1;
        if (glow > .06) for (const d of [-1, 1]) for (let j = 1; j < 3; j++) { g.globalAlpha = glow; line([[bx + d * (r + 7 * j * u), by + r * .9], [bx + d * (r + 7 * j * u), by + r * 2.4]], c, 2); g.globalAlpha = 1; } }
      const F = H - 9 * u; line([[W * .06, F], [W * .94, F]], MID, 2);
    },
    function meadow() { // Grid: rows of grass, every note is a gust that crosses the field
      const nx = 10 + floor(v[0] * 22), ny = 3 + floor(v[1] * 6);
      for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) { const x = (i + .5 + (r % 2 ? .25 : -.25)) * W / nx, y = H * (.24 + .74 * (r + 1) / ny) - 4, h = H * (.13 + .1 * r / ny); let b = .12 * sin(t * 1.5 + i * .5 + r); let lit = 0;
        for (const q of hits) { const a = age(q), hx = (q.n * 7 % 24) / 24 * W, d = Math.hypot(x - hx, (y - H * .6) * 1.6), w = exp(-(((d - a * W * .42) / 46) ** 2)) * exp(-a * (2.2 - 1.8 * v[2])); b += (x > hx ? 1 : -1) * w * (.4 + v[3]); lit = max(lit, w); }
        g.strokeStyle = lit > .3 ? INK : hue(r + i / 9); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * .6, x + h * b * 1.1, y - h * (1 - abs(b) * .35)); g.stroke(); if ((i * 5 + r * 3) % 11 === 0) dot(x + h * b * 1.1, y - h * (1 - abs(b) * .35), 4, lit > .3 ? INK : SAF); }
    },
    function road() { // Drive: a little car on a wet hill road. Drive sets its speed, cutoff the reach of its lights, resonance the bumps, shape the slant of the rain
      const u = H / 262, K = kick(3.4), sp = 60 + 330 * v[3] + 160 * lv, dt = max(0, min(.1, t - roadT)); roadT = t; far += dt * sp;
      const amp = (6 + 20 * v[1]) * u, G = (x) => H * .8 + sin((x + far) * .011) * amp + sin((x + far) * .027 + 1) * amp * .4, hill = (y, h, k, m) => range(61, (i) => { const x = i / 60 * W, q = x + far * m; return [x, y - (sin(q * k) * .6 + sin(q * k * 2.3 + 2) * .4) * h]; });
      oval(W * .82, H * .2, 19 * u, 19 * u, LE, 2); for (const [y, h, k, m, c] of [[.5, 34, .009, .08, DU], [.6, 26, .013, .18, TE], [.69, 17, .019, .36, AZ]]) { const p = hill(H * y, h * u, k, m); area([[-4, H + 4], [-4, p[0][1]], ...p, [W + 4, p[60][1]], [W + 4, H + 4]], c); }
      for (let i = 0; i < 6; i++) { const L = W + 160, x = ((i * L / 6 + rnd(i) * 60 - far * .62) % L + L) % L - 80, y = H * .74, h = (34 + 24 * rnd(i + 4)) * u; line([[x, y + 14 * u], [x, y - h * .3]], MID, 2); area([[x - 12 * u, y - h * .2], [x, y - h], [x + 12 * u, y - h * .2]], i % 2 ? AQ : TE); }
      const top = range(81, (i) => [i / 80 * W, G(i / 80 * W)]); area([[-4, H + 4], [-4, top[0][1]], ...top, [W + 4, top[80][1]], [W + 4, H + 4]], LE); for (let x = -((far) % 62); x < W; x += 62) line([[x, G(x) + 17 * u], [x + 30, G(x + 30) + 17 * u]], MID, 4);
      const cx = W * .4, tilt = Math.atan2(G(cx + 44 * u) - G(cx - 44 * u), 88 * u), hop = K * 11 * u + abs(sin(t * 19)) * (1 + 2.5 * v[1]) * u * .6; g.save(); g.translate(cx, G(cx) - hop); g.rotate(tilt - K * .07); g.scale(u * 1.2, u * 1.2);
      const reach = 70 + 210 * v[0] + 60 * K; for (let i = 0; i < 6; i++) { g.globalAlpha = (i === 0 || i === 5 ? .95 : .4) * (.6 + .4 * max(K, lv)); line([[67, -25], [67 + reach, -25 + (i - 1.6) * reach * .085]], i === 0 || i === 5 ? INK : LE, 2); } g.globalAlpha = 1;
      const body = (c, f) => { g.fillStyle = c; g.beginPath(); f(); g.closePath(); ink(1.6); };
      body(AP, () => { g.moveTo(-64, -13); g.quadraticCurveTo(-69, -34, -58, -39); g.lineTo(-50, -61); g.quadraticCurveTo(-47, -68, -38, -68); g.lineTo(11, -68); g.quadraticCurveTo(21, -68, 26, -59); g.lineTo(37, -39); g.quadraticCurveTo(66, -37, 68, -22); g.lineTo(67, -13); });
      line([[-58, -39], [37, -39]], AP, 2); line([[-9, -39], [-9, -14]], AP, 2); line([[-3, -31], [5, -31]], INK, 2); body(INK, () => { g.moveTo(-50, -43); g.lineTo(-44, -60); g.lineTo(-13, -60); g.lineTo(-13, -43); }); body(INK, () => { g.moveTo(-6, -43); g.lineTo(-6, -60); g.lineTo(13, -60); g.lineTo(27, -43); });
      oval(65, -26, 4, 5, INK, 2); line([[-65, -31], [-66, -23]], LE, 4); line([[-43, -73], [15, -73]], LE, 2); line([[-36, -68], [-36, -73]], LE, 2); line([[8, -68], [8, -73]], LE, 2); // roof rack with a folded umbrella
      area([[-40, -76], [6, -81], [6, -74]], AZ); line([[6, -78], [21, -79], [24, -76], [22, -73]], AZ, 2); drop(-26, -24, 5.5, AQ);
      for (const x of [-37, 41]) { g.save(); g.translate(x, -11); dot(0, 0, 14, LE); oval(0, 0, 8, 8, AQ, 2); g.rotate(far / (14 * u * 1.2)); for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; line([[0, 0], [cos(q) * 8, sin(q) * 8]], AQ, 2); } g.restore(); }
      for (let i = 0; i < 5; i++) { const q = (t * (1.3 + v[3]) + i / 5) % 1; g.globalAlpha = (1 - q) * (.35 + .65 * v[3]); oval(-72 - q * (34 + 50 * v[3]), -15 - q * 15, 3 + q * 9, 3 + q * 8, DU, 2); } g.globalAlpha = 1; g.restore();
      for (const h of hits.slice(-4)) { const a = age(h); if (a < 1) for (let i = 0; i < 14; i++) { const w = i % 2 ? 48 : -44, vx = (rnd(i + h.n) - .75) * 260 * u, vy = -(70 + 150 * rnd(i * 2 + h.n)) * u; dot(cx + w * u + vx * a, G(cx) + vy * a + 330 * u * a * a, 3 * (1 - a) + .8, i % 3 ? AZ : INK); } } // water thrown up from the road
      const sl = 4 + 24 * v[2] + 14 * v[3]; for (let i = 0; i < 42; i++) { const q = (t * (1.2 + rnd(i) * .8) + rnd(i + 9)) % 1, x = ((rnd(i + 30) * W * 1.3 - q * sl * 9) % (W * 1.2) + W * 1.2) % (W * 1.2), y = q * H; line([[x, y], [x - sl * .6, y + 11]], i % 5 ? DIM : MID, 2); }
    },
    function telephone() { // Phone: an old dial telephone. A note makes it ring: the handset hops once per repeat, the dial turns, cycles speeds up the bell
      const u = H / 262, rep = 1 + floor(v[2] * 5), h = hits[hits.length - 1], a = h ? age(h) : 9, beat = .3 - .14 * v[1], n = floor(a / beat), ring = n < rep ? 1 - n / rep * .6 : 0, hop = ring ? sin((a / beat % 1) * PI) * 26 * ring : 0, P = max(ring, min(1, lv * 1.3)), jit = ring * sin(t * 70) * 1.8;
      const X = (x) => W / 2 + (x + jit) * u * 1.12, Y = (y) => y * u, path = (c, w, f) => { g.fillStyle = c; g.beginPath(); f(); g.closePath(); ink(w); }, to = (x, y) => g.lineTo(X(x), Y(y)), q = (x1, y1, x, y) => g.quadraticCurveTo(X(x1), Y(y1), X(x), Y(y)), c3 = (x1, y1, x2, y2, x, y) => g.bezierCurveTo(X(x1), Y(y1), X(x2), Y(y2), X(x), Y(y));
      line([[W * .08, Y(240)], [W * .92, Y(240)]], MID, 2);
      for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const z = (t * 1.5 + i / 5) % 1; g.globalAlpha = (1 - z) * P * (.35 + .65 * v[3]); g.strokeStyle = hue(i + 1); g.lineWidth = 1.5; g.beginPath(); g.arc(X(d * 92), Y(74), (24 + z * 92) * u, d > 0 ? -.62 : PI - .62, d > 0 ? .62 : PI + .62); g.stroke(); } g.globalAlpha = 1; // the bell
      line(range(120, (i) => { const f = i / 119, r = 5.5, w = f * TAU * 17; return [X(-104 - sin(f * PI) * 46 + cos(w) * r), Y(94 - hop * (1 - f) + f * 128 + sin(w) * r)]; }), VI, 2); // curly cord
      path(AP, 2, () => { g.moveTo(X(-52), Y(94)); q(0, 84, 52, 94); c3(66, 128, 84, 164, 108, 208); q(114, 224, 98, 226); to(-98, 226); q(-114, 224, -108, 208); c3(-84, 164, -66, 128, -52, 94); });
      line([[X(-96), Y(212)], [X(96), Y(212)]], AP, 2); for (const x of [-84, 66]) path(LE, 1.4, () => { g.moveTo(X(x), Y(226)); to(x + 18, 226); to(x + 14, 238); to(x + 4, 238); });
      for (const x of [-46, 46]) path(LE, 1.6, () => { g.moveTo(X(x - 11), Y(94)); to(x - 15, 74); to(x - 7, 74); to(x - 4, 84); to(x + 4, 84); to(x + 7, 74); to(x + 15, 74); to(x + 11, 94); }); // cradle
      const yy = -hop, tl = ring * sin(a / beat * PI) * .09 * (n % 2 ? -1 : 1); g.save(); g.translate(X(0), Y(58 + yy)); g.rotate(tl); g.translate(-X(0), -Y(58 + yy)); path(ring > .05 ? INK : AQ, 2, () => { g.moveTo(X(-106), Y(82 + yy)); c3(-112, 48 + yy, -92, 34 + yy, -62, 38 + yy); q(0, 26 + yy, 62, 38 + yy); c3(92, 34 + yy, 112, 48 + yy, 106, 82 + yy); q(84, 92 + yy, 62, 82 + yy); q(64, 60 + yy, 48, 56 + yy); q(0, 47 + yy, -48, 56 + yy); q(-64, 60 + yy, -62, 82 + yy); q(-84, 92 + yy, -106, 82 + yy); }); line(range(17, (i) => [X(-104 + i * 2.6), Y(75 + yy + sin(i / 16 * PI) * 7)]), AQ, 2); line(range(17, (i) => [X(62 + i * 2.6), Y(75 + yy + sin(i / 16 * PI) * 7)]), AQ, 2); g.restore();
      const cy = 158, R = 45, spin = (h ? exp(-a * 2.6) * (1.2 + 2.6 * ((h.n % 10) / 10)) : 0) + v[0] * 1.1, ov = (r, c, w) => oval(X(0), Y(cy), r * u * 1.12, r * u * 1.12, c, w); // the dial, still turning back after each note
      ov(R + 6, LE, 4); ov(R, AZ, 2); for (let i = 0; i < 10; i++) { const an = -PI * .28 - i * PI * .165 + spin, on = h && ring && h.n % 10 === i; dot(X(cos(an) * 33), Y(cy) + sin(an) * 33 * u * 1.12, 7.2 * u, on ? INK : hue(i)); }
      ov(18, LE, 2); drop(X(0), Y(cy + 3), 8 * u, P > .1 ? INK : AQ); line([[X(40), Y(cy + 27)], [X(27), Y(cy + 19)]], LE, 4);
    },
    function breaker() { // Impact: a wave breaks on a rock
      const K = kick(3.2), P = min(1, K + lv), rx = W * (.5 + .28 * v[0]), Y = H * .72, sw = (x) => Y + sin(x / W * 9 - t * 1.7) * H * .035 - exp(-(((x - rx + 92) / 66) ** 2)) * H * (.08 + .34 * P * (.4 + .6 * v[1]));
      const N = 18 + floor(v[3] * 40), F = hits.slice(-4); for (const h of F) { const a = age(h); if (a > 1.7) continue; for (let i = 0; i < N; i++) { const vx = (rnd(i + h.n) - .62) * W * .5, vy = -H * (.7 + 1.1 * rnd(i * 2 + h.n)) * (.6 + .5 * v[1]), x = rx - 36 + vx * a, y = Y - H * .15 + vy * a + H * 1.35 * a * a; if (y < H) dot(x, y, (2 + 4 * rnd(i + 3)) * (1 - a / 1.9), i % 5 ? INK : SAF); } }
      area([[rx - 46, H], [rx - 32, H * .5], [rx - 6, H * .3], [rx + 32, H * .36], [rx + 50, H * .58], [rx + 88, H]], AP); line([[rx - 6, H * .3], [rx + 6, H * .5], [rx - 9, H * .66]], OR, 3); line([[rx + 32, H * .36], [rx + 27, H * .56]], OR, 3);
      const p = range(101, (i) => [i / 100 * W, sw(i / 100 * W)]); area([[0, H], ...p, [W, H]], DK); line(p, LIL, 4); for (let r = 1; r < 3; r++) line(p.map(([x, y]) => [x, y + r * H * .085 + sin(x * .02 + t + r) * 4]), hue(r * 5 + 1), 2);
    },
    function kite() { // Tilt: a kite that leans with the pitch shift, ghosts follow it
      const K = kick(2.5), lean = -.5 + v[0] * 1.6 + sin(t * .9) * .08, gN = 1 + floor(v[2] * 5), wide = .12 + .24 * v[3];
      for (let i = 0; i < 9; i++) { const x = ((rnd(i) * W + t * (22 + 34 * rnd(i + 2))) % (W + 120)) - 60; line([[x, H * (.1 + .09 * i)], [x + 46 + lv * 50, H * (.1 + .09 * i)]], DIM, 3); }
      const pos = (q) => [W * (.55 + wide * sin(q * .7)), H * (.42 - .16 * sin(q * 1.1)) - K * 16]; line([[0, H], [W * .2, H * .93], [W * .3, H]], PIN, 3); 
      for (let j = gN; j >= 0; j--) { const q = t - j * (.08 + v[1] * .5), [x, y] = pos(q), a = lean + cos(q * .7) * .35, s = 1.1; g.globalAlpha = j ? .42 * (1 - j / (gN + 1)) : 1; if (!j) { g.strokeStyle = MID; g.lineWidth = 1.2; g.beginPath(); g.moveTo(W * .17, H * .95); g.quadraticCurveTo(W * .36, H * .86, x, y); g.stroke(); }
        g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); area([[0, -48], [31, -8], [0, 0]], j ? LIL : SAF); area([[0, -48], [-31, -8], [0, 0]], j ? LIL : INK); area([[31, -8], [0, 46], [0, 0]], j ? LIL : LIL); area([[-31, -8], [0, 46], [0, 0]], j ? LIL : MDK); if (!j) { const T = range(9, (i) => [sin(t * 4 - i * .8) * (3 + i * 1.5), 46 + i * 10]); line(T, INK, 2); for (const i of [3, 5, 7]) area([[T[i][0] - 8, T[i][1] - 5], [T[i][0] + 8, T[i][1] + 5], [T[i][0] + 8, T[i][1] - 5], [T[i][0] - 8, T[i][1] + 5]], SAF); } g.restore(); } g.globalAlpha = 1;
    }];

  // Voice page: five keys played one over the other (bars below), and what the synth makes of them. Portamento bends the way from one note to the next
  function voices({ m, port, det, n, eng }) {
    const X0 = W * .05, X1 = W * .95, N = 5, w = (X1 - X0) / (N + .45), LV = [1, 3, 0, 4, 2], top = H * .17, bot = H * .7, Y = (l) => bot - l / 4 * (bot - top), X = (q) => X0 + q * w, at = (t * .9) % (N + 1), gl = port > 0 ? .1 + port * .8 : 0;
    const on = (i) => at >= i && at < i + 1.45, from = (i) => LV[max(0, i - 1)], stroke = (c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.stroke(); }, ease = (q) => q * q * (3 - 2 * q);
    const lev = (i, q) => { const a = gl && i ? min(1, q / gl) : 1; return from(i) + (LV[i] - from(i)) * ease(a); }, AC = PAL[eng][0];
    g.beginPath(); for (let l = 0; l < 5; l++) { g.moveTo(X0, Y(l)); g.lineTo(X1, Y(l)); } stroke('#1D1B33', 1);
    for (let i = 0; i < N; i++) { g.fillStyle = on(i) ? LE : DIM; g.beginPath(); g.roundRect(X(i), H * .84 + (i % 2) * 11, w * 1.4, 6, 3); g.fill(); }
    if (at < N + .45) { g.beginPath(); g.moveTo(X(at), top - 10); g.lineTo(X(at), H * .84 - 8); stroke(MID, 1); }
    const lines = m === 3 ? n : 1, len = m ? 1 : 1.4, fan = (j) => lines > 1 ? (j / (lines - 1) * 2 - 1) * (3 + det * 20) : 0;
    for (let i = 0; i < N; i++) {
      const end = m && i === N - 1 ? 1.4 : m === 2 ? 1 : len - (m ? .07 : 0), lit = m ? at >= i && at < i + (i === N - 1 ? 1.4 : 1) : at >= i && at < i + 1.4;
      for (let j = 0; j < lines; j++) { g.beginPath(); for (let k = 0; k <= 30; k++) { const q = k / 30 * end, y = Y(lev(i, q)) + fan(j); k ? g.lineTo(X(i + q), y) : g.moveTo(X(i), y); } stroke(lit ? AC : MID, lit ? 2.4 : 1.6); }
      if (m === 2 && !gl && i) { g.beginPath(); g.moveTo(X(i), Y(from(i))); g.lineTo(X(i), Y(LV[i])); stroke(lit ? AC : MID, lit ? 2.4 : 1.6); }
      if (m !== 2 || !i) for (let j = 0; j < lines; j++) drop(X(i), Y(lev(i, 0)) + fan(j) - 1, 6, lit ? AP : LE);
    }
    if (m && at < N + .4) { const i = min(N - 1, floor(at)), y = Y(lev(i, at - i)); g.fillStyle = INK; for (let j = 0; j < lines; j++) { g.beginPath(); g.arc(X(at), y + fan(j), 4, 0, TAU); g.fill(); } }
    if (!m) for (let i = 0; i < N; i++) if (at >= i && at < i + 1.4) { g.fillStyle = INK; g.beginPath(); g.arc(X(at), Y(lev(i, at - i)), 4, 0, TAU); g.fill(); }
  }
  return { voice(ctx, w, h, k, c) { g = ctx; W = w; H = h; t = c.t; g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round'; voices(c); g.restore(); }, pal: (eng, fx) => PAL[fx >= 0 ? 8 + fx : eng], draw(ctx, w, h, k, c) { g = ctx; W = w; H = h; t = c.t; lv = c.lv; hits = c.hits; v = c.v; [LIL, SAF, PIN, DK, MDK] = PAL[c.fx >= 0 ? 8 + c.fx : c.eng]; g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.beginPath(); g.roundRect(0, 0, W, H, 14); g.clip(); g.lineCap = g.lineJoin = 'round'; (c.fx >= 0 ? effects[c.fx] : engines[c.eng])(c); g.restore(); } };
})();
