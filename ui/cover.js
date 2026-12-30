"use strict";
// Desenha as capas num canvas. É igual na interface e no comando.
// Cada imagem é { source, width, height }: source é qualquer coisa que um canvas saiba desenhar.
globalThis.Cover = (() => {
  const FALLBACK = "#c8281e";
  const face = (show, size) => { const f = Core.FONTS[show.cover?.font] ?? Core.FONTS.poster; return `${f[3]} ${size}px "${f[2]}", system-ui, sans-serif`; };
  /** Uma cor para quem ainda não escolheu nenhuma: a mais viva da imagem que não se confunda com o que lá mais há. */
  function color(image) {
    const c = document.createElement("canvas"); c.width = c.height = 48; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(image.source, 0, 0, 48, 48); const d = g.getImageData(0, 0, 48, 48).data, bins = new Map();
    for (let i = 0; i < d.length; i += 4) { const k = `${d[i] >> 5},${d[i + 1] >> 5},${d[i + 2] >> 5}`, o = bins.get(k) ?? { n: 0, at: [0, 0, 0] }; o.n++; for (const a of [0, 1, 2]) o.at[a] += d[i + a]; bins.set(k, o); }
    const all = [...bins.values()].map(o => ({ n: o.n, at: o.at.map(v => v / o.n) })).sort((a, b) => b.n - a.n), common = all.slice(0, 2).map(o => o.at), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    const score = ({ n, at }) => { const most = Math.max(...at), much = most ? (most - Math.min(...at)) / most : 0; return n < 9 || most < 70 ? 0 : much ** 2 * most / 255 * n ** .35 * Math.min(1, Math.min(...common.map(o => far(o, at))) / 130) ** 2; }, best = all.map(o => [score(o), o.at]).sort((a, b) => b[0] - a[0])[0]; if (!best?.[0]) return FALLBACK;
    const hex = `#${best[1].map(v => Math.round(v).toString(16).padStart(2, "0")).join("")}`; if (Core.contrast(hex, "#ffffff") < 2.9) return hex; let t = 0; while (Core.contrast(Core.mix(hex, "#000000", t), "#ffffff") < 4.6) t += .04; return Core.mix(hex, "#000000", t);
  }
  /** Enche um retângulo com a imagem, à volta do ponto que interessa. focus é [x, y, zoom]. */
  function picture(g, image, x, y, w, h, focus = []) {
    const [fx = .5, fy = .5, zoom = 1] = focus, k = Math.max(w / image.width, h / image.height) * Math.max(1, zoom), sw = w / k, sh = h / k, sx = Math.max(0, Math.min(image.width - sw, image.width * fx - sw / 2)), sy = Math.max(0, Math.min(image.height - sh, image.height * fy - sh / 2));
    g.imageSmoothingEnabled = !(k > 1.6 && image.width <= 640); g.imageSmoothingQuality = "high"; g.drawImage(image.source, sx, sy, sw, sh, x, y, w, h);
  }
  const shape = (g, points) => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  /** Parte um texto em linhas e escolhe o maior tamanho que cabe. */
  function fit(g, text, font, w, h, most, lines = 3) {
    const words = text.trim().split(/\s+/);
    for (let size = most; size > 8; size *= .95) {
      g.font = font(size); const out = [""]; for (const word of words) { const now = out.at(-1), next = now ? `${now} ${word}` : word; if (g.measureText(next).width <= w || !now) out[out.length - 1] = next; else out.push(word); }
      if (out.length <= lines && out.every(l => g.measureText(l).width <= w) && out.length * size * 1.08 <= h) return { size, lines: out, height: out.length * size * 1.08, width: Math.max(...out.map(l => g.measureText(l).width)) };
    }
    return { size: 8, lines: [text], height: 9, width: w };
  }
  function write(g, block, x, y, align = "left") { g.textAlign = align; g.textBaseline = "alphabetic"; block.lines.forEach((l, i) => g.fillText(l, x, y + block.size * (.87 + i * 1.08))); }
  const small = size => `650 ${size}px "Albert Sans", system-ui, sans-serif`;

  /** O letreiro: uma tabuleta da cor do projeto, com o nome e, se se quiser, a frase. Devolve a altura. */
  function sign(g, w, h, show, lang, { box, align = "left", most = .17, tilt = 0, plain = false }) {
    const tint = show.color ?? FALLBACK, ink = Core.inkOn(tint), unit = Math.min(w, h * 1.3), pad = unit * .035, [x, y, bw, bh] = box, line = show.cover?.tagline && Core.say(show.tagline, lang).trim();
    const title = fit(g, show.name, s => face(show, s), bw - pad * 2, bh * (line ? .62 : 1) - pad * 1.4, unit * most), under = line ? fit(g, line, small, Math.max(title.width, (bw - pad * 2) * .75), bh * .34, unit * .042, 3) : null;
    const tall = title.height + (under ? under.height + pad * .5 : 0) + pad * 1.5, wide = Math.max(title.width, under?.width ?? 0) + pad * 2.2, left = align === "center" ? x + (bw - wide) / 2 : x, top = align === "center" && plain ? y + (bh - tall) / 2 : y + bh - tall;
    g.save(); g.translate(left + wide / 2, top + tall / 2); g.rotate(tilt); g.translate(-wide / 2, -tall / 2);
    if (!plain) { g.fillStyle = Core.mix(tint, "#000000", .72); g.fillRect(unit * .012, unit * .014, wide, tall); g.fillStyle = tint; g.fillRect(0, 0, wide, tall); }
    g.fillStyle = ink; const at = align === "center" ? wide / 2 : pad * 1.1; g.font = face(show, title.size); write(g, title, at, pad * .7, align); if (under) { g.font = small(under.size); write(g, under, at, pad * .7 + title.height + pad * .5, align); }
    g.restore(); return { height: tall, top };
  }
  /** O fundo de cor, com riscas largas como as de um toldo. */
  function awning(g, w, h, tint) { g.fillStyle = tint; g.fillRect(0, 0, w, h); g.fillStyle = Core.mix(tint, light(tint) ? "#000000" : "#ffffff", .07); const wide = Math.max(w, h) / 9; for (let x = -h * .35; x < w; x += wide * 2) { shape(g, [[x + h * .35, 0], [x + h * .35 + wide, 0], [x + wide, h], [x, h]]); g.fill(); } }
  const light = c => Core.contrast(c, "#000000") > 9;
  function shadow(g, unit, draw) { g.save(); g.shadowColor = "rgb(0 0 0 / .38)"; g.shadowBlur = unit * .05; g.shadowOffsetY = unit * .018; draw(); g.restore(); }

  const DRAW = {
    single(g, w, h, s) { picture(g, s.pics[0].image, 0, 0, w, h, s.pics[0].focus); if (s.title) sign(g, w, h, s.show, s.lang, { box: [w * .045, h * .45, w * .8, h * .49] }); },
    split(g, w, h, s) {
      const pics = s.pics.slice(0, 3), n = pics.length; if (n < 2) return DRAW.single(g, w, h, s); const lean = h * .2 / (n - 1 || 1) + w * .02, at = i => w * i / n;
      pics.forEach((p, i) => { const a = i ? [at(i) + lean / 2, at(i) - lean / 2] : [0, 0], b = i < n - 1 ? [at(i + 1) + lean / 2, at(i + 1) - lean / 2] : [w, w]; g.save(); shape(g, [[a[0], 0], [b[0], 0], [b[1], h], [a[1], h]]); g.clip(); const left = Math.min(...a), right = Math.max(...b); picture(g, p.image, left, 0, right - left, h, p.focus); g.restore(); });
      g.strokeStyle = Core.mix(s.show.color ?? FALLBACK, "#000000", .72); g.lineWidth = Math.max(4, Math.min(w, h) * .013); for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(at(i) + lean / 2 + 2, -10); g.lineTo(at(i) - lean / 2 - 2, h + 10); g.stroke(); }
      if (s.title) sign(g, w, h, s.show, s.lang, { box: [w * .045, h * .5, w * .74, h * .44] });
    },
    wall(g, w, h, s) {
      const tint = s.show.color ?? FALLBACK; g.fillStyle = Core.mix(tint, "#000000", .72); g.fillRect(0, 0, w, h); const cols = 3, gap = Math.min(w, h) * .022, cw = w * 1.22 / cols, ch = cw * .625; g.save(); g.translate(w / 2, h / 2); g.rotate(-.13); const rows = Math.ceil(h * 1.6 / (ch + gap)) + 1; let k = 0;
      for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) { const p = s.pics[(k++ + r) % s.pics.length], x = (c - cols / 2) * (cw + gap) + (r % 2) * cw * .4, y = (r - rows / 2) * (ch + gap); picture(g, p.image, x, y, cw, ch, p.focus); } g.restore();
      if (s.title) sign(g, w, h, s.show, s.lang, { box: [w * .09, h * .2, w * .82, h * .5], align: "center", most: .19, tilt: -.035 });
    },
    window(g, w, h, s) {
      const tint = s.show.color ?? FALLBACK, unit = Math.min(w, h * 1.3); awning(g, w, h, tint); const top = s.title ? h * .33 : h * .09, ratio = Math.max(1.1, Math.min(1.9, s.pics[0].image.width / s.pics[0].image.height)), bar = unit * .04, room = h * (s.title ? 1.06 : .91) - top - bar, fw = Math.min(w * .84, room * ratio), fh = fw / ratio, x = (w - fw) / 2, r = unit * .018;
      if (s.title) sign(g, w, h, s.show, s.lang, { box: [w * .06, h * .03, w * .88, h * .28], align: "center", plain: true, most: .16 });
      shadow(g, unit, () => { g.fillStyle = "#f4f2ee"; g.beginPath(); g.roundRect(x, top, fw, fh + bar, r); g.fill(); }); g.fillStyle = "#a9a39a"; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + bar * (.6 + i * .5), top + bar / 2, bar * .15, 0, 7); g.fill(); } g.save(); g.beginPath(); g.roundRect(x, top + bar, fw, fh, [0, 0, r, r]); g.clip(); picture(g, s.pics[0].image, x, top + bar, fw, fh, s.pics[0].focus); g.restore();
    },
    phone(g, w, h, s) {
      const tint = s.show.color ?? FALLBACK, unit = Math.min(w, h * 1.3), side = s.title && w > h * 1.15; awning(g, w, h, tint); const ph = side ? h * .86 : h * (s.title ? .72 : .84), pw = ph * .485, step = pw * 1.12, pics = s.pics.slice(0, side ? w > h * 1.7 ? 2 : 1 : Math.max(1, Math.min(3, Math.floor((w * .94 + pw * .12) / step)))), from = side ? w * .955 - pw - step * (pics.length - 1) : (w - pw - step * (pics.length - 1)) / 2, top = side ? h * .07 : s.title ? h * .33 : h * .08;
      if (s.title) sign(g, w, h, s.show, s.lang, side ? { box: [w * .035, h * .1, from - w * .065, h * .8], align: "center", plain: true, most: .15 } : { box: [w * .06, h * .03, w * .88, h * .27], align: "center", plain: true, most: .16 });
      pics.forEach((p, i) => { const x = from + i * step, y = top + (i % 2) * h * .045, edge = pw * .04; shadow(g, unit, () => { g.fillStyle = "#17151a"; g.beginPath(); g.roundRect(x, y, pw, ph, pw * .13); g.fill(); }); g.save(); g.beginPath(); g.roundRect(x + edge, y + edge, pw - edge * 2, ph - edge * 2, pw * .095); g.clip(); picture(g, p.image, x + edge, y + edge, pw - edge * 2, ph - edge * 2, p.focus); g.restore(); });
    }
  };
  /** As imagens que uma capa usa, pela ordem escolhida. */
  function chosen(show, images, wanted = show.cover?.shots) { const all = (show.shots ?? []).filter(s => images.has(Core.slug(s.name))), names = Core.list(wanted).map(Core.slug), some = names.length ? names.map(n => all.find(s => Core.slug(s.name) === n)).filter(Boolean) : all; return (some.length ? some : all).map(s => ({ shot: s, image: images.get(Core.slug(s.name)), focus: s.focus })); }
  function draw(g, w, h, show, images, { lang = Core.languages(show)[0], title = show.cover?.title !== false, layout = show.cover?.layout } = {}) { const pics = chosen(show, images); g.save(); if (!pics.length) { awning(g, w, h, show.color ?? FALLBACK); if (title && show.name) sign(g, w, h, show, lang, { box: [w * .08, h * .2, w * .84, h * .6], align: "center", plain: true, most: .2 }); } else (DRAW[layout] ?? (pics.length > 1 ? DRAW.split : DRAW.single))(g, w, h, { show, lang, pics, title: title && Boolean(show.name) }); g.restore(); }
  /** Uma capa já feita, num canvas novo. */
  function make(show, images, size, options) { const c = document.createElement("canvas"), [w, h] = Core.SIZES[size] ?? size; c.width = w; c.height = h; draw(c.getContext("2d"), w, h, show, images, options); return c; }
  const FILES = { "Bowlby One": "bowlby", Caprasimo: "caprasimo", "Pixelify Sans": "pixelify", Fredoka: "fredoka", "Albert Sans": "albert" };
  /** As letras têm de estar abertas antes de se desenhar. at é onde está a pasta fonts/. */
  const fonts = (at = "fonts/") => Promise.all(Object.entries(FILES).map(async ([name, file]) => { if ([...document.fonts].some(f => f.family.replace(/"/g, "") === name && f.status === "loaded")) return; const f = new FontFace(name, `url(${new URL(`${at}${file}.woff2`, document.baseURI)})`, { weight: ["bowlby", "caprasimo"].includes(file) ? "400" : file === "pixelify" ? "400 700" : file === "fredoka" ? "300 700" : "100 900" }); document.fonts.add(await f.load()); }));
  return { draw, make, picture, chosen, color, fonts, sign, awning, fit, shape, FALLBACK };
})();
