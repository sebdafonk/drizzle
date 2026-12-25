// Writes WAV files and plain .zip files, piece by piece, so a long tape never has to fit in memory at once. GPL-3.0-only.
self.Pack = (() => {
  const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const bytes = (d) => new Uint8Array(d.buffer, d.byteOffset, d.byteLength), text = (s) => new TextEncoder().encode(s);
  // a growing file that also keeps its checksum; pieces are folded into a Blob as they come
  function sink() { let parts = [], held = 0, blob = new Blob([]), crc = 0xFFFFFFFF, size = 0; const fold = () => { blob = new Blob([blob, ...parts]); parts = []; held = 0; };
    return { add(d) { const b = bytes(d); for (let i = 0; i < b.length; i++) crc = T[(crc ^ b[i]) & 255] ^ (crc >>> 8); parts.push(b); size += b.length; if ((held += b.length) > 8e6) fold(); }, end() { fold(); return { blob, size, crc: (crc ^ 0xFFFFFFFF) >>> 0 }; } }; }
  function wavHead(frames, ch) { const d = new DataView(new ArrayBuffer(44)), n = frames * ch * 2, s = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
    s(0, 'RIFF'); d.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, ch, true); d.setUint32(24, 44100, true); d.setUint32(28, 44100 * ch * 2, true); d.setUint16(32, ch * 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, n, true); return new Uint8Array(d.buffer); }
  function zip(files) { // files: { name, blob, size, crc }, stored without compression
    const out = [], dir = []; let at = 0; const t = new Date(), tm = t.getHours() << 11 | t.getMinutes() << 5 | t.getSeconds() >> 1, dt = (t.getFullYear() - 1980) << 9 | (t.getMonth() + 1) << 5 | t.getDate();
    for (const f of files) { const n = text(f.name), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
      const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 4, 0, true); v.setUint16(o + 6, tm, true); v.setUint16(o + 8, dt, true); v.setUint32(o + 10, f.crc, true); v.setUint32(o + 14, f.size, true); v.setUint32(o + 18, f.size, true); v.setUint16(o + 22, n.length, true); };
      h.setUint32(0, 0x04034b50, true); common(h, 4); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); common(c, 6); c.setUint32(42, at, true); out.push(h.buffer, n, f.blob); dir.push(c.buffer, n); at += 30 + n.length + f.size; }
    const cd = new Blob(dir), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cd.size, true); e.setUint32(16, at, true); return new Blob([...out, cd, e.buffer], { type: 'application/zip' }); }
  return { sink, wavHead, zip, text };
})();
