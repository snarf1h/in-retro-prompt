// In Retro-Prompt: works out what each file is and feeds it to the counter. Shared by the web page and the command.
//
// A "file" here is { path, size, bytes(): Promise<Uint8Array>, chunks(): async iterator of Uint8Array }.
// The zip reader is adapted from claude-wrapped by Nate Herk (MIT licence, see NOTICE.md).
import { Counter, KIND, merge } from './engine.mjs';

const td = new TextDecoder();
async function inflateWeb(raw) {
  return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}
export function openZip(u8, inflate = inflateWeb) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), n = u8.length;
  let e = -1; for (let i = n - 22; i >= Math.max(0, n - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('not a complete zip file');
  let count = v.getUint16(e + 10, true), at = v.getUint32(e + 16, true);
  if ((at === 0xffffffff || count === 0xffff) && e >= 20 && v.getUint32(e - 20, true) === 0x07064b50) {
    const r = Number(v.getBigUint64(e - 12, true)); count = Number(v.getBigUint64(r + 32, true)); at = Number(v.getBigUint64(r + 48, true));
  }
  const list = new Map();
  for (let i = 0, p = at; i < count && v.getUint32(p, true) === 0x02014b50; i++) {
    let c = v.getUint32(p + 20, true), u = v.getUint32(p + 24, true), loc = v.getUint32(p + 42, true);
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
    for (let x = p + 46 + nl; x < p + 46 + nl + xl;) {
      const id = v.getUint16(x, true), sz = v.getUint16(x + 2, true); let q = x + 4;
      if (id === 1) {
        if (u === 0xffffffff) { u = Number(v.getBigUint64(q, true)); q += 8; }
        if (c === 0xffffffff) { c = Number(v.getBigUint64(q, true)); q += 8; }
        if (loc === 0xffffffff) loc = Number(v.getBigUint64(q, true));
      }
      x += 4 + sz;
    }
    list.set(td.decode(u8.subarray(p + 46, p + 46 + nl)), { method: v.getUint16(p + 10, true), c, loc });
    p += 46 + nl + xl + cl;
  }
  return {
    names: [...list.keys()],
    async read(name) {
      const f = list.get(name), s = f.loc + 30 + v.getUint16(f.loc + 26, true) + v.getUint16(f.loc + 28, true), raw = u8.subarray(s, s + f.c);
      if (f.method === 0) return raw;
      if (f.method === 8) return inflate(raw);
      throw new Error('a zip format this page can’t open');
    },
  };
}

// The only parts of an export this tool ever opens. Billing, sign-in history, email address and memories stay shut.
const WANTED = /(^|\/)(conversations\.json|projects\.json|projects\/[^/]+\.json|artifacts\/artifacts\.json)$/;
const asList = v => (Array.isArray(v) ? v : Array.isArray(v?.conversations) ? v.conversations : Array.isArray(v?.artifacts) ? v.artifacts : v && typeof v === 'object' ? [v] : []);

export function sortFiles(files) {
  const g = { code: [], history: [], stats: [], zips: [], json: [], ignored: 0 };
  for (const f of files) {
    const p = '/' + f.path.replace(/\\/g, '/'), b = p.split('/').pop();
    if (/\.jsonl$/i.test(b)) {
      if (b === 'history.jsonl') g.history.push(f);
      else if (b === 'journal.jsonl') g.ignored++;
      else if (b === 'audit.jsonl') g.code.push(Object.assign(f, { audit: true }));
      else g.code.push(f);
    } else if (b === 'stats-cache.json') g.stats.push(f);
    else if (/\.zip$/i.test(b)) g.zips.push(f);
    else if (/^(conversations|projects|artifacts)\.json$/i.test(b) || /^manifest-.*\.json$/i.test(b) || /counts.*\.json$/i.test(b)) g.json.push(f);
    else g.ignored++;
  }
  // Cowork keeps an audit log beside a normal transcript. Read the audit log only where there is no transcript.
  const dir = f => f.path.replace(/\\/g, '/').replace(/\/[^/]*$/, '');
  const full = g.code.filter(f => !f.audit).map(dir);
  g.code = g.code.filter(f => !f.audit || !full.some(d => d.startsWith(dir(f) + '/')));
  return g;
}

export async function countFiles(files, year, { inflate, progress = () => {} } = {}) {
  const g = sortFiles(files), c = new Counter(year), extra = [], notes = [];
  const total = [...g.code, ...g.zips, ...g.json, ...g.history].reduce((a, f) => a + f.size, 0) || 1; let done = 0;
  const step = n => { done += n; progress(Math.min(1, done / total)); };
  const feed = (name, value) => {
    if (/conversations\.json$/i.test(name)) { const l = asList(value); for (const x of l) c.conversation(x); if (!l.length) notes.push('The chat file is empty.'); }
    else if (/artifacts\.json$/i.test(name)) for (const x of asList(value)) c.page(x);
    else for (const x of asList(value)) c.project(x);
  };
  const parse = (u8, name) => { try { return JSON.parse(td.decode(u8)); } catch { throw new Error(`${name} couldn’t be read. If it’s very large, use the Claude Code version.`); } };

  for (const f of g.code) {
    c.openFile(f.path);
    try { for await (const u8 of f.chunks()) { c.bytes(u8); step(u8.length); } } catch { notes.push('One Claude Code file couldn’t be read.'); }
    c.closeFile();
  }
  for (const f of g.history) { c.history(td.decode(await f.bytes())); step(f.size); }
  for (const f of g.stats) { try { c.stats(JSON.parse(td.decode(await f.bytes()))); } catch { /* optional file */ } }
  let chats = false;
  for (const f of g.zips) {
    const z = openZip(await f.bytes(), inflate), want = z.names.filter(n => WANTED.test(n));
    if (!want.length) notes.push(`Skipped ${f.path.split(/[\\/]/).pop()}: nothing in it is needed.`);
    for (const n of want) { if (/conversations\.json$/.test(n)) chats = true; feed(n, parse(await z.read(n), n)); }
    step(f.size);
  }
  for (const f of g.json) {
    const name = f.path.split(/[\\/]/).pop(), v = parse(await f.bytes(), name); step(f.size);
    if (v?.kind === KIND) { if (v.year === year) extra.push(v); else notes.push(`${name} is from ${v.year}, so it was left out.`); }
    else if (Array.isArray(v?.data_files)) { if (!chats) notes.push('That’s the list of files. Open the links in it to download the zips, then add those.'); }
    else { if (/^conversations/i.test(name)) chats = true; feed(name, v); }
  }
  const own = c.finish();
  return { part: extra.length ? merge([own, ...extra]) : own, notes: [...new Set(notes)], found: { code: g.code.length, zips: g.zips.length, counts: extra.length } };
}
