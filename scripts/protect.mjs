// protect.mjs — 2026-12-24 (owner): the LAST step of the Netlify build. The published copy carries no developer notes, no
// comments and compact code; the project's own files (with their notes) are not touched, because this only runs on the
// throw-away build machine (NETLIFY=true) or with --force on a copy.
// What it is NOT: code that runs in a visitor's browser can always be read by an expert. No key, password or customer
// data may ever be in frontend/public — this step stops the build if something that looks like a key is found.
//   node scripts/protect.mjs [--force]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'frontend/public');
const files = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else files.push(f); } })(PUB);
const KEY = /AIza[0-9A-Za-z_-]{30,}|\bsk-[A-Za-z0-9_-]{24,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|AKIA[0-9A-Z]{16}|api\.netlify\.com\/build_hooks\/\w+|-----BEGIN [A-Z ]*PRIVATE KEY/;
const leaks = files.filter((f) => /\.(html|js|css|json|txt|xml|md)$/.test(f) && KEY.test(fs.readFileSync(f, 'utf8')));
if (leaks.length) { console.error('protect: something that looks like a key is in ' + leaks.map((f) => path.relative(PUB, f)).join(', ')); process.exit(1); }
if (!process.env.NETLIFY && !process.argv.includes('--force')) { console.log('protect: no keys found (local run: files left as they are)'); process.exit(0); }
let minify; try { ({ minify } = await import('terser')); } catch { console.log('protect: terser is not installed — files published as they are'); process.exit(0); }
const OPT = { compress: false, mangle: { toplevel: false }, format: { comments: false, ascii_only: false } };
const js = async (s, name, module) => { try { const r = await minify(s, { ...OPT, module: !!module }); return r.code || (s.trim() ? s : ''); } catch (e) { console.log('protect: left as is ' + name + ' (' + e.message + ')'); return s; } };
const css = (s) => { let o = '', i = 0; while (i < s.length) { const c = s[i]; if (c === '"' || c === "'") { let j = i + 1; while (j < s.length && s[j] !== c) j += s[j] === '\\' ? 2 : 1; o += s.slice(i, j + 1); i = j + 1; } else if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 2; } else if (s.startsWith('url(', i)) { const q = /^url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)/.exec(s.slice(i, i + 200000)); if (q) { o += q[0]; i += q[0].length; } else { o += c; i++; } } else { o += c; i++; } } return o.replace(/\n\s*\n+/g, '\n'); };
// dated notes inside text that a script writes (the print window's own page): removed from the text too
const notes = (s) => s.replace(/\/\*(?:(?!\*\/)[\s\S])*?20\d\d-\d\d-\d\d(?:(?!\*\/)[\s\S])*?\*\//g, '').replace(/(\\n(?:\\t| )*)\/\/ (?:20\d\d-\d\d-\d\d|lay the sheet|alone|items go|the last two|the footer)(?:(?!\\n)[^`])*/g, '$1');
let n = 0, before = 0, after = 0;
for (const f of files) {
  if (/[\\/]vendor[\\/]/.test(f) || !/\.(js|css|html)$/.test(f)) continue;
  const a = fs.readFileSync(f, 'utf8'), rel = path.relative(PUB, f); let b = a;
  if (f.endsWith('.js')) b = /\.min\.js$/.test(f) ? a : notes(await js(a, rel));
  else if (f.endsWith('.css')) b = css(a);
  else {
    // scripts, styles and text blocks are kept apart first, so nothing inside them is taken for an HTML comment
    const parts = []; const keep = (x) => '\u0001' + (parts.push(x) - 1) + '\u0001';
    b = ''; let last = 0; const re = /<!--(?!\[if)[\s\S]*?-->|<(script|style|pre|textarea)\b([^>]*)>([\s\S]*?)<\/\1>/gi; let m;
    while ((m = re.exec(a))) {
      b += a.slice(last, m.index); last = re.lastIndex;
      if (!m[1]) continue;
      const tag = m[1].toLowerCase(), at = m[2]; let body = m[3];
      if (tag === 'style') body = css(body);
      else if (tag === 'script' && body.trim() && !/\btype\s*=\s*["']?(?!text\/javascript|application\/javascript|module)[\w/+-]+/i.test(at)) body = (await js(body, rel + ' (inline)', /module/.test(at))).replace(/<\/script/gi, '<\\/script');
      b += keep('<' + m[1] + at + '>' + body + '</' + m[1] + '>');
    }
    b = (b + a.slice(last)).replace(/\n[ \t]*(?:\n[ \t]*)+/g, '\n').replace(/\u0001(\d+)\u0001/g, (_, i) => parts[+i]);
  }
  b = b.replace(/<!--(?!\[if)[^>]*\(?owner[\s\S]*?-->/g, '');
  before += a.length; after += b.length; if (a !== b) { fs.writeFileSync(f, b); n++; }
}
console.log(`protect: ${n} files without notes, ${Math.round(before / 1024)} → ${Math.round(after / 1024)} KB`);
