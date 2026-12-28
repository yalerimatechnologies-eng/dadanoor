import { kindOf } from './fxkinds.js';
const esc = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const today = () => new Date().toDateString();
const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
const btn = (attr, label) => '<button class="dn-cm-chip" ' + attr + ' style="margin:.2rem;padding:.6rem .8rem">' + label + '</button>';
const ar = (t) => '<div dir="rtl" style="font-family:var(--qf);font-size:1.3rem;line-height:2.1;text-align:center;margin:.6rem 0">' + esc(t) + '</div>';
let files = {}, rr = () => {}, cur = null, note = '', armed = false;
function data(name, url) { if (files[name] === undefined) { files[name] = null; fetch(url).then(r => r.json()).then(j => { files[name] = j; rr(); }).catch(() => { files[name] = false; rr(); }); } return files[name]; }
const wait = (x) => x === false ? 'Could not load. Connect once, then try again.' : 'Loading...';
export const contentKey = (k) => k.replace(/^pf_/, 'pc_');
export function content(k) { return String((window.__DNC || {})[contentKey(k)] || '').split('\n').map(s => s.trim()).filter(Boolean); }
function hijriDays(month, day) {
  const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', day: 'numeric' });
  for (let i = 0; i < 400; i++) { const p = f.formatToParts(new Date(Date.now() + i * 864e5)); if (+p.find(x => x.type === 'month').value === month && +p.find(x => x.type === 'day').value === day) return i; }
  return null;
}
const LETTERS = 'ا:Alif ب:Ba ت:Ta ث:Tha ج:Jim ح:Ha خ:Kha د:Dal ذ:Dhal ر:Ra ز:Zay س:Sin ش:Shin ص:Sad ض:Dad ط:Ta (heavy) ظ:Za ع:Ayn غ:Ghayn ف:Fa ق:Qaf ك:Kaf ل:Lam م:Mim ن:Nun ه:Ha (light) و:Waw ي:Ya';
export function body(f, render) {
  rr = render; cur = f;
  const kind = kindOf(f.k, f.l); if (!kind) return null;
  const [t, a, b] = kind, key = 'dn_ft_' + f.k;
  if (t === 'content') {
    const rows = content(f.k);
    if (!rows.length) return '<p><b>Coming soon.</b> Content is being prepared.</p>';
    return rows.map(r => { const i = r.indexOf('|'), h = i < 0 ? r : r.slice(0, i).trim(), x = i < 0 ? '' : r.slice(i + 1).trim();
      const link = /^https:\/\/\S+$/.test(x);
      return '<div class="dn-annx"><b>' + esc(h) + '</b>' + (link ? (/\.(mp3|m4a)$/i.test(x) ? '<audio controls preload="none" style="width:100%" src="' + esc(x) + '"></audio>' : '<br><a href="' + esc(x) + '" target="_blank" rel="noopener">Open</a>') : '<div>' + esc(x) + '</div>') + '</div>'; }).join('');
  }
  if (t === 'hijri') { const n = hijriDays(a, b); return n == null ? '<p>Not available on this device.</p>' : '<p style="text-align:center"><b style="font-size:2.4rem">' + n + '</b><br>days to go</p><small>Calculated from the Umm al-Qura calendar. Moon sighting may differ.</small>'; }
  if (t === 'dua') {
    const j = data('hisn', './public/azkar/hisn.json'); if (!j) return wait(j);
    const re = a ? new RegExp(a) : null;
    return j.filter(c => !re || re.test(c.n)).map(c => '<details style="margin:.4rem 0"><summary dir="rtl" style="padding:.5rem;font-weight:800">' + esc(c.n) + '</summary>' + c.i.map(x => ar(x[0])).join('') + '</details>').join('') || '<p>No matching chapter.</p>';
  }
  if (t === 'daydua') {
    const j = data('hisn', './public/azkar/hisn.json'); if (!j) return wait(j);
    const all = j.flatMap(c => c.i), d = all[dayNo() % all.length][0];
    return ar(d) + btn('data-fx-copy="' + esc(d) + '"', 'Copy to share') + '<small>' + esc(note) + '</small>';
  }
  if (t === 'counter') { const n = get(key, 0); return '<div style="text-align:center"><button class="dn-cm-chip on" data-fx-count style="width:9rem;height:9rem;border-radius:50%;font-size:2rem">' + n + '</button><br>' + btn('data-fx-reset', 'Reset') + '</div>'; }
  if (t === 'map') return '<p>Opens your map app near your saved location.</p>' + btn('data-fx-map="' + esc(a) + '"', 'Open the map');
  if (t === 'go') return btn('data-tab="' + a + '"', b);
  if (t === 'surahs') {
    const j = data('mushaf', './public/quran/mushaf.json'); if (!j) return wait(j);
    const done = get(key, {});
    return '<p>Memorised: <b>' + Object.values(done).filter(Boolean).length + '</b> of 114</p>' + j.sn.map((s, i) => btn('data-fx-surah="' + i + '"' + (done[i] ? ' data-on style="background:#1f8a5f;margin:.2rem"' : ''), (i + 1) + '. ' + esc(s[2]) + (done[i] ? ' ✓' : ''))).join('');
  }
  if (t === 'khatm') {
    const v = get(key, { goal: 4, day: '', read: 0, total: 0 }); if (v.day !== today()) { v.day = today(); v.read = 0; }
    return '<p>Today: <b>' + v.read + ' of ' + v.goal + '</b> pages<br>Total: <b>' + v.total + '</b> of 604. ' + (v.goal ? Math.ceil(Math.max(0, 604 - v.total) / v.goal) + ' days left.' : '') + '</p>' + btn('data-fx-page="1"', '+1 page read') + btn('data-fx-goal="-1"', 'Goal -') + btn('data-fx-goal="1"', 'Goal +');
  }
  if (t === 'quiz') {
    const j = data('mushaf', './public/quran/mushaf.json'); if (!j) return wait(j);
    const i = (dayNo() * 37) % 114, s = j.sn[i], n = Number(s[5]), opts = [n, n + 3, n + 11, Math.max(1, n - 2)].sort((x, y) => x - y);
    return '<p>How many verses are in Surah <b>' + esc(s[2]) + '</b>?</p>' + opts.map(o => btn('data-fx-ans="' + (o === n ? 1 : 0) + '"', o)).join('') + '<p>' + esc(note) + '</p>';
  }
  if (t === 'alphabet') return '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.4rem;direction:rtl">' + LETTERS.split(/ (?=\S:)/).map(x => { const [c, n] = x.split(':'); return '<div class="dn-annx" style="text-align:center"><b style="font-size:2rem">' + c + '</b><br><small dir="ltr">' + n + '</small></div>'; }).join('') + '</div>';
  if (t === 'export') {
    const out = {}; Object.keys(localStorage).filter(k => k.startsWith('dn_ft_') || k.startsWith('dn_az_')).forEach(k => { out[k] = localStorage.getItem(k); });
    return '<p>Your feature records on this phone:</p><textarea class="dn-cm-s" rows="8" readonly>' + esc(JSON.stringify(out)) + '</textarea>' + btn('data-fx-copy="' + esc(JSON.stringify(out)) + '"', 'Copy') + '<small>' + esc(note) + '</small>';
  }
  if (t === 'wipe') return '<p>Deletes your trackers, notes and counters on this phone. Your account is not deleted.</p>' + btn('data-fx-wipe', armed ? 'Tap again to delete' : 'Delete my records');
  return null;
}
document.addEventListener('click', (e) => {
  if (!cur) return;
  const q = (s) => e.target.closest && e.target.closest(s), key = 'dn_ft_' + cur.k; let el;
  if (q('[data-fx-count]')) { put(key, get(key, 0) + 1); try { navigator.vibrate && navigator.vibrate(20); } catch (x) {} }
  else if (q('[data-fx-reset]')) put(key, 0);
  else if ((el = q('[data-fx-surah]'))) { const v = get(key, {}); v[el.dataset.fxSurah] = !v[el.dataset.fxSurah]; put(key, v); }
  else if ((el = q('[data-fx-page],[data-fx-goal]'))) { const v = get(key, { goal: 4, day: '', read: 0, total: 0 }); if (v.day !== today()) { v.day = today(); v.read = 0; }
    if (el.dataset.fxPage) { v.read++; v.total = Math.min(604, v.total + 1); } else v.goal = Math.max(1, Math.min(60, v.goal + Number(el.dataset.fxGoal))); put(key, v); }
  else if ((el = q('[data-fx-ans]'))) note = el.dataset.fxAns === '1' ? 'Correct!' : 'Not yet. Try again.';
  else if ((el = q('[data-fx-copy]'))) { try { navigator.clipboard.writeText(el.dataset.fxCopy); note = 'Copied.'; } catch (x) { note = 'Press and hold the text to copy.'; } }
  else if ((el = q('[data-fx-map]'))) { window.open('https://www.google.com/maps/search/' + encodeURIComponent(el.dataset.fxMap + ' near me'), '_blank'); return; }
  else if (q('[data-fx-wipe]')) { if (!armed) armed = true; else { Object.keys(localStorage).filter(k => k.startsWith('dn_ft_') || k.startsWith('dn_az_c_')).forEach(k => localStorage.removeItem(k)); armed = false; } }
  else { if (q('[data-ft-back],[data-ft-open]')) { note = ''; armed = false; } return; }
  rr();
});
export { kindOf as kind };
