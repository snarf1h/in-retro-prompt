// In Retro-Prompt: the page. Collects files, counts them in a worker, then plays the slides.
import { merge } from './engine.mjs';
import { countFiles } from './intake.mjs';
import { facts, friendCode, num, readFriendCode } from './facts.mjs';
import { sample } from './sample.mjs';
import { FACES, H, TITLES, W, describe, draw } from './draw.mjs';
import { makeSound } from './tune.mjs';

export function start() {
  const $ = id => document.getElementById(id), sound = makeSound(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = { files: new Map(), D: null, list: [], at: 0, t0: 0, priv: false, state: {}, hot: [], raf: 0, worker: null, sample: false };
  const show = id => { for (const m of ['home', 'make', 'busy', 'show']) $(m).hidden = m !== id; scrollTo(0, 0); };
  const now = new Date(), thisYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear(); // in January, the year that just ended
  for (const y of [thisYear, thisYear - 1, thisYear - 2]) $('year').add(new Option(y, y));

  // ---------------------------------------------------------------- the story
  const cv = $('screen'), cx = cv.getContext('2d');
  const opts = () => ({ private: S.priv, state: S.state, nav: { i: S.at, n: S.list.length } });
  function size() { const w = Math.round(cv.clientWidth * Math.min(3, devicePixelRatio || 1)); if (w && cv.width !== w) { cv.width = w; cv.height = Math.round(w * H / W); } }
  const LIVE = new Set(['boot', 'modem', 'away', 'pages', 'type']); // these keep moving
  function frame(ts) {
    S.raf = 0; if (!S.D || $('show').hidden) return; // "Start over" was pressed
    size(); const id = S.list[S.at], t = calm ? Infinity : ts - S.t0; S.hot = draw(cx, id, S.D, { t: Math.max(0, t), scale: cv.width / W, ...opts() });
    if (!S.hotDone) { hotspots(); S.hotDone = true; }
    S.raf = !calm && (t < 4500 || LIVE.has(id)) && !document.hidden ? requestAnimationFrame(frame) : 0;
  }
  const paint = again => { cancelAnimationFrame(S.raf); if (again) S.t0 = performance.now(); S.hotDone = false; S.raf = requestAnimationFrame(frame); };
  function hotspots() { // real buttons over the drawn ones, so the quiz works with a keyboard and a screen reader
    $('stage').querySelectorAll('.hot').forEach(b => b.remove());
    if (S.state.guess !== undefined) return;
    for (const h of S.hot) { const b = document.createElement('button'); b.type = 'button'; b.className = 'hot'; b.setAttribute('aria-label', h.label); Object.assign(b.style, { left: h.x / W * 100 + '%', top: h.y / H * 100 + '%', width: h.w / W * 100 + '%', height: h.h / H * 100 + '%' }); b.onclick = () => guess(h.i); $('stage').append(b); }
  }
  function guess(i) { if (S.state.guess !== undefined) return; S.state.guess = i; const o = S.D.options[i]; sound.play(o.right ? 'yes' : 'no'); $('say').textContent = o.right ? 'Correct.' : 'Not quite.'; paint(false); $('next').focus({ preventScroll: true }); }
  function go(n, quiet) {
    if (n < 0 || n >= S.list.length) return; S.at = n; const id = S.list[n];
    $('where').textContent = `${n + 1} of ${S.list.length}: ${TITLES[id]}`; $('prev').disabled = n === 0; $('next').disabled = n === S.list.length - 1;
    const words = describe(id, S.D); cv.setAttribute('aria-label', words); if (!quiet) $('say').textContent = words;
    sound.play(id === 'modem' ? 'modem' : id === 'manners' ? 'errors' : id === 'about' ? 'ding' : 'click'); paint(true);
  }
  cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; go(S.at + (x < 0.3 ? -1 : 1)); });
  $('prev').onclick = () => go(S.at - 1); $('next').onclick = () => go(S.at + 1);
  addEventListener('keydown', e => { if ($('show').hidden || $('pic').open || /^(INPUT|SELECT)$/.test(e.target.tagName) || e.target.id === 'all') return; if (e.key === 'ArrowRight') go(S.at + 1); if (e.key === 'ArrowLeft') go(S.at - 1); });
  addEventListener('resize', () => { if (!$('show').hidden) paint(false); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('show').hidden) paint(false); });

  function open(part, who, notes = []) {
    S.D = facts(part, who); S.list = [...S.D.slides]; S.state = {}; S.priv = false; view(); show('show'); $('mine').value = friendCode(S.D); $('theirs').value = ''; $('c-msg').textContent = ''; $('copied').textContent = '';
    const n = [...notes]; if (S.D.partial && !S.sample) n.push(`Your Claude Code history here starts on ${S.D.codeFrom}. Older sessions were probably deleted, so the real numbers are higher.`);
    $('notes').hidden = !n.length; $('notes').textContent = n.join(' '); go(0, true);
  }
  function view() {
    $('v-safe').setAttribute('aria-pressed', String(!S.priv)); $('v-priv').setAttribute('aria-pressed', String(S.priv));
    $('v-text').textContent = S.priv ? 'Just for you. This view adds your first prompt, project names, titles and a few numbers you may want to keep to yourself.' : 'Only numbers, hours and broad topics. No prompts, titles or project names.'; table();
  }
  $('v-safe').onclick = () => { S.priv = false; view(); paint(false); }; $('v-priv').onclick = () => { S.priv = true; view(); paint(false); };
  $('sound').onclick = () => { const on = sound.toggle(); if (on === null) { $('sound').textContent = 'No sound here'; $('sound').disabled = true; return; } $('sound').textContent = `Sound: ${on ? 'on' : 'off'}`; $('sound').setAttribute('aria-pressed', String(on)); };
  function table() {
    const box = $('all'); box.replaceChildren(); if (!S.D) return; const el = (t, s, c) => { const e = document.createElement(t); if (s !== undefined) e.textContent = s; if (c) e.className = c; return e; };
    for (const [title, rows] of S.D.table) {
      const keep = rows.filter(r => S.priv || !r[3]); if (!keep.length) continue; box.append(el('h3', title)); const dl = el('dl');
      for (const [k, v, how, pv] of keep) { const a = el('dt', k, pv ? 'pv' : ''), b = el('dd', v, pv ? 'pv' : ''); if (how) a.append(el('small', how)); dl.append(a, b); } box.append(dl);
    }
  }

  // ---------------------------------------------------------------- pictures
  const picture = id => new Promise(ok => { const c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d'), id, S.D, { private: S.priv, state: S.state, saving: true }); c.toBlob(ok, 'image/png'); });
  async function save(id) {
    const blob = await picture(id), name = `in-retro-prompt-${S.D.year}-${id}${S.priv ? '-private' : ''}.png`, claude = window.claude?.use;
    if (claude) { // on a claude.ai page only its own save function works, and not for everyone
      const d = await Promise.race([Promise.resolve(window.claude.use('downloads')).catch(() => null), new Promise(ok => setTimeout(ok, 2500, null))]);
      if (d) try { await d.save({ filename: name, data: blob }); return; } catch (e) { if (/declin|cancel|dismiss/i.test(e?.code || '')) return; }
    } else {
      const file = new File([blob], name, { type: 'image/png' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
      if (window.self === window.top) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return; }
    }
    $('pic-img').src = URL.createObjectURL(blob); $('pic-text').textContent = matchMedia('(pointer: coarse)').matches ? 'Press and hold the picture, then choose Save.' : 'Right-click the picture, then choose “Save image as”.'; $('pic').showModal();
  }
  $('save').onclick = () => save(S.list[S.at]); $('card').onclick = () => save('about');
  $('pic-close').onclick = () => $('pic').close(); $('pic').addEventListener('close', () => { URL.revokeObjectURL($('pic-img').src); $('pic-img').removeAttribute('src'); });

  // ---------------------------------------------------------------- friends
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText($('mine').value); $('copied').textContent = 'Copied'; } catch { $('mine').select(); $('copied').textContent = 'Press Ctrl+C or Cmd+C'; } };
  $('compare').onclick = () => {
    const f = readFriendCode($('theirs').value); if (!f) { $('c-msg').textContent = 'That code isn’t complete. Ask them to copy it again.'; return; }
    $('c-msg').textContent = f.year === S.D.year ? '' : `Their code is from ${f.year}.`; S.state.friend = f; if (!S.list.includes('friend')) S.list.push('friend'); go(S.list.indexOf('friend')); $('stage').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  };

  // ---------------------------------------------------------------- choosing files
  const useful = p => /\.(zip|jsonl)$/i.test(p) || /(^|[\\/])(stats-cache|conversations|projects|artifacts|manifest-[^\\/]*|[^\\/]*counts[^\\/]*)\.json$/i.test(p) || /[\\/]projects[\\/][^\\/]+\.json$/i.test(p);
  // The export starts with a list of links. Turn it into buttons for the files that are needed, and only to claude.ai.
  async function manifest(file) {
    let l; try { l = JSON.parse(await file.text()).data_files; } catch { return false; } if (!Array.isArray(l)) return false;
    const want = l.filter(f => ['conversations', 'projects', 'frames'].includes(f?.category) && /^https:\/\/claude\.ai\/export\//.test(f.export_url || '')).sort((a, b) => a.category.localeCompare(b.category)); if (!want.length) return false;
    $('link-row').replaceChildren(...want.map(f => { const a = document.createElement('a'); a.className = 'get'; a.href = f.export_url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = String(f.filename || f.category).replace(/-0*(\d+)\.zip$/, (_, k) => (k === '0' || !k ? '' : ' ' + (Number(k) + 1))); return a; }));
    $('links').hidden = false; $('drop-text').textContent = 'Now drop the zips here. No need to unzip them.'; return true;
  }
  async function add(list) {
    let n = 0, m = false; for (const [path, file] of list) { if (/(^|[\\/])manifest-[^\\/]*\.json$/i.test(path)) { m = (await manifest(file)) || m; continue; } if (useful(path) && file.size) { S.files.set(path, file); n++; } } n ||= m ? 1 : 0; got(); oops(n ? '' : 'Nothing in there that this page can read. It needs the zips from your export, or the .claude folder.'); }
  const oops = s => { $('oops').hidden = !s; $('oops').textContent = s; };
  function got() {
    const ul = $('got'); ul.replaceChildren(); const li = (a, b) => { const e = document.createElement('li'), x = document.createElement('span'), y = document.createElement('span'); x.textContent = a; y.textContent = b; e.append(x, y); ul.append(e); };
    const mb = n => (n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB` : n < 1e9 ? `${(n / 1e6).toFixed(1)} MB` : `${(n / 1e9).toFixed(1)} GB`), logs = [...S.files].filter(([p]) => /\.jsonl$/i.test(p));
    for (const [p, f] of S.files) if (!/\.jsonl$/i.test(p) && !/stats-cache/.test(p)) li(p.split(/[\\/]/).pop(), mb(f.size)); if (logs.length) li(`Claude Code: ${num(logs.length)} file${logs.length === 1 ? '' : 's'}`, mb(logs.reduce((a, [, f]) => a + f.size, 0))); $('run').disabled = !S.files.size;
  }
  $('files').onchange = e => { add([...e.target.files].map(f => [f.name, f])); e.target.value = ''; }; $('folder').onchange = e => { add([...e.target.files].map(f => [f.webkitRelativePath || f.name, f])); e.target.value = ''; };
  async function dropped(items) {
    const out = [], entries = [...items].map(i => i.webkitGetAsEntry?.() || i.getAsFile?.()).filter(Boolean);
    const walk = async (e, at) => { if (e instanceof File) return void out.push([e.name, e]); if (e.isFile) { if (useful(at + e.name)) out.push([at + e.name, await new Promise((a, b) => e.file(a, b))]); return; } const r = e.createReader(); for (;;) { const l = await new Promise((a, b) => r.readEntries(a, b)); if (!l.length) break; for (const x of l) await walk(x, `${at}${e.name}/`); } };
    for (const e of entries) await walk(e, ''); return out;
  }
  addEventListener('dragover', e => { e.preventDefault(); $('drop').classList.add('over'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').classList.remove('over'); });
  addEventListener('drop', async e => { e.preventDefault(); $('drop').classList.remove('over'); if (!$('busy').hidden) return; const items = [...(e.dataTransfer?.items || [])]; const files = dropped(items); if ($('make').hidden) show('make'); try { await add(await files); } catch { oops('That folder couldn’t be opened. Try the “Choose folder” button.'); } });

  // ---------------------------------------------------------------- counting
  function count(files, year, progress) {
    const src = $('worker-code')?.textContent; let w = null;
    try { if (src) w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); } catch { w = null; }
    if (!w) return countFiles(files.map(([path, file]) => wrap(path, file)), year, { progress });
    S.worker = w; return new Promise((ok, no) => { w.onmessage = ({ data: d }) => { if (d.p !== undefined) progress(d.p); else { w.terminate(); S.worker = null; if (d.error) no(new Error(d.error)); else ok(d.done); } }; w.onerror = e => { w.terminate(); S.worker = null; no(new Error(e.message || 'The counting stopped.')); }; w.postMessage({ files, year }); });
  }
  $('run').onclick = async () => {
    const year = Number($('year').value), name = $('name').value.trim() || 'You', bar = $('busy').querySelector('.bar'), id = S.job = {}; oops(''); show('busy');
    try {
      const { part, notes } = await count([...S.files], year, p => { const n = Math.round(p * 100); bar.firstElementChild.style.width = n + '%'; bar.setAttribute('aria-valuenow', n); $('busy-text').textContent = `Reading your files: ${n}%`; });
      if (S.job !== id) return; if (!part.you.prompts) { show('make'); oops(`No messages from ${year} in those files. ${notes.join(' ')}`); return; } S.sample = false; open(part, { name }, notes);
    } catch (e) { if (S.job === id) { show('make'); oops(e.message); } } finally { bar.firstElementChild.style.width = '0'; }
  };
  $('stop').onclick = () => { S.job = null; S.worker?.terminate(); S.worker = null; show('make'); };
  const demo = () => { S.sample = true; open(sample(thisYear), { name: 'Sam' }, ['This is a sample. Sam doesn’t exist, and neither do these numbers.']); };
  $('go-make').onclick = () => { show('make'); $('files').focus({ preventScroll: true }); }; $('go-sample').onclick = demo; $('peek').onclick = demo; $('back-home').onclick = () => show('home');
  $('again').onclick = () => { S.D = null; S.files.clear(); got(); if (sound.on) $('sound').click(); show('home'); };

  Promise.all(FACES.map(f => document.fonts.load(f))).catch(() => {}).then(() => {
    const data = $('retro-data'); if (data) { const d = JSON.parse(data.textContent); open(d.parts ? merge(d.parts) : d.part, { name: d.name, tips: d.tips }, d.notes || []); return; }
    const c = $('peek').firstElementChild, D = facts(sample(thisYear), { name: 'Sam' }); draw(c.getContext('2d'), 'days', D, { scale: 600 / W });
  });
}
export const wrap = (path, file) => ({ path, size: file.size, bytes: async () => new Uint8Array(await file.arrayBuffer()), async *chunks() { const r = file.stream().getReader(); for (;;) { const { done, value } = await r.read(); if (done) return; yield value; } } });
