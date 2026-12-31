// In Retro-Prompt: counts a year of Claude use. Runs in a browser worker and in Node. It only reads, and it sends nothing.
//
// Built on the counting code of claude-wrapped by Nate Herk (MIT licence, see NOTICE.md).
// The reader for the newer claude.ai export follows pull request #8 there, by Fares KHIARY.

const MIN = 60e3, DAY = 864e5;
export const GAP = 10 * MIN; // a pause longer than this doesn't count as time spent
export const PRICES_DATE = '2026-12-24';
export const KIND = 'in-retro-prompt';

const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const hits = (s, re) => (s.match(re) || []).length;
// Exports write times with six decimals. Three is what every browser is sure to read.
const when = s => Date.parse(String(s || '').replace(/(\.\d{3})\d+/, '$1'));

// ---------------------------------------------------------------- models and prices
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export function modelInfo(id) {
  const s = String(id).replace(/^.*?claude-/, '').replace(/-\d{8}.*$/, '').replace(/\[.*$/, '');
  let m = s.match(/^(opus|sonnet|haiku|fable|mythos)-(\d+)(?:-(\d{1,2}))?(?!\d)/);
  if (!m) { const o = s.match(/^(\d+)(?:-(\d))?-(opus|sonnet|haiku)/); if (o) m = [0, o[3], o[1], o[2]]; }
  if (!m) return { family: 'other', ver: 0, name: String(id) };
  return { family: m[1], ver: Number(m[2] + '.' + (m[3] || 0)), name: `${cap(m[1])} ${m[2]}${m[3] ? '.' + m[3] : ''}` };
}
// US$ per million tokens: input, output, cache read, 5-minute cache write, 1-hour cache write.
// From https://platform.claude.com/docs/en/about-claude/pricing on PRICES_DATE.
export function priceOf({ family, ver }, promptTokens = 0) {
  switch (family) {
    case 'fable': case 'mythos': return ver >= 5.2 ? [8, 40, 0.2, 10, 16] : ver >= 5.1 ? [10, 50, 0.25, 12.5, 20] : [10, 50, 1, 12.5, 20];
    case 'opus': return ver >= 5.5 ? [4, 20, 0.2, 5, 8] : ver >= 4.5 ? [5, 25, 0.5, 6.25, 10] : [15, 75, 1.5, 18.75, 30];
    case 'sonnet': return ver >= 5.5 ? [2, 10, 0.1, 2.5, 4] : ver >= 5 ? [2, 10, 0.2, 2.5, 4] : [3, 15, 0.3, 3.75, 6];
    case 'haiku': return ver >= 5.5 ? (promptTokens > 1e5 ? [0.5, 2.5, 0.05, 0.625, 1] : [0.1, 0.5, 0.01, 0.125, 0.2])
      : ver >= 4.5 ? [1, 5, 0.1, 1.25, 2] : ver >= 3.5 ? [0.8, 4, 0.08, 1, 1.6] : [0.25, 1.25, 0.03, 0.3, 0.5];
    default: return null;
  }
}
export function costOf(id, u = {}) {
  const info = modelInfo(id), inp = u.input_tokens || 0, out = u.output_tokens || 0, read = u.cache_read_input_tokens || 0, write = u.cache_creation_input_tokens || 0;
  const h1 = Math.min(write, u.cache_creation?.ephemeral_1h_input_tokens || 0), m5 = write - h1;
  const p = priceOf(info, inp + read + write);
  const k = (u.speed === 'fast' ? 2 : 1) * (u.inference_geo === 'us' && info.ver >= 4.6 ? 1.1 : 1);
  const usd = p ? k * (inp * p[0] + out * p[1] + read * p[2] + m5 * p[3] + h1 * p[4]) / 1e6 + (u.server_tool_use?.web_search_requests || 0) * 0.01 : 0;
  return { name: info.name, known: !!p, usd, out, read, tokens: inp + out + read + write };
}

// ---------------------------------------------------------------- text
export function words(s) {
  let n = 0, inside = false;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i), gap = c === 32 || c === 10 || c === 9 || c === 13 || c === 160;
    if (!gap && !inside) { n++; inside = true; } else if (gap) inside = false;
  }
  return n;
}
// Blocks the app adds around a message, and text the person pasted. Neither was typed.
const ADDED = /<(system-reminder|pasted_content|artifact-view-context|artifact-content-authored-by-others|attached_files?|documents?|ide_[a-z_]+|local-command-[a-z]+|user-memory-input|selection|file)\b[^>]*>[\s\S]*?<\/\1>/g;
export function typedText(s) {
  return s.replace(ADDED, ' ').replace(/\[(Pasted text|Image|Screenshot) ?#?\d*[^\]]{0,40}\]/g, ' ').trim();
}

const OPENERS = new Set(('can could would will should you i we let lets please pls make do does did is are was what whats how hows why when where which who show tell give help fix check add change create write find look go keep try use also now ok okay so and but or the a an this that it its these those there here me my your our to in on for with of be have has had want need like think just still more again first next then one two all not no yes yeah hey hi hello thanks sorry update remove put get take see read run open explain build start continue instead actually maybe if from at as up out').split(' '));
const SHORT = new Set(('yes|yeah|yep|yup|ok|okay|sure|go|go ahead|do it|continue|keep going|next|no|nope|thanks|thank you|perfect|great|nice|cool|good|looks good|sounds good|yes please|ok thanks|try again|again|done|both|stop|proceed').split('|'));

// Broad topics only. Anything that looks like health, money, relationships, job hunting, politics, religion or law goes to "Everything else".
const TOPICS = [
  ['Code and apps', /\b(code|coding|apps?|website|web ?page|bugs?|errors?|function|script|python|javascript|typescript|html|css|react|api|repo|git|github|deploy|server|database|sql|terminal|install|build|plugin|extension|software|debug)\b/g],
  ['Writing', /\b(write|rewrite|draft|essay|e-?mail|letter|paragraph|sentence|wording|tone|grammar|proofread|blog|post|caption|speech|story|poem|headline|bio)\b/g],
  ['School', /\b(class|course|assignment|homework|exam|quiz|midterm|professor|prof|lecture|textbook|study|syllabus|thesis|citations?|apa|mba|university|college|school|flashcards?)\b/g],
  ['Work', /\b(meeting|client|manager|project|team|proposal|strategy|business|company|marketing|sales|customers?|stakeholders?|presentation|slides?|deck|agenda|report|kpi|roadmap|pitch)\b/g],
  ['Data and numbers', /\b(data|dataset|csv|excel|spreadsheet|sheet|chart|graph|analy[sz]e|analysis|average|percent|statistics|regression|forecast|calculate|formula|numbers)\b/g],
  ['Looking things up', /\b(research|explain|what is|what are|how does|how do|compare|difference between|summari[sz]e|summary|learn|history of|meaning|definition|sources?)\b/g],
  ['Shopping', /\b(buy|prices?|cheap|cheaper|cheapest|deals?|store|amazon|costco|order|reviews?|worth it|brand|discount|coupon|shipping)\b/g],
  ['Food', /\b(recipes?|cook|cooking|bake|baking|dinner|lunch|breakfast|restaurants?|meal|ingredients?|coffee|oven|sauce)\b/g],
  ['Travel', /\b(travel|trip|flights?|hotels?|airport|itinerary|visa|passport|airbnb|vacation|luggage)\b/g],
  ['Home and gadgets', /\b(phone|laptop|wi-?fi|router|windows|iphone|android|printer|monitor|battery|light ?bulbs?|furniture|apartment|cleaning|garden|plants?|repair|diy|microwave|keyboard|headphones?)\b/g],
  ['Pictures and design', /\b(design|logo|images?|pictures?|photos?|poster|icon|colou?rs?|font|figma|canva|illustration|drawing|3d|blender|render|thumbnail|layout)\b/g],
  ['Music and video', /\b(songs?|music|lyrics|playlist|guitar|piano|karaoke|videos?|movies?|film|youtube|tiktok|podcast|animation)\b/g],
  ['Games', /\b(games?|gaming|level|boss|quest|minecraft|steam|nintendo|playstation|xbox|trivia|puzzle|chess)\b/g],
  ['Plans', /\b(plans?|planning|schedule|calendar|to-?do|checklist|organi[sz]e|remind|reminder|weekend|party|gift|birthday|events?|packing)\b/g],
];
const SENSITIVE = /\b(doctor|diagnos\w*|symptoms?|medications?|medicine|pain|surgery|therap\w+|anxiety|depress\w*|pregnan\w*|hospital|disease|illness|cancer|weight loss|mental health|debt|loans?|mortgage|salary|tax|taxes|bank|budget|invest\w*|stocks?|insurance|divorce|breakup|boyfriend|girlfriend|husband|wife|dating|relationship|sex\w*|resume|résumé|cover letter|job (?:interview|application|search|offer)|linkedin|layoffs?|election|vot(?:e|ing)|politic\w*|religio\w*|church|mosque|lawyer|lawsuit|immigration|police)\b/g;
export const OTHER = 'Everything else';
export function topicOf(text) {
  const t = text.toLowerCase(); let best = 0, name = OTHER;
  for (const [n, re] of TOPICS) { const k = new Set(t.match(re) || []).size; if (k > best) { best = k; name = n; } }
  const s = new Set(t.match(SENSITIVE) || []).size;
  return s >= 2 || (s && s >= best) ? OTHER : name;
}

const LANGS = {
  ts: 'TypeScript', tsx: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript', py: 'Python', ipynb: 'Python', rb: 'Ruby', go: 'Go', rs: 'Rust',
  java: 'Java', kt: 'Kotlin', swift: 'Swift', c: 'C', h: 'C', cpp: 'C++', cc: 'C++', hpp: 'C++', cs: 'C#', php: 'PHP', scala: 'Scala', dart: 'Dart', lua: 'Lua', r: 'R', jl: 'Julia',
  ex: 'Elixir', exs: 'Elixir', sol: 'Solidity', zig: 'Zig', vue: 'Vue', svelte: 'Svelte', gd: 'GDScript', html: 'HTML', htm: 'HTML', css: 'CSS', scss: 'CSS', less: 'CSS', md: 'Markdown', mdx: 'Markdown',
  txt: 'Plain text', json: 'JSON', yaml: 'YAML', yml: 'YAML', toml: 'TOML', xml: 'XML', csv: 'CSV', sql: 'SQL', sh: 'Shell', bash: 'Shell', zsh: 'Shell', ps1: 'PowerShell', bat: 'Batch', svg: 'SVG', tf: 'Terraform',
};

// ---------------------------------------------------------------- the year, as numbers that can be added up
export function blank(year) {
  return {
    kind: KIND, v: 1, year,
    src: { chat: null, code: null },              // first and last day seen, per source
    days: {},                                     // day of the year (0 = Jan 1) -> { p prompts, w words from Claude, t tokens, u US$ }
    hours: Array(24).fill(0), dow: Array(7).fill(0),
    mins: [],                                     // minutes the person was there: [start, length, start, length, ...]
    you: { prompts: 0, chat: 0, code: 0, words: 0, typed: 0, please: 0, thanks: 0, sorry: 0, caps: 0, questions: 0, wow: 0, short: 0, shorts: {}, open2: {}, open3: {}, night: 0, weekend: 0, longest: 0, latest: null },
    claude: { replies: 0, words: 0, right: 0, great: 0, sorry: 0, dashes: 0, emoji: 0, thinkMs: 0, workMs: 0 },
    chat: { chats: 0, messages: 0, files: 0, searches: 0, projects: 0, longest: 0, estTokens: 0, estUsd: 0 },
    code: {
      sessions: 0, files: 0, lines: 0, tools: {}, langs: {}, models: {}, tokens: 0, reread: 0, usd: 0, searches: 0, fetches: 0, commands: 0, commits: 0,
      errors: 0, esc: 0, compact: 0, helpers: { n: 0, tokens: 0, usd: 0 }, scripted: { runs: 0, tokens: 0, usd: 0 }, shift: null, logDays: 0, unpriced: 0,
    },
    pages: { made: 0, views: 0, people: 0 },
    topics: {}, first: null,
    priv: { first: null, swears: 0, projects: {}, skills: {}, longestChat: null, topPage: null },
  };
}

const dec = new TextDecoder();
const HEAD = [...'{"type":"'].map(c => c.charCodeAt(0));
const base = p => String(p).split(/[\\/]/).filter(Boolean).pop() || '';
function projectName(cwd) {
  if (!cwd) return null;
  return base(cwd.split(/[\\/]\.claude[\\/]worktrees[\\/]/)[0]).replace(/[-_][0-9a-f]{6,}$/i, '') || null; // a worktree counts for its project
}

export class Counter {
  constructor(year) {
    this.year = year; this.part = blank(year); this.y0 = Date.UTC(year, 0, 1);
    this.there = new Uint8Array(367 * 1440);
    this.seen = new Set(); this.usage = new Map(); this.touched = new Set(); this.pages = new Set(); this.convs = new Set();
    this.codeDays = new Set(); this.F = null; this.carry = null;
  }
  at(ts) {
    const d = new Date(ts);
    if (d.getFullYear() !== this.year) return null;
    const i = Math.round((Date.UTC(this.year, d.getMonth(), d.getDate()) - this.y0) / DAY);
    return { i, h: d.getHours(), mi: d.getMinutes(), w: d.getDay(), m: i * 1440 + d.getHours() * 60 + d.getMinutes() };
  }
  day(i) { return (this.part.days[i] ||= { p: 0, w: 0, t: 0, u: 0 }); }
  span(src, i) { const s = (this.part.src[src] ||= { from: i, to: i }); if (i < s.from) s.from = i; if (i > s.to) s.to = i; }
  mark(from, to) {
    const b = this.at(to); if (!b) return;
    const a = this.at(from), s = a ? Math.min(a.m, b.m) : 0;
    for (let i = s; i <= b.m; i++) this.there[i] = 1;
  }

  // One message the person typed.
  prompt(ts, text, where, project) {
    const p = this.at(ts); if (!p) return;
    const P = this.part, Y = P.you, low = text.toLowerCase().replace(/’/g, "'"), n = words(text);
    this.day(p.i).p++; this.span(where, p.i); P.hours[p.h]++; P.dow[p.w]++;
    Y.prompts++; Y[where]++; Y.words += n; Y.typed += Math.min(n, 300); if (n > Y.longest) Y.longest = n;
    Y.please += hits(low, /\b(please|pls|plz)\b/g); Y.thanks += hits(low, /\b(thank you|thanks|thx|ty)\b/g); Y.sorry += hits(low, /\b(sorry|my bad|apologies)\b/g);
    P.priv.swears += hits(low, /\b(wtf|ffs|fuck\w*|shit\w*|damn\w*|goddamn|crap)\b/g);
    if (/\b(wow|amazing|incredible|perfect|beautiful|love it|nailed it|awesome)\b/.test(low)) Y.wow++;
    if (text.includes('?')) Y.questions++;
    const letters = text.replace(/[^A-Za-z]/g, '');
    if (letters.length >= 12 && hits(letters, /[A-Z]/g) / letters.length > 0.75) Y.caps++;
    const clean = low.replace(/[^a-z' ]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (SHORT.has(clean)) { Y.short++; inc(Y.shorts, clean); }
    const first = clean.replace(/'/g, '').split(' ').slice(0, 3);
    if (n >= 4 && first.length === 3 && OPENERS.has(first[0]) && OPENERS.has(first[1])) {
      inc(Y.open2, first.slice(0, 2).join(' ')); if (OPENERS.has(first[2])) inc(Y.open3, first.join(' '));
    }
    if (p.h < 5) { const m = p.h * 60 + p.mi; Y.night++; if (!Y.latest || m > Y.latest.m) Y.latest = { m, i: p.i }; } else if (p.h >= 22) Y.night++;
    if (p.w === 0 || p.w === 6) Y.weekend++;
    if (!P.first || ts < P.first.ts) { P.first = { ts, i: p.i, h: p.h, mi: p.mi, where }; P.priv.first = { ts, text: text.replace(/\s+/g, ' ').slice(0, 180), project: project || null }; }
  }
  reply(text, i) {
    const C = this.part.claude, n = words(text);
    C.words += n; this.day(i).w += n;
    C.right += hits(text, /\byou['’]re (?:absolutely |completely |totally |quite )?right\b/gi); C.great += hits(text, /\bgreat question\b/gi);
    C.sorry += hits(text, /\b(sorry|apologi[sz]e|apologies)\b/gi); C.dashes += hits(text, /—/g); C.emoji += hits(text, /\p{Extended_Pictographic}/gu);
  }

  // ---------------------------------------------------------------- Claude Code: one transcript at a time, in chunks of bytes
  openFile(path) {
    const p = path.replace(/\\/g, '/');
    this.carry = null;
    this.F = { sub: /\/subagents\//.test(p), cwd: null, entry: null, person: false, auto: 0, prev: 0, work: 0, turn: null, turns: [], prompts: [], replies: 0, errors: 0, esc: 0, compact: 0, kind: 'main' };
  }
  bytes(chunk) {
    let data = chunk;
    if (this.carry) { data = new Uint8Array(this.carry.length + chunk.length); data.set(this.carry); data.set(chunk, this.carry.length); this.carry = null; }
    let start = 0;
    for (;;) {
      const nl = data.indexOf(10, start);
      if (nl < 0) { if (start < data.length) this.carry = data.slice(start); break; }
      if (nl > start) this.line(data.subarray(start, nl));
      start = nl + 1;
    }
  }
  event(ts) {
    const F = this.F, ok = !!this.at(ts);
    if (ok && F.prev && ts > F.prev) { const g = Math.min(ts - F.prev, GAP); F.work += g; if (F.turn) { F.turn.work += g; F.turn.last = ts; } }
    if (ts > F.prev) F.prev = ts;
    return ok;
  }
  line(u8) {
    const F = this.F;
    // Bookkeeping lines start with {"type":"<kind>". They can be huge, so skip them before decoding.
    if (u8.length > 30 && HEAD.every((c, i) => u8[i] === c)) {
      const kind = dec.decode(u8.subarray(9, 26));
      if (kind.startsWith('frame-link"')) { try { const o = JSON.parse(dec.decode(u8)); if (o.frameUrl && this.at(Date.parse(o.timestamp))) this.pages.add(o.frameUrl); } catch { /* skip */ } return; }
      if (!/^(user|assistant|system)"/.test(kind)) return;
    }
    const s = dec.decode(u8);
    if (s.includes('"tool_result"') && !s.includes('"type":"assistant"')) { // only its time and whether it failed matter
      const k = s.lastIndexOf('"timestamp":"'), ts = k < 0 ? NaN : Date.parse(s.slice(k + 13, k + 37));
      if (ts && this.event(ts) && s.includes('"is_error":true')) F.errors++;
      return;
    }
    let o; try { o = JSON.parse(s); } catch { return; }
    if (!o || (o.type !== 'user' && o.type !== 'assistant' && o.type !== 'system')) return;
    const ts = when(o.timestamp || o._audit_timestamp); if (!ts) return;
    // A resumed or copied session repeats its records. A reply can also be written again with its final figures: take those, not its words.
    const again = !!o.uuid && this.seen.has(o.uuid); if (o.uuid) this.seen.add(o.uuid);
    if (again && o.type !== 'assistant') return;
    if (!F.cwd && o.cwd) F.cwd = o.cwd;
    if (!F.entry && o.entrypoint) F.entry = o.entrypoint;
    if (!this.event(ts)) return;
    const p = this.at(ts);
    if (o.type === 'system') { if (o.subtype === 'compact_boundary') F.compact++; return; }
    if (o.type === 'assistant') return this.assistant(o, p, again);
    this.user(o, ts);
  }
  assistant(o, p, again) {
    const F = this.F, K = this.part.code, m = o.message || {};
    if (!m.model || m.model === '<synthetic>') return;
    // One reply is spread over several lines, and the first can hold unfinished figures. Keep the highest of each; finish() works out the cost.
    const id = m.id || o.uuid, u = m.usage || {}, had = this.usage.get(id), U = had || { m: m.model, i: p.i, f: F, inp: 0, out: 0, read: 0, write: 0, h1: 0, ws: 0, speed: null, geo: null };
    if (!had) {
      this.usage.set(id, U); F.replies++; this.codeDays.add(p.i); this.span('code', p.i);
      if (!F.sub) { this.part.claude.replies++; (K.models[modelInfo(m.model).name] ||= { replies: 0, tokens: 0, usd: 0 }).replies++; }
    }
    for (const [k, v] of [['inp', u.input_tokens], ['out', u.output_tokens], ['read', u.cache_read_input_tokens], ['write', u.cache_creation_input_tokens], ['h1', u.cache_creation?.ephemeral_1h_input_tokens], ['ws', u.server_tool_use?.web_search_requests]]) if (v > U[k]) U[k] = v;
    if (u.speed) U.speed = u.speed; if (u.inference_geo) U.geo = u.inference_geo;
    if (again) return;
    for (const b of Array.isArray(m.content) ? m.content : []) {
      if (b?.type === 'text' && typeof b.text === 'string') { if (!F.sub) this.reply(b.text, p.i); }
      else if (b?.type === 'tool_use') this.tool(b.name || 'unknown', b.input || {});
    }
  }
  tool(name, input) {
    const K = this.part.code;
    if (name.startsWith('mcp__')) { inc(K.tools, 'Connectors'); return; }
    inc(K.tools, name);
    if (name === 'Skill' && input.skill) inc(this.part.priv.skills, String(input.skill).replace(/^\//, ''));
    if (name === 'WebFetch') K.fetches++;
    if (name === 'WebSearch') K.searches++;
    if ((name === 'Bash' || name === 'PowerShell') && typeof input.command === 'string') { K.commands++; if (/\bgit\b[^\n]*\bcommit\b/.test(input.command)) K.commits++; }
    const file = input.file_path || input.notebook_path;
    if (typeof file === 'string' && /^(Edit|Write|MultiEdit|NotebookEdit|Read)$/.test(name)) {
      const b = base(file).toLowerCase(), lang = LANGS[b.includes('.') ? b.split('.').pop() : ''];
      if (name !== 'Read') { if (lang) inc(K.langs, lang); this.touched.add(file.toLowerCase()); }
    }
    if (name === 'Write' && typeof input.content === 'string') K.lines += input.content.split('\n').length;
    if (name === 'Edit' && typeof input.new_string === 'string') K.lines += input.new_string.split('\n').length;
  }
  user(o, ts) {
    const F = this.F;
    if (F.sub || o.isMeta || o.isCompactSummary || o.isVisibleInTranscriptOnly) return;
    const who = o.origin && typeof o.origin === 'object' ? o.origin.kind : null;
    if (who && who !== 'human') { F.auto++; return; } // a notification, a helper's report, another session
    const c = o.message?.content; let t = null;
    if (typeof c === 'string') t = c;
    else if (Array.isArray(c)) { if (c.some(b => b?.type === 'tool_result')) return; t = c.filter(b => b?.type === 'text' && typeof b.text === 'string').map(b => b.text).join('\n'); }
    if (!t) return;
    t = t.trim();
    if (t.startsWith('[Request interrupted by user')) { F.esc++; return; }
    const cmd = /<command-name>\s*(\/?[^<\s]+)\s*<\/command-name>/.exec(t);
    if (cmd) { const a = /<command-args>([\s\S]*?)<\/command-args>/.exec(t); t = (a && a[1].trim()) || '/' + cmd[1].replace(/^\//, ''); }
    else t = typedText(t);
    if (!t || /^(<[a-z][\w-]*[ >]|Caveat:|This session is being continued)/.test(t)) return;
    if (who === 'human' || o.clientPlatform) F.person = true;
    F.turn = { from: ts, last: ts, work: 0 }; F.turns.push(F.turn); F.prompts.push([ts, t]);
  }
  closeFile() {
    if (this.carry) { this.line(this.carry); this.carry = null; }
    const F = this.F, P = this.part, K = P.code; this.F = null;
    P.claude.workMs += F.work; K.errors += F.errors;
    const { prompts, turns } = F; F.prompts = F.turns = F.turn = null; // the texts aren't needed after this
    if (F.sub) { F.kind = 'helper'; if (F.replies) K.helpers.n++; return; }
    if (!F.replies && !prompts.length) return;
    const scripted = !prompts.length || (/^sdk/.test(F.entry || '') && !F.person);
    K.compact += F.compact;
    if (scripted) { F.kind = 'script'; if (F.replies) K.scripted.runs++; return; }
    K.sessions++; K.esc += F.esc;
    const project = projectName(F.cwd);
    for (const [ts, t] of prompts) this.prompt(ts, t, 'code', project);
    for (const T of turns) {
      this.mark(T.from - MIN, Math.min(T.from + GAP, Math.max(T.last, T.from)));
      if (!K.shift || T.work > K.shift.ms) K.shift = { ms: T.work, i: this.at(T.from)?.i ?? 0 };
    }
    inc(P.topics, topicOf(prompts.slice(0, 8).map(x => x[1].slice(0, 1500)).join(' ')), prompts.length);
    if (project) { const q = (P.priv.projects[project] ||= { prompts: 0, ms: 0 }); q.prompts += prompts.length; q.ms += F.work; }
  }
  // The prompt log and the /stats file reach further back than the transcripts. Use them only for days without any.
  history(text) {
    const extra = new Set();
    for (const l of text.split('\n')) {
      let o; try { o = JSON.parse(l); } catch { continue; }
      const ts = Number(o?.timestamp), p = ts && this.at(ts), t = typedText(String(o?.display || ''));
      if (!p || !t || this.codeDays.has(p.i)) continue;
      extra.add(p.i); this.prompt(ts, t, 'code', projectName(o.project)); this.mark(ts - MIN, ts);
    }
    this.part.code.logDays += extra.size; for (const i of extra) this.codeDays.add(i);
  }
  stats(o) {
    for (const a of o?.dailyActivity || []) {
      const p = a?.date && this.at(new Date(a.date + 'T12:00:00').getTime());
      if (p && !this.codeDays.has(p.i) && a.messageCount) { this.day(p.i).s = 1; this.part.code.logDays++; this.codeDays.add(p.i); }
    }
  }

  // ---------------------------------------------------------------- claude.ai chats
  conversation(conv) {
    if (!conv || typeof conv !== 'object' || (conv.uuid && this.convs.has(conv.uuid))) return;
    if (conv.uuid) this.convs.add(conv.uuid);
    const P = this.part, C = P.chat, raw = conv.chat_messages || conv.messages;
    const msgs = (Array.isArray(raw) ? raw : []).map(m => [when(m?.created_at || m?.timestamp || conv.created_at), m]).filter(x => x[0]).sort((a, b) => a[0] - b[0]);
    let context = 0, prev = 0, n = 0; const mine = [];
    for (const [ts, m] of msgs) {
      const blocks = Array.isArray(m.content) ? m.content : [], me = /^(human|user)$/i.test(m.sender || m.role || '');
      const said = blocks.filter(b => b?.type === 'text' && typeof b.text === 'string').map(b => b.text).join('\n') || (typeof m.text === 'string' ? m.text : typeof m.content === 'string' ? m.content : '');
      let size = said.length, p = this.at(ts);
      if (p) {
        n++; C.messages++; this.mark(prev && ts - prev <= GAP ? prev : ts, ts);
        if (me) { const t = typedText(said); C.files += (m.attachments?.length || 0) + (m.files?.length || 0); if (t) { this.prompt(ts, t, 'chat', null); mine.push(t); } }
        else {
          P.claude.replies++; this.day(p.i); this.span('chat', p.i); if (said) this.reply(said, p.i);
          let think = 0;
          for (const b of blocks) {
            if (b?.type === 'thinking') { think += (b.thinking || '').length; const a = when(b.start_timestamp), z = when(b.stop_timestamp); if (z > a && z - a < 36e5) P.claude.thinkMs += z - a; }
            else if (b?.type === 'tool_use') { if (/web_search/i.test(b.name || '')) C.searches++; size += JSON.stringify(b.input || {}).length; }
          }
          // The export has no token counts. About 4 characters a token, the whole chat re-read for each reply, Sonnet prices.
          const inT = context / 4, outT = (size + think) / 4;
          C.estTokens += inT + outT; const u = (inT * 2 + outT * 10) / 1e6; C.estUsd += u;
        }
      }
      for (const a of m.attachments || []) size += (a?.extracted_content || '').length;
      context += size; prev = ts;
    }
    if (!mine.length) return;
    C.chats++; if (n > C.longest) { C.longest = n; P.priv.longestChat = String(conv.name || '').trim().slice(0, 80) || null; }
    inc(P.topics, topicOf(String(conv.name || '') + ' ' + mine.slice(0, 6).map(t => t.slice(0, 1500)).join(' ')), mine.length);
  }
  project(p) { if (p && !p.is_starter_project && this.at(when(p.created_at))) this.part.chat.projects++; }
  page(a) {
    if (!a || !this.at(when(a.created_at))) return;
    const G = this.part.pages, v = Number(a.view_count) || 0;
    G.made++; G.views += v; G.people += Number(a.unique_viewer_count) || 0; this.pagesFromExport = true;
    if (!this.part.priv.topPage || v > this.part.priv.topPage.views) this.part.priv.topPage = { title: String(a.title || '').slice(0, 80), views: v };
  }

  finish() {
    const P = this.part, K = P.code, out = [];
    for (const U of this.usage.values()) {
      const c = costOf(U.m, { input_tokens: U.inp, output_tokens: U.out, cache_read_input_tokens: U.read, cache_creation_input_tokens: U.write, cache_creation: { ephemeral_1h_input_tokens: U.h1 }, speed: U.speed, inference_geo: U.geo, server_tool_use: { web_search_requests: U.ws } });
      const M = (K.models[c.name] ||= { replies: 0, tokens: 0, usd: 0 }), D = this.day(U.i), who = U.f.kind === 'helper' ? K.helpers : U.f.kind === 'script' ? K.scripted : null;
      for (const o of [M, K, ...(who ? [who] : [])]) { o.tokens += c.tokens; o.usd += c.usd; }
      D.t += c.tokens; D.u += c.usd; K.reread += c.read; K.searches += U.ws; if (!c.known) K.unpriced += c.tokens;
    }
    this.usage.clear();
    for (let i = 0; i < this.there.length; i++) if (this.there[i]) { let j = i; while (j < this.there.length && this.there[j]) j++; out.push(i, j - i); i = j; }
    P.mins = out; P.code.files = this.touched.size; P.claude.workMs = Math.round(P.claude.workMs);
    if (!this.pagesFromExport) P.pages.made = this.pages.size;
    return P;
  }
}

// Adds up the same year from several places, such as two computers.
export function merge(parts) {
  const out = blank(parts[0].year), there = new Uint8Array(367 * 1440);
  const add = (a, b) => { for (const [k, v] of Object.entries(b)) { if (typeof v === 'number') a[k] = (a[k] || 0) + v; else if (v && typeof v === 'object' && !Array.isArray(v)) add((a[k] ||= {}), v); } };
  for (const p of parts) {
    if (p.kind !== KIND || p.year !== out.year) continue;
    for (let k = 0; k < p.mins.length; k += 2) there.fill(1, p.mins[k], p.mins[k] + p.mins[k + 1]);
    p.hours.forEach((n, i) => { out.hours[i] += n; }); p.dow.forEach((n, i) => { out.dow[i] += n; });
    for (const s of ['chat', 'code']) if (p.src[s]) out.src[s] = out.src[s] ? { from: Math.min(out.src[s].from, p.src[s].from), to: Math.max(out.src[s].to, p.src[s].to) } : { ...p.src[s] };
    const { latest, longest, ...you } = p.you, { longest: longChat, ...chat } = p.chat, { shift, ...code } = p.code, { first: pf, longestChat, topPage, ...priv } = p.priv || {};
    add(out.days, p.days); add(out.you, you); add(out.claude, p.claude); add(out.chat, chat); add(out.code, code); add(out.pages, p.pages); add(out.topics, p.topics); add(out.priv, priv);
    if (longest > out.you.longest) out.you.longest = longest;
    if (latest && (!out.you.latest || latest.m > out.you.latest.m)) out.you.latest = latest;
    if (longChat > out.chat.longest) { out.chat.longest = longChat; out.priv.longestChat = longestChat || null; }
    if (shift && (!out.code.shift || shift.ms > out.code.shift.ms)) out.code.shift = shift;
    if (topPage && (!out.priv.topPage || topPage.views > out.priv.topPage.views)) out.priv.topPage = topPage;
    if (p.first && (!out.first || p.first.ts < out.first.ts)) { out.first = p.first; out.priv.first = pf || null; }
  }
  for (let i = 0; i < there.length; i++) if (there[i]) { let j = i; while (j < there.length && there[j]) j++; out.mins.push(i, j - i); i = j; }
  return out;
}
// What may leave this computer: counts only. No prompt, title, project or skill name.
export function countsOnly(part) { const { priv, ...rest } = part; return { ...rest, priv: { first: null, swears: 0, projects: {}, skills: {}, longestChat: null, topPage: null } }; }
