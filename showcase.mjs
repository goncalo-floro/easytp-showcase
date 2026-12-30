#!/usr/bin/env node
// O comando da Montra. Uso: node showcase.mjs help
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import './ui/core.js';
import { film, shoot, wrong } from './cli/play.mjs';
import { make } from './cli/make.mjs';
import { made, understand } from './cli/project.mjs';
import { game, website } from './cli/website.mjs';
import { open } from './cli/serve.mjs';

const pt = /^pt/i.test(process.env.EASY_TEMPLATES_LANG || process.env.LC_ALL || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale), say = (a, b) => pt ? a : b, stop = text => { console.error(text); process.exit(1); };
const HELP = say(`Montra: imagens, capas, vídeo e textos para mostrar um jogo ou um site.

  showcase example               escreve um showcase.json para começares
  showcase check [showcase.json] diz o que falta, sem abrir nada
  showcase shots [showcase.json] tira só as imagens, para veres se os passos estão bem
  showcase all JOGO [textos.json] tudo de uma vez. JOGO é a pasta de um projeto das outras
                                 ferramentas, ou o game.json ou recipe.json, e aí faz
                                 também o jogo: imagens, capas, vídeo, textos, e um site com o
                                 jogo lá dentro. No fim corre os testes do jogo e do site
  showcase make  [showcase.json] faz tudo, menos o site
  showcase site  [showcase.json] prepara um site para a ferramenta Sites, com estes textos e imagens

  Em vez do ficheiro podes dar a pasta de um projeto feito com o Platformer, o Top-Down
  ou o Sites: se ainda não tiver um showcase.json, é escrito sozinho.

  --out PASTA     onde fica (normal: showcase, ao lado do showcase.json)
  --only NOME     com shots, tira só essa imagem
  --no-video      sem vídeo nem GIF`, `Showcase: pictures, covers, video and texts to show a game or a website.

  showcase example               writes a showcase.json to start from
  showcase check [showcase.json] says what is missing, without opening anything
  showcase shots [showcase.json] takes only the pictures, to see if the steps are right
  showcase all GAME [texts.json]  everything at once. GAME is the folder of a project from the
                                 other tools, or its game.json or recipe.json, and then
                                 the game is made too: pictures, covers, video, texts, and a website
                                 with the game inside. Then it runs the game's and the site's tests
  showcase make  [showcase.json] makes everything but the website
  showcase site  [showcase.json] prepares a website for the Sites tool, with these texts and pictures

  Instead of the file, you can give the folder of a project made with Platformer, Top-Down
  or Sites: if it has no showcase.json yet, one is written by itself.

  --out FOLDER    where it goes (normally: showcase, next to showcase.json)
  --only NAME     with shots, takes only that picture
  --no-video      no video and no GIF`);
const EXAMPLE = { name: say('O meu jogo', 'My game'), tagline: say('Uma frase a dizer o que é.', 'One sentence saying what it is.'), about: say('Um ou dois parágrafos.', 'A paragraph or two.'), features: [say('Níveis: dez, cada um mais difícil', 'Levels: ten, each one harder')], controls: [[say('Setas', 'Arrows'), say('andar', 'walk')]], links: { play: '', code: '' }, tags: [], languages: [say('pt', 'en')], site: '.', shots: [{ name: 'menu', do: [] }, { name: say('jogo', 'game'), do: ['press Enter', 'hold ArrowRight 1'], text: say('Salta por cima de tudo', 'Jump over everything') }], cover: { layout: 'split', font: 'poster' }, video: { do: ['press Enter', 'hold ArrowRight 2'], from: 1 } };

let args; try { args = parseArgs({ allowPositionals: true, options: { out: { type: 'string' }, only: { type: 'string' }, 'no-video': { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } }); } catch (e) { stop(e.message); }
const { values: o, positionals: [command = 'help', given = 'showcase.json', texts] } = args;
if (o.help || command === 'help') { console.log(HELP); process.exit(); }
if (command === 'example') { if (existsSync(given)) stop(say(`Já existe ${given}`, `${given} already exists`)); writeFileSync(given, JSON.stringify(EXAMPLE, null, 2) + '\n'); console.log(given); process.exit(); }
if (!['check', 'shots', 'make', 'site', 'all'].includes(command)) stop(`${say('Não há esse comando', 'No such command')}: ${command}\n\n${HELP}`);

let file = path.resolve(given); if (command === 'all' && existsSync(file) && statSync(file).isFile()) { try { const folder = game(file, say); if (folder) file = folder; } catch (e) { stop(e.message); } }
 if (existsSync(file) && statSync(file).isDirectory() || !existsSync(file) && given === 'showcase.json') {
    const folder = given === 'showcase.json' ? process.cwd() : file; file = path.join(folder, 'showcase.json');
    if (!existsSync(file)) { const { show, problem, tool } = understand(folder, say); if (problem) stop(problem); if (!texts && command !== 'all') writeFileSync(file, JSON.stringify(show, null, 2) + '\n'); if (!texts && command !== 'all') console.log(`${path.relative(process.cwd(), file) || file} (${tool})`); }
}
const root = path.dirname(file), from = texts ? path.resolve(texts) : file, project = made(root).tool; let show; try { show = command === 'all' && !texts && !existsSync(file) ? {} : JSON.parse(readFileSync(from, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { stop(e.code === 'ENOENT' ? say(`Não encontro ${given}. Começa com: showcase example`, `Can't find ${given}. Start with: showcase example`) : `${given}: ${e.message}`); }
if (project && show && typeof show === 'object' && !Array.isArray(show) && (!Array.isArray(show.shots) || show.shots.some(s => s && s.do === undefined && s.image === undefined))) { const got = understand(root, say, show); if (got.problem) stop(got.problem); show = got.show; } // um ficheiro só com os textos: o resto vem do projeto
if (o['no-video']) show.video = false; if (show.links) for (const k of Object.keys(show.links)) if (!show.links[k]) delete show.links[k];
const problems = Core.check(show, say), errors = [...problems.filter(p => !p.warn).map(p => p.text), ...(show && typeof show === 'object' ? wrong(show, say) : [])]; for (const [i, s] of (Array.isArray(show?.shots) ? show.shots : []).entries()) if (typeof s?.image === 'string' && !existsSync(path.resolve(root, s.image))) errors.push(`shots[${i}].image: ${say('não encontro', "can't find")} ${s.image}`);
const hints = problems.filter(p => p.warn).map(p => `${say('Aviso', 'Note')}: ${p.text}`); if (errors.length) stop([...errors, ...hints].join('\n')); if (hints.length) console.log(hints.join('\n')); if (command === 'check') { console.log('OK'); process.exit(); }

/** O Playwright pode estar no projeto, no que corre isto, ou numa pasta nossa, onde se instala na primeira vez. */
async function playwright() {
    const HOME = path.join(homedir(), '.cache', 'easytp-showcase'), from = [root, process.cwd(), HOME, path.dirname(new URL(import.meta.url).pathname)];
    const get = async () => { for (const at of from) for (const name of ['playwright', 'playwright-core']) try { return (await import(pathToFileURL(createRequire(path.join(at, 'x.js')).resolve(name)))).default; } catch { /* o seguinte */ } try { return (await import('playwright')).default; } catch { return null; } };
    const got = await get(); if (got) return got; console.log(say('A instalar o Playwright, só desta vez...', 'Installing Playwright, just this once...')); mkdirSync(HOME, { recursive: true }); if (!existsSync(path.join(HOME, 'package.json'))) writeFileSync(path.join(HOME, 'package.json'), '{"private":true}'); try { execSync('npm install --no-audit --no-fund --loglevel=error playwright', { cwd: HOME, stdio: 'pipe' }); } catch (e) { stop(String(e.stderr || e.message).slice(-400)); } return get();
}
async function browser() {
    const kit = await playwright(); if (!kit) stop(say('Não consegui instalar o Playwright', "Couldn't install Playwright")); const { chromium } = kit, args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'], at = process.env.PLAYWRIGHT_BROWSERS_PATH, own = at && existsSync(at) ? readdirSync(at).filter(d => /^chromium/.test(d)).flatMap(d => ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(f => path.join(at, d, f))).filter(existsSync) : [];
    for (const how of [...(process.env.CHROMIUM ? [{ executablePath: process.env.CHROMIUM }] : []), {}, ...own.map(executablePath => ({ executablePath })), { channel: 'chrome' }, { channel: 'msedge' }]) try { return await chromium.launch({ args, ...how }); } catch { /* o seguinte */ }
    console.log(say('A instalar o browser, só desta vez...', 'Installing the browser, just this once...')); try { execSync('npx --yes playwright install chromium', { cwd: path.join(homedir(), '.cache', 'easytp-showcase'), stdio: 'pipe' }); } catch { try { execSync('npx --yes playwright install chromium', { stdio: 'pipe' }); } catch (e) { stop(String(e.stderr || e.message).slice(-400)); } } return chromium.launch({ args });
}
const kb = f => { const n = readFileSync(f).length; return n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1000)} KB`; };
const out = path.resolve(root, o.out ?? 'showcase'), temp = mkdtempSync(path.join(tmpdir(), 'showcase-')); let web, chrome;
/** O site.json e as imagens, prontos para a ferramenta Sites. */
function site(pics) {
    const to = path.join(out, 'site'), names = {}; mkdirSync(path.join(to, 'images'), { recursive: true }); for (const [n, f] of Object.entries(pics)) { names[`images/${n}.png`] = `images/${n}${path.extname(f).toLowerCase()}`; copyFileSync(f, path.join(to, names[`images/${n}.png`])); }
    let text = JSON.stringify(Core.site(show), null, 2); for (const [a, b] of Object.entries(names)) text = text.replaceAll(JSON.stringify(a), JSON.stringify(b)); writeFileSync(path.join(to, 'site.json'), text + '\n'); const at = path.relative(process.cwd(), path.join(to, 'site.json')); console.log(`${at}\n${say('A seguir', 'Next')}: npx -y github:goncalo-floro/easytp-sites new "${at}"`);
}
try {
    if (o.only) { const one = show.shots.filter(s => Core.slug(s.name) === Core.slug(o.only)); if (!one.length) throw new Error(`${say('Não há essa imagem. Há', 'No such picture. There is')}: ${show.shots.map(s => s.name).join(', ')}`); if (command === 'shots') show.shots = one; }
    const done = command === 'site' && show.shots.every(s => s.image !== undefined || existsSync(path.join(out, 'shots', `${Core.slug(s.name)}.png`))), plays = !done && show.shots.some(s => s.image === undefined) || show.video?.do && ['make', 'all'].includes(command), where = typeof show.site === 'string' ? /^https?:/.test(show.site) ? { url: show.site } : { folder: show.site } : show.site; if (command !== 'site' || plays) chrome = await browser(); if (plays) web = await open(where, root, say);
    const say2 = { say, url: web?.url, language: Core.languages(show)[0] === 'pt' ? 'pt-PT' : 'en-GB', scale: show.zoom }, own = Object.fromEntries(show.shots.filter(s => s.image !== undefined).map(s => [Core.slug(s.name), path.resolve(root, s.image)]));
    const taken = plays ? await shoot(chrome, show, say2, ['shots', 'site'].includes(command) ? path.join(out, 'shots') : path.join(temp, 'shots')) : {};
    if (command === 'shots') console.log(Object.values(taken).map(f => path.relative(process.cwd(), f)).join('\n'));
    else if (command === 'site') site(Object.fromEntries(show.shots.map(s => Core.slug(s.name)).map(n => [n, own[n] ?? taken[n] ?? path.join(out, 'shots', `${n}.png`)])));
    else { const clip = show.video?.do ? await film(chrome, show, say2, path.join(temp, 'film')) : null, pics = Object.fromEntries(show.shots.map(s => Core.slug(s.name)).map(n => [n, own[n] ?? taken[n]])); const made = await make(chrome, show, pics, clip, out, { tell: () => {} }); console.log(`${path.relative(process.cwd(), out) || '.'}/`); for (const f of made.filter(f => /^(covers|video)/.test(f))) console.log(`  ${f} (${kb(path.join(out, f))})`); console.log(`  shots/ (${show.shots.length})   itch/   github/   buildbyus/   social/`); }
    if (command === 'all') { await chrome.close().catch(() => {}); chrome = null; website({ show, root, out, project, say }); }
} catch (e) { process.exitCode = 1; console.error(e.message); } finally { await chrome?.close().catch(() => {}); web?.close?.(); rmSync(temp, { recursive: true, force: true }); }
