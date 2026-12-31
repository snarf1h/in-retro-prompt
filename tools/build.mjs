// Builds the single-file page. node tools/build.mjs
//   docs/index.html     a complete page, for GitHub Pages and for the command (which puts a person's numbers in it)
//   dist/artifact.html  the same without the outer skeleton, for a claude.ai page (not in the repository)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, bundle, fontCss, read } from './bundle.mjs';
import { SITE } from '../src/facts.mjs';

const safe = s => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const worker = bundle(['engine', 'intake']) + `
const wrap = (path, file) => ({ path, size: file.size, bytes: async () => new Uint8Array(await file.arrayBuffer()), async *chunks() { const r = file.stream().getReader(); for (;;) { const { done, value } = await r.read(); if (done) return; yield value; } } });
onmessage = async e => { let last = 0; try { const done = await M_intake.countFiles(e.data.files.map(([p, f]) => wrap(p, f)), e.data.year, { progress: p => { if (p - last > 0.005 || p === 1) { last = p; postMessage({ p }); } } }); postMessage({ done }); } catch (x) { postMessage({ error: String(x?.message || x) }); } };`;
const credit = `<!-- In Retro-Prompt. MIT licence. Built on claude-wrapped by Nate Herk (MIT). Fonts: Jersey 10, Jersey 20 and VT323 (SIL Open Font License). -->`;
const body = read('src/page.html').replace('/*FONTS*/', () => fontCss()) + `\n<script type="text/plain" id="worker-code">${safe(worker)}</script>\n<script>\n(() => {\n${safe(bundle(['engine', 'intake', 'facts', 'sample', 'draw', 'tune', 'app']))}\nM_app.start();\n})();\n</script>\n`;
// The browser itself enforces "nothing leaves": no connections, no forms, no outside files.
const csp = "default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; style-src 'unsafe-inline'; font-src data:; img-src blob: data:; connect-src 'none'; form-action 'none'; base-uri 'none'";
const icon = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 20" shape-rendering="crispEdges"><path fill="#E9EBED" d="M2 0h18v14H2zM0 15h22v5H0z"/><path d="M4 2h14v10H4zM13 16h7v1h-7z"/><path fill="#FFD93B" d="M5 4h2v1H5zM6 5h2v1H6zM5 6h2v1H5zM9 7h4v1H9z"/></svg>');
const url = `https://${SITE}/`, title = 'In Retro-Prompt: your year with Claude, the 1995 edition', about = 'Turn your Claude chats and Claude Code history into a 1995-style recap you can share. It runs in your browser and uploads nothing.';
const head = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>In Retro-Prompt</title>
<meta name="description" content="${about}">
<link rel="canonical" href="${url}">
<link rel="icon" href="${icon}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:image" content="${url}preview.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The words In Retro-Prompt on a 1995 desktop, beside two sample slides.">
<meta name="twitter:card" content="summary_large_image">
${credit}
</head>
<body>
<!--DATA-->
`;
const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s); console.log(f, Math.round(Buffer.byteLength(s) / 1024) + ' KB'); };
put('docs/index.html', head + body + '</body>\n</html>\n');
put('docs/.nojekyll', '');
put('dist/artifact.html', `<title>In Retro-Prompt</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n${credit}\n${body.replace('<span id="edition"></span>', `The main page is <a href="${url}" target="_blank" rel="noopener">${SITE}</a>.`)}`);
