const DB_NAME = 'DadaNoorEnterpriseDB';
const DB_VERSION = 5;

export const SUPER_ADMIN_EMAIL = 'dadanoor@admin.com';
export const DEFAULT_SUPABASE_URL = 'https://tvexvggljiccakrtwsxi.supabase.co';
export const DEFAULT_SUPABASE_KEY = 'sb_publishable_W6SiXvNxQNU4aaGK-uAtow_0VJ6aFVg';

const DEFAULT_REMINDERS = {
  fajr: [{ id: 'r-fajr-1', minutesBefore: 15, label: 'Sahur / Prep Reminder', enabled: true, sound: 'mecca' }],
  sunrise: [],
  dhuhr: [{ id: 'r-dhuhr-1', minutesBefore: 10, label: 'Wudu & Mosque Prep', enabled: true, sound: 'beep' }],
  asr: [{ id: 'r-asr-1', minutesBefore: 10, label: 'Asr Preparation', enabled: true, sound: 'beep' }],
  maghrib: [{ id: 'r-maghrib-1', minutesBefore: 10, label: 'Iftar / Maghrib Prep', enabled: true, sound: 'medina' }],
  isha: [{ id: 'r-isha-1', minutesBefore: 15, label: 'Isha & Witr Prep', enabled: true, sound: 'mecca' }]
};

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('profiles')) db.createObjectStore('profiles', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getStoredData() {
  const db = await openDB();
  return new Promise((resolve) => {
    const tx = db.transaction(['profiles', 'settings'], 'readonly');
    const profReq = tx.objectStore('profiles').getAll();
    const setReq = tx.objectStore('settings').get('global');

    tx.oncomplete = async () => {
      let profiles = profReq.result || [];
      let settings = setReq.result || {};

      settings = {
        id: 'global',
        activeProfileId: settings.activeProfileId || '',
        lang: settings.lang || 'en',
        locationName: settings.locationName || 'Mecca, Saudi Arabia',
        lat: settings.lat ?? 21.4225,
        lng: settings.lng ?? 39.8262,
        method: settings.method || 'UmmAlQura',
        asrMethod: settings.asrMethod || 'Shafi',
        hijriOffset: settings.hijriOffset ?? 0,
        adjustments: settings.adjustments || { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
        alarms: settings.alarms || { fajr: true, sunrise: false, dhuhr: true, asr: true, maghrib: true, isha: true },
        advanceReminders: settings.advanceReminders || DEFAULT_REMINDERS,
        selectedSound: settings.selectedSound || 'mecca',
        alarmVolume: settings.alarmVolume ?? 0.85,
        worshipState: settings.worshipState || {
          mondayThursday: true, ayyamulBidh: true, shawwal: false,
          arafah: true, ashura: true, ramadan: true,
          sahurTimeOffset: 45, iftarReminder: true,
          duhaReminder: true, tahajjudReminder: true, witrReminder: true,
          morningAdhkar: true, eveningAdhkar: true, sleepAdhkar: true, kahfFriday: true
        },
        supabaseUrl: settings.supabaseUrl || DEFAULT_SUPABASE_URL,
        supabaseKey: settings.supabaseKey || DEFAULT_SUPABASE_KEY
      };
      await saveSettings(settings);

      let superAdmin = profiles.find(p => p.email?.toLowerCase() === SUPER_ADMIN_EMAIL);
      if (!superAdmin) {
        superAdmin = {
          id: 'super-admin-root',
          name: 'DADA NOOR Super Administrator',
          email: SUPER_ADMIN_EMAIL,
          pin: '1111',
          role: 'superadmin',
          synced: true,
          createdAt: Date.now()
        };
        await saveProfileLocal(superAdmin);
        profiles.push(superAdmin);
      }

      syncProfileToSupabase(superAdmin, settings).catch(() => {});
      resolve({ profiles, settings });
    };
  });
}

export async function saveProfileLocal(profile) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('profiles', 'readwrite');
    tx.objectStore('profiles').put(profile);
    tx.oncomplete = () => resolve(profile);
    tx.onerror = () => reject(tx.error);
  });
}

export async function registerClientProfile({ name, email, pin }, settings) {
  const cleanEmail = (email || `${name.toLowerCase().replace(/\s+/g, '.')}@dadanoor.org`).trim().toLowerCase();
  const role = cleanEmail === SUPER_ADMIN_EMAIL ? 'superadmin' : 'client';
  const profile = {
    id: 'client-' + Date.now(),
    name: name.trim(),
    email: cleanEmail,
    pin: pin.trim(),
    role,
    synced: false,
    createdAt: Date.now()
  };
  await saveProfileLocal(profile);
  await syncProfileToSupabase(profile, settings);
  return profile;
}

export async function deleteProfileLocal(id) {
  const db = await openDB();
  return new Promise((resolve) => {
    const tx = db.transaction('profiles', 'readwrite');
    tx.objectStore('profiles').delete(id);
    tx.oncomplete = () => resolve(true);
  });
}

export async function saveSettings(settings) {
  const db = await openDB();
  return new Promise((resolve) => {
    const tx = db.transaction('settings', 'readwrite');
    tx.objectStore('settings').put(settings);
    tx.oncomplete = () => resolve(settings);
  });
}

export async function syncProfileToSupabase(profile, settings) {
  const sbUrl = (settings?.supabaseUrl || DEFAULT_SUPABASE_URL).replace(/\/$/, '');
  const sbKey = settings?.supabaseKey || DEFAULT_SUPABASE_KEY;
  if (!navigator.onLine) return { ok: false, reason: 'Offline' };

  try {
    const authRes = await fetch(`${sbUrl}/auth/v1/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': sbKey },
      body: JSON.stringify({
        email: profile.email,
        password: `DadaNoorPin#${profile.pin}`,
        data: { id: profile.id, name: profile.name, role: profile.role, pin: profile.pin }
      })
    });

    if (authRes.ok || authRes.status === 400 || authRes.status === 422) {
      profile.synced = true;
      await saveProfileLocal(profile);
      return { ok: true };
    }
    return { ok: false, reason: `HTTP ${authRes.status}` };
  } catch (e) {
    return { ok: false, reason: e.message };
  }
}
