import { KAABA_INNER } from './icons2.js';
import { qiblaBearing, KAABA } from './pages.js';
const DIRS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const S = { hd: null, cur: 0, bearing: 0, raf: 0, on: false, got: false, manual: false, tx: 0, ty: 0, face: false };

function dist(lat, lng) {
  const r = Math.PI / 180, dp = (KAABA.lat - lat) * r, dl = (KAABA.lng - lng) * r;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(lat * r) * Math.cos(KAABA.lat * r) * Math.sin(dl / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function tiltHeading(alpha, beta, gamma) {
  const d = Math.PI / 180, x = beta * d, y = gamma * d, z = alpha * d;
  const cY = Math.cos(y), cZ = Math.cos(z), sX = Math.sin(x), sY = Math.sin(y), sZ = Math.sin(z);
  const Vx = -cZ * sY - sZ * sX * cY, Vy = -sZ * sY + cZ * sX * cY;
  let h = Math.atan(Vx / Vy);
  if (Vy < 0) h += Math.PI; else if (Vx < 0) h += 2 * Math.PI;
  return h / d;
}
function rose() {
  let o = '';
  for (let i = 0; i < 72; i++) {
    const a = i * 5, big = i % 6 === 0, mid = i % 2 === 0, len = big ? 20 : mid ? 13 : 8;
    o += '<line x1="160" y1="38" x2="160" y2="' + (38 + len) + '" stroke="' + (big ? '#e6c768' : mid ? '#cfd2da' : '#6f7482') + '" stroke-width="' + (big ? 2.6 : mid ? 1.6 : 1) + '" stroke-linecap="round" transform="rotate(' + a + ' 160 160)"/>';
  }
  for (let a = 0; a < 360; a += 30) { if (a % 90 === 0) continue; o += '<text x="160" y="74" text-anchor="middle" font-size="11" font-weight="700" fill="#b9bfce" transform="rotate(' + a + ' 160 160)">' + a + '</text>'; }
  [['N', 0, '#FF1744', 27], ['E', 90, '#f4ead0', 22], ['S', 180, '#f4ead0', 22], ['W', 270, '#f4ead0', 22]].forEach(([l, a, c, f]) => { o += '<text x="160" y="104" text-anchor="middle" font-size="' + f + '" font-weight="900" fill="' + c + '" transform="rotate(' + a + ' 160 160)">' + l + '</text>'; });
  [['NE', 45], ['SE', 135], ['SW', 225], ['NW', 315]].forEach(([l, a]) => { o += '<text x="160" y="98" text-anchor="middle" font-size="12" font-weight="800" fill="#b8975a" transform="rotate(' + a + ' 160 160)">' + l + '</text>'; });
  return o;
}
function svg() {
  return '<svg viewBox="0 0 320 332" style="width:min(92vw,400px);filter:drop-shadow(0 0 22px rgba(233,185,20,.35));height:auto;display:block;margin:0 auto;overflow:visible">' +
    '<defs><linearGradient id="cpB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".3" stop-color="#c8962a"/><stop offset=".55" stop-color="#5a3f0b"/><stop offset=".8" stop-color="#e6c768"/><stop offset="1" stop-color="#fff3c4"/></linearGradient>' +
    '<linearGradient id="cpB2" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e8eaf0"/><stop offset=".5" stop-color="#6c7180"/><stop offset="1" stop-color="#f4f5f8"/></linearGradient>' +
    '<radialGradient id="cpF" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#2d313c"/><stop offset=".6" stop-color="#12141a"/><stop offset="1" stop-color="#06070a"/></radialGradient>' +
    '<linearGradient id="cpG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<radialGradient id="cpC" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3c4"/><stop offset=".6" stop-color="#c8962a"/><stop offset="1" stop-color="#4a3306"/></radialGradient>' +
    '<filter id="cpBlur"><feGaussianBlur stdDeviation="7"/></filter><clipPath id="cpClip"><circle cx="160" cy="160" r="136"/></clipPath></defs>' +
    '<ellipse cx="160" cy="316" rx="112" ry="9" fill="#000" opacity=".5" filter="url(#cpBlur)"/>' +
    '<circle cx="160" cy="160" r="154" fill="url(#cpB)" stroke="#3b2a07" stroke-width="1.5"/>' +
    '<circle cx="160" cy="160" r="143" fill="url(#cpB2)"/>' +
    '<circle id="cp-ring" cx="160" cy="160" r="136" fill="url(#cpF)" stroke="#D4AF37" stroke-width="3"/>' +
    '<g id="cp-rose">' + rose() + '<circle cx="160" cy="160" r="46" fill="none" stroke="#D4AF37" stroke-opacity=".35"/></g>' +
    '<g id="cp-needle"><polygon points="160,176 167,160 160,214" fill="#c9ccd6"/><polygon points="160,176 153,160 160,214" fill="#7b8090"/>' +
    '<polygon points="160,80 167,160 160,178" fill="#f4d96e"/><polygon points="160,80 153,160 160,178" fill="#9b7216"/>' +
    '<g id="cp-kicon"><circle cx="160" cy="50" r="27" fill="#D4AF37" opacity=".18"/><svg x="138" y="28" width="44" height="44" viewBox="0 0 64 64">' + KAABA_INNER + '</svg></g></g>' +
    '<circle cx="160" cy="160" r="15" fill="url(#cpC)" stroke="#3b2a07"/><circle cx="160" cy="160" r="5.5" fill="#0b0b0e"/>' +
    '<path d="M160 3 L174 28 L146 28 Z" fill="#FF1744" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>' +
    '<g clip-path="url(#cpClip)" pointer-events="none"><ellipse cx="125" cy="72" rx="150" ry="78" fill="url(#cpG)" transform="rotate(-18 160 160)"/></g></svg>';
}
let decl = null;
export function setDecl(d) {
  if (typeof d !== 'number' || !isFinite(d)) { decl = null; return; }
  try { if (!localStorage.getItem('dn_cp_auto')) { localStorage.setItem('dn_cp_auto', '1'); localStorage.removeItem(OFFK); } } catch (e) {}
  decl = d;
  const el = document.getElementById('cp-decl'); if (el) el.textContent = declText();
}
const declText = () => decl == null ? 'True north correction is not automatic here. Use the calibration offset below.' : 'True north correction applied automatically: ' + fmtOff(decl);
export function nativeFeed(d) {
  try { if (!localStorage.getItem('dn_cp_nat')) { localStorage.setItem('dn_cp_nat', '1'); localStorage.removeItem(OFFK); } } catch (e) {}
  S.nat = d; if (S.manual || !d || typeof d.heading !== 'number') return;
  S.got = true; feed(d.heading);
}
export function sunPos(lat, lng, when) {
  const R = Math.PI / 180, n = when / 86400000 + 2440587.5 - 2451545;
  const g = (357.528 + 0.9856003 * n) * R, l = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = (23.439 - 0.0000004 * n) * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), d = Math.asin(Math.sin(e) * Math.sin(l));
  const H = (280.46061837 + 360.98564736629 * n + lng) * R - ra, p = lat * R;
  return { az: (Math.atan2(-Math.sin(H), Math.tan(d) * Math.cos(p) - Math.sin(p) * Math.cos(H)) / R + 360) % 360,
    alt: Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H)) / R };
}
function sunCard(lat, lng) {
  if ((window.__DNC || {}).sunCheck === false) return '';
  const s = sunPos(lat, lng, Date.now()), turn = ((qiblaBearing(lat, lng) - s.az + 540) % 360) - 180;
  const body = s.alt < 5 || s.alt > 75 ? 'The sun is too low or too high right now. Try again at another time of day.' :
    'Face the direction of the sun, then turn <b style="color:#e9b914">' + Math.abs(turn).toFixed(0) + '° to the ' + (turn >= 0 ? 'right' : 'left') + '</b>. That is the Qibla.';
  return '<div class="noor-glass-card"><h3 style="font-size:.95rem;font-weight:900">Check with the sun</h3><p style="font-size:.8rem;margin-top:.4rem">' + body + '</p><p style="font-size:.68rem;color:var(--silver);margin-top:.3rem">Needs no magnet sensor. Calculated at ' + new Date().toLocaleTimeString() + '. Never look straight at the sun; use the direction of your shadow, which points away from it.</p></div>';
}
export function renderCompass(c) {
  const s = c.state.settings, b = qiblaBearing(s.lat, s.lng), d = Math.round(dist(s.lat, s.lng));
  S.bearing = b;
  const box = 'padding:.6rem;border-radius:.9rem;background:rgba(255,255,255,0.06);';
  const BT = 'width:100%;padding:.75rem;border:none;border-radius:.85rem;background:var(--red);color:#fff;font-weight:800;font-size:.8rem;cursor:pointer;';
  const BG = 'width:100%;padding:.75rem;border:1px solid rgba(192,192,192,0.4);border-radius:.85rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:.8rem;cursor:pointer;';
  const h = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const inp = 'width:100%;min-width:0;padding:.65rem;border-radius:.8rem;background:rgba(255,255,255,0.08);border:1px solid rgba(192,192,192,0.35);color:#fff;';
  const loc = '<div class="noor-glass-card"><h3 style="font-size:.95rem;font-weight:900;">Location settings</h3>' +
    '<div style="font-weight:800;margin-top:.5rem;">' + h(s.locationName) + '</div>' +
    '<div style="font-size:.7rem;color:var(--silver);">' + Number(s.lat).toFixed(4) + ', ' + Number(s.lng).toFixed(4) + (s.locAcc && s.locAuto ? ' - accurate to about ' + s.locAcc + ' m' : '') + (s.locAt ? ' - set ' + new Date(s.locAt).toLocaleString() : '') + '</div>' +
    '<button id="cp-locate" style="' + BT + 'margin-top:.6rem;">Detect my location</button>' +
    '<div style="font-size:.74rem;margin-top:.5rem;">' + h(c.state.aladhanStatus || '') + '</div>' +
    '<details style="margin-top:.5rem;"><summary style="font-size:.76rem;font-weight:800;cursor:pointer;">Enter coordinates manually</summary><div style="display:grid;grid-template-columns:1fr 1fr auto;gap:.4rem;margin-top:.5rem;">' +
    '<input id="cp-lat" inputmode="decimal" placeholder="Latitude" style="' + inp + '"><input id="cp-lng" inputmode="decimal" placeholder="Longitude" style="' + inp + '"><button id="cp-save" style="' + BG + 'width:auto;">Save</button></div></details></div>';
  return '<div style="display:flex;flex-direction:column;gap:1.1rem;">' + loc + sunCard(Number(s.lat), Number(s.lng)) + '<div class="noor-glass-card" style="text-align:center;">' +
    '<h3 style="font-size:1rem;font-weight:900;margin-bottom:.1rem;">Qibla Compass</h3><div style="font-size:.72rem;color:var(--silver);margin-bottom:.6rem;">' + String(s.locationName).replace(/</g, '&lt;') + '</div>' +
    '<div style="perspective:900px;padding:.4rem 0 .2rem;"><div id="cp-tilt" style="transform-style:preserve-3d;transition:transform .12s linear;">' + svg() + '</div></div>' +
    '<div id="cp-status" style="font-size:.82rem;font-weight:800;margin:.7rem 0 .5rem;min-height:2.4em;">Tap Start Compass, then hold the phone flat.</div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem;margin-bottom:.7rem;"><div style="' + box + '"><div style="font-size:.64rem;color:var(--silver);">Qibla</div><div style="font-weight:900;">' + b.toFixed(1) + '&deg;</div></div>' +
    '<div style="' + box + '"><div style="font-size:.64rem;color:var(--silver);">Heading</div><div id="cp-heading" style="font-weight:900;">--</div></div>' +
    '<div style="' + box + '"><div style="font-size:.64rem;color:var(--silver);">To Kaaba</div><div style="font-weight:900;">' + d.toLocaleString() + ' km</div></div></div>' +
    '<div id="cp-decl" style="font-size:.7rem;color:var(--silver);margin-bottom:.5rem;">' + declText() + '</div><button id="cp-start" style="' + BT + '">Start Compass</button>' +
    offUI() + '<div style="margin-top:.8rem;text-align:left;"><div style="font-size:.7rem;color:var(--silver);margin-bottom:.3rem;">No compass sensor? Drag to test:</div><input id="cp-manual" type="range" min="0" max="359" value="0" style="width:100%;accent-color:var(--red);"></div>' +
    '<div style="font-size:.66rem;color:var(--silver);margin-top:.6rem;">For best accuracy set your location first, keep away from magnets and metal, and sweep the phone in a figure 8 to calibrate.</div></div></div>';
}

const OFFK = 'dn_cp_off';
function getOff() { const v = parseFloat(localStorage.getItem(OFFK)); return isNaN(v) ? 0 : v; }
function setOff(v) { try { localStorage.setItem(OFFK, String(Math.max(-60, Math.min(60, Math.round(v * 10) / 10)))); } catch {} }
const fmtOff = (v) => (v > 0 ? '+' : '') + v.toFixed(1) + '\u00b0';
function scr() { try { return (screen.orientation && screen.orientation.angle) || window.orientation || 0; } catch { return 0; } }
let sx = 0, sy = 0, have = false, lastEv = 0, absSeen = false, hiOn = false;

function offUI() {
  const BG = 'padding:.55rem .2rem;border:1px solid rgba(192,192,192,0.4);border-radius:.7rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:.74rem;cursor:pointer;';
  return '<div style="margin-top:.8rem;padding:.7rem;border-radius:.9rem;background:rgba(255,255,255,0.06);text-align:left;">' +
    '<div style="font-size:.76rem;font-weight:800;">Calibration offset: <span id="cp-off-val">' + fmtOff(getOff()) + '</span></div>' +
    '<div style="font-size:.66rem;color:var(--silver);margin:.2rem 0 .5rem;">Phone sensors point to magnetic north. Enter your local magnetic declination here (east is +, west is -), or nudge it until the needle matches a Qibla you know.</div>' +
    '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:.35rem;"><button data-cp-off="-5" style="' + BG + '">-5</button><button data-cp-off="-1" style="' + BG + '">-1</button><button data-cp-off="1" style="' + BG + '">+1</button><button data-cp-off="5" style="' + BG + '">+5</button><button data-cp-off="0" style="' + BG + '">Reset</button></div></div>';
}

function heading(alpha, beta, gamma) {
  const d = Math.PI / 180, z = alpha * d, x = beta * d, y = gamma * d;
  const cX = Math.cos(x), sX = Math.sin(x), cY = Math.cos(y), sY = Math.sin(y), cZ = Math.cos(z), sZ = Math.sin(z);
  let hx, hy;
  if (Math.abs(beta) <= 55) { hx = -cX * sZ; hy = cZ * cX; }
  else { hx = -cZ * sY - sZ * sX * cY; hy = -sZ * sY + cZ * sX * cY; }
  return (Math.atan2(hx, hy) / d + 360) % 360;
}
function feed(h) {
  const r = h * Math.PI / 180;
  if (!have) { sx = Math.cos(r); sy = Math.sin(r); have = true; }
  else {
    const cur = Math.atan2(sy, sx) * 180 / Math.PI;
    const diff = Math.abs(((h - cur + 540) % 360) - 180);
    const a = diff > 25 ? 0.6 : diff > 8 ? 0.3 : 0.1;
    sx += (Math.cos(r) - sx) * a; sy += (Math.sin(r) - sy) * a;
    const m = Math.hypot(sx, sy) || 1; sx /= m; sy /= m;
  }
  S.hd = (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360;
}

function paint() {
  const rs = document.getElementById('cp-rose'); if (!rs) return false;
  rs.setAttribute('transform', 'rotate(' + (-S.cur).toFixed(2) + ' 160 160)');
  const ang = ((S.bearing - S.cur + 540) % 360) - 180;
  document.getElementById('cp-needle').setAttribute('transform', 'rotate(' + ang.toFixed(2) + ' 160 160)');
  document.getElementById('cp-kicon').setAttribute('transform', 'rotate(' + (-ang).toFixed(2) + ' 160 50)');
  const tl = document.getElementById('cp-tilt'); if (tl) tl.style.transform = 'rotateX(' + S.tx.toFixed(1) + 'deg) rotateY(' + (-S.ty).toFixed(1) + 'deg)';
  if (S.hd != null) {
    const hdEl = document.getElementById('cp-heading'); if (hdEl) hdEl.textContent = Math.round(S.cur) + '\u00b0 ' + DIRS[Math.round(S.cur / 22.5) % 16];
    const a = Math.abs(ang);
    const face = hiOn ? a < 7 : a < 4;
    const tilted = S.nat ? S.nat.tilt > 25 : Math.abs(S.tx) > 10 || Math.abs(S.ty) > 10;
    const weak = S.nat && (S.nat.level < 2 || S.nat.accuracy > 20);
    const st = document.getElementById('cp-status'), ring = document.getElementById('cp-ring');
    if (ring) ring.setAttribute('stroke', face ? '#1fb868' : '#D4AF37');
    if (st) st.textContent = weak ? 'Low sensor accuracy. Move the phone in a figure 8, away from metal and magnets.' : tilted ? 'Hold the phone flat for an accurate reading.' : face ? '✅ QIBLA FOUND. You are facing the Qibla.' : 'Turn ' + (ang > 0 ? 'right ' : 'left ') + Math.round(a) + '\u00b0 until the Kaaba reaches the red marker.';
    if (face && !hiOn) { try { if ((window.__DNC || {}).qiblaVibrate === false) {} else if (window.__dnBuzz) window.__dnBuzz(); else if (navigator.vibrate) navigator.vibrate([250, 100, 250, 100, 400]); } catch {} }
    hiOn = face;
  }
  return true;
}
function loop() {
  if (S.hd != null) {
    const tgt = (S.hd + getOff() + (decl || 0) + scr() + 720) % 360;
    const d = ((tgt - S.cur + 540) % 360) - 180;
    S.cur = (S.cur + d * 0.25 + 360) % 360;
  }
  if (!paint()) { S.raf = 0; return; }
  S.raf = requestAnimationFrame(loop);
}
export function mount(settings) {
  if (settings) S.bearing = qiblaBearing(settings.lat, settings.lng);
  if (!S.raf) S.raf = requestAnimationFrame(loop);
}
function onOri(e) {
  const now = performance.now(); if (now - lastEv < 33) return; lastEv = now;
  if (e.type === 'deviceorientationabsolute') absSeen = true;
  if (e.beta != null) { S.tx = Math.max(-40, Math.min(40, e.beta)) * 0.4; S.ty = Math.max(-40, Math.min(40, e.gamma || 0)) * 0.4; }
  if (S.manual || S.nat) return;
  let h = null;
  if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) h = e.webkitCompassHeading;
  else if (e.alpha != null && (e.type === 'deviceorientationabsolute' || (e.absolute && !absSeen))) h = heading(e.alpha, e.beta || 0, e.gamma || 0);
  if (h != null && !isNaN(h)) { S.got = true; feed(h); }
}
export async function start() {
  const st = (m) => { const e = document.getElementById('cp-status'); if (e) e.textContent = m; };
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const r = await DeviceOrientationEvent.requestPermission();
      if (r !== 'granted') { st('Motion permission denied. Allow it in the browser settings.'); return; }
    }
  } catch {}
  S.manual = false;
  if (!S.on) { S.on = true; window.addEventListener('deviceorientationabsolute', onOri, true); window.addEventListener('deviceorientation', onOri, true); }
  st('Calibrating. Hold the phone flat and sweep it in a figure 8.');
  setTimeout(() => { if (!S.got) st('No compass data. Use a phone with a compass sensor and allow Motion sensors, or drag the slider below.'); }, 3500);
}
export function stop() {
  if (S.on) { window.removeEventListener('deviceorientationabsolute', onOri, true); window.removeEventListener('deviceorientation', onOri, true); S.on = false; }
  if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  have = false; S.hd = null; S.got = false;
}
document.addEventListener('click', (e) => {
  if (e.target.closest && e.target.closest('#cp-start')) { start(); return; }
  const o = e.target.closest && e.target.closest('[data-cp-off]');
  if (o) { const a = parseFloat(o.dataset.cpOff); setOff(a === 0 ? 0 : getOff() + a); const el = document.getElementById('cp-off-val'); if (el) el.textContent = fmtOff(getOff()); }
});
document.addEventListener('input', (e) => { if (e.target && e.target.id === 'cp-manual') { S.manual = true; S.got = true; S.hd = Number(e.target.value); } });

// dn-v29: sun check and location detail
