let swReg = null;
let wakeLock = null;
const ICON = './public/dadanoor.png';

export const NOTIF_DEFAULTS = {
  prayerAlert: true,
  persistent: true,
  sticky: true,
  vibrate: true,
  forceGate: true,
  cardImage: true,
  tone: 'chime',
  preMins: [10],
  perPrayer: { fajr: true, sunrise: true, dhuhr: true, asr: true, maghrib: true, isha: true },
  titleTpl: '{prayer} prayer time',
  bodyTpl: 'It is time for {prayer} ({time}) in {location}.',
  preTitleTpl: '{minutes} min to {prayer}',
  preBodyTpl: '{prayer} at {time} in {location}. Time to prepare for wudu.'
};

export function notifCfg(settings) {
  const n = (settings && settings.notif) || {};
  let pre = NOTIF_DEFAULTS.preMins;
  if (Array.isArray(n.preMins)) pre = n.preMins;
  else if (settings && settings.preReminderMin === 0) pre = [];
  else if (settings && settings.preReminderMin) pre = [settings.preReminderMin];
  return { ...NOTIF_DEFAULTS, ...n, perPrayer: { ...NOTIF_DEFAULTS.perPrayer, ...(n.perPrayer || {}) }, preMins: pre };
}

let CFG = notifCfg(null);
let lastFlag = null;
function writeFlag(on) {
  if (lastFlag === on || !('caches' in window)) return;
  lastFlag = on;
  caches.open('dn-flags').then(c => c.put(location.origin + '/dn-flag-persistent', new Response(on ? '1' : '0'))).catch(() => {});
}
export function setNotifConfig(settings) {
  CFG = notifCfg(settings);
  writeFlag(CFG.persistent);
  return CFG;
}
export function fillTpl(tpl, v) {
  return String(tpl || '').replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
}
export function notifState() {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}
export async function requestNotifPermission() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'default') { try { await Notification.requestPermission(); } catch {} }
  return Notification.permission;
}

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
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch {}
  requestWake();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') requestWake(); });
  try { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx) { const c = new Ctx(); await c.resume(); } } catch {}
}

async function getReg() {
  if (swReg) return swReg;
  try {
    if ('serviceWorker' in navigator) {
      swReg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register('./sw.js'));
    }
  } catch {}
  return swReg;
}

async function show(title, opts) {
  try {
    if (notifState() !== 'granted') return false;
    try {
      if (CFG.cardImage !== false && window.__dnCard && !opts.image && !(opts.data && opts.data.type === 'prayer')) {
        const im = await window.__dnCard(title, opts.body || '', (opts.data && opts.data.type) || 'status');
        if (im) opts = { ...opts, image: im };
      }
    } catch {}
    const reg = await getReg();
    if (reg) { await reg.showNotification(title, opts); return true; }
    const o = { ...opts }; delete o.actions;
    new Notification(title, o);
    return true;
  } catch { return false; }
}

export function notifyPrayer(title, body) {
  return show(title, {
    body, icon: ICON, badge: ICON,
    tag: 'dn-prayer-' + Date.now(),
    renotify: true,
    requireInteraction: CFG.sticky !== false,
    vibrate: CFG.vibrate !== false ? [600, 300, 600, 300, 900] : undefined,
    timestamp: Date.now(),
    data: { type: 'prayer' },
    actions: [{ action: 'open', title: 'Open App' }, { action: 'stop', title: 'Stop Adhan' }]
  });
}

export function notifyReminder(title, body) {
  return show(title, {
    body, icon: ICON, badge: ICON,
    tag: 'dn-rem-' + Date.now(),
    renotify: true,
    requireInteraction: false,
    vibrate: CFG.vibrate !== false ? [300, 150, 300] : undefined,
    timestamp: Date.now(),
    data: { type: 'reminder' },
    actions: [{ action: 'open', title: 'Open App' }]
  });
}

export function notifyStatus(text) {
  if (CFG.persistent === false) return Promise.resolve(false);
  return show('DADA NOOR  |  Prayer Times', {
    body: text, icon: ICON, badge: ICON,
    tag: 'dn-status', silent: true, requireInteraction: true,
    data: { type: 'status' }
  });
}

export async function clearStatusNotification() {
  try {
    const reg = await getReg();
    if (!reg) return;
    const list = await reg.getNotifications({ tag: 'dn-status' });
    list.forEach(n => n.close());
  } catch {}
}

export function notifyStatusRich(title, body) {
  if (CFG.persistent === false) return Promise.resolve(false);
  return show(title, {
    body, icon: ICON, badge: ICON,
    tag: 'dn-status', silent: true, requireInteraction: true,
    data: { type: 'status' }
  });
}
