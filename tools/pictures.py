"""Makes the two pictures in docs/ from the made-up person Sam. usage: python tools/pictures.py   (needs Playwright, Pillow and Chrome)
docs/preview.png (1200 x 630) shows when the link is posted somewhere; docs/sample.png is in the README."""
import io, json, pathlib, subprocess, sys
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
js = subprocess.run(['node', '--input-type=module', '-e', "import {bundle,fontCss} from './tools/bundle.mjs'; console.log(JSON.stringify([bundle(['engine','facts','sample','draw']), fontCss()]))"], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
if js.returncode: sys.exit(js.stderr)
code, css = json.loads(js.stdout)
PAGE = f'''<!doctype html><meta charset=utf-8><style>{css}
body{{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:repeating-conic-gradient(rgba(0,0,0,.1) 0 25%,transparent 0 50%) 0 0/10px 10px,#0B7B7B}}
h1{{position:absolute;left:60px;top:74px;margin:0;font:400 168px/.69 "Jersey 10";color:#fff;text-shadow:7px 7px 0 #064444}} h1 i{{display:inline-block;width:49px;height:78px;background:#FFD93B;margin-left:10px;box-shadow:7px 7px 0 #064444}}
p{{position:absolute;left:60px;top:470px;margin:0;font:400 46px/1.05 "Jersey 20";color:#FFE57A;width:540px}} canvas{{position:absolute;width:292px;height:519px;box-shadow:0 0 0 4px #0B0B0B,12px 12px 0 rgba(0,0,0,.35)}}</style>
<h1>In<br>Retro-<br>Prompt<i></i></h1><p>Your year with Claude,<br>the 1995 edition</p><canvas id=a width=1080 height=1920 style="left:572px;top:78px"></canvas><canvas id=b width=1080 height=1920 style="left:868px;top:34px"></canvas><canvas id=c width=1080 height=1920 style="left:-9999px"></canvas><script>{code}</script>'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome'); pg = b.new_page(viewport={'width': 1200, 'height': 630}); pg.set_content(PAGE); pg.evaluate("Promise.all([...M_draw.FACES.map(f => document.fonts.load(f)), document.fonts.ready])")
    pg.evaluate("window.D = M_facts.facts(M_sample.sample(2026), {name: 'Sam'}, new Date(2026, 11, 31))"); draw = lambda c, s: pg.evaluate("([c, s]) => { M_draw.draw(document.getElementById(c).getContext('2d'), s, D, {saving: true}); }", [c, s])
    draw('a', 'modem'); draw('b', 'manners'); pg.wait_for_timeout(200); pg.screenshot(path=str(ROOT / 'docs' / 'preview.png')); ims = []
    for s in ('boot', 'days', 'modem', 'manners', 'rank'):
        draw('c', s); raw = pg.evaluate("document.getElementById('c').toDataURL('image/png').split(',')[1]"); import base64; ims.append(Image.open(io.BytesIO(base64.b64decode(raw))).convert('RGB').resize((360, 640), Image.LANCZOS))
    sheet = Image.new('RGB', (5 * 376 - 16, 640), 'white'); [sheet.paste(im, (i * 376, 0)) for i, im in enumerate(ims)]; sheet.save(ROOT / 'docs' / 'sample.png', optimize=True); b.close()
for f in ('preview', 'sample'): print(f, Image.open(ROOT / 'docs' / f'{f}.png').size, (ROOT / 'docs' / f'{f}.png').stat().st_size // 1024, 'KB')
