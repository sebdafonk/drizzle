// Drizzle: the two ends of the master section, around the effects of the tape output. Shared by the audio thread and the export. GPL-3.0-only.
globalThis.DrizzleMaster = (() => {
  const SR = 44100, { PI, cos, sin, sqrt, abs, max, min, exp } = Math;
  const EQ = { n: 'EQ', d: ['Low', 'Mid', 'High', 'Amount'], v: [.5, .5, .5, 1] }; // 50 is flat, 12 dB each way at full amount
  const OUT = { n: 'Out', d: ['Left', 'Right', 'Drive', 'Release'], v: [1, 1, 0, .4] };
  // one band: low shelf, bell or high shelf. At 0 dB it lets everything through untouched
  const band = (type, hz) => {
    const w = 2 * PI * hz / SR, c = cos(w), al = sin(w) / 2 * Math.SQRT2, z = [0, 0, 0, 0]; let db = 0, b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    const tune = () => {
      const A = 10 ** (db / 40), q = 2 * sqrt(A) * al, s = type === 'low' ? 1 : -1; let a0;
      if (type === 'mid') { a0 = 1 + al / A; b0 = (1 + al * A) / a0; b1 = a1 = -2 * c / a0; b2 = (1 - al * A) / a0; a2 = (1 - al / A) / a0; return; }
      a0 = A + 1 + s * (A - 1) * c + q; b0 = A * (A + 1 - s * (A - 1) * c + q) / a0; b1 = s * 2 * A * (A - 1 - s * (A + 1) * c) / a0; b2 = A * (A + 1 - s * (A - 1) * c - q) / a0; a1 = -s * 2 * (A - 1 + s * (A + 1) * c) / a0; a2 = (A + 1 + s * (A - 1) * c - q) / a0;
    };
    return (L, R, n, to, snap) => {
      if (db !== to) { db = snap || abs(to - db) < .02 ? to : db + (to - db) * .12; tune(); } // small steps, so a turned dial does not crackle
      if (!db && abs(z[0]) + abs(z[1]) + abs(z[2]) + abs(z[3]) < 1e-9) { z.fill(0); return; }
      for (let i = 0; i < n; i++) { let x = L[i], y = b0 * x + z[0]; z[0] = b1 * x - a1 * y + z[1]; z[1] = b2 * x - a2 * y; L[i] = y; x = R[i]; y = b0 * x + z[2]; z[2] = b1 * x - a1 * y + z[3]; z[3] = b2 * x - a2 * y; R[i] = y; }
    };
  };
  function make() {
    const B = [band('low', 180), band('mid', 1000), band('high', 5000)]; let eq = [0, 0, 0], l = 1, r = 1, dr = 0, tl = 1, tr = 1, td = 0, rel = .4, env = 0, first = true;
    return {
      eq(on, v) { eq = [0, 1, 2].map((i) => on ? (v[i] - .5) * 24 * v[3] : 0); },
      out(on, v) { tl = on ? v[0] : 1; tr = on ? v[1] : 1; td = on ? v[2] : 0; rel = v[3]; },
      pre(L, R, n) { B.forEach((f, i) => f(L, R, n, eq[i], first)); },
      post(L, R, n) {
        if (first) { l = tl; r = tr; dr = td; first = false; }
        if (l === 1 && r === 1 && !dr && tl === 1 && tr === 1 && !td) { env = 0; return; }
        const up = 1 - exp(-1 / (SR * .002)), down = 1 - exp(-1 / (SR * .02 * 50 ** rel)), T = .25; // release: 20 ms to 1 s
        for (let i = 0; i < n; i++) {
          l += (tl - l) * .001; r += (tr - r) * .001; dr += (td - dr) * .001;
          let a = L[i], b = R[i];
          if (dr > 1e-5) { // both sides share one level reading, so the picture does not lean
            const g = 1 + dr * 7, p = max(abs(a), abs(b)) * g; env += (p - env) * (p > env ? up : down);
            const k = g * (env > T ? (T / env) ** (min(1, dr * 3) * .8) : 1), h = dr * dr * 3; a *= k; b *= k; // then it folds over softly, more and more
            a = a * (1 + h) / (1 + h * abs(a) * 1.6); b = b * (1 + h) / (1 + h * abs(b) * 1.6); }
          L[i] = a * l; R[i] = b * r;
        }
        if (abs(tl - l) + abs(tr - r) + abs(td - dr) < 1e-5) { l = tl; r = tr; dr = td; }
      }
    };
  }
  return { EQ, OUT, make };
})();
