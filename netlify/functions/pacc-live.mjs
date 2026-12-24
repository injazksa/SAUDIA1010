// pacc-live — 2026-12-21 (owner): the status of ONE profession, asked from the Saudi Professional Accreditation platform
// (pacc.sa) at the moment the visitor checks it, so the site never shows an old status.
//   GET /.netlify/functions/pacc-live?code=741101  →  { ok, code, checked, occ: [[code, ar, en, type, [iso3…]]] }
//   type: q = professional verification (QVP) · e = QVP, engineering · h = health sector (Saudi Commission for Health
//   Specialties) · s = professional exam (SVP), with the countries where it is active.
// Same row shape as /data/pacc.json (there the countries are indexes; here they are the ISO codes themselves).
// The answer is kept by Netlify's CDN for 30 minutes per code, so pacc.sa is asked at most twice an hour per profession.
// If pacc.sa does not answer: { ok:false } (not cached) — the page then keeps the saved list and says its date.
// No personal data: only the profession code is sent, to two public lists.

const SVP_API = 'https://svp-international-api.pacc.sa/api/v1/web_service/international_occupations';
const QVP_API = 'https://api.pacc.sa/qvp/api/v1/external/occupations';

async function find(base, code) {
  const r = await fetch(`${base}?page=1&limit=50&search=${code}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json();
  if (!d || !Array.isArray(d.data)) throw new Error('unexpected answer');
  return d.data.filter((x) => String(x.key) === code); // the search also matches longer codes: keep the exact one
}

const json = (body, status, cache) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=0, must-revalidate',
    ...(cache ? { 'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=1800, stale-while-revalidate=600' } : { 'Netlify-CDN-Cache-Control': 'no-store' }),
  },
});

export default async (req) => {
  const code = new URL(req.url).searchParams.get('code') || '';
  if (!/^\d{4,8}$/.test(code)) return json({ ok: false, error: 'code' }, 400, false);
  try {
    const [q, s] = await Promise.all([find(QVP_API, code), find(SVP_API, code)]);
    const occ = [];
    for (const x of q) occ.push([code, x.name?.arabic || '', x.name?.english || '', x.isHealthSector ? 'h' : x.isEngineeringSector ? 'e' : 'q', []]);
    for (const x of s) occ.push([code, x.name?.arabic || '', x.name?.english || '', 's', (x.activeIn || []).map(String)]);
    return json({ ok: true, code, checked: new Date().toISOString(), occ }, 200, true);
  } catch (e) {
    return json({ ok: false, code, error: 'pacc.sa did not answer' }, 502, false);
  }
};

