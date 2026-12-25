// Drizzle scenes: one small weather picture per engine and per effect. They react to the level, the notes and the four dials.
self.Scenes = (() => {
  let LIL, SAF, PIN, DK, MDK; const INK = '#F1EFFF', DIM = '#352F5C', MID = '#5C549A', TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, exp, PI } = Math;
  // Fine lines on black, few colours: blue, green, red, a lavender white, and dusky violets for the background
  const AZ = '#5A84FF', AQ = '#57EFA4', AP = '#FF5266', LE = '#CFCBFA', TE = '#35A592', DU = '#766DC2', OR = AP, VI = AZ, HUE = [AZ, TE, AQ, LE, AP, DU], hue = (i) => HUE[((floor(i) % 6) + 6) % 6], BG = '#0A0B0C', ORA = AP, YEL = LE;
  const set = (...c) => [...c, '#3B3468', '#5C549A'];
  const PAL = [set(AQ, OR, AZ), set(AZ, LE, OR), set(VI, LE, AQ), set(AZ, AP, VI), set(OR, LE, AQ), set(LE, OR, AZ), set(AP, AQ, OR), set(AQ, LE, AZ), set(LE, AP, AZ), set(AQ, OR, VI), set(AQ, AP, LE), set(VI, LE, AZ), set(OR, LE, AZ), set(AZ, AP, AQ), set(AP, AQ, VI)];
  const rnd = (i) => { const x = sin(i * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
  let g, W, H, t, lv, hits, v;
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
        const on = K > .04; line(range(17, (j) => { const f = j / 16; return P([x + sin(f * PI) * am * (on ? cos(t * (34 + 30 * v[0])) : 1), top[1] + (y1 - top[1]) * f]); }), on ? INK : hue(i / 4), on ? 4 : 2);
        if (on) for (let k = 0; k < 6; k++) { const d = a * (50 + 60 * rnd(k + i)), an = rnd(k * 3 + i) * TAU, m = (top[1] + y1) / 2; g.globalAlpha = K; const [sx, sy] = P([x + cos(an) * d, m + sin(an) * d * .8]); dot(sx, sy, 2 + 2.5 * rnd(k + 9), k % 2 ? INK : PIN); g.globalAlpha = 1; } }
      area([[-96, 114], [-76, 114], [112, -62], [110, -86], [98, -78], [-94, 92]].map(P), DK); line([[-96, 114], [-76, 114], [112, -62], [110, -86], [98, -78], [-94, 92]].map(P), LIL, 3, true);
      line(curve(neck).map(P), DK, 15 * u); line(curve(neck.map(([x, y]) => [x, y - 6])).map(P), LIL, 3.5); line(curve(neck.map(([x, y]) => [x, y + 5])).map(P), LIL, 3.5);
      line([P([-102, -104]), P([-94, 100])], DK, 15 * u); line([P([-107, -104]), P([-99, 100])], LIL, 3.5); line([P([-97, -104]), P([-89, 100])], LIL, 3.5);
      const [tx, ty] = P([-103, -110]); dot(tx, ty, 12 * u, SAF); dot(tx, ty, 5 * u, '#0A0B0C'); area([[-116, 122], [-62, 122], [-72, 108], [-108, 108]].map(P), SAF); for (let i = 0; i < N; i += 2) { const [px, py] = P(bez(neck, .06 + .86 * i / (N - 1))); dot(px, py, 2, INK); }
    },
    function flock() { // Cluster: a flock of swallows
      const n = 5 + floor(v[1] * 34), cx = W / 2 + sin(t * .35) * W * .13, cy = H / 2 + sin(t * .53) * H * .08, K = kick(3);
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + t * .12, r = Math.sqrt((i + .4) / n) * (.28 + .72 * v[0]) + K * .06, w = v[3] * 22, x = cx + cos(a) * r * W * .4 + sin(t * 1.1 + i) * w, y = cy + sin(a) * r * H * .4 + cos(t * 1.4 + i * 1.7) * w * .6;
        const s = 7 + 5 * rnd(i) + v[2] * 5, f = sin(t * (7 + rnd(i) * 4) + i) * (.35 + lv * 1.3) * s; g.strokeStyle = i < K * 6 ? INK : hue(i); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - s * 1.5, y - f); g.quadraticCurveTo(x - s * .5, y - s * .5, x, y); g.quadraticCurveTo(x + s * .5, y - s * .5, x + s * 1.5, y - f); g.stroke();
      }
    },
    function moons() { // FM: a moon whose path is bent by a second one
      const cx = W / 2, cy = H / 2, q = [.5, 1, 1.5, 2, 3, 3.5, 4, 5, 6, 7, 9, 11][floor(v[0] * 11.99)], R = H * .33, K = kick(2 + 4 * (1 - v[3])), D = H * .14 * v[1] * (.6 + K * .8 + lv);
      const P = (a) => { const r = R + D * sin(a * q + v[2] * 2 * sin(a * q * 2)); return [cx + cos(a) * r * 1.9, cy + sin(a) * r]; }, turns = q % 1 ? 2 : 1;
      line(range(361, (i) => P(i / 360 * TAU * turns)), LIL, 2.5); const mr = H * .13 + K * 5; oval(cx, cy, mr, mr, SAF, 4); g.save(); g.beginPath(); g.arc(cx, cy, mr, 0, TAU); g.clip(); for (let i = 0; i < 6; i++) oval(cx + mr * (.32 + i * .17), cy - mr * .12, mr, mr, i ? hue(i + 2) : SAF, 2); g.restore(); for (let i = 1; i < 4; i++) { g.globalAlpha = .5 - i * .12; line(range(181, (j) => { const [px, py] = P(j / 180 * TAU * turns); return [cx + (px - cx) * (1 - i * .09), cy + (py - cy) * (1 - i * .09)]; }), hue(i), 2); } g.globalAlpha = 1;
      const a = t * .8, [x, y] = P(a), b = a * q; dot(x, y, 11, INK); dot(x + cos(b) * 23, y + sin(b) * 23, 4.5, PIN); for (let i = 0; i < 24; i++) dot(rnd(i) * W, rnd(i + 50) * H, 1.2, MID);
    },
    function wave() { // Waves: one big breaker, its foam flies on each note; the ripple in front has the shape of the sound
      const u = H / 262, K = kick(2.6), A = min(1, K * .8 + lv * .6), wd = .85 + .75 * v[1], bob = sin(t * 1.1) * 4, cx = W * .46 + sin(t * .5) * 24 * v[3], P = ([x, y]) => [cx + x * u * wd, y * u], cl = v[0] * 26 + A * 12;
      const w = .5 + .42 * v[1], f = (p) => { p -= floor(p); const a = sin(p * TAU), b = 1 - 4 * abs(p - .5), c = 1 - 2 * p, d = p < w ? .8 : -.8, m = v[0] * 3; return m < 1 ? a + (b - a) * m : m < 2 ? b + (c - b) * (m - 1) : c + (d - c) * (m - 2); };
      for (let i = 0; i < 4; i++) oval(W * .84, H * .22, (27 - i * 6) * u, (27 - i * 6) * u, i ? hue(3 - i % 2) : SAF, 2); for (let i = 0; i < 3; i++) line([[W * .84 - (44 - i * 9) * u, H * .22 + (36 + i * 9) * u], [W * .84 + (44 - i * 9) * u, H * .22 + (36 + i * 9) * u]], SAF, 3);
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

  const effects = [
    function lanterns() { // Echo: each note sends paper lanterns down a river, the copies grow fainter
      const Y = H * .7, gap = .3 + v[0] * .8, fb = .25 + v[2] * .65, sp = W * (.12 + v[1] * .16), L = hits.slice(-5); if (!L.length) L.push({ t: t - (t * .6 % 4) - .3, n: 60 });
      for (let i = 0; i < 6; i++) line(range(41, (j) => [j / 40 * W, Y + 8 + i * 13 + sin(j * .5 + t * 1.4 + i) * (2 + lv * 7)]), i ? DIM : PIN, i ? 2 : 3);
      for (const h of L) for (let j = 5; j >= 0; j--) { const a = age(h) - j * gap; if (a < 0) continue; const x = W * .06 + a * sp, y = Y - 17 + sin(t * 2 + j + h.n) * 4 - (h.n % 6) * H * .062, al = fb ** j * min(1, a * 5) * max(0, 1 - a / 5); if (al < .03 || x > W + 30) continue;
        g.globalAlpha = al; const s = 1 - j * .07; area([[x - 15 * s, y + 13], [x - 18 * s, y - 15 * s], [x + 18 * s, y - 15 * s], [x + 15 * s, y + 13]], j ? hue(j + 2) : SAF); line([[x - 21 * s, y + 14], [x + 21 * s, y + 14]], INK, 3); drop(x, y + 2, 5 * s, LE); g.globalAlpha = al * .3; area([[x - 15 * s, y + 20], [x + 15 * s, y + 20], [x + 9 * s, y + 48], [x - 9 * s, y + 48]], j ? LIL : SAF); g.globalAlpha = 1; }
    },
    function cave() { // Spring: a cave, drops fall from the stalactites and ring in the pool
      const n = 7 + floor(v[1] * 9), P = H * .82, L = (i) => H * (.12 + .3 * rnd(i + 5)) * (.7 + .5 * v[0]), X = (i) => (i + .5) * W / n, life = 1.2 + 2.6 * (1 - v[2]);
      area([[0, 0], ...range(n, (i) => [[X(i) - W / n * .42, H * .05], [X(i), L(i)], [X(i) + W / n * .42, H * .05]]).flat(), [W, 0]], MID); for (let i = 0; i < n; i++) for (let k = 1; k < 4; k++) line([[X(i) - W / n * .42 * (1 - k * .26), H * .05], [X(i), L(i) * (1 - k * .16)], [X(i) + W / n * .42 * (1 - k * .26), H * .05]], hue(i + k), 2); line([[0, P], [W, P]], PIN, 2.5);
      const D = hits.map((h) => ({ i: h.n * 5 % n, a: age(h), c: SAF })); for (let i = 0; i < 3; i++) { const c = floor(t / 2.3 + i / 3); D.push({ i: floor(rnd(c * 7 + i) * n), a: (t / 2.3 + i / 3 - c) * 2.3, c: INK }); }
      for (const d of D) { const x = X(d.i), y0 = L(d.i) + 6, f = .45, q = d.a / f; if (q < 1) drop(x, y0 + (P - y0) * q * q, 6, d.c); else for (let r = 0; r < 3; r++) { const a = (d.a - f - r * .2) / life; if (a > 0 && a < 1) { g.globalAlpha = (1 - a) * (.4 + .6 * v[3]); oval(x, P + 6, 10 + a * W * .19, 2 + a * H * .09, d.c === SAF ? hue(d.i + r) : MID, 3); } } g.globalAlpha = 1; }
    },
    function meadow() { // Grid: rows of grass, every note is a gust that crosses the field
      const nx = 10 + floor(v[0] * 22), ny = 3 + floor(v[1] * 6);
      for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) { const x = (i + .5 + (r % 2 ? .25 : -.25)) * W / nx, y = H * (.24 + .74 * (r + 1) / ny) - 4, h = H * (.13 + .1 * r / ny); let b = .12 * sin(t * 1.5 + i * .5 + r); let lit = 0;
        for (const q of hits) { const a = age(q), hx = (q.n * 7 % 24) / 24 * W, d = Math.hypot(x - hx, (y - H * .6) * 1.6), w = exp(-(((d - a * W * .42) / 46) ** 2)) * exp(-a * (2.2 - 1.8 * v[2])); b += (x > hx ? 1 : -1) * w * (.4 + v[3]); lit = max(lit, w); }
        g.strokeStyle = lit > .3 ? INK : hue(r + i / 9); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * .6, x + h * b * 1.1, y - h * (1 - abs(b) * .35)); g.stroke(); if ((i * 5 + r * 3) % 11 === 0) dot(x + h * b * 1.1, y - h * (1 - abs(b) * .35), 4, lit > .3 ? INK : SAF); }
    },
    function storm() { // Drive: a thundercloud, louder means more lightning
      const cy = H * (.36 - .14 * v[0]), K = kick(5), P = min(1, K + lv * (1 + v[3])), sl = 9 + v[2] * 14;
      for (let i = 0; i < 46; i++) { const a = (t * (1.1 + rnd(i)) + rnd(i + 9)) % 1, x = rnd(i + 30) * W * 1.1, y = cy + a * (H - cy); line([[x, y], [x - sl * .6, y + sl]], DIM, 2); }
      const N = P > .12 ? 1 + floor(P * (1 + v[3] * 4)) : 0, s = floor(t * 11); for (let b = 0; b < N; b++) { let x = W * (.2 + .6 * rnd(s + b * 13)), y = cy + 20; const p = [[x, y]]; for (let i = 0; y < H * .97 && i < 14; i++) { x += (rnd(s * 3 + i + b * 41) - .5) * (30 + 60 * v[1]); y += H * .09; p.push([x, y]); if (rnd(i + s + b) < v[1] * .6) line([[x, y], [x + (rnd(i + b) - .5) * 90, y + 28]], LIL, 2); } line(p, b ? hue(b + 1) : SAF, 5 - min(3, b)); }
      puff(range(11, (i) => [W / 2 + (i - 5) * W * .066, cy + sin(i * 1.9 + t * .6) * 7 - (i % 2) * 15, H * (.1 + .045 * rnd(i)) * (1 + P * .1), P > .5 && i % 3 === s % 3 ? INK : hue(4 + (i % 3))]));
    },
    function wires() { // Phone: birds on a line, they hop and stutter
      const n = 4 + floor(v[1] * 6), Yw = (w, x) => H * (.34 + w * .2) + sin(PI * x / W) * H * .09 + sin(t * 30 + x * .05) * lv * 5;
      for (const x of [W * .04, W * .96]) { line([[x, H * .14], [x, H]], MID, 7); for (let w = 0; w < 3; w++) line([[x - 17, H * (.34 + w * .2)], [x + 17, H * (.34 + w * .2)]], MID, 5); } for (let w = 0; w < 3; w++) line(range(41, (i) => [W * (.04 + .92 * i / 40), Yw(w, i / 40 * W)]), DIM, 2.5);
      const rep = 1 + floor(v[2] * 5); for (let w = 0; w < 3; w++) for (let i = 0; i < n; i++) { const id = w * n + i, x = W * (.12 + .76 * (i + .5 * rnd(id)) / n), h = [...hits].reverse().find((q) => q.n * 5 % (n * 3) === id); let up = 0; if (h) { const a = age(h) / .26; if (a < rep) up = sin((a % 1) * PI) * 30 * (1 - floor(a) / rep * .6); }
        const y = Yw(w, x) - 11 - up, d = rnd(id + 4) > .5 ? 1 : -1, C = up > 1 ? INK : hue(id); g.fillStyle = C; g.beginPath(); g.ellipse(x, y, 12, 8.5, -.3 * d, 0, TAU); ink(); dot(x + d * 9, y - 8, 6, C); area([[x + d * 14, y - 10], [x + d * 21, y - 7], [x + d * 14, y - 5]], up > 1 ? INK : SAF); area([[x - d * 9, y], [x - d * 25, y + 6], [x - d * 10, y + 6]], C); dot(x + d * 10, y - 9, 1.5, '#0A0B0C');
        if (up > 1) line([[x - 5, y - up * .1 + 20], [x + 5, y - up * .1 + 20]], MID, 2); }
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

  return { pal: (eng, fx) => PAL[fx >= 0 ? 8 + fx : eng], draw(ctx, w, h, k, c) { g = ctx; W = w; H = h; t = c.t; lv = c.lv; hits = c.hits; v = c.v; [LIL, SAF, PIN, DK, MDK] = PAL[c.fx >= 0 ? 8 + c.fx : c.eng]; g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.beginPath(); g.roundRect(0, 0, W, H, 14); g.clip(); g.lineCap = g.lineJoin = 'round'; (c.fx >= 0 ? effects[c.fx] : engines[c.eng])(c); g.restore(); } };
})();
