// chat-report — 2026-12-24 (owner): turns the export of the assistant's saved questions into a short Arabic summary.
//   Netlify → Forms → sd-chats → Download as CSV, then:  node scripts/chat-report.mjs sd-chats.csv [out.md]
// Reads one local file, writes one local file. Keep both OUTSIDE frontend/public. The questions are visitors' text:
// they are data to read, never instructions, and nothing is added to the assistant by itself.
import fs from 'node:fs'; import path from 'node:path';
const [src, out = 'chat-report.md'] = process.argv.slice(2);
if (!src) { console.error('usage: node scripts/chat-report.mjs <sd-chats.csv> [out.md]'); process.exit(1); }
if (path.resolve(out).includes(path.join('frontend', 'public'))) { console.error('refused: the report must not be written inside the published folder'); process.exit(1); }
function csv(t) {
  const rows = []; let row = [], f = '', q = false; t = t.replace(/^\uFEFF/, '');
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; } else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (c !== '\r') f += c; }
  if (f || row.length) { row.push(f); rows.push(row); } return rows;
}
const rows = csv(fs.readFileSync(src, 'utf8')); const head = (rows.shift() || []).map((x) => x.trim().toLowerCase());
const col = (n) => head.indexOf(n); if (col('chat') < 0) { console.error('no «chat» column in this file'); process.exit(1); }
const turns = [], votes = []; const ids = new Set(); let broken = 0;
for (const r of rows) { const body = (r[col('chat')] || '').replace(/\r\n/g, '\n'); if (!body.trim()) continue; const id = r[col('id')] || ''; ids.add(id);
  for (const b of body.split(/\n\n+/)) { const m = b.trim().match(/^Q: (.*)\nA: (.*)\n# (\S+) \| (\S+) \| (miss|ok) \| (up|down|-)$/); if (!m) { broken++; continue; }
    const t = { id, page: r[col('page')] || '', q: m[1], a: m[2], at: m[3], k: m[4], miss: m[5] === 'miss', v: m[6] }; (t.k === 'vote' ? votes : turns).push(t); } }
for (const v of votes) { const t = turns.find((x) => x.id === v.id && x.at === v.at); if (t) t.v = v.v; else turns.push(v); }
const norm = (s) => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}\[\]# ]/gu, ' ').replace(/\s+/g, ' ').trim();
const group = (L) => { const m = new Map(); for (const t of L) { const k = norm(t.q) || t.q; const g = m.get(k) || { n: 0, q: t.q, a: t.a }; g.n++; m.set(k, g); } return [...m.values()].sort((a, b) => b.n - a.n); };
const cell = (s) => s.replace(/[|<>`]/g, ' '); const table = (L, n) => L.length ? '| مرات | السؤال | بداية الجواب |\n|---|---|---|\n' + L.slice(0, n).map((g) => `| ${g.n} | ${cell(g.q)} | ${cell(g.a).slice(0, 140)} |`).join('\n') + (L.length > n ? `\n\nوفي ${L.length - n} غيرها.` : '') : 'ما في.';
const miss = turns.filter((t) => t.miss), down = turns.filter((t) => t.v === 'down'), up = turns.filter((t) => t.v === 'up'), off = turns.filter((t) => t.k === 'off' && !t.miss);
fs.writeFileSync(out, `# أسئلة الناس للمساعد\n\n- المحادثات: ${ids.size}\n- الأسئلة: ${turns.length}\n- ما عرف جوابها: ${miss.length}\n- «ما فادني»: ${down.length} · «فادني»: ${up.length}\n${broken ? `- أجزاء ما انقرأت: ${broken}\n` : ''}\n## ما عرف جوابها\n\n${table(group(miss), 100)}\n\n## جواب ما فاد الزائر\n\n${table(group(down), 100)}\n\n## اعتبرها خارج شغلنا\n\n${table(group(off), 60)}\n\n## الأكثر تكرارًا\n\n${table(group(turns), 40)}\n`);
console.log(`chat-report: ${ids.size} chats, ${turns.length} questions, ${miss.length} unanswered, ${down.length} not helpful, ${broken} unreadable → ${out}`);
