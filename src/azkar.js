import { ico } from './icons2.js';
const Z = { data: null, loading: false, err: false, cat: -1, page: 0, rr: null };
const esc = (x) => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const card = (x) => '<div class="noor-glass-card">' + x + '</div>';
const col = (x) => '<div style="display:flex;flex-direction:column;gap:.8rem;">' + x + '</div>';
const day = () => 'dn_az_c_' + new Date().toDateString();
function load() {
  if (Z.data || Z.loading || Z.err) return;
  Z.loading = true;
  fetch('./public/azkar/hisn.json').then(r => { if (!r.ok) throw new Error('x'); return r.json(); }).then(j => { Z.data = j; })
    .catch(() => { Z.err = true; }).finally(() => { Z.loading = false; if (Z.rr) Z.rr(); });
}
const label = (done, need) => done >= need ? 'Done' : 'Tap to count: ' + done + ' / ' + need;
export function render(rr) {
  Z.rr = rr; load();
  if (Z.err) return card('<b>Hisnul Muslim could not load.</b><p>Connect to the internet once, then try again.</p><button class="dn-cm-chip" data-az-retry>Try again</button>');
  if (!Z.data) return card('Opening Hisnul Muslim...');
  if (Z.cat < 0) return col(card('<h3 style="font-weight:900;">Hisnul Muslim</h3><input id="az-q" class="dn-cm-s" placeholder="Search a chapter (Arabic)" style="margin:.6rem 0">' +
    Z.data.map((c, i) => '<button class="dn-cm-row" data-az-open="' + i + '" data-azq="' + esc(c.n) + '"><span class="dn-cm-t"><b dir="rtl" style="text-align:right">' + esc(c.n) + '</b></span><span>' + c.i.length + '</span></button>').join('')));
  const c = Z.data[Z.cat], it = c.i[Z.page], fs = get('dn_az_fs', 26), done = get(day(), {})[Z.cat + ':' + Z.page] || 0;
  return col(card('<div style="display:grid;grid-template-columns:1fr auto auto;gap:.4rem;"><button class="dn-cm-chip" data-az-back>' + ico('chevL', 14) + ' Chapters</button><button class="dn-cm-chip" data-az-fs="-2">A-</button><button class="dn-cm-chip" data-az-fs="2">A+</button></div><div dir="rtl" style="font-weight:900;text-align:center;margin-top:.6rem;">' + esc(c.n) + '</div>') +
    '<div id="az-page" style="background:#0b0d11;color:#f3f4f6;border-radius:1.1rem;padding:1.4rem 1rem;min-height:40vh;"><div dir="rtl" style="font-family:var(--qf);font-size:' + fs + 'px;line-height:2.2;text-align:center;white-space:pre-wrap;">' + esc(it[0]) + '</div><div style="text-align:center;margin-top:1rem;font-size:.75rem;color:#4fd1a1;">' + (Z.page + 1) + ' / ' + c.i.length + '</div></div>' +
    card('<button class="dn-cm-chip on" data-az-tap style="width:100%;padding:.85rem;">' + label(done, it[1]) + '</button><div style="display:grid;grid-template-columns:1fr 1fr;gap:.5rem;margin-top:.5rem;"><button class="dn-cm-chip" data-az-nav="-1">Previous</button><button class="dn-cm-chip" data-az-nav="1">Next</button></div>'));
}
export function back() { if (Z.cat < 0) return false; Z.cat = -1; return true; }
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
  if (t) { const m = get(day(), {}), k = Z.cat + ':' + Z.page, need = Z.data[Z.cat].i[Z.page][1]; m[k] = Math.min(need, (m[k] || 0) + 1); put(day(), m); t.textContent = label(m[k], need); }
});
document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'az-q') { const v = e.target.value.trim(); document.querySelectorAll('[data-azq]').forEach(b => { b.style.display = !v || b.dataset.azq.includes(v) ? '' : 'none'; }); }
});
let x0 = null;
document.addEventListener('touchstart', (e) => { x0 = e.target.closest && e.target.closest('#az-page') ? e.touches[0].clientX : null; }, { passive: true });
document.addEventListener('touchend', (e) => { if (x0 == null || Z.cat < 0) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 70) move(d > 0 ? 1 : -1); }, { passive: true });
