import { computePrayers } from './prayerEngine.js';
import { ico, kaaba, KAABA_INNER } from './icons2.js';
import { notifCfg } from './notify.js';

export const KAABA = { lat: 21.4225, lng: 39.8262 };
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const INP = 'width:100%;padding:0.7rem 0.9rem;border-radius:0.8rem;background:rgba(255,255,255,0.08);border:1px solid rgba(192,192,192,0.35);color:#fff;font-size:0.84rem;outline:none;';
const BTN = 'padding:0.7rem 0.9rem;border:1px solid rgba(192,192,192,0.4);border-radius:0.8rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:0.76rem;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:0.4rem;';
const BTNON = 'padding:0.7rem 0.9rem;border:none;border-radius:0.8rem;background:var(--red);color:#fff;font-weight:800;font-size:0.76rem;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:0.4rem;';
const H = 'font-size:0.82rem;font-weight:900;margin:1rem 0 0.45rem;';
const G2 = 'display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;';
const col = (x) => '<div style="display:flex;flex-direction:column;gap:1.1rem;">' + x + '</div>';
const head = (icon, text, sub) => '<div style="margin-bottom:0.8rem;"><h3 style="font-size:1rem;font-weight:900;display:flex;align-items:center;gap:0.5rem;">' + icon + ' ' + text + '</h3>' + (sub ? '<div style="font-size:0.72rem;color:var(--silver);margin-top:0.2rem;">' + sub + '</div>' : '') + '</div>';
const dayKey = () => { const n = new Date(); return n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate(); };
const to12 = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; return ((h % 12) || 12) + ':' + String(m || 0).padStart(2, '0') + ' ' + ap; };

export function rel(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(m / 60);
  return h ? h + 'h ' + (m % 60) + 'm' : m + 'm';
}

/* ---------- Agenda: every upcoming task of the day ---------- */
export function dnAgenda(settings, sch, now, t) {
  const w = (settings && settings.worshipState) || {};
  const items = [];
  const add = (label, time, kind) => { if (time instanceof Date && time.getTime() > now.getTime()) items.push({ label, time, kind }); };
  (sch.list || []).forEach(p => add(p.key === 'sunrise' ? t('sunrise') : t(p.key) + ' prayer', p.time, 'prayer'));
  const asr = (sch.list.find(x => x.key === 'asr') || {}).time;
  const dhuhr = (sch.list.find(x => x.key === 'dhuhr') || {}).time;
  const off = (w.sahurTimeOffset || (window.__DNC && window.__DNC.sahurMins) || 45) * 60000;
  if (w.duhaReminder !== false) add('Salatul Duha', sch.duha, 'task');
  if (w.tahajjudReminder) add('Tahajjud', sch.tahajjud, 'task');
  if (w.morningAdhkar && sch.fajr) { add('Morning Adhkar', new Date(sch.fajr.getTime() + 20 * 60000), 'task'); if (asr) add('Evening Adhkar', new Date(asr.getTime() + 20 * 60000), 'task'); }
  const dow = now.getDay();
const DC = (typeof window !== 'undefined' && window.__DNC) || {};
const hjOff = ((settings && settings.hijriOffset) || 0) + (Number(DC.hijriAdjust) || 0);
const hj = (dt) => { const o = {}; try { new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric' }).formatToParts(new Date(dt.getTime() + hjOff * 86400000)).forEach((x) => { o[x.type] = parseInt(x.value, 10); }); } catch {} return o; };
const fastDay = (dt) => {
const h = hj(dt), wd = dt.getDay();
if ((h.month === 10 && h.day === 1) || (h.month === 12 && h.day >= 10 && h.day <= 13)) return false;
if (DC.ramadanMode === 'on') return true;
if (DC.ramadanMode !== 'off' && h.month === 9) return true;
if (w.mondayThursday && (wd === 1 || wd === 4)) return true;
if (w.ayyamulBidh && [13, 14, 15].includes(h.day)) return true;
if (w.arafah && ((h.month === 12 && h.day === 9) || (h.month === 1 && (h.day === 9 || h.day === 10)))) return true;
return false;
};
const tfmt = (d0) => d0.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
const sahurName = (fj) => 'Sahur (ends at Fajr ' + tfmt(fj) + ')';
if (fastDay(now) && sch.fajr) { add(sahurName(sch.fajr), new Date(sch.fajr.getTime() - off), 'task'); add('Iftar', sch.maghrib, 'task'); }
try {
const tm = new Date(now.getTime() + 86400000);
if (settings && settings.lat != null && fastDay(tm)) {
const ts = computePrayers(settings.lat, settings.lng, tm, settings.method, settings.asrMethod, settings.adjustments);
const at = new Date(ts.fajr.getTime() - off);
if (at.getTime() - now.getTime() < 20 * 3600000) add(sahurName(ts.fajr), at, 'task');
}
} catch {}
  if (w.kahfFriday && dow === 5 && dhuhr) add('Jumuah: Al-Kahf and Salawat', new Date(dhuhr.getTime() - 3600000), 'task');
  items.sort((a, b) => a.time - b.time);
  return items;
}

/* ---------- Daily checklist + tasbih ---------- */
export function getChecks() { try { return JSON.parse(localStorage.getItem('dn_checks_' + dayKey()) || '{}'); } catch { return {}; } }
export function toggleCheck(k) { const c = getChecks(); c[k] = !c[k]; try { localStorage.setItem('dn_checks_' + dayKey(), JSON.stringify(c)); } catch {} }
const TBK = 'dn_tasbih';
function tbGet() { try { return { count: 0, target: 33, total: 0, rounds: 0, ...JSON.parse(localStorage.getItem(TBK) || '{}') }; } catch { return { count: 0, target: 33, total: 0, rounds: 0 }; } }
function tbSet(o) { try { localStorage.setItem(TBK, JSON.stringify(o)); } catch {} }
export function tasbihTap() {
  const s = tbGet(); s.count++; s.total++;
  let done = false;
  if (s.count >= s.target) { done = true; s.rounds++; s.count = 0; }
  tbSet(s);
  const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  set('tb-count', s.count); set('tb-rounds', s.rounds); set('tb-total', s.total);
  try { if (navigator.vibrate) navigator.vibrate(done ? [200, 100, 200] : 15); } catch {}
}
export function tasbihReset() { const s = tbGet(); tbSet({ ...s, count: 0, rounds: 0, total: 0 }); }
export function tasbihTarget(n) { const s = tbGet(); tbSet({ ...s, target: n, count: 0 }); }

/* ---------- Qibla ---------- */
export function qiblaBearing(lat, lng) {
  const r = Math.PI / 180, p1 = lat * r, p2 = KAABA.lat * r, dl = (KAABA.lng - lng) * r;
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) / r + 360) % 360;
}
function kmToKaaba(lat, lng) {
  const r = Math.PI / 180, dp = (KAABA.lat - lat) * r, dl = (KAABA.lng - lng) * r;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(lat * r) * Math.cos(KAABA.lat * r) * Math.sin(dl / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
let qbH = null, qbOn = false, qbFace = false;
function qbPaint(b) {
  const rose = document.getElementById('qb-rose'), needle = document.getElementById('qb-needle'), kicon = document.getElementById('qb-kicon');
  if (!rose || !needle || qbH == null) return;
  rose.setAttribute('transform', 'rotate(' + (-qbH) + ' 150 150)');
  const ang = ((b - qbH + 540) % 360) - 180;
  needle.setAttribute('transform', 'rotate(' + ang + ' 150 150)');
  kicon.setAttribute('transform', 'rotate(' + (-ang) + ' 150 38)');
  const face = Math.abs(ang) < 4;
  const ring = document.getElementById('qb-ring'), st = document.getElementById('qb-status'), hd = document.getElementById('qb-heading');
  if (ring) ring.setAttribute('stroke', face ? '#1fb868' : '#D4AF37');
  if (hd) hd.textContent = Math.round(qbH) + ' deg';
  if (st) st.textContent = face ? 'You are facing the Qibla.' : 'Turn until the Kaaba icon reaches the red marker at the top.';
  if (face && !qbFace) { try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch {} }
  qbFace = face;
}
export async function qiblaStart(bearing) {
  const st = (m) => { const e = document.getElementById('qb-status'); if (e) e.textContent = m; };
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const r = await DeviceOrientationEvent.requestPermission();
      if (r !== 'granted') { st('Motion permission was denied. Allow it in the browser settings.'); return; }
    }
  } catch {}
  if (qbOn) { st('Compass is already running. Hold the phone flat.'); return; }
  qbOn = true;
  st('Calibrating. Hold the phone flat and move it in a figure 8.');
  let got = false;
  const on = (e) => {
    let h = null;
    if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
    else if ((e.absolute || e.type === 'deviceorientationabsolute') && e.alpha != null) h = (360 - e.alpha) % 360;
    if (h == null) return;
    got = true;
    if (qbH == null) qbH = h; else { const d = ((h - qbH + 540) % 360) - 180; qbH = (qbH + d * 0.3 + 360) % 360; }
    qbPaint(bearing);
  };
  window.addEventListener('deviceorientationabsolute', on, true);
  window.addEventListener('deviceorientation', on, true);
  setTimeout(() => { if (!got) st('No compass data. Use a phone with a compass sensor and allow Motion sensors for this site.'); }, 3500);
}
export function renderQibla(c) {
  const s = c.state.settings;
  const b = qiblaBearing(s.lat, s.lng);
  const d = Math.round(kmToKaaba(s.lat, s.lng));
  let ticks = '';
  for (let i = 0; i < 36; i++) ticks += '<line x1="150" y1="16" x2="150" y2="' + (i % 9 === 0 ? 30 : i % 3 === 0 ? 26 : 22) + '" stroke="#C0C0C0" stroke-width="' + (i % 9 === 0 ? 2.5 : 1.2) + '" transform="rotate(' + (i * 10) + ' 150 150)"/>';
  const letters = [['N', 150, 100, '#FF1744'], ['E', 214, 155, '#C0C0C0'], ['S', 150, 218, '#C0C0C0'], ['W', 86, 155, '#C0C0C0']].map(a => '<text x="' + a[1] + '" y="' + a[2] + '" fill="' + a[3] + '" font-size="16" font-weight="800" text-anchor="middle" font-family="system-ui">' + a[0] + '</text>').join('');
  return col('<div class="noor-glass-card" style="text-align:center;">' +
    head(kaaba(22), 'Qibla Compass', esc(s.locationName)) +
    '<svg viewBox="0 0 300 300" style="width:min(86vw,340px);height:auto;display:block;margin:0 auto;">' +
    '<circle id="qb-ring" cx="150" cy="150" r="138" fill="rgba(255,255,255,0.04)" stroke="#D4AF37" stroke-width="2.5"/>' +
    '<g id="qb-rose" transform="rotate(0 150 150)">' + ticks + letters + '</g>' +
    '<g id="qb-needle" transform="rotate(' + b + ' 150 150)"><line x1="150" y1="150" x2="150" y2="66" stroke="#D4AF37" stroke-width="3" stroke-linecap="round"/>' +
    '<g id="qb-kicon" transform="rotate(' + (-b) + ' 150 38)"><svg x="124" y="12" width="52" height="52" viewBox="0 0 64 64">' + KAABA_INNER + '</svg></g></g>' +
    '<circle cx="150" cy="150" r="8" fill="#FF1744" stroke="#fff" stroke-width="2"/><path d="M141 2 L159 2 L150 20 Z" fill="#FF1744"/></svg>' +
    '<div id="qb-status" style="font-size:0.8rem;font-weight:700;margin:0.8rem 0 0.4rem;">Tap Start Compass, then hold the phone flat.</div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.5rem;margin:0.7rem 0;">' +
    '<div style="padding:0.6rem;border-radius:0.9rem;background:rgba(255,255,255,0.06);"><div style="font-size:0.66rem;color:var(--silver);">Qibla bearing</div><div style="font-weight:900;">' + b.toFixed(1) + ' deg</div></div>' +
    '<div style="padding:0.6rem;border-radius:0.9rem;background:rgba(255,255,255,0.06);"><div style="font-size:0.66rem;color:var(--silver);">Your heading</div><div id="qb-heading" style="font-weight:900;">--</div></div>' +
    '<div style="padding:0.6rem;border-radius:0.9rem;background:rgba(255,255,255,0.06);"><div style="font-size:0.66rem;color:var(--silver);">To the Kaaba</div><div style="font-weight:900;">' + d.toLocaleString() + ' km</div></div></div>' +
    '<button id="qb-start" style="' + BTNON + 'width:100%;">' + ico('compass', 16) + ' Start Compass</button>' +
    '<div style="font-size:0.68rem;color:var(--silver);margin-top:0.6rem;">Accuracy depends on your phone compass and on having your location set correctly (Profile, Detect Location). Keep away from magnets and metal.</div></div>');
}

/* ---------- Quran ---------- */
const Q = { list: null, loading: false, err: '', open: null, surah: null, loadingS: false, errS: '', playing: -1 };
const QURL = 'https://api.alquran.cloud/v1/';
const QKEY = 'dn_quran';
const AR_DIG = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export function qPrefs() { try { return { fontSize: 30, tr: true, last: 0, ...JSON.parse(localStorage.getItem(QKEY) || '{}') }; } catch { return { fontSize: 30, tr: true, last: 0 }; } }
export function qSetPrefs(p) { const n = { ...qPrefs(), ...p }; try { localStorage.setItem(QKEY, JSON.stringify(n)); } catch {} return n; }
async function cj(url) {
  let c = null;
  try { c = await caches.open('dn-quran'); const m = await c.match(url); if (m) return await m.json(); } catch {}
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const copy = r.clone();
  const j = await r.json();
  try { if (c) await c.put(url, copy); } catch {}
  return j;
}
export function quranInit(rr) {
  if (Q.list || Q.loading || Q.err) return;
  Q.loading = true;
  dnListData().then(j => { Q.list = j.data; }).catch(() => { Q.err = 'Could not load the surah list. Connect to the internet once; after that the Quran you opened works offline.'; }).finally(() => { Q.loading = false; rr(); });
}
let qa = null;
function qMark() {
  document.querySelectorAll('[data-q-ayah]').forEach(el => {
    const on = Number(el.dataset.qAyah) === Q.playing;
    const pv = el.classList.contains('dn-vs'); el.style.borderColor = on ? '#FFD700' : (pv ? 'transparent' : 'rgba(192,192,192,0.2)'); if (pv) el.style.background = on ? 'rgba(212,175,55,0.22)' : '';
    if (on) { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch {} }
  });
}
export function qStop() { if (qa) { try { qa.pause(); } catch {} qa = null; } Q.playing = -1; qMark(); }
export function qPlay(idx) {
  if (!Q.surah) return;
  if (idx >= Q.surah.ayahs.length) { qStop(); return; }
  if (qa) { try { qa.pause(); } catch {} }
  const a = Q.surah.ayahs[idx];
  Q.playing = idx;
  const rc = qPrefs().reciter || 'ar.alafasy', brs = ['128', '64', '192']; let bi = 0;
  const mk = () => 'https://cdn.islamic.network/quran/audio/' + brs[bi] + '/' + rc + '/' + a.g + '.mp3';
  qa = new Audio(mk());
  qa.onended = () => qPlay(idx + 1);
  qa.onerror = () => { if (++bi < brs.length) { qa.src = mk(); qa.play().catch(() => {}); return; } qStop(); const e = document.getElementById('q-status'); if (e) e.textContent = 'Recitation could not load. Check your internet connection.'; };
  qa.play().catch(() => {});
  qMark();
}
export function quranOpen(n, rr) {
  qStop(); Q.open = n; Q.surah = null; Q.loadingS = true; Q.errS = ''; qSetPrefs({ last: n }); rr();
  dnSurahData(n).then(j => {
    const ar = j.data[0], en = j.data[1];
    Q.surah = { n, ar: ar.name, en: ar.englishName, tr: ar.englishNameTranslation, count: ar.numberOfAyahs, type: ar.revelationType,
      ayahs: ar.ayahs.map((a, i) => {
        let txt = a.text;
        if (n !== 1 && n !== 9 && a.numberInSurah === 1) { const cut = txt.split(' ').slice(4).join(' '); if (cut.trim()) txt = cut; }
        return { n: a.numberInSurah, g: a.number, ar: txt, en: ((en.ayahs[i]) || {}).text || '' };
      }) };
  }).catch(() => { Q.errS = 'Could not load this surah. Connect once to download it; it then opens offline.'; }).finally(() => { Q.loadingS = false; rr(); });
}
export function quranClose(rr) { qStop(); Q.open = null; Q.surah = null; rr(); }
export function quranStep(d, rr) { const n = (Q.open || 0) + d; if (n >= 1 && n <= 114) quranOpen(n, rr); }
export function quranRetry(rr) { Q.err = ''; Q.errS = ''; if (Q.open) quranOpen(Q.open, rr); else { quranInit(rr); rr(); } }

export function renderQuran(c, rr) {
  quranInit(rr);
  const prefs = qPrefs();
  const FONT = "'Amiri Quran','Scheherazade New','Noto Naskh Arabic','Traditional Arabic',serif";
  if (Q.open) {
    const back = '<button data-q-back style="' + BTN + '">' + ico('chevL', 16) + ' Surahs</button>';
    if (Q.loadingS) return col('<div class="noor-glass-card" style="text-align:center;">' + back + '<p style="margin-top:1rem;font-size:0.85rem;">Opening surah...</p></div>');
    if (Q.errS) return col('<div class="noor-glass-card" style="text-align:center;">' + back + '<p style="margin:1rem 0;font-size:0.82rem;color:var(--red);">' + esc(Q.errS) + '</p><button id="q-retry" style="' + BTNON + '">' + ico('refresh', 15) + ' Try again</button></div>');
    const s = Q.surah;
    const ayahs = s.ayahs.map((a, i) => '<div data-q-ayah="' + i + '" style="padding:0.9rem 1rem;border-radius:1.1rem;background:rgba(255,255,255,0.05);border:1.5px solid rgba(192,192,192,0.2);margin-bottom:0.6rem;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;"><span style="min-width:30px;height:30px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;border:1.5px solid var(--gold);color:var(--gold-bright);font-size:0.78rem;font-weight:900;">' + a.n + '</span>' +
      '<button data-q-play="' + i + '" style="' + BTN + 'padding:0.4rem 0.6rem;">' + ico('play', 13) + '</button></div>' +
      '<div class="q-ar" dir="rtl" style="font-family:' + FONT + ';font-size:' + prefs.fontSize + 'px;line-height:2.15;text-align:right;">' + esc(a.ar) + ' <span style="color:var(--gold-bright);font-size:0.7em;">&#1757;' + AR_DIG(a.n) + '</span></div>' +
      '<div class="q-tr" style="font-size:0.8rem;color:var(--silver);line-height:1.6;margin-top:0.5rem;' + (prefs.tr ? '' : 'display:none;') + '">' + esc(a.en) + '</div></div>').join('');
    return col('<div class="noor-glass-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.8rem;">' + back +
      '<div style="text-align:center;flex:1;"><div style="font-family:' + FONT + ';font-size:1.6rem;">' + esc(s.ar) + '</div><div style="font-size:0.72rem;color:var(--silver);">' + esc(s.en) + ' - ' + esc(s.tr) + ' - ' + s.count + ' ayahs - ' + esc(s.type) + '</div></div><div style="width:84px;"></div></div>' +
      '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:0.4rem;margin-bottom:0.8rem;">' +
      '<button data-q-font="-3" style="' + BTN + '">' + ico('minus', 14) + ' A</button><button data-q-font="3" style="' + BTN + '">' + ico('plus', 14) + ' A</button>' +
      '<button data-q-tr style="' + (prefs.tr ? BTNON : BTN) + '">Trans.</button>' +
      '<button id="q-listen" style="' + BTN + '">' + ico('play', 14) + ' Listen</button><button id="q-stop" style="' + BTN + '">' + ico('stop', 14) + ' Stop</button></div>' +
      '<div id="q-status" style="font-size:0.7rem;color:var(--silver);margin-bottom:0.6rem;"></div>' +
      (s.n !== 1 && s.n !== 9 ? '<div dir="rtl" style="text-align:center;font-family:' + FONT + ';font-size:1.7rem;color:var(--gold-bright);margin:0.4rem 0 1rem;">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : '') +
      ayahs +
      '<div style="' + G2 + 'margin-top:0.8rem;"><button data-q-step="-1" style="' + BTN + '"' + (s.n <= 1 ? ' disabled' : '') + '>' + ico('chevL', 15) + ' Previous</button><button data-q-step="1" style="' + BTN + '"' + (s.n >= 114 ? ' disabled' : '') + '>Next ' + ico('chevR', 15) + '</button></div></div>');
  }
  if (Q.loading) return col('<div class="noor-glass-card" style="text-align:center;">' + head(ico('book', 20), 'Holy Quran', '') + '<p style="font-size:0.85rem;">Loading surahs...</p></div>');
  if (Q.err || !Q.list) return col('<div class="noor-glass-card" style="text-align:center;">' + head(ico('book', 20), 'Holy Quran', '') + '<p style="font-size:0.82rem;color:var(--red);margin-bottom:0.8rem;">' + esc(Q.err || 'Not loaded yet.') + '</p><button id="q-retry" style="' + BTNON + '">' + ico('refresh', 15) + ' Try again</button></div>');
  const last = prefs.last ? Q.list.find(x => x.number === prefs.last) : null;
  const items = Q.list.map(x => '<button data-q-open="' + x.number + '" data-q-item data-q="' + esc((x.number + ' ' + x.englishName + ' ' + x.englishNameTranslation + ' ' + x.name).toLowerCase()) + '" style="display:flex;align-items:center;gap:0.75rem;width:100%;text-align:left;padding:0.7rem 0.9rem;border-radius:1rem;background:rgba(255,255,255,0.05);border:1px solid rgba(192,192,192,0.2);color:#fff;cursor:pointer;margin-bottom:0.45rem;">' +
    '<span style="min-width:34px;height:34px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;border:1.5px solid var(--gold);color:var(--gold-bright);font-weight:900;font-size:0.8rem;">' + x.number + '</span>' +
    '<span style="flex:1;"><span style="display:block;font-weight:800;font-size:0.86rem;">' + esc(x.englishName) + '</span><span style="display:block;font-size:0.68rem;color:var(--silver);">' + esc(x.englishNameTranslation) + ' - ' + x.numberOfAyahs + ' ayahs - ' + esc(x.revelationType) + '</span></span>' +
    '<span dir="rtl" style="font-family:' + FONT + ';font-size:1.25rem;">' + esc(x.name) + '</span></button>').join('');
  return col('<div class="noor-glass-card">' + head(ico('book', 20), 'Holy Quran', '114 surahs with English translation and recitation') +
    (last ? '<button data-q-open="' + last.number + '" style="' + BTNON + 'width:100%;margin-bottom:0.8rem;">' + ico('play', 14) + ' Continue: ' + esc(last.englishName) + '</button>' : '') +
    '<div style="position:relative;margin-bottom:0.8rem;"><input id="q-search" placeholder="Search surah name or number" style="' + INP + '" /></div>' + items + '</div>');
}

/* ---------- Home ---------- */
export function renderHome(c) {
  const { state, schedule, t, fmt, agenda } = c;
  const u = state.activeUser || {};
  const isSuper = u.role === 'superadmin';
  const now = state.now;
  const h = now.getHours();
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const tiles = [['prayers', 'clock', 'Prayer Times'], ['quran', 'book', 'Holy Quran'], ['qibla', 'kaaba', 'Qibla'], ['reminders', 'bell', 'Reminders'], ['worship', 'moon', 'Worship'], ['tasbih', 'beads', 'Tasbih'], ['sound', 'volume', 'Adhan Studio'], ['report', 'report', 'Worship Report'], ['theme', 'palette', 'Appearance'], ['offline', 'wifi', 'Offline Center'], ['profile', 'user', 'My Profile'], ['settings', isSuper ? 'crown' : 'gear', isSuper ? 'Admin Settings' : 'Settings']];
  const tileHtml = tiles.map(([k, i, l]) => '<button class="dn-go" data-tab="' + k + '" style="display:flex;flex-direction:column;align-items:center;gap:0.5rem;padding:0.9rem 0.4rem;border-radius:1.2rem;background:rgba(255,255,255,0.05);border:1px solid rgba(192,192,192,0.25);color:#fff;cursor:pointer;"><span style="width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:linear-gradient(145deg,rgba(255,23,68,0.35),rgba(8,8,8,0.8));border:1px solid rgba(255,23,68,0.55);">' + (i === 'kaaba' ? kaaba(28) : ico(i, 22)) + '</span><span style="font-size:0.72rem;font-weight:800;">' + l + '</span></button>').join('');
  const nt = schedule.nextPrayerTime;
  const strip = schedule.list.map(p => '<div style="padding:0.6rem 0.4rem;border-radius:0.9rem;text-align:center;background:' + (schedule.nextPrayer === p.key ? 'rgba(255,23,68,0.28)' : 'rgba(255,255,255,0.05)') + ';border:1px solid ' + (schedule.nextPrayer === p.key ? 'var(--red)' : 'rgba(192,192,192,0.2)') + ';"><div style="font-size:0.68rem;color:var(--silver);">' + t(p.key) + '</div><div style="font-size:0.82rem;font-weight:900;">' + fmt(p.time) + '</div></div>').join('');
  const ag = agenda.slice(0, 6).map(i => '<div style="display:flex;justify-content:space-between;align-items:center;padding:0.6rem 0.85rem;border-radius:0.9rem;background:rgba(255,255,255,0.05);border:1px solid rgba(192,192,192,0.2);margin-bottom:0.4rem;"><span style="font-size:0.82rem;font-weight:800;">' + esc(i.label) + '</span><span style="font-size:0.74rem;color:var(--silver);">' + fmt(i.time) + ' - in ' + rel(i.time - now) + '</span></div>').join('') || '<div style="font-size:0.78rem;color:var(--silver);">No more tasks today.</div>';
  const checks = getChecks();
  const cl = [['adhkarM', 'Morning adhkar'], ['duha', 'Salatul Duha'], ['quran', 'Read Quran'], ['adhkarE', 'Evening adhkar'], ['witr', 'Witr prayer']].map(([k, l]) => '<button data-dn-check="' + k + '" style="' + (checks[k] ? BTNON : BTN) + 'justify-content:flex-start;">' + (checks[k] ? ico('check', 15) : '<span style="width:15px;height:15px;border:1.5px solid #C0C0C0;border-radius:50%;display:inline-block;"></span>') + ' ' + l + '</button>').join('');
  return col(
    '<div class="noor-glass-card" style="text-align:center;"><div style="font-size:0.74rem;color:var(--silver);">' + greet + '</div><div style="font-size:1.35rem;font-weight:900;margin:0.15rem 0 0.7rem;">Assalamu Alaikum, ' + esc(u.name) + '</div>' +
    '<div style="font-size:0.72rem;color:var(--silver);">Next prayer</div><div style="font-size:1.6rem;font-weight:900;color:var(--red);">' + t(schedule.nextPrayer) + ' - ' + fmt(nt) + '</div>' +
    '<div id="hm-count" style="font-family:monospace;font-size:1.3rem;font-weight:900;margin-top:0.2rem;">--:--:--</div></div>' +
    '<div class="noor-glass-card"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.6rem;">' + tileHtml + '</div></div>' +
    '<div class="noor-glass-card">' + head(ico('clock', 18), 'Today\'s Prayer Times', esc(state.settings.locationName)) + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.5rem;">' + strip + '</div></div>' +
    '<div class="noor-glass-card">' + head(ico('bell', 18), 'Upcoming Today', 'Prayers and worship tasks') + ag + '</div>' +
    '<div class="noor-glass-card">' + head(ico('check', 18), 'Daily Checklist', 'Resets every day') + '<div style="' + G2 + '">' + cl + '</div></div>');
}

/* ---------- Tasbih ---------- */
export function renderTasbih() {
  const s = tbGet();
  const chips = [33, 99, 100, 1000].map(n => '<button data-tb="' + n + '" style="' + (s.target === n ? BTNON : BTN) + '">' + n + '</button>').join('');
  return col('<div class="noor-glass-card" style="text-align:center;">' + head(ico('beads', 20), 'Tasbih Counter', 'Tap the circle to count') +
    '<button data-tb="tap" style="width:min(62vw,240px);height:min(62vw,240px);border-radius:50%;border:2px solid var(--gold-bright);background:radial-gradient(circle at 35% 30%,rgba(255,23,68,0.5),rgba(8,8,8,0.95));color:#fff;cursor:pointer;margin:0.5rem auto;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 0 40px rgba(255,23,68,0.35);"><span id="tb-count" style="font-size:3.4rem;font-weight:900;">' + s.count + '</span><span style="font-size:0.74rem;color:var(--silver);">of ' + s.target + '</span></button>' +
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0.4rem;margin:0.8rem 0;">' + chips + '</div>' +
    '<div style="' + G2 + '"><div style="padding:0.6rem;border-radius:0.9rem;background:rgba(255,255,255,0.06);"><div style="font-size:0.66rem;color:var(--silver);">Rounds</div><div id="tb-rounds" style="font-weight:900;">' + s.rounds + '</div></div><div style="padding:0.6rem;border-radius:0.9rem;background:rgba(255,255,255,0.06);"><div style="font-size:0.66rem;color:var(--silver);">Total</div><div id="tb-total" style="font-weight:900;">' + s.total + '</div></div></div>' +
    '<button data-tb="reset" style="' + BTN + 'width:100%;margin-top:0.6rem;">' + ico('refresh', 15) + ' Reset</button></div>');
}

/* ---------- Reminders ---------- */
export function renderReminders(c) {
  const st = c.state.settings;
  const n = notifCfg(st);
  const rc = n.repeatCount ?? 3, ev = n.repeatEvery ?? 5, sn = n.snoozeMin ?? 10;
  const sel = (id, vals, cur, f) => '<select id="' + id + '" style="' + INP + 'background:#111;">' + vals.map(v => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + f(v) + '</option>').join('') + '</select>';
  const list = (st.customReminders || []).map(r => '<div style="padding:0.7rem 0.9rem;border-radius:0.95rem;background:rgba(255,255,255,0.05);border:1px solid rgba(192,192,192,0.22);margin-bottom:0.5rem;"><div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;"><div><div style="font-size:0.85rem;font-weight:800;">' + esc(r.title) + '</div><div style="font-size:0.7rem;color:var(--silver);">' + to12(r.time) + ' - ' + (r.days === 'weekdays' ? 'Weekdays' : r.days === 'weekends' ? 'Weekends' : 'Every day') + '</div></div>' +
    '<div style="display:flex;gap:0.35rem;"><button data-rm-test="' + esc(r.id) + '" style="' + BTN + 'padding:0.45rem 0.6rem;">' + ico('play', 13) + '</button><button data-rm-toggle="' + esc(r.id) + '" style="' + (r.enabled ? BTNON : BTN) + 'padding:0.45rem 0.7rem;">' + (r.enabled ? 'ON' : 'OFF') + '</button><button data-rm-del="' + esc(r.id) + '" style="' + BTN + 'padding:0.45rem 0.6rem;">' + ico('trash', 14) + '</button></div></div></div>').join('') || '<div style="font-size:0.76rem;color:var(--silver);margin-bottom:0.6rem;">No custom reminders yet.</div>';
  return col('<div class="noor-glass-card">' + head(ico('bell', 20), 'Reminder Power Settings', 'Each reminder repeats and opens a full-screen card until you stop it or snooze') +
    '<div id="rm-status" style="font-size:0.72rem;color:var(--silver);margin-bottom:0.6rem;">Changes save instantly.</div>' +
    '<div style="' + H + 'margin-top:0;">Repeat each reminder</div><div style="' + G2 + '">' + sel('rm-repeat', [1, 2, 3, 4, 5], rc, v => v + (v === 1 ? ' time' : ' times')) + sel('rm-every', [1, 2, 3, 5, 10], ev, v => 'every ' + v + ' min') + '</div>' +
    '<div style="' + H + '">Default snooze (Remind me in)</div>' + sel('rm-snooze', [5, 10, 15, 20, 30], sn, v => v + ' minutes') +
    '<div style="margin-top:0.7rem;display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;"><button id="rm-test-overlay" style="' + BTN + '">' + ico('play', 14) + ' Preview reminder</button><button class="dn-go" data-tab="settings" style="' + BTN + '">' + ico('gear', 14) + ' Before-prayer times</button></div></div>' +
    '<div class="noor-glass-card">' + head(ico('plus', 18), 'My Reminders', 'Any task, any time') + list +
    '<div style="' + H + '">New reminder</div><div style="display:flex;flex-direction:column;gap:0.45rem;"><input id="rm-title" placeholder="Reminder name (e.g. Read Surah Mulk)" style="' + INP + '" /><div style="' + G2 + '"><input id="rm-time" type="time" value="06:00" style="' + INP + '" /><select id="rm-days" style="' + INP + 'background:#111;"><option value="daily">Every day</option><option value="weekdays">Weekdays</option><option value="weekends">Weekends</option></select></div><button id="rm-add" style="' + BTNON + '">' + ico('plus', 15) + ' Add reminder</button></div></div>');
}

/* ---------- Profile + session ---------- */
export function renderSessionCard(c) {
  const u = c.state.activeUser || {};
  return '<div class="noor-glass-card" style="margin-bottom:1.1rem;display:flex;justify-content:space-between;align-items:center;gap:0.6rem;flex-wrap:wrap;"><div><div style="font-size:0.9rem;font-weight:900;">' + esc(u.name) + '</div><div style="font-size:0.7rem;color:var(--silver);">Signed in as ' + (u.role === 'superadmin' ? 'Super Administrator' : 'Client') + '</div></div><button id="logout-btn" style="' + BTNON + '">' + ico('logout', 15) + ' Lock / Log out</button></div>';
}
export function renderProfile(c) {
  const { state } = c;
  const u = state.activeUser || {};
  const isSuper = u.role === 'superadmin';
  const lang = state.settings.lang || 'en';
  const langs = ['en', 'ar', 'ha'].map(l => '<button class="lang-btn" data-lang="' + l + '" style="' + (lang === l ? BTNON : BTN) + '">' + l.toUpperCase() + '</button>').join('');
  const clients = (state.profiles || []).filter(p => p.role !== 'superadmin').length;
  return col('<div class="noor-glass-card" style="text-align:center;"><div style="width:76px;height:76px;border-radius:50%;margin:0 auto 0.6rem;display:flex;align-items:center;justify-content:center;font-size:2rem;font-weight:900;background:linear-gradient(145deg,var(--red),#2a0a12);border:2px solid ' + (isSuper ? 'var(--gold-bright)' : 'var(--silver)') + ';">' + esc((u.name || '?').trim().charAt(0).toUpperCase()) + '</div><div style="font-size:1.1rem;font-weight:900;">' + esc(u.name) + '</div><div style="font-size:0.72rem;color:var(--silver);">' + esc(u.email) + '</div></div>' +
    '<div class="noor-glass-card">' + head(ico('user', 18), 'Edit Profile', '') + '<div id="pf-status" style="font-size:0.72rem;color:var(--silver);margin-bottom:0.6rem;">Update your details below.</div>' +
    '<div style="display:flex;flex-direction:column;gap:0.45rem;"><input id="pf-name" value="' + esc(u.name) + '" placeholder="Full name" style="' + INP + '" /><input id="pf-email" value="' + esc(u.email) + '" placeholder="Email" ' + (isSuper ? 'readonly ' : '') + 'style="' + INP + '" /><button id="pf-save" style="' + BTNON + '">' + ico('check', 15) + ' Save profile</button></div>' +
    '<div style="' + H + '">Change PIN</div><div style="display:grid;grid-template-columns:1fr 1fr auto;gap:0.45rem;"><input id="pf-old" type="password" inputmode="numeric" maxlength="4" placeholder="Current" style="' + INP + '" /><input id="pf-new" type="password" inputmode="numeric" maxlength="4" placeholder="New" style="' + INP + '" /><button id="pf-chpin" style="' + BTNON + '">Save</button></div>' +
    '<div style="' + H + '">Language</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.5rem;">' + langs + '</div>' +
    '<div style="' + H + '">Location</div><div style="font-size:0.76rem;color:var(--silver);margin-bottom:0.5rem;">' + esc(state.settings.locationName) + '</div><button id="pf-locate" style="' + BTN + 'width:100%;">' + ico('pin', 15) + ' Detect my location</button></div>' +
    (isSuper ? '<div class="admin-glass-card">' + head(ico('crown', 18), 'Administrator', clients + ' client profile(s) registered') + '<button class="dn-go" data-tab="settings" style="' + BTNON + 'width:100%;">' + ico('users' in {} ? 'users' : 'gear', 15) + ' Manage clients and cloud</button></div>' : '') +
    renderSessionCard(c));
}

export function dnQState() { return Q; }
let DN_FULL = null;
async function dnFull() {
  if (DN_FULL) return DN_FULL;
  try { const r = await fetch('./public/quran/quran.json'); if (r.ok) { const j = await r.json(); if (j && j.s && j.s.length === 114) { DN_FULL = j; return j; } } } catch {}
  return null;
}
async function dnListData() {
  const f = await dnFull();
  if (f) return { data: f.s.map(x => ({ number: x[0], name: x[1], englishName: x[2], englishNameTranslation: x[3], revelationType: x[4], numberOfAyahs: x[5].length })) };
  return cj(QURL + 'surah');
}
async function dnSurahData(n) {
  const f = await dnFull();
  if (f) {
    const x = f.s[n - 1]; let base = 0;
    for (let i = 0; i < n - 1; i++) base += f.s[i][5].length;
    const mk = (arr) => arr.map((tx, i) => ({ text: tx, number: base + i + 1, numberInSurah: i + 1 }));
    const meta = { name: x[1], englishName: x[2], englishNameTranslation: x[3], numberOfAyahs: x[5].length, revelationType: x[4] };
    return { data: [{ ...meta, ayahs: mk(x[5]) }, { ...meta, ayahs: mk(x[6]) }] };
  }
  return cj(QURL + 'surah/' + n + '/editions/quran-uthmani,en.sahih');
}
