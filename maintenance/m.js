import { DN_SCHEMA, dnDefaults } from '../src/schema.js';
import { ADMIN_EMAIL } from '../src/admin.js';
import { cloudCfg } from '../src/cloud.js';
import * as MFA from '../src/mfa.js';
import { PLAN } from '../src/schema4.js';
const DEF = dnDefaults(), FIELD = {};
DN_SCHEMA.forEach(function (p) { p.fields.forEach(function (f) { FIELD[f.k] = f; }); });
const $ = (s, r) => (r || document).querySelector(s);
const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>', badge: '<circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 21l5-3 5 3-1.5-7.5"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/>',
  type: '<path d="M4 7V4h16v3"/><path d="M12 4v16"/><path d="M9 20h6"/>', shape: '<rect x="3" y="3" width="8" height="8" rx="2"/><circle cx="17" cy="7" r="4"/><path d="M3 21l4-8 4 8z"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/>', book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M9 7h7"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>', users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  tool: '<path d="M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5l-2.4 2.4-2.6-.6-.6-2.6z"/>', refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  msg: '<path d="M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-5.5A8 8 0 1 1 21 12z"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', code: '<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 4l-4 16"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>', heart: '<path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>', upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>'
};
const ic = (n, z) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="' + (z || 18) + '" height="' + (z || 18) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0">' + (IC[n] || '') + '</svg>';
let sb = null;
const S = { cfg: {}, draft: {}, rev: 0, at: '', err: '' };
const SP = {}; DN_SCHEMA.forEach(function (p) { SP[p.id] = p; });
const sp = (id) => ({ id: id, t: SP[id].title, i: SP[id].icon, s: SP[id] });
const PAGES = [{ id: 'overview', t: 'Overview', i: 'home' }, sp('brand'), sp('colors'), sp('type'), sp('shape'), sp('login'), sp('tiles'), sp('widgets'), sp('content'), sp('notify'), sp('accounts'), sp('maint'), sp('updates'),
  { id: 'clients', t: 'Clients', i: 'users' }, { id: 'messages', t: 'Messages', i: 'msg' }, { id: 'audit', t: 'Audit Log', i: 'list' }, sp('css'), { id: 'history', t: 'History & Backup', i: 'clock' }, { id: 'security', t: 'Security', i: 'shield' }, { id: 'health', t: 'Health', i: 'heart' }];
Object.assign(IC, {
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  chevR: '<path d="M9 18l6-6-6-6"/>',
  vol: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
  volx: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/>'
});
DN_SCHEMA.forEach(function (s) {
  if (!PAGES.some(function (p) { return p.id === s.id; })) {
    const at = PAGES.findIndex(function (p) { return p.id === 'clients'; });
    PAGES.splice(at < 0 ? PAGES.length : at, 0, { id: s.id, t: s.title, i: s.icon, s: s });
  }
});
const NAVG = [['Dashboard', ['overview']], ['Planned Features', PLAN.map(function (p) { return p.id; })], ['Look & Feel', ['brand', 'colors', 'type', 'type2', 'shape', 'effects', 'panels', 'controls']],
  ['Home & Menus', ['widgets', 'tiles', 'hero', 'tiles2', 'nav2', 'notifbar']], ['Screens', ['login', 'content', 'labels', 'dialogs', 'overlays', 'reports', 'adminlook']],
  ['Behaviour', ['daily', 'fingerprint', 'dnfeatures', 'notify', 'accounts', 'maint', 'updates']], ['People & Data', ['clients', 'messages', 'audit']], ['System', ['css', 'history', 'security', 'health']]];
function modCount(p) { if (!p.s) return 0; return p.s.fields.filter(function (f) { return S.cfg[f.k] !== undefined && S.cfg[f.k] !== DEF[f.k]; }).length; }
function pageHit(p, q) { return !q || p.t.toLowerCase().indexOf(q) >= 0 || (p.s && p.s.fields.some(function (f) { return f.l.toLowerCase().indexOf(q) >= 0; })); }
function enhanceNav(active) {
  const nv = $('#nv'); if (!nv) return;
  if (!$('#nsq')) { const w = document.createElement('div'); w.className = 'nsr'; w.innerHTML = ic('search', 16) + '<input id="nsq" placeholder="Search pages or settings  ( / )" autocomplete="off">'; nv.parentNode.insertBefore(w, nv); }
  const q = ($('#nsq').value || '').trim().toLowerCase();
  let shut = {}; try { shut = JSON.parse(localStorage.getItem('dn_mm_shut') || '{}'); } catch (e) {}
  const used = {}; NAVG.forEach(function (g) { g[1].forEach(function (id) { used[id] = 1; }); });
  const groups = NAVG.map(function (g) { return [g[0], g[1].map(function (id) { return PAGES.find(function (p) { return p.id === id; }); }).filter(Boolean)]; });
  const rest = PAGES.filter(function (p) { return !used[p.id]; }); if (rest.length) groups.push(['More', rest]);
  nv.innerHTML = groups.map(function (g) {
    const it = g[1].filter(function (p) { return pageHit(p, q); }); if (!it.length) return '';
    return '<div class="ng' + (!q && shut[g[0]] ? ' shut' : '') + '"><button class="ngh" data-g="' + esc(g[0]) + '">' + esc(g[0]) + '<i>' + ic('chevR', 14) + '</i></button><div class="ngl">' +
      it.map(function (p) { const n = modCount(p); return '<a href="#/' + p.id + '" data-p="' + p.id + '" class="' + (p.id === active ? 'on' : '') + '">' + ic(p.i, 18) + '<span>' + esc(p.t) + '</span>' + (n ? '<em class="nbd">' + n + '</em>' : '') + '</a>'; }).join('') + '</div></div>';
  }).join('') || '<div class="em" style="color:#8e99c4">No page matches</div>';
  sndBtn();
}
function skelPage() {
  let r = ''; for (let i = 0; i < 7; i++) r += '<div class="skr"><div><div class="sk l"></div><div class="sk s"></div></div><div class="sk b"></div><div class="sk c"></div></div>';
  return '<div class="ph"><div class="sk h"></div><div class="sk" style="height:12px;width:55%"></div></div><div class="cd">' + r + '</div>';
}
function skel() {
  let n = ''; for (let i = 0; i < 9; i++) n += '<div class="sk" style="height:36px;margin:8px 4px"></div>';
  document.getElementById('app').innerHTML = '<div class="sh"><aside class="sd sdk"><div class="sb"><div class="sk" style="width:40px;height:40px;border-radius:12px"></div><div style="flex:1"><div class="sk l" style="width:70%"></div><div class="sk s"></div></div></div><div style="padding:12px">' + n + '</div></aside><div class="mn"><header class="tp"><div class="sk" style="height:22px;width:180px"></div></header><main id="main">' + skelPage() + '</main></div></div>';
}
function pbar() { let b = document.getElementById('pbar'); if (b) b.remove(); b = document.createElement('div'); b.id = 'pbar'; document.body.appendChild(b); setTimeout(function () { b.remove(); }, 750); }
let AC = null;
function sndOn() { try { return localStorage.getItem('dn_mm_snd') !== '0'; } catch (e) { return true; } }
function chime(kind) {
  if (!sndOn()) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    AC = AC || new Ctx(); if (AC.state === 'suspended') AC.resume();
    const seq = kind === 'push' ? [[523, 0], [784, 0.12], [1047, 0.24], [1319, 0.38]] : [[659, 0], [880, 0.12], [1175, 0.26]];
    const t0 = AC.currentTime + 0.02;
    seq.forEach(function (n) {
      const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, t0 + n[1]); g.gain.exponentialRampToValueAtTime(0.35, t0 + n[1] + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + 0.55);
      o.connect(g); g.connect(AC.destination); o.start(t0 + n[1]); o.stop(t0 + n[1] + 0.6);
    });
  } catch (e) {}
}
function sndBtn() {
  const tp = document.querySelector('.tp'); if (!tp) return; let b = document.getElementById('snd');
  if (!b) { b = document.createElement('button'); b.id = 'snd'; b.className = 'b g sm'; tp.insertBefore(b, tp.querySelector('.vs')); }
  b.innerHTML = ic(sndOn() ? 'vol' : 'volx', 15) + ' ' + (sndOn() ? 'Sound on' : 'Muted');
}
document.addEventListener('input', function (e) { if (e.target && e.target.id === 'nsq') enhanceNav(location.hash.replace('#/', '') || 'overview'); });
document.addEventListener('click', function (e) {
  const g = e.target.closest && e.target.closest('.ngh');
  if (g) { let sh = {}; try { sh = JSON.parse(localStorage.getItem('dn_mm_shut') || '{}'); } catch (x) {} sh[g.dataset.g] = !sh[g.dataset.g]; try { localStorage.setItem('dn_mm_shut', JSON.stringify(sh)); } catch (x) {} g.parentNode.classList.toggle('shut', !!sh[g.dataset.g]); return; }
  if (e.target.closest && e.target.closest('#snd')) { try { localStorage.setItem('dn_mm_snd', sndOn() ? '0' : '1'); } catch (x) {} sndBtn(); chime('ok'); }
});
document.addEventListener('keydown', function (e) {
  const tag = ((document.activeElement || {}).tagName || '');
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag)) { const i = document.getElementById('nsq'); if (i) { e.preventDefault(); const sd = document.getElementById('sd'); if (sd) sd.classList.add('open'); i.focus(); } }
  if (e.key === 'Escape') { const sd = document.getElementById('sd'); if (sd) sd.classList.remove('open'); }
});
let swp = null;
document.addEventListener('touchstart', function (e) { swp = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
document.addEventListener('touchend', function (e) {
  if (!swp) return; const dx = e.changedTouches[0].clientX - swp[0], dy = Math.abs(e.changedTouches[0].clientY - swp[1]), sd = document.getElementById('sd');
  if (sd && dy < 60) { if (dx > 70 && swp[0] < 28) sd.classList.add('open'); else if (dx < -70) sd.classList.remove('open'); }
  swp = null;
}, { passive: true });

const PG = {};
const fmtD = (v) => v ? new Date(v).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) : '-';
function toast(m) { document.querySelector('.tt') && document.querySelector('.tt').remove(); const d = document.createElement('div'); d.className = 'tt'; d.textContent = m; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }
function ask(title, msg, o) {
  o = o || {};
  return new Promise(function (res) {
    const d = document.createElement('div'); d.className = 'md';
    d.innerHTML = '<div class="mc"><h3>' + esc(title) + '</h3><p>' + esc(msg || '') + '</p>' + (o.input ? '<input id="mi" placeholder="' + esc(o.input) + '">' : '') + '<div class="mr"><button class="b g" data-v="0">Cancel</button><button class="b ' + (o.danger ? 'd' : '') + '" data-v="1">' + esc(o.ok || 'Confirm') + '</button></div></div>';
    document.body.appendChild(d);
    d.onclick = function (e) { const b = e.target.closest('[data-v]'); if (!b && e.target !== d) return; const v = b && b.dataset.v === '1'; const t = o.input ? (d.querySelector('#mi').value || '') : ''; d.remove(); res(v ? { v: t } : null); };
  });
}
async function rest(path, opt) {
  opt = opt || {}; const c = cloudCfg(); const h = Object.assign({ apikey: c.key, 'Content-Type': 'application/json' }, opt.headers || {});
  try { const r = await fetch(c.url.replace(/\/+$/, '') + '/rest/v1/' + path, Object.assign({}, opt, { headers: h })); const tx = await r.text(); let b = null; try { b = tx ? JSON.parse(tx) : null; } catch (e) { b = tx; } return { ok: r.ok, status: r.status, body: b, res: r }; }
  catch (e) { return { ok: false, status: 0, body: null }; }
}
async function count(path) { const r = await rest(path, { headers: { Prefer: 'count=exact', Range: '0-0' } }); if (!r.ok || !r.res) return '?'; const m = /\/(\d+)$/.exec(r.res.headers.get('content-range') || ''); return m ? Number(m[1]) : '?'; }
async function loadCfg() {
  const r = await sb.from('dn_config').select('value').eq('key', 'app').maybeSingle();
  if (r.error) { S.err = r.error.message || 'Config table not ready'; return; }
  S.err = ''; const v = (r.data && r.data.value) || {}; S.rev = v._rev || 0; S.at = v._at || '';
  const c = Object.assign({}, v); delete c._rev; delete c._at; S.cfg = c; S.draft = Object.assign({}, c);
}
function dirtyKeys() { const k = new Set(Object.keys(S.cfg).concat(Object.keys(S.draft))); return Array.from(k).filter(function (x) { return S.draft[x] !== S.cfg[x]; }); }
function markDirty() { const n = dirtyKeys().length, b = $('#db'); if (!b) return; b.hidden = n === 0; b.innerHTML = '<span>' + n + ' unpublished change' + (n === 1 ? '' : 's') + '</span><button class="b g sm" id="dd">Discard</button><button class="b sm" id="dp">Publish</button>'; }
async function publish(note) {
  const clean = {}; Object.keys(S.draft).forEach(function (k) { const v = S.draft[k]; if (v !== undefined && v !== DEF[k]) clean[k] = v; });
  const val = Object.assign({}, clean, { _rev: (S.rev || 0) + 1, _at: new Date().toISOString() });
  const r = await sb.from('dn_config').upsert({ key: 'app', value: val, updated_at: new Date().toISOString(), updated_by: ADMIN_EMAIL });
  if (r.error) throw r.error;
  await sb.from('dn_config').insert({ key: 'rev:' + Date.now(), value: { cfg: clean, note: note || '', rev: val._rev, at: val._at } });
  const old = await sb.from('dn_config').select('key').like('key', 'rev:%').order('key', { ascending: false });
  const del = ((old.data || []).slice(25)).map(function (x) { return x.key; }); if (del.length) await sb.from('dn_config').delete().in('key', del);
  S.cfg = clean; S.draft = Object.assign({}, clean); S.rev = val._rev; S.at = val._at; markDirty();
}
async function doPublish() { const a = await ask('Publish changes?', 'Every client picks this up within about a minute. Add a note so you can find this version later.', { input: 'Note (optional)', ok: 'Publish' }); if (!a) return; try { await publish(a.v); chime('ok'); toast('Published. Revision ' + S.rev); route(); } catch (e) { toast('Failed: ' + (e.message || e)); } }
function head(t, s) { return '<div class="ph"><h1>' + esc(t) + '</h1><p>' + esc(s || '') + '</p></div>'; }
function fieldHtml(f) {
  const set = S.draft[f.k] !== undefined, v = set ? S.draft[f.k] : f.d, ch = set && S.draft[f.k] !== f.d; let c = '';
  if (f.t === 'toggle') c = '<button class="sw' + (v ? ' on' : '') + '" data-tg="' + f.k + '"><i></i></button>';
  else if (f.t === 'text') c = '<input data-k="' + f.k + '" value="' + esc(v) + '" placeholder="' + esc(f.ph || 'Original') + '">';
  else if (f.t === 'textarea') c = '<textarea data-k="' + f.k + '" rows="' + (f.rows || 4) + '" placeholder="' + esc(f.ph || 'Empty keeps the original') + '">' + esc(v) + '</textarea>';
  else if (f.t === 'color') c = '<div class="cr"><input type="color" data-k="' + f.k + '" value="' + (v || f.fb) + '"><span>' + (v || 'Original') + '</span></div>';
  else if (f.t === 'range') c = '<div class="cr"><input type="range" data-k="' + f.k + '" min="' + f.mn + '" max="' + f.mx + '" step="' + f.st + '" value="' + v + '"><b data-o="' + f.k + '">' + v + (f.u || '') + '</b></div>';
  else if (f.t === 'number') c = '<input type="number" data-k="' + f.k + '" min="' + f.mn + '" max="' + f.mx + '" value="' + v + '">';
  else if (f.t === 'select') c = '<select data-k="' + f.k + '">' + f.o.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
  return '<div class="fr"><div class="fl"><b>' + esc(f.l) + '</b>' + (f.h ? '<small>' + esc(f.h) + '</small>' : '') + '</div><div class="fc">' + c + '</div><button class="rs' + (ch ? '' : ' off') + '" data-rs="' + f.k + '" title="Reset to default">' + ic('refresh', 14) + '</button></div>';
}
async function pushUpdate() { const a = await ask('Push update to all clients?', 'Every client who opens the app online will be asked to reload. Use this after you publish changes.', { ok: 'Push update' }); if (!a) return; S.draft.pushNonce = Date.now(); try { await publish('Push update'); chime('push'); toast('Update pushed'); route(); } catch (e) { toast('Failed: ' + (e.message || e)); } }
async function renderSchema(m, p) {
  let h = head(p.t, p.s.sub);
  if (S.err) h += '<div class="cd err">' + esc(S.err) + '<br><small>Run the setup SQL in Supabase, then reload.</small></div>';
  let g = null, body = '';
  p.s.fields.forEach(function (f) { if (f.g && f.g !== g) { g = f.g; body += '<div class="gh">' + esc(g) + '</div>'; } body += fieldHtml(f); });
  h += '<div class="cd fg">' + body + '</div>';
  if (p.s.x === 'releases') {
    let rl = []; try { const r = await fetch('https://api.github.com/repos/yalerimatechnologies-eng/dadanoor/releases?per_page=8'); if (r.ok) rl = await r.json(); } catch (e) {}
    h += '<div class="cd"><div class="gh" style="margin-top:0">Android releases</div>' + (rl.length ? rl.map(function (x) { const a = (x.assets || []).find(function (z) { return z.name === 'dadanoor.apk'; }); return '<div class="rw"><div class="t"><b>' + esc(x.tag_name) + '</b><span>' + fmtD(x.published_at) + ' | ' + (a ? (a.size / 1048576).toFixed(1) + ' MB' : 'no APK') + '</span></div><span class="bd" style="color:' + (x.prerelease ? '#f59e0b' : '#14a76c') + '">' + (x.prerelease ? 'testing' : 'stable') + '</span></div>'; }).join('') : '<div class="em">No releases found, or the repository is private.</div>') + '<p style="color:var(--sub);font-size:.82rem;margin-top:.6rem">The newest release is what the download page and the app show. Publish a new one in Termux with <b>bash ~/dn_tools/release_app.sh 1.0.7 "notes"</b>. Roll back with <b>bash ~/dn_tools/promote.sh withdraw vX</b>.</p></div>';
  }
  if (p.s.x === 'updates') {
    const v = await fetch('../version.json?x=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return null; });
    h += '<div class="cd"><div class="gh" style="margin-top:0">Release status</div><div class="rw"><div class="t"><b>Deployed app build</b><span>' + (v ? esc(v.v) : 'version.json not found') + '</span></div></div><div class="rw"><div class="t"><b>Published settings revision</b><span>' + S.rev + ' | ' + fmtD(S.at) + '</span></div></div><div class="rw"><div class="t"><b>Last pushed update</b><span>' + (S.cfg.pushNonce ? fmtD(Number(S.cfg.pushNonce)) : 'Never') + '</span></div><div class="a"><button class="b" id="pu">Push update now</button></div></div><p style="color:var(--sub);font-size:.82rem;margin-top:.6rem">New app code goes live with <b>bash release.sh</b> in Termux. Pushing an update makes online clients reload so they take the new code and these settings.</p></div>';
  }
  m.innerHTML = h; markDirty();
}
PG.overview = async function (m) {
  const c = await Promise.all([count('dn_profiles?select=id&role=neq.superadmin'), count('dn_profiles?select=id&status=eq.active&role=neq.superadmin'), count('dn_profiles?select=id&status=eq.suspended'), count('dn_messages?select=id&active=eq.true'), count('dn_audit?select=id')]);
  const v = await fetch('../version.json?x=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return null; });
  const mod = Object.keys(S.cfg).filter(function (k) { return S.cfg[k] !== DEF[k]; }).length;
  const st = function (l, x) { return '<div class="st"><small>' + l + '</small><b>' + x + '</b></div>'; };
  m.innerHTML = head('Overview', 'Live status of DADA NOOR.') + (S.err ? '<div class="cd err">' + esc(S.err) + '<br><small>Run the setup SQL in Supabase once, then reload.</small></div>' : '') +
    '<div class="grid">' + st('Clients', c[0]) + st('Active', c[1]) + st('Suspended', c[2]) + st('Live messages', c[3]) + st('Audit records', c[4]) + st('Customised settings', mod) + st('Settings revision', S.rev) + st('App build', v ? String(v.v).slice(-6) : '?') + '</div>' +
    '<div class="cd"><div class="gh" style="margin-top:0">Quick actions</div><div class="a" style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="b" id="qm">' + (S.cfg.maintOn ? 'Turn maintenance OFF' : 'Turn maintenance ON') + '</button><button class="b g" id="pu">Push update to clients</button><a class="b g" style="text-decoration:none" href="../" target="_blank">Open the app</a></div></div>';
  const q = $('#qm'); if (q) q.onclick = async function () { const on = !S.cfg.maintOn; const a = await ask(on ? 'Turn maintenance ON?' : 'Turn maintenance OFF?', on ? 'All clients will see the maintenance screen.' : 'Clients can use the app again.', { ok: 'Confirm', danger: on }); if (!a) return; S.draft.maintOn = on; try { await publish(on ? 'Maintenance on' : 'Maintenance off'); toast('Done'); route(); } catch (e) { toast('Failed: ' + (e.message || e)); } };
};
PG.clients = async function (m) {
  const r = await rest('dn_profiles?select=id,name,email,status,source,device,registered_at,role&role=neq.superadmin&order=registered_at.desc&limit=500');
  if (!r.ok) throw new Error('Could not load clients (HTTP ' + r.status + ')');
  const rows = r.body || []; let q = '', f = 'all';
  const col = { active: '#14a76c', suspended: '#f59e0b', archived: '#8a93b2' };
  const draw = function () {
    const l = rows.filter(function (x) { return (f === 'all' || (x.status || 'active') === f) && (!q || (x.name + ' ' + x.email).toLowerCase().indexOf(q) >= 0); });
    $('#cl').innerHTML = l.length ? l.map(function (x) { const s = x.status || 'active'; return '<div class="rw"><div class="t"><b>' + esc(x.name) + '</b><span>' + esc(x.email) + ' | ' + esc(x.source || 'unknown') + ' | ' + fmtD(x.registered_at) + '</span></div><span class="bd" style="color:' + col[s] + '">' + s + '</span><div class="a">' +
      (s !== 'active' ? '<button class="b ok sm" data-ca="active" data-em="' + esc(x.email) + '">Activate</button>' : '<button class="b am sm" data-ca="suspended" data-em="' + esc(x.email) + '">Suspend</button>') + (s !== 'archived' ? '<button class="b g sm" data-ca="archived" data-em="' + esc(x.email) + '">Archive</button>' : '') + '<button class="b d sm" data-ca="delete" data-em="' + esc(x.email) + '">Delete</button></div></div>'; }).join('') : '<div class="em">No clients</div>';
  };
  m.innerHTML = head('Clients', rows.length + ' registered clients.') + '<div class="cd"><div class="tb"><input id="cq" placeholder="Search name or email"><select id="cf"><option value="all">All</option><option value="active">Active</option><option value="suspended">Suspended</option><option value="archived">Archived</option></select></div><div id="cl"></div></div>';
  draw();
  m.oninput = function (e) { if (e.target.id === 'cq') { q = e.target.value.trim().toLowerCase(); draw(); } if (e.target.id === 'cf') { f = e.target.value; draw(); } };
  m.onclick = async function (e) {
    const b = e.target.closest('[data-ca]'); if (!b) return; const a = b.dataset.ca, em = b.dataset.em;
    if (!(await ask(a === 'delete' ? 'Delete this client?' : 'Change status to ' + a + '?', em, { danger: a === 'delete', ok: a === 'delete' ? 'Delete' : 'Confirm' }))) return;
    const u = a === 'delete' ? await rest('dn_profiles?email=eq.' + encodeURIComponent(em), { method: 'DELETE', headers: { Prefer: 'return=minimal' } }) : await rest('dn_profiles?email=eq.' + encodeURIComponent(em), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: a, status_at: new Date().toISOString() }) });
    if (!u.ok) { toast('Failed (HTTP ' + u.status + ')'); return; } toast('Done'); route();
  };
};
PG.messages = async function (m) {
  const r = await rest('dn_messages?select=*&order=created_at.desc&limit=50'); if (!r.ok) throw new Error('Could not load messages (HTTP ' + r.status + ')');
  const rows = r.body || [], now = Date.now();
  m.innerHTML = head('Messages', 'Announcements shown on every client Home page. Pictures can be added from the Message Center inside the app.') +
    '<div class="cd"><div class="fm"><input id="mt" placeholder="Title" maxlength="80"><textarea id="mb2" rows="4" placeholder="Message text" maxlength="1500"></textarea><input id="ml" placeholder="Link (https://...) optional"><input id="mlb" placeholder="Button text, e.g. Read more"><select id="md"><option value="3600">Show for 1 hour</option><option value="86400" selected>Show for 1 day</option><option value="259200">Show for 3 days</option><option value="604800">Show for 7 days</option><option value="2592000">Show for 30 days</option><option value="0">Until I turn it off</option></select><button class="b" id="mp">Post message</button></div></div>' +
    '<div class="cd">' + (rows.length ? rows.map(function (x) { const ex = x.expires_at && Date.parse(x.expires_at) <= now, s = !x.active ? ['Off', '#8a93b2'] : ex ? ['Expired', '#f59e0b'] : ['Live', '#14a76c']; return '<div class="rw"><div class="t"><b>' + esc(x.title || '(no title)') + '</b><span>' + esc(String(x.body || '').slice(0, 100)) + ' | ' + fmtD(x.created_at) + '</span></div><span class="bd" style="color:' + s[1] + '">' + s[0] + '</span><div class="a"><button class="b g sm" data-mt="' + x.id + '" data-on="' + (x.active ? 1 : 0) + '">' + (x.active ? 'Turn off' : 'Turn on') + '</button><button class="b d sm" data-md="' + x.id + '">Delete</button></div></div>'; }).join('') : '<div class="em">No messages</div>') + '</div>';
  m.onclick = async function (e) {
    if (e.target.id === 'mp') {
      const t = $('#mt').value.trim(), b = $('#mb2').value.trim(), l = $('#ml').value.trim(), d = $('#md').value;
      if (!t && !b) return toast('Add a title or text'); if (l && !/^https?:\/\//i.test(l)) return toast('The link must start with https://');
      const u = await rest('dn_messages', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([{ title: t || null, body: b || null, link: l || null, link_label: $('#mlb').value.trim() || null, expires_at: d !== '0' ? new Date(Date.now() + Number(d) * 1000).toISOString() : null, active: true, by_email: ADMIN_EMAIL }]) });
      if (!u.ok) return toast('Failed (HTTP ' + u.status + ')'); toast('Posted'); route(); return;
    }
    const t = e.target.closest('[data-mt]'), d = e.target.closest('[data-md]');
    if (t) { const u = await rest('dn_messages?id=eq.' + t.dataset.mt, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ active: t.dataset.on !== '1' }) }); if (u.ok) route(); else toast('Failed'); }
    if (d && await ask('Delete this message?', 'Clients will stop seeing it.', { danger: true, ok: 'Delete' })) { const u = await rest('dn_messages?id=eq.' + d.dataset.md, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); if (u.ok) route(); else toast('Failed'); }
  };
};
PG.audit = async function (m) {
  const r = await rest('dn_audit?select=*&order=at.desc&limit=300'); if (!r.ok) throw new Error('Could not load the audit log (HTTP ' + r.status + ')');
  const rows = r.body || []; let q = '', ev = 'all';
  const evs = Array.from(new Set(rows.map(function (x) { return x.event; })));
  const draw = function () {
    const l = rows.filter(function (x) { return (ev === 'all' || x.event === ev) && (!q || JSON.stringify(x).toLowerCase().indexOf(q) >= 0); }).slice(0, 150);
    $('#al').innerHTML = l.length ? l.map(function (x) { return '<div class="rw"><div class="t"><b>' + esc(x.event) + ' <span style="font-weight:400;color:var(--sub)">' + esc(x.name || x.email || '') + '</span></b><span>IP ' + esc(x.ip || '?') + ' | ' + esc([x.city, x.region, x.country].filter(Boolean).join(', ') || 'unknown place') + '</span><span>' + esc((x.device || '') + (x.detail ? ' | ' + x.detail : '')) + '</span></div><span class="bd" style="color:var(--sub)">' + fmtD(x.at) + '</span></div>'; }).join('') : '<div class="em">No records</div>';
  };
  m.innerHTML = head('Audit Log', rows.length + ' latest records.') + '<div class="cd"><div class="tb"><input id="aq" placeholder="Search IP, name, email, place"><select id="ae"><option value="all">All events</option>' + evs.map(function (e) { return '<option>' + esc(e) + '</option>'; }).join('') + '</select><button class="b g" id="ax">' + ic('download', 15) + ' CSV</button></div><div id="al"></div></div>';
  draw();
  m.oninput = function (e) { if (e.target.id === 'aq') { q = e.target.value.trim().toLowerCase(); draw(); } if (e.target.id === 'ae') { ev = e.target.value; draw(); } };
  m.onclick = function (e) {
    if (!e.target.closest('#ax')) return; const cols = ['at', 'event', 'email', 'name', 'ip', 'city', 'region', 'country', 'device', 'detail'];
    const csv = [cols.join(',')].concat(rows.map(function (x) { return cols.map(function (c) { return '"' + String(x[c] == null ? '' : x[c]).replace(/"/g, '""') + '"'; }).join(','); })).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'audit.csv'; a.click();
  };
};
PG.history = async function (m) {
  const r = await sb.from('dn_config').select('key,value').like('key', 'rev:%').order('key', { ascending: false }).limit(25);
  const rows = r.data || [];
  m.innerHTML = head('History & Backup', 'Every published version is kept. Restoring loads it as a draft that you can review and publish.') +
    '<div class="cd"><div class="a" style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="b g" id="ex">' + ic('download', 15) + ' Export settings</button><label class="b g" style="cursor:pointer">' + ic('upload', 15) + ' Import settings<input id="im" type="file" accept=".json" hidden></label><button class="b d" id="rd">Reset everything to defaults</button></div></div>' +
    '<div class="cd">' + (rows.length ? rows.map(function (x) { const v = x.value || {}; return '<div class="rw"><div class="t"><b>Revision ' + esc(v.rev) + '</b><span>' + fmtD(v.at || Number(x.key.slice(4))) + ' | ' + Object.keys(v.cfg || {}).length + ' customised | ' + esc(v.note || 'no note') + '</span></div><div class="a"><button class="b g sm" data-rv="' + esc(x.key) + '">Load as draft</button></div></div>'; }).join('') : '<div class="em">No revisions yet</div>') + '</div>';
  m.onclick = async function (e) {
    if (e.target.closest('#ex')) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S.cfg, null, 2)], { type: 'application/json' })); a.download = 'dadanoor-settings.json'; a.click(); return; }
    if (e.target.closest('#rd')) { if (!(await ask('Reset all settings?', 'This loads the original defaults as a draft. Nothing changes for clients until you publish.', { danger: true, ok: 'Load defaults' }))) return; S.draft = {}; markDirty(); toast('Defaults loaded as draft'); return; }
    const b = e.target.closest('[data-rv]'); if (!b) return; const x = rows.find(function (z) { return z.key === b.dataset.rv; }); S.draft = Object.assign({}, (x.value && x.value.cfg) || {}); markDirty(); toast('Loaded as draft. Publish to apply.');
  };
  m.onchange = function (e) {
    if (e.target.id !== 'im') return; const fl = e.target.files[0]; if (!fl) return; const rd = new FileReader();
    rd.onload = function () { try { const o = JSON.parse(rd.result), c = {}; Object.keys(o).forEach(function (k) { if (FIELD[k] || k === 'pushNonce') c[k] = o[k]; }); S.draft = c; markDirty(); toast('Imported as draft. Publish to apply.'); } catch (x) { toast('Not a valid settings file'); } };
    rd.readAsText(fl);
  };
};
PG.security = async function (m) {
  const a = await sb.auth.mfa.getAuthenticatorAssuranceLevel(), l = await sb.auth.mfa.listFactors(), f = (l.data && l.data.totp) || [];
  m.innerHTML = head('Security', 'Your administrator account and two-factor authentication.') +
    '<div class="cd"><div class="rw"><div class="t"><b>Signed in as</b><span>' + esc(ADMIN_EMAIL) + '</span></div></div><div class="rw"><div class="t"><b>Session level</b><span>' + esc(a.data ? a.data.currentLevel : '?') + ' (aal2 = two-factor verified)</span></div></div><div class="rw"><div class="t"><b>Authenticator apps</b><span>' + f.length + ' enabled' + (f[0] ? ' | added ' + fmtD(f[0].created_at) : '') + '</span></div><div class="a"><button class="b d sm" id="rf">Reset authenticator</button></div></div></div>' +
    '<div class="cd"><div class="gh" style="margin-top:0">Change password</div><div class="fm"><input id="p1" type="password" placeholder="New password (10+ characters)"><input id="p2" type="password" placeholder="Repeat password"><button class="b" id="pw">Save password</button></div></div>' +
    '<div class="cd"><div class="a" style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="b g" id="so">Sign out here</button><button class="b d" id="sg">Sign out on all devices</button></div></div>';
  m.onclick = async function (e) {
    const id = e.target.closest('button') && e.target.closest('button').id;
    if (id === 'pw') { const p1 = $('#p1').value, p2 = $('#p2').value; if (p1.length < 10) return toast('Use at least 10 characters'); if (p1 !== p2) return toast('The passwords do not match'); try { await MFA.changePassword(p1); toast('Password changed'); } catch (x) { toast(x.message || 'Failed'); } }
    if (id === 'so') { await MFA.signOut(); sessionStorage.removeItem('dn_mm_ok'); location.reload(); }
    if (id === 'sg') { if (!(await ask('Sign out everywhere?', 'Every device signed in as the administrator will be signed out.', { danger: true }))) return; await MFA.signOut('global'); sessionStorage.removeItem('dn_mm_ok'); location.reload(); }
    if (id === 'rf') { if (!(await ask('Reset the authenticator?', 'The current authenticator stops working and you set up a new QR code now.', { danger: true, ok: 'Reset' }))) return; try { await MFA.resetFactors(); sessionStorage.removeItem('dn_mm_ok'); location.reload(); } catch (x) { toast(x.message || 'Failed'); } }
  };
};
PG.health = async function (m) {
  const rows = [], add = function (n, ok, d) { rows.push([n, ok, d || '']); };
  for (const t of ['dn_profiles', 'dn_settings', 'dn_messages', 'dn_audit', 'dn_config']) { const r = await rest(t + '?select=*&limit=1'); add('Table ' + t, r.ok, r.ok ? 'reachable' : 'HTTP ' + r.status + (r.status === 404 ? ' (table missing)' : '')); }
  const v = await fetch('../version.json?x=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return null; }); add('Deployed version file', !!v, v ? v.v : 'missing');
  const g = await sb.auth.getSession(); add('Administrator session', !!(g.data && g.data.session), g.data && g.data.session ? g.data.session.user.email : '');
  const a = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); add('Two-factor verified', !!(a.data && a.data.currentLevel === 'aal2'), a.data ? a.data.currentLevel : '?');
  add('Published settings', !S.err && S.rev > 0, S.err || (S.rev ? 'revision ' + S.rev : 'nothing published yet'));
  add('Quran data file', await fetch('../public/quran/mushaf.json', { method: 'HEAD' }).then(function (r) { return r.ok; }).catch(function () { return false; }));
  add('Service worker file', await fetch('../sw.js', { method: 'HEAD' }).then(function (r) { return r.ok; }).catch(function () { return false; }));
  m.innerHTML = head('Health', 'Checks run just now.') + '<div class="cd">' + rows.map(function (x) { return '<div class="rw"><span class="dot" style="background:' + (x[1] ? '#14a76c' : '#e5384f') + '"></span><div class="t"><b>' + esc(x[0]) + '</b><span>' + esc(x[2]) + '</span></div></div>'; }).join('') + '</div><button class="b" id="rh">Run again</button>';
  m.onclick = function (e) { if (e.target.id === 'rh') route(); };
};
async function route() {
  try { pbar(); } catch (e) {}
  const id = location.hash.replace('#/', '') || 'overview', p = PAGES.find(function (x) { return x.id === id; }) || PAGES[0], m = $('#main');
  enhanceNav(p.id);
  $('#pt').textContent = p.t; $('#sd').classList.remove('open'); window.scrollTo(0, 0); m.onclick = null; m.oninput = null; m.onchange = null;
  if (p.s) { if (p.s.x) m.innerHTML = skelPage(); await renderSchema(m, p); return; }
  m.innerHTML = skelPage();
  try { await PG[p.id](m); } catch (e) { m.innerHTML = '<div class="cd err">' + esc(e.message || e) + '</div>'; }
  markDirty();
}
function shell() {
  $('#app').innerHTML = '<div class="sh"><aside id="sd" class="sd"><div class="sb"><img src="../public/icon-192.png" alt=""><div><b>DADA NOOR</b><small>Maintenance</small></div></div><nav id="nv">' + PAGES.map(function (p) { return '<a href="#/' + p.id + '" data-p="' + p.id + '">' + ic(p.i, 18) + '<span>' + esc(p.t) + '</span></a>'; }).join('') + '</nav><div class="sf"><div>' + esc(ADMIN_EMAIL) + '</div><button class="b g" id="lo">Sign out</button></div></aside><div class="mn"><header class="tp"><button class="mb" id="mb">' + ic('menu', 22) + '</button><h2 id="pt"></h2><a class="vs" href="../" target="_blank">Open app</a></header><main id="main"></main></div><div id="db" class="db" hidden></div></div>';
  $('#mb').onclick = function () { $('#sd').classList.toggle('open'); };
  $('#lo').onclick = async function () { await MFA.signOut(); sessionStorage.removeItem('dn_mm_ok'); location.reload(); };
  const main = $('#main');
  main.addEventListener('input', function (e) {
    const el = e.target, k = el.dataset && el.dataset.k; if (!k || !FIELD[k]) return; const f = FIELD[k]; let v = el.value;
    if (f.t === 'range' || f.t === 'number' || (f.t === 'select' && f.n)) v = Number(v);
    S.draft[k] = v; const o = main.querySelector('[data-o="' + k + '"]'); if (o) o.textContent = v + (f.u || '');
    if (f.t === 'color' && el.nextElementSibling) el.nextElementSibling.textContent = v;
    const rs = main.querySelector('[data-rs="' + k + '"]'); if (rs) rs.classList.remove('off'); markDirty();
  });
  main.addEventListener('click', function (e) {
    const t = e.target.closest('[data-tg]'); if (t) { const k = t.dataset.tg, cur = S.draft[k] !== undefined ? S.draft[k] : FIELD[k].d; S.draft[k] = !cur; t.classList.toggle('on', !cur); const rs = main.querySelector('[data-rs="' + k + '"]'); if (rs) rs.classList.remove('off'); markDirty(); return; }
    const r = e.target.closest('[data-rs]'); if (r) { delete S.draft[r.dataset.rs]; markDirty(); route(); return; }
    if (e.target.closest('#pu')) pushUpdate();
  });
  $('#db').addEventListener('click', function (e) { if (e.target.id === 'dp') doPublish(); if (e.target.id === 'dd') { S.draft = Object.assign({}, S.cfg); markDirty(); route(); } });
  window.addEventListener('hashchange', route);
  window.addEventListener('beforeunload', function (e) { if (dirtyKeys().length) { e.preventDefault(); e.returnValue = ''; } });
}
async function start() { skel(); sb = await MFA.client(); await loadCfg(); shell(); route(); }
async function boot() {
  $('#app').innerHTML = '<div class="lg"><div id="gate" style="width:100%;max-width:440px"></div></div>';
  /* dn-v33: a verified session stays signed in until Log out */
  try { const st = await MFA.status(ADMIN_EMAIL); if (st.stage === 'ok') return start(); } catch (e) {}
  MFA.mountGate($('#gate'), { email: ADMIN_EMAIL, brand: 'DADA NOOR MAINTENANCE', redirect: location.origin + '/maintenance.html', onOk: function () { sessionStorage.setItem('dn_mm_ok', '1'); start(); } });
}
boot();
