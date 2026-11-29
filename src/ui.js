import { ico } from './icons2.js';
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function confirmCard({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', danger = false }) {
  return new Promise(res => {
    document.getElementById('dn-confirm')?.remove();
    const d = document.createElement('div');
    d.id = 'dn-confirm'; d.className = 'dn-modal'; d.setAttribute('role', 'dialog');
    d.innerHTML = '<div class="dn-modal-card"><div class="dn-ic ' + (danger ? 'dgr' : '') + '">' + ico(danger ? 'trash' : 'shield', 28) + '</div>' +
      '<div class="dn-mt">' + esc(title) + '</div><div class="dn-ms">' + esc(message || '') + '</div>' +
      '<div class="dn-row"><button class="dn-b ghost" data-v="0">' + esc(cancelText) + '</button><button class="dn-b ' + (danger ? 'dgr' : 'pri') + '" data-v="1">' + esc(confirmText) + '</button></div></div>';
    document.body.appendChild(d);
    const done = (v) => { d.remove(); res(v); };
    d.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) done(b.dataset.v === '1'); else if (e.target === d) done(false); });
  });
}

export function toast(msg) {
  document.getElementById('dn-toast')?.remove();
  const d = document.createElement('div');
  d.id = 'dn-toast'; d.className = 'dn-toast';
  d.innerHTML = ico('check', 16) + '<span>' + esc(msg) + '</span>';
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2400);
}

export function showGate({ perm, onAllow, onSkip }) {
  let d = document.getElementById('dn-gate');
  if (d && d.dataset.perm === perm) return;
  if (d) d.remove();
  d = document.createElement('div');
  d.id = 'dn-gate'; d.className = 'dn-modal'; d.dataset.perm = perm;
  d.style.cssText = 'background:rgba(5,5,8,.92);z-index:100004;';
  const denied = perm === 'denied';
  d.innerHTML = '<div class="dn-modal-card" style="max-width:420px"><div class="dn-ic">' + ico('bell', 30) + '</div>' +
    '<div class="dn-mt">Turn on notifications</div>' +
    '<div class="dn-ms">DADA NOOR needs notifications to ring the Adhan, remind you before every prayer and keep your prayer card in the notification bar.</div>' +
    (denied ? '<div class="dn-steps"><b>Notifications are blocked for this address.</b><br>1. Tap the lock icon beside the web address.<br>2. Tap Permissions, then Notifications, then Allow.<br>3. Installed app: hold the app icon, tap App info, then Notifications, and switch on.<br>4. Come back here and tap the button below.</div>' : '') +
    '<div class="dn-row" style="grid-template-columns:1fr"><button class="dn-b pri" id="dn-gate-allow">' + (denied ? 'I turned it on, check again' : 'Allow notifications') + '</button>' +
    (denied ? '<button class="dn-b ghost" id="dn-gate-skip">Continue for now</button>' : '') + '</div>' +
    '<div class="dn-ms" style="font-size:.72rem;margin-top:12px;">You can turn this requirement off later in Settings, Notification Center.</div></div>';
  document.body.appendChild(d);
  d.querySelector('#dn-gate-allow').onclick = () => onAllow();
  const sk = d.querySelector('#dn-gate-skip'); if (sk) sk.onclick = () => onSkip();
}

const T = {
  chime: { n: 'Soft Chime', notes: [[988, 0], [1319, 0.22], [1568, 0.44]], type: 'sine', dur: 1.2 },
  bell: { n: 'Temple Bell', notes: [[523, 0]], type: 'bell' },
  crystal: { n: 'Crystal', notes: [[1760, 0], [2093, 0.12], [2637, 0.24], [3136, 0.36]], type: 'sine', dur: 0.5 },
  gentle: { n: 'Gentle Wave', notes: [[440, 0], [554, 0.5], [659, 1]], type: 'triangle', dur: 1.6 },
  minaret: { n: 'Minaret Call', notes: [[392, 0], [523, 0.35], [392, 0.7], [587, 1.05]], type: 'sine', dur: 0.7 }
};
export const TONES = Object.entries(T).map(([id, v]) => [id, v.n]);
let ac = null;
export function playTone(id) {
  try {
    const t = T[id] || T.chime;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = ac || new C(); if (ac.state === 'suspended') ac.resume();
    const now = ac.currentTime + 0.02;
    t.notes.forEach(([f, st]) => {
      const parts = t.type === 'bell' ? [[1, 0.5], [2.76, 0.25], [5.4, 0.12]] : [[1, 0.6]];
      parts.forEach(([m, g]) => {
        const o = ac.createOscillator(), gn = ac.createGain();
        o.type = t.type === 'bell' ? 'sine' : t.type; o.frequency.value = f * m;
        const dur = t.type === 'bell' ? 2.6 : (t.dur || 1);
        gn.gain.setValueAtTime(0.0001, now + st);
        gn.gain.exponentialRampToValueAtTime(g * 0.5, now + st + 0.02);
        gn.gain.exponentialRampToValueAtTime(0.0001, now + st + dur);
        o.connect(gn); gn.connect(ac.destination); o.start(now + st); o.stop(now + st + dur + 0.05);
      });
    });
  } catch {}
}
export function renderTonePanel(cfg) {
  const cur = cfg.tone || 'chime';
  const B = 'padding:0.5rem 0.8rem;border:1px solid rgba(192,192,192,0.4);border-radius:0.7rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:0.74rem;cursor:pointer;';
  const R = 'padding:0.5rem 0.8rem;border:none;border-radius:0.7rem;background:var(--red);color:#fff;font-weight:800;font-size:0.74rem;cursor:pointer;';
  return '<div class="noor-glass-card"><h3 style="font-size:1rem;font-weight:900;display:flex;align-items:center;gap:.5rem;margin-bottom:.2rem;">' + ico('volume', 20) + ' Reminder Sounds</h3>' +
    '<div style="font-size:.72rem;color:var(--silver);margin-bottom:.7rem;">Plays while a reminder card is open. Works offline.</div>' +
    TONES.map(([id, n]) => '<div style="display:flex;justify-content:space-between;align-items:center;padding:.6rem .8rem;border-radius:.9rem;margin-bottom:.4rem;background:rgba(255,255,255,0.05);border:1px solid ' + (cur === id ? 'var(--red)' : 'rgba(192,192,192,0.22)') + ';"><span style="font-size:.85rem;font-weight:800;">' + n + '</span><span style="display:flex;gap:.4rem;"><button data-tone-play="' + id + '" style="' + B + '">' + ico('play', 13) + '</button><button data-tone-pick="' + id + '" style="' + (cur === id ? R : B) + '">' + (cur === id ? 'Selected' : 'Select') + '</button></span></div>').join('') + '</div>';
}
