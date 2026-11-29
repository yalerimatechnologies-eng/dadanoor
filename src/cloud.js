const DEF_URL = 'https://tvexvggljiccakrtwsxi.supabase.co';
const DEF_KEY = 'sb_publishable_W6SiXvNxQNU4aaGK-uAtow_0VJ6aFVg';

export function cloudCfg() {
  let c = {};
  try { c = JSON.parse(localStorage.getItem('dn_cloud') || '{}'); } catch {}
  return { url: c.url || DEF_URL, key: c.key || DEF_KEY, auto: c.auto !== false };
}
export function saveCloudCfg(patch) {
  const next = { ...cloudCfg(), ...patch };
  try { localStorage.setItem('dn_cloud', JSON.stringify(next)); } catch {}
  return next;
}

async function rest(path, opts) {
  const c = cloudCfg();
  const h = { apikey: c.key, 'Content-Type': 'application/json', ...((opts && opts.headers) || {}) };
  if (/^eyJ/.test(c.key)) h.Authorization = 'Bearer ' + c.key;
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), 12000);
  try {
    const res = await fetch(c.url.replace(/\/+$/, '') + '/rest/v1/' + path, { ...(opts || {}), headers: h, signal: ctl.signal });
    const txt = await res.text();
    let body = null;
    try { body = txt ? JSON.parse(txt) : null; } catch { body = txt; }
    return { ok: res.ok, status: res.status, body, res };
  } catch (e) {
    return { ok: false, status: 0, body: String((e && e.message) || e) };
  } finally { clearTimeout(to); }
}

export async function cloudCheck() {
  const out = { tables: {}, profiles: null };
  for (const t of ['dn_profiles', 'dn_settings']) {
    const r = await rest(t + '?select=id&limit=1');
    out.tables[t] = r.status === 0 ? 'offline' : r.ok ? 'ok' : r.status === 404 ? 'missing' : (r.status === 401 || r.status === 403) ? 'blocked' : 'error ' + r.status;
  }
  if (out.tables.dn_profiles === 'ok') out.profiles = await cloudCountProfiles();
  return out;
}

export async function cloudCountProfiles() {
  const r = await rest('dn_profiles?select=id', { headers: { Prefer: 'count=exact', Range: '0-0' } });
  if (!r.ok || !r.res) return null;
  const m = /\/(\d+)$/.exec(r.res.headers.get('content-range') || '');
  return m ? parseInt(m[1], 10) : null;
}

export async function cloudGetSettings(id) {
  const r = await rest('dn_settings?select=data,updated_at&id=eq.' + encodeURIComponent(id) + '&limit=1');
  if (!r.ok) return { ok: false, status: r.status };
  return { ok: true, row: (Array.isArray(r.body) && r.body[0]) || null };
}

export async function cloudPutSettings(id, data) {
  const r = await rest('dn_settings?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([{ id, data, updated_at: new Date().toISOString() }])
  });
  return { ok: r.ok, status: r.status };
}

export async function cloudPutProfiles(list) {
  if (!list || !list.length) return { ok: true, status: 204 };
  const now = new Date().toISOString();
  const r = await rest('dn_profiles?on_conflict=email', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(list.map(p => ({ ...p, updated_at: now })))
  });
  return { ok: r.ok, status: r.status };
}

export async function cloudProfileExists(email, name) {
  const e = encodeURIComponent('"' + String(email).replace(/"/g, '') + '"');
  const n = encodeURIComponent('"' + String(name).replace(/["%_*,()]/g, '') + '"');
  const r = await rest('dn_profiles?select=id&or=(email.eq.' + e + ',name.ilike.' + n + ')&limit=1');
  if (!r.ok) return false;
  return Array.isArray(r.body) && r.body.length > 0;
}
