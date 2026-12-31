// In Retro-Prompt: turns the counts into the things the slides say. No drawing here, and nothing is looked up online.
import { OTHER, PRICES_DATE, merge } from './engine.mjs';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const SITE = 'snarf1h.github.io/in-retro-prompt';

// Every yardstick, in one place, with where it comes from.
export const YARD = {
  wordsPerPage: 500, pageM: 0.2794, towerM: 553.3,    // US Letter is 27.94 cm long; the CN Tower is 553.3 m
  bytesPerWord: 6, floppy: 1474560,                    // a "1.44 MB" disk
  typeWpm: 40, readWpm: 238,                           // ordinary typing; average silent reading of non-fiction (Brysbaert 2019)
  warAndPeace: 587000, titanicMin: 195,                // depends on the translation; the 1997 film
  modem: 3600, bytesPerToken: 4,                       // 28,800 bits a second
  aol: 2.95, win95: 209.95,                            // US$, 1995: an extra hour on America Online; the full Windows 95 box
  devDay: 13, chatgptWeek: 25,                         // Anthropic, company developers, per active day; ChatGPT in mid-2025: 2.5 billion messages a day, 700 million weekly users
};
// Viberank, "AI coding usage data", https://www.viberank.app/data (CC BY 4.0, read 2026-12-24): US$ a month at API prices, per person.
export const CROWD = { n: 1451, date: 'Dec 24, 2026', cut: [[10, 187], [25, 560], [50, 1667], [75, 4382], [90, 10747], [99, 48528]] };

export const num = n => Math.round(n).toLocaleString('en-US');
export const money = n => n >= 100 ? '$' + num(n) : '$' + n.toFixed(2);
const plural = (n, one, many = one + 's') => `${num(n)} ${Math.round(n) === 1 ? one : many}`;
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
const clock = (h, m) => `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
const hour = h => (h % 24 === 0 ? 'midnight' : h === 12 ? 'noon' : `${h % 12} ${h < 12 ? 'AM' : 'PM'}`);
export function hourSpan(h) {
  const a = hour(h), b = hour((h + 1) % 24);
  return a.slice(-2) === b.slice(-2) && /M$/.test(a) && /M$/.test(b) ? `${h % 12} to ${b}` : `${a} to ${b}`;
}
export function lasting(sec) {
  if (sec < 90) return plural(sec, 'second');
  if (sec < 5400) return plural(sec / 60, 'minute');
  if (sec < 129600) return plural(sec / 3600, 'hour');
  if (sec < 63072000) return plural(sec / 86400, 'day');
  return `${(sec / 31557600).toFixed(1)} years`;
}
const compact = n => n >= 1e9 ? (n / 1e9).toFixed(1).replace('.0', '') + ' billion' : n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + ' million' : num(n);
const times = x => (x >= 10 ? num(x) : x.toFixed(1).replace('.0', ''));

export function placeAmong(x, cut = CROWD.cut) {
  let below;
  if (x <= cut[0][1]) below = cut[0][0] * Math.max(0, x) / cut[0][1];
  else {
    below = cut[cut.length - 1][0];
    for (let k = 1; k < cut.length; k++) if (x <= cut[k][1]) {
      const [p, a] = cut[k - 1], [q, b] = cut[k]; below = p + (q - p) * (Math.log(x) - Math.log(a)) / (Math.log(b) - Math.log(a)); break;
    }
  }
  return Math.min(100, Math.max(1, Math.round(100 - below)));
}

export const TYPES = [
  ['owl', 'Night Owl', 'Your best ideas clock in after 10 PM.'], ['bird', 'Early Bird', 'You had a finished draft before most alarms went off.'],
  ['weekend', 'Weekend Warrior', 'Saturday is a workday if you squint.'], ['sysop', 'Sysop', 'You don’t do the work. You run the people who do the work.'],
  ['webmaster', 'Webmaster', 'If it can be a page, it’s already a page.'], ['speed', 'Speed Dialer', 'Why say many words when “yes” do trick.'],
  ['novel', 'Novelist', 'Your prompts have chapters.'], ['debug', 'Debugger', 'You and the Esc key are on first-name terms.'],
  ['library', 'Librarian', 'Shh. You’re looking something up.'], ['penpal', 'Pen Pal', 'You write back, and you say thank you.'],
  ['regular', 'Regular', 'They start pouring when you walk in.'], ['power', 'Power User', 'You found the command line and never came back.'],
];

export function facts(Y, who = {}, now = new Date()) {
  const name = String(who.name || 'You').trim().slice(0, 18) || 'You', year = Y.year;
  const len = new Date(year, 1, 29).getMonth() === 1 ? 366 : 365;
  const day = i => { const d = new Date(year, 0, 1 + i); return { d, s: `${MON[d.getMonth()]} ${d.getDate()}`, w: WDAY[d.getDay()] }; };
  const range = (a, b) => { const x = day(a), y = day(b); return x.d.getMonth() === y.d.getMonth() ? `${x.s} to ${y.d.getDate()}` : `${x.s} to ${y.s}`; };
  const p = i => Y.days[i]?.p || 0, used = Object.keys(Y.days).map(Number).filter(i => Y.days[i].p || Y.days[i].s).sort((a, b) => a - b);
  const passed = now.getFullYear() > year ? len : Math.max(1, Math.min(len, Math.round((Date.UTC(year, now.getMonth(), now.getDate()) - Date.UTC(year, 0, 1)) / 864e5) + 1));
  const you = Y.you, C = Y.claude, K = Y.code, H = Y.chat, code = K.sessions > 0, chat = H.chats > 0;

  // days
  let run = { n: 0, a: 0, b: 0 }, n = 0, prev = -9, top = used[0] ?? 0;
  for (const i of used) { n = i === prev + 1 ? n + 1 : 1; if (n > run.n) run = { n, a: i - n + 1, b: i }; prev = i; if (p(i) > p(top)) top = i; }
  const levels = Array.from({ length: len }, (_, i) => { const v = p(i); return !v ? (Y.days[i]?.s ? 1 : 0) : i === top ? 4 : v > 24 ? 3 : v > 8 ? 2 : 1; });
  const weeks = Array(53).fill(0), months = Array(12).fill(0);
  for (const i of used) { weeks[Math.floor(i / 7)] += p(i); months[day(i).d.getMonth()] += p(i); }
  const most = a => a.indexOf(Math.max(...a));

  // time
  let minutes = 0; for (let k = 1; k < Y.mins.length; k += 2) minutes += Y.mins[k];
  const hours = minutes / 60, peak = most(Y.hours);

  // words
  const pages = C.words / YARD.wordsPerPage, metres = pages * YARD.pageM, towers = metres / YARD.towerM, floppies = Math.ceil(C.words * YARD.bytesPerWord / YARD.floppy);
  const height = towers >= 0.95 ? `${times(towers)} CN Tower${times(towers) === '1' ? '' : 's'}` : `${num(towers * 100)}% of the CN Tower`;

  // tokens and what they'd cost
  const tokens = K.tokens + H.estTokens, usd = K.usd + H.estUsd, sec = tokens * YARD.bytesPerToken / YARD.modem;

  // topics and habits
  const total = Object.values(Y.topics).reduce((a, b) => a + b, 0);
  const topics = Object.entries(Y.topics).filter(([k]) => k !== OTHER).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => ({ name: k, pct: pct(v, total) })).filter(t => t.pct > 0);
  const best = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0] || null;
  const o2 = best(you.open2), o3 = best(you.open3), opener = (o3 && o2 && o3[1] >= o2[1] * 0.45 ? o3 : o2);
  const quick = best(you.shorts);

  // Claude Code
  const models = Object.entries(K.models).map(([k, v]) => ({ name: k, n: v.replies })).filter(m => m.n).sort((a, b) => b.n - a.n), replies = models.reduce((a, m) => a + m.n, 0);
  const langs = Object.entries(K.langs).sort((a, b) => b[1] - a[1]).slice(0, 3).map(l => l[0]);
  const paid = Object.values(Y.days).filter(d => d.u > 0).length, spanDays = Y.src.code ? Math.max(7, Y.src.code.to - Y.src.code.from + 1) : 0;
  const month = spanDays ? K.usd / spanDays * 30 : 0, perDay = paid ? K.usd / paid : 0;
  const spanChat = Y.src.chat ? Math.max(1, (Y.src.chat.to - Y.src.chat.from + 1) / 7) : 0, week = spanChat ? you.chat / spanChat : 0;
  const rank = code && K.usd > 0 ? { place: placeAmong(month), month, perDay } : null;

  // the type
  const share = (a, b) => (b ? a / b : 0), early = Y.hours.slice(5, 9).reduce((a, b) => a + b, 0), polite = you.please + you.thanks, avg = share(you.words, you.prompts);
  const score = {
    owl: share(you.night, you.prompts) / 0.34, bird: share(early, you.prompts) / 0.24, weekend: share(you.weekend, you.prompts) / 0.48, sysop: share(K.helpers.n, K.sessions) / 4,
    webmaster: Y.pages.made / 40, speed: share(you.short, you.prompts) / 0.22, novel: avg / 110, debug: share(K.esc, you.code) / 0.14, library: share(K.searches + H.searches, you.prompts) / 0.9,
    penpal: share(polite, you.prompts) / 0.42, regular: Math.max(run.n / 75, used.length / 340), power: share(K.commands, you.code) / 30,
  };
  const why = {
    owl: `${pct(you.night, you.prompts)}% of your prompts came between 10 PM and 5 AM.`, bird: `${pct(early, you.prompts)}% of your prompts came between 5 and 9 AM.`, weekend: `${pct(you.weekend, you.prompts)}% of your prompts came on a weekend.`,
    sysop: `You had ${plural(K.helpers.n, 'helper')} working for you.`, webmaster: `You made ${plural(Y.pages.made, 'page')} with Claude.`, speed: `${plural(you.short, 'prompt was', 'prompts were')} three words or fewer.`,
    novel: `Your average prompt was ${plural(avg, 'word')}. The longest was ${num(you.longest)}.`, debug: `You hit Esc ${plural(K.esc, 'time')}.`, library: `Claude ran ${plural(K.searches + H.searches, 'web search', 'web searches')} for you.`,
    penpal: `You said please or thank you ${plural(polite, 'time')}.`, regular: `${used.length} days, ${run.n} of them in a row.`, power: `Claude ran ${plural(K.commands, 'command')} for you.`,
  };
  const order = TYPES.map(([k, label, line], i) => ({ key: k, i, name: label, line, why: why[k], s: Math.min(1.3, score[k] || 0) })).sort((a, b) => b.s - a.s);

  const D = {
    name, year, len, passed, code, chat, tips: (Array.isArray(who.tips) ? who.tips : []).map(t => String(t).replace(/\s+/g, ' ').trim().slice(0, 170)).filter(Boolean).slice(0, 3),
    chats: H.chats, sessions: K.sessions, prompts: you.prompts,
    used: used.length, usedPct: pct(used.length, len), run: { n: run.n, when: run.n ? range(run.a, run.b) : '' }, levels,
    first: Y.first ? { day: `${day(Y.first.i).w.slice(0, 3)}, ${day(Y.first.i).s}`, time: clock(Y.first.h, Y.first.mi), text: Y.priv.first?.text || '' } : null,
    big: { day: day(top).s, wday: day(top).w, n: p(top), i: top }, weeks, month: MONTH[most(months)], wday: WDAY[most(Y.dow)], dow: Y.dow,
    hours, minutes, hoursText: hours >= 10 ? num(hours) : hours.toFixed(1), titanic: minutes / YARD.titanicMin, hourly: Y.hours, peak, peakText: hourSpan(peak),
    late: you.latest ? { time: clock(Math.floor(you.latest.m / 60), you.latest.m % 60), day: day(you.latest.i).s } : null,
    words: C.words, pages, metres, towers, height, floppies, novels: C.words / YARD.warAndPeace, readHours: C.words / YARD.readWpm / 60, typed: you.typed, typedHours: you.typed / YARD.typeWpm / 60,
    tokens, tokensText: compact(tokens), modem: lasting(sec), modemSec: sec, reread: pct(K.reread, K.tokens), guess: !code || H.estTokens > K.tokens,
    usd, usdText: money(usd), chatShare: usd ? H.estUsd / usd : 0, aolHours: usd / YARD.aol, win95: usd / YARD.win95, pricesDate: PRICES_DATE,
    topics, opener: opener && opener[1] >= 5 ? { text: opener[0], n: opener[1] } : null, quick: you.short >= 5 && quick ? { n: you.short, text: quick[0], k: quick[1] } : null,
    please: you.please, thanks: you.thanks, sorry: you.sorry, caps: you.caps, right: C.right, claudeSorry: C.sorry, dashes: C.dashes, emoji: C.emoji, great: C.great, questions: you.questions,
    errors: K.errors, esc: K.esc, compact: K.compact, files: K.files, codeLines: K.lines, commands: K.commands, searches: K.searches + H.searches, fetches: K.fetches, commits: K.commits, langs,
    model: models[0] ? { name: models[0].name, pct: pct(models[0].n, replies), n: models.length } : null,
    helpers: K.helpers.n, runs: K.scripted.runs, shift: K.shift ? { ms: K.shift.ms, text: lasting(K.shift.ms / 1000), h: Math.floor(K.shift.ms / 36e5), m: Math.round(K.shift.ms % 36e5 / 6e4), day: day(K.shift.i).s } : null, workHours: C.workMs / 36e5,
    pagesMade: Y.pages.made, views: Y.pages.views, type: order[0], second: order[1], rank, week, codeOnlyDays: spanDays, logDays: K.logDays, codeFrom: Y.src.code ? day(Y.src.code.from).s : null,
    priv: { swears: Y.priv.swears, longestChat: Y.priv.longestChat, topPage: Y.priv.topPage, projects: Object.entries(Y.priv.projects).sort((a, b) => b[1].prompts - a[1].prompts).slice(0, 5).map(([k, v]) => ({ name: k, n: v.prompts })), skills: Object.entries(Y.priv.skills).sort((a, b) => b[1] - a[1]).slice(0, 5) },
    longestChat: H.longest, avgWords: avg, uploads: H.files,
  };
  D.partial = code && Y.src.code.from > 20 && used[0] !== undefined; // most people's older Claude Code history is already deleted

  D.slides = ['boot', 'days', ...(minutes >= 30 ? ['guess', 'hours'] : []), ...(C.words > 200 ? ['words'] : []), ...(tokens > 5000 ? ['modem'] : []), ...(usd >= 0.05 ? ['bill'] : []), ...(used.length >= 3 ? ['weeks'] : []),
    ...(topics.length ? ['topics'] : []), 'manners', ...(code && K.errors + K.esc + K.compact > 0 ? ['crash'] : []), ...(code ? ['system'] : []), ...(K.helpers.n + K.scripted.runs > 0 || (K.shift && K.shift.ms > 6e5) ? ['away'] : []),
    ...(Y.pages.made ? ['pages'] : []), ...(you.prompts >= 20 ? ['type'] : []), ...(rank || (chat && you.chat >= 10) ? ['rank'] : []), ...(D.tips.length ? ['tips'] : []), 'about'];
  D.options = guessOptions(D);
  D.table = table(D, Y);
  return D;
}

function guessOptions(D) {
  const nice = x => { const s = x >= 500 ? 50 : x >= 100 ? 10 : x >= 20 ? 5 : 1; return Math.max(1, Math.round(x / s) * s); };
  const real = Math.max(1, Math.round(D.hours)), a = nice(real * 0.4), b = nice(real * 2.3), list = [...new Set([real, a === real ? real + 3 : a, b === real ? real + 9 : b])];
  while (list.length < 3) list.push(Math.max(...list) + 7);
  const turn = (D.used + D.year) % 3; const s = [...list.slice(1).sort((x, y) => x - y)]; s.splice(turn, 0, real);
  return s.map(h => ({ text: `${num(h)} hour${h === 1 ? '' : 's'}`, right: h === real }));
}

// Every number, for the last page. Rows marked "private" only show in the private view.
function table(D, Y) {
  const y = Y.you, K = Y.code, H = Y.chat, C = Y.claude, on = (c, rows) => (c ? rows : []);
  return [
    ['Your year', [['Days you used Claude', num(D.used), `of ${D.len}`], ['Longest run of days', num(D.run.n), D.run.when], ['Prompts you typed', num(y.prompts), 'not counting helpers, scripts or pasted text'], ['In chats', num(y.chat)], ['In Claude Code', num(y.code)],
      ['Biggest day', `${D.big.day}, ${num(D.big.n)} prompts`], ['Busiest month', D.month], ['Busiest weekday', D.wday], ...on(D.first, [['First prompt', `${D.first?.day}, ${D.first?.time}`]]), ...on(D.first?.text, [['What it said', `“${D.first?.text}”`, '', true]])]],
    ['Time', [['Hours with Claude', D.hoursText, 'estimated from message times; pauses over 10 minutes don’t count'], ['Viewings of Titanic', times(D.titanic), '195 minutes each'], ['Busiest hour', D.peakText], ...on(D.late, [['Latest night', `${D.late?.time}, ${D.late?.day}`]]), ['Prompts from 10 PM to 5 AM', num(y.night)], ['Prompts on weekends', num(y.weekend)],
      ...on(C.workMs > 6e4, [['Hours Claude and its helpers worked', num(D.workHours), 'jobs side by side add up']]), ...on(C.thinkMs > 6e4, [['Time Claude spent thinking in chats', lasting(C.thinkMs / 1000)]])]],
    ['Words', [['Words from Claude', num(C.words)], ['Printed out', `${num(D.pages)} pages`, '500 words a page'], ['As one strip of paper', `${num(D.metres)} m`, D.height], ['On floppy disks', num(D.floppies), '1.44 MB each'], ['Copies of War and Peace', times(D.novels), 'about 587,000 words each'], ['Hours to read it all', num(D.readHours), '238 words a minute'],
      ['Words you typed', num(y.typed), 'at most 300 counted per prompt'], ['Hours of typing', times(D.typedHours), '40 words a minute'], ['Average prompt', `${num(D.avgWords)} words`], ['Longest prompt', `${num(y.longest)} words`]]],
    ['Tokens and what they’d cost', [['Tokens', D.tokensText, D.code ? (H.estTokens ? 'exact for Claude Code, a guess for chats' : 'from Claude Code’s own logs') : 'a guess from the length of your chats'], ...on(K.tokens, [['Share that was re-reading', `${D.reread}%`]]), ['On a 28.8k modem', D.modem, '4 bytes a token, 3,600 bytes a second'],
      ['At pay-per-use prices', `US${money(D.usd)}`, `prices of ${PRICES_DATE}; not what you paid`], ...on(K.usd && H.estUsd, [['Of that, Claude Code', `US${money(K.usd)}`], ['Of that, chats', `about US${money(H.estUsd)}`, 'Sonnet prices']]), ...on(K.helpers.usd, [['Of that, helpers', `US${money(K.helpers.usd)}`]]), ['Hours of America Online', num(D.aolHours), 'US$2.95 an hour in 1995'], ['Copies of Windows 95', times(D.win95), 'US$209.95 in 1995']]],
    ['Manners', [['Times you said please', num(y.please)], ['Thank yous', num(y.thanks)], ['Sorrys', num(y.sorry)], ['ALL CAPS prompts', num(y.caps)], ['Prompts with a question', num(y.questions)], ['Prompts of three words or fewer', num(y.short)], ...on(D.opener, [['Your usual opening', `“${D.opener?.text}”`, `${num(D.opener?.n)} times`]]), ['Swear words', num(Y.priv.swears), '', true],
      ['“You’re right” from Claude', num(C.right)], ['Apologies from Claude', num(C.sorry)], ['Em dashes from Claude', num(C.dashes)], ['Emoji from Claude', num(C.emoji)]]],
    ...on(D.chat, [['Chats', [['Chats', num(H.chats)], ['Messages both ways', num(H.messages)], ['Longest chat', `${num(H.longest)} messages`], ...on(Y.priv.longestChat, [['Its name', Y.priv.longestChat, '', true]]), ['Files you added', num(H.files)], ['Web searches', num(H.searches)], ['Projects started', num(H.projects)]]]]),
    ...on(D.code, [['Claude Code', [['Sessions', num(K.sessions)], ...on(D.model, [['Main model', D.model?.name, `${D.model?.pct}% of replies, ${D.model?.n} models in all`]]), ['Files changed', num(K.files)], ['Lines written', num(K.lines)], ['Commands run', num(K.commands)], ['Commits', num(K.commits)], ['Web searches', num(K.searches)], ['Web pages read', num(K.fetches)], ...on(D.langs.length, [['Top languages', D.langs.join(', ')]]),
      ['Errors Claude ran into', num(K.errors)], ['Times you hit Esc', num(K.esc)], ['Times it ran out of memory', num(K.compact)], ['Helpers', num(K.helpers.n)], ['Scripted and scheduled runs', num(K.scripted.runs)], ...on(D.shift, [['Longest shift on one request', D.shift?.text, D.shift?.day]]),
      ...D.priv.projects.map((q, i) => [i ? '' : 'Top projects', q.name, `${num(q.n)} prompts`, true]), ...D.priv.skills.map(([k, v], i) => [i ? '' : 'Top skills', k, `${num(v)} times`, true])]]]),
    ...on(D.pagesMade, [['Pages', [['Pages, decks and docs made', num(D.pagesMade)], ...on(D.views, [['Views', num(D.views)]]), ...on(D.priv.topPage?.title, [['Most viewed', D.priv.topPage?.title, `${num(D.priv.topPage?.views)} views`, true]])]]]),
    ['Where you stand', [...on(D.rank, [['Place out of 100', `No. ${D.rank?.place}`, `among ${num(CROWD.n)} people on Viberank, by monthly use`], ['Your month at API prices', `US${money(D.rank?.month || 0)}`], ['Your average active day', `US${money(D.rank?.perDay || 0)}`, 'company developers average about US$13']]), ...on(D.chat, [['Chat messages a week', num(D.week), 'the average ChatGPT user sends about 25']]), ['Your type', D.type.name, D.type.why]]],
  ];
}

// ---------------------------------------------------------------- friend codes: share-safe numbers only
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const sum = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1296; return h.toString(36).padStart(2, '0'); };
export function friendCode(D) {
  const body = b64(JSON.stringify([1, D.year, D.name, D.used, D.run.n, D.prompts, Math.round(D.hours), Math.round(D.words / 1000), D.please, D.peak, D.type.i, D.topics[0]?.name || '', Math.round(D.usd), D.rank?.place || 0]));
  return `RP-${body}-${sum(body)}`;
}
export function readFriendCode(text) {
  const find = s => { const k = /RP-([\w-]+)-([0-9a-z]{2})(?![\w-])/.exec(s); return k && sum(k[1]) === k[2] ? k : null; };
  const m = find(String(text)) || find(String(text).replace(/\s+/g, '')); // as sent, then with line breaks taken out
  if (!m) return null;
  try {
    const a = JSON.parse(unb64(m[1])), n = (i, max) => Math.max(0, Math.min(max, Math.round(Number(a[i]) || 0))), clean = s => String(s).replace(/[^\p{L}\p{N} .'’-]/gu, '').slice(0, 24);
    if (a[0] !== 1) return null;
    return { year: n(1, 9999), name: clean(a[2]).slice(0, 18) || 'Friend', used: n(3, 366), run: n(4, 366), prompts: n(5, 1e7), hours: n(6, 8784), words: n(7, 1e7) * 1000, please: n(8, 1e6), peak: n(9, 23), type: TYPES[n(10, TYPES.length - 1)][1], topic: clean(a[11]), usd: n(12, 1e8), rank: n(13, 100) };
  } catch { return null; }
}
export { merge };
