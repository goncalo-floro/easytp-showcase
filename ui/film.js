"use strict";
// O vídeo: abre com o letreiro, passa pelas imagens e acaba com a ligação. Cada instante desenha-se à parte, por isso sai sempre igual.
// Um filme do jogo é { width, height, seconds, at(t) }: at(t) dá o que se vê nesse instante, e pode demorar.
globalThis.Film = (() => {
  const OPEN = 1.7, END = 1.9, CUT = .42, ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), out = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3;
  /** As cenas, com o tempo de cada uma. */
  function plan(show, images, clip = null) {
    const v = show.video || {}, pics = Cover.chosen(show, images, v.shots), title = v.title !== false && Boolean(show.name), scenes = []; if (title) scenes.push({ kind: "open", long: OPEN });
    if (clip) scenes.push({ kind: "clip", long: clip.seconds, clip }); if (!clip || Core.list(v.shots).length) { const room = Math.max(1.5 * pics.length, (v.seconds ?? 2.6 * pics.length + (title ? OPEN + END : 0)) - (title ? OPEN + END : 0) - (clip?.seconds ?? 0)); pics.forEach((p, i) => scenes.push({ kind: "shot", long: room / pics.length, i, ...p })); }
    if (title) scenes.push({ kind: "end", long: END }); let at = 0; for (const s of scenes) { s.at = at; at += s.long; } return { show, images, scenes, seconds: at, pics };
  }
  function caption(g, w, h, show, text, t) { const tint = show.color ?? Cover.FALLBACK, unit = h, line = Cover.fit(g, text, s => `650 ${s}px "Albert Sans", system-ui, sans-serif`, w * .66, unit * .16, unit * .052, 2), pad = unit * .028, wide = line.width + pad * 2.4, tall = line.height + pad * 1.4, x = w * .045 - (1 - out(t)) * (wide + w * .06), y = h * .93 - tall; g.fillStyle = tint; g.fillRect(x, y, wide, tall); g.fillStyle = Core.inkOn(tint); g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `650 ${line.size}px "Albert Sans", system-ui, sans-serif`; line.lines.forEach((l, i) => g.fillText(l, x + pad * 1.2, y + pad * .7 + line.size * (.87 + i * 1.08))); }
  async function scene(g, w, h, film, s, t, lang) {
    const { show, images } = film, tint = show.color ?? Cover.FALLBACK;
    if (s.kind === "open") { const k = 1 + .05 * ease(t / s.long); g.save(); g.translate(w / 2, h / 2); g.scale(k, k); g.translate(-w / 2, -h / 2); Cover.draw(g, w, h, { ...show, cover: { ...show.cover, title: true } }, images, { lang }); g.restore(); }
    if (s.kind === "shot") { const [fx = .5, fy = .5, zoom = 1] = s.focus ?? [], p = t / (s.long + CUT), drift = s.i % 2 ? -1 : 1; Cover.picture(g, s.image, 0, 0, w, h, [fx + drift * (p - .5) * .06, fy, zoom * (1.02 + .09 * p)]); const text = Core.say(s.shot.text, lang).trim(); if (text) caption(g, w, h, show, text, (t - .35) / .4); }
    if (s.kind === "clip") { const now = await s.clip.at(Math.min(s.clip.seconds, t)); g.fillStyle = Core.mix(tint, "#000000", .8); g.fillRect(0, 0, w, h); if (now) { const wide = s.clip.width / s.clip.height; if (wide > 1.2) Cover.picture(g, { source: now, width: s.clip.width, height: s.clip.height }, 0, 0, w, h); else { const ww = h * wide; Cover.picture(g, { source: now, width: s.clip.width, height: s.clip.height }, (w - ww) / 2, 0, ww, h); } } }
    if (s.kind === "end") { Cover.awning(g, w, h, tint); const link = Object.values(show.links ?? {}).find(Boolean)?.replace(/^https?:\/\/(www\.)?|\/$/g, ""), up = (1 - out(t / .5)) * h * .06; g.save(); g.translate(0, up); Cover.sign(g, w, h, { ...show, cover: { ...show.cover, tagline: true } }, lang, { box: [w * .1, link ? h * .12 : h * .18, w * .8, h * .6], align: "center", plain: true, most: .17 }); if (link) { const line = Cover.fit(g, link, z => `650 ${z}px "Albert Sans", system-ui, sans-serif`, w * .84, h * .08, h * .05, 1); g.fillStyle = Core.inkOn(tint); g.font = `650 ${line.size}px "Albert Sans", system-ui, sans-serif`; g.textAlign = "center"; g.fillText(line.lines[0], w / 2, h * .86); } g.restore(); }
  }
  /** Desenha o instante t. Entre duas cenas passa uma risca da cor do projeto. */
  async function draw(g, w, h, film, t, lang = Core.languages(film.show)[0]) {
    const { scenes, show } = film, i = Math.max(0, scenes.findLastIndex(s => t >= s.at)), s = scenes[i], into = t - s.at, tint = show.color ?? Cover.FALLBACK; g.save();
    if (i && into < CUT) { const p = ease(into / CUT), before = scenes[i - 1], lean = h * .35, x = -lean + (w + lean * 2) * (1 - p); await scene(g, w, h, film, before, before.long + into, lang); g.save(); Cover.shape(g, [[x + lean / 2, 0], [w * 2, 0], [w * 2, h], [x - lean / 2, h]]); g.clip(); await scene(g, w, h, film, s, into, lang); g.restore(); const wide = w * .05; g.fillStyle = tint; Cover.shape(g, [[x + lean / 2 - wide, 0], [x + lean / 2, 0], [x - lean / 2, h], [x - lean / 2 - wide, h]]); g.fill(); } else await scene(g, w, h, film, s, into, lang);
    g.restore();
  }
  /** Um GIF do princípio do filme. */
  async function gif(film, { size = Core.GIF, fps = 10, most = 9, progress } = {}) {
    const [w, h] = size, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }), frames = [], count = Math.floor(Math.min(most, film.seconds) * fps); for (let i = 0; i < count; i++) { await draw(g, w, h, film, i / fps); frames.push(g.getImageData(0, 0, w, h).data); progress?.(i / count * .6); if (i % 4 === 3) await new Promise(r => setTimeout(r)); } return new Blob([await Gif.encode(frames, w, h, fps, p => progress?.(.6 + p * .4))], { type: "image/gif" });
  }
  const KINDS = [["video/mp4;codecs=avc1.42E01F", "mp4"], ["video/mp4", "mp4"], ["video/webm;codecs=vp9", "webm"], ["video/webm", "webm"]], kind = () => globalThis.MediaRecorder ? KINDS.find(([k]) => MediaRecorder.isTypeSupported(k)) : null;
  /** Grava o filme no browser, ao ritmo a que passa. Devolve { blob, type }, ou null se este browser não souber. */
  async function record(film, { size = Core.MOVIE, progress, signal } = {}) {
    const how = kind(), [w, h] = size, c = document.createElement("canvas"); if (!how || !c.captureStream) return null; c.width = w; c.height = h; const g = c.getContext("2d"); await draw(g, w, h, film, 0); const stream = c.captureStream(30), tape = new MediaRecorder(stream, { mimeType: how[0], videoBitsPerSecond: 6e6 }), bits = []; tape.ondataavailable = e => e.data.size && bits.push(e.data); const done = new Promise((ok, no) => { tape.onstop = ok; tape.onerror = e => no(e.error ?? new Error("MediaRecorder")); }); tape.start(500); const start = performance.now();
    for (let t = 0; t < film.seconds && !signal?.aborted; t = (performance.now() - start) / 1000) { await draw(g, w, h, film, t); progress?.(t / film.seconds); await new Promise(r => setTimeout(r, 12)); } tape.stop(); await done; stream.getTracks().forEach(t => t.stop()); return signal?.aborted ? null : { blob: new Blob(bits, { type: how[0].split(";")[0] }), type: how[1] };
  }
  return { plan, draw, gif, record, kind };
})();
