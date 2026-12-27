import { ico } from './icons2.js';
import * as TH from './theme.js';
const KEY = 'dn_mushaf';
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const FONT = "var(--qf)";
const FONTS = { sch: ["'Scheherazade New','Amiri Quran','Noto Naskh Arabic',serif", 'Scheherazade'], amiri: ["'Amiri Quran','Amiri','Scheherazade New',serif", 'Amiri Quran'], naskh: ["'Noto Naskh Arabic','Scheherazade New',serif", 'Naskh'] };
const RM = /[\u06D6-\u06DE\u06E9]/g;
const cleanTxt = (s, keep) => keep ? s : String(s).replace(RM, '').replace(/ {2,}/g, ' ').trim();

const THEMES = {
  dark: { n: 'Black', bg: '#0b0d11', k: '#f3f4f6', m: '#4fd1a1', line: 'rgba(255,255,255,.09)', hl: 'rgba(79,209,161,.18)' },
  dim: { n: 'Slate', bg: '#1b2130', k: '#e9ecf3', m: '#8ab4ff', line: 'rgba(255,255,255,.11)', hl: 'rgba(138,180,255,.2)' },
  light: { n: 'Light', bg: '#ffffff', k: '#14171c', m: '#0f7a57', line: 'rgba(0,0,0,.1)', hl: 'rgba(15,122,87,.13)' }
};
const LAYS = { real: 'Real Mushaf', center: 'Centred', verse: 'Verse by verse', justify: 'Full width' };
const RECS = [['ar.alafasy', 'Mishary Alafasy'], ['ar.abdulbasitmurattal', 'Abdul Basit'], ['ar.husary', 'Mahmoud Al-Husary'], ['ar.abdurrahmaansudais', 'As-Sudais'], ['ar.saoodshuraym', 'Ash-Shuraim'], ['ar.mahermuaiqly', 'Maher Al-Muaiqly']];
const CSS = '.mf-text,.mf-text *,.mf-bs,.mf-bn>div:first-child{font-family:var(--qf)!important}.mf-text .mf-e{font-family:\'Amiri Quran\'!important}' +
  '.mf-page[data-lay=center] .mf-text{text-align:center;text-align-last:center;word-spacing:.08em}' +
  '.mf-page[data-lay=verse] .mf-v{display:block;padding:.45rem 0;border-bottom:1px solid var(--line);text-align:center}' +
  '.mf-page{border:1px solid var(--line);background:var(--bg);color:var(--k);border-radius:1.1rem;padding:1rem .9rem 1.2rem;margin:0 -.7rem}' +
  '.mf-hd{display:flex;justify-content:space-between;gap:.6rem;font-size:.74rem;font-weight:700;color:var(--m);padding-bottom:.6rem;border-bottom:1px solid var(--line);margin-bottom:.8rem}' +
  '.mf-text{direction:rtl;text-align:justify;text-align-last:center;font-size:var(--fs);line-height:var(--lh);font-family:var(--qf)}' +
  '.mf-v{border-radius:6px;cursor:pointer}.mf-v.on{background:var(--hl)}' +
  '.mf-ay{padding:.7rem 0;border-bottom:1px solid var(--line)}.mf-ay .mf-text{text-align:right;text-align-last:right}' +
  '.mf-tl{font-size:var(--tfs);line-height:1.65;opacity:.85;margin-top:.35rem}' +
  '.mf-e{font-family:\'Amiri Quran\';color:var(--m);margin:0 .12em;white-space:nowrap}' +
  '.mf-bn{text-align:center;margin:1rem 0 .7rem;padding:.5rem;border:3px double var(--m);border-radius:2rem}' +
  '.mf-bs{direction:rtl;text-align:center;color:var(--m);margin:.4rem 0 .8rem;font-family:var(--qf);font-size:var(--fs);line-height:var(--lh)}' +
  '.mf-pn{text-align:center;margin-top:1rem;font-size:.75rem;font-weight:800;color:var(--m)}' +
  '.mf-row{display:block;font-size:.76rem;font-weight:800;margin:.8rem 0 .2rem}.mf-row input{width:100%;accent-color:var(--red)}';
const B = 'padding:0.6rem 0.5rem;border:1px solid rgba(192,192,192,0.4);border-radius:0.8rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:0.74rem;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:0.35rem;';
const R = B.replace('border:1px solid rgba(192,192,192,0.4)', 'border:none').replace('rgba(255,255,255,0.08)', 'var(--red)');
const col = (x) => '<div style="display:flex;flex-direction:column;gap:1.1rem;">' + x + '</div>';
const btn = (attr, label, on) => '<button ' + attr + ' style="' + (on ? R : B) + '">' + label + '</button>';

let M = { data: null, loading: false, err: '', view: 'read', idx: 'surah', sel: null, tr: null, trLoading: false, rr: null, audio: null, playing: null, gmap: null };

function pref() { try { return { page: 1, fs: (window.__DNC && window.__DNC.quranSize) || 27, font: (window.__DNC && window.__DNC.quranFont) || 'sch', theme: (window.__DNC && window.__DNC.quranTheme) || 'dark', lh: 2.3, tfs: 15, tr: false, reciter: 'ar.alafasy', ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { page: 1, fs: (window.__DNC && window.__DNC.quranSize) || 27, font: (window.__DNC && window.__DNC.quranFont) || 'sch', theme: 'dark', lh: 2.3, tfs: 15, tr: false, reciter: 'ar.alafasy' }; } }
function setPref(p) { const n = { ...pref(), ...p }; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} return n; }
function syncLast(s) { try { const q = JSON.parse(localStorage.getItem('dn_quran') || '{}'); q.last = s; localStorage.setItem('dn_quran', JSON.stringify(q)); } catch {} }

function boot() {
  if (!document.getElementById('mf-css')) { const s = document.createElement('style'); s.id = 'mf-css'; s.textContent = CSS; document.head.appendChild(s); }
  if (!document.getElementById('mf-fonts')) { const l = document.createElement('link'); l.id = 'mf-fonts'; l.rel = 'stylesheet'; l.href = './public/fonts/quran-fonts.css'; document.head.appendChild(l); }
}
boot();
try { if (!localStorage.getItem('dn_real_v2')) { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); o.layout = 'real'; o.tr = false; localStorage.setItem(KEY, JSON.stringify(o)); localStorage.setItem('dn_real_v2', '1'); } } catch (e) {}
try { if (!localStorage.getItem('dn_real_v1')) { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); o.layout = 'real'; localStorage.setItem(KEY, JSON.stringify(o)); localStorage.setItem('dn_real_v1', '1'); } } catch (e) {}
try { if (!localStorage.getItem('dn_font_v3')) { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); Object.assign(o, { font: 'amiri', marks: true, fs: Math.max(o.fs || 0, 30), lh: 2.4 }); localStorage.setItem(KEY, JSON.stringify(o)); localStorage.setItem('dn_font_v3', '1'); } } catch (e) {}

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

export function preload() { load(() => {}); }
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

function slider(label, key, min, max, step, val) {
  return '<label class="mf-row">' + label + ' <span id="mf-val-' + key + '">' + val + '</span><input type="range" data-mf-range="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></label>';
}
function settingsUI(pr) {
  const scale = TH.getTheme().scale || 1;
  const three = 'display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem;';
  return '<div class="noor-glass-card"><h3 style="font-size:.95rem;font-weight:900;">Reading settings</h3>' +
    slider('Arabic text size', 'fs', 18, 60, 1, pr.fs) + slider('Translation size', 'tfs', 12, 26, 1, pr.tfs) + slider('Line spacing', 'lh', 1.8, 3.2, 0.1, pr.lh) +
    '<div class="mf-row">Page layout</div><div style="' + three + '">' + Object.keys(LAYS).map(k => btn('data-mf-lay="' + k + '"', LAYS[k], (pr.layout || (window.__DNC || {}).quranLayout || 'center') === k)).join('') + '</div>' +
    '<div class="mf-row">Background</div><div style="' + three + '">' + Object.keys(THEMES).map(k => btn('data-mf-theme="' + k + '"', THEMES[k].n, (pr.theme || 'dark') === k)).join('') + '</div>' +
    '<div class="mf-row">Text size for the whole app</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.35rem;">' + [[0.92, 'Small'], [1, 'Normal'], [1.15, 'Large'], [1.3, 'Extra']].map(x => btn('data-mf-app="' + x[0] + '"', x[1], scale === x[0])).join('') + '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem;margin-top:.8rem;">' + btn('data-mf-font', 'Font: ' + FONTS[pr.font || 'sch'][1]) + btn('data-mf-marks', 'Pause signs: ' + (pr.marks ? 'On' : 'Off'), pr.marks) + '</div>' +
    '</div>';
}
function player(pr) {
  const playing = M.audio && !M.audio.paused;
  return '<div class="noor-glass-card"><div style="font-weight:900;font-size:.9rem;margin-bottom:.4rem">' + ico('volume', 16) + ' Listen to the recitation</div>' +
    '<select id="mf-reciter" style="width:100%;padding:.65rem;border-radius:.8rem;background:#111;color:#fff;border:1px solid rgba(192,192,192,0.4)">' + RECS.map(([id, n]) => '<option value="' + id + '"' + (pr.reciter === id ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>' +
    '<div style="display:grid;grid-template-columns:1fr 2fr 1fr 1fr;gap:.4rem;margin-top:.5rem">' + btn('data-mf-step="-1"', ico('chevL', 14)) + btn('data-mf-pp', playing ? 'Pause' : ico('play', 14) + ' Play', true) + btn('data-mf-step="1"', ico('chevR', 14)) + btn('id="mf-stop"', ico('stop', 14)) + '</div>' +
    '<div style="font-size:.72rem;font-weight:800;margin-top:.6rem">Speed</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:.3rem">' + [0.5, 0.75, 1, 1.25, 1.5].map(v => btn('data-mf-rate="' + v + '"', v + 'x', (pr.rate || 1) === v)).join('') + '</div>' +
    '<div style="font-size:.72rem;font-weight:800;margin-top:.5rem">Repeat each verse</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.3rem">' + [[1, 'Off'], [3, '3 times'], [5, '5 times'], [99, 'Non-stop']].map(v => btn('data-mf-rv="' + v[0] + '"', v[1], (pr.rv || 1) === v[0])).join('') + '</div>' +
    '<div style="display:grid;margin-top:.4rem">' + btn('data-mf-rp', 'Repeat this page: ' + (pr.rp ? 'On' : 'Off'), pr.rp) + '</div>' +
    (M.playing && M.gmap && M.gmap[M.playing] ? '<div dir="rtl" style="font-family:var(--qf);font-size:1.4rem;line-height:2.2;text-align:center;margin-top:.5rem;padding:.4rem;border-radius:.8rem;border:1px solid var(--red)">' + esc(M.data.p[M.gmap[M.playing][0] - 1][M.gmap[M.playing][1]][3]) + '</div>' : '') +
    '<div style="display:grid;gap:.4rem;margin-top:.5rem">' + btn('data-mf-surah', 'Save this surah for offline') + btn('data-mf-all', 'Save this reciter for offline (large, use Wi-Fi)') + '</div>' +
    '<div id="mf-status" style="font-size:.72rem;color:var(--silver);margin-top:.5rem">' + esc(M.status || 'Press Play to hear this page. Needs internet unless saved offline.') + '</div></div>';
}
const REMOTE = 'https://files.quran.app/hafs/madani/width_1024/page';
function realPage(pg) {
  const n = String(pg).padStart(3, '0');
  return '<div id="mf-page" style="background:#fdf8ec;border:3px double #b8912f;border-radius:.9rem;padding:.3rem;margin:0 -.7rem;overflow-x:auto">' +
    '<img alt="Mushaf page ' + pg + '" src="./public/mushaf/page' + n + '.webp" style="display:block;width:' + (M.zoom ? 170 : 100) + '%;max-width:none" onerror="if(!this.dataset.r){this.dataset.r=1;this.src=\'' + REMOTE + n + '.png\'}else{this.alt=\'This page needs internet in the browser. The Android app has it offline.\';this.style.color=\'#000\'}">' +
    '</div>' + btn('data-mf-zoom', M.zoom ? 'Fit page' : 'Zoom in');
}
let bulk = null;
async function saveAll(only) {
  if (bulk) { bulk.stop = true; return; }
  const rec = pref().reciter, job = bulk = { stop: false, done: 0, fail: 0 };
  const show = (t) => { const b = document.querySelector('[data-mf-all]'); if (b) b.textContent = t; status(t); };
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    let next = 1, last = 6236;
    if (only) { const ids = M.data.p.flat().filter(a => a[0] === only).map(a => a[2]); next = Math.min(...ids); last = Math.max(...ids); }
    const total = last - next + 1;
    const c = await caches.open('dn-qaudio');
    const work = async () => {
      while (next <= last && !job.stop && job.fail < 20) {
        const url = 'https://cdn.islamic.network/quran/audio/64/' + rec + '/' + (next++) + '.mp3';
        try { if (!(await c.match(url))) { const r = await fetch(url); if (!r.ok) throw new Error('x'); await c.put(url, r); } job.done++; } catch (e) { job.fail++; }
        if (job.done % 10 === 0) show('Saving ' + job.done + ' of ' + total + ' verses. Tap to stop.');
      }
    };
    await Promise.all([work(), work(), work(), work()]);
    show(job.done === total ? (only ? 'Surah saved for offline listening.' : 'Whole Quran saved for offline listening.') : 'Saved ' + job.done + ' verses. Tap Save again to continue.');
  } catch (e) { show('Could not save. Check free storage space.'); }
  bulk = null;
}
function renderPage(pr) {
  const d = M.data, pg = Math.min(604, Math.max(1, pr.page)), ay = d.p[pg - 1], t = THEMES[pr.theme] || THEMES.dark, juz = d.j[pg - 1];
  if (pr.tr) tload();
  let html = '', buf = '';
  const flush = () => { if (buf) { html += '<div class="mf-text">' + buf + '</div>'; buf = ''; } };
  ay.forEach(a => {
    const s = a[0], n = a[1], g = a[2];
    if (n === 1) {
      flush();
      const x = d.sn[s - 1];
      html += '<div class="mf-bn"><div style="font-family:var(--qf);font-size:1.7rem;line-height:2.4;padding-bottom:.2rem;">' + esc(x[1]) + '</div><div style="font-size:.7rem;opacity:.75;">' + esc(x[2]) + ' - ' + esc(x[3]) + ' - ' + x[5] + ' ayahs</div></div>';
      if (s !== 1 && s !== 9) html += '<div class="mf-bs">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
    }
    const v = '<span class="mf-v' + (M.sel === g ? ' on' : '') + '" data-mf-v="' + g + '">' + esc(cleanTxt(a[3], pr.marks)) + '\u00a0<span class="mf-e">' + '\u06DD' + AR(n) + '</span></span> ';
    if (pr.tr) html += '<div class="mf-ay"><div class="mf-text">' + v + '</div><div class="mf-tl">' + (M.tr ? esc(trText(s, n)) : 'Loading...') + '</div></div>';
    else buf += v;
  });
  flush();
  const names = [...new Set(ay.map(a => a[0]))].map(s => d.sn[s - 1][2]).join(', ');
  const bar = '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem;">' + btn('data-mf-view="index"', ico('book', 14) + ' Index') + btn('data-mf-tr', 'Translation', pr.tr) + btn('data-mf-set', 'Aa Settings', M.set) + '</div>';
  const page = '<div id="mf-page" class="mf-page" data-lay="' + (pr.layout || (window.__DNC || {}).quranLayout || 'center') + '" style="--bg:' + t.bg + ';--k:' + t.k + ';--m:' + t.m + ';--line:' + t.line + ';--hl:' + t.hl + ';--fs:' + pr.fs + 'px;--tfs:' + pr.tfs + 'px;--lh:' + pr.lh + ';">' +
    '<div class="mf-hd"><span>' + esc(names) + '</span><span>Juz ' + juz + '</span></div>' + html + '<div class="mf-pn">Page ' + pg + '</div></div>';
  const real = (pr.layout || (window.__DNC || {}).quranLayout || 'real') === 'real';
  let sel = '';
  if (M.sel != null && M.gmap[M.sel]) {
    const pos = M.gmap[M.sel], a = d.p[pos[0] - 1][pos[1]], x = d.sn[a[0] - 1];
    tload();
    sel = '<div class="noor-glass-card"><b>' + esc(x[2]) + ' ' + a[0] + ':' + a[1] + '</b><div style="font-size:' + pr.tfs + 'px;line-height:1.65;margin:.5rem 0;">' + (esc(trText(a[0], a[1])) || 'Loading translation...') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.5rem;"><button id="mf-play" style="' + R + '">' + ico('play', 14) + ' Play from here</button><button id="mf-stop" style="' + B + '">' + ico('stop', 14) + ' Stop</button></div>' +
      '<div id="mf-status" style="font-size:.7rem;color:var(--silver);margin-top:.5rem;">Recitation needs internet. Reading works offline.</div></div>';
  }
  const nav = '<div class="noor-glass-card"><div style="display:grid;grid-template-columns:1fr 1fr;gap:.5rem;">' +
    '<button data-mf-nav="-1" style="' + B + '"' + (pg <= 1 ? ' disabled' : '') + '>' + ico('chevL', 15) + ' Previous</button>' +
    '<button data-mf-nav="1" style="' + B + '"' + (pg >= 604 ? ' disabled' : '') + '>Next ' + ico('chevR', 15) + '</button></div>' +
    '<div style="display:grid;grid-template-columns:1fr auto;gap:.5rem;margin-top:.6rem;"><input id="mf-jump" type="number" min="1" max="604" inputmode="numeric" placeholder="Go to page (1-604)" style="padding:.65rem .8rem;border-radius:.8rem;background:rgba(255,255,255,0.08);border:1px solid rgba(192,192,192,0.35);color:#fff;"><button id="mf-jump-go" style="' + R + '">Go</button></div></div>';
  return col(bar + (M.set ? settingsUI(pr) : '') + player(pr) + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem">' + btn('data-mf-lay="real"', 'Quran paper', real) + btn('data-mf-lay="center"', 'Large text', !real) + '</div>' +
    (real ? realPage(pg) + (pr.tr ? '<div class="noor-glass-card">' + ay.map(a => '<p style="font-size:' + pr.tfs + 'px;line-height:1.65;margin:.5rem 0"><b>' + a[0] + ':' + a[1] + '</b> ' + (M.tr ? esc(trText(a[0], a[1])) : 'Loading...') + '</p>').join('') + '</div>' : '') : page) + sel + nav);
}

function goPage(p) {
  p = Math.max(1, Math.min(604, Math.round(p) || 1));
  setPref({ page: p }); M.sel = null;
  if (M.data) syncLast(M.data.p[p - 1][0][0]);
  M.view = 'read';
  if (M.rr) M.rr();
  window.scrollTo(0, 0);
}
function stopA() { if (M.audio) { try { M.audio.onended = null; M.audio.onerror = null; M.audio.onplaying = null; M.audio.onpause = null; M.audio.pause(); } catch (e) {} M.audio = null; } M.playing = null; }
function status(m) { M.status = m; const e = document.getElementById('mf-status'); if (e) e.textContent = m; }
// dn-v35: speed, repeat, follow and automatic saving
let keeping = 0;
// quietly save what is being heard, then the rest of that surah
async function keep(g, rec) {
  if ((window.__DNC || {}).autoSaveAudio === false) return;
  const run = ++keeping;
  try {
    const c = await caches.open('dn-qaudio'), s = M.data.p[M.gmap[g][0] - 1][M.gmap[g][1]][0];
    for (let n = g; n <= 6236 && run === keeping; n++) {
      const pos = M.gmap[n]; if (M.data.p[pos[0] - 1][pos[1]][0] !== s) break;
      const u = 'https://cdn.islamic.network/quran/audio/64/' + rec + '/' + n + '.mp3';
      if (!(await c.match(u))) { const r = await fetch(u); if (!r.ok) break; await c.put(u, r); }
    }
  } catch (e) {}
}
// what to play when a verse finishes
function nextVerse(g) {
  const pr = pref(), want = pr.rv || 1;
  if (M.repG !== g) { M.repG = g; M.repN = 1; }
  if (want === 99 || M.repN < want) { M.repN++; return g; }
  const page = M.gmap[g][0], nx = M.gmap[g + 1];
  if (pr.rp && (!nx || nx[0] !== page)) return M.data.p[page - 1][0][2];
  return g < 6236 ? g + 1 : null;
}
function playG(g, high) {
  stopA();
  const pos = M.gmap && M.gmap[g]; if (!pos) return;
  const pr = pref(), v = M.data.p[pos[0] - 1][pos[1]], name = v[0] + ':' + v[1];
  M.sel = g; M.playing = g;
  if (pos[0] !== pr.page) { setPref({ page: pos[0] }); syncLast(M.data.p[pos[0] - 1][0][0]); }
  const a = new Audio(), url = 'https://cdn.islamic.network/quran/audio/' + (high ? 128 : 64) + '/' + pr.reciter + '/' + g + '.mp3';
  M.audio = a; M.status = 'Loading ' + name + '...';
  const label = (t) => { const b = document.querySelector('[data-mf-pp]'); if (b) b.textContent = t; };
  a.onplaying = () => { status('Playing ' + name); label('Pause'); };
  a.onpause = () => label('Play');
  a.onended = () => { const n = nextVerse(g); if (n == null) stopA(); else playG(n); };
  a.onerror = () => { if (!high) { playG(g, true); return; } stopA(); status('This recitation could not load. Check your internet or choose another reciter.'); };
  srcFor(url).then((u) => { if (M.audio === a) { a.src = u; a.preservesPitch = true; a.defaultPlaybackRate = a.playbackRate = pref().rate || 1; keep(g, pr.reciter); a.play().catch(() => status('Tap Play again to start the sound.')); } });
  if (M.rr) M.rr();
  setTimeout(() => { const el = document.querySelector('.mf-v.on'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 80);
}

document.addEventListener('click', (e) => {
  if (!M.rr || !M.data) return;
  const q = (s) => e.target.closest && e.target.closest(s);
  const op = q('[data-mf-open]'); if (op) { goPage(parseInt(op.dataset.mfOpen, 10)); return; }
  const nv = q('[data-mf-nav]'); if (nv) { goPage(pref().page + parseInt(nv.dataset.mfNav, 10)); return; }
  if (q('#mf-jump-go')) { const v = parseInt(document.getElementById('mf-jump').value, 10); if (v >= 1 && v <= 604) goPage(v); return; }
  const vw = q('[data-mf-view]'); if (vw) { M.view = vw.dataset.mfView; M.rr(); window.scrollTo(0, 0); return; }
  const ix = q('[data-mf-idx]'); if (ix) { M.idx = ix.dataset.mfIdx; M.rr(); return; }
  const fs = q('[data-mf-fs]'); if (fs) { setPref({ fs: Math.max(18, Math.min(60, pref().fs + parseInt(fs.dataset.mfFs, 10))) }); M.rr(); return; }
  if (q('[data-mf-set]')) { M.set = !M.set; M.rr(); return; }
  const ly = q('[data-mf-lay]'); if (ly) { setPref({ layout: ly.dataset.mfLay }); M.rr(); return; }
  const th = q('[data-mf-theme]'); if (th) { setPref({ theme: th.dataset.mfTheme }); M.rr(); return; }
  const ap = q('[data-mf-app]'); if (ap) { TH.setTheme({ scale: parseFloat(ap.dataset.mfApp) }); M.rr(); return; }
  if (q('[data-mf-font]')) { const k = Object.keys(FONTS), c = pref().font || 'sch'; setPref({ font: k[(k.indexOf(c) + 1) % k.length] }); applyFont(); M.rr(); return; }
  if (q('[data-mf-marks]')) { setPref({ marks: !pref().marks }); M.rr(); return; }
  if (q('[data-mf-tr]')) { setPref({ tr: !pref().tr }); M.rr(); return; }
  const v = q('[data-mf-v]'); if (v) { const g = parseInt(v.dataset.mfV, 10); M.sel = M.sel === g ? null : g; M.rr(); return; }
  if (q('[data-mf-zoom]')) { M.zoom = !M.zoom; M.rr(); return; }
  const rt = q('[data-mf-rate]'); if (rt) { setPref({ rate: Number(rt.dataset.mfRate) }); if (M.audio) M.audio.defaultPlaybackRate = M.audio.playbackRate = Number(rt.dataset.mfRate); M.rr(); return; }
  const rv = q('[data-mf-rv]'); if (rv) { setPref({ rv: Number(rv.dataset.mfRv) }); M.repG = null; M.rr(); return; }
  if (q('[data-mf-rp]')) { setPref({ rp: !pref().rp }); M.rr(); return; }
  if (q('[data-mf-surah]')) { saveAll(M.data.p[pref().page - 1][0][0]); return; }
  if (q('[data-mf-all]')) { saveAll(); return; }
  const first = () => M.data.p[pref().page - 1][0][2];
  if (q('[data-mf-pp]')) { if (M.audio) { if (M.audio.paused) M.audio.play().catch(() => {}); else M.audio.pause(); } else playG(M.sel != null ? M.sel : first()); return; }
  const st = q('[data-mf-step]'); if (st) { playG(Math.max(1, Math.min(6236, (M.playing || M.sel || first()) + Number(st.dataset.mfStep)))); return; }
  if (q('#mf-play') && M.sel != null) { playG(M.sel); return; }
  if (q('#mf-stop')) { stopA(); M.status = ''; M.rr(); return; }
});
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'mf-reciter') { setPref({ reciter: e.target.value }); if (M.playing) playG(M.playing); } });
document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'mf-search') {
    const v = e.target.value.trim().toLowerCase();
    document.querySelectorAll('[data-mf-item]').forEach(el => { el.style.display = !v || el.dataset.q.includes(v) ? '' : 'none'; });
  }
});
document.addEventListener('input', (e) => {
  const k = e.target && e.target.dataset && e.target.dataset.mfRange; if (!k) return;
  const v = Number(e.target.value); setPref({ [k]: v });
  const pg = document.getElementById('mf-page'); if (pg) pg.style.setProperty('--' + k, k === 'lh' ? String(v) : v + 'px');
  const out = document.getElementById('mf-val-' + k); if (out) out.textContent = v;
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
