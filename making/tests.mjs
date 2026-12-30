// Traz da ferramenta Testes o que encontra as coisas numa página e o que a serve. Uso: node making/tests.mjs [pasta do easytp-tests]
import { copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), from = path.resolve(process.argv[2] ?? path.join(root, '..', 'easytp-tests'), 'bases/web/web-tests/engine');
for (const name of ['look.mjs', 'grammar.js', 'serve.mjs', 'brief.mjs']) copyFileSync(path.join(from, name), path.join(root, 'cli', name));
