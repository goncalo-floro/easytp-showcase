// O site do projeto: junta os textos, as imagens, o vídeo e o próprio jogo, faz as páginas com a ferramenta Sites, e corre os testes dos dois.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { made } from './project.mjs';

const HERE = fileURLToPath(new URL('..', import.meta.url)), WINDOWS = process.platform === 'win32';
const COMMAND = { sites: 'site.mjs', topdown: 'topdown.mjs', platformer: 'game.mjs', novel: 'novel.mjs' };
/** Onde cada uma guarda a descrição dentro do projeto. */
const INSIDE = { topdown: 'game.js', platformer: 'recipe.json', novel: 'story.js' };
/** Outra ferramenta nossa: ao lado desta, no plugin ao lado, ou pelo npx. */
function tool(name) {
    const near = [process.env[`EASYTP_${name.toUpperCase()}`], path.join(HERE, '..', `easytp-${name}`, COMMAND[name]), path.join(HERE, '..', '..', `easytp-${name}`, 'tool', COMMAND[name])].find(f => f && existsSync(f));
    return near ? [process.execPath, [near]] : [WINDOWS ? 'npx.cmd' : 'npx', ['-y', `github:goncalo-floro/easytp-${name}`]];
}
const run = (command, args, cwd) => { const r = spawnSync(command, args, { cwd, encoding: 'utf8', shell: WINDOWS && command.endsWith('.cmd') }); return { ok: r.status === 0, text: `${r.stdout ?? ''}${r.stderr ?? ''}${r.error?.message ?? ''}`.trim() }; };
/** O nome do jogo que está numa pasta. */
function called(folder, name) { try { return name === 'platformer' ? path.basename(folder) : JSON.parse(/"name"\s*:\s*("(?:[^"\\]|\\.)*")/.exec(readFileSync(path.join(folder, INSIDE[name]), 'utf8'))[1]); } catch { return null; } }
/** O jogo já foi feito: leva o que mudou na descrição. Se foi o jogo que mudou depois dela, fica como está. */
function again(folder, name, file, data, say) {
    const inside = path.join(folder, INSIDE[name]); if (existsSync(inside) && statSync(inside).mtimeMs > statSync(file).mtimeMs) { console.log(say(`Já existe ${path.basename(folder)}, e é mais recente do que ${path.basename(file)}: uso o que lá está`, `${path.basename(folder)} already exists and is newer than ${path.basename(file)}: using it as it is`)); return folder; }
    const [command, args] = tool(name), was = name === 'topdown' && readFileSync(inside, 'utf8'); if (name === 'topdown') writeFileSync(inside, `window.GAME = ${JSON.stringify(data, null, 2)};\n`);
    const r = run(command, [...args, 'update', ...(name === 'topdown' ? [folder] : [file, folder])], path.dirname(file)); if (r.text) console.log(r.text); if (!r.ok) { if (was) writeFileSync(inside, was); throw new Error(''); } return folder;
}
/** A descrição de um jogo (game.json do Top-Down, recipe.json do Platformer, story.json da Novela) passa primeiro a jogo. Devolve a pasta, ou null se o ficheiro não for isso. */
export function game(file, say) {
    let data; try { data = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch { return null; } const name = data?.rooms ? 'topdown' : Array.isArray(data?.levels) ? 'platformer' : data?.scenes && data?.endings ? 'novel' : null; if (!name) return null;
    const old = readdirSync(path.dirname(file), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => path.join(path.dirname(file), d.name)).find(d => existsSync(path.join(d, '.easytp.json')) && made(d).tool === name && called(d, name) === data.name); if (old) return again(old, name, file, data, say);
    const [command, args] = tool(name), where = path.dirname(file), look = () => new Set(readdirSync(where)), before = look(), r = run(command, [...args, 'new', file, where, '--base', name === 'platformer' ? 'ready' : 'web'], where); if (r.text) console.log(r.text); if (!r.ok) throw new Error('');
    const fresh = [...look()].find(f => !before.has(f) && existsSync(path.join(where, f, '.easytp.json'))); return fresh ? path.join(where, fresh) : null;
}
const LEAVE = /^(web-tests|showcase|node_modules|\..*|.*\.md|showcase\.json|recipe\.json)$/;
/** Copia o que faz falta para jogar, sem testes nem papéis. */
function play(from, to) { rmSync(to, { recursive: true, force: true }); mkdirSync(to, { recursive: true }); for (const f of readdirSync(from)) if (!LEAVE.test(f)) cpSync(path.join(from, f), path.join(to, f), { recursive: true }); }

export function website({ show, root, out, project, say }) {
    const at = path.join(out, 'site'), game = Object.hasOwn(INSIDE, project) ? path.join(root, typeof show.site === 'string' ? show.site : '.') : null, inside = Core.languages(show)[0] === 'pt' ? 'jogar' : 'play', film = existsSync(path.join(out, 'video.mp4')) ? 'mp4' : existsSync(path.join(out, 'video.webm')) ? 'webm' : null, rel = f => path.relative(process.cwd(), f) || '.';
    const pictures = to => { mkdirSync(path.join(to, 'images'), { recursive: true }); for (const s of show.shots) { const f = `${Core.slug(s.name)}.png`; cpSync(path.join(out, 'shots', f), path.join(to, 'images', f)); } if (film) { mkdirSync(path.join(to, 'videos'), { recursive: true }); cpSync(path.join(out, `video.${film}`), path.join(to, 'videos', `video.${film}`)); } };
    if (existsSync(at)) { pictures(at); console.log(say(`O site já existia, e as páginas ficam como as deixaste. Atualizei só o jogo e as imagens. Para o fazer de novo, apaga ${rel(at)}`, `The website already existed, and its pages stay as you left them. I only updated the game and the pictures. To make it again, delete ${rel(at)}`)); }
    else {
        const temp = mkdtempSync(path.join(tmpdir(), 'site-')); try {
            const [command, args] = tool('sites'); pictures(temp); writeFileSync(path.join(temp, 'site.json'), JSON.stringify(Core.site(show, { play: game ? `${inside}/index.html` : '', video: film ? `videos/video.${film}` : '' }), null, 2) + '\n');
            const r = run(command, [...args, 'new', path.join(temp, 'site.json'), out, '--name', 'site'], root); if (!r.ok) throw new Error(`Sites: ${r.text.slice(-600)}`);
        } finally { rmSync(temp, { recursive: true, force: true }); }
    }
    if (game) play(game, path.join(at, inside));
    console.log(`  site/${game ? say(`   com o jogo em ${inside}/`, `   with the game in ${inside}/`) : ''}`);
    const lists = [[say('Testes do projeto', "The project's tests"), game ? path.join(game, 'web-tests', 'run.mjs') : path.join(root, 'web-tests', 'run.mjs')], [say('Testes do site', "The website's tests"), path.join(at, 'web-tests', 'run.mjs')]]; let bad = false;
    for (const [name, file] of lists) if (existsSync(file)) { const r = run(process.execPath, [file, '--again', '--browser', 'chromium'], path.dirname(path.dirname(file))); if (!r.ok) bad = true; console.log(`${name}: ${r.text.split('\n').slice(-12).join('\n')}`); }
    if (bad) throw new Error(say('Há testes a falhar, em cima', 'Some tests fail, above'));
}
