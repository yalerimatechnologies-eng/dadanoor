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
  return '<svg viewBox="0 0 320 332" style="width:min(88vw,360px);height:auto;display:block;margin:0 auto;overflow:visible">' +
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
export function renderCompass(c) {
  const s = c.state.settings, b = qiblaBearing(s.lat, s.lng), d = Math.round(dist(s.lat, s.lng));
  S.bearing = b;
  const box = 'padding:.6rem;border-radius:.9rem;background:rgba(255,255,255,0.06);';
  const BT = 'width:100%;padding:.75rem;border:none;border-radius:.85rem;background:var(--red);color:#fff;font-weight:800;font-size:.8rem;cursor:pointer;';
  const BG = 'width:100%;padding:.75rem;border:1px solid rgba(192,192,192,0.4);border-radius:.85rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:.8rem;cursor:pointer;';
  return '<div style="display:flex;flex-direction:column;gap:1.1rem;"><div class="noor-glass-card" style="text-align:center;">' +
    '<h3 style="font-size:1rem;font-weight:900;margin-bottom:.1rem;">Qibla Compass</h3><div style="font-size:.72rem;color:var(--silver);margin-bottom:.6rem;">' + String(s.locationName).replace(/</g, '&lt;') + '</div>' +
    '<div style="perspective:900px;padding:.4rem 0 .2rem;"><div id="cp-tilt" style="transform-style:preserve-3d;transition:transform .12s linear;">' + svg() + '</div></div>' +
    '<div id="cp-status" style="font-size:.82rem;font-weight:800;margin:.7rem 0 .5rem;min-height:2.4em;">Tap Start Compass, then hold the phone flat.</div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem;margin-bottom:.7rem;"><div style="' + box + '"><div style="font-size:.64rem;color:var(--silver);">Qibla</div><div style="font-weight:900;">' + b.toFixed(1) + '&deg;</div></div>' +
    '<div style="' + box + '"><div style="font-size:.64rem;color:var(--silver);">Heading</div><div id="cp-heading" style="font-weight:900;">--</div></div>' +
    '<div style="' + box + '"><div style="font-size:.64rem;color:var(--silver);">To Kaaba</div><div style="font-weight:900;">' + d.toLocaleString() + ' km</div></div></div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.5rem;"><button id="cp-start" style="' + BT + '">Start Compass</button><button id="cp-locate" style="' + BG + '">Detect location</button></div>' +
    '<div style="margin-top:.8rem;text-align:left;"><div style="font-size:.7rem;color:var(--silver);margin-bottom:.3rem;">No compass sensor? Drag to test:</div><input id="cp-manual" type="range" min="0" max="359" value="0" style="width:100%;accent-color:var(--red);"></div>' +
    '<div style="font-size:.66rem;color:var(--silver);margin-top:.6rem;">For best accuracy set your location first, keep away from magnets and metal, and sweep the phone in a figure 8 to calibrate.</div></div></div>';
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
    const face = Math.abs(ang) < 4, st = document.getElementById('cp-status'), ring = document.getElementById('cp-ring');
    if (ring) ring.setAttribute('stroke', face ? '#1fb868' : '#D4AF37');
    if (st) st.textContent = face ? 'You are facing the Qibla.' : 'Turn ' + (ang > 0 ? 'right ' : 'left ') + Math.round(Math.abs(ang)) + '\u00b0 until the Kaaba reaches the red marker.';
    if (face && !S.face) { try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch {} }
    S.face = face;
  }
  return true;
}
function loop() {
  if (S.hd != null) { const d = ((S.hd - S.cur + 540) % 360) - 180; S.cur = (S.cur + d * 0.18 + 360) % 360; }
  if (!paint()) { S.raf = 0; return; }
  S.raf = requestAnimationFrame(loop);
}
export function mount(settings) {
  if (settings) S.bearing = qiblaBearing(settings.lat, settings.lng);
  if (!S.raf) S.raf = requestAnimationFrame(loop);
}
function onOri(e) {
  if (e.beta != null) { S.tx = Math.max(-40, Math.min(40, e.beta)) * 0.4; S.ty = Math.max(-40, Math.min(40, e.gamma || 0)) * 0.4; }
  if (S.manual) return;
  let h = null;
  if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
  else if (e.alpha != null && (e.absolute || e.type === 'deviceorientationabsolute')) h = tiltHeading(e.alpha, e.beta || 0, e.gamma || 0);
  if (h != null && !isNaN(h)) { S.got = true; S.hd = h; }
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
document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#cp-start')) start(); });
document.addEventListener('input', (e) => { if (e.target && e.target.id === 'cp-manual') { S.manual = true; S.got = true; S.hd = Number(e.target.value); } });
