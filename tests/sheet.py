"""Contact sheets of every slide for a few made-up people. usage: python tests/sheet.py <out folder> [case ...]"""
import json, pathlib, subprocess, sys
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
js = subprocess.run(['node', '--input-type=module', '-e', "import {bundle,fontCss} from './tools/bundle.mjs'; console.log(JSON.stringify([bundle(['engine','facts','sample','draw']), fontCss()]))"], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
if js.returncode: sys.exit(js.stderr)
code, css = json.loads(js.stdout)
CASES = {
    'sam': "const D = M_facts.facts(M_sample.sample(), {name:'Sam'}); D",
    'private': "const D = M_facts.facts(M_sample.sample(), {name:'Sam'}); D",
    'heavy': """const Y = M_sample.sample(); const k=40; Y.claude.words*=k; Y.code.tokens*=k; Y.code.reread*=k; Y.code.usd*=k; for (const d of Object.values(Y.days)) d.u*=k; Y.you.please=12841; Y.you.thanks=4102; Y.you.sorry=311; Y.you.caps=77; Y.you.typed*=9; Y.claude.right=2410; Y.code.errors=48210; Y.code.esc=3120; Y.code.compact=918; Y.code.helpers.n=12402; Y.code.scripted.runs=2210; Y.pages={made:412,views:1284551,people:3}; Y.code.files=88120; Y.code.lines=4120332; Y.code.commands=391002; Y.code.searches=20110; Y.code.fetches=31002; Y.code.commits=9120; Y.chat.chats=21402; const D = M_facts.facts(Y, {name:'Maximiliana-Rose'}); D""",
    'light': """const Y = M_sample.sample(); Y.code = {...Y.code, sessions:0, tokens:0, reread:0, usd:0, helpers:{n:0,usd:0}, scripted:{runs:0}, shift:null, errors:0, esc:0, compact:0, models:{}, langs:{}, searches:0, commands:0}; Y.src.code=null; Y.src.chat={from:200,to:340}; Y.pages={made:0,views:0,people:0}; Y.days={200:{p:4,w:900,t:0,u:0},201:{p:9,w:900,t:0,u:0},340:{p:11,w:900,t:0,u:0}}; Y.mins=[200*1440+600,40,201*1440+600,55]; Object.assign(Y.you,{prompts:24,chat:24,code:0,please:0,thanks:1,sorry:0,caps:0,typed:612,latest:null,short:2,open2:{},open3:{},night:0,weekend:3,words:700}); Y.claude.words=9400; Y.claude.right=1; Y.chat={...Y.chat,chats:6,messages:48,estTokens:52000,estUsd:.31,searches:0}; Y.dow=[1,3,9,4,5,2,0]; Y.hours=Y.hours.map((v,i)=>i===13?14:i===9?10:0); Y.topics={'Food':14,'Everything else':10}; const D = M_facts.facts(Y, {name:'Al'}); D""",
}
want = sys.argv[2:] or list(CASES)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome'); pg = b.new_page(viewport={'width': 600, 'height': 400}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    (out / 'p.html').write_text(f'<!doctype html><meta charset=utf-8><style>{css}</style><canvas id=c width=1080 height=1920></canvas><script>{code}</script>', encoding='utf-8'); pg.goto((out / 'p.html').as_uri())
    pg.evaluate("Promise.all(M_draw.FACES.map(f => document.fonts.load(f)))"); print('icons square:', pg.evaluate('M_draw.iconsAreSquare()'))
    for c in want:
        pg.evaluate("(src) => { window.D = eval('(() => {' + src.replace(/; D$/, '; return D;') + '})()'); }", CASES[c])
        ids = pg.evaluate('D.slides') + (['friend'] if c in ('sam', 'heavy') else []); ims = []
        for i in ids:
            pg.evaluate("([id, priv]) => M_draw.draw(c.getContext('2d'), id, D, {private: priv, nav: {i: Math.max(0, D.slides.indexOf(id)), n: D.slides.length}, state: {friend: {name:'Robin', used:188, run:31, prompts:4100, hours:290, words:1210000, please:77, usd:900, rank:30, type:'Early Bird', topic:'Writing'}}})", [i, c == 'private'])
            f = out / f'{c}-{i}.png'; pg.locator('#c').screenshot(path=str(f)); ims.append(Image.open(f).convert('RGB').resize((400, 711), Image.LANCZOS))
        per = 5
        for s in range(0, len(ims), 10):
            part = ims[s:s + 10]; sheet = Image.new('RGB', (per * 410 + 10, ((len(part) - 1) // per + 1) * 721 + 10), '#888')
            for n, im in enumerate(part): sheet.paste(im, (10 + n % per * 410, 10 + n // per * 721))
            sheet.save(out / f'sheet-{c}-{s // 10 + 1}.png')
        print(c, len(ids), 'slides')
    print('errors', errs); b.close()
