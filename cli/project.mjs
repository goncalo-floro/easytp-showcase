// Percebe um projeto feito com outra ferramenta do Easy Templates e escreve a montra dele: o nome, os passos e as imagens a tirar.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const json = text => JSON.parse(text.replace(/^\uFEFF/, '').replace(/^[^{]*?(?=\{)/, '').replace(/\}[^}]*$/, '}'));
/** Um sítio livre e com espaço à volta, perto do meio da sala. */
function spot(room) {
    const rows = room.map, free = (x, y) => '.:,'.includes(rows[y]?.[x] ?? '#'), foe = (x, y) => rows.some((r, v) => [...r].some((c, u) => /[wes]/.test(c) && Math.hypot(u - x, v - y) < 2.5)), mid = [rows[0].length / 2, rows.length / 2]; let best = null, most = -Infinity;
    rows.forEach((r, y) => [...r].forEach((c, x) => { if (!free(x, y)) return; const near = [-1, 0, 1].flatMap(v => [-1, 0, 1].map(u => free(x + u, y + v))).filter(Boolean).length, score = near - Math.hypot(x - mid[0], y - mid[1]) * .8 - (foe(x, y) ? 6 : 0); if (score > most) { most = score; best = [x, y]; } })); return best;
}
const both = (language, pt, en) => language === 'pt' ? pt : en;
const MAKE = {
    topdown(folder) {
        const file = path.join(folder, 'game.js'); if (!existsSync(file)) return 'web'; const game = json(readFileSync(file, 'utf8')), l = game.language === 'pt' ? 'pt' : 'en', T = (pt, en) => both(l, pt, en), ids = Object.keys(game.rooms), first = ids.find(id => game.rooms[id].map.some(m => m.includes('P'))) ?? ids[0], big = id => game.rooms[id].map.length * game.rooms[id].map[0].length;
        const rooms = [first, ...ids.filter(id => id !== first).sort((a, b) => big(b) - big(a))].slice(0, 4), quiet = "js (() => { const t = document.querySelector('.td-talk'); game.session.talk = null; t.hidden = true; document.querySelector('.td-toast').classList.remove('show'); })()";
        return { name: game.name, languages: [l], tagline: game.description, controls: [[T('Setas ou WASD', 'Arrows or WASD'), T('andar', 'walk')], [T('Espaço', 'Space'), T('falar e usar', 'talk and use')]], tags: [T('jogo', 'game'), 'web'], site: '.', shots: rooms.map(id => { const at = spot(game.rooms[id]), title = game.rooms[id].title ?? id; return { name: title, do: ['press Enter', 'js Boolean(game.session && !game.paused)', at ? `js game.session.enter(${JSON.stringify(id)}, ${at[0]}, ${at[1]}, "down")` : 'wait 100', quiet, 'wait 700', quiet], text: title }; }) };
    },
    platformer(folder) {
        if (!existsSync(path.join(folder, 'browser', 'index.html'))) return 'ready'; const at = path.join(folder, 'recipe.json'), game = existsSync(at) ? json(readFileSync(at, 'utf8')) : { name: path.basename(folder) }, l = game.language === 'pt' ? 'pt' : 'en', T = (pt, en) => both(l, pt, en), levels = Array.isArray(game.levels) ? game.levels.length : 1, open = "js document.getElementById('message').hidden || getComputedStyle(document.getElementById('message')).display === 'none'";
        const shots = Array.from({ length: Math.min(3, levels) }, (_, i) => ({ name: `${T('Nível', 'Level')} ${i + 1}`, do: [`open /#level=${i + 1}`, open, 'wait 1500', 'hold ArrowRight 0.5', 'hold ArrowUp 0.2'], text: String(game.levels?.[i]?.name ?? game.levels?.[i]?.title ?? '') || `${T('Nível', 'Level')} ${i + 1}` })); shots.push({ name: 'Menu', do: ['open /', open, 'wait 2000'] });
        return { name: game.name, languages: [l], tagline: game.description, controls: [[T('Setas ou WASD', 'Arrows or WASD'), T('andar', 'walk')], [T('Espaço', 'Space'), T('saltar', 'jump')]], tags: [T('jogo', 'game'), 'web'], site: 'browser', shots };
    },
    sites(folder, base) {
        const at = ['site.json', 'src/site.json'].map(f => path.join(folder, f)).find(existsSync); if (!at) return 'html'; const site = json(readFileSync(at, 'utf8')), langs = (site.languages ?? ['en']).filter(l => ['pt', 'en'].includes(l)), l = langs[0] ?? 'en', text = v => typeof v === 'string' ? v : langs.length > 1 ? { pt: v?.pt ?? '', en: v?.en ?? '' } : v?.[l] ?? '', pages = (site.pages ?? []).slice(1, 3), T = (pt, en) => both(l, pt, en);
        const title = p => (typeof p.title === 'string' ? p.title : p.title?.[l]) || p.id, slug = v => Core.slug(v), html = !base || base === 'html';
        return { name: site.name, languages: langs.length ? langs : ['en'], tagline: text(site.description), tags: ['web'], ...(/^https:/.test(site.url ?? '') && { links: { play: site.url } }), site: html ? '.' : { build: existsSync(path.join(folder, 'node_modules')) ? 'npm run build' : 'npm install && npm run build', folder: 'dist' }, shots: [{ name: T('Início', 'Home'), do: ['wait 600'] }, ...pages.map(p => ({ name: title(p), do: [`click ${JSON.stringify(title(p))}`, 'wait 600'] })), { name: T('No telemóvel', 'On a phone'), size: 'phone', do: ['wait 600'] }].filter((s, i, all) => all.findIndex(o => slug(o.name) === slug(s.name)) === i), cover: { layout: 'window', font: 'round', tagline: true } };
    }
};
/** { show } se o soube fazer, ou { problem } com a razão. */
export function understand(folder, say) {
    let tool = null, base = ''; try { ({ tool, base } = json(readFileSync(path.join(folder, '.easytp.json'), 'utf8'))); } catch { tool = existsSync(path.join(folder, 'world.js')) && existsSync(path.join(folder, 'game.js')) ? 'topdown' : existsSync(path.join(folder, 'browser', 'game.data.js')) ? 'platformer' : existsSync(path.join(folder, 'site.json')) ? 'sites' : null; }
    if (!MAKE[tool]) return { problem: say(`Não encontro um showcase.json em ${folder}, nem um projeto do Platformer, do Top-Down ou do Sites. Começa com: showcase example`, `There is no showcase.json in ${folder}, and no project from Platformer, Top-Down or Sites. Start with: showcase example`) };
    const show = MAKE[tool](folder, base); if (typeof show === 'string') return { problem: say(`Este projeto não abre no browser, por isso não o consigo jogar. Faz também a versão --base ${show}, ou dá-me imagens num showcase.json, com "image" em cada uma`, `This project doesn't open in a browser, so I can't play it. Make the --base ${show} version too, or give me pictures in a showcase.json, with "image" in each one`) };
    for (const k of Object.keys(show)) if (show[k] === undefined || show[k] === '') delete show[k]; const seen = new Set(); for (const s of show.shots) { let n = s.name, i = 2; while (seen.has(Core.slug(n))) n = `${s.name} ${i++}`; seen.add(Core.slug(n)); s.name = n; if (!s.text) delete s.text; } return { show, tool };
}
