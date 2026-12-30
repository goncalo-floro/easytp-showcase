"use strict";
// O que toda a interface usa: textos em várias línguas, estado, desfazer, imagens e campos.
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...children) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props ?? {})) if (v !== undefined && v !== false) k in n && k !== "list" ? n[k] = v : n.setAttribute(k, v); n.append(...children.flat(3).filter(c => c !== null && c !== undefined && c !== false && c !== "")); return n; };
let lang = "pt";
/** Um texto da interface. As outras línguas estão em lang.js. */
const L = (pt, en) => textIn(lang, pt, en);
const button = (text, onclick, className = "", props = {}) => el("button", { type: "button", onclick, className, ...props }, text);

/** show é o que se está a montar, igual a um showcase.json; as imagens da pessoa são { file, name }. */
const App = { show: null, tab: "shots", size: "page", text: "itch", language: "", past: [], future: [], last: "" };
const Show = () => App.show, snapshot = () => JSON.stringify(App.show);
let settling = 0, saving = 0;
/** Chama-se depois de qualquer mudança. Mudanças seguidas contam como uma. */
function touch() { clearTimeout(settling); settling = setTimeout(settle, 400); Panels.stage(); tint(); buttons(); }
function settle() { clearTimeout(settling); if (!App.show) return; const now = snapshot(); if (now === App.last) return; App.past.push(App.last); App.past.splice(0, App.past.length - 100); App.future = []; App.last = now; buttons(); save(); }
async function restore(text) { App.show = JSON.parse(text); App.last = text; await Pics.load(); save(); refresh(); }
const undo = () => { settle(); if (App.past.length) { App.future.push(App.last); restore(App.past.pop()); } }, redo = () => { settle(); if (App.future.length) { App.past.push(App.last); restore(App.future.pop()); } };
const draftOf = () => JSON.stringify({ show: App.show, seen: Tutorial.seen }), save = () => { clearTimeout(saving); saving = setTimeout(() => easytp.save(draftOf()), 800); };
const buttons = () => { $("undo").disabled = !App.show || !App.past.length && snapshot() === App.last; $("redo").disabled = !App.future.length; $("create").disabled = !App.show; };
const notice = (text, time = 6000) => { $("notice").textContent = text; clearTimeout(notice.timer); notice.timer = setTimeout(() => { $("notice").textContent = ""; }, time); };
/** O toldo e os botões têm a cor do projeto. */
const tint = () => { const c = Show()?.color ?? Cover.FALLBACK; document.documentElement.style.setProperty("--tint", c); document.documentElement.style.setProperty("--on-tint", Core.inkOn(c)); };

// ---------- imagens ----------
const PICTURES = [".png", ".jpg", ".jpeg", ".webp", ".gif"], FILMS = [".mp4", ".webm", ".mov"];
const where = f => f.sample ? new URL(`sample/${f.sample}`, document.baseURI).href : new URL(easytp.url(f.file), document.baseURI).href;
const Pics = {
  open: new Map(), clip: null, clipOf: "",
  async one(f) { const key = f.sample ?? f.file; if (!this.open.has(key)) { const i = new Image(); i.src = where(f); await i.decode(); this.open.set(key, { source: i, width: i.naturalWidth, height: i.naturalHeight }); } return this.open.get(key); },
  /** Abre tudo o que falta. As que já não se conseguem abrir ficam de fora, e diz-se. */
  async load() { const lost = []; for (const s of Show()?.shots ?? []) try { await this.one(s.image); } catch { lost.push(s.name); } const c = Show()?.video?.clip; if (c && this.clipOf !== c.file) try { this.clip = await film(where(c)); this.clipOf = c.file; } catch { this.clip = null; lost.push(c.name); } if (lost.length) notice(`${L("Não consegui abrir: ", "I couldn't open: ")}${lost.join(", ")}`); },
  /** { nome: imagem }, como as capas e o vídeo querem. */
  map: () => new Map((Show()?.shots ?? []).map(s => [Core.slug(s.name), Pics.open.get(s.image.sample ?? s.image.file)]).filter(([, i]) => i)),
  film: () => Film.plan(Show(), Pics.map(), Show().video?.clip && Pics.clip)
};
/** Um filme da pessoa. at(t) espera que o filme chegue lá. */
async function film(url) {
  const v = el("video", { muted: true, playsInline: true, preload: "auto", src: url }); await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error("video")); setTimeout(() => no(new Error("video")), 15000); });
  if (!Number.isFinite(v.duration)) { v.currentTime = 1e7; await new Promise(r => { v.ondurationchange = () => Number.isFinite(v.duration) && r(); setTimeout(r, 3000); }); v.currentTime = 0; }
  const seconds = Math.min(30, Number.isFinite(v.duration) ? v.duration : 10); let wait = null; const at = t => wait ??= (async () => { try { t = Math.min(seconds - .05, Math.max(0, t)); if (Math.abs(v.currentTime - t) > .02) { v.currentTime = t; await new Promise(r => { v.onseeked = r; setTimeout(r, 1500); }); } return v; } finally { wait = null; } })(); return { width: v.videoWidth, height: v.videoHeight, seconds, at };
}
const plain = name => name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "x";
/** Junta imagens escolhidas, cada uma com um nome diferente. */
async function add(files) {
  const g = Show(); for (const f of files) { let name = plain(f.name).slice(0, 40), n = 2; const taken = () => g.shots.some(s => Core.slug(s.name) === Core.slug(name)); const base = name; while (taken()) name = `${base} ${n++}`; g.shots.push({ name, image: { file: f.file, name: f.name } }); } await Pics.load(); g.shots = g.shots.filter(s => Pics.open.has(s.image.sample ?? s.image.file)); if (!g.color && g.shots.length) g.color = Cover.color(Pics.map().values().next().value); touch(); refresh();
}

// ---------- textos em várias línguas ----------
const read = (o, k) => Core.say(o[k], App.language);
/** Com uma língua só, um texto é só um texto. */
function put(o, k, text) { const langs = Core.languages(Show()), all = Object.fromEntries(langs.map(l => [l, l === App.language ? text : Core.say(o[k], l)])); if (!Object.values(all).some(Boolean)) delete o[k]; else o[k] = langs.length > 1 ? all : text; }

// ---------- campos ----------
let hints = 0;
const Field = {
  /** get e set em vez de um sítio, para servir a qualquer texto. */
  text(label, get, set, { rows, hint, placeholder = "" } = {}) { const input = el(rows ? "textarea" : "input", { ...(rows ? { rows } : { type: "text" }), value: get() ?? "", placeholder }); input.addEventListener("input", () => { set(input.value); touch(); }); const field = el("label", { className: "field" }, el("span", {}, label), input); if (!hint) return field; const id = `hint-${++hints}`; input.setAttribute("aria-describedby", id); return el("div", { className: "field" }, field, el("small", { id }, hint)); },
  check(label, value, change) { const input = el("input", { type: "checkbox", checked: Boolean(value) }); input.addEventListener("input", () => { change(input.checked); touch(); }); return el("label", { className: "check" }, input, el("span", {}, label)); },
  chips: (label, value, options, change) => el("fieldset", { className: "chips" }, el("legend", {}, label), options.map(([v, text]) => button(text, () => change(v), "", { ariaPressed: String(v === value) }))),
  range(label, value, min, max, step, unit, change) { const out = el("output", {}, `${value}${unit}`), input = el("input", { type: "range", min, max, step, value }); input.addEventListener("input", () => { out.textContent = `${input.value}${unit}`; change(Number(input.value)); touch(); }); return el("label", { className: "field range" }, el("span", {}, label, out), input); }
};
const ask = (title, text, yes) => new Promise(done => { const d = el("dialog", {}, el("form", { method: "dialog" }, el("h2", {}, title), text && el("p", {}, text), el("div", { className: "bar" }, el("button", { value: "yes", className: "main" }, yes), el("button", { value: "" }, L("Cancelar", "Cancel"))))); d.addEventListener("close", () => { d.remove(); done(d.returnValue === "yes"); }); document.body.append(d); d.showModal(); });
