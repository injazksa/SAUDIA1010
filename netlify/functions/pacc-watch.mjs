// pacc-watch — 2026-12-20 (owner), twice a month since 2026-12-24: compare the Saudi Professional Accreditation platform (pacc.sa) with
// the snapshot the site was built from (/data/pacc.json). When a profession's professional exam (SVP) is activated or
// stopped in Jordan or Syria, or a profession enters / leaves the QVP list, ask Netlify for a new build: the build runs
// scripts/pacc-sync.mjs + scripts/pacc-apply.mjs, which add the SVP document to the profession by themselves.
//
// Needs one environment variable in Netlify (Site configuration → Environment variables):
//   PACC_BUILD_HOOK = the URL of a Build hook (Site configuration → Build & deploy → Build hooks → Add build hook, branch main)
// Without it the function only reports what it found (in the function log), and never changes the site.
// No personal data: it reads two public lists and the site's own public snapshot.

const SVP_API = 'https://svp-international-api.pacc.sa/api/v1/web_service/international_occupations';
const QVP_API = 'https://api.pacc.sa/qvp/api/v1/external/occupations';

async function all(base) {
  const out = [];
  for (let page = 1; page <= 60; page += 1) {
    const r = await fetch(`${base}?page=${page}&limit=100`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`${base} → HTTP ${r.status}`);
    const d = await r.json();
    out.push(...d.data);
    if (!d.data.length || out.length >= d.count) return out;
  }
  throw new Error(`${base} → too many pages`);
}

export default async () => {
  const site = process.env.URL || 'https://saudia-visa.com';
  try {
    const [svp, qvp, snap] = await Promise.all([
      all(SVP_API),
      all(QVP_API),
      fetch(`${site}/data/pacc.json`, { signal: AbortSignal.timeout(15000) }).then((r) => r.json()),
    ]);
    if (svp.length < 1000 || qvp.length < 1000) throw new Error(`pacc.sa answered with too few occupations (QVP ${qvp.length}, SVP ${svp.length})`);

    // live: which 6/7-digit codes have SVP active in JOR / SYR, and which codes are QVP
    const live = new Set();
    for (const x of svp) {
      const c = String(x.key);
      if (c.length < 6) continue;
      for (const iso of ['JOR', 'SYR']) if ((x.activeIn || []).includes(iso)) live.add(`svp:${iso}:${c}`);
    }
    for (const x of qvp) live.add(`qvp:${x.key}`);

    // built: the same from the snapshot (occ = [code, ar, en, type, countryIdx[]], countries = [[iso3, ar, en]])
    const idx = Object.fromEntries((snap.countries || []).map((c, i) => [c[0], i]));
    const built = new Set();
    for (const [c, , , type, cs] of snap.occ || []) {
      if (type === 's') for (const iso of ['JOR', 'SYR']) if ((cs || []).includes(idx[iso])) built.add(`svp:${iso}:${c}`);
      if (type === 'q' || type === 'e' || type === 'h') built.add(`qvp:${c}`);
    }

    const added = [...live].filter((k) => !built.has(k));
    const removed = [...built].filter((k) => !live.has(k));
    console.log(`pacc-watch: snapshot ${snap.updated} · live ${live.size} · built ${built.size} · new ${added.length} · gone ${removed.length}`);
    added.slice(0, 50).forEach((k) => console.log('  + ' + k));
    removed.slice(0, 50).forEach((k) => console.log('  - ' + k));
    if (!added.length && !removed.length) return new Response('no change');

    const hook = process.env.PACC_BUILD_HOOK;
    if (!hook) return new Response('changes found, but PACC_BUILD_HOOK is not set — no build started');
    const r = await fetch(`${hook}?trigger_title=${encodeURIComponent('pacc.sa: professional accreditation list changed')}`, { method: 'POST', signal: AbortSignal.timeout(15000) });
    return new Response(`build requested (${r.status})`);
  } catch (e) {
    // pacc.sa down or changed: do nothing, the site keeps the last build
    console.log('pacc-watch: ' + e.message);
    return new Response('skipped: ' + e.message);
  }
};

// owner 2026-12-24 (free plan, 300 credits a month, 15 per production deploy): twice a month, not daily, so automatic
// builds can never cost more than 2 × 15 credits a month, even if the list keeps differing. In between, visitors still
// see today's status: the profession pages and the assistant ask pacc-live.
export const config = { schedule: '17 3 1,15 * *' };
