import { ico } from './icons2.js';
const KEY = 'dn_mushaf';
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const FONT = "var(--qf)";
const FONTS = { sch: ["'Scheherazade New','Amiri Quran','Noto Naskh Arabic',serif", 'Scheherazade'], amiri: ["'Amiri Quran','Amiri','Scheherazade New',serif", 'Amiri Quran'], naskh: ["'Noto Naskh Arabic','Scheherazade New',serif", 'Naskh'] };
const RM = /[\u06D6-\u06DE\u06E9]/g;
const cleanTxt = (s, keep) => keep ? s : String(s).replace(RM, '').replace(/ {2,}/g, ' ').trim();

const PAPER = {
  cream: { bg: 'linear-gradient(135deg,#fbf3dc,#f0e0b4)', k: '#2a1c0c', e: '#b88a2c', m: '#9a6b12', hl: 'rgba(184,138,44,.32)', bb: 'rgba(184,138,44,.16)' },
  white: { bg: 'linear-gradient(135deg,#ffffff,#f1f1ec)', k: '#171717', e: '#8d949b', m: '#7a6a2a', hl: 'rgba(120,130,150,.28)', bb: 'rgba(120,130,150,.12)' },
  night: { bg: 'linear-gradient(135deg,#171a22,#0d0f15)', k: '#efe6cf', e: '#8a6d2a', m: '#e0b84a', hl: 'rgba(224,184,74,.25)', bb: 'rgba(224,184,74,.1)' }
};
const RECS = [['ar.alafasy', 'Mishary Alafasy'], ['ar.abdulbasitmurattal', 'Abdul Basit'], ['ar.husary', 'Mahmoud Al-Husary'], ['ar.minshawi', 'Al-Minshawi'], ['ar.abdurrahmaansudais', 'As-Sudais'], ['ar.saoodshuraym', 'Ash-Shuraim'], ['ar.mahermuaiqly', 'Maher Al-Muaiqly']];
const CSS = '.mf-wrap{border-radius:1.2rem;padding:9px;box-shadow:0 22px 50px rgba(0,0,0,.38)}' +
  '.mf-in{border:2.5px solid var(--e);outline:1px solid var(--e);outline-offset:-8px;border-radius:.9rem;padding:.9rem .85rem 1rem}' +
  '.mf-hd{display:flex;justify-content:space-between;align-items:center;direction:ltr;font-size:.72rem;font-weight:800;color:var(--m);padding-bottom:.45rem;border-bottom:1px solid var(--e);margin-bottom:.6rem}' +
  '.mf-text{direction:rtl;text-align:justify;text-align-last:center;line-height:2.4;color:var(--k);font-family:' + FONT + '}' +
  '.mf-v{border-radius:6px;cursor:pointer;transition:background .2s}.mf-v.on{background:var(--hl)}' +
  '.mf-e{display:inline-flex;align-items:center;justify-content:center;min-width:1.8em;height:1.8em;margin:0 .3em;border:1.5px solid var(--m);border-radius:50%;color:var(--m);font-size:.6em;font-family:system-ui,sans-serif;font-weight:800;vertical-align:middle;white-space:nowrap;line-height:1}' +
  '.mf-bn{text-align:center;margin:.6rem 0;padding:.5rem;border:2px double var(--e);border-radius:.8rem;background:var(--bb);color:var(--k)}' +
  '.mf-bs{direction:rtl;text-align:center;color:var(--m);margin:.3rem 0 .7rem;font-family:' + FONT + '}' +
  '.mf-pn{text-align:center;margin-top:.8rem;color:var(--m);font-weight:900;letter-spacing:2px}';
const B = 'padding:0.6rem 0.5rem;border:1px solid rgba(192,192,192,0.4);border-radius:0.8rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:0.74rem;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:0.35rem;';
const R = B.replace('border:1px solid rgba(192,192,192,0.4)', 'border:none').replace('rgba(255,255,255,0.08)', 'var(--red)');
const col = (x) => '<div style="display:flex;flex-direction:column;gap:1.1rem;">' + x + '</div>';
const btn = (attr, label, on) => '<button ' + attr + ' style="' + (on ? R : B) + '">' + label + '</button>';

let M = { data: null, loading: false, err: '', view: 'read', idx: 'surah', sel: null, tr: null, trLoading: false, rr: null, audio: null, playing: null, gmap: null };

function pref() { try { return { page: 1, fs: (window.__DNC && window.__DNC.quranSize) || 27, font: (window.__DNC && window.__DNC.quranFont) || 'sch', paper: 'cream', tr: false, reciter: 'ar.alafasy', ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { page: 1, fs: (window.__DNC && window.__DNC.quranSize) || 27, font: (window.__DNC && window.__DNC.quranFont) || 'sch', paper: 'cream', tr: false, reciter: 'ar.alafasy' }; } }
function setPref(p) { const n = { ...pref(), ...p }; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} return n; }
function syncLast(s) { try { const q = JSON.parse(localStorage.getItem('dn_quran') || '{}'); q.last = s; localStorage.setItem('dn_quran', JSON.stringify(q)); } catch {} }

function boot() {
  if (!document.getElementById('mf-css')) { const s = document.createElement('style'); s.id = 'mf-css'; s.textContent = CSS; document.head.appendChild(s); }
  if (!document.getElementById('mf-fonts')) { const l = document.createElement('link'); l.id = 'mf-fonts'; l.rel = 'stylesheet'; l.href = './public/fonts/quran-fonts.css'; document.head.appendChild(l); }
}
boot();

function load(rr) {
  if (M.data || M.loading || M.err) return;
  M.loading = true;
  fetch('./public/quran/mushaf.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => {
    if (!j || !j.p || j.p.length !== 604 || !j.sn || j.sn.length !== 114) throw new Error('bad data');
    M.data = j; const g = {};
    j.p.forEach((pg, pi) => pg.forEach((a, ai) => { g[a[2]] = [pi + 1, ai]; }));
    M.gmap = g;
  }).catch(() => { M.err = 'missing'; }).finally(() => { M.loading = false; if (rr) rr(); });
}
function tload() {
  if (M.tr || M.trLoading) return;
  M.trLoading = true;
  fetch('./public/quran/quran.json').then(r => r.json()).then(j => { M.tr = j.s; }).catch(() => {}).finally(() => { M.trLoading = false; if (M.rr) M.rr(); });
}
const trText = (s, n) => (M.tr && M.tr[s - 1] && M.tr[s - 1][6][n - 1]) || '';

export function render(ctx, rr) {
  M.rr = rr; load(rr);
  if (M.err) return null;
  if (!M.data) return col('<div class="noor-glass-card" style="text-align:center;"><h3 style="font-weight:900;">Holy Quran</h3><p style="font-size:.85rem;margin-top:.6rem;">Opening the mushaf...</p></div>');
  const pr = pref();
  return M.view === 'index' ? renderIndex(pr) : renderPage(pr);
}

function renderIndex(pr) {
  const d = M.data, cur = Math.min(604, Math.max(1, pr.page));
  const tabs = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem;margin:.6rem 0;">' + btn('data-mf-idx="surah"', 'Surahs', M.idx === 'surah') + btn('data-mf-idx="juz"', 'Juz', M.idx === 'juz') + '</div>';
  let list = '';
  if (M.idx === 'juz') {
    const first = {}; d.j.forEach((j, i) => { if (!first[j]) first[j] = i + 1; });
    list = Object.keys(first).map(Number).sort((a, b) => a - b).map(j => '<button data-mf-open="' + first[j] + '" style="' + B + 'width:100%;justify-content:space-between;margin-bottom:.4rem;padding:.8rem 1rem;"><span>Juz ' + j + '</span><span style="font-weight:600;color:var(--silver);">Page ' + first[j] + '</span></button>').join('');
  } else {
    list = d.sn.map(x => '<button data-mf-open="' + x[4] + '" data-mf-item data-q="' + esc((x[0] + ' ' + x[2]).toLowerCase()) + '" style="' + B + 'width:100%;margin-bottom:.4rem;padding:.65rem .9rem;gap:.7rem;">' +
      '<span style="min-width:32px;height:32px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;border:1.5px solid var(--gold);color:var(--gold-bright);font-weight:900;">' + x[0] + '</span>' +
      '<span style="flex:1;text-align:left;"><span style="display:block;font-size:.86rem;">' + esc(x[2]) + '</span><span style="display:block;font-size:.66rem;font-weight:600;color:var(--silver);">' + esc(x[3]) + ' - ' + x[5] + ' ayahs - page ' + x[4] + '</span></span>' +
      '<span dir="rtl" style="font-family:' + FONT + ';font-size:1.2rem;">' + esc(x[1]) + '</span></button>').join('');
  }
  return col('<div class="noor-glass-card"><h3 style="font-size:1rem;font-weight:900;display:flex;align-items:center;gap:.5rem;">' + ico('book', 20) + ' Holy Quran</h3><div style="font-size:.72rem;color:var(--silver);margin:.2rem 0 .7rem;">604 pages. Works fully offline.</div>' +
    '<button data-mf-open="' + cur + '" style="' + R + 'width:100%;padding:.8rem;">' + ico('play', 14) + ' Continue reading: page ' + cur + '</button>' + tabs +
    (M.idx === 'surah' ? '<input id="mf-search" placeholder="Search surah name or number" style="width:100%;padding:.7rem .9rem;border-radius:.8rem;background:rgba(255,255,255,0.08);border:1px solid rgba(192,192,192,0.35);color:#fff;margin-bottom:.7rem;font-size:.84rem;outline:none;">' : '') + list + '</div>');
}

function renderPage(pr) {
  const d = M.data, pg = Math.min(604, Math.max(1, pr.page)), ay = d.p[pg - 1], pk = PAPER[pr.paper] || PAPER.cream, juz = d.j[pg - 1];
  let html = '', buf = '';
  const flush = () => { if (buf) { html += '<div class="mf-text" style="font-size:' + pr.fs + 'px;">' + buf + '</div>'; buf = ''; } };
  ay.forEach(a => {
    const s = a[0], n = a[1], g = a[2];
    if (n === 1) {
      flush();
      const x = d.sn[s - 1];
      html += '<div class="mf-bn"><div style="font-family:' + FONT + ';font-size:1.7rem;line-height:1.6;">' + esc(x[1]) + '</div><div style="font-size:.68rem;opacity:.85;">' + esc(x[2]) + ' - ' + esc(x[3]) + ' - ' + x[5] + ' ayahs</div></div>';
      if (s !== 1 && s !== 9) html += '<div class="mf-bs" style="font-size:' + Math.round(pr.fs * 1.08) + 'px;">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
    }
    buf += '<span class="mf-v' + (M.sel === g ? ' on' : '') + '" data-mf-v="' + g + '">' + esc(cleanTxt(a[3], pr.marks)) + ' <span class="mf-e">' + AR(n) + '</span></span> ';
  });
  flush();
  const names = [...new Set(ay.map(a => a[0]))].map(s => d.sn[s - 1][1]).join(' - ');
  const ctl = '<div class="noor-glass-card"><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:.4rem;">' +
    btn('data-mf-view="index"', ico('book', 14) + ' Index') + btn('data-mf-fs="-2"', ico('minus', 12) + ' A') + btn('data-mf-fs="2"', ico('plus', 12) + ' A') +
    btn('data-mf-paper', ico('palette', 14) + ' Paper') + btn('data-mf-tr', 'Trans.', pr.tr) + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem;margin-top:.4rem;">' + btn('data-mf-font', 'Font: ' + FONTS[pr.font || 'sch'][1]) + btn('data-mf-marks', 'Pause signs: ' + (pr.marks ? 'On' : 'Off'), pr.marks) + '</div></div>';
  const sheet = '<div id="mf-page" class="mf-wrap" style="background:' + pk.bg + ';--e:' + pk.e + ';--m:' + pk.m + ';--k:' + pk.k + ';--hl:' + pk.hl + ';--bb:' + pk.bb + ';"><div class="mf-in">' +
    '<div class="mf-hd"><span>Juz ' + juz + '</span><span dir="rtl" style="font-family:' + FONT + ';font-size:1rem;">' + esc(names) + '</span></div>' + html +
    '<div class="mf-pn">&#10022; ' + AR(pg) + ' &#10022;</div></div></div>';
  const nav = '<div class="noor-glass-card"><div style="display:grid;grid-template-columns:1fr 1fr;gap:.5rem;">' +
    '<button data-mf-nav="-1" style="' + B + '"' + (pg <= 1 ? ' disabled' : '') + '>' + ico('chevL', 15) + ' Previous page</button>' +
    '<button data-mf-nav="1" style="' + B + '"' + (pg >= 604 ? ' disabled' : '') + '>Next page ' + ico('chevR', 15) + '</button></div>' +
    '<div style="display:grid;grid-template-columns:1fr auto;gap:.5rem;margin-top:.6rem;"><input id="mf-jump" type="number" min="1" max="604" inputmode="numeric" placeholder="Go to page (1-604)" style="padding:.65rem .8rem;border-radius:.8rem;background:rgba(255,255,255,0.08);border:1px solid rgba(192,192,192,0.35);color:#fff;font-size:.82rem;outline:none;">' +
    '<button id="mf-jump-go" style="' + R + '">Go</button></div><div style="font-size:.66rem;color:var(--silver);margin-top:.5rem;">Swipe right for the next page, left for the previous. Tap any verse for translation and recitation.</div></div>';
  let sel = '';
  if (M.sel != null && M.gmap[M.sel]) {
    const pos = M.gmap[M.sel], a = d.p[pos[0] - 1][pos[1]], x = d.sn[a[0] - 1];
    tload();
    sel = '<div class="noor-glass-card"><div style="display:flex;justify-content:space-between;align-items:center;"><b>' + esc(x[2]) + ' ' + a[0] + ':' + a[1] + '</b><span style="font-size:.7rem;color:var(--silver);">Page ' + pos[0] + '</span></div>' +
      '<div style="font-size:.84rem;line-height:1.65;margin:.5rem 0;">' + (esc(trText(a[0], a[1])) || 'Loading translation...') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.5rem;"><button id="mf-play" style="' + R + '">' + ico('play', 14) + ' Play from here</button><button id="mf-stop" style="' + B + '">' + ico('stop', 14) + ' Stop</button></div>' +
      '<select id="mf-reciter" style="width:100%;margin-top:.5rem;padding:.6rem .8rem;border-radius:.8rem;background:#111;color:#fff;border:1px solid rgba(192,192,192,0.4);font-size:.8rem;">' + RECS.map(([id, n]) => '<option value="' + id + '"' + (pr.reciter === id ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>' +
      '<div id="mf-status" style="font-size:.7rem;color:var(--silver);margin-top:.5rem;">Recitation needs internet. Reading works offline.</div></div>';
  }
  let trs = '';
  if (pr.tr) {
    tload();
    trs = '<div class="noor-glass-card"><h3 style="font-size:.9rem;font-weight:900;margin-bottom:.4rem;">Translation (Sahih International)</h3>' +
      (M.tr ? ay.map(a => '<div style="padding:.5rem 0;border-bottom:1px solid rgba(192,192,192,0.18);font-size:.82rem;line-height:1.65;"><b style="color:var(--gold-bright);">' + a[0] + ':' + a[1] + '</b> ' + esc(trText(a[0], a[1])) + '</div>').join('') : 'Loading...') + '</div>';
  }
  return col(ctl + sheet + nav + sel + trs);
}

function goPage(p) {
  p = Math.max(1, Math.min(604, Math.round(p) || 1));
  setPref({ page: p }); M.sel = null;
  if (M.data) syncLast(M.data.p[p - 1][0][0]);
  M.view = 'read';
  if (M.rr) M.rr();
  window.scrollTo(0, 0);
}
function stopA() { if (M.audio) { try { M.audio.onended = null; M.audio.onerror = null; M.audio.pause(); } catch {} M.audio = null; } M.playing = null; }
function status(m) { const e = document.getElementById('mf-status'); if (e) e.textContent = m; }
function playG(g) {
  stopA();
  const pos = M.gmap && M.gmap[g]; if (!pos) return;
  const pr = pref();
  M.sel = g; M.playing = g;
  if (pos[0] !== pr.page) { setPref({ page: pos[0] }); syncLast(M.data.p[pos[0] - 1][0][0]); }
  const a = new Audio();
  const _u = 'https://cdn.islamic.network/quran/audio/64/' + pr.reciter + '/' + g + '.mp3';
  M.audio = a;
  a.onended = () => { if (g < 6236) playG(g + 1); else stopA(); };
  a.onerror = () => { stopA(); status('Recitation could not load. Check your internet connection.'); };
  srcFor(_u).then(function (u) { if (M.audio === a) { a.src = u; a.play().catch(function () {}); } });
  if (M.rr) M.rr();
  setTimeout(() => { const el = document.querySelector('.mf-v.on'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 80);
}

document.addEventListener('click', (e) => {
  if (!M.rr || !M.data) return;
  const q = (s) => e.target.closest && e.target.closest(s);
  const op = q('[data-mf-open]'); if (op) { goPage(parseInt(op.dataset.mfOpen, 10)); return; }
  const nv = q('[data-mf-nav]'); if (nv) { goPage(pref().page + parseInt(nv.dataset.mfNav, 10)); return; }
  if (q('#mf-jump-go')) { const v = parseInt(document.getElementById('mf-jump').value, 10); if (v >= 1 && v <= 604) goPage(v); return; }
  const vw = q('[data-mf-view]'); if (vw) { M.view = vw.dataset.mfView; M.rr(); window.scrollTo(0, 0); return; }
  const ix = q('[data-mf-idx]'); if (ix) { M.idx = ix.dataset.mfIdx; M.rr(); return; }
  const fs = q('[data-mf-fs]'); if (fs) { setPref({ fs: Math.max(18, Math.min(44, pref().fs + parseInt(fs.dataset.mfFs, 10))) }); M.rr(); return; }
  if (q('[data-mf-paper]')) { const k = Object.keys(PAPER), c = pref().paper; setPref({ paper: k[(k.indexOf(c) + 1) % k.length] }); M.rr(); return; }
  if (q('[data-mf-font]')) { const k = Object.keys(FONTS), c = pref().font || 'sch'; setPref({ font: k[(k.indexOf(c) + 1) % k.length] }); applyFont(); M.rr(); return; }
  if (q('[data-mf-marks]')) { setPref({ marks: !pref().marks }); M.rr(); return; }
  if (q('[data-mf-tr]')) { setPref({ tr: !pref().tr }); M.rr(); return; }
  const v = q('[data-mf-v]'); if (v) { const g = parseInt(v.dataset.mfV, 10); M.sel = M.sel === g ? null : g; M.rr(); return; }
  if (q('#mf-play') && M.sel != null) { playG(M.sel); return; }
  if (q('#mf-stop')) { stopA(); M.rr(); return; }
});
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'mf-reciter') setPref({ reciter: e.target.value }); });
document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'mf-search') {
    const v = e.target.value.trim().toLowerCase();
    document.querySelectorAll('[data-mf-item]').forEach(el => { el.style.display = !v || el.dataset.q.includes(v) ? '' : 'none'; });
  }
});
let tx0 = 0, ty0 = 0, tIn = false;
document.addEventListener('touchstart', (e) => { const p = e.target.closest && e.target.closest('#mf-page'); tIn = !!p; if (p) { tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; } }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!tIn || !M.data || M.view !== 'read') return;
  tIn = false;
  const dx = e.changedTouches[0].clientX - tx0, dy = e.changedTouches[0].clientY - ty0;
  if (Math.abs(dx) > 70 && Math.abs(dy) < 50) goPage(pref().page + (dx > 0 ? 1 : -1));
}, { passive: true });

async function srcFor(url) {
  try { const c = await caches.open('dn-qaudio'); const r = await c.match(url); if (r) return URL.createObjectURL(await r.blob()); } catch (e) {}
  return url;
}

export function applyFont() {
  try {
    const f = FONTS[pref().font || 'sch'] || FONTS.sch;
    document.documentElement.style.setProperty('--qf', f[0]);
    if (!document.getElementById('mf-fonts2')) { const l = document.createElement('link'); l.id = 'mf-fonts2'; l.rel = 'stylesheet'; l.href = './public/fonts/quran-fonts2.css'; document.head.appendChild(l); }
  } catch (e) {}
}
applyFont();
