// Made-up logs with known answers. Run: node --test tests
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { countsOnly, costOf, merge, topicOf, typedText } from '../src/engine.mjs';
import { countFiles, sortFiles } from '../src/intake.mjs';
import { facts, friendCode, hourSpan, placeAmong, readFriendCode } from '../src/facts.mjs';
import { sample } from '../src/sample.mjs';

const enc = new TextEncoder(), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const mem = (path, data, cut = 1 << 20) => { const u8 = typeof data === 'string' ? enc.encode(data) : data; return { path, size: u8.length, bytes: async () => u8, async *chunks() { for (let i = 0; i < u8.length; i += cut) yield u8.subarray(i, i + cut); } }; };
const inflate = raw => new Uint8Array(zlib.inflateRawSync(raw));
const run = (files, year = 2026) => countFiles(files, year, { inflate });
let seq = 0; const uid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;
const at = (mo, d, h, mi = 0, s = 0, y = 2026) => new Date(y, mo - 1, d, h, mi, s).toISOString();
const jl = rows => rows.map(r => JSON.stringify(r)).join('\n') + '\n';
const said = (time, text, more = {}) => ({ parentUuid: null, isSidechain: false, type: 'user', message: { role: 'user', content: text }, uuid: uid(), timestamp: time, entrypoint: 'cli', cwd: 'C:\\work\\secret-project', ...more });
const reply = (time, text, { id = uid(), model = 'claude-opus-5-6', usage = { input_tokens: 10, output_tokens: 100, cache_read_input_tokens: 1000, cache_creation_input_tokens: 0 }, blocks, ...more } = {}) =>
  ({ parentUuid: null, type: 'assistant', message: { model, id, role: 'assistant', content: blocks || [{ type: 'text', text }], usage }, uuid: uid(), timestamp: time, entrypoint: 'cli', cwd: 'C:\\work\\secret-project', ...more });
const result = (time, bad) => ({ parentUuid: null, type: 'user', message: { role: 'user', content: [{ tool_use_id: 'x', type: 'tool_result', content: 'please please', ...(bad ? { is_error: true } : {}) }] }, uuid: uid(), timestamp: time });

function zip(entries, deflate = true) { // a small zip writer, only for these tests
  const parts = [], dir = []; let off = 0;
  for (const [name, text] of entries) {
    const n = enc.encode(name), raw = enc.encode(text), body = deflate ? zlib.deflateRawSync(raw) : raw, h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(deflate ? 8 : 0, 8); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(deflate ? 8 : 0, 10); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    parts.push(h, n, body); dir.push(c, n); off += 30 + n.length + body.length;
  }
  const d = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entries.length, 8); e.writeUInt16LE(entries.length, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(off, 16);
  return new Uint8Array(Buffer.concat([...parts, d, e]));
}
const chat = (name, rows, more = {}) => ({ uuid: uid(), name, created_at: rows[0][0], chat_messages: rows.map(([t, who, text, extra]) => ({ uuid: uid(), sender: who, created_at: t, text, content: [{ type: 'text', text }], attachments: [], files: [], ...extra })), ...more });

test('counts what the person typed, and nothing else', async () => {
  const f = mem('projects/a/one.jsonl', jl([
    { type: 'api-request-blob', junk: 'please '.repeat(50) },
    said(at(3, 2, 9, 0), 'Please make a list, please'), reply(at(3, 2, 9, 1), 'You’re right — here it is'), result(at(3, 2, 9, 2), true),
    said(at(3, 2, 9, 3), 'thanks', { origin: { kind: 'human' } }),
    said(at(3, 2, 9, 4), 'please count me out', { origin: { kind: 'task-notification' } }), said(at(3, 2, 9, 4), 'please count me out', { isMeta: true }),
    said(at(3, 2, 9, 5), '<system-reminder>please ignore</system-reminder>real words here'), said(at(3, 2, 9, 6), '[Request interrupted by user]'),
    { type: 'system', subtype: 'compact_boundary', uuid: uid(), timestamp: at(3, 2, 9, 7) },
  ]));
  const { part: P } = await run([f]);
  assert.equal(P.you.prompts, 3); assert.equal(P.you.please, 2); assert.equal(P.you.thanks, 1); assert.equal(P.you.words, 5 + 1 + 3);
  assert.equal(P.code.errors, 1); assert.equal(P.code.esc, 1); assert.equal(P.code.compact, 1); assert.equal(P.claude.right, 1); assert.equal(P.claude.dashes, 1);
  assert.equal(P.hours[9], 3); assert.equal(P.days[60].p, 3); assert.equal(P.code.sessions, 1);
});

test('one reply on two lines is paid for once, and a growing one only for what is new', async () => {
  const u = o => ({ input_tokens: 1e6, output_tokens: o, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 });
  const { part: P } = await run([mem('projects/a/one.jsonl', jl([said(at(5, 1, 10), 'go'), reply(at(5, 1, 10, 1), 'a', { id: 'm1', usage: u(1e5) }), reply(at(5, 1, 10, 2), 'b', { id: 'm1', usage: u(2e5) }), reply(at(5, 1, 10, 3), 'c', { id: 'm1', usage: u(2e5) })]))]);
  assert.equal(P.code.tokens, 1.2e6); near(P.code.usd, 4 + 4); assert.equal(P.claude.replies, 1); assert.equal(P.claude.words, 3);
});

test('unfinished figures on the first line are replaced by the full ones', async () => {
  const { part: P } = await run([mem('projects/a/one.jsonl', jl([said(at(5, 1, 10), 'go'), reply(at(5, 1, 10, 1), 'a', { id: 'm1', usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 1e6 } }),
    reply(at(5, 1, 10, 2), 'b', { id: 'm1', usage: { input_tokens: 1, output_tokens: 1e6, cache_read_input_tokens: 0, cache_creation_input_tokens: 1e6, cache_creation: { ephemeral_1h_input_tokens: 1e6 } } })]))]);
  near(P.code.usd, 28.000004); assert.equal(P.code.tokens, 2e6 + 1); near(P.days[120].u, 28.000004); near(P.code.models['Opus 5.6'].usd, 28.000004);
});

test('a reply written again with its final figures', async () => {
  const a = reply(at(5, 1, 10, 1), 'two words', { id: 'm1', usage: { input_tokens: 0, output_tokens: 3 } }), b = { ...a, message: { ...a.message, usage: { input_tokens: 0, output_tokens: 1e6 } } };
  const { part: P } = await run([mem('projects/a/one.jsonl', jl([said(at(5, 1, 10), 'go'), a, b]))]);
  assert.equal(P.code.tokens, 1e6); assert.equal(P.claude.words, 2); assert.equal(P.claude.replies, 1);
});

test('a session copied into another folder counts once', async () => {
  const rows = [said(at(5, 1, 10), 'hello there friend'), reply(at(5, 1, 10, 1), 'hi')];
  const a = await run([mem('projects/a/one.jsonl', jl(rows))]), b = await run([mem('projects/a/one.jsonl', jl(rows)), mem('projects/b/two.jsonl', jl([...rows, said(at(5, 1, 10, 2), 'more')]))]);
  assert.equal(b.part.code.tokens, a.part.code.tokens); assert.equal(b.part.you.prompts, 2);
});

test('helpers and scripts are paid for but never count as the person', async () => {
  const { part: P } = await run([
    mem('projects/a/one.jsonl', jl([said(at(5, 1, 10), 'go'), reply(at(5, 1, 10, 1), 'ok')])),
    mem('projects/a/one/subagents/agent-1.jsonl', jl([said(at(5, 1, 10, 1), 'please do this'), reply(at(5, 1, 10, 2), 'done'), reply(at(5, 1, 10, 3), 'done')])),
    mem('projects/b/cron.jsonl', jl([said(at(5, 2, 3), 'please sweep the mail', { entrypoint: 'sdk-cli' }), reply(at(5, 2, 3, 1), 'swept', { entrypoint: 'sdk-cli' })])),
    mem('projects/b/phone.jsonl', jl([said(at(5, 3, 8), 'typed on a phone', { entrypoint: 'sdk-cli', clientPlatform: 'android', origin: { kind: 'human' } }), reply(at(5, 3, 8, 1), 'ok', { entrypoint: 'sdk-cli' })])),
  ]);
  assert.equal(P.you.prompts, 2); assert.equal(P.you.please, 0); assert.equal(P.code.helpers.n, 1); assert.equal(P.code.scripted.runs, 1); assert.equal(P.code.sessions, 2);
  assert.equal(P.claude.replies, 3); assert.equal(P.code.tokens, 5 * 1110); assert.equal(P.days[121].p, 0);
});

test('stays inside the year, in local time', async () => {
  const { part: P } = await run([mem('projects/a/one.jsonl', jl([said(at(12, 31, 23, 59, 0, 2025), 'last year'), reply(at(12, 31, 23, 59, 30, 2025), 'x'), said(at(1, 1, 0, 1), 'this year'), reply(at(1, 1, 0, 2), 'y'), said(at(12, 31, 23, 58), 'last minute'), said(at(1, 1, 0, 1, 0, 2027), 'next year')]))]);
  assert.equal(P.you.prompts, 2); assert.equal(P.code.tokens, 1110); assert.deepEqual(Object.keys(P.days).map(Number), [0, 364]);
});

test('reads the same whatever size the pieces come in', async () => {
  const text = jl([said(at(7, 1, 22), 'écrire “du texte” — 日本語'), reply(at(7, 1, 22, 1), 'naïve 😀 answer'), said(at(7, 1, 22, 2), 'ok')]);
  const a = await run([mem('projects/a/x.jsonl', text)]), b = await run([mem('projects/a/x.jsonl', text, 7)]);
  assert.deepEqual(a.part, b.part); assert.equal(a.part.claude.emoji, 1); assert.equal(a.part.you.night, 2);
});

test('prices', () => {
  const M = 1e6, c = (id, u) => costOf(id, u).usd;
  near(c('claude-opus-5-6', { input_tokens: M }), 4); near(c('claude-opus-5-6', { output_tokens: M }), 20); near(c('claude-opus-5-6', { cache_read_input_tokens: M }), 0.2);
  near(c('claude-opus-5-6', { cache_creation_input_tokens: M, cache_creation: { ephemeral_1h_input_tokens: M, ephemeral_5m_input_tokens: 0 } }), 8); near(c('claude-opus-5-6', { cache_creation_input_tokens: M }), 5);
  near(c('claude-fable-5-2', { input_tokens: M, output_tokens: M, cache_read_input_tokens: M }), 48.2); near(c('claude-opus-4-1-20250805', { output_tokens: M }), 75); near(c('claude-opus-4-20250514', { input_tokens: M }), 15);
  near(c('claude-sonnet-4-5-20250929', { input_tokens: M }), 3); near(c('claude-sonnet-5', { cache_read_input_tokens: M }), 0.2); near(c('claude-3-5-haiku-20241022', { output_tokens: M }), 4); near(c('us.anthropic.claude-opus-4-8-v1:0', { input_tokens: M }), 5);
  near(c('claude-haiku-5-5', { input_tokens: 1e5 }), 0.01); near(c('claude-haiku-5-5', { input_tokens: 2e5 }), 0.1); near(c('claude-opus-5-6', { output_tokens: M, speed: 'fast' }), 40); near(c('claude-opus-5-6', { input_tokens: M, inference_geo: 'us' }), 4.4);
  near(c('claude-opus-5-6', { server_tool_use: { web_search_requests: 100 } }), 1); assert.equal(costOf('mystery-model', { input_tokens: M }).known, false); near(c('mystery-model', { input_tokens: M }), 0);
});

test('the new export: opens only what it needs', async () => {
  const conv = [chat('Dinner', [[at(2, 3, 18), 'human', 'please find a recipe for dinner'], [at(2, 3, 18, 1), 'assistant', 'Great question! Try this.', { content: [{ type: 'thinking', thinking: 'hm', start_timestamp: at(2, 3, 18, 1), stop_timestamp: at(2, 3, 18, 1, 20) }, { type: 'text', text: 'Great question! Try this.' }, { type: 'tool_use', name: 'web_search', input: {} }] }]]), chat('Old', [[at(2, 3, 18, 0, 0, 2025), 'human', 'last year']])];
  const { part: P, notes } = await run([
    mem('conversations-000.zip', zip([['conversations.json', JSON.stringify(conv)]])), mem('projects-000.zip', zip([['projects/a.json', JSON.stringify({ name: 'x', created_at: at(4, 4, 4) })]], false)),
    mem('frames-000.zip', zip([['artifacts/artifacts.json', JSON.stringify({ artifacts: [{ title: 'Secret page', created_at: at(6, 1, 1), view_count: 7, unique_viewer_count: 3 }] })]])), mem('light_metadata-000.zip', zip([['users.json', '{not json'], ['payments.json', '{not json']])),
  ]);
  assert.equal(P.chat.chats, 1); assert.equal(P.you.chat, 1); assert.equal(P.chat.searches, 1); assert.equal(P.claude.thinkMs, 20000); assert.equal(P.claude.great, 1); assert.equal(P.chat.projects, 1); assert.deepEqual(P.pages, { made: 1, views: 7, people: 3 });
  assert.deepEqual(P.topics, { Food: 1 }); assert.ok(notes.some(n => n.includes('light_metadata')));
});

test('the old export, an unzipped one, and the same chat twice', async () => {
  const c = [chat('A', [[at(2, 3, 18), 'human', 'hi there you'], [at(2, 3, 18, 1), 'assistant', 'hello']])], z = zip([['conversations.json', JSON.stringify(c)], ['users.json', '{bad'], ['projects.json', '[]']]);
  assert.equal((await run([mem('data-2026.zip', z)])).part.chat.chats, 1); assert.equal((await run([mem('x/conversations.json', JSON.stringify(c))])).part.chat.chats, 1);
  assert.equal((await run([mem('data-2026.zip', z), mem('conversations-000.zip', z)])).part.chat.chats, 1);
});

test('time: overlapping work counts once for the person, and long pauses don’t count', async () => {
  const s = (m, folder) => mem(`projects/${folder}/s.jsonl`, jl([said(at(5, 1, 10, m), 'go'), reply(at(5, 1, 10, m + 4), 'x'), reply(at(5, 1, 14, 0), 'much later')]));
  const one = await run([s(0, 'a')]), two = await run([s(0, 'a'), s(0, 'b')]), min = P => P.mins.reduce((a, v, i) => a + (i % 2 ? v : 0), 0);
  assert.equal(min(one.part), min(two.part)); assert.ok(min(one.part) >= 10 && min(one.part) <= 12, String(min(one.part))); assert.equal(two.part.claude.workMs, 2 * one.part.claude.workMs); assert.equal(one.part.claude.workMs, 14 * 60e3);
});

test('two computers add up, and the counts file holds no words', async () => {
  const a = (await run([mem('projects/a/1.jsonl', jl([said(at(1, 5, 9), 'my secret plan for acme'), reply(at(1, 5, 9, 1), 'ok')]))])).part, b = (await run([mem('projects/a/2.jsonl', jl([said(at(1, 6, 9), 'another day')]))])).part;
  const file = JSON.stringify(countsOnly(a)); for (const w of ['secret', 'acme', 'project"']) assert.ok(!file.includes(w), w);
  const { part: P, found } = await run([mem('projects/a/2.jsonl', jl([said(at(1, 6, 9), 'another day')])), mem('retro-prompt-counts-main.json', file)]);
  assert.equal(found.counts, 1); assert.equal(P.you.prompts, 2); assert.equal(facts(P).used, 2); assert.equal(facts(P).run.n, 2); assert.equal(P.first.i, 4); assert.equal(P.priv.first, null);
  assert.equal(merge([a, b]).code.tokens, a.code.tokens);
});

test('the prompt log fills only days without transcripts', async () => {
  const h = (d, t) => JSON.stringify({ display: t, timestamp: new Date(2026, 1, d, 12).getTime(), project: '/x/y' });
  const { part: P } = await run([mem('projects/a/1.jsonl', jl([said(at(2, 2, 9), 'one'), reply(at(2, 2, 9, 1), 'ok')])), mem('history.jsonl', [h(1, 'old one'), h(1, 'old two'), h(2, 'one')].join('\n'))]);
  assert.equal(P.you.prompts, 3); assert.equal(P.code.logDays, 1);
});

test('pasted text isn’t typing, and private subjects stay out of the topics', () => {
  assert.equal(typedText('look <pasted_content id="1">a b c</pasted_content> here [Pasted text #1 +20 lines]').split(/\s+/).join(' '), 'look here');
  assert.equal(topicOf('rewrite my essay draft'), 'Writing'); assert.equal(topicOf('my doctor said the symptoms need medication, write it down'), 'Everything else'); assert.equal(topicOf('help me with my resume'), 'Everything else'); assert.equal(topicOf('fix the bug in my python app, my doctor app'), 'Code and apps');
});

test('Cowork: the audit log is used only where there is no transcript', () => {
  const g = sortFiles(['s1/audit.jsonl', 's1/.claude/projects/p/x.jsonl', 's2/audit.jsonl', 'journal.jsonl', 'photo.png'].map(p => mem(p, '{}')));
  assert.deepEqual(g.code.map(f => f.path).sort(), ['s1/.claude/projects/p/x.jsonl', 's2/audit.jsonl']); assert.equal(g.ignored, 2);
});

test('places, hours and friend codes', () => {
  assert.equal(placeAmong(1667), 50); assert.equal(placeAmong(5200), 22); assert.equal(placeAmong(1e6), 1); assert.equal(placeAmong(0), 100); assert.equal(placeAmong(10747), 10);
  assert.equal(hourSpan(22), '10 to 11 PM'); assert.equal(hourSpan(23), '11 PM to midnight'); assert.equal(hourSpan(11), '11 AM to noon'); assert.equal(hourSpan(0), 'midnight to 1 AM'); assert.equal(hourSpan(12), 'noon to 1 PM');
  const D = facts(sample(), { name: 'Zoë <b>' }), code = friendCode(D), F = readFriendCode(`hey, mine: ${code} beat that`);
  assert.equal(F.used, D.used); assert.equal(F.please, 412); assert.equal(F.name, 'Zoë b'); assert.equal(readFriendCode(code.slice(0, -1) + (code.endsWith('a') ? 'b' : 'a')), null); assert.equal(readFriendCode('nope'), null); assert.ok(!code.includes('meal'));
});

test('the sample year gives every slide something to say', () => {
  const D = facts(sample(), { name: 'Sam' }); assert.equal(D.slides.length, 17); assert.equal(D.options.filter(o => o.right).length, 1); assert.equal(new Set(D.options.map(o => o.text)).size, 3);
  assert.ok(!/undefined|NaN|Infinity/.test(JSON.stringify(D)), 'a gap in the facts');
  const lonely = facts((() => { const Y = sample(); Y.code = { ...Y.code, sessions: 0, tokens: 0, usd: 0, helpers: { n: 0, usd: 0 }, scripted: { runs: 0 }, shift: null, errors: 0, esc: 0, compact: 0, models: {}, langs: {} }; Y.src.code = null; Y.pages.made = 0; return Y; })());
  for (const s of ['crash', 'system', 'away', 'pages']) assert.ok(!lonely.slides.includes(s)); assert.ok(lonely.slides.includes('rank')); assert.equal(lonely.rank, null); assert.ok(!/undefined|NaN|Infinity/.test(JSON.stringify(lonely)));
});
