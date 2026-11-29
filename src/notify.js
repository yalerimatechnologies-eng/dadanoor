let swReg = null;
let wakeLock = null;
const ICON = './public/dadanoor.png';

async function requestWake() {
  try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch {}
}

export async function setupDeviceAccess() {
  try {
    if (!document.querySelector('link[rel="manifest"]')) {
      const l = document.createElement('link');
      l.rel = 'manifest'; l.href = './manifest.json';
      document.head.appendChild(l);
    }
  } catch {}
  try { if ('serviceWorker' in navigator) swReg = await navigator.serviceWorker.register('./sw.js'); } catch {}
  try { if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); } catch {}
  try { if (navigator.storage?.persist) navigator.storage.persist(); } catch {}
  requestWake();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') requestWake(); });
  try { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx) { const c = new Ctx(); await c.resume(); } } catch {}
}

async function show(title, opts) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const reg = swReg || (navigator.serviceWorker ? await navigator.serviceWorker.getRegistration() : null);
    if (reg) { await reg.showNotification(title, opts); return; }
    const o = { ...opts }; delete o.actions;
    new Notification(title, o);
  } catch {}
}

export function notifyPrayer(title, body) {
  return show('🕌 ' + title, {
    body: body + '\n✨ May Allah accept your prayers',
    icon: ICON, badge: ICON,
    tag: 'dn-' + Date.now(),
    renotify: true,
    requireInteraction: true,
    vibrate: [600, 300, 600, 300, 900],
    actions: [{ action: 'open', title: '📖 Open App' }, { action: 'stop', title: '🔇 Stop Adhan' }]
  });
}

export function notifyReminder(title, body) {
  return show('⏰ ' + title, {
    body,
    icon: ICON, badge: ICON,
    tag: 'dn-rem-' + Date.now(),
    renotify: true,
    vibrate: [300, 150, 300],
    actions: [{ action: 'open', title: '📖 Open App' }]
  });
}

export function notifyStatus(text) {
  return show('🕌 DADA NOOR • Prayer Times', {
    body: text,
    icon: ICON, badge: ICON,
    tag: 'dn-status',
    silent: true,
    requireInteraction: true
  });
}
