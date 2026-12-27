import { ico } from './icons2.js';
const Z = { data: null, loading: false, err: false, cat: -1, page: 0, rr: null, q: '' };
const esc = (x) => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const day = () => 'dn_az_c_' + new Date().toDateString();
const AR = 'font-family:var(--qf);';
const CSS = '.az{display:flex;flex-direction:column;gap:.7rem;color:#f5f1e6}' +
  '.az-hero{padding:1.3rem 1rem;border-radius:1.4rem;background:linear-gradient(140deg,#0f3d30,#0b1713);border:1px solid rgba(212,175,55,.45);text-align:center}' +
  '.az button{font:inherit;color:inherit;cursor:pointer;border:1px solid rgba(212,175,55,.35);background:#121a18;border-radius:1rem;padding:.7rem}' +
  '.az input{width:100%;box-sizing:border-box;padding:.8rem 1rem;border-radius:1rem;border:1px solid rgba(212,175,55,.35);background:#121a18;color:#fff}' +
  '.az .az-row{display:flex;align-items:center;gap:.8rem;direction:rtl;text-align:right}' +
  '.az-n{min-width:2.3rem;height:2.3rem;border-radius:50%;display:flex;align-items:center;justify-content:center;border:1.5px solid #d4af37;color:#d4af37;font-size:.75rem;font-weight:800}' +
  '.az-card{background:#0e1513;border:1px solid rgba(212,175,55,.35);border-radius:1.4rem;padding:1.6rem 1.1rem;min-height:38vh;display:flex;align-items:center;justify-content:center}' +
  '.az-bar{height:6px;border-radius:6px;background:#1d2925;overflow:hidden}.az-bar i{display:block;height:100%;background:#d4af37}' +
  '.az .az-tap{width:7rem;height:7rem;border-radius:50%;margin:0 auto;border:4px solid #d4af37;font-size:1.3rem;font-weight:900}.az .az-tap.done{background:#1f8a5f;border-color:#1f8a5f}';
function load() {
  if (Z.data || Z.loading || Z.err) return;
  Z.loading = true;
  fetch('./public/azkar/hisn.json').then(r => { if (!r.ok) throw new Error('x'); return r.json(); }).then(j => { Z.data = j; })
    .catch(() => { Z.err = true; }).finally(() => { Z.loading = false; if (Z.rr) Z.rr(); });
}
// dn-v34: recitation with offline saving
const ABASE = 'https://raw.githubusercontent.com/rn0x/Adhkar-json/main/';
let player = null, job = null, note = '';
const url = (p) => ABASE + String(p).replace(/^\//, '');
const say = (t) => { note = t; const e = document.getElementById('az-note'); if (e) e.textContent = t; };
function stop() { if (player) { player.onended = player.onerror = null; player.pause(); player = null; } }
async function play() {
  stop();
  const it = Z.data[Z.cat].i[Z.page], a = player = new Audio();
  let src = url(it[2]);
  try { const c = await caches.open('dn-haudio'), r = await c.match(src); if (r) src = URL.createObjectURL(await r.blob()); } catch (e) {}
  if (player !== a) return;
  a.onended = () => { if (Z.cat >= 0 && Z.page < Z.data[Z.cat].i.length - 1) { Z.page++; Z.rr(); play(); } else { player = null; say('Finished.'); } };
  a.onerror = () => say('No sound. Connect to the internet or save the audio first.');
  a.src = src; say('Playing...'); a.play().catch(() => say('Tap Play again.'));
}
async function saveAudio() {
  if (job) { job.stop = true; return; }
  const me = job = { stop: false };
  const all = [...new Set(Z.data.flatMap(c => c.i.map(x => x[2]).filter(Boolean)))];
  try {
    const c = await caches.open('dn-haudio'); let n = 0, bad = 0;
    for (const p of all) {
      if (me.stop || bad > 15) break;
      try { if (!(await c.match(url(p)))) { const r = await fetch(url(p)); if (!r.ok) throw new Error('x'); await c.put(url(p), r); } n++; } catch (e) { bad++; }
      say('Saved ' + n + ' of ' + all.length + ' recordings. Tap Save again to stop.');
    }
    if (n === all.length) say('All recordings saved for offline listening.');
  } catch (e) { say('Could not save. Check free storage.'); }
  job = null;
}
const audioOn = () => (window.__DNC || {}).hisnulAudio !== false;
export function render(rr) {
  Z.rr = rr; load();
  if (!document.getElementById('az-css')) { const s = document.createElement('style'); s.id = 'az-css'; s.textContent = CSS; document.head.appendChild(s); }
  if (Z.err) return '<div class="az"><div class="az-hero">Hisnul Muslim could not load.</div><button data-az-retry>Try again</button></div>';
  if (!Z.data) return '<div class="az"><div class="az-hero">Opening Hisnul Muslim...</div></div>';
  if (Z.cat < 0) return '<div class="az"><div class="az-hero"><div style="' + AR + 'font-size:2rem;color:#e6c768">حِصْنُ الْمُسْلِم</div><div style="font-size:.75rem;opacity:.8">Hisnul Muslim - ' + Z.data.length + ' chapters - offline</div></div>' +
    '<input id="az-q" placeholder="Search a chapter (Arabic)" value="' + esc(Z.q) + '">' +
    Z.data.map((c, i) => '<button class="az-row" data-az-open="' + i + '" data-azq="' + esc(c.n) + '"' + (Z.q && !c.n.includes(Z.q) ? ' style="display:none"' : '') + '><span class="az-n">' + (i + 1) + '</span><span style="flex:1;' + AR + 'font-size:1.15rem">' + esc(c.n) + '</span><small>' + c.i.length + '</small></button>').join('') + '</div>';
  const c = Z.data[Z.cat], it = c.i[Z.page], fs = get('dn_az_fs', 28), done = get(day(), {})[Z.cat + ':' + Z.page] || 0;
  return '<div class="az"><div style="display:grid;grid-template-columns:1fr auto auto;gap:.4rem"><button data-az-back>' + ico('chevL', 14) + ' Chapters</button><button data-az-fs="-2">A-</button><button data-az-fs="2">A+</button></div>' +
    '<div class="az-hero" style="padding:.8rem;' + AR + 'font-size:1.2rem" dir="rtl">' + esc(c.n) + '</div><div class="az-bar"><i style="width:' + ((Z.page + 1) / c.i.length * 100) + '%"></i></div>' +
    '<div id="az-page" class="az-card"><div dir="rtl" style="' + AR + 'font-size:' + fs + 'px;line-height:2.2;text-align:center;white-space:pre-wrap">' + esc(it[0]) + '</div></div>' +
    (audioOn() && it[2] ? '<div style="display:grid;grid-template-columns:2fr 1fr;gap:.5rem"><button data-az-play>' + ico('play', 14) + ' Listen</button><button data-az-stop>' + ico('stop', 14) + ' Stop</button></div><button data-az-save>Save all recordings for offline</button><small id="az-note" style="text-align:center">' + esc(note) + '</small>' : '') +
    '<button class="az-tap' + (done >= it[1] ? ' done' : '') + '" data-az-tap>' + done + ' / ' + it[1] + '</button>' +
    '<div style="display:grid;grid-template-columns:1fr auto 1fr;gap:.6rem;align-items:center"><button data-az-nav="-1">Previous</button><small>' + (Z.page + 1) + ' of ' + c.i.length + '</small><button data-az-nav="1">Next</button></div></div>';
}
export function preload() { load(); }
document.addEventListener('click', (e) => {
  const q = (s) => e.target.closest && e.target.closest(s);
  if (q('[data-az-play]')) play();
  else if (q('[data-az-stop]')) { stop(); say('Stopped.'); }
  else if (q('[data-az-save]')) saveAudio();
  else if (q('[data-az-back],[data-az-nav],[data-az-open],[data-tab]')) { stop(); note = ''; }
});
export function back() { stop(); if (Z.cat < 0) return false; Z.cat = -1; return true; }
export function tile() {
  const g = document.querySelector('.dn-tiles > div'); if (!g || g.querySelector('[data-tab="azkar"]')) return;
  g.insertAdjacentHTML('beforeend', '<button class="dn-go" data-tab="azkar" style="display:flex;flex-direction:column;align-items:center;gap:.3rem;padding:.55rem .15rem;border-radius:1rem;background:rgba(255,255,255,0.05);border:1px solid rgba(192,192,192,0.25);color:#fff;"><span style="width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;border:1px solid var(--red);">' + ico('beads', 22) + '</span><span style="font-size:.62rem;font-weight:800;">Hisnul Muslim</span></button>');
}
const move = (d) => { Z.page = Math.max(0, Math.min(Z.data[Z.cat].i.length - 1, Z.page + d)); Z.rr(); };
document.addEventListener('click', (e) => {
  if (!Z.rr) return;
  const q = (s) => e.target.closest && e.target.closest(s);
  if (q('[data-az-retry]')) { Z.err = false; Z.rr(); return; }
  const o = q('[data-az-open]'); if (o) { Z.cat = Number(o.dataset.azOpen); Z.page = 0; Z.rr(); window.scrollTo(0, 0); return; }
  if (q('[data-az-back]')) { back(); Z.rr(); return; }
  const f = q('[data-az-fs]'); if (f) { put('dn_az_fs', Math.max(16, Math.min(56, get('dn_az_fs', 26) + Number(f.dataset.azFs)))); Z.rr(); return; }
  const n = q('[data-az-nav]'); if (n) { move(Number(n.dataset.azNav)); return; }
  const t = q('[data-az-tap]');
  if (t) { const m = get(day(), {}), k = Z.cat + ':' + Z.page, need = Z.data[Z.cat].i[Z.page][1]; m[k] = Math.min(need, (m[k] || 0) + 1); put(day(), m); Z.rr(); try { navigator.vibrate && navigator.vibrate(m[k] >= need ? 60 : 12); } catch (x) {} }
});
document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'az-q') { const v = Z.q = e.target.value.trim(); document.querySelectorAll('[data-azq]').forEach(b => { b.style.display = !v || b.dataset.azq.includes(v) ? '' : 'none'; }); }
});
let x0 = null;
document.addEventListener('touchstart', (e) => { x0 = e.target.closest && e.target.closest('#az-page') ? e.touches[0].clientX : null; }, { passive: true });
document.addEventListener('touchend', (e) => { if (x0 == null || Z.cat < 0) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 70) move(d > 0 ? 1 : -1); }, { passive: true });
