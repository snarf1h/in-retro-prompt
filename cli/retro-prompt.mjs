#!/usr/bin/env node
// In Retro-Prompt, the command. Reads your Claude Code history (and a claude.ai export, if you have one) and writes one page.
// It only reads, it makes no network requests, and the page stays on this computer.
//
//   node cli/retro-prompt.mjs [--name Sam] [--year 2026] [--chat <export zip or folder>] [--add <counts file>] [--logs <copy of a .claude folder>]
//                             [--tips <file>] [--safe] [--out <folder>] [--no-open]
//   --counts   write only a counts file for this computer, to add to the page made on another one. No prompts, titles or names in it.
//   --facts    print the share-safe numbers as JSON, for Claude to read before it suggests tips
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { claudeFiles, exportFiles, fileAt, inflate, walk } from './files.mjs';
import { countsOnly } from '../src/engine.mjs';
import { countFiles } from '../src/intake.mjs';
import { facts } from '../src/facts.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), argv = process.argv.slice(2);
const all = k => argv.flatMap((a, i) => (a === '--' + k && argv[i + 1] && !argv[i + 1].startsWith('--') ? [argv[i + 1]] : [])), one = (k, d) => all(k).at(-1) ?? d, has = k => argv.includes('--' + k);
const say = s => process.stderr.write(s + '\n'), stop = s => { say(s); process.exit(2); };
if (has('help')) { say(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 10).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(0); }

const now = new Date(), year = Number(one('year', now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear()));
if (!(year > 2022 && year < 2100)) stop('That year doesn’t look right.');
const outDir = path.resolve(one('out', path.join(os.homedir(), 'In Retro-Prompt'))), files = claudeFiles(year);
for (const d of all('logs')) for (const [p, s] of walk(path.resolve(d), (_, n) => n.endsWith('.jsonl') && n !== 'journal.jsonl')) files.push(fileAt(p, s.size));
for (const c of all('chat')) { try { files.push(...exportFiles(c)); } catch { stop(`I can’t find ${c}.`); } }
for (const a of all('add')) { if (!fs.existsSync(a)) stop(`I can’t find ${a}.`); const f = fileAt(path.resolve(a)); files.push({ ...f, path: 'counts.json' }); }
if (!files.length) stop('No Claude Code history here. Add your claude.ai export with --chat <the zip>.');

let shown = -1; const { part, notes } = await countFiles(files, year, { inflate, progress: p => { const n = Math.floor(p * 10) * 10; if (n > shown) { shown = n; say(`Reading… ${n}%`); } } }).catch(e => stop(e.message));
for (const n of notes) say(n);
if (!part.you.prompts && !part.code.tokens) stop(`Nothing from ${year} in there.${year === now.getFullYear() ? '' : ` Try --year ${now.getFullYear()}.`}`);
fs.mkdirSync(outDir, { recursive: true });

if (has('counts')) {
  const f = path.join(outDir, `retro-prompt-counts-${year}-${os.hostname().toLowerCase().replace(/[^a-z0-9-]/g, '')}.json`);
  fs.writeFileSync(f, JSON.stringify(countsOnly(part))); say('Done. The counts file is ready. It holds numbers only: no prompts, titles or project names.'); console.log(f); process.exit(0);
}
let name = one('name', ''); if (!name) { try { name = os.userInfo().username.split(/[\s._-]/)[0]; name = name.charAt(0).toUpperCase() + name.slice(1); } catch { name = 'You'; } }
let tips = []; if (one('tips')) { try { const t = JSON.parse(fs.readFileSync(one('tips'), 'utf8')); tips = Array.isArray(t) ? t : t.tips || []; } catch { stop('The tips file has to be a JSON list of up to three sentences.'); } }
if (has('facts')) { const { priv, table, levels, weeks, hourly, dow, options, first, ...D } = facts(part, { name }); console.log(JSON.stringify({ ...D, first: first && { day: first.day, time: first.time } }, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v), 1)); process.exit(0); }

const data = JSON.stringify({ part: has('safe') ? countsOnly(part) : part, name, tips, notes }).replace(/</g, '\\u003c');
const page = fs.readFileSync(path.join(here, '../docs/index.html'), 'utf8').replace('<!--DATA-->', () => `<script type="application/json" id="retro-data">${data}</script>`);
const f = path.join(outDir, `in-retro-prompt-${year}.html`); fs.writeFileSync(f, page);
say(has('safe') ? 'Done.' : 'Done. The page also has a private view with your first prompt and project names, so share the pictures, not the file.'); console.log(f);
if (!has('no-open')) { const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', f]] : process.platform === 'darwin' ? ['open', [f]] : ['xdg-open', [f]]; try { spawn(c, a, { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); } catch { /* the path is printed above */ } }
