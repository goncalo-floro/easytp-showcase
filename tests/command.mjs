// O comando, do princípio ao fim, num jogo pequeno. Uso: node tests/command.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../ui/core.js';
import { ffmpeg } from '../cli/make.mjs';
import { step } from '../cli/play.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), temp = mkdtempSync(path.join(tmpdir(), 'montra-')), file = path.join(temp, 'showcase.json');
const run = (...args) => { const r = spawnSync(process.execPath, [path.join(root, 'showcase.mjs'), ...args], { cwd: temp, encoding: 'utf8', env: { ...process.env, LC_ALL: 'pt_PT.UTF-8' } }); return { code: r.status, text: r.stdout + r.stderr }; };
const png = f => { const b = readFileSync(path.join(temp, f)); assert.equal(b.toString('latin1', 1, 4), 'PNG', f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const write = more => writeFileSync(file, JSON.stringify({ name: 'Bola: a corrida', languages: ['pt', 'en'], tagline: { pt: 'Uma bola & uma pista <curta>.', en: 'A ball and a track.' }, features: [{ pt: 'Níveis: um', en: 'Levels: one' }], controls: [['→', { pt: 'andar', en: 'go' }]], links: { play: 'https://exemplo.pt/', code: 'https://github.com/ana/bola' }, people: ['@ana'], site: '.', shots: [{ name: 'Capa' }, { name: 'Início' }, { name: 'A jogar', do: ['press Enter', 'see A jogar', 'hold ArrowRight 0.6'], text: { pt: 'Corre', en: 'Run' } }, { name: 'Loja', size: 'phone', do: ['click Loja', 'see #state = Loja'] }], cover: { tagline: true }, video: { do: ['press Enter', 'hold ArrowRight 1'], from: 1 }, ...more }));
try {
    cpSync(path.join(root, 'tests/game/index.html'), path.join(temp, 'index.html'));
    // passos e erros
    assert.deepEqual(step('hold ArrowRight+Space 1.5'), { verb: 'hold', keys: ['ArrowRight', 'Space'], seconds: 1.5 }); assert.equal(step('hold ArrowRight').problem, 'hold'); assert.equal(step('press Enter').verb, 'press');
    assert.equal(run('example').code, 0); assert.equal(run('check').code, 0); assert.match(run('example').text, /Já existe/); assert.match(run('make', 'nada.json').text, /Não encontro nada\.json/); assert.match(run('voar').text, /Não há esse comando/);
    for (const [more, says] of [[{ name: '' }, /name: faz falta/], [{ shots: [] }, /pelo menos uma imagem/], [{ shots: [{ name: 'a' }, { name: 'A' }] }, /já há outra/], [{ shots: [{ name: 'a', image: 'nada.png' }] }, /não encontro nada\.png/], [{ shots: [{ name: 'a', do: ['voa'] }] }, /shots\[0\]\.do\[0\].*não é um passo/], [{ shots: [{ name: 'a', do: ['hold X'] }] }, /hold ArrowRight 1\.5/], [{ shots: [{ name: 'a', do: ['count .x = 3'] }] }, /aqui não serve/], [{ cover: { layout: 'torto' } }, /split, single, wall/], [{ color: 'azul' }, /#a51d8f/], [{ links: { play: 'x' } }, /https:/], [{ cor: 1 }, /cor: não existe/], [{ video: { seconds: 900 } }, /de 2 a 60/]]) { write(more); const r = run('check'); assert.equal(r.code, 1, JSON.stringify(more)); assert.match(r.text, says); }
    write({ tagline: { pt: 'x' } }); assert.match(run('check').text, /Aviso: tagline: falta o texto em en/); console.log('OK erros');
    // só as imagens, e um passo que não dá
    write(); let r = run('shots', '--only', 'loja'); assert.equal(r.code, 0, r.text); assert.deepEqual(png('showcase/shots/loja.png'), [780, 1688]); assert.ok(!existsSync(path.join(temp, 'showcase/shots/inicio.png')));
    write({ shots: [{ name: 'a', do: ['click Armazém'] }] }); r = run('shots'); assert.equal(r.code, 1); assert.match(r.text, /shots\[0\]\.do\[0\] “click Armazém”: não encontro “Armazém”\. Há: “Loja”/); rmSync(path.join(temp, 'showcase'), { recursive: true }); console.log('OK imagens');
    // tudo
    write(); r = run('make'); assert.equal(r.code, 0, r.text); for (const [size, [w, h]] of Object.entries(Core.SIZES)) { assert.deepEqual(png(`showcase/covers/${size}.png`), [w, h]); assert.equal(existsSync(path.join(temp, `showcase/covers/${size}.en.png`)), size !== 'page'); }
    assert.deepEqual(png('showcase/shots/a-jogar.png'), [1280, 720]); const at = f => readFileSync(path.join(temp, 'showcase', f), 'utf8'); assert.match(at('itch/page.html'), /Uma bola &amp; uma pista &lt;curta&gt;\./); assert.match(at('github/README.en.md'), /\*\*Levels:\*\* one/); assert.match(at('github/README.md'), /!\[Corre\]\(media\/a-jogar\.png\)/); assert.ok(at('social/post.txt').length < 280);
    for (const m of at('github/README.md').matchAll(/\]\((media\/[^)]+)\)/g)) assert.ok(existsSync(path.join(temp, 'showcase/github', m[1])), m[1]); for (const m of at('buildbyus/bola-a-corrida/pagina.md').matchAll(/\]\(([^)]+\.png)\)/g)) assert.ok(existsSync(path.join(temp, 'showcase/buildbyus/bola-a-corrida', m[1])), m[1]);
    const p = JSON.parse(at('buildbyus/bola-a-corrida/projeto.json')); assert.equal(p.repositorio, 'ana/bola'); assert.deepEqual(p.pessoas, [{ github: 'ana' }]); assert.equal(p.links.length, 1); assert.match(p.cor, /^#[0-9a-f]{6}$/); assert.deepEqual(png('showcase/buildbyus/bola-a-corrida/capa.png'), [1200, 900]); assert.deepEqual(png('showcase/buildbyus/bola-a-corrida/capa-2.png'), [1280, 720]); assert.equal(p.links[0].texto.pt, 'Jogar');
    const gif = readFileSync(path.join(temp, 'showcase/video.gif')); assert.equal(gif.toString('latin1', 0, 6), 'GIF89a'); assert.equal(gif.at(-1), 0x3b); const movie = ffmpeg() ? 'video.mp4' : 'video.webm'; assert.ok(readFileSync(path.join(temp, 'showcase', movie)).length > 20000);
    if (ffmpeg()) for (const [f, count] of [['video.gif', 40], ['video.mp4', 120]]) { const o = spawnSync('ffmpeg', ['-v', 'error', '-i', path.join(temp, 'showcase', f), '-f', 'framemd5', '-'], { encoding: 'utf8' }); assert.equal(o.stderr, '', f); const sums = o.stdout.split('\n').filter(l => /^0,/.test(l)).map(l => l.split(',').at(-1)); assert.ok(sums.length >= count, `${f}: ${sums.length}`); assert.ok(new Set(sums).size > count / 3, `${f} quase não mexe`); }
    console.log('OK tudo');
    // com imagens dadas não é preciso site nenhum
    cpSync(path.join(root, 'ui/sample/cave.png'), path.join(temp, 'foto.png')); write({ site: 'nada', shots: [{ name: 'x', image: 'foto.png' }], video: false, languages: ['en'] }); r = run('make', '--out', 'outra'); assert.equal(r.code, 0, r.text); assert.ok(existsSync(path.join(temp, 'outra/covers/itch.png')) && !existsSync(path.join(temp, 'outra/video.gif'))); console.log('OK sem site');
} finally { rmSync(temp, { recursive: true, force: true }); }
