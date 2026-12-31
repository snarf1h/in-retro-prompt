// Runs the command on a made-up home folder. Run: node --test tests/cli.test.mjs   (build first: node tools/build.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'retro-')), home = path.join(tmp, 'home'), out = path.join(tmp, 'out');
const dir = path.join(home, '.claude', 'projects', 'C--secretproject'); fs.mkdirSync(dir, { recursive: true });
const at = (d, m = 0) => new Date(2026, 5, d, 21, m).toISOString(), j = o => JSON.stringify(o) + '\n';
fs.writeFileSync(path.join(dir, 'a.jsonl'), Array.from({ length: 25 }, (_, i) => j({ type: 'x', type2: 1 }) + j({ parentUuid: null, type: 'user', message: { role: 'user', content: 'please tidy SECRETWORD now' }, uuid: 'u' + i, timestamp: at(1 + i % 5, i * 2), cwd: 'C:\\secretproject', entrypoint: 'cli' }) + j({ parentUuid: null, type: 'assistant', message: { id: 'm' + i, model: 'claude-sonnet-5-6', content: [{ type: 'text', text: 'all done here' }], usage: { input_tokens: 1e6, output_tokens: 0 } }, uuid: 'a' + i, timestamp: at(1 + i % 5, i * 2 + 1), cwd: 'C:\\secretproject' })).join(''));
const run = (...a) => { const r = spawnSync(process.execPath, [path.join(root, 'cli/retro-prompt.mjs'), '--year', '2026', '--out', out, '--no-open', ...a], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: path.join(home, '.claude'), APPDATA: path.join(home, 'none'), HOME: home, USERPROFILE: home } }); return { ...r, file: r.stdout.trim().split('\n').pop() }; };
const inside = f => JSON.parse(/<script type="application\/json" id="retro-data">([\s\S]*?)<\/script>/.exec(fs.readFileSync(f, 'utf8'))[1]);
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('makes a page with the right numbers', () => {
  const r = run('--name', 'Robin'); assert.equal(r.status, 0, r.stderr); const d = inside(r.file);
  assert.equal(d.name, 'Robin'); assert.equal(d.part.you.prompts, 25); assert.equal(d.part.you.please, 25); assert.equal(Math.round(d.part.code.usd), 50); assert.ok(d.part.priv.first.text.includes('SECRETWORD'));
});
test('--safe leaves the private things out of the file', () => { const r = run('--safe'), s = fs.readFileSync(r.file, 'utf8'); assert.ok(!s.includes('SECRETWORD')); assert.ok(!s.includes('secretproject')); });
test('a counts file holds numbers only, and adds up on the other computer', () => {
  const c = run('--counts'); assert.equal(c.status, 0, c.stderr); const s = fs.readFileSync(c.file, 'utf8'); assert.ok(!/SECRETWORD|secretproject/.test(s)); assert.ok(!/\b25\b/.test(c.stderr), 'no numbers on screen');
  const r = run('--add', c.file); assert.equal(inside(r.file).part.you.prompts, 50);
});
test('tips and facts', () => {
  const f = path.join(tmp, 'tips.json'); fs.writeFileSync(f, JSON.stringify(['You </script> said please 25 times.', 'Two', 'Three', 'Four'])); const r = run('--tips', f); assert.equal(inside(r.file).tips.length, 4); assert.equal((fs.readFileSync(r.file, 'utf8').match(/<\/script>/g) || []).length, 3);
  const d = run('--facts'); assert.equal(JSON.parse(d.stdout).please, 25); assert.ok(!/SECRETWORD|secretproject/.test(d.stdout));
});
test('a year with nothing in it says so', () => { const r = spawnSync(process.execPath, [path.join(root, 'cli/retro-prompt.mjs'), '--year', '2024', '--out', out, '--no-open'], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: path.join(home, '.claude'), APPDATA: path.join(home, 'none') } }); assert.equal(r.status, 2); assert.match(r.stderr, /Nothing from 2024/); });
