// Reads OP-1 backups: AIFF/AIFC audio, the settings inside them, and .zip files. Nothing is uploaded.
self.Backup = (() => {
  const SR = 44100, tag = (d, o) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));
  function aiff(buf) {
    const d = new DataView(buf);
    if (buf.byteLength < 54 || tag(d, 0) !== 'FORM') throw Error('not an AIFF file');
    let o = 12, ch = 1, bits = 16, rate = SR, comp = 'NONE', ss = 0, sl = 0, json = null;
    while (o + 8 <= buf.byteLength) {
      const id = tag(d, o), n = d.getUint32(o + 4), p = o + 8;
      if (id === 'COMM') {
        ch = d.getUint16(p); bits = d.getUint16(p + 6);
        rate = (d.getUint32(p + 10) * 2 ** 32 + d.getUint32(p + 14)) * 2 ** ((d.getUint16(p + 8) & 0x7fff) - 16383 - 63);
        if (n >= 22) comp = tag(d, p + 18);
      } else if (id === 'SSND') { ss = p + 8 + d.getUint32(p); sl = Math.min(n - 8, buf.byteLength - ss); }
      else if (id === 'APPL' && tag(d, p) === 'op-1') {
        const s = new TextDecoder().decode(new Uint8Array(buf, p + 4, Math.min(n - 4, buf.byteLength - p - 4)));
        try { json = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); } catch (e) { json = null; }
      }
      o = p + n + (n & 1);
    }
    const by = bits >> 3, fr = Math.floor(sl / (by * ch)), le = comp === 'sowt', fl = /^fl32$/i.test(comp);
    if (!['NONE', 'sowt', 'fl32', 'FL32', 'twos', 'in24', 'in32'].includes(comp)) throw Error('unsupported audio format ' + comp);
    const rd = fl ? (q) => d.getFloat32(q) : bits === 16 ? (q) => d.getInt16(q, le) / 32768 : bits === 24 ? (q) => (d.getInt8(q) * 65536 + d.getUint16(q + 1)) / 8388608 : bits === 32 ? (q) => d.getInt32(q) / 2147483648 : (q) => d.getInt8(q) / 128;
    return { ch, rate, frames: fr, json, read: (i, c) => rd(ss + (i * ch + c) * by) };
  }
  // one channel (or the average of all, c = -1) as Float32 at 44.1 kHz
  function pcm(a, c = -1, from = 0, n = Infinity) {
    const k = a.rate / SR, N = Math.min(n, Math.floor(a.frames / k) - from), out = new Float32Array(Math.max(0, N));
    const g = (i) => { if (i >= a.frames) return 0; if (c >= 0) return a.read(i, Math.min(c, a.ch - 1)); let s = 0; for (let j = 0; j < a.ch; j++) s += a.read(i, j); return s / a.ch; };
    const same = Math.abs(k - 1) < 1e-6;
    for (let i = 0; i < out.length; i++) { if (same) out[i] = g(i + from); else { const p = (i + from) * k, q = Math.floor(p), f = p - q; out[i] = g(q) * (1 - f) + g(q + 1) * f; } }
    return out;
  }
  async function unzip(file) {
    const tail = await file.slice(Math.max(0, file.size - 65558)).arrayBuffer(), t = new DataView(tail);
    let e = tail.byteLength - 22; while (e >= 0 && t.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw Error('this .zip cannot be read');
    const cd = await file.slice(t.getUint32(e + 16, true), t.getUint32(e + 16, true) + t.getUint32(e + 12, true)).arrayBuffer(), d = new DataView(cd), out = [];
    for (let o = 0; o + 46 <= cd.byteLength && d.getUint32(o, true) === 0x02014b50;) {
      const m = d.getUint16(o + 10, true), cs = d.getUint32(o + 20, true), nl = d.getUint16(o + 28, true), at = d.getUint32(o + 42, true);
      const name = new TextDecoder().decode(new Uint8Array(cd, o + 46, nl));
      out.push({ name, bytes: async () => {
        const h = new DataView(await file.slice(at, at + 30).arrayBuffer()), s = at + 30 + h.getUint16(26, true) + h.getUint16(28, true), b = file.slice(s, s + cs);
        return m === 0 ? b.arrayBuffer() : new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
      } });
      o += 46 + nl + d.getUint16(o + 30, true) + d.getUint16(o + 32, true);
    }
    return out;
  }
  async function scan(files, tell = () => {}) {
    let all = [];
    for (const f of files) all = all.concat(/\.zip$/i.test(f.name) ? await unzip(f) : [{ name: f.webkitRelativePath || f.name, bytes: () => f.arrayBuffer() }]);
    all = all.filter((f) => /\.aiff?$/i.test(f.name) && !/(^|\/)(\._|__MACOSX)/.test(f.name));
    const r = { tape: [], album: [], presets: [], bad: 0, dbox: 0 };
    let seen = 0;
    for (const f of all) {
      if (++seen % 10 === 0) { tell(seen, all.length); await new Promise((r) => setTimeout(r)); }
      const b = f.name.split('/').pop().toLowerCase(); let m;
      if ((m = b.match(/^track_?([1-4])\.aiff?$/))) r.tape.push({ ...f, t: +m[1] - 1 });
      else if ((m = b.match(/^side_?([ab])\.aiff?$/))) r.album.push({ ...f, s: m[1] === 'a' ? 0 : 1 });
      else {
        try { // only the settings are kept here; the sound is read again, one file at a time, when it is added
          const a = aiff(await f.bytes()), j = a.json || {}, type = String(j.type || '').toLowerCase(), inDrum = /(^|\/)drum/i.test(f.name);
          const kind = Array.isArray(j.start) || type === 'drum' || (!type && inDrum) ? 'drum' : !type || type === 'sampler' ? 'sample' : type === 'dbox' ? 'dbox' : 'synth';
          if (kind === 'dbox') { r.dbox++; continue; } if (kind !== 'synth' && !a.frames) { r.bad++; continue; }
          const dir = f.name.split('/').slice(0, -1).filter((x) => !/^(synth|drum|user|presets?|op-?1.*|backup.*)$/i.test(x)).pop() || '';
          r.presets.push({ kind, name: b.replace(/\.aiff?$/, ''), dir, json: { ...j, type }, sound: kind === 'synth' ? null : async () => pcm(aiff(await f.bytes()), -1, 0, SR * 20) });
        } catch (e) { r.bad++; }
      }
    }
    return r;
  }
  function slots(j, n) {
    if (!Array.isArray(j.start) || !Array.isArray(j.end)) return Array.from({ length: 24 }, (_, i) => [Math.floor(i * n / 24), Math.floor((i + 1) * n / 24), 0, 1]);
    const top = Math.max(...j.end), k = top / 4096 > n * 1.02 ? top / n : 4096;
    return Array.from({ length: 24 }, (_, i) => [Math.floor((j.start[i] || 0) / k), Math.floor((j.end[i] || 0) / k), (j.pitch?.[i] || 0) / 512, Math.min(1.5, (j.volume?.[i] ?? 8192) / 8192)]);
  }
  return { aiff, pcm, unzip, scan, slots };
})();
