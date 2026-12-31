// Finds Claude's files on this computer and hands them to the counter. Read-only.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

export const inflate = raw => new Uint8Array(zlib.inflateRawSync(raw, { maxOutputLength: 2 ** 32 }));

export function fileAt(p, size = fs.statSync(p).size) {
  return {
    path: p, size,
    bytes: async () => new Uint8Array(fs.readFileSync(p)),
    async *chunks() {
      const fd = fs.openSync(p, 'r');
      try { for (let at = 0; ;) { const b = Buffer.allocUnsafe(1 << 22), n = fs.readSync(fd, b, 0, b.length, at); if (n <= 0) break; at += n; yield b.subarray(0, n); } } finally { fs.closeSync(fd); }
    },
  };
}
export function walk(dir, keep, out = [], depth = 12) {
  let list; try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of list) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (depth > 0 && e.name !== 'node_modules') walk(p, keep, out, depth - 1); }
    else if (e.isFile() && keep(p, e.name)) { try { const s = fs.statSync(p); if (s.size) out.push([p, s]); } catch { /* gone */ } }
  }
  return out;
}
// Claude Code's own folder, plus Cowork's if there is one.
export function claudeFiles(year, { home = os.homedir(), cowork = true } = {}) {
  const roots = [process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude')];
  const app = process.platform === 'win32' ? path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'Claude') : process.platform === 'darwin' ? path.join(home, 'Library', 'Application Support', 'Claude') : path.join(home, '.config', 'Claude');
  const fresh = s => new Date(s.mtimeMs).getFullYear() >= year, out = [];
  for (const [p, s] of walk(path.join(roots[0], 'projects'), (_, n) => n.endsWith('.jsonl') && n !== 'journal.jsonl')) if (fresh(s)) out.push(fileAt(p, s.size));
  for (const n of ['history.jsonl', 'stats-cache.json']) { const p = path.join(roots[0], n); if (fs.existsSync(p)) out.push(fileAt(p)); }
  if (cowork) for (const [p, s] of walk(path.join(app, 'local-agent-mode-sessions'), (_, n) => n.endsWith('.jsonl') && n !== 'journal.jsonl')) if (fresh(s)) out.push(fileAt(p, s.size));
  return out;
}
// An export as it was saved: the manifest, one zip, or the folder with the zips.
export function exportFiles(where) {
  const p = path.resolve(where), s = fs.statSync(p), dir = s.isDirectory() ? p : path.dirname(p);
  const parts = d => fs.readdirSync(d).filter(n => /^(conversations|projects|frames)-\d+\.zip$/i.test(n)).map(n => fileAt(path.join(d, n)));
  if (s.isDirectory()) {
    const zips = parts(p); if (zips.some(z => /conversations-/i.test(z.path))) return zips;
    const old = fs.readdirSync(p).filter(n => /^data-.*\.zip$/i.test(n)).map(n => fileAt(path.join(p, n)));
    if (old.length) return old.sort((a, b) => fs.statSync(b.path).mtimeMs - fs.statSync(a.path).mtimeMs).slice(0, 1);
    return walk(p, q => /(conversations|projects|artifacts)\.json$/i.test(q) || /[\\/]projects[\\/][^\\/]+\.json$/i.test(q), [], 3).map(([q, st]) => fileAt(q, st.size));
  }
  return /^(manifest-|conversations-\d+\.zip|projects-\d+\.zip|frames-\d+\.zip)/i.test(path.basename(p)) && parts(dir).length ? parts(dir) : [fileAt(p)];
}
