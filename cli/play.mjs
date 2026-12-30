// Abre o jogo ou o site, joga os passos de cada imagem e tira-a. Também grava um bocado a ser jogado.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import './grammar.js';
import { look } from './look.mjs';

const WAIT = 8000, sleep = ms => new Promise(r => setTimeout(r, ms));
export const SIZES = { computer: [1280, 720], phone: [390, 844], tablet: [820, 1180] };
export const sizeOf = v => Array.isArray(v) ? v : SIZES[v] ?? SIZES.computer;

/** Lê um passo: os da ferramenta Testes, e também hold (manter uma ou mais teclas). */
export function step(text) {
    const hold = /^hold\s+(\S+(?:\s*\+\s*\S+)*)\s+(\d+(?:\.\d+)?)$/.exec(String(text).trim()); if (hold) return { verb: 'hold', keys: hold[1].split('+').map(k => k.trim()), seconds: +hold[2] };
    if (/^hold\b/.test(text)) return { problem: 'hold' };
    return Grammar.parse(text);
}
const CAN = ['open', 'reload', 'click', 'double', 'hover', 'type', 'choose', 'check', 'uncheck', 'press', 'hold', 'drag', 'see', 'gone', 'dark', 'light', 'wait', 'js'];
/** O que está mal nos passos, para dizer antes de abrir o browser. */
export function wrong(show, say) {
    const out = [], read = (at, list) => { if (list === undefined) return; if (!Array.isArray(list)) return out.push(`${at}: ${say('tem de ser uma lista de passos', 'must be a list of steps')}`); list.forEach((t, i) => { const s = step(t), where = `${at}[${i}] “${t}”: `; if (s.problem === 'hold') out.push(`${where}${say('é assim: hold ArrowRight 1.5', 'like this: hold ArrowRight 1.5')}`); else if (s.problem) out.push(where + Grammar.explain({ where: '', code: s.problem, verb: s.verb, got: t, can: CAN }, say).replace(/^: /, '')); else if (!CAN.includes(s.verb)) out.push(`${where}${say('aqui não serve. Podes usar: ', "can't be used here. You can use: ")}${CAN.join(', ')}`); }); };
    (show.shots ?? []).forEach((s, i) => read(`shots[${i}].do`, s?.do)); read('video.do', show.video?.do); return out;
}
class Wrong extends Error {}
/** Faz um passo numa página. Espera pelo que precisa, e se não houver diz o que viu. */
async function act(page, s, url, say) {
    const name = t => t.css ?? `“${t.text}”`;
    const find = async (t, kind, want = true) => { const end = Date.now() + WAIT; for (;;) { const h = await page.evaluateHandle(([w, k]) => __look.find(w, k).shown[w.nth - 1] ?? null, [t, kind]).catch(() => null), e = h?.asElement(); if (Boolean(e) === want) return e; if (Date.now() > end) { const near = await page.evaluate(([w, k]) => __look.near(w, k).list, [t, kind]).catch(() => []); throw new Wrong(want ? `${say('não encontro', "can't find")} ${name(t)}. ${near.length ? `${say('Há', 'There is')}: ${near.map(x => `“${x}”`).join(', ')}` : say('A página está vazia', 'The page is empty')}` : `${name(t)} ${say('ainda se vê', 'is still there')}`); } await sleep(80); } };
    const middle = async e => { const b = await e.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const DO = {
        open: () => page.goto(url(s.value), { waitUntil: 'load', timeout: 45000 }), reload: () => page.reload(), dark: () => page.emulateMedia({ colorScheme: 'dark' }), light: () => page.emulateMedia({ colorScheme: 'light' }),
        click: async () => (await find(s.target, 'click')).click({ timeout: WAIT }), double: async () => (await find(s.target, 'click')).dblclick({ timeout: WAIT }), hover: async () => (await find(s.target, 'click')).hover({ timeout: WAIT }),
        type: async () => (await find(s.target, 'field')).fill(s.value), check: async () => (await find(s.target, 'field')).check(), uncheck: async () => (await find(s.target, 'field')).uncheck(),
        choose: async () => { const e = await find(s.target, 'field'); if (await e.evaluate(n => n.tagName === 'SELECT')) await e.selectOption({ label: s.value }); else { await e.click(); await (await find(Grammar.target(`"${s.value}"`), 'click')).click(); } },
        press: () => page.keyboard.press(s.value, { delay: 60 }), async hold() { for (const k of s.keys) await page.keyboard.down(k); await sleep(s.seconds * 1000); for (const k of s.keys) await page.keyboard.up(k); },
        async drag() { const [x, y] = await middle(await find(s.target, 'click')), [u, v] = s.by ? [x + s.by[0], y + s.by[1]] : await middle(await find(s.to, 'click')); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(u, v, { steps: 18 }); await page.mouse.up(); },
        see: () => find(s.target, 'see'), gone: () => find(s.target, 'see', false), wait: () => sleep(Math.min(30000, +s.value)),
        async js() { const end = Date.now() + WAIT; for (;;) { const got = await page.evaluate(`(async () => (${s.value}))()`); if (got || got === undefined || got === null) return; if (Date.now() > end) throw new Wrong(`${s.value}: ${JSON.stringify(got)}`); await sleep(100); } }
    };
    await DO[s.verb]();
}
/** Abre uma página limpa e faz os passos. */
async function start(browser, o, size, steps, at) {
    const [width, height] = size, phone = width < 600, ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: o.scale ?? (phone ? 2 : 1), isMobile: phone, hasTouch: phone, locale: o.language, reducedMotion: 'no-preference' }); await ctx.addInitScript(look); ctx.setDefaultTimeout(WAIT); const page = await ctx.newPage(); page.on('dialog', d => d.accept().catch(() => {}));
    const url = to => /^https?:/.test(to) ? to : new URL(to.replace(/^\//, ''), o.url).href, run = async from => { for (let i = from; i < steps.length; i++) try { await act(page, step(steps[i]), url, o.say); } catch (e) { throw new Error(`${at}[${i}] “${steps[i]}”: ${e.message.split('\n')[0].replace(/^\w+\.\w+: /, '')}`); } };
    const first = steps.length && step(steps[0]).verb === 'open'; try { if (!first) await page.goto(o.url, { waitUntil: 'load', timeout: 45000 }); await page.evaluate(() => document.fonts.ready.then(() => 1)); await sleep(500); } catch (e) { await ctx.close(); throw new Error(`${o.url}: ${e.message.split('\n')[0]}`); } return { page, ctx, run };
}
/** Uma imagem de cada shot com "do". Várias ao mesmo tempo. */
export async function shoot(browser, show, o, out) {
    const list = show.shots.map((s, i) => [s, i]).filter(([s]) => s.image === undefined), done = {}, bad = []; mkdirSync(out, { recursive: true });
    await Promise.all(Array.from({ length: Math.min(4, list.length) }, async () => { for (let next; (next = list.shift());) { const [s, i] = next, size = sizeOf(s.size ?? show.size); let it; try { it = await start(browser, o, size, s.do ?? [], `shots[${i}].do`); await it.run(0); await sleep(250); const file = path.join(out, `${Core.slug(s.name)}.png`), area = s.of ? it.page.locator(s.of).first() : it.page; await area.screenshot({ path: file, timeout: WAIT }).catch(e => { throw new Error(`shots[${i}]: ${e.message.split('\n')[0]}`); }); done[Core.slug(s.name)] = file; } catch (e) { bad.push(e.message); } finally { await it?.ctx.close().catch(() => {}); } } }));
    if (bad.length) throw new Error(bad.join('\n')); return done;
}
/** Grava enquanto se joga. Devolve { width, height, seconds, frames: [[segundos, ficheiro]] }. */
export async function film(browser, show, o, out) {
    const size = sizeOf(show.size), it = await start(browser, { ...o, scale: 1 }, size, show.video.do, 'video.do'), frames = [], from = show.video.from ?? 0; mkdirSync(out, { recursive: true });
    try {
        const cdp = await it.ctx.newCDPSession(it.page); let first = null, last = 0; cdp.on('Page.screencastFrame', f => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); const t = f.metadata.timestamp; if (first === null) first = t; if (frames.length && t - last < 1 / 31) return; last = t; const file = path.join(out, `${String(frames.length).padStart(4, '0')}.jpg`); writeFileSync(file, Buffer.from(f.data, 'base64')); frames.push([t - first, file]); });
        for (const text of show.video.do.slice(0, from)) await act(it.page, step(text), to => new URL(to.replace(/^\//, ''), o.url).href, o.say); // o que não se quer ver
        await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: size[0], maxHeight: size[1] }); const began = Date.now(); await it.run(from); await sleep(400); const long = (Date.now() - began) / 1000; await cdp.send('Page.stopScreencast');
        if (!frames.length) throw new Error(o.say('não consegui gravar o jogo', "couldn't record the game")); return { width: size[0], height: size[1], seconds: Math.max(.5, Math.min(long, frames.at(-1)[0] + .5)), frames };
    } finally { await it.ctx.close().catch(() => {}); }
}
