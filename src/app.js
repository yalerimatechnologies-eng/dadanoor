import { notifCfg, setNotifConfig, NOTIF_DEFAULTS, notifState, requestNotifPermission, clearStatusNotification, fillTpl } from './notify.js';
import { cloudCfg, saveCloudCfg, cloudCheck, cloudGetSettings, cloudPutSettings, cloudPutProfiles, cloudCountProfiles } from './cloud.js';
import { dnIcon } from './icons.js';
import './install.js';
import { setupDeviceAccess, notifyPrayer, notifyStatus, notifyReminder } from './notify.js';
import { computePrayers, formatHijri } from './prayerEngine.js';
import {
  getStoredData, registerClientProfile, deleteProfileLocal,
  saveSettings, SUPER_ADMIN_EMAIL
} from './db.js';
import { translations, icon } from './i18n.js';
import { playLoudRealAdhan, stopAdhanPlayback, evaluateAlarms, fetchLiveAlAdhanTimings, REAL_ADHAN_LIBRARY } from './soundAndSync.js';
import { renderPrayersTab, renderWorshipTab, renderSoundTab, renderSettingsAndAdminTab } from './dashboardViews.js';

let state = {
  profiles: [],
  settings: null,
  portalMode: 'client',
  clientTab: 'login',
  dashTab: 'prayers',
  selectedPrayerForRem: 'fajr',
  isAuthenticated: false,
  activeUser: null,
  errorMsg: '',
  aladhanStatus: 'Offline engine • works worldwide',
  activeAlertBanner: null,
  liveAdhanPlaying: null,
  now: new Date()
};

function t(key) {
  const lang = state.settings?.lang || 'en';
  return translations[lang]?.[key] || translations.en[key] || key;
}

const fmt = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

export async function initApp() {
  const data = await getStoredData();
  state.profiles = applyOverrides(data.profiles);
  state.settings = data.settings;
  const clients = state.profiles.filter(p => p.role === 'client');
  state.clientTab = clients.length > 0 ? 'login' : 'register';
  applyDocumentTheme();
  render();

  // Automatic Background Live AlAdhan Sync
  fetchLiveAlAdhanTimings(state.settings.lat, state.settings.lng).then(live => {
    if (live?.timings) {
      state.aladhanStatus = `Live Verified (Fajr ${live.timings.Fajr}, Maghrib ${live.timings.Maghrib})`;
      render();
    }
  }).catch(() => {});

  setInterval(() => {
    state.now = new Date();
    if (!state.settings) return;
    const schedule = computePrayers(state.settings.lat, state.settings.lng, state.now, state.settings.method, state.settings.asrMethod, state.settings.adjustments);

    evaluateAlarms(schedule, state.settings, state.now, (alarmInfo) => {
      state.activeAlertBanner = alarmInfo;
      dnPrayerNotify(alarmInfo);
      state.liveAdhanPlaying = alarmInfo.sound;
      playLoudRealAdhan(alarmInfo.sound, state.settings.alarmVolume || 1.6, null, () => {
        state.liveAdhanPlaying = null;
        render();
      });
      render();
    });

    const clockEl = document.getElementById('live-clock');
    const cdEl = document.getElementById('live-countdown');
    if (clockEl) clockEl.textContent = state.now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true, second: '2-digit' });
    if (cdEl) {
      const diffSec = Math.max(0, Math.floor((schedule.nextPrayerTime.getTime() - state.now.getTime()) / 1000));
      const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
      const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
      const secs = String(diffSec % 60).padStart(2, '0');
      cdEl.textContent = `-${hrs}:${mins}:${secs}`;
    }
  }, 1000);
}

function applyDocumentTheme() {
  const lang = state.settings?.lang || 'en';
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = lang;
  const isGoldMode = (!state.isAuthenticated && state.portalMode === 'superadmin') ||
                     (state.isAuthenticated && state.activeUser?.role === 'superadmin');
  document.body.classList.toggle('admin-mode', Boolean(isGoldMode));
}

function render() {
  applyDocumentTheme();
  const root = document.getElementById('app');
  root.innerHTML = state.isAuthenticated ? renderDashboardView() : renderAuthPortal();
  bindEvents();
}

function renderAuthPortal() {
  const isSuper = state.portalMode === 'superadmin';
  const lang = state.settings?.lang || 'en';
  const clientProfiles = state.profiles.filter(p => p.role === 'client');

  return `
    <div class="shell login-wrap">
      <div class="${isSuper ? 'admin-glass-card' : 'noor-glass-card'}" style="width:100%;max-width:445px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
          <div style="display:flex;gap:0.35rem;">
            <button class="portal-switch-btn" data-mode="client" style="padding:0.35rem 0.7rem;border-radius:0.65rem;border:1px solid rgba(192,192,192,0.35);font-size:0.7rem;font-weight:800;cursor:pointer;background:${!isSuper?'var(--red)':'rgba(255,255,255,0.06)'};color:#fff;">
              ${icon('user',13)} ${t('clientPortal')}
            </button>
            <button class="portal-switch-btn" data-mode="superadmin" style="padding:0.35rem 0.7rem;border-radius:0.65rem;border:1px solid var(--gold);font-size:0.7rem;font-weight:800;cursor:pointer;background:${isSuper?'linear-gradient(135deg,var(--gold),var(--red))':'rgba(212,175,55,0.12)'};color:#fff;">
              ${icon('crown',13)} ${t('adminPortal')}
            </button>
          </div>
          <div style="display:flex;gap:0.25rem;">
            ${['en','ar','ha'].map(l => `
              <button class="lang-btn" data-lang="${l}" style="padding:0.25rem 0.5rem;border-radius:0.45rem;border:1px solid rgba(192,192,192,0.3);font-size:0.68rem;font-weight:800;cursor:pointer;background:${lang===l?'var(--red)':'transparent'};color:#fff;">
                ${l.toUpperCase()}
              </button>
            `).join('')}
          </div>
        </div>

        <div style="text-align:center;margin-bottom:1.2rem;">
          <div class="logo-halo ${isSuper ? 'gold' : ''}">
            <img src="./public/dadanoor.png" alt="DADA NOOR" onerror="this.style.display='none'" />
          </div>
          <div style="font-size:0.8rem;color:${isSuper?'var(--gold-bright)':'var(--silver)'};font-weight:700;letter-spacing:1.2px;">${t('brandAr')}</div>
          <h1 style="font-size:1.75rem;font-weight:900;">${t('brand')}</h1>
          <p style="font-size:0.75rem;color:var(--silver);">${isSuper ? t('adminLoginTitle') : t('tagline')}</p>
        </div>

        ${isSuper ? `
          <form id="superadmin-login-form" style="display:flex;flex-direction:column;gap:0.85rem;">
            <div>
              <label style="font-size:0.72rem;color:var(--gold-bright);display:block;margin-bottom:0.3rem;">Super Administrator Email</label>
              <input type="email" id="admin-email" value="${SUPER_ADMIN_EMAIL}" readonly class="glass-input gold-input" style="color:var(--gold-bright);font-weight:800;" />
            </div>
            <div>
              <label style="font-size:0.72rem;color:var(--silver);display:block;margin-bottom:0.3rem;">Super Admin Security PIN (Default: 1111)</label>
              <input type="password" id="admin-pin" maxlength="4" inputmode="numeric" placeholder="••••" class="glass-input gold-input" style="text-align:center;letter-spacing:8px;font-size:1.1rem;font-weight:900;" required />
            </div>
            ${state.errorMsg ? `<div style="color:var(--red);font-size:0.75rem;font-weight:700;text-align:center;">${state.errorMsg}</div>` : ''}
            <button type="submit" class="btn-gold">${icon('crown',16)} ${t('adminLoginBtn')}</button>
          </form>
        ` : `
          <div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.35rem;background:rgba(255,255,255,0.06);padding:0.3rem;border-radius:0.9rem;margin-bottom:1rem;">
              <button type="button" class="client-tab-btn" data-tab="login" style="padding:0.5rem;border:none;border-radius:0.65rem;font-size:0.76rem;font-weight:800;cursor:pointer;background:${state.clientTab==='login'?'var(--red)':'transparent'};color:#fff;">${t('loginTab')}</button>
              <button type="button" class="client-tab-btn" data-tab="register" style="padding:0.5rem;border:none;border-radius:0.65rem;font-size:0.76rem;font-weight:800;cursor:pointer;background:${state.clientTab==='register'?'var(--red)':'transparent'};color:#fff;">${t('registerTab')}</button>
            </div>

            ${state.clientTab === 'login' && clientProfiles.length > 0 ? `
              <form id="client-login-form" style="display:flex;flex-direction:column;gap:0.85rem;">
                <div>
                  <label style="font-size:0.72rem;color:var(--silver);display:block;margin-bottom:0.3rem;">${t('selectProfile')}</label>
                  <select id="client-prof-select" class="glass-input" style="background:#111;">
                    ${clientProfiles.map(p => `<option value="${p.id}">${p.name} (${p.email})</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label style="font-size:0.72rem;color:var(--silver);display:block;margin-bottom:0.3rem;">${t('enterPin')}</label>
                  <input type="password" id="client-login-pin" maxlength="4" inputmode="numeric" placeholder="••••" class="glass-input" style="text-align:center;letter-spacing:8px;font-size:1.1rem;font-weight:800;" required />
                </div>
                ${state.errorMsg ? `<div style="color:var(--red);font-size:0.75rem;font-weight:700;text-align:center;">${state.errorMsg}</div>` : ''}
                <button type="submit" class="btn-electric">${icon('shield',16)} ${t('loginBtn')}</button>
              </form>
            ` : `
              <form id="client-reg-form" style="display:flex;flex-direction:column;gap:0.8rem;">
                <input type="text" id="reg-name" placeholder="${t('fullName')} (Client)" class="glass-input" required />
                <input type="email" id="reg-email" placeholder="${t('email')} (e.g. believer@mail.com)" class="glass-input" required />
                <input type="password" id="reg-pin" maxlength="4" inputmode="numeric" placeholder="Set 4-Digit PIN (••••)" class="glass-input" style="text-align:center;letter-spacing:6px;font-weight:800;" required />
                ${state.errorMsg ? `<div style="color:var(--red);font-size:0.75rem;font-weight:700;text-align:center;">${state.errorMsg}</div>` : ''}
                <button type="submit" class="btn-electric">${icon('plus',16)} ${t('registerBtn')}</button>
              </form>
            `}
          </div>
        `}

        <div class="yalerima-footer">
          <p>${t('poweredBy')}</p>
          <a href="https://www.yalerima.com.ng" target="_blank" rel="noopener noreferrer">${t('website')}</a>
        </div>
      </div>
    </div>
  `;
}

function renderDashboardView() {
  const { settings, activeUser, now, dashTab, activeAlertBanner, liveAdhanPlaying } = state;
  const isSuper = activeUser?.role === 'superadmin';
  const schedule = computePrayers(settings.lat, settings.lng, now, settings.method, settings.asrMethod, settings.adjustments);
  const hijriStr = formatHijri(now, settings.hijriOffset, settings.lang);

  const diffSec = Math.max(0, Math.floor((schedule.nextPrayerTime.getTime() - now.getTime()) / 1000));
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');

  return `
    <div class="shell">
      ${activeAlertBanner ? `
        <div class="hero-glass-banner" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.8rem;">
          <div>
            <div style="font-size:1.1rem;font-weight:900;color:var(--red);display:flex;align-items:center;gap:0.5rem;">
              <span>${activeAlertBanner.title}</span>
              ${liveAdhanPlaying ? `<div class="equalizer-wave"><span></span><span></span><span></span><span></span></div>` : ''}
            </div>
            <div style="font-size:0.82rem;color:#fff;margin-top:0.25rem;">${activeAlertBanner.label} (High Loudness Boost Active)</div>
          </div>
          <button id="dismiss-alert-btn" class="btn-electric" style="width:auto;padding:0.6rem 1.2rem;">Stop Adhan Calling</button>
        </div>
      ` : ''}

      <header class="${isSuper ? 'admin-glass-card' : 'noor-glass-card'}" style="padding:1rem 1.3rem;margin-bottom:1.1rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.8rem;">
        <div style="display:flex;align-items:center;gap:0.8rem;">
          <img src="./public/dadanoor.png" style="width:48px;height:48px;border-radius:1rem;object-fit:contain;border:1.5px solid ${isSuper?'var(--gold-bright)':'var(--silver)'};" onerror="this.style.display='none'" />
          <div>
            <div style="display:flex;align-items:center;gap:0.45rem;">
              <h2 style="font-size:1.15rem;font-weight:900;">${t('brand')}</h2>
              <span class="badge" style="background:${isSuper?'rgba(212,175,55,0.25)':'rgba(255,23,68,0.22)'};border:1px solid ${isSuper?'var(--gold-bright)':'var(--red)'};color:#fff;">
                ${isSuper ? 'SUPER ADMIN' : 'CLIENT'}
              </span>
            </div>
            <div style="font-size:0.72rem;color:var(--silver);">${activeUser?.name} • ${hijriStr}</div>
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:0.9rem;">
          <div style="text-align:right;">
            <div id="live-clock" style="font-size:1.4rem;font-weight:900;font-family:monospace;">${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true, second: '2-digit' })}</div>
            <div style="font-size:0.72rem;color:var(--silver);">${t('nextPrayer')}: <strong style="color:var(--red);">${t(schedule.nextPrayer)}</strong> (<span id="live-countdown">-${hrs}:${mins}:${secs}</span>)</div>
          </div>
          <button id="logout-btn" style="padding:0.55rem 0.9rem;border-radius:0.85rem;background:rgba(255,23,68,0.2);border:1px solid var(--red);color:#fff;font-size:0.74rem;font-weight:800;cursor:pointer;display:flex;align-items:center;gap:0.35rem;">
            ${icon('lock',14)} ${t('lock')}
          </button>
        </div>
      </header>

      <nav class="nav-pills">
        <button class="nav-pill ${dashTab==='prayers'?'active':''}" data-tab="prayers">${icon('clock',17)} <span>${t('tabPrayers')}</span></button>
        <button class="nav-pill ${dashTab==='worship'?'active':''}" data-tab="worship">${icon('moon',17)} <span>${t('tabWorship')}</span></button>
        <button class="nav-pill ${dashTab==='sound'?'active':''}" data-tab="sound">${icon('volume',17)} <span>Live Adhan Studio</span></button>
        <button class="nav-pill ${dashTab==='settings'?'active':''}" data-tab="settings">${icon(isSuper?'crown':'settings',17)} <span>${isSuper?'Admin & DB':t('tabSettings')}</span></button>
      </nav>

      <main>
        ${dashTab === 'prayers' ? renderPrayersTab(state, schedule, t, fmt) : ''}
        ${dashTab === 'worship' ? renderWorshipTab(state, schedule, fmt) : ''}
        ${dashTab === 'sound' ? renderSoundTab(state) : ''}
        ${dashTab === 'settings' ? renderSettingsAndAdminTab(state, activeUser) : ''}
      </main>

      <footer class="yalerima-footer">
        <p>${t('poweredBy')} • <a href="https://www.yalerima.com.ng" target="_blank" rel="noopener noreferrer">${t('website')}</a></p>
      </footer>
    </div>
  `;
}

function bindEvents() {
  document.querySelectorAll('.portal-switch-btn').forEach(b => {
    b.onclick = () => { state.portalMode = b.dataset.mode; state.errorMsg = ''; render(); };
  });
  document.querySelectorAll('.lang-btn').forEach(b => {
    b.onclick = async () => { state.settings.lang = b.dataset.lang; await saveSettings(state.settings); render(); };
  });
  document.querySelectorAll('.client-tab-btn').forEach(b => {
    b.onclick = () => { state.clientTab = b.dataset.tab; state.errorMsg = ''; render(); };
  });

  const superForm = document.getElementById('superadmin-login-form');
  if (superForm) {
    superForm.onsubmit = (e) => {
      e.preventDefault();
      const pin = document.getElementById('admin-pin').value.trim();
      const adminProf = state.profiles.find(p => p.email === SUPER_ADMIN_EMAIL);
      if (!adminProf || adminProf.pin !== pin) {
        state.errorMsg = 'Invalid Super Administrator PIN.';
        render();
        return;
      }
      state.activeUser = adminProf;
      state.isAuthenticated = true;
      state.errorMsg = '';
      render();
    };
  }

  const clientLogin = document.getElementById('client-login-form');
  if (clientLogin) {
    clientLogin.onsubmit = (e) => {
      e.preventDefault();
      const profId = document.getElementById('client-prof-select').value;
      const pin = document.getElementById('client-login-pin').value.trim();
      const prof = state.profiles.find(p => p.id === profId);
      if (!prof || prof.pin !== pin) {
        state.errorMsg = 'Invalid 4-digit Client PIN.';
        render();
        return;
      }
      state.activeUser = prof;
      state.isAuthenticated = true;
      state.errorMsg = '';
      render();
    };
  }

  const clientReg = document.getElementById('client-reg-form');
  if (clientReg) {
    clientReg.onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim().toLowerCase();
      const pin = document.getElementById('reg-pin').value.trim();
      if (email === SUPER_ADMIN_EMAIL) {
        state.errorMsg = 'This email is reserved for Super Administrator.';
        render();
        return;
      }
      if (!name || pin.length !== 4) {
        state.errorMsg = 'Enter full name and a 4-digit PIN.';
        render();
        return;
      }
      const newProf = await registerClientProfile({ name, email, pin }, state.settings);
      state.profiles.push(newProf);
      state.activeUser = newProf;
      state.isAuthenticated = true;
      state.errorMsg = '';
      render();
    };
  }

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.onclick = () => { stopAdhanPlayback(); state.liveAdhanPlaying = null; state.isAuthenticated = false; state.activeUser = null; render(); };

  const dismissBtn = document.getElementById('dismiss-alert-btn');
  if (dismissBtn) dismissBtn.onclick = () => { stopAdhanPlayback(); state.liveAdhanPlaying = null; state.activeAlertBanner = null; render(); };

  document.querySelectorAll('.nav-pill').forEach(b => {
    b.onclick = () => { state.dashTab = b.dataset.tab; render(); };
  });

  document.querySelectorAll('.toggle-alarm-btn').forEach(b => {
    b.onclick = async () => {
      const k = b.dataset.key;
      state.settings.alarms[k] = !state.settings.alarms[k];
      await saveSettings(state.settings);
      render();
    };
  });

  document.querySelectorAll('.select-rem-prayer').forEach(b => {
    b.onclick = () => { state.selectedPrayerForRem = b.dataset.key; render(); };
  });

  const addRemForm = document.getElementById('add-rem-form');
  if (addRemForm) {
    addRemForm.onsubmit = async (e) => {
      e.preventDefault();
      const mins = parseInt(document.getElementById('rem-mins').value, 10) || 15;
      const label = document.getElementById('rem-label').value.trim() || 'Advance Worship Reminder';
      const pKey = state.selectedPrayerForRem;
      if (!state.settings.advanceReminders[pKey]) state.settings.advanceReminders[pKey] = [];
      state.settings.advanceReminders[pKey].push({
        id: 'rem-' + Date.now(), minutesBefore: mins, label, enabled: true, sound: state.settings.selectedSound || 'makkah_ali_mulla'
      });
      await saveSettings(state.settings);
      render();
    };
  }

  document.querySelectorAll('.del-rem-btn').forEach(b => {
    b.onclick = async () => {
      const p = b.dataset.prayer;
      const id = b.dataset.id;
      state.settings.advanceReminders[p] = (state.settings.advanceReminders[p] || []).filter(r => r.id !== id);
      await saveSettings(state.settings);
      render();
    };
  });

  document.querySelectorAll('.toggle-worship-btn').forEach(b => {
    b.onclick = async () => {
      const k = b.dataset.key;
      state.settings.worshipState[k] = !state.settings.worshipState[k];
      await saveSettings(state.settings);
      render();
    };
  });

  document.querySelectorAll('.preview-sound-btn').forEach(b => {
    b.onclick = () => {
      const sid = b.dataset.id;
      state.liveAdhanPlaying = sid;
      playLoudRealAdhan(sid, state.settings.alarmVolume || 1.6, null, () => {
        state.liveAdhanPlaying = null;
        render();
      });
      render();
    };
  });

  document.querySelectorAll('.select-sound-btn').forEach(b => {
    b.onclick = async () => {
      state.settings.selectedSound = b.dataset.id;
      await saveSettings(state.settings);
      state.liveAdhanPlaying = b.dataset.id;
      playLoudRealAdhan(b.dataset.id, state.settings.alarmVolume || 1.6, null, () => {
        state.liveAdhanPlaying = null;
        render();
      });
      render();
    };
  });

  const stopBtn = document.getElementById('stop-sound-btn');
  if (stopBtn) stopBtn.onclick = () => { stopAdhanPlayback(); state.liveAdhanPlaying = null; render(); };

  const volSlider = document.getElementById('vol-slider');
  if (volSlider) {
    volSlider.oninput = async (e) => {
      state.settings.alarmVolume = parseFloat(e.target.value);
      await saveSettings(state.settings);
    };
  }

  document.querySelectorAll('.city-preset-btn').forEach(b => {
    b.onclick = async () => {
      state.settings.locationName = b.dataset.name;
      state.settings.lat = parseFloat(b.dataset.lat);
      state.settings.lng = parseFloat(b.dataset.lng);
      state.settings.method = b.dataset.method;
      await saveSettings(state.settings);
      render();
      fetchLiveAlAdhanTimings(state.settings.lat, state.settings.lng).then(live => {
        if (live?.timings) {
          state.aladhanStatus = `Live Verified for ${b.dataset.name}`;
          render();
        }
      });
    };
  });

  const syncBtn = document.getElementById('sync-live-aladhan-btn');
  if (syncBtn) {
    syncBtn.onclick = async () => { await autoLocate(); return;
      state.aladhanStatus = 'Syncing live timings with AlAdhan API...';
      render();
      const live = await fetchLiveAlAdhanTimings(state.settings.lat, state.settings.lng);
      state.aladhanStatus = live?.timings
        ? `AlAdhan API Synchronized: Fajr ${live.timings.Fajr}, Dhuhr ${live.timings.Dhuhr}, Maghrib ${live.timings.Maghrib}`
        : 'Offline mode active (Local Solar Engine)';
      render();
    };
  }

  document.querySelectorAll('.del-profile-btn').forEach(b => {
    b.onclick = async () => {
      const id = b.dataset.id;
      await deleteProfileLocal(id);
      state.profiles = state.profiles.filter(p => p.id !== id);
      render();
    };
  });
}

function pickMethod(lat, lng) {
  if (lat > 22 && lat < 32 && lng > 24 && lng < 34) return 'Egyptian';
  if (lat > 12 && lat < 32 && lng >= 34 && lng < 56) return 'UmmAlQura';
  return 'MWL';
}

function autoLocate() {
  return new Promise(resolve => {
    if (!state.settings || !navigator.geolocation) { resolve(); return; }
    state.aladhanStatus = 'Detecting your location...';
    render();
    navigator.geolocation.getCurrentPosition(async pos => {
      const lat = pos.coords.latitude, lng = pos.coords.longitude;
      state.settings.lat = lat;
      state.settings.lng = lng;
      state.settings.locationName = 'My Location (' + lat.toFixed(2) + ', ' + lng.toFixed(2) + ')';
      state.settings.method = pickMethod(lat, lng);
      await saveSettings(state.settings);
      state.aladhanStatus = 'Location updated. Prayer times match where you are now.';
      render();
      resolve();
    }, () => {
      state.aladhanStatus = 'Location blocked. Allow Location for this site in browser settings.';
      render();
      resolve();
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 600000 });
  });
}

function pushStatus() {
  try {
    if (!state.settings) return;
    if (notifCfg(state.settings).persistent === false) return;
    const s = computePrayers(state.settings.lat, state.settings.lng, new Date(), state.settings.method, state.settings.asrMethod, state.settings.adjustments);
    notifyStatus('Next: ' + t(s.nextPrayer) + ' at ' + fmt(s.nextPrayerTime) + ' • ' + state.settings.locationName);
  } catch {}
}

document.addEventListener('click', async function once() {
  document.removeEventListener('click', once);
  await setupDeviceAccess();
  await autoLocate();
  pushStatus();
});
setInterval(pushStatus, 60000);

document.addEventListener('click', async (e) => {
  const q = (sel) => e.target.closest && e.target.closest(sel);
  const status = (m) => { const el = document.getElementById('test-status'); if (el) el.textContent = m; };

  if (q('#test-start-btn')) {
    const sel = document.getElementById('test-tone');
    const id = sel ? sel.value : 'makkah_ali_mulla';
    status('Loading tone...');
    const a = playLoudRealAdhan(id, state.settings?.alarmVolume || 1.6, null, () => status('Finished playing.'));
    a.addEventListener('playing', () => status('Playing now. Tap Stop Tone to end.'));
    a.addEventListener('error', () => status('Audio file missing or blocked. Check public/audio.'));
    return;
  }
  if (q('#test-stop-btn')) {
    stopAdhanPlayback();
    status('Stopped.');
    return;
  }
  if (q('#test-notify-btn')) {
    if (!('Notification' in window)) { status('Notifications not supported in this browser.'); return; }
    try { if (Notification.permission === 'default') await Notification.requestPermission(); } catch {}
    if (Notification.permission !== 'granted') { status('Notification permission: ' + Notification.permission + '. Allow it in site settings.'); return; }
    await notifyPrayer('DADA NOOR Test', 'Notifications are working.');
    status('Test notification sent. Check your notification bar.');
    return;
  }
  if (q('#test-loc-btn')) {
    status('Detecting location...');
    await autoLocate();
    status('' + (state.settings?.locationName || 'unknown'));
    return;
  }
});

/* dn-warm: preload Adhan audio so it starts instantly */
window.addEventListener('load', () => {
  (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => {
    ['makkah', 'madina', 'fajr', 'alaqsa'].forEach(n => fetch('./public/audio/' + n + '.mp3').catch(() => {}));
  }, { timeout: 4000 });
});

/* dn-power-logic: reminders, vibration sync, PIN & profile management */
function dnOverrides() { try { return JSON.parse(localStorage.getItem('dn_profile_overrides') || '{}'); } catch { return {}; } }
function dnSetOverride(id, patch) {
  const o = dnOverrides();
  o[id] = { ...(o[id] || {}), ...patch };
  try { localStorage.setItem('dn_profile_overrides', JSON.stringify(o)); } catch {}
}
function applyOverrides(list) { const o = dnOverrides(); return (list || []).map(p => o[p.id] ? { ...p, ...o[p.id] } : p); }
function dnStatus(m) { const el = document.getElementById('dn-set-status'); if (el) el.textContent = m; }

const dnFiredPre = new Set();
setInterval(() => {
  if (!state.settings) return;
  window.__dnVibe = state.settings.vibrate !== false;
  const mins = 0;
  if (!mins) return;
  const now = new Date();
  const sch = computePrayers(state.settings.lat, state.settings.lng, now, state.settings.method, state.settings.asrMethod, state.settings.adjustments);
  const day = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
  sch.list.forEach(({ key, time }) => {
    const rt = new Date(time.getTime() - mins * 60000);
    const id = day + '-' + key + '-pre-' + mins;
    if (rt.getHours() === now.getHours() && rt.getMinutes() === now.getMinutes() && !dnFiredPre.has(id)) {
      dnFiredPre.add(id);
      notifyReminder(mins + ' min to ' + t(key), t(key) + ' at ' + fmt(time) + ' • ' + state.settings.locationName + '\nPrepare for wudu and prayer.');
      try { if (window.__dnVibe !== false && navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch {}
    }
  });
}, 1000);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data && e.data.type === 'stop-adhan') {
      stopAdhanPlayback(); state.liveAdhanPlaying = null; state.activeAlertBanner = null; render();
    }
  });
}

document.addEventListener('change', async (e) => {
  if (e.target && e.target.id === 'dn-pre-min') {
    state.settings.preReminderMin = parseInt(e.target.value, 10);
    await saveSettings(state.settings);
    dnStatus(state.settings.preReminderMin ? 'Reminder set: ' + state.settings.preReminderMin + ' min before every prayer.' : 'Pre-prayer reminders turned off.');
  }
});

document.addEventListener('click', async (e) => {
  const q = (sel) => e.target.closest && e.target.closest(sel);

  if (q('#dn-vibe-toggle')) {
    state.settings.vibrate = state.settings.vibrate === false ? true : false;
    window.__dnVibe = state.settings.vibrate !== false;
    await saveSettings(state.settings);
    const b = document.getElementById('dn-vibe-toggle');
    if (b) { b.innerHTML = window.__dnVibe ? dnIcon('vibrate',15) + ' Vibration ON' : dnIcon('vibrateOff',15) + ' Vibration OFF'; b.style.background = window.__dnVibe ? 'var(--red)' : 'rgba(255,255,255,0.15)'; }
    dnStatus(window.__dnVibe ? 'Vibration during Adhan is ON.' : 'Vibration during Adhan is OFF.');
    return;
  }
  if (q('#dn-vibe-test')) {
    if (navigator.vibrate) { navigator.vibrate([600, 300, 600, 300, 900]); dnStatus('Vibrating now.'); }
    else dnStatus('This browser does not support vibration.');
    return;
  }
  if (q('#dn-notif-enable')) {
    await setupDeviceAccess();
    dnStatus('Notification permission: ' + (('Notification' in window) ? Notification.permission : 'unsupported'));
    pushStatus();
    return;
  }
  if (q('#dn-chpin-btn')) {
    const oldPin = (document.getElementById('dn-old-pin').value || '').trim();
    const newPin = (document.getElementById('dn-new-pin').value || '').trim();
    if (!state.activeUser) return;
    if (oldPin !== state.activeUser.pin) { dnStatus('Current PIN is wrong.'); return; }
    if (!/^\d{4}$/.test(newPin)) { dnStatus('New PIN must be exactly 4 digits.'); return; }
    state.activeUser.pin = newPin;
    const me = state.profiles.find(p => p.id === state.activeUser.id);
    if (me) me.pin = newPin;
    dnSetOverride(state.activeUser.id, { pin: newPin });
    document.getElementById('dn-old-pin').value = '';
    document.getElementById('dn-new-pin').value = '';
    dnStatus('PIN changed. Use the new PIN next time you log in.');
    return;
  }
  const rp = q('.dn-reset-pin');
  if (rp) {
    const id = rp.dataset.id;
    const inp = document.querySelector('.dn-newpin-input[data-id="' + id + '"]');
    const v = (inp && inp.value || '').trim();
    if (!/^\d{4}$/.test(v)) { dnStatus('Enter a 4-digit PIN for that client.'); return; }
    const p = state.profiles.find(x => x.id === id);
    if (p) p.pin = v;
    dnSetOverride(id, { pin: v });
    inp.value = '';
    dnStatus('PIN reset for ' + (p ? p.name : 'client') + '.');
    return;
  }
  const rn = q('.dn-rename');
  if (rn) {
    const id = rn.dataset.id;
    const p = state.profiles.find(x => x.id === id);
    const nn = p && prompt('New name for this client:', p.name);
    if (nn && nn.trim()) {
      p.name = nn.trim();
      dnSetOverride(id, { name: p.name });
      render();
    }
    return;
  }
});

/* dn-notif-center: powerful notifications, settings control and cloud sync */
const dnFiredN = new Set();
let dnSyncFailUntil = 0;

function dnVars(key, time, mins) {
  return { prayer: t(key), time: fmt(time), minutes: mins, location: state.settings.locationName };
}

function dnPrayerNotify(info) {
  const cfg = setNotifConfig(state.settings);
  const m = /(FAJR|SUNRISE|DHUHR|ASR|MAGHRIB|ISHA)/i.exec(info.title + ' ' + info.label);
  const key = m ? m[1].toLowerCase() : null;
  if (key && cfg.perPrayer[key] === false) return;
  if (info.isAdhan) {
    if (!cfg.prayerAlert) return;
    const sch = computePrayers(state.settings.lat, state.settings.lng, new Date(), state.settings.method, state.settings.asrMethod, state.settings.adjustments);
    const item = key && sch.list.find(x => x.key === key);
    const v = { prayer: key ? t(key) : '', time: item ? fmt(item.time) : fmt(new Date()), minutes: 0, location: state.settings.locationName };
    notifyPrayer(fillTpl(cfg.titleTpl, v), fillTpl(cfg.bodyTpl, v));
  } else {
    notifyReminder(info.title, info.label);
  }
}

setInterval(() => {
  if (!state.settings) return;
  const cfg = setNotifConfig(state.settings);
  if (!cfg.preMins.length) return;
  const now = new Date();
  const sch = computePrayers(state.settings.lat, state.settings.lng, now, state.settings.method, state.settings.asrMethod, state.settings.adjustments);
  const day = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
  sch.list.forEach(({ key, time }) => {
    if (cfg.perPrayer[key] === false) return;
    cfg.preMins.forEach(m => {
      const rt = new Date(time.getTime() - m * 60000);
      const id = day + '-' + key + '-n-' + m;
      const late = now.getTime() - rt.getTime();
      if (late >= 0 && late < 120000 && !dnFiredN.has(id)) {
        dnFiredN.add(id);
        const v = dnVars(key, time, m);
        notifyReminder(fillTpl(cfg.preTitleTpl, v), fillTpl(cfg.preBodyTpl, v));
        try { if (cfg.vibrate && window.__dnVibe !== false && navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch {}
      }
    });
  });
}, 1000);

async function dnSaveNotif(patch) {
  state.settings.notif = { ...notifCfg(state.settings), ...patch };
  await saveSettings(state.settings);
  setNotifConfig(state.settings);
}

/* ---- cloud sync (settings + profile list; PINs are never uploaded) ---- */
const DN_SYNC_KEYS = ['notif', 'alarms', 'advanceReminders', 'selectedSound', 'alarmVolume', 'vibrate', 'worshipState', 'lang', 'preReminderMin'];
let dnLastHash = '', dnLastProf = '', dnSyncedFor = null, dnBusy = false;

function dnPick() {
  const o = {};
  DN_SYNC_KEYS.forEach(k => { if (state.settings && state.settings[k] !== undefined) o[k] = state.settings[k]; });
  return o;
}

async function dnCloudSync(manual) {
  if (dnBusy) return { skipped: true };
  if (!state.settings || !state.isAuthenticated || !state.activeUser) return { skipped: true };
  if (!navigator.onLine) return { skipped: true };
  if (!manual && Date.now() < dnSyncFailUntil) return { skipped: true };
  dnBusy = true;
  try {
    const id = 'cfg:' + (state.activeUser.email || 'device');
    if (dnSyncedFor !== id) {
      const r = await cloudGetSettings(id);
      if (!r.ok) { dnSyncFailUntil = Date.now() + 60000; return r; }
      dnSyncedFor = id;
      if (r.row && r.row.data) {
        Object.assign(state.settings, r.row.data);
        await saveSettings(state.settings);
        dnLastHash = JSON.stringify(dnPick());
        setNotifConfig(state.settings);
        render();
      } else { dnLastHash = ''; }
    }
    const hash = JSON.stringify(dnPick());
    let res = { ok: true, idle: true };
    if (manual || hash !== dnLastHash) {
      res = await cloudPutSettings(id, dnPick());
      if (res.ok) dnLastHash = hash; else dnSyncFailUntil = Date.now() + 60000;
    }
    const plist = JSON.stringify((state.profiles || []).map(p => [p.id, p.name, p.email, p.role]));
    if (res.ok && (manual || plist !== dnLastProf)) {
      const pr = await cloudPutProfiles((state.profiles || []).map(p => ({ id: p.id, name: p.name, email: p.email, role: p.role })));
      if (pr.ok) dnLastProf = plist; else { dnSyncFailUntil = Date.now() + 60000; res = pr; }
    }
    return res;
  } catch (err) {
    dnSyncFailUntil = Date.now() + 60000;
    return { ok: false, status: 0 };
  } finally { dnBusy = false; }
}

setInterval(() => { if (cloudCfg().auto) dnCloudSync(false).catch(() => {}); }, 6000);
window.addEventListener('online', () => { dnSyncFailUntil = 0; });

/* ---- Settings controls ---- */
document.addEventListener('click', async (e) => {
  const q = (s) => e.target.closest && e.target.closest(s);
  const nc = (m) => { const el = document.getElementById('dn-nc-status'); if (el) el.textContent = m; };
  const cl = (m) => { const el = document.getElementById('dn-cl-status'); if (el) el.textContent = m; };
  if (!state.settings) return;
  const cfg = notifCfg(state.settings);

  if (q('#dn-nc-enable')) {
    await setupDeviceAccess();
    const p = await requestNotifPermission();
    render();
    nc(p === 'granted' ? 'Notifications are allowed.' : p === 'denied' ? 'Blocked by the browser. Follow the steps above, then tap Enable Notifications again.' : 'Permission not granted yet.');
    if (p === 'granted') pushStatus();
    return;
  }
  if (q('#dn-nc-test-prayer') || q('#dn-nc-test-rem')) {
    if (notifState() !== 'granted') { nc('Notifications are not allowed yet. Tap Enable Notifications first.'); return; }
    const v = { prayer: t('dhuhr'), time: fmt(new Date()), minutes: cfg.preMins[0] || 10, location: state.settings.locationName };
    if (q('#dn-nc-test-prayer')) await notifyPrayer(fillTpl(cfg.titleTpl, v), fillTpl(cfg.bodyTpl, v));
    else await notifyReminder(fillTpl(cfg.preTitleTpl, v), fillTpl(cfg.preBodyTpl, v));
    nc('Test sent. Pull down your notification bar to see it.');
    return;
  }
  const tgl = q('[data-nc-toggle]');
  if (tgl) {
    const k = tgl.dataset.ncToggle;
    const on = !cfg[k];
    await dnSaveNotif({ [k]: on });
    if (k === 'persistent') { if (on) pushStatus(); else clearStatusNotification(); }
    render();
    nc('Saved.');
    return;
  }
  const pc = q('[data-nc-prayer]');
  if (pc) {
    const k = pc.dataset.ncPrayer;
    await dnSaveNotif({ perPrayer: { ...cfg.perPrayer, [k]: cfg.perPrayer[k] === false } });
    render();
    nc('Saved.');
    return;
  }
  if (q('#dn-nc-save-mins')) {
    const v = document.getElementById('dn-nc-mins').value || '';
    const arr = [...new Set((v.match(/\d+/g) || []).map(Number).filter(n => n >= 1 && n <= 180))].sort((a, b) => b - a).slice(0, 6);
    await dnSaveNotif({ preMins: arr });
    render();
    nc(arr.length ? 'Reminders set: ' + arr.join(', ') + ' minutes before each prayer.' : 'Reminders before prayer are off.');
    return;
  }
  if (q('#dn-nc-save-tpl')) {
    const g = (id, d) => (document.getElementById(id).value || '').trim() || d;
    await dnSaveNotif({
      titleTpl: g('dn-nc-t1', NOTIF_DEFAULTS.titleTpl), bodyTpl: g('dn-nc-t2', NOTIF_DEFAULTS.bodyTpl),
      preTitleTpl: g('dn-nc-t3', NOTIF_DEFAULTS.preTitleTpl), preBodyTpl: g('dn-nc-t4', NOTIF_DEFAULTS.preBodyTpl)
    });
    render();
    nc('Wording saved.');
    return;
  }
  if (q('#dn-nc-reset-tpl')) {
    await dnSaveNotif({ titleTpl: NOTIF_DEFAULTS.titleTpl, bodyTpl: NOTIF_DEFAULTS.bodyTpl, preTitleTpl: NOTIF_DEFAULTS.preTitleTpl, preBodyTpl: NOTIF_DEFAULTS.preBodyTpl });
    render();
    nc('Wording reset.');
    return;
  }

  if (q('#dn-cl-save')) {
    const url = (document.getElementById('dn-cl-url').value || '').trim();
    const key = (document.getElementById('dn-cl-key').value || '').trim();
    if (!/^https:\/\//.test(url) || key.length < 20) { cl('Enter a valid https project URL and key.'); return; }
    saveCloudCfg({ url, key });
    cl('Connection saved.');
    return;
  }
  if (q('#dn-cl-auto')) {
    saveCloudCfg({ auto: !cloudCfg().auto });
    render();
    cl(cloudCfg().auto ? 'Auto-sync is ON.' : 'Auto-sync is OFF.');
    return;
  }
  if (q('#dn-cl-test')) {
    cl('Checking...');
    const r = await cloudCheck();
    const vals = Object.values(r.tables);
    const line = Object.entries(r.tables).map(([k, v]) => k + ': ' + v).join(', ');
    if (vals.every(v => v === 'ok')) cl('Connected. ' + line + (r.profiles !== null ? '. Cloud profiles: ' + r.profiles : ''));
    else if (vals.includes('offline')) cl('No connection to Supabase. Check your internet.');
    else if (vals.includes('missing')) cl('Tables missing (' + line + '). Run the SQL in Supabase SQL Editor once.');
    else if (vals.includes('blocked')) cl('Access blocked by security rules (' + line + '). Re-run the SQL.');
    else cl(line);
    return;
  }
  if (q('#dn-cl-sync')) {
    cl('Syncing...');
    const r = await dnCloudSync(true);
    if (r.skipped) cl('Log in and make sure you are online, then try again.');
    else if (r.ok) { const n = await cloudCountProfiles(); cl('Synced.' + (n !== null ? ' Cloud profiles: ' + n : '')); }
    else cl('Sync failed (status ' + (r.status || 'offline') + '). Use Test connection for details.');
    return;
  }
});
