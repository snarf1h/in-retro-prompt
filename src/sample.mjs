// A made-up year for a made-up person called Sam. Same shape as real counts, so the slides can't tell.
import { blank } from './engine.mjs';

export function sample(year = 2026) {
  const Y = blank(year), rnd = (a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(1995);
  const busy = [.35, .42, .6, .55, .5, .42, .35, .4, .68, .72, .75, .6], n = [];
  for (let i = 0; i < 365; i++) {
    const d = new Date(year, 0, 1 + i), w = d.getDay(), m = d.getMonth();
    n.push(rnd() < busy[m] * (w % 6 ? 1.12 : .7) ? 2 + Math.floor(rnd() ** 2 * 62 * (.6 + m / 14)) : 0);
  }
  for (let i = 60; i <= 82; i++) n[i] ||= 5 + Math.floor(rnd() * 20);
  n[59] = n[83] = 0;
  for (let i = 0, run = 0; i < 365; i++) { if (i >= 60 && i <= 82) { run = 0; continue; } run = n[i] ? run + 1 : 0; if (run > 14) { n[i] = 0; run = 0; } }
  const at = [2, 1, 1, 0, 0, 0, 1, 4, 14, 22, 26, 22, 14, 18, 24, 26, 22, 18, 16, 24, 34, 42, 46, 24], sumAt = at.reduce((a, b) => a + b, 0);
  let total = 0;
  n.forEach((p, i) => {
    if (!p) return; total += p;
    const w = new Date(year, 0, 1 + i).getDay(); Y.dow[w] += p; if (w % 6 === 0) Y.you.weekend += p;
    Y.days[i] = { p, w: p * 340, t: i > 200 ? p * 1600000 : 0, u: i > 200 ? p * 2.04 : 0 };
    const slots = Math.min(7, 1 + Math.floor(p / 7)); for (let k = 0; k < slots; k++) Y.mins.push(i * 1440 + 540 + k * 105, 14 + Math.floor(rnd() * 12));
  });
  at.forEach((v, h) => { Y.hours[h] = Math.round(total * v / sumAt); });
  Y.src = { chat: { from: 2, to: 363 }, code: { from: 201, to: 363 } };
  Object.assign(Y.you, { prompts: total, chat: Math.round(total * .58), code: total - Math.round(total * .58), words: total * 31, typed: total * 27, please: 412, thanks: 187, sorry: 24, caps: 9, questions: Math.round(total * .44), wow: 61, short: Math.round(total * .09),
    shorts: { yes: 214, ok: 88, continue: 41 }, open2: { 'can you': 611, 'what is': 143 }, open3: { 'can you make': 302 }, night: Y.hours[22] + Y.hours[23] + Y.hours.slice(0, 5).reduce((a, b) => a + b, 0), longest: 842, latest: { m: 221, i: 311 } });
  Object.assign(Y.claude, { replies: Math.round(total * 1.9), words: 1984000, right: 64, great: 12, sorry: 131, dashes: 9120, emoji: 1406, thinkMs: 41e6, workMs: 9.4e8 });
  Object.assign(Y.chat, { chats: 1204, messages: 7830, files: 318, searches: 402, projects: 14, longest: 164, estTokens: 21e6, estUsd: 61 });
  Object.assign(Y.code, { sessions: 512, files: 1840, lines: 96400, tools: { Read: 9200, Edit: 4100, Bash: 7300, Write: 990 }, langs: { Python: 910, TypeScript: 744, HTML: 388 }, models: { 'Opus 5.5': { replies: 7100, tokens: 5e9, usd: 5100 }, 'Sonnet 5.5': { replies: 2900, tokens: 1.3e9, usd: 840 } },
    tokens: 6310e6, reread: 5870e6, usd: 5940, searches: 388, fetches: 910, commands: 7300, commits: 143, errors: 1310, esc: 96, compact: 37, helpers: { n: 214, tokens: 2.1e9, usd: 1970 }, scripted: { runs: 31, tokens: 9e7, usd: 80 }, shift: { ms: 9660e3, i: 330 } });
  Y.pages = { made: 23, views: 1284, people: 611 };
  Y.topics = { 'Code and apps': total * .31, Writing: total * .2, School: total * .16, Plans: total * .1, Shopping: total * .08, 'Everything else': total * .15 };
  Y.first = { ts: new Date(year, 0, 3, 9, 14).getTime(), i: 2, h: 9, mi: 14, where: 'chat' };
  Y.priv = { first: { ts: Y.first.ts, text: 'can you make me a meal plan that doesn’t involve salad', project: null }, swears: 17, projects: { 'recipe-box': { prompts: 902, ms: 9e7 }, 'garden-planner': { prompts: 411, ms: 4e7 } }, skills: {}, longestChat: 'Sourdough, again', topPage: { title: 'Sam’s Sourdough Tracker', views: 640 } };
  return Y;
}
