let swReg = null;
let wakeLock = null;

async function requestWake() {
  try {
    if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
  } catch {}
}

export async function setupDeviceAccess() {
  try {
    if (!document.querySelector('link[rel="manifest"]')) {
      const l = document.createElement('link');
      l.rel = 'manifest';
      l.href = './manifest.json';
      document.head.appendChild(l);
    }
  } catch {}
  try {
    if ('serviceWorker' in navigator) swReg = await navigator.serviceWorker.register('./sw.js');
  } catch {}
  try {
    if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
  } catch {}
  try { if (navigator.storage?.persist) navigator.storage.persist(); } catch {}
  requestWake();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') requestWake();
  });
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) { const c = new Ctx(); await c.resume(); }
  } catch {}
}

async function show(title, opts) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const reg = swReg || (navigator.serviceWorker ? await navigator.serviceWorker.getRegistration() : null);
    if (reg) await reg.showNotification(title, opts);
    else new Notification(title, opts);
  } catch {}
}

export function notifyPrayer(title, body) {
  return show(title, {
    body,
    icon: './public/dadanoor.png',
    badge: './public/dadanoor.png',
    tag: 'dn-' + Date.now(),
    requireInteraction: true,
    vibrate: [400, 150, 400, 150, 400]
  });
}

export function notifyStatus(text) {
  return show('DADA NOOR', {
    body: text,
    icon: './public/dadanoor.png',
    badge: './public/dadanoor.png',
    tag: 'dn-status',
    silent: true,
    requireInteraction: true
  });
}
