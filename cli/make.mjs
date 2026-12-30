// Faz as capas, o vídeo e o GIF numa página do browser, com o mesmo código da interface.
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const UI = fileURLToPath(new URL('../ui/', import.meta.url)), TYPE = { '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };
export const ffmpeg = () => { const r = spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' }); return r.status === 0 && /libx264/.test(r.stdout); };
/** pics: { nome: ficheiro }. Escreve tudo em out e devolve os ficheiros feitos. */
export async function make(browser, show, pics, clip, out, { tell }) {
    const files = [...Object.values(pics), ...(clip?.frames.map(f => f[1]) ?? [])], at = f => `/f/${files.indexOf(f)}${path.extname(f).toLowerCase()}`;
    const server = createServer((q, r) => { const u = q.url, file = u === '/' ? null : u.startsWith('/f/') ? files[parseInt(u.slice(3), 10)] : /^\/(\w+\.js|fonts\/\w+\.woff2)$/.test(u) ? path.join(UI, u) : undefined; if (file === undefined) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': file ? TYPE[path.extname(file).toLowerCase()] ?? 'application/octet-stream' : 'text/html; charset=utf-8' }).end(file ? readFileSync(file) : '<!doctype html><meta charset="utf-8"><title>x</title>'); }); await new Promise(r => server.listen(0, '127.0.0.1', r));
    const page = await browser.newPage(), made = [], write = (file, data) => { const to = path.join(out, file); mkdirSync(path.dirname(to), { recursive: true }); writeFileSync(to, data); made.push(file); };
    try {
        await page.goto(`http://127.0.0.1:${server.address().port}/`); for (const f of ['core', 'cover', 'gif', 'film']) await page.addScriptTag({ url: `/${f}.js` });
        const color = await page.evaluate(async ([show, pics, clip]) => {
            await Cover.fonts(); const open = async u => { const i = new Image(); i.src = u; await i.decode(); return { source: i, width: i.naturalWidth, height: i.naturalHeight }; }; globalThis.images = new Map(await Promise.all(Object.entries(pics).map(async ([k, u]) => [k, await open(u)])));
            globalThis.show = show; show.color ??= Cover.color([...images.values()][0]); globalThis.clip = null; if (clip) { const got = await Promise.all(clip.frames.map(([, u]) => open(u))); globalThis.clip = { ...clip, at: t => { const i = clip.frames.findLastIndex(f => f[0] <= t); return got[Math.max(0, i)].source; } }; }
            globalThis.data = async blob => { const r = new FileReader(); await new Promise(ok => { r.onload = ok; r.readAsDataURL(blob); }); return r.result.split(',')[1]; }; return show.color;
        }, [show, Object.fromEntries(Object.entries(pics).map(([k, f]) => [k, at(f)])), clip && { ...clip, frames: clip.frames.map(([t, f]) => [t, at(f)]) }]);
        show.color = color; for (const [name, file] of Object.entries(pics)) { const png = Buffer.from(await page.evaluate(async n => { const i = images.get(n), c = document.createElement('canvas'), k = Math.min(1, 1920 / i.width); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i.source, 0, 0, c.width, c.height); return data(await new Promise(r => c.toBlob(r))); }, name), 'base64'), own = path.extname(file).toLowerCase() === '.png' && statSync(file).size < png.length; write(`shots/${name}.png`, own ? readFileSync(file) : png); }
        const langs = Core.languages(show); for (const size of show.cover?.sizes ?? Object.keys(Core.SIZES)) for (const [i, l] of langs.entries()) { if (i && !(show.cover?.tagline && size !== 'page')) continue; write(`covers/${size}${i ? `.${l}` : ''}.png`, Buffer.from(await page.evaluate(async ([size, lang]) => data(await new Promise(r => Cover.make(show, images, size, { lang }).toBlob(r))), [size, l]), 'base64')); } // só a frase muda com a língua
        if (show.video !== false) {
            const [w, h] = Core.MOVIE, seconds = await page.evaluate(() => { globalThis.film = Film.plan(show, images, clip); return film.seconds; });
            if (ffmpeg()) {
                mkdirSync(out, { recursive: true }); const to = path.join(out, 'video.mp4'), run = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', to]); let said = ''; run.stderr.on('data', d => { said += d; }); const end = new Promise(r => run.on('close', r)); run.stdin.on('error', () => {});
                await page.evaluate(([w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; globalThis.board = c; }, [w, h]); const all = Math.round(seconds * 30);
                for (let i = 0; i < all; i += 10) { for (const f of await page.evaluate(async ([from, to, w, h]) => { const out = [], g = board.getContext('2d'); for (let i = from; i < to; i++) { await Film.draw(g, w, h, film, i / 30); out.push(data(await new Promise(r => board.toBlob(r, 'image/jpeg', .94)))); } return Promise.all(out); }, [i, Math.min(all, i + 10), w, h])) if (!run.stdin.write(Buffer.from(f, 'base64'))) await Promise.race([new Promise(r => run.stdin.once('drain', r)), end]); tell(i / all); }
                run.stdin.end(); if (await end) throw new Error(`ffmpeg: ${said.trim().split('\n').at(-1)}`); made.push('video.mp4');
            } else { const got = await page.evaluate(async () => { const r = await Film.record(film); return r && [r.type, await data(r.blob)]; }); if (got) write(`video.${got[0]}`, Buffer.from(got[1], 'base64')); }
            write('video.gif', Buffer.from(await page.evaluate(async () => data(await Film.gif(film))), 'base64'));
        }
        const name = Core.slug(show.name), gif = made.includes('video.gif'); for (const [file, text] of Object.entries(Core.texts(show, { gif }))) write(file, text);
        for (const s of show.shots) { const n = `${Core.slug(s.name)}.png`; for (const [to, as] of [[`buildbyus/${name}`, `${Core.inPage(s)}.png`], ['github/media', n]]) { mkdirSync(path.join(out, to), { recursive: true }); copyFileSync(path.join(out, 'shots', n), path.join(out, to, as)); } } if (gif) copyFileSync(path.join(out, 'video.gif'), path.join(out, 'github/media/video.gif'));
        const best = ['page', 'social', 'itch', 'square'].find(s => made.includes(`covers/${s}.png`)); if (best) copyFileSync(path.join(out, `covers/${best}.png`), path.join(out, `buildbyus/${name}/capa.png`)); return made;
    } finally { await page.close().catch(() => {}); server.closeAllConnections(); server.close(); }
}
