// Percebe um projeto feito com outra ferramenta do Easy Templates e junta à montra o que falta: os passos, as imagens a tirar e o vídeo.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const json = text => JSON.parse(text.replace(/^\uFEFF/, '').replace(/^[^{]*?(?=\{)/, '').replace(/\}[^}]*$/, '}'));
/** Um sítio livre e com espaço à volta, perto do meio da sala. */
function spot(room) {
    const rows = room.map, free = (x, y) => '.:,'.includes(rows[y]?.[x] ?? '#'), foe = (x, y) => rows.some((r, v) => [...r].some((c, u) => /[wes]/.test(c) && Math.hypot(u - x, v - y) < 2.5)), mid = [rows[0].length / 2, rows.length / 2]; let best = null, most = -Infinity;
    rows.forEach((r, y) => [...r].forEach((c, x) => { if (!free(x, y)) return; const near = [-1, 0, 1].flatMap(v => [-1, 0, 1].map(u => free(x + u, y + v))).filter(Boolean).length, score = near - Math.hypot(x - mid[0], y - mid[1]) * .8 - (foe(x, y) ? 6 : 0); if (score > most) { most = score; best = [x, y]; } })); return best;
}
/** T escolhe a língua; com duas, dá as duas. */
const speaker = langs => (pt, en) => langs.length > 1 ? { pt, en } : langs[0] === 'pt' ? pt : en;
/** Os jogos do Platformer 1.3.0 ou mais novo jogam-se sozinhos com #film no endereço. */
const films = folder => { try { return readFileSync(path.join(folder, 'browser', 'game.js'), 'utf8').includes('|film'); } catch { return false; } };
const MAKE = {
    topdown(folder, base, own) {
        const file = path.join(folder, 'game.js'); if (!existsSync(file)) return 'web'; const game = json(readFileSync(file, 'utf8')), langs = own.languages ?? [game.language === 'pt' ? 'pt' : 'en'], T = speaker(langs), one = (pt, en) => langs[0] === 'pt' ? pt : en, ids = Object.keys(game.rooms), first = ids.find(id => game.rooms[id].map.some(m => m.includes('P'))) ?? ids[0], big = id => game.rooms[id].map.length * game.rooms[id].map[0].length;
        const rooms = [first, ...ids.filter(id => id !== first).sort((a, b) => big(b) - big(a))].slice(0, 4), quiet = "js (() => { const t = document.querySelector('.td-talk'); game.session.talk = null; t.hidden = true; document.querySelector('.td-toast').classList.remove('show'); })()", begin = ['press Enter', 'js Boolean(game.session && !game.paused)'];
        return { name: game.name, languages: langs, ...(langs.length === 1 && { tagline: game.description }), controls: [[T('Setas ou WASD', 'Arrows or WASD'), T('andar', 'walk')], [T('Espaço', 'Space'), T('falar, abrir e atacar', 'talk, open and attack')], [T('No telemóvel', 'On a phone'), T('com os dedos', 'with your fingers')]], tags: [one('jogo', 'game'), 'web'], site: '.', shots: rooms.map(id => { const at = spot(game.rooms[id]), title = game.rooms[id].title ?? id; return { id, name: title, do: [...begin, at ? `js game.session.enter(${JSON.stringify(id)}, ${at[0]}, ${at[1]}, "down")` : 'wait 100', quiet, 'wait 700', quiet], ...(langs.length === 1 && { text: title }) }; }),
            ...(existsSync(path.join(folder, 'web-tests', 'player.js')) && { video: { do: [...begin, "js await import(new URL('web-tests/player.js', document.baseURI).href), Player.film(game)"], from: 2 } }) };
    },
    platformer(folder, base, own) {
        if (!existsSync(path.join(folder, 'browser', 'index.html'))) return 'ready'; const at = path.join(folder, 'recipe.json'), game = existsSync(at) ? json(readFileSync(at, 'utf8')) : { name: path.basename(folder) }, langs = own.languages ?? [game.language === 'pt' ? 'pt' : 'en'], T = speaker(langs), one = (pt, en) => langs[0] === 'pt' ? pt : en, levels = Array.isArray(game.levels) ? game.levels.length : 1, open = "js document.getElementById('message').hidden || getComputedStyle(document.getElementById('message')).display === 'none'";
        const shots = Array.from({ length: Math.min(3, levels) }, (_, i) => { const title = String(game.levels?.[i]?.name ?? game.levels?.[i]?.title ?? ''); return { name: `${one('Nível', 'Level')} ${i + 1}`, do: [`open /#level=${i + 1}`, open, 'wait 1500', 'hold ArrowRight 0.5', 'hold ArrowUp 0.2'], text: langs.length > 1 ? T(`Nível ${i + 1}`, `Level ${i + 1}`) : title || `${one('Nível', 'Level')} ${i + 1}` }; }); shots.push({ name: 'Menu', do: ['open /', open, 'wait 2000'] });
        return { name: game.name, languages: langs, ...(langs.length === 1 && { tagline: game.description }), controls: [[T('Setas ou WASD', 'Arrows or WASD'), T('andar', 'walk')], [T('Espaço', 'Space'), T('saltar', 'jump')]], tags: [one('jogo', 'game'), 'web'], site: 'browser', shots,
            // o jogo joga-se sozinho: uns segundos de cada nível, a saída e o ecrã do fim
            ...(films(folder) && { video: { do: ['open /#film', open, 'js new Promise(done => { const t = setInterval(() => window.filmed && (clearInterval(t), done(true)), 200); })'], from: 2 } }) };
    },
    novel(folder, base, own) {
        const file = path.join(folder, 'story.js'); if (!existsSync(file)) return 'web'; const story = json(readFileSync(file, 'utf8')), langs = own.languages ?? [String(story.language).startsWith('pt') ? 'pt' : 'en'], T = speaker(langs), one = (pt, en) => langs[0] === 'pt' ? pt : en, reader = path.join(folder, 'web-tests', 'reader.js'), can = existsSync(reader) && readFileSync(reader, 'utf8').includes('film('), read = what => `js await import(new URL('web-tests/reader.js', document.baseURI).href), ${what}`, title = one('Título', 'Title');
        const chapters = (story.chapters ?? []).slice(0, 3), choices = Object.values(story.scenes ?? {}).some(s => s.choices?.length), plain = text => langs.length === 1 && { text };
        return { name: story.name, languages: langs, ...(langs.length === 1 && { tagline: story.description }), controls: [[T('Clique, Espaço ou um toque', 'Click, Space or a tap'), T('continuar', 'continue')], [T('Seta para a esquerda', 'Left arrow'), T('voltar atrás', 'go back')]], tags: ['visual-novel', one('jogo', 'game'), 'web'], site: '.',
            shots: [...(can ? [...chapters.map((c, i) => ({ name: c.title || `${one('Capítulo', 'Chapter')} ${i + 1}`, do: [read(`Reader.show(game, { chapter: ${JSON.stringify(c.id)} })`)], ...plain(c.title) })), ...(choices ? [{ name: one('Escolhas', 'Choices'), do: [read('Reader.show(game, { choice: true })')], ...plain(one('As escolhas contam', 'Choices matter')) }] : [])] : []), { name: title, do: ['wait 900'] }, ...(can ? [{ name: one('Capa', 'Cover'), focus: [.72, .42, 1], do: [read('Reader.show(game, { cover: true })')] }] : [])], ...(can && { cover: { layout: 'single', shots: [one('Capa', 'Cover')] } }), ...(can && { video: { do: [read('Reader.film(game)')], from: 0 } }) };
    },
    sites(folder, base) {
        const at = ['site.json', 'src/site.json'].map(f => path.join(folder, f)).find(existsSync); if (!at) return 'html'; const site = json(readFileSync(at, 'utf8')), langs = (site.languages ?? ['en']).filter(l => ['pt', 'en'].includes(l)), l = langs[0] ?? 'en', text = v => typeof v === 'string' ? v : langs.length > 1 ? { pt: v?.pt ?? '', en: v?.en ?? '' } : v?.[l] ?? '', pages = (site.pages ?? []).slice(1, 3), T = (pt, en) => l === 'pt' ? pt : en;
        const title = p => (typeof p.title === 'string' ? p.title : p.title?.[l]) || p.id, slug = v => Core.slug(v), html = !base || base === 'html';
        return { name: site.name, languages: langs.length ? langs : ['en'], tagline: text(site.description), tags: ['web'], ...(/^https:/.test(site.url ?? '') && { links: { play: site.url } }), site: html ? '.' : { build: existsSync(path.join(folder, 'node_modules')) ? 'npm run build' : 'npm install && npm run build', folder: 'dist' }, shots: [{ name: T('Início', 'Home'), do: ['wait 600'] }, ...pages.map(p => ({ name: title(p), do: [`click ${JSON.stringify(title(p))}`, 'wait 600'] })), { name: T('No telemóvel', 'On a phone'), size: 'phone', do: ['wait 600'] }].filter((s, i, all) => all.findIndex(o => slug(o.name) === slug(s.name)) === i), cover: { layout: 'window', font: 'round', tagline: true } };
    }
};
/** Que ferramenta fez esta pasta, e em que base. */
export function made(folder) {
    try { return json(readFileSync(path.join(folder, '.easytp.json'), 'utf8')); } catch { /* sem registo: vê-se pelos ficheiros */ }
    return { tool: existsSync(path.join(folder, 'world.js')) && existsSync(path.join(folder, 'game.js')) ? 'topdown' : existsSync(path.join(folder, 'browser', 'game.data.js')) ? 'platformer' : existsSync(path.join(folder, 'rules.js')) && existsSync(path.join(folder, 'story.js')) ? 'novel' : existsSync(path.join(folder, 'site.json')) ? 'sites' : null, base: '' };
}
/** O que cada shot da pessoa não diz (sem do nem image) vem da sala ou do nível com o mesmo nome. */
function shots(own, auto) {
    if (!Array.isArray(own) || !own.length) return auto; const same = s => auto.find(a => [a.name, a.id].some(n => n !== undefined && Core.slug(n) === Core.slug(String(s?.name ?? ''))));
    return own.map(s => s && typeof s === 'object' && s.do === undefined && s.image === undefined && same(s) ? { ...same(s), ...s } : s);
}
/** { show } já completo, ou { problem } com a razão. own é o showcase.json da pessoa, que pode trazer só os textos. */
export function understand(folder, say, own = {}) {
    const { tool, base } = made(folder);
    if (!MAKE[tool]) return { problem: say(`Não encontro um showcase.json em ${folder}, nem um projeto do Platformer, do Top-Down, da Novela ou do Sites. Começa com: showcase example`, `There is no showcase.json in ${folder}, and no project from Platformer, Top-Down, Novel or Sites. Start with: showcase example`) };
    const auto = MAKE[tool](folder, base, own); if (typeof auto === 'string') return { problem: say(`Este projeto não abre no browser, por isso não o consigo jogar. Faz também a versão --base ${auto}, ou dá-me imagens num showcase.json, com "image" em cada uma`, `This project doesn't open in a browser, so I can't play it. Make the --base ${auto} version too, or give me pictures in a showcase.json, with "image" in each one`) };
    const show = { ...auto, ...own, shots: shots(own.shots, auto.shots) }; for (const k of Object.keys(show)) if (show[k] === undefined || show[k] === '') delete show[k];
    const seen = new Set(); for (const s of show.shots) { if (!s || typeof s !== 'object') continue; delete s.id; if (own.shots) continue; let n = s.name, i = 2; while (seen.has(Core.slug(n))) n = `${s.name} ${i++}`; seen.add(Core.slug(n)); s.name = n; } return { show, tool };
}
