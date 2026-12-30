"use strict";
// O que é uma montra: o que se pode escrever, o que pode estar mal e os textos que saem. É igual na interface e no comando.
globalThis.Core = (() => {
  /** As capas: { nome: [largura, altura, para quê] }. */
  const SIZES = { itch: [630, 500, ["itch.io", "itch.io"]], social: [1280, 640, ["GitHub e redes sociais", "GitHub and social media"]], page: [1200, 900, ["Build By Us", "Build By Us"]], square: [1080, 1080, ["Quadrada", "Square"]], wide: [1280, 720, ["YouTube e vídeos", "YouTube and videos"]] };
  const LAYOUTS = { split: ["Cortada", "Split"], single: ["Uma imagem", "One picture"], wall: ["Parede", "Wall"], window: ["Janela", "Window"], phone: ["Telemóvel", "Phone"] };
  const FONTS = { poster: ["Cartaz", "Poster", "Bowlby One", 400], shop: ["Letreiro", "Shop sign", "Caprasimo", 400], pixel: ["Píxeis", "Pixels", "Pixelify Sans", 700], round: ["Redonda", "Round", "Fredoka", 700], clean: ["Simples", "Clean", "Albert Sans", 850] };
  const LANGUAGES = ["pt", "en"], MOVIE = [1280, 720], GIF = [480, 270];
  const isText = v => typeof v === "string" && Boolean(v.trim()), list = v => v === undefined || v === null ? [] : Array.isArray(v) ? v : [v];
  /** Um texto na língua pedida. { pt, en } ou só um texto, que serve para todas. */
  const say = (v, lang) => typeof v === "string" ? v : v && typeof v === "object" ? v[lang] ?? "" : "";
  const languages = show => list(show.languages).filter(l => LANGUAGES.includes(l)).slice(0, 2).concat([]).length ? [...new Set(list(show.languages).filter(l => LANGUAGES.includes(l)))] : ["pt"];
  const slug = text => String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "x";

  // ---------- cores ----------
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), light = hex => { const [r, g, b] = rgb(hex).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("")}`; };
  /** A cor do texto que se lê melhor em cima de outra: a tinta dela, muito escura ou muito clara. */
  const inkOn = color => contrast("#ffffff", color) >= 4.5 ? "#ffffff" : mix(color, "#000000", contrast(mix(color, "#000000", .86), color) >= 4.5 ? .86 : 1);

  // ---------- o que pode estar mal ----------
  const KEYS = { "": ["name", "tagline", "about", "features", "controls", "links", "tags", "people", "license", "languages", "language", "color", "site", "size", "zoom", "shots", "cover", "video"], shot: ["name", "do", "image", "text", "size", "focus", "of"], cover: ["layout", "shots", "title", "tagline", "font", "sizes"], video: ["do", "shots", "seconds", "title", "from"], links: ["play", "download", "code"] };
  /** [{ at, text, warn }]. tell(pt, en) escolhe a língua. */
  function check(show, tell = pt => pt) {
    const out = [], bad = (at, pt, en) => out.push({ at, text: `${at ? `${at}: ` : ""}${tell(pt, en)}` }), hint = (at, pt, en) => out.push({ at, warn: true, text: `${at ? `${at}: ` : ""}${tell(pt, en)}` });
    if (!show || typeof show !== "object" || Array.isArray(show)) return [{ at: "", text: tell("tem de ser um objeto { }", "must be an object { }") }];
    const known = (o, at, keys) => { for (const k of Object.keys(o)) if (!keys.includes(k)) bad(at ? `${at}.${k}` : k, `não existe. Podes usar: ${keys.join(", ")}`, `doesn't exist. You can use: ${keys.join(", ")}`); };
    const pick = (at, v, all) => { if (v !== undefined && !all.includes(v)) bad(at, `“${v}” não existe. Há: ${all.join(", ")}`, `“${v}” doesn't exist. There is: ${all.join(", ")}`); };
    const langs = languages(show), words = (at, v, need) => { if (v === undefined || v === "") { if (need) bad(at, "faz falta", "is needed"); return; } if (typeof v === "string") return; if (!v || typeof v !== "object" || Array.isArray(v) || Object.entries(v).some(([k, t]) => !LANGUAGES.includes(k) || typeof t !== "string")) return bad(at, 'tem de ser um texto, ou { "pt": "…", "en": "…" }', 'must be text, or { "pt": "…", "en": "…" }'); for (const l of langs) if (!isText(v[l])) hint(at, `falta o texto em ${l}`, `the ${l} text is missing`); };
    known(show, "", KEYS[""]); if (!isText(show.name)) bad("name", "faz falta", "is needed");
    list(show.languages).forEach((l, i) => pick(`languages[${i}]`, l, LANGUAGES)); words("tagline", show.tagline); words("about", show.about);
    if (show.color !== undefined && !/^#[0-9a-f]{6}$/i.test(show.color)) bad("color", "tem de ser como #a51d8f", "must look like #a51d8f");
    for (const k of ["features", "tags", "people", "controls"]) if (show[k] !== undefined && !Array.isArray(show[k])) bad(k, "tem de ser uma lista [ ]", "must be a list [ ]");
    if (Array.isArray(show.features)) show.features.forEach((f, i) => words(`features[${i}]`, f, true));
    if (Array.isArray(show.controls)) show.controls.forEach((c, i) => { if (!Array.isArray(c) || c.length !== 2) bad(`controls[${i}]`, 'tem de ser ["tecla", "o que faz"]', 'must be ["key", "what it does"]'); else c.forEach((t, n) => words(`controls[${i}][${n}]`, t, true)); });
    if (show.links !== undefined) { if (!show.links || typeof show.links !== "object" || Array.isArray(show.links)) bad("links", "tem de ser um objeto { }", "must be an object { }"); else { known(show.links, "links", KEYS.links); for (const [k, v] of Object.entries(show.links)) if (v && !/^https?:\/\/\S+$/.test(v)) bad(`links.${k}`, "tem de começar por https://", "must start with https://"); } }
    const names = []; if (!Array.isArray(show.shots) || !show.shots.length) bad("shots", "faz falta pelo menos uma imagem", "at least one picture is needed");
    else show.shots.forEach((s, i) => { const at = `shots[${i}]`; if (!s || typeof s !== "object") return bad(at, "tem de ser um objeto { }", "must be an object { }"); known(s, at, KEYS.shot); if (!isText(s.name)) bad(`${at}.name`, "faz falta", "is needed"); else if (names.includes(slug(s.name))) bad(`${at}.name`, `já há outra chamada “${s.name}”`, `there is another one called “${s.name}”`); else names.push(slug(s.name)); if (s.image !== undefined && s.do !== undefined) bad(at, "ou image, ou do", "either image or do"); words(`${at}.text`, s.text); if (s.focus !== undefined && (!Array.isArray(s.focus) || s.focus.length < 2 || s.focus.some(n => typeof n !== "number"))) bad(`${at}.focus`, "tem de ser [x, y, zoom], com x e y de 0 a 1", "must be [x, y, zoom], with x and y from 0 to 1"); });
    for (const key of ["cover", "video"]) { const c = show[key]; if (c === undefined || key === "video" && c === false) continue; if (!c || typeof c !== "object" || Array.isArray(c)) { bad(key, "tem de ser um objeto { }", "must be an object { }"); continue; } known(c, key, KEYS[key]); list(c.shots).forEach((n, i) => pick(`${key}.shots[${i}]`, slug(n), names)); }
    if (show.cover) { pick("cover.layout", show.cover.layout, Object.keys(LAYOUTS)); pick("cover.font", show.cover.font, Object.keys(FONTS)); list(show.cover.sizes).forEach((s, i) => pick(`cover.sizes[${i}]`, s, Object.keys(SIZES))); }
    if (show.video?.seconds !== undefined && !(show.video.seconds >= 2 && show.video.seconds <= 60)) bad("video.seconds", "de 2 a 60", "from 2 to 60");
    if (!show.tagline) hint("tagline", "falta uma frase a dizer o que é", "a sentence saying what it is is missing");
    return out;
  }

  // ---------- os textos ----------
  const W = { pt: { play: "Jogar", see: "Experimentar", download: "Descarregar", code: "Ver o código", what: "O que tem", how: "Como se joga", by: "Feito por", shots: "Imagens", about: "Sobre" }, en: { play: "Play", see: "Try it", download: "Download", code: "See the code", what: "What's in it", how: "How to play", by: "Made by", shots: "Pictures", about: "About" } };
  const safe = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), paragraphs = t => t.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const caption = (s, lang) => say(s.text, lang).trim() || s.name, used = show => show.shots ?? [];
  /** Só se joga um jogo: o resto experimenta-se. */
  const words = (show, lang) => { const w = W[lang] ?? W.en, game = list(show.controls).length || list(show.tags).some(t => /^(jogo|game)/i.test(t)); return { ...w, play: game ? w.play : w.see }; };
  /** Na pasta do Build By Us, capa.png é a capa do projeto. */
  const inPage = s => slug(s.name) === "capa" ? "capa-2" : slug(s.name);
  const parts = (show, lang) => ({ tag: say(show.tagline, lang).trim(), about: paragraphs(say(show.about, lang)), features: list(show.features).map(f => say(f, lang).trim()).filter(Boolean), controls: list(show.controls).map(c => c.map(t => say(t, lang).trim())).filter(c => c[0] && c[1]), w: words(show, lang), links: Object.entries(show.links ?? {}).filter(([, v]) => v) });
  const bold = (f, open, close, clean = t => t) => { const m = /^([^:.]{2,40}):\s+(.+)$/s.exec(f); return m ? `${open}${clean(m[1])}:${close} ${clean(m[2])}` : clean(f); };
  const rows = blocks => blocks.filter(Boolean).join("\n\n") + "\n";
  /** Para colar na página do itch.io, no modo HTML. */
  const itch = (show, lang) => { const p = parts(show, lang); return rows([p.tag && `<p><strong>${safe(p.tag)}</strong></p>`, ...p.about.map(t => `<p>${safe(t)}</p>`), p.features.length && `<h2>${p.w.what}</h2>\n<ul>\n${p.features.map(f => `  <li>${bold(f, "<strong>", "</strong>", safe)}</li>`).join("\n")}\n</ul>`, p.controls.length && `<h2>${p.w.how}</h2>\n<ul>\n${p.controls.map(([k, d]) => `  <li><strong>${safe(k)}</strong>: ${safe(d)}</li>`).join("\n")}\n</ul>`]); };
  /** O README. at é a pasta das imagens; video diz que há um GIF. */
  const readme = (show, lang, { at = "media/", gif = false } = {}) => { const p = parts(show, lang), [first, ...rest] = used(show), pic = s => `![${caption(s, lang).replace(/[[\]]/g, "")}](${at}${slug(s.name)}.png)`; return rows([`# ${show.name}`, p.tag, gif ? `![${show.name}](${at}video.gif)` : first && pic(first), p.links.length && p.links.map(([k, v]) => `**[${p.w[k]}](${v})**`).join(" | "), ...p.about, p.features.length && `## ${p.w.what}\n\n${p.features.map(f => `- ${bold(f, "**", "**")}`).join("\n")}`, p.controls.length && `## ${p.w.how}\n\n${p.controls.map(([k, d]) => `- **${k}**: ${d}`).join("\n")}`, (gif ? used(show) : rest).length > 0 && `## ${p.w.shots}\n\n${(gif ? used(show) : rest).map(pic).join("\n\n")}`, show.license && `${lang === "pt" ? "Licença" : "License"}: ${show.license}.`]); };
  /** A página do Build By Us: sem título, porque já lá está. */
  const page = (show, lang) => { const p = parts(show, lang), [first, ...rest] = used(show), pic = s => `![${caption(s, lang).replace(/[[\]]/g, "")}](${inPage(s)}.png)`; return rows([...(p.about.length ? p.about : [p.tag]), first && pic(first), p.features.length && `## ${p.w.what}\n\n${p.features.map(f => `- ${bold(f, "**", "**")}`).join("\n")}`, ...rest.map(pic), p.controls.length && `## ${p.w.how}\n\n${p.controls.map(([k, d]) => `- **${k}**: ${d}`).join("\n")}`]); };
  /** O projeto.json do Build By Us. */
  function project(show) {
    const langs = languages(show), both = f => { const o = Object.fromEntries(langs.map(l => [l, f(l)])); return langs.length > 1 ? o : o[langs[0]]; }, github = /^https:\/\/github\.com\/([^/]+\/[^/#?]+)/.exec(show.links?.code ?? "")?.[1]?.replace(/\.git$/, "");
    const links = Object.entries(show.links ?? {}).filter(([k, v]) => v && !(k === "code" && github)).map(([k, v]) => ({ texto: both(l => words(show, l)[k]), url: v })), people = list(show.people).filter(isText).map(p => ({ github: p.replace(/^@/, "") }));
    return JSON.stringify({ publicar: true, nome: show.name, descricao: both(l => say(show.tagline, l).trim() || show.name), tags: list(show.tags), ...(show.color && { cor: show.color }), capa: "capa.png", ...(links.length && { links }), ...(github && { repositorio: github }), ...(people.length && { pessoas: people }) }, null, 2) + "\n";
  }
  /** Um texto curto para partilhar. Cabe em 280 caracteres, com a ligação a contar 23. */
  function post(show, lang) { const p = parts(show, lang), link = show.links?.play || show.links?.download || show.links?.code || "", room = 280 - (link ? 25 : 0) - show.name.length - 2; let text = p.tag; if (text.length > room) text = `${text.slice(0, room - 1).replace(/\s+\S*$/, "")}…`; return `${show.name}${text ? `: ${text}` : ""}${link ? `\n\n${link}` : ""}\n`; }
  /** Um site para o projeto, no formato da ferramenta Sites. has diz se há vídeo e capa ao lado. */
  function site(show, { play = "", video = "" } = {}) {
    const langs = languages(show), T = f => { const o = Object.fromEntries(langs.map(l => [l, f(l)])); return langs.length > 1 ? o : o[langs[0]]; }, any = f => langs.some(l => f(l)), w = l => words(show, l), pics = used(show).map(s => ({ file: `images/${slug(s.name)}.png`, alt: T(l => caption(s, l)), text: T(l => say(s.text, l)) })), links = [...(play ? [["play", play]] : []), ...Object.entries(show.links ?? {}).filter(([k, v]) => v && !(play && k === "play"))], blocks = [];
    blocks.push({ type: "hero", layout: "cover", title: show.name, text: T(l => say(show.tagline, l)), ...(links.length && { buttons: links.slice(0, 2).map(([k, url]) => ({ text: T(l => w(l)[k]), url })) }), ...(pics[0] && { image: pics[0].file, alt: pics[0].alt }) });
    if (any(l => say(show.about, l).trim())) blocks.push(pics[1] ? { type: "split", layout: "right", title: T(l => w(l).about), text: T(l => say(show.about, l)), image: pics[1].file, alt: pics[1].alt } : { type: "text", title: T(l => w(l).about), text: T(l => say(show.about, l)) });
    if (video) blocks.push({ type: "video", title: T(l => l === "pt" ? "Vê como é" : "See it in action"), url: video });
    if (list(show.features).length) blocks.push({ type: "cards", title: T(l => w(l).what), items: list(show.features).map(f => { const cut = l => /^([^:.]{2,40}):\s+(.+)$/s.exec(say(f, l)); return { title: T(l => cut(l)?.[1] ?? say(f, l)), text: T(l => { const t = cut(l)?.[2] ?? ""; return t && t[0].toUpperCase() + t.slice(1); }) }; }) });
    const more = pics.slice(any(l => say(show.about, l).trim()) ? 2 : 1); if (more.length) blocks.push({ type: "gallery", title: T(l => w(l).shots), items: more.map(p => ({ image: p.file, alt: p.alt, caption: p.alt })) });
    if (list(show.controls).length) blocks.push({ type: "text", title: T(l => w(l).how), text: T(l => list(show.controls).map(([k, d]) => `- **${say(k, l)}**: ${say(d, l)}`).join("\n")) });
    return { name: show.name, description: T(l => say(show.tagline, l)), languages: langs, look: "arcada", ...(show.color && { style: { accent: show.color } }), pages: [{ id: langs[0] === "pt" ? "inicio" : "home", title: T(l => l === "pt" ? "Início" : "Home"), blocks }] };
  }
  /** Todos os ficheiros de texto: { caminho: texto }. */
  function texts(show, more) { const out = {}, langs = languages(show); langs.forEach((l, i) => { const end = i ? `.${l}` : ""; out[`itch/${i ? `page.${l}` : "page"}.html`] = itch(show, l); out[`github/README${end}.md`] = readme(show, l, more); out[`social/post${end}.txt`] = post(show, l); out[`buildbyus/${slug(show.name)}/pagina${l === "pt" || !i && !langs.includes("pt") ? "" : `.${l}`}.md`] = page(show, l); }); out[`buildbyus/${slug(show.name)}/projeto.json`] = project(show); return out; }
  const parse = text => JSON.parse(text.replace(/^\uFEFF/, "").replace(/^[^{]*?(?=\{)/, "").replace(/\}[^}]*$/, "}"));
  return { inPage, SIZES, LAYOUTS, FONTS, LANGUAGES, MOVIE, GIF, KEYS, check, say, languages, slug, contrast, mix, inkOn, caption, itch, readme, page, project, post, site, texts, parse, list };
})();
