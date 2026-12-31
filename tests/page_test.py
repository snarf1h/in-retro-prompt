"""Drives the built page like a person would. usage: python tests/page_test.py <folder for screenshots> [chrome|msedge|webkit] [https://the-live-page/]"""
import functools, http.server, io, json, pathlib, shutil, sys, threading, zipfile
from datetime import datetime, timedelta
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]; out = pathlib.Path(sys.argv[1]); ENGINE = sys.argv[2] if len(sys.argv) > 2 else 'chrome'; LIVE = sys.argv[3] if len(sys.argv) > 3 else None; shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
fails = []
def check(name, ok, more=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f'  [{more}]' if more and not ok else ''));
    if not ok: fails.append(name)

# ---- a made-up person's files
iso = lambda d: d.astimezone().isoformat(timespec='milliseconds')
def chat(name, start, n): return {'uuid': name, 'name': name, 'created_at': iso(start), 'chat_messages': [{'uuid': f'{name}{i}', 'sender': 'human' if i % 2 == 0 else 'assistant', 'created_at': iso(start + timedelta(minutes=2 * i)), 'text': '', 'attachments': [], 'files': [], 'content': [{'type': 'text', 'text': 'please write a recipe for the oven' if i % 2 == 0 else 'word ' * 300}]} for i in range(n)]}
def pack(files):
    b = io.BytesIO()
    with zipfile.ZipFile(b, 'w', zipfile.ZIP_DEFLATED) as z: [z.writestr(k, v if isinstance(v, str) else json.dumps(v)) for k, v in files.items()]
    return b.getvalue()
src = out / 'files'; src.mkdir()
(src / 'conversations-000.zip').write_bytes(pack({'conversations.json': [chat(f'SECRET TITLE {k}', datetime(2026, 3, 1 + k, 20, 0), 10) for k in range(12)]}))
(src / 'frames-000.zip').write_bytes(pack({'artifacts/artifacts.json': {'artifacts': [{'title': 'SECRET PAGE', 'created_at': iso(datetime(2026, 5, 5)), 'view_count': 42, 'unique_viewer_count': 9}]}}))
(src / 'light_metadata-000.zip').write_bytes(pack({'users.json': '{broken', 'payments.json': '{broken'}))
log = out / 'home' / '.claude' / 'projects' / 'C--work-secretproject'; (log / 's1' / 'subagents').mkdir(parents=True); t = datetime(2026, 12, 1, 22, 0); u = {'input_tokens': 1000000, 'output_tokens': 100000, 'cache_read_input_tokens': 0, 'cache_creation_input_tokens': 0}
line = lambda o: json.dumps(o, ensure_ascii=False) + '\n'
def said(i, text, **k): return line({'parentUuid': None, 'type': 'user', 'message': {'role': 'user', 'content': text}, 'uuid': f'u{i}', 'timestamp': iso(t + timedelta(days=i)), 'cwd': 'C:\\work\\secretproject', 'entrypoint': 'cli', **k})
def answered(i, pre='a'): return line({'parentUuid': None, 'type': 'assistant', 'message': {'id': f'{pre}m{i}', 'model': 'claude-opus-5-6', 'role': 'assistant', 'content': [{'type': 'text', 'text': 'You’re right, done.'}, {'type': 'tool_use', 'id': 'x', 'name': 'Bash', 'input': {'command': 'git commit -m x'}}], 'usage': u}, 'uuid': f'{pre}{i}', 'timestamp': iso(t + timedelta(days=i, minutes=5)), 'cwd': 'C:\\work\\secretproject', 'entrypoint': 'cli'})
(log / 's1.jsonl').write_text(''.join(said(i, 'SECRET PROMPT please fix it now') + answered(i) for i in range(10)), encoding='utf-8'); (log / 's1' / 'subagents' / 'agent-1.jsonl').write_text(answered(0, 'h'), encoding='utf-8')

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
(out / 'site').mkdir(); shutil.copy(ROOT / 'docs' / 'index.html', out / 'site' / 'index.html')
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(out / 'site'))); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{srv.server_port}/index.html'
if LIVE: URL = LIVE
(out / 'site' / '_frame.html').write_text('<!doctype html><body style="margin:0"><iframe sandbox="allow-scripts allow-forms" src="index.html" style="border:0;width:100vw;height:100vh"></iframe>', encoding='utf-8')

with sync_playwright() as p:
    b = p.webkit.launch() if ENGINE == 'webkit' else p.chromium.launch(channel=ENGINE); print('engine', ENGINE, b.version, '| page', URL)
    def page(**k):
        ctx = b.new_context(accept_downloads=True, **k); pg = ctx.new_page(); pg.errs, pg.reqs = [], []
        pg.on('console', lambda m: pg.errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: pg.errs.append(str(e))); pg.on('request', lambda r: pg.reqs.append(r.url) if not r.url.startswith(('blob:', 'data:')) else None); return pg
    pg = page(viewport={'width': 1280, 'height': 900}); pg.goto(URL); pg.wait_for_timeout(900); pg.screenshot(path=str(out / '1-home.png'))
    pg.click('#go-sample'); pg.wait_for_timeout(600); check('the sample opens', pg.inner_text('#where').startswith('1 of 17')); seen = [pg.inner_text('#where')]
    for i in range(16):
        if 'Guess' in seen[-1]:
            check('the quiz has three real buttons', pg.locator('.hot').count() == 3); pg.locator('.hot').nth(1).click(); pg.wait_for_timeout(150); check('the quiz answers once', pg.locator('.hot').count() == 0); pg.screenshot(path=str(out / '2-quiz.png'))
        pg.keyboard.press('ArrowRight') if i % 2 else pg.click('#next'); pg.wait_for_timeout(120); seen.append(pg.inner_text('#where'))
    check('all 17 slides come by in order', [s.split(' ')[0] for s in seen] == [str(i) for i in range(1, 18)], seen); check('Next stops at the end', pg.is_disabled('#next')); check('safe view hides the first prompt', 'salad' not in pg.inner_text('body')); check('safe view hides project names', 'recipe-box' not in pg.inner_text('body'))
    pg.click('#v-priv'); check('private view shows them', all(w in pg.inner_text('#all') for w in ('salad', 'recipe-box', 'Swear words'))); pg.wait_for_timeout(200); pg.screenshot(path=str(out / '3-private.png'), full_page=True); pg.click('#v-safe'); check('and hides them again', 'recipe-box' not in pg.inner_text('#all'))
    with pg.expect_download() as d: pg.click('#card')
    im = Image.open(d.value.path()); check('the share card saves at 1080 x 1920', im.size == (1080, 1920) and d.value.suggested_filename == 'in-retro-prompt-2026-about.png', str(im.size)); im.save(out / 'card.png'); code = pg.input_value('#mine')
    pg.click('#again'); pg.click('#go-make'); pg.wait_for_timeout(200); pg.screenshot(path=str(out / '4-make.png'), full_page=True); check('nothing to run yet', pg.is_disabled('#run'))
    (src / 'manifest-x.json').write_text(json.dumps({'data_files': [{'category': c, 'filename': f'{c}-000.zip', 'export_url': u} for c, u in (('light_metadata', 'https://claude.ai/export/a/download/1'), ('conversations', 'https://claude.ai/export/a/download/2'), ('frames', 'https://claude.ai/export/a/download/3'), ('projects', 'https://evil.example/export/'))]}), encoding='utf-8'); pg.set_input_files('#files', str(src / 'manifest-x.json')); pg.wait_for_timeout(200)
    check('the manifest becomes buttons, only the needed ones, only to claude.ai', pg.eval_on_selector_all('#link-row a', 'l => l.map(a => a.textContent + " " + a.href)') == ['conversations https://claude.ai/export/a/download/2', 'frames https://claude.ai/export/a/download/3'], pg.inner_text('#link-row')); check('and isn’t mistaken for data', pg.is_disabled('#run') and pg.is_hidden('#oops')); pg.screenshot(path=str(out / '4-links.png'))
    pg.set_input_files('#files', [str(src / n) for n in ('conversations-000.zip', 'frames-000.zip', 'light_metadata-000.zip')]); pg.set_input_files('#folder', str(out / 'home' / '.claude')); pg.fill('#name', 'Robin'); check('it lists what it got', 'Claude Code: 2 files' in pg.inner_text('#got'), pg.inner_text('#got')); pg.click('#run'); pg.wait_for_selector('#show:not([hidden])', timeout=20000); txt = pg.inner_text('#all')
    row = lambda k: txt.split(k + '\n', 1)[1].split('\n')[0] if k + '\n' in txt else '(missing)'
    val = lambda k: pg.evaluate("k => { const t = [...document.querySelectorAll('#all dt')].find(e => e.firstChild.textContent === k); return t ? t.nextElementSibling.textContent : null; }", k)
    want = {'Days you used Claude': '22', 'Prompts you typed': '70', 'In chats': '60', 'In Claude Code': '10', 'Longest run of days': '12', 'Times you said please': '70', 'Helpers': '1', 'Commits': '11', 'Views': '42', 'Chats': '12', '“You’re right” from Claude': '10', 'Sessions': '1'}
    for k, v in want.items(): check(f'{k} is {v}', val(k) == v, val(k))
    check('the bill is right: 11 replies at US$6, plus the chats', val('Of that, Claude Code') == 'US$66.00', val('Of that, Claude Code')); body = pg.inner_text('body'); check('safe view holds none of the secret words', not any(w in body for w in ('SECRET', 'secretproject'))); check('billing file skipped, and it says so', 'light_metadata' in pg.inner_text('#notes')); pg.screenshot(path=str(out / '5-real.png'))
    pg.fill('#theirs', 'here you go ' + code); pg.click('#compare'); pg.wait_for_timeout(300); check('a friend’s code opens the comparison', 'You and a friend' in pg.inner_text('#where')); pg.locator('#screen').screenshot(path=str(out / '6-friend.png')); pg.fill('#theirs', 'RP-oops-00'); pg.click('#compare'); check('a broken code is refused kindly', 'isn’t complete' in pg.inner_text('#c-msg')); pg.click('#sound'); pg.wait_for_timeout(500); check('sound turns on, or says it can’t', pg.inner_text('#sound') == ('Sound: on' if pg.evaluate('!!(window.AudioContext || window.webkitAudioContext)') else 'No sound here'))
    check('no errors', not pg.errs, pg.errs); check('nothing was loaded or sent besides the page', set(pg.reqs) == {URL}, set(pg.reqs))
    blocked = pg.evaluate("fetch('https://example.com/').then(() => 'sent', () => 'blocked')"); check('the browser itself blocks sending', blocked == 'blocked')
    ph = page(viewport={'width': 390, 'height': 780}, is_mobile=True, has_touch=True, device_scale_factor=2); ph.goto(URL); ph.wait_for_timeout(700); ph.screenshot(path=str(out / '7-phone-home.png')); ph.tap('#go-sample'); ph.wait_for_timeout(400); r = ph.locator('#screen').bounding_box(); ph.touchscreen.tap(r['x'] + r['width'] * .8, r['y'] + r['height'] * .5); ph.wait_for_timeout(1900); check('a tap moves on', ph.inner_text('#where').startswith('2 of')); ph.screenshot(path=str(out / '8-phone-show.png'))
    check('the slide and its buttons fit a phone screen', ph.evaluate("document.getElementById('next').getBoundingClientRect().bottom <= innerHeight"), ph.evaluate("document.getElementById('next').getBoundingClientRect().bottom + ' of ' + innerHeight")); check('no sideways scrolling', ph.evaluate('document.documentElement.scrollWidth <= innerWidth')); ph.touchscreen.tap(r['x'] + r['width'] * .1, r['y'] + r['height'] * .5); ph.wait_for_timeout(200); check('a tap on the left goes back', ph.inner_text('#where').startswith('1 of')); check('no errors on a phone', not ph.errs, ph.errs)
    if LIVE: b.close(); srv.shutdown(); sys.exit(print('\n' + ('ALL PASS' if not fails else f'{len(fails)} FAILED: ' + '; '.join(fails))))
    fr = page(viewport={'width': 1100, 'height': 860}); fr.goto(URL.replace('index', '_frame')); f = fr.frame_locator('iframe'); f.locator('#go-make').click(); f.locator('#files').set_input_files(str(src / 'conversations-000.zip')); f.locator('#run').click(); f.locator('#show').wait_for(state='visible', timeout=20000); check('works inside a locked-down frame, as on claude.ai', '2 of' in (f.locator('#next').click(), fr.wait_for_timeout(200), f.locator('#where').inner_text())[2]); f.locator('#card').click(); fr.wait_for_timeout(700); check('there, the picture shows on screen to save by hand', f.locator('#pic').evaluate('d => d.open')); fr.screenshot(path=str(out / '9-frame.png'))
    b.close()
srv.shutdown(); print('\n' + ('ALL PASS' if not fails else f'{len(fails)} FAILED: ' + '; '.join(fails)))
