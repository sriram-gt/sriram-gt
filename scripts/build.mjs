import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { refresh } from './activity.mjs';
import { outputsFor, validate } from './render.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const json = name => JSON.parse(readFileSync(name, 'utf8'));
const config = json('profile.json');
const marks = json('scripts/marks.json');
validate(config, marks);

const mode = process.argv[2] || '--build';
if (!['--build', '--refresh', '--check'].includes(mode)) throw new Error('Use --build, --refresh or --check');
const data = mode === '--refresh' ? await refresh(config.username) : json('assets/activity.json');
const outputs = outputsFor(config,data,marks);
for (const match of outputs.get('README.md').matchAll(/(?:srcset|src)="\.\/([^"]+)"/g)) {
  if (!outputs.has(match[1]) && !existsSync(match[1])) throw new Error('Missing asset: ' + match[1]);
}
if (mode !== '--check') {
  for (const dir of ['assets/stack','assets/projects']) mkdirSync(dir, {recursive:true});
}
for (const [name, text] of outputs) {
  if (existsSync(name) && readFileSync(name, 'utf8') === text) continue;
  if (mode === '--check') throw new Error('Rebuild required: ' + name);
  writeFileSync(name, text);
  console.log('Wrote ' + name);
}
