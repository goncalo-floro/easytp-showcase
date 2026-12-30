"use strict";
// Faz um GIF a partir de imagens. Uma paleta para todas, e em cada uma só se guarda o que mudou.
globalThis.Gif = (() => {
  /** 255 cores que chegam para todas as imagens: parte-se a caixa com mais diferenças até haver cores que cheguem. */
  function palette(frames, most) {
    const count = new Map(), total = frames.length * frames[0].length / 4, step = Math.max(1, Math.round(total / 400000)); let n = 0; for (const f of frames) for (let i = 0; i < f.length; i += 4) { if (n++ % step) continue; const k = f[i] >> 3 << 10 | f[i + 1] >> 3 << 5 | f[i + 2] >> 3; let o = count.get(k); if (!o) count.set(k, o = [0, 0, 0, 0]); o[0]++; o[1] += f[i]; o[2] += f[i + 1]; o[3] += f[i + 2]; }
    const all = [...count.values()].map(([c, r, g, b]) => [r / c, g / c, b / c, c]), measure = box => { let best = 0, axis = 0; for (let a = 0; a < 3; a++) { let sum = 0, weight = 0, square = 0; for (const p of box) { sum += p[a] * p[3]; weight += p[3]; square += p[a] * p[a] * p[3]; } const spread = square - sum * sum / weight; if (spread > best) { best = spread; axis = a; } } return { box, best, axis }; };
    const boxes = [measure(all)]; while (boxes.length < most) { boxes.sort((a, b) => b.best - a.best); const { box, best, axis } = boxes[0]; if (!best || box.length < 2) break; box.sort((a, b) => a[axis] - b[axis]); const half = box.reduce((s, p) => s + p[3], 0) / 2; let sum = 0, cut = 0; while (cut < box.length - 1 && sum + box[cut][3] <= half) sum += box[cut++][3]; cut = Math.max(1, cut); boxes.splice(0, 1, measure(box.slice(0, cut)), measure(box.slice(cut))); }
    return boxes.map(({ box }) => { const w = box.reduce((s, p) => s + p[3], 0); return [0, 1, 2].map(a => Math.round(box.reduce((s, p) => s + p[a] * p[3], 0) / w)); });
  }
  function squeeze(pixels, out) { // LZW, com o mínimo de 8 bits
    const bytes = []; let bits = 0, held = 0, size = 9, next = 258, table = new Map(); const put = code => { held |= code << bits; bits += size; while (bits >= 8) { bytes.push(held & 255); held >>>= 8; bits -= 8; } }; put(256); let now = pixels[0];
    for (let i = 1; i < pixels.length; i++) { const p = pixels[i], key = now << 8 | p, seen = table.get(key); if (seen !== undefined) { now = seen; continue; } put(now); if (next < 4096) { if (next === 1 << size && size < 12) size++; table.set(key, next++); } else { put(256); table = new Map(); next = 258; size = 9; } now = p; }
    put(now); if (next === 1 << size && size < 12) size++; put(257); if (bits) bytes.push(held & 255); out.push(8); for (let i = 0; i < bytes.length; i += 255) { const part = bytes.slice(i, i + 255); out.push(part.length, ...part); } out.push(0);
  }
  async function encode(frames, w, h, fps, progress) {
    const colors = palette(frames, 255), near = new Int16Array(32768).fill(-1), find = (r, g, b) => { const k = r >> 3 << 10 | g >> 3 << 5 | b >> 3; if (near[k] >= 0) return near[k]; let best = 0, least = Infinity; for (let i = 0; i < colors.length; i++) { const d = (colors[i][0] - r) ** 2 * 2 + (colors[i][1] - g) ** 2 * 4 + (colors[i][2] - b) ** 2 * 3; if (d < least) { least = d; best = i; } } return near[k] = best; };
    const word = v => [v & 255, v >> 8], out = [...new TextEncoder().encode("GIF89a"), ...word(w), ...word(h), 0xf7, 0, 0]; for (let i = 0; i < 256; i++) out.push(...(colors[i] ?? [0, 0, 0])); out.push(0x21, 0xff, 11, ...new TextEncoder().encode("NETSCAPE2.0"), 3, 1, 0, 0, 0); let before = null;
    for (let n = 0; n < frames.length; n++) {
      const f = frames[n], now = new Uint8Array(w * h); for (let i = 0; i < now.length; i++) now[i] = find(f[i * 4], f[i * 4 + 1], f[i * 4 + 2]); let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1;
      if (before) { x0 = w; y0 = h; x1 = y1 = -1; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (now[i] !== before[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } if (x1 < 0) x0 = y0 = x1 = y1 = 0; }
      const pw = x1 - x0 + 1, ph = y1 - y0 + 1, part = new Uint8Array(pw * ph); for (let y = 0, k = 0; y < ph; y++) for (let x = 0; x < pw; x++, k++) { const i = (y + y0) * w + x + x0; part[k] = before && now[i] === before[i] ? 255 : now[i]; }
      out.push(0x21, 0xf9, 4, before ? 5 : 4, ...word(Math.round(100 / fps)), 255, 0, 0x2c, ...word(x0), ...word(y0), ...word(pw), ...word(ph), 0); squeeze(part, out); before = now; if (n % 3 === 2) { progress?.(n / frames.length); await new Promise(r => setTimeout(r)); }
    }
    out.push(0x3b); return new Uint8Array(out);
  }
  return { encode };
})();
