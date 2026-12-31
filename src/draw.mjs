// In Retro-Prompt: draws the slides on a canvas, 1080 x 1920, as if on a home computer from 1995.
// Every slide is a function of the facts and the time since it opened, so the same code makes the picture people save.
import { num, money, CROWD, SITE } from './facts.mjs';

export const W = 1080;
export const H = 1920;
const C = { desk: '#0B7B7B', face: '#C4C8CC', sh: '#84898E', dk: '#0B0B0B', navy: '#0B0B84', yel: '#FFD93B', red: '#E0262C', cy: '#69D6D3', blu: '#1F47D8', deep: '#0B0B6B', amber: '#FF9B21', ink: '#24282C', green: '#3CFF6B', white: '#FFFFFF' };
const UI = '"Jersey 20", "Arial Narrow", Arial, sans-serif', BIG = '"Jersey 10", "Arial Narrow", Arial, sans-serif', TERM = 'VT323, "Courier New", monospace';
export const FACES = ['64px "Jersey 20"', '64px "Jersey 10"', '64px VT323'];
const still = t => !Number.isFinite(t);
const go = (t, from, to) => (still(t) ? 1 : Math.max(0, Math.min(1, (t - from) / (to - from))));
const ease = x => 1 - (1 - x) ** 3;
const PAL = { '#': C.dk, y: C.yel, w: C.white, r: C.red, b: C.blu, c: C.cy, g: C.sh, l: '#2FA84F', k: '#8A5A2B', o: C.amber };
const ICON = {
  owl: '................|..#..........#..|..##........##..|..#k########k#..|..#kkkkkkkkkk#..|..#kwwwkkwwwk#..|..#kw#wkkw#wk#..|..#kwwwyywwwk#..|..#kkkkyykkkk#..|..#koookkoook#..|..#kkooooookk#..|..#koookkoook#..|...#kkkkkkkk#...|....########....|.....y.yy.y.....|................',
  bird: '................|.......y........|..y....y....y...|...y.......y....|.....yyyyy......|....yyyyyyy.....|.y.yyyyyyyyy.y..|...yyyyyyyyy....|################|................|....###.........|...#bbb#........|..#bwbb##oo.....|..#bbbbbb#......|...#bbbb#.......|....#.#.........',
  weekend: '................|......rrrr......|....rrwwwwrr....|...rwwrrrrwwr...|..rwwrrrrrrwwr..|..rwrrrrrrrrwr..|.......#........|.......#........|.......#........|.......#....yy..|.......#...yyyy.|.......#...yyyy.|.......#....yy..|kkkkkkkkkkkkkkkk|yyyyyyyyyyyyyyyy|cccccccccccccccc',
  sysop: '................|.....######.....|.....#cccc#.....|.....#cccc#.....|.....######.....|.......##.......|.......##.......|..############..|..#....##....#..|.####.####.####.|.#cc#.#cc#.#cc#.|.#cc#.#cc#.#cc#.|.####.####.####.|..##...##...##..|................|................',
  webmaster: '................|.....######.....|...##bbllbb##...|..#bbllllbbbb#..|..#blllllbblb#..|.#bbllllbbbllb#.|.#bbbllbbbbllb#.|.#bbbblbbbbllb#.|.#bbbbllbbblbb#.|.#bbbllllbbbbb#.|..#bblllllbbb#..|..#bbblllbbbb#..|...##bbllbb##...|.....######.....|................|................',
  speed: '................|........yyy.....|.......yyy......|......yyy.......|.....yyy........|....yyyyyyy.....|.......yyy......|......yyy.......|.....yyy........|....yyyyyyy.....|.......yyy......|......yy........|.....yy.........|....yy..........|....y...........|................',
  novel: '................|................|.######..######.|.#wwwww##wwwww#.|.#w###w##w###w#.|.#wwwww##wwwww#.|.#w###w##w###w#.|.#wwwww##wwwww#.|.#w###w##w##ww#.|.#wwwww##wwwww#.|.#wwwww##wwwww#.|.######..######.|.rrrrrrrrrrrrrr.|................|................|................',
  debug: '................|....#......#....|.....#....#.....|......####......|.....#rrrr#.....|..#.#rr##rr#.#..|...##rr##rr##...|....#r#rr#r#....|..###rr##rr###..|....#r#rr#r#....|...##rr##rr##...|..#.#rr##rr#.#..|.....#rrrr#.....|......####......|................|................',
  library: '................|....#####.......|...#ccccc#......|..#cwwcccc#.....|.#cwwcccccc#....|.#cwccccccc#....|.#ccccccccc#....|.#ccccccccc#....|..#ccccccc#.....|...#ccccc##.....|....#####kk#....|.........#kk#...|..........#kk#..|...........#kk#.|............##..|................',
  penpal: '................|................|.##############.|.#ww########ww#.|.#w#wwwwwwww#w#.|.#ww#wwwwww#ww#.|.#www#wwww#www#.|.#wwww#rr#wwww#.|.#www#wrrw#www#.|.#ww#wwwwww#ww#.|.#w#wwwwwwww#w#.|.##############.|................|................|................|................',
  regular: '................|.....w...w......|......w...w.....|.....w...w......|................|..##########....|..#wwwwwwww###..|..#wrrrrrrw#.#..|..#wwwwwwww#.#..|..#wrrrrrrw#.#..|..#wwwwwwww###..|..#wwwwwwww#....|...#wwwwww#.....|....######......|..############..|................',
  power: '................|.##############.|.#gggggggggggg#.|.#g##########g#.|.#g#l########g#.|.#g##l#######g#.|.#g###l######g#.|.#g##l#######g#.|.#g#l##llll##g#.|.#g##########g#.|.#gggggggggggg#.|.##############.|......#gg#......|....########....|................|................',
};
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const SBOX = { a: [3, 1, 7, 2], b: [10, 2.5, 2, 8], c: [10, 12.5, 2, 8], d: [3, 20, 7, 2], e: [1, 12.5, 2, 8], f: [1, 2.5, 2, 8], g: [3, 10.5, 7, 2] };
const capOf = {}, tiles = {};

class Pen {
  constructor(ctx, t, o) { Object.assign(this, { c: ctx, t, dry: false, hot: [], priv: !!o.private, state: o.state || {}, saving: !!o.saving, px: o.px || 1, nav: o.nav }); }
  use(size, face) { this.c.font = `${size}px ${face}`; }
  cap(size, face) { if (!capOf[face]) { this.use(200, face); capOf[face] = (this.c.measureText('H').actualBoundingBoxAscent || 124) / 200; } return size * capOf[face]; }
  rect(x, y, w, h, f) { if (this.dry || w <= 0 || h <= 0) return; this.c.fillStyle = f; this.c.fillRect(x, y, w, h); }
  raised(x, y, w, h, s = 5, f = C.face) { this.rect(x, y, w, h, C.dk); this.rect(x, y, w - s, h - s, C.white); this.rect(x + s, y + s, w - 2 * s, h - 2 * s, C.sh); this.rect(x + s, y + s, w - 3 * s, h - 3 * s, f); }
  sunk(x, y, w, h, f = C.white, s = 4) { this.rect(x, y, w, h, C.white); this.rect(x, y, w - s, h - s, C.sh); this.rect(x + s, y + s, w - 2 * s, h - 2 * s, C.dk); this.rect(x + 2 * s, y + 2 * s, w - 3 * s, h - 3 * s, f); }
  wide(s, size, face = UI) { this.use(size, face); return this.c.measureText(s).width; }
  fit(s, max, size, face = UI) { const w = this.wide(s, size, face); return w > max ? size * max / w : size; }
  text(s, x, y, size, { color = C.dk, face = UI, align = 'left', max } = {}) {
    if (max) size = this.fit(s, max, size, face);
    if (this.dry) return size;
    this.use(size, face); this.c.fillStyle = color; this.c.textAlign = align; this.c.textBaseline = 'alphabetic'; this.c.fillText(s, x, y); return size;
  }
  big(s, x, y, w, size = 292, o = {}) { size = this.fit(s, w, size, BIG); const h = this.cap(size, BIG); this.text(s, o.align === 'center' ? x + w / 2 : x, y + h, size, { face: BIG, ...o }); return y + h; } // y is the top of the capitals
  lines(s, w, size, face = UI) {
    const out = []; let line = '';
    for (const word of String(s).split(/\s+/)) { const next = line ? line + ' ' + word : word; if (line && this.wide(next, size, face) > w) { out.push(line); line = word; } else line = next; }
    if (line) out.push(line); return out;
  }
  para(s, x, y, w, size = 70, { face = UI, lh = face === TERM ? 1 : 1.04, max = 9, align = 'left', ...o } = {}) {
    let l = this.lines(s, w, size, face);
    if (l.length > 1 && l[l.length - 1].length < 7 && l.length <= max) { const tight = this.lines(s, w * 0.9, size, face); if (tight.length === l.length) l = tight; } // no lonely last word
    if (l.length > max) { l = l.slice(0, max); l[max - 1] = l[max - 1].replace(/[\s,.;]*\S*$/, '…'); }
    const h = this.cap(size, face); l.forEach((q, i) => this.text(q, align === 'center' ? x + w / 2 : x, y + h + i * size * lh, size, { face, align, ...o }));
    return y + h + (l.length - 1) * size * lh + size * 0.16;
  }
  desk() {
    this.rect(0, 0, W, H, C.desk);
    if (this.dry) return; const s = Math.max(2, Math.round(10 * this.px)); let k = tiles[s];
    if (!k) { k = tiles[s] = document.createElement('canvas'); k.width = k.height = 2 * s; const q = k.getContext('2d'); q.fillStyle = 'rgba(0,0,0,.1)'; q.fillRect(0, 0, s, s); q.fillRect(s, s, s, s); }
    this.c.save(); this.c.scale(1 / this.px, 1 / this.px); this.c.fillStyle = this.c.createPattern(k, 'repeat'); this.c.fillRect(0, 0, W * this.px, H * this.px); this.c.restore();
  }
  win(x, y, w, h, title) {
    this.raised(x, y, w, h, 5); this.rect(x + 13, y + 13, w - 28, 78, C.navy); this.text(title, x + 34, y + 72, 69, { color: C.white, max: w - 270 });
    for (let i = 0; i < 3; i++) {
      const bx = x + w - 207 + i * 62, by = y + 24; this.raised(bx, by, 56, 54, 3);
      if (i === 0) this.rect(bx + 13, by + 36, 26, 7, C.dk); if (i === 1) { this.rect(bx + 13, by + 11, 28, 30, C.dk); this.rect(bx + 17, by + 20, 20, 17, C.face); }
      if (i === 2) for (let k = 0; k < 6; k++) { this.rect(bx + 14 + k * 4, by + 13 + k * 4, 8, 5, C.dk); this.rect(bx + 34 - k * 4, by + 13 + k * 4, 8, 5, C.dk); }
    }
  }
  btn(x, y, w, label, main, h = 104) { this.rect(main ? x - 5 : x, main ? y - 5 : y, main ? w + 10 : 0, main ? h + 10 : 0, C.dk); this.raised(x, y, w, h, 5); this.text(label, x + w / 2, y + h / 2 + 22, 69, { align: 'center', max: w - 40 }); return y + h; }
  task(name) {
    const y = H - 124; this.rect(0, y, W, 124, C.face); this.rect(0, y + 4, W, 4, C.white);
    this.raised(20, y + 20, 296, 88, 4); this.text('>_', 48, y + 84, 63, { color: C.navy }); this.text('Prompt', 118, y + 84, 63);
    const right = this.priv ? 'Private' : '11:59 PM'; this.sunk(W - 256, y + 20, 238, 88, this.priv ? C.yel : C.face, 3); this.text(right, W - 137, y + 84, 63, { align: 'center' });
    this.sunk(336, y + 20, W - 256 - 336 - 18, 88, '#D5D8DB', 3); this.text(this.saving ? 'In Retro-Prompt' : name, 362, y + 84, 63, { max: W - 256 - 336 - 70 });
  }
  progress() {
    if (!this.nav || this.saving) return; const { i, n } = this.nav, gap = 12, w = (W - 88 - gap * (n - 1)) / n;
    for (let k = 0; k < n; k++) this.rect(44 + k * (w + gap), 34, w, 18, k <= i ? C.white : 'rgba(0,0,0,.45)');
  }
  // A window as tall as its contents, centred. The body draws from y down and returns where it ended.
  panel(title, body, { w = 972, top = 88, bottom = 1772, task = title } = {}) {
    this.desk(); const x = (W - w) / 2, pad = 44; this.dry = true; const h0 = body(x + pad, 0, w - 2 * pad); this.dry = false;
    const h = 91 + 40 + h0 + 48, room = bottom - top, k = Math.min(1, room / h), y = top + (room - h * k) / 2;
    this.c.save(); if (k < 1) { this.c.translate(W / 2, y); this.c.scale(k, k); this.c.translate(-W / 2, -y); }
    this.win(x, y, w, h, title); this.hot = []; body(x + pad, y + 131, w - 2 * pad); if (k < 1) for (const a of this.hot) { a.x = W / 2 + (a.x - W / 2) * k; a.y = y + (a.y - y) * k; a.w *= k; a.h *= k; }
    this.c.restore(); this.task(task);
  }
  icon(name, x, y, cell) { ICON[name].split('|').forEach((r, j) => [...r].forEach((q, i) => { if (PAL[q]) this.rect(x + i * cell, y + j * cell, cell + 0.6, cell + 0.6, PAL[q]); })); }
  row(label, value, x, y, w, size = 70, color = C.navy) { const v = this.wide(value, size), b = y + this.cap(size, UI); this.text(label, x, b, size, { max: w - v - 30 }); this.text(value, x + w, b, size, { align: 'right', color }); return b + 27; }
  bar(x, y, w, share, t = 1) { this.sunk(x, y, w, 58); const n = 25, s = (w - 26) / n; for (let i = 0; i < Math.round(n * share * t); i++) this.rect(x + 14 + i * s, y + 14, s - 6, 32, C.navy); return y + 58; }
}

const count = (p, v, a = 100, b = 1100) => num(v * ease(go(p.t, a, b)));
const S = {};

S.boot = (p, D) => {
  p.desk(); const word = ['In', 'Retro-', 'Prompt'], n = still(p.t) ? 99 : Math.floor(p.t / 55); let k = 0, end = [54, 0];
  word.forEach((w, i) => { const part = w.slice(0, Math.max(0, n - k)); k += w.length; const y = 470 + i * 222; p.text(part, 68, y + 14, 330, { face: BIG, color: '#064444' }); p.text(part, 54, y, 330, { face: BIG, color: C.white }); if (part) end = [54 + p.wide(part, 330, BIG), y]; });
  if (still(p.t) || p.t % 1100 < 620) p.rect(end[0] + 18, end[1] - 178, 96, 178, C.yel);
  if (go(p.t, 850, 860) === 1) p.text(`${D.name}’s ${D.year} with Claude`, 54, 1092, 104, { face: TERM, color: '#FFE57A', max: 972 });
  if (go(p.t, 1100, 1110) < 1) return p.task('retro-prompt.exe');
  p.win(54, 1166, 972, 560, 'retro-prompt.exe'); p.rect(67, 1267, 944, 442, '#000');
  const what = D.chats ? `${num(D.chats)} chats` : `${num(D.sessions)} sessions`, dots = s => `${s} ${'.'.repeat(Math.max(3, 25 - s.length))} OK`;
  const l = [`C:\\${D.year}>retro-prompt /${D.name.toLowerCase().replace(/\s+/g, '')}`, dots(`Reading ${D.passed} days`), dots(`Reading ${what}`), dots('Judging you'), 'Tap to start'];
  l.forEach((q, i) => { if (go(p.t, 1200 + i * 330, 1210 + i * 330) === 1) p.text(q, 96, 1346 + i * 78, 78, { face: TERM, color: '#E8E8E8', max: 890 }); });
  p.task('retro-prompt.exe');
};

S.days = (p, D) => p.panel(`Defragmenting ${D.year}`, (x, y, w) => {
  y = p.big(`${count(p, D.used)} day${D.used === 1 ? '' : 's'}`, x, y, w, 292) + 46;
  y = p.para(D.run.n > 1 ? `Longest run: ${num(D.run.n)} days in a row, ${D.run.when}.` : 'A few good days can beat many long ones.', x, y, w) + 26;
  const cols = 23, gap = 5, s = (w - 36 - gap * (cols - 1)) / cols, rows = Math.ceil(D.len / cols), h = rows * (s + gap) - gap + 36, show = D.len * go(p.t, 150, 1500);
  const f = [['#EDEFF0', '#B7BCC1'], [C.cy, '#2E9C99'], [C.blu, '#0E2A90'], [C.deep, '#000'], [C.red, '#7A0F12']]; p.sunk(x, y, w, h);
  for (let i = 0; i < D.len; i++) { const [a, b] = f[i < show ? D.levels[i] : 0], cx = x + 18 + (i % cols) * (s + gap), cy = y + 18 + Math.floor(i / cols) * (s + gap); p.rect(cx, cy, s, s, b); p.rect(cx + 2.5, cy + 2.5, s - 5, s - 5, a); }
  y += h + 26; [['Quiet day', 0], ['A few prompts', 1], ['Busy', 2], ['Very busy', 3], ['Biggest day', 4]].forEach(([q, c], i) => { const cx = x + (i % 2) * (w / 2), cy = y + Math.floor(i / 2) * 60; p.rect(cx, cy, 42, 42, C.dk); p.rect(cx + 3, cy + 3, 36, 36, f[c][0]); p.text(q, cx + 60, cy + 38, 58); }); y += 180;
  if (D.first) y = p.para(`First prompt: ${D.first.day} at ${D.first.time}.`, x, y + 6, w, 62) + 12;
  if (p.priv && D.first?.text) { const t = `“${D.first.text}”`, n = Math.min(2, p.lines(t, w - 60, 62, TERM).length), bh = 34 + n * 62; p.sunk(x, y, w, bh); p.para(t, x + 30, y + 24, w - 60, 62, { face: TERM, max: 2 }); y += bh + 16; }
  y = p.para(`${D.usedPct}% of the year used`, x, y + 4, w, 54, { color: C.ink }) + 4; return p.bar(x, y, w, D.usedPct / 100, go(p.t, 150, 1500));
});

S.guess = (p, D) => p.panel('Quick question', (x, y, w) => {
  const pick = p.state.guess, done = pick !== undefined;
  p.rect(x + 6, y, 176, 150, C.dk); p.rect(x + 14, y + 8, 160, 134, C.white); p.rect(x + 50, y + 142, 40, 34, C.dk); p.rect(x + 58, y + 132, 24, 32, C.white); p.text('?', x + 94, y + 124, 176, { face: BIG, color: C.blu, align: 'center' });
  const e = p.para(`How many hours did you spend with Claude in ${D.year}?`, x + 226, y + 4, w - 226, 84); y = Math.max(y + 190, e) + 50;
  D.options.forEach((o, i) => {
    const on = done && pick === i, good = done && o.right, h = 168; p.raised(x, y, w, h, 5, good ? C.yel : on ? '#D5D8DB' : C.face);
    p.rect(x + 40, y + 58, 52, 52, C.dk); p.rect(x + 46, y + 64, 40, 40, C.white); if (on) p.rect(x + 56, y + 74, 20, 20, C.dk);
    p.text(o.text, x + 130, y + 112, 92); if (good) p.text('Correct', x + w - 40, y + 108, 70, { align: 'right', color: C.navy }); else if (on) p.text('Nope', x + w - 40, y + 108, 70, { align: 'right', color: C.red });
    if (!p.dry) p.hot.push({ x, y, w, h, act: 'guess', i, label: o.text }); y += h + 26;
  });
  const said = !done ? 'Pick one. Nobody is watching.' : D.options[pick].right ? 'You know yourself a little too well.' : D.options.find(o => o.right) && D.hours > parseFloat(D.options[pick].text.replace(/,/g, '')) ? 'It was more. It’s always more.' : 'It was less. Somebody has an inflated sense of screen time.';
  return p.para(said, x, y + 18, w, 70, { max: 2 });
}, { task: 'Quick question' });

S.hours = (p, D) => p.panel('Date/Time Properties', (x, y, w) => {
  y = p.big(`${D.hours >= 10 ? count(p, D.hours) : D.hoursText} hours`, x, y, w, 270) + 46;
  y = p.para(D.titanic >= 1.95 ? `give or take. You could have watched Titanic ${num(D.titanic)} times instead.` : D.titanic >= 1 ? 'give or take. You could have watched Titanic instead.' : 'give or take. That’s not even one Titanic.', x, y, w) + 40;
  const r = 186, cx = x + r + 8, cy = y + r + 8, c = p.c; if (!p.dry) {
    c.fillStyle = C.dk; c.beginPath(); c.arc(cx, cy, r + 8, 0, 7); c.fill(); c.fillStyle = C.white; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.save(); c.translate(cx, cy); c.rotate(a); c.fillStyle = i % 3 ? C.sh : C.navy; c.fillRect(-6, -r + 14, 12, i % 3 ? 20 : 38); c.restore(); }
    const turn = ease(go(p.t, 100, 1300)), hand = (a, l, b, f) => { c.save(); c.translate(cx, cy); c.rotate(a); c.fillStyle = f; c.fillRect(-b / 2, -l, b, l + 18); c.restore(); };
    hand((D.peak % 12) * Math.PI / 6 * turn, r * 0.52, 20, C.dk); hand(Math.PI * 4 * turn, r * 0.8, 12, C.dk); c.fillStyle = C.red; c.fillRect(cx - 13, cy - 13, 26, 26);
  }
  const bx = x + 2 * r + 60, bw = w - 2 * r - 60, bh = 330, top = Math.max(...D.hourly, 1), s = bw / 24; p.sunk(bx, y, bw, bh + 24);
  for (let i = 0; i < 24; i++) { const h = (bh - 24) * D.hourly[i] / top * ease(go(p.t, 200 + i * 20, 900 + i * 20)); p.rect(bx + 14 + i * (s - 1.1), y + bh + 4 - h, s - 6, h, i === D.peak ? C.red : C.navy); }
  ['12 AM', 'noon', '11 PM'].forEach((q, i) => p.text(q, bx + [8, bw / 2, bw - 8][i], y + bh + 74, 48, { align: ['left', 'center', 'right'][i], color: C.ink })); y += 2 * r + 60;
  y = p.para(`Busiest hour: ${D.peakText}.`, x, y, w, 72) + 14;
  if (D.late) y = p.para(`Latest night: ${D.late.time} on ${D.late.day}. Go to bed.`, x, y, w, 72);
  return y;
});

function tower(p, x, ground, h) { // the CN Tower in 110 steps, x is its middle
  const u = h / 110, r = (a, b, w, k, f) => p.rect(x + a * u, ground - h + b * u, Math.max(w * u, 1), Math.max(k * u, 1), f), Q = [8, 8, 8, 8, 8, 9, 9, 9], V = [12, 10, 9, 8, 7, 6, 5, 4]; let y = 110;
  for (let i = 0; i < 8; i++) { y -= Q[i]; r(-V[i] / 2, y, V[i], Q[i] + .3, '#E4E7EA'); r(V[i] * .18, y, V[i] * .32, Q[i] + .3, '#9FA6AD'); }
  r(-7, 40, 14, 3, '#E4E7EA'); r(3, 40, 4, 3, '#9FA6AD'); r(-6, 37, 12, 3, C.red); r(-4, 35, 8, 2, '#E4E7EA'); r(-1.5, 22, 3, 13, '#E4E7EA'); r(-3, 19, 6, 3, '#E4E7EA'); r(-1, 8, 2, 11, C.red); r(-.5, 0, 1, 8, '#E4E7EA');
}
S.words = (p, D) => p.panel('Printing your year', (x, y, w) => {
  y = p.big(count(p, D.words), x, y, w, 270) + 44;
  y = p.para(`words from Claude. Printed as one long strip, that’s ${D.height}.`, x, y, w) + 24;
  const h = 560, g = y + h - 40, room = h - 90, tall = D.towers >= 1 ? room / D.towers : room, long = D.towers >= 1 ? room : room * D.towers, grow = ease(go(p.t, 200, 1700)); p.rect(x, y, w, h, '#0B0B55');
  [[60, 80], [150, 260], [230, 50], [420, 150], [500, 330], [850, 100], [840, 400], [90, 420], [470, 470], [380, 260], [300, 170]].forEach(([a, b]) => p.rect(x + a * w / 896, y + b, 9, 9, C.white)); p.rect(x, g, w, 40, C.desk);
  tower(p, x + w * .27, g, tall); const sx = x + w * .6, sw = 158, L = long * grow; p.rect(sx, g - L, sw, L, C.white);
  for (let k = 0; k * 44 < L; k += 2) { const a = Math.min(44, L - k * 44); p.rect(sx + 26, g - k * 44 - a, sw - 52, a, '#BFE8C6'); } for (let k = 0; k * 36 < L - 20; k++) { p.rect(sx + 9, g - 26 - k * 36, 9, 12, '#0B0B55'); p.rect(sx + sw - 18, g - 26 - k * 36, 9, 12, '#0B0B55'); }
  p.text('553 m', x + w * .27 + Math.max(70, tall * .08), g - Math.min(tall, room) + (tall > 80 ? 40 : -8), 56, { color: C.yel }); p.text(`${num(D.metres)} m`, sx - 22, Math.max(y + 54, Math.min(g - L + 46, g - 8)), 56, { color: C.white, align: 'right', max: w * .3 }); y += h + 24;
  const n = Math.min(D.floppies, 8), fs = 54, label = `or ${num(D.floppies)} ${D.floppies === 1 ? 'floppy' : 'floppies'}`;
  for (let i = 0; i < n; i++) { const a = x + i * (fs + 9); p.rect(a, y, fs, fs, C.navy); p.rect(a + 13, y, 27, 18, C.face); p.rect(a + 31, y + 4, 5, 10, C.dk); p.rect(a + 9, y + 27, 36, 27, C.white); p.rect(a + 14, y + 35, 26, 4, C.sh); p.rect(a + 14, y + 44, 26, 4, C.sh); }
  p.text(label, x + n * (fs + 9) + 14, y + 48, 70, { max: w - n * (fs + 9) - 14 }); y += fs + 32;
  if (D.typed > 100) y = p.para(`You typed ${num(D.typed)} back. At 40 words a minute, that’s ${D.typedHours >= 1.5 ? num(D.typedHours) + ' hours' : num(D.typedHours * 60) + ' minutes'} of typing.`, x, y, w, 62) + 8;
  return p.para(`${num(D.pages)} pages × 27.9 cm = ${num(D.metres)} m`, x, y, w, 52, { color: C.ink });
});

function pc(p, x, y, u) { p.rect(x + 2 * u, y, 18 * u, 14 * u, '#E9EBED'); p.rect(x + 4 * u, y + 2 * u, 14 * u, 10 * u, C.dk); [[5, 4], [6, 5], [5, 6]].forEach(([a, b]) => p.rect(x + a * u, y + b * u, 2 * u, u, C.yel)); p.rect(x + 9 * u, y + 7 * u, 4 * u, u, C.yel); p.rect(x, y + 15 * u, 22 * u, 5 * u, '#E9EBED'); p.rect(x, y + 19 * u, 22 * u, u, C.sh); p.rect(x + 13 * u, y + 16 * u, 7 * u, u, C.dk); }
S.modem = (p, D) => p.panel('Dial-Up Networking', (x, y, w) => {
  const u = 9; pc(p, x, y + 6, u); pc(p, x + w - 22 * u, y + 6, u); const a = x + 22 * u + 24, b = x + w - 22 * u - 24, n = 11; for (let i = 0; i < n; i++) { const on = still(p.t) ? i < 4 : (Math.floor(p.t / 130) - i + 44) % n < 3; p.rect(a + i * (b - a) / n, y + 84, 24, 24, on ? C.navy : '#A7ACB1'); }
  y += 236; y = p.big(D.modem, x, y, w, 270) + 46;
  y = p.para('is how long a 28.8k modem would need for everything Claude read and wrote for you.', x, y, w) + 18; y = p.row('Tokens', D.tokensText, x, y, w, 72) + 6;
  y = p.para(`Downloading ${D.year}…`, x, y, w, 58, { color: C.ink }) + 6; y = p.bar(x, y, w, .08, go(p.t, 300, 4000)) + 34;
  y = p.para(D.reread >= 25 ? `${D.reread}% of it was Claude re-reading what you’d already said. Please don’t pick up the phone.` : 'Please don’t pick up the phone.', x, y, w) + 12;
  return D.guess ? p.para('Chats don’t come with token counts, so their share is a guess from their length.', x, y + 6, w, 52, { color: C.ink }) : y;
});

S.bill = (p, D) => p.panel('Unregistered version', (x, y, w) => {
  y = p.para(D.used > 30 ? `This is day ${num(D.used)} of your 30-day free trial.` : `This is day ${num(D.used)} of your free trial.`, x, y, w, 76) + 26; y = p.para('At pay-per-use prices, your year comes to', x, y, w, 70) + 34;
  p.sunk(x, y, w, 300); p.big('US' + (D.usd >= 100 ? '$' + count(p, D.usd, 200, 1700) : D.usdText), x + 34, y + 56, w - 68, 290, { align: 'center', color: C.navy }); y += 338;
  const h = D.aolHours >= 1 ? `In 1995 that bought ${num(D.aolHours)} hours of America Online${D.win95 >= 1.5 ? `, or ${num(D.win95)} copies of Windows 95` : ''}.` : 'In 1995 that didn’t even buy an hour of America Online.'; y = p.para(h, x, y, w, 74) + 44;
  const half = (w - 36) / 2; p.btn(x, y, half - 60, 'Register', true); y = p.btn(x + half - 24, y, half + 60, `Remind me in ${D.year + 1}`) + 40;
  return p.para(D.code && D.chatShare > .01 ? 'Claude Code from its own token counts; chats are a rough guess. This is what the API would have charged, not what you paid.' : D.code ? 'From Claude Code’s own token counts. This is what the API would have charged, not what you paid.' : 'A rough guess from the length of your chats. This is what the API might have charged, not what you paid.', x, y, w, 52, { color: C.ink });
});

S.weeks = (p, D) => p.panel('System Monitor', (x, y, w) => {
  y = p.big(D.big.day, x, y, w, 270) + 46; y = p.para(`was your biggest day, a ${D.big.wday} with ${num(D.big.n)} prompts.`, x, y, w) + 30;
  const h = 460, top = Math.max(...D.weeks, 1), bw = (w - 40) / 53, at = Math.floor(D.big.i / 7); p.sunk(x, y, w, h, '#001A08'); for (let i = 1; i < 6; i++) p.rect(x + 12, y + i * h / 6, w - 20, 2, '#0B5A2A'); for (let i = 1; i < 12; i++) p.rect(x + i * w / 12, y + 12, 2, h - 20, '#0B5A2A');
  D.weeks.forEach((v, i) => { const k = (h - 110) * v / top * ease(go(p.t, 100 + i * 22, 500 + i * 22)); p.rect(x + 20 + i * bw, y + h - 14 - k, bw - 3, k, i === at ? C.yel : C.green); });
  p.text('Prompts a week', x + 28, y + 62, 54, { color: C.green }); y += h + 12; ['Jan', 'Apr', 'Jul', 'Oct', 'Dec'].forEach((m, i) => p.text(m, x + [0, .25, .5, .75, 1][i] * w, y + 40, 50, { align: i === 4 ? 'right' : 'left', color: C.ink })); y += 82;
  const d = 'SMTWTFS', s = w / 7, best = Math.max(...D.dow, 1); for (let i = 0; i < 7; i++) { const k = 130 * D.dow[i] / best; p.rect(x + i * s + 10, y + 130 - k, s - 20, k, D.dow[i] === best ? C.red : C.navy); p.text(d[i], x + i * s + s / 2, y + 184, 56, { align: 'center' }); }
  y += 224; return p.para(`Your weekday is ${D.wday}. Your month was ${D.month}.`, x, y, w, 70);
});

S.topics = (p, D) => p.panel('Exploring your year', (x, y, w) => {
  y = p.para('What you two talked about', x, y, w, 84) + 30; const h = D.topics.length * 128 + 34, top = D.topics[0].pct; p.sunk(x, y, w, h);
  D.topics.forEach((t, i) => { const a = y + 26 + i * 128; p.rect(x + 30, a + 10, 40, 14, '#C79A1E'); p.rect(x + 30, a + 20, 92, 62, '#C79A1E'); p.rect(x + 34, a + 26, 84, 52, C.yel); p.text(t.name, x + 150, a + 48, 66, { max: w - 320 }); p.text(`${t.pct}%`, x + w - 34, a + 58, 80, { align: 'right', color: C.navy }); p.rect(x + 150, a + 66, (w - 350) * t.pct / top * ease(go(p.t, 150 + i * 120, 800 + i * 120)), 20, C.blu); }); y += h + 34;
  if (D.opener) y = p.para(`You opened ${num(D.opener.n)} prompts with “${D.opener.text}”.${/^can|^could|^will/.test(D.opener.text) ? ' It could.' : ''}`, x, y, w) + 18;
  if (D.quick) y = p.para(`${num(D.quick.n)} of your messages were three words or fewer. The favourite: “${D.quick.text}”.`, x, y, w) + 8; return y;
});

S.manners = (p, D) => {
  const n = 9, w = 886, step = 66, x = 22 + n * 17, y = 92 + n * step, title = D.please ? 'Too polite' : 'Not polite', tx = x + 256, tw = w - 296;
  const body = () => {
    let k = p.big(num(D.please), tx, y + 132, tw, 270) + 42; k = p.para(D.please ? `time${D.please === 1 ? '' : 's'} you typed “please”. Claude would have done it anyway.` : 'times you typed “please”. Claude noticed.', tx, k, tw) + 26;
    k = Math.max(k, y + 500); p.rect(x + 40, k, w - 80, 3, C.sh); k += 26;
    k = p.para([`${num(D.thanks)} thank-you${D.thanks === 1 ? '' : 's'}`, D.sorry ? `${num(D.sorry)} ${D.sorry === 1 ? 'sorry' : 'sorries'}` : '', D.caps ? `${num(D.caps)} message${D.caps === 1 ? '' : 's'} IN ALL CAPS` : 'no shouting'].filter(Boolean).join(', ') + '.', x + 44, k, w - 88, 64) + 14;
    if (D.right) k = p.para(D.right === 1 ? 'Claude told you “you’re right” once. Savour it.' : `Claude told you “you’re right” ${num(D.right)} times. You weren’t always.`, x + 44, k, w - 88, 64, { max: 2 });
    return k + 34;
  };
  p.dry = true; const foot = body(); p.dry = false; p.desk();
  for (let i = 0; i < n; i++) if (still(p.t) || p.t > 250 + i * 85) p.win(22 + i * 17, 92 + i * step, w, 560, title);
  if (go(p.t, 1080, 1090) === 1) { p.win(x, y, w, foot - y + 140, title); const c = p.c, ix = x + 44, iy = y + 138;
    c.fillStyle = C.dk; c.beginPath(); c.moveTo(ix + 92, iy - 6); c.lineTo(ix + 190, iy + 170); c.lineTo(ix - 6, iy + 170); c.fill(); c.fillStyle = C.yel; c.beginPath(); c.moveTo(ix + 92, iy + 18); c.lineTo(ix + 170, iy + 158); c.lineTo(ix + 14, iy + 158); c.fill(); p.rect(ix + 82, iy + 60, 20, 56, C.dk); p.rect(ix + 82, iy + 126, 20, 18, C.dk);
    body(); p.btn(x + 150, foot, 260, 'OK', true, 96); p.btn(x + 476, foot, 260, 'Thanks', false, 96); }
  p.task(`${title} (${n + 1})`);
};

S.crash = (p, D) => p.panel('Close Program', (x, y, w) => {
  const l = ['Claude (thinking)', 'Your patience (not responding)', 'One last quick thing', 'One more last quick thing']; p.sunk(x, y, w, 336); l.forEach((q, i) => { if (i === 1) p.rect(x + 12, y + 14 + 78, w - 22, 76, C.navy); p.text(q, x + 34, y + 68 + i * 78, 66, { color: i === 1 ? C.white : C.dk, max: w - 60 }); }); y += 386;
  y = p.big(count(p, D.errors), x, y, w, 250) + 44; y = p.para('errors ran into Claude. It got up every time.', x, y, w) + 34;
  y = p.row('Times you hit Esc', num(D.esc), x, y, w, 74, C.red); y = p.row('Times it ran out of memory', num(D.compact), x, y, w, 74); y += 18;
  y = p.para(D.esc >= 50 ? 'Pressing Esc harder doesn’t make it stop faster.' : D.compact >= 20 ? 'It forgot, re-read everything, and acted like nothing happened.' : 'All in all, a stable system.', x, y, w, 66, { color: C.ink }) + 44;
  const b = (w - 48) / 3; p.btn(x, y, b, 'End Task'); p.btn(x + b + 24, y, b, 'Shut Down'); return p.btn(x + 2 * b + 48, y, b, 'Cancel', true);
}, { task: 'Close Program' });

S.system = (p, D) => p.panel('System Properties', (x, y, w) => {
  pc(p, x, y + 10, 10.5); const a = x + 280, b = w - 280; if (D.model) { let k = p.para('Main processor', a, y, b, 58, { color: C.ink }) + 22; k = p.big(D.model.name, a, k, b, 190) + 34; p.para(`${D.model.pct}% of Claude Code’s replies`, a, k, b, 58, { max: 2 }); } y += 320; p.rect(x, y, w, 3, C.sh); y += 34;
  for (const [q, v] of [['Files changed', D.files], ['Lines written', D.codeLines], ['Commands run', D.commands], ['Web searches', D.searches], ['Web pages read', D.fetches], ['Commits', D.commits]]) if (v > 0) y = p.row(q, count(p, v), x, y, w, 74);
  if (D.langs.length) { y = p.para('Speaks', x, y + 14, w, 58, { color: C.ink }) + 14; y = p.big(D.langs.join(', '), x, y, w, 130, { color: C.navy }) + 18; }
  if (p.priv && D.priv.projects.length) { y = p.para('Top projects', x, y + 18, w, 58, { color: C.ink }) + 14; for (const q of D.priv.projects.slice(0, 3)) y = p.row(q.name, `${num(q.n)} prompts`, x, y, w, 66); } return y;
});

S.away = (p, D) => {
  p.rect(0, 0, W, H, '#000'); let q = 95; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, z0 = still(p.t) ? 0.35 : p.t / 5200;
  for (let i = 0; i < 170; i++) { const a = r() * 6.283, d = 80 + r() * 900, z = (r() + z0) % 1, k = z * z * 1.7 + .05, s = 3 + z * 10; p.rect(W / 2 + Math.cos(a) * d * k, H / 2 + Math.sin(a) * d * k * 1.5, s, s, `rgba(255,255,255,${.25 + z * .75})`); }
  let y = 250; const x = 80, w = W - 160, line = (big, text, color) => { y = p.big(big, x, y, w, 250, { align: 'center', color }) + 30; y = p.para(text, x, y, w, 88, { face: TERM, align: 'center', color: '#E8E8E8' }) + 84; };
  p.rect(60, y - 60, W - 120, 1180, 'rgba(0,0,0,.6)'); y = p.para('While you were away', x, y, w, 110, { face: TERM, align: 'center', color: C.amber }) + 70;
  if (D.helpers) line(count(p, D.helpers), D.helpers === 1 ? 'helper did your bidding' : 'helpers did your bidding', C.cy); if (D.runs) line(count(p, D.runs), D.runs === 1 ? 'job ran on its own' : 'jobs ran on their own', C.yel);
  if (D.shift && D.shift.ms > 6e5) line(D.shift.h ? `${D.shift.h} h ${D.shift.m} min` : `${D.shift.m} min`, 'was the longest shift on one request', C.green); p.para('Nobody asked for a lunch break.', x, 1560, w, 88, { face: TERM, align: 'center', color: '#E8E8E8' }); p.para('Move the mouse to wake up', x, 1740, w, 62, { face: TERM, align: 'center', color: '#8C9196' });
};

S.pages = (p, D) => p.panel(`${D.name}’s Home Page`, (x, y, w) => {
  const bw = (w - 48) / 4; ['Back', 'Forward', 'Reload', 'Home'].forEach((q, i) => p.btn(x + i * (bw + 16), y, bw, q, false, 84)); y += 108; p.sunk(x, y, w, 84); p.text(`http://www.geo-prompts.example/~${D.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'you'}`, x + 26, y + 60, 60, { face: TERM, max: w - 52 }); y += 106;
  const h = 1060; p.sunk(x, y, w, h, '#0A0A3C'); let q = 7; for (let i = 0; i < 70; i++) { q = (q * 16807) % 2147483647; const a = q % Math.round(w - 40); q = (q * 16807) % 2147483647; p.rect(x + 20 + a, y + 20 + q % (h - 40), 6, 6, '#8FA0FF'); }
  const hue = [C.red, C.amber, C.yel, '#3CFF6B', C.cy, '#8FA0FF', '#FF7AD9', C.white], t = 'WELCOME!', s = 200; let a = x + (w - p.wide(t, s, BIG)) / 2; [...t].forEach((c, i) => { p.text(c, a, y + 180, s, { face: BIG, color: hue[(i + (still(p.t) ? 0 : Math.floor(p.t / 180))) % 8] }); a += p.wide(c, s, BIG); });
  let k = y + 228; const seen = D.views > 0, n = seen ? D.views : D.pagesMade, digits = String(Math.round(n * ease(go(p.t, 200, 1800)))).padStart(Math.max(7, String(n).length), '0'), cw = Math.min(100, (w - 120) / digits.length); k = p.para(seen ? 'You are visitor number' : 'Pages made with Claude', x + 40, k, w - 80, 78, { align: 'center', color: C.white }) + 24;
  p.rect(x + (w - cw * digits.length) / 2 - 10, k, cw * digits.length + 20, 160, C.sh); [...digits].forEach((c, i) => { const dx = x + (w - cw * digits.length) / 2 + i * cw; p.rect(dx + 3, k + 9, cw - 6, 142, '#111'); p.text(c, dx + cw / 2, k + 124, 150, { face: TERM, color: C.white, align: 'center' }); }); k += 196;
  if (seen) k = p.para(`across ${num(D.pagesMade)} page${D.pagesMade === 1 ? '' : 's'}, decks and docs made with Claude`, x + 60, k, w - 120, 70, { align: 'center', color: C.white }) + 34;
  if (p.priv && D.priv.topPage?.title) k = p.para(`Most visited: ${D.priv.topPage.title}`, x + 60, k, w - 120, 62, { align: 'center', color: C.yel, max: 2 }) + 24; k = Math.max(k, y + h - 300); p.rect(x + 40, k, w - 80, 74, C.yel); if (!p.dry) { const c = p.c; c.save(); c.beginPath(); c.rect(x + 40, k, w - 80, 74); c.clip(); c.fillStyle = C.dk; for (let i = -1; i < 20; i++) { c.beginPath(); const e = x + 40 + i * 88; c.moveTo(e, k + 74); c.lineTo(e + 44, k + 74); c.lineTo(e + 118, k); c.lineTo(e + 74, k); c.fill(); } c.restore(); }
  p.para('UNDER CONSTRUCTION', x + 40, k + 100, w - 80, 70, { align: 'center', color: C.yel }); p.para('Best viewed at 640 × 480', x + 40, k + 176, w - 80, 56, { align: 'center', color: '#B9C2FF' }); return y + h;
}, { task: 'Browser' });

S.type = (p, D) => p.panel('Setup', (x, y, w) => {
  const iw = 340, h = 640; p.sunk(x, y, iw, h, C.desk); p.icon(D.type.key, x + 26, y + 160 + (still(p.t) ? 0 : Math.round(Math.sin(p.t / 420)) * 9), 18); const a = x + iw + 40, b = w - iw - 40;
  let k = p.para('Setup has found your user type:', a, y + 4, b, 64, { color: C.ink }) + 34; const parts = D.type.name.split(' '), size = Math.min(...parts.map(q => p.fit(q, b, 210, BIG))); for (const q of parts) k = p.big(q, a, k, b, size, { color: C.navy }) + 34; k = p.para(D.type.line, a, k + 14, b, 68) + 24; y += Math.max(h, k - y) + 36;
  y = p.para(D.type.why, x, y, w, 72) + 18; y = p.para(`Also installed: ${D.second.name}.`, x, y, w, 62, { color: C.ink }) + 40; p.rect(x, y, w, 3, C.sh); y += 34; const bw = 280; p.btn(x + w - 2 * bw - 30, y, bw, '< Back'); return p.btn(x + w - bw, y, bw, 'Finish', true);
}, { task: 'Setup' });

function led(p, n, x, y, h) { const u = h / 23, t = String(n).padStart(3, '0'); p.rect(x, y, 43 * u, h, '#140000'); for (let k = 0; k < 3; k++) for (const q in SBOX) { const b = SBOX[q]; p.rect(x + (b[0] + 1 + k * 14) * u, y + b[1] * u, b[2] * u, b[3] * u, SEG[t[k]].includes(q) ? '#FF2D1C' : '#430805'); } }
S.rank = (p, D) => p.panel('Where you stand', (x, y, w) => {
  if (!D.rank) { // chats only: the export has no token counts, so compare messages with the published average
    const r = D.week / 25, top = Math.max(D.week, 25); y = p.big(r >= 1 ? `${r >= 10 ? num(r) : r.toFixed(1)}×` : `${num(r * 100)}%`, x, y, w, 290) + 48; y = p.para(r >= 1 ? 'as many messages as the average ChatGPT user.' : 'of what the average ChatGPT user sends. Quality over quantity.', x, y, w, 76) + 50;
    for (const [q, v, f] of [['You', D.week, C.navy], ['Average ChatGPT user', 25, C.sh]]) { p.text(q, x, y + 44, 66); p.text(`${num(v)} a week`, x + w, y + 44, 66, { align: 'right' }); y += 66; p.sunk(x, y, w, 110); p.rect(x + 14, y + 14, Math.max(14, (w - 26) * v / top * ease(go(p.t, 200, 1200))), 84, f); y += 150; }
    return p.para('The average comes from mid-2025: 2.5 billion messages a day from 700 million weekly users.', x, y, w, 52, { color: C.ink });
  }
  const n = D.rank.place; p.sunk(x, y, w, 164, C.face); led(p, n, x + 22, y + 24, 116); led(p, 100, x + w - 22 - 43 * 116 / 23, y + 24, 116); const fx = x + w / 2 - 62, c = p.c; p.raised(fx, y + 20, 124, 124, 5);
  if (!p.dry) { const cx = x + w / 2, cy = y + 80; c.fillStyle = C.dk; c.beginPath(); c.arc(cx, cy, 47, 0, 7); c.fill(); c.fillStyle = C.yel; c.beginPath(); c.arc(cx, cy, 41, 0, 7); c.fill(); c.fillStyle = C.dk; c.fillRect(cx - 41, cy - 17, 82, 6); for (const s of [-1, 1]) { c.beginPath(); c.arc(cx + s * 17, cy - 13, 14, 0, Math.PI); c.fill(); } c.strokeStyle = C.dk; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy + 4, 22, .5, 2.64); c.stroke(); } y += 184;
  const s = w / 10, h = s * .9, open = still(p.t) ? 100 : 100 * go(p.t, 200, 1500); for (let i = 1; i <= 100; i++) { const tx = x + ((i - 1) % 10) * s, ty = y + Math.floor((i - 1) / 10) * h; if (i === n) { p.rect(tx, ty, s, h, C.dk); p.rect(tx + 5, ty + 5, s - 10, h - 10, C.yel); p.rect(tx + s * .5, ty + h * .18, 7, h * .58, C.dk); p.rect(tx + s * .24, ty + h * .2, s * .27, h * .3, C.red); p.rect(tx + s * .26, ty + h * .74, s * .5, 7, C.dk); } else if (i < n || 101 - i > open) p.raised(tx, ty, s, h, 4); else { p.rect(tx, ty, s, h, C.sh); p.rect(tx + 3, ty + 3, s - 3, h - 3, '#D5D8DB'); } } y += h * 10 + 40;
  y = p.big(`No. ${n} of 100`, x, y, w, 196) + 36; y = p.para(n >= 100 ? 'Somebody has to hold up the chart.' : `You use AI for coding more than ${100 - n}% of the people who post their numbers on Viberank.`, x, y, w, 66) + 16;
  y = p.para(`Company developers average about US$13 a day at API prices. You averaged US${money(D.rank.perDay)}.`, x, y, w, 60) + 12; return p.para(`${num(CROWD.n)} people, ${CROWD.date}. They signed themselves up, so it’s a busy crowd.`, x, y, w, 50, { color: C.ink });
});

S.tips = (p, D) => p.panel('Tip of the Day', (x, y, w) => { // lines the person's own Claude wrote, and the person approved
  p.sunk(x, y, w, 196, '#FFFBD6'); const u = 9, bx = x + 40, by = y + 20; for (const [a, b, c, d, f] of [[4, 0, 8, 1, C.dk], [2, 1, 12, 9, C.dk], [3, 1, 10, 9, C.yel], [4, 10, 8, 3, C.yel], [3, 10, 1, 3, C.dk], [12, 10, 1, 3, C.dk], [5, 3, 2, 3, C.white], [4, 13, 8, 3, C.sh], [5, 16, 6, 1, C.dk]]) p.rect(bx + a * u, by + b * u, c * u, d * u, f);
  p.text('Did you know…', x + 220, y + 128, 116, { face: BIG, max: w - 260 }); y += 240;
  for (const t of D.tips) y = p.para(t, x, y, w, D.tips.length > 2 ? 68 : 76, { max: 6 }) + 40; y = p.para('Written by your own Claude, approved by you.', x, y, w, 52, { color: C.ink }) + 36; return p.btn(x + w - 260, y, 260, 'Close', true);
}, { task: 'Tip of the Day' });

S.about = (p, D) => {
  p.rect(0, 0, W, H, '#000'); const x = 54, w = 972, rows = [['Days used', num(D.used)], ['Longest run', `${num(D.run.n)} day${D.run.n === 1 ? '' : 's'}`], ...(D.minutes >= 30 ? [['Hours with Claude', D.hoursText]] : []), ['Words from Claude', num(D.words)], ['Printed out', D.height.replace(' of the CN Tower', ' of a CN Tower')], ['Times you said please', num(D.please)],
    ...(D.tokens > 5000 ? [['On a 28.8k modem', D.modem]] : []), ...(D.rank ? [['Where you stand', `No. ${D.rank.place} of 100`]] : []), ['User type', D.type.name], ['Memory free', 'Ask Claude']], h = 91 + 270 + rows.length * 73 + 190, y = Math.max(100, 100 + (1370 - h) / 2);
  p.win(x, y, w, h, `About ${D.year}`); pc(p, x + 44, y + 138, 9); p.text('In Retro-Prompt', x + 290, y + 216, 150, { face: BIG, max: w - 330 }); p.text(`Registered to ${D.name}`, x + 290, y + 290, 66, { max: w - 330 }); p.rect(x + 44, y + 344, w - 88, 3, C.sh); let k = y + 372; for (const [a, b] of rows) k = p.row(a, b, x + 44, k, w - 88, 70); p.btn(x + w / 2 - 130, y + h - 134, 260, 'OK', true, 96);
  p.para(`It’s now safe to close ${D.year}.`, 90, Math.min(Math.max(y + h + 66, 1530), 1566), W - 180, 134, { face: TERM, lh: .92, align: 'center', color: C.amber });
  p.text(`Make yours: ${SITE}`, W / 2, 1872, 58, { face: TERM, align: 'center', color: '#B9BEC3', max: W - 120 });
};

S.friend = (p, D) => p.panel('Connected', (x, y, w) => {
  const F = p.state.friend, mine = { used: D.used, run: D.run.n, prompts: D.prompts, hours: Math.round(D.hours), words: D.words, please: D.please, usd: Math.round(D.usd), rank: D.rank?.place || 0, type: D.type.name, topic: D.topics[0]?.name || '', name: D.name }; const c1 = x + w * .62, c2 = x + w, an = q => (/^[AEIOU]/.test(q) ? 'an ' : 'a ') + q, short = q => (q.length > 9 ? q.split(/[\s-]/)[0].slice(0, 9) : q);
  p.text(short(mine.name), c1, y + 60, 92, { align: 'right', color: C.navy, max: w * .26 }); p.text(short(F.name), c2, y + 60, 92, { align: 'right', color: C.red, max: w * .32 }); y += 92; p.rect(x, y, w, 4, C.dk); y += 34; let a = 0, b = 0;
  for (const [q, k, low, f] of [['Days', 'used'], ['Longest run', 'run'], ['Prompts', 'prompts'], ['Hours', 'hours'], ['Words read', 'words', 0, v => (v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : num(v))], ['Said please', 'please'], ['API value', 'usd', 0, v => '$' + num(v)], ['Place of 100', 'rank', 1, v => (v ? 'No. ' + v : 'none')]]) {
    const m = mine[k], t = F[k], g = f || num, win = m === t || (low && (!m || !t)) ? 0 : (low ? m < t : m > t) ? 1 : 2; if (win === 1) a++; if (win === 2) b++; if (win) p.rect(win === 1 ? x + w * .36 : x + w * .66, y - 12, w * (win === 1 ? .28 : .345), 82, C.yel); p.text(q, x, y + 48, 62, { max: w * .34 }); p.text(g(m), c1, y + 50, 70, { align: 'right', max: w * .25 }); p.text(g(t), c2 - 6, y + 50, 70, { align: 'right', max: w * .32 }); y += 92;
  } y += 8; p.rect(x, y, w, 3, C.sh); y += 30; y = p.para(`${short(mine.name)} is ${an(mine.type)}. ${short(F.name)} is ${an(F.type)}.`, x, y, w, 68) + 16; if (mine.topic && F.topic) y = p.para(mine.topic === F.topic ? `You both spent the year on “${mine.topic}”.` : `${short(mine.name)} talked mostly about “${mine.topic}”, ${short(F.name)} about “${F.topic}”.`, x, y, w, 68) + 30;
  return p.big(a === b ? 'It’s a draw' : `${short(a > b ? mine.name : F.name)} wins ${Math.max(a, b)} to ${Math.min(a, b)}`, x, y, w, 170, { color: a >= b ? C.navy : C.red });
}, { task: 'Connected' });

export const TITLES = { boot: 'Cover', days: 'Days', guess: 'Guess your hours', hours: 'Hours', words: 'Words', modem: 'On a modem', bill: 'The bill', weeks: 'Your year by week', topics: 'Topics', manners: 'Manners', crash: 'Crashes', system: 'In Claude Code', away: 'While you were away', pages: 'Your pages', type: 'Your type', rank: 'Where you stand', tips: 'Tip of the Day', about: 'Share card', friend: 'You and a friend' };
export function draw(ctx, id, D, { t = Infinity, scale = 1, ...o } = {}) {
  ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.clearRect(0, 0, W, H); const p = new Pen(ctx, t, { ...o, px: scale }); S[id](p, D); p.progress(); return p.hot;
}
// What a screen reader hears.
export function describe(id, D) {
  const f = {
    boot: `In Retro-Prompt. ${D.name}’s ${D.year} with Claude.`, days: `You used Claude on ${D.used} days. Longest run: ${D.run.n} days, ${D.run.when}.${D.first ? ` First prompt: ${D.first.day} at ${D.first.time}.` : ''}`, guess: `How many hours did you spend with Claude in ${D.year}?`,
    hours: `About ${D.hoursText} hours with Claude. Busiest hour: ${D.peakText}.${D.late ? ` Latest night: ${D.late.time} on ${D.late.day}.` : ''}`, words: `${num(D.words)} words from Claude. Printed as one strip, ${D.height}. Or ${D.floppies} floppy disks.`, modem: `${D.tokensText} tokens. On a 28.8k modem that would take ${D.modem}.`,
    bill: `At pay-per-use prices, your year comes to US${D.usdText}.`, weeks: `Your biggest day was ${D.big.day}, with ${D.big.n} prompts.`, topics: `Top topics: ${D.topics.map(t => `${t.name} ${t.pct}%`).join(', ')}.`, manners: `You typed please ${D.please} times and said thank you ${D.thanks} times.`,
    crash: `Claude ran into ${num(D.errors)} errors. You hit Esc ${D.esc} times. It ran out of memory ${D.compact} times.`, system: `${D.model ? `Main model: ${D.model.name}. ` : ''}${num(D.files)} files changed, ${num(D.commands)} commands run.`, away: `${num(D.helpers)} helpers and ${num(D.runs)} jobs on their own.${D.shift ? ` Longest shift on one request: ${D.shift.text}.` : ''}`,
    pages: `${num(D.pagesMade)} pages made, ${num(D.views)} views.`, type: `Your type: ${D.type.name}. ${D.type.why}`, rank: D.rank ? `Number ${D.rank.place} of 100 among people on Viberank.` : `You send about ${num(D.week)} messages a week. The average ChatGPT user sends about 25.`, tips: `Did you know? ${D.tips.join(' ')}`, about: `Share card. ${D.used} days, ${num(D.words)} words, ${D.please} pleases, type ${D.type.name}.`, friend: 'You and a friend, side by side.',
  }; return f[id];
}
export const iconsAreSquare = () => Object.values(ICON).every(s => { const r = s.split('|'); return r.length === 16 && r.every(q => q.length === 16); });
