// Joins the source files into one script, so the page is a single file with nothing to load. No libraries needed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

// Each file becomes a function that returns what it exports. Good enough for our own files: one-line imports, no default exports.
export function bundle(files) {
  const out = [], has = {};
  for (const f of files) {
    let s = read('src/' + f + '.mjs'); const names = has[f] = [], uses = [];
    s = s.replace(/^import \{([^}]+)\} from '\.\/([\w-]+)\.mjs';\n/gm, (_, list, from) => {
      for (const n of list.split(',').map(x => x.trim().split(' as ')[0])) if (!has[from]?.includes(n)) throw new Error(`${f} wants "${n}" from ${from}, which doesn’t export it on a line of its own`);
      uses.push(`const {${list.replace(/ as /g, ': ')}} = M_${from};`); return '';
    });
    s = s.replace(/^export \{([^}]+)\};\n/gm, (_, list) => { names.push(...list.split(',').map(x => x.trim())); return ''; });
    s = s.replace(/^export (const|function|async function|class) (\w+)/gm, (_, k, n) => { names.push(n); return `${k} ${n}`; });
    if (/^(import|export)\b/m.test(s)) throw new Error('an import or export I can’t join in ' + f);
    out.push(`const M_${f} = (() => {\n${uses.join('\n')}\n${s}\nreturn { ${names.join(', ')} };\n})();`);
  }
  return out.join('\n');
}
export const fontCss = () => [['Jersey 10', 'jersey10'], ['Jersey 20', 'jersey20'], ['VT323', 'vt323']].map(([n, f]) => `@font-face{font-family:"${n}";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'src/fonts', f + '.woff2')).toString('base64')}) format("woff2");font-display:block}`).join('\n');
