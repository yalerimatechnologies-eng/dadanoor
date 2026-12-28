import { FT as DN_FT, MULS as DN_MULS } from './ftcatalog.js';
import './appbanner.js';
import * as MFA from './mfa.js';
import { dnDefaults as dnCfgDefaults, buildCss as dnBuildCss, DN_SCHEMA as DN_CFGSCHEMA } from './schema.js';
import './build.js';
import { preloadAdhan, unlockAudio } from './soundAndSync.js';
import * as MS from './mushaf.js';
import * as FX from './features.js';
import * as AZ from './azkar.js';
import * as UI from './ui.js';
import * as TH from './theme.js';
import * as CP from './compass.js';
import * as RP from './report.js';
import * as QP from './quran2.js';
import './notifCard.js';
import { ico, kaaba } from './icons2.js';
import * as P from './pages.js';
import { notifCfg, setNotifConfig, NOTIF_DEFAULTS, notifState, requestNotifPermission, clearStatusNotification, fillTpl, notifyStatusRich } from './notify.js';
import { cloudCfg, saveCloudCfg, cloudCheck, cloudGetSettings, cloudPutSettings, cloudPutProfiles, cloudCountProfiles, cloudProfileExists } from './cloud.js';
import { dnIcon } from './icons.js';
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
  dashTab: 'home',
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
  state.profiles = dnMergeCache(applyOverrides(data.profiles));
  state.settings = data.settings;
  const clients = state.profiles.filter(p => p.role === 'client');
  state.clientTab = clients.length > 0 ? 'login' : 'register';
  try {
    const sess = JSON.parse(localStorage.getItem('dn_session') || 'null');
    const u = sess && state.profiles.find(p => p.id === sess.id);
    if (u) { state.activeUser = u; state.isAuthenticated = true; state.dashTab = sess.tab || 'home'; }
  } catch (e) {}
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
      dnPrayerNotify(alarmInfo); dnAlarmOverlay(alarmInfo);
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
            <div style="font-size:0.72rem;color:var(--silver);">Assalamu Alaikum, <b style="color:#fff;">${activeUser?.name}</b> • ${hijriStr}</div>
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:0.9rem;">
          <div style="text-align:right;">
            <div id="live-clock" style="font-size:1.4rem;font-weight:900;font-family:monospace;">${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true, second: '2-digit' })}</div>
            <div style="font-size:0.72rem;color:var(--silver);">${t('nextPrayer')}: <strong style="color:var(--red);">${t(schedule.nextPrayer)}</strong> (<span id="live-countdown">-${hrs}:${mins}:${secs}</span>)</div>
          </div>
          
        </div>
      </header>

      ${dnNav(dashTab, isSuper)}

      <main>${dnPage(dashTab, schedule)}</main>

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

function pushStatus() { try { dnPushStatus(); } catch {} }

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
  return; /* replaced by dn-reminder-engine */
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
const DN_SYNC_KEYS = ['notif', 'alarms', 'advanceReminders', 'selectedSound', 'alarmVolume', 'vibrate', 'worshipState', 'lang', 'preReminderMin', 'customReminders'];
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
    if (false && res.ok && (manual || plist !== dnLastProf)) {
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

/* dn-home-pages: pages, reminders engine, overlay, verified registration, rich notification */
const dnEsc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dnNorm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();

function dnNav(tab, isSuper) {
  const items = [['home', 'home', 'Home'], ['prayers', 'clock', 'Prayers'], ['quran', 'book', 'Quran'], ['qibla', 'kaaba', 'Qibla'], ['settings', isSuper ? 'crown' : 'gear', 'Settings']];
  return '<nav class="nav-pills" style="grid-template-columns:repeat(5,1fr);">' + items.map(([k, i, l]) =>
    '<button class="nav-pill ' + (tab === k ? 'active' : '') + '" data-tab="' + k + '">' + (i === 'kaaba' ? kaaba(18) : ico(i, 18)) + '<span>' + l + '</span></button>').join('') + '</nav>';
}

function dnPage(tab, schedule) {
  const ctx = { state, schedule, t, fmt, agenda: P.dnAgenda(state.settings, schedule, state.now, t) };
  const qs = P.dnQState(), qpf = P.qPrefs();
  ctx.quranLast = { n: qpf.last || 0, name: (qs.list && qpf.last) ? ((qs.list.find(x => x.number === qpf.last) || {}).englishName || '') : '' };
  ctx.range = state.rpRange || '7';
  switch (tab) {
    case 'home': { const h = P.renderHome(ctx), hero = TH.renderHero(ctx); const re = /<div class="noor-glass-card" style="text-align:center;">.*?--:--:--<\/div><\/div>/s; return re.test(h) ? h.replace(re, () => hero) : hero + h; }
    case 'quran': { const mh = MS.render(ctx, render); if (mh !== null) return mh; return (qs.open && qs.surah && !qs.loadingS && qpf.paper !== false) ? QP.renderPaper(qs, qpf) : P.renderQuran(ctx, render); }
    case 'qibla': return CP.renderCompass(ctx);
    case 'reminders': return P.renderReminders(ctx) + UI.renderTonePanel(notifCfg(state.settings));
    case 'profile': return P.renderProfile(ctx);
    case 'tasbih': return P.renderTasbih(ctx);
    case 'report': return RP.renderReport(ctx);
    case 'theme': return TH.renderThemePanel();
    case 'offline': return TH.renderOfflinePanel();
    case 'prayers': return renderPrayersTab(state, schedule, t, fmt);
    case 'worship': return renderWorshipTab(state, schedule, fmt);
    case 'sound': return renderSoundTab(state);
    case 'settings': return P.renderSessionCard(ctx) + TH.renderThemePanel() + renderSettingsAndAdminTab(state, state.activeUser);
    default: return P.renderHome(ctx);
  }
}

/* ---- rich always-on notification ---- */
function dnPushStatusOld() {
  if (!state.settings) return;
  const cfg = notifCfg(state.settings);
  if (cfg.persistent === false) return;
  const now = new Date();
  const sch = computePrayers(state.settings.lat, state.settings.lng, now, state.settings.method, state.settings.asrMethod, state.settings.adjustments);
  const ag = P.dnAgenda(state.settings, sch, now, t);
  const nt = sch.nextPrayerTime;
  const title = 'DADA NOOR  |  ' + t(sch.nextPrayer) + ' ' + fmt(nt) + '  (in ' + P.rel(nt - now) + ')';
  const row = sch.list.filter(p => p.key !== 'sunrise').map(p => t(p.key) + ' ' + fmt(p.time)).join('  |  ');
  const up = ag.slice(0, 5).map(i => '- ' + i.label + '  ' + fmt(i.time) + '  (in ' + P.rel(i.time - now) + ')');
  const body = ['Today: ' + row, up.length ? 'Upcoming:' : 'No more tasks today.'].concat(up, [state.settings.locationName]).join('\n');
  notifyStatusRich(title, body);
}
window.addEventListener('load', () => setTimeout(() => { try { dnPushStatus(); } catch {} }, 3500));

/* ---- full-screen reminder card ---- */
let dnOv = null, dnOvQ = [], dnOvTimer = null;
const dnStopped = new Set();

function dnOverlay(info) {
  if (dnOv) { dnOvQ.push(info); return; }
  const cfg = setNotifConfig(state.settings);
  const sn = cfg.snoozeMin ?? 10;
  const d = document.createElement('div');
  d.id = 'dn-overlay';
  d.setAttribute('role', 'alertdialog');
  d.style.cssText = 'position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:20px;background:radial-gradient(circle at 50% 15%,rgba(255,23,68,.35),rgba(4,4,4,.97) 62%);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);';
  const label = info.kind === 'prayer' ? 'Prayer time' : info.kind === 'task' ? 'Worship task' : 'Reminder';
  const opts = [5, 10, 15, 20, 30];
  if (!opts.includes(sn)) opts.push(sn);
  d.innerHTML = '<div style="width:100%;max-width:440px;text-align:center;padding:28px 22px;border-radius:28px;background:linear-gradient(145deg,rgba(14,14,14,.96),rgba(36,10,18,.96));border:1.5px solid #FF1744;box-shadow:0 30px 80px rgba(255,23,68,.45);color:#fff;font-family:system-ui,sans-serif;">' +
    '<img src="./public/dadanoor.png" alt="" style="width:72px;height:72px;object-fit:contain;border-radius:18px;border:1.5px solid #C0C0C0;margin-bottom:12px" onerror="this.style.display=\'none\'">' +
    '<div style="font-size:12px;letter-spacing:2px;color:#D4AF37;font-weight:800;text-transform:uppercase;">' + label + '</div>' +
    '<div style="font-size:clamp(22px,6vw,30px);font-weight:900;margin:10px 0 8px;line-height:1.2;">' + dnEsc(info.title) + '</div>' +
    '<div style="font-size:14px;color:#C0C0C0;line-height:1.55;white-space:pre-line;">' + dnEsc(info.body || '') + '</div>' +
    '<div id="dn-ov-clock" style="font-size:30px;font-weight:900;font-family:monospace;margin:14px 0 18px;"></div>' +
    '<button id="dn-ov-stop" style="width:100%;padding:15px;border:0;border-radius:16px;background:linear-gradient(135deg,#FF1744,#C4002B);color:#fff;font-size:16px;font-weight:900;cursor:pointer;">Stop</button>' +
    '<div style="display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:10px;"><button id="dn-ov-snz" style="padding:13px;border:1px solid rgba(192,192,192,.5);border-radius:14px;background:rgba(255,255,255,.08);color:#fff;font-size:14px;font-weight:800;cursor:pointer;">Remind me in ' + sn + ' min</button>' +
    '<select id="dn-ov-sel" style="padding:0 10px;border-radius:14px;background:#111;color:#fff;border:1px solid rgba(192,192,192,.5);font-size:14px;">' + opts.sort((a, b) => a - b).map(m => '<option value="' + m + '"' + (m === sn ? ' selected' : '') + '>' + m + ' min</option>').join('') + '</select></div></div>';
  document.body.appendChild(d);
  dnOv = d;
  const sel = d.querySelector('#dn-ov-sel'), snz = d.querySelector('#dn-ov-snz');
  sel.onchange = () => { snz.textContent = 'Remind me in ' + sel.value + ' min'; dnSaveNotif({ snoozeMin: parseInt(sel.value, 10) }); };
  const clock = d.querySelector('#dn-ov-clock');
  let k = 0;
  const tick = () => {
    try { if (info.kind !== 'prayer' && Math.floor(Date.now() / 1000) % 4 === 0) UI.playTone(cfg.tone); } catch {}
    clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
    if (cfg.vibrate !== false && window.__dnVibe !== false && navigator.vibrate && (k++ % 3 === 0)) { try { navigator.vibrate([500, 250, 500]); } catch {} }
  };
  tick();
  dnOvTimer = setInterval(tick, 1000);
  const close = () => {
    clearInterval(dnOvTimer);
    try { navigator.vibrate && navigator.vibrate(0); } catch {}
    d.remove(); dnOv = null;
    const nx = dnOvQ.shift();
    if (nx) setTimeout(() => dnOverlay(nx), 300);
  };
  d.querySelector('#dn-ov-stop').onclick = () => { if (info.series) dnStopped.add(info.series); try { info.onStop && info.onStop(); } catch {} close(); };
  snz.onclick = () => {
    const m = parseInt(sel.value, 10) || 10;
    if (info.series) dnStopped.add(info.series);
    try { info.onStop && info.onStop(); } catch {}
    close();
    setTimeout(() => { notifyReminder(info.title, info.body || 'Reminder'); dnOverlay({ ...info, series: null }); }, m * 60000);
  };
}

function dnReminderShow(info) { notifyReminder(info.title, info.body || ''); dnOverlay(info); }

function dnAlarmOverlay(info) {
  const cfg = setNotifConfig(state.settings);
  if (info.isAdhan && cfg.prayerAlert === false) return;
  dnOverlay({
    title: info.title, body: info.label, kind: info.isAdhan ? 'prayer' : 'reminder',
    onStop: () => { if (info.isAdhan) { stopAdhanPlayback(); state.liveAdhanPlaying = null; state.activeAlertBanner = null; render(); } }
  });
}

/* ---- dn-reminder-engine: repeats, custom reminders, worship tasks ---- */
const dnFiredR = new Set();
setInterval(() => {
  if (!state.settings) return;
  const now = new Date();
  const cfg = setNotifConfig(state.settings);
  const rc = Math.min(5, Math.max(1, cfg.repeatCount ?? 3)), ev = Math.max(1, cfg.repeatEvery ?? 5);
  const sch = computePrayers(state.settings.lat, state.settings.lng, now, state.settings.method, state.settings.asrMethod, state.settings.adjustments);
  const day = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
  const fire = (series, i, at, mk) => {
    if (dnStopped.has(series)) return;
    const id = series + '#' + i, late = now.getTime() - at.getTime();
    if (late >= 0 && late < 150000 && !dnFiredR.has(id)) { dnFiredR.add(id); mk(); }
  };
  if (cfg.preMins.length) {
    sch.list.forEach(({ key, time }) => {
      if (cfg.perPrayer[key] === false) return;
      cfg.preMins.forEach(m => {
        const series = day + '-' + key + '-pre' + m;
        for (let i = 0; i < rc; i++) {
          const at = new Date(time.getTime() - m * 60000 + i * ev * 60000);
          if (at > time) break;
          const left = Math.max(0, Math.round((time - at) / 60000));
          const v = dnVars(key, time, left);
          fire(series, i, at, () => dnReminderShow({ series, kind: 'reminder', title: fillTpl(cfg.preTitleTpl, v) + (rc > 1 ? '  (' + (i + 1) + '/' + rc + ')' : ''), body: fillTpl(cfg.preBodyTpl, v) }));
        }
      });
    });
  }
  (state.settings.customReminders || []).forEach(r => {
    if (!r.enabled) return;
    const dow = now.getDay();
    if (r.days === 'weekdays' && (dow === 0 || dow === 6)) return;
    if (r.days === 'weekends' && dow !== 0 && dow !== 6) return;
    const [hh, mm] = String(r.time || '').split(':').map(Number);
    if (isNaN(hh) || isNaN(mm)) return;
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0);
    const series = day + '-' + r.id;
    for (let i = 0; i < rc; i++) {
      const at = new Date(base.getTime() + i * ev * 60000);
      fire(series, i, at, () => dnReminderShow({ series, kind: 'reminder', title: r.title + (rc > 1 ? '  (' + (i + 1) + '/' + rc + ')' : ''), body: 'Your reminder for ' + fmt(base) }));
    }
  });
  P.dnAgenda(state.settings, sch, new Date(now.getTime() - 200000), t).filter(x => x.kind === 'task').forEach(x => {
    const series = day + '-task-' + x.label;
    for (let i = 0; i < rc; i++) {
      const at = new Date(x.time.getTime() + i * ev * 60000);
      fire(series, i, at, () => dnReminderShow({ series, kind: 'task', title: x.label, body: 'It is time for ' + x.label + ' (' + fmt(x.time) + ').' }));
    }
  });
}, 1000);

setInterval(() => {
  const el = document.getElementById('hm-count');
  if (!el || !state.settings) return;
  const now = new Date();
  const sch = computePrayers(state.settings.lat, state.settings.lng, now, state.settings.method, state.settings.asrMethod, state.settings.adjustments);
  const s = Math.max(0, Math.floor((sch.nextPrayerTime - now) / 1000));
  el.textContent = '-' + String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}, 1000);

/* ---- verified registration: one-time code, one account per email and name ---- */
function dnUsed() { try { const u = JSON.parse(localStorage.getItem('dn_used') || '{}'); return { e: u.e || [], n: u.n || [] }; } catch { return { e: [], n: [] }; } }
function dnMarkUsed(email, name) {
  const u = dnUsed(), e = email.toLowerCase(), n = dnNorm(name);
  if (!u.e.includes(e)) u.e.push(e);
  if (!u.n.includes(n)) u.n.push(n);
  try { localStorage.setItem('dn_used', JSON.stringify(u)); } catch {}
}
async function dnSha(s) {
  try { if (crypto && crypto.subtle) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''); } } catch {}
  return 'plain:' + s;
}
let dnPending = null;
function dnRegErr(form, m) {
  let b = document.getElementById('dn-reg-err');
  if (!b) { b = document.createElement('div'); b.id = 'dn-reg-err'; b.style.cssText = 'color:var(--red);font-size:0.75rem;font-weight:700;text-align:center;'; form.insertBefore(b, form.lastElementChild); }
  b.textContent = m;
}
function dnNameEmailTaken(name, email, selfId) {
  const used = dnUsed();
  const inList = (state.profiles || []).some(p => p.id !== selfId && (String(p.email).toLowerCase() === email || dnNorm(p.name) === dnNorm(name)));
  return inList || (!selfId && (used.e.includes(email) || used.n.includes(dnNorm(name))));
}

document.addEventListener('submit', async (e) => {
  const form = e.target;
  if (!form || form.id !== 'client-reg-form') return;
  e.preventDefault(); e.stopImmediatePropagation();
  const name = (document.getElementById('reg-name').value || '').trim().replace(/\s+/g, ' ');
  const email = (document.getElementById('reg-email').value || '').trim().toLowerCase();
  const pin = (document.getElementById('reg-pin').value || '').trim();
  if (name.length < 3) return dnRegErr(form, 'Enter your full name (at least 3 letters).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return dnRegErr(form, 'Enter a valid email address.');
  if (!/^\d{4}$/.test(pin)) return dnRegErr(form, 'PIN must be exactly 4 digits.');
  if (email === String(SUPER_ADMIN_EMAIL).toLowerCase()) return dnRegErr(form, 'This email is reserved.');
  if (dnNameEmailTaken(name, email, null)) return dnRegErr(form, 'This email or name is already registered. Each email and name can be used only once.');
  dnRegErr(form, 'Checking...');
  if (!navigator.onLine) return dnRegErr(form, 'Internet is required to create an account. Register once online, then the app works offline.');
  const ex = await dnCloudExists(email, name);
  if (ex === null) return dnRegErr(form, 'Could not reach the online database. Check your internet and try again.');
  if (ex) return dnRegErr(form, 'This email or name is already registered. Each email and name can be used only once.');
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  dnPending = { name, email, pin, hash: await dnSha(code + '|' + email), exp: Date.now() + 600000, tries: 0 };
  dnRegErr(form, '');
  dnShowVerify(code);
}, true);

function dnShowVerify(code) {
  document.getElementById('dn-verify')?.remove();
  const d = document.createElement('div');
  d.id = 'dn-verify';
  d.style.cssText = 'position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(4,4,4,.9);backdrop-filter:blur(12px);';
  d.innerHTML = '<div style="width:100%;max-width:400px;text-align:center;padding:26px 22px;border-radius:26px;background:linear-gradient(145deg,rgba(14,14,14,.97),rgba(36,10,18,.97));border:1.5px solid #FF1744;color:#fff;font-family:system-ui,sans-serif;">' +
    '<div style="font-size:12px;letter-spacing:2px;color:#D4AF37;font-weight:800;">ACCOUNT VERIFICATION</div>' +
    '<div style="font-size:13px;color:#C0C0C0;margin:10px 0 4px;">One-time code for <b style="color:#fff">' + dnEsc(dnPending.email) + '</b></div>' +
    '<div style="font-size:36px;font-weight:900;letter-spacing:8px;font-family:monospace;color:#FFD700;margin:8px 0;">' + code.slice(0, 3) + ' ' + code.slice(3) + '</div>' +
    '<div style="font-size:11px;color:#C0C0C0;margin-bottom:12px;">Shown only once. Valid for 10 minutes and works one time.</div>' +
    '<input id="vf-code" inputmode="numeric" maxlength="6" placeholder="Enter the code" style="width:100%;padding:13px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(192,192,192,.4);color:#fff;font-size:18px;text-align:center;letter-spacing:6px;outline:none;">' +
    '<div id="vf-err" style="color:#FF1744;font-size:12px;font-weight:700;min-height:18px;margin:8px 0;"></div>' +
    '<button id="vf-ok" style="width:100%;padding:14px;border:0;border-radius:14px;background:linear-gradient(135deg,#FF1744,#C4002B);color:#fff;font-weight:900;font-size:15px;cursor:pointer;">Verify and create account</button>' +
    '<button id="vf-cancel" style="width:100%;padding:12px;margin-top:8px;border:1px solid rgba(192,192,192,.4);border-radius:14px;background:transparent;color:#C0C0C0;font-weight:800;font-size:13px;cursor:pointer;">Cancel</button></div>';
  document.body.appendChild(d);
  const err = (m) => { d.querySelector('#vf-err').textContent = m; };
  d.querySelector('#vf-cancel').onclick = () => { dnPending = null; d.remove(); };
  d.querySelector('#vf-ok').onclick = async () => {
    if (!dnPending) { d.remove(); return; }
    if (Date.now() > dnPending.exp) { dnPending = null; err('Code expired. Cancel and register again.'); return; }
    const entered = (d.querySelector('#vf-code').value || '').trim();
    dnPending.tries++;
    if (dnPending.tries > 5) { dnPending = null; d.remove(); return; }
    if ((await dnSha(entered + '|' + dnPending.email)) !== dnPending.hash) { err('Wrong code. Attempts left: ' + (5 - dnPending.tries)); return; }
    const p = dnPending; dnPending = null;
    if (dnNameEmailTaken(p.name, p.email, null)) { d.remove(); return; }
    const prog = dnRing();
    const np = await registerClientProfile({ name: p.name, email: p.email, pin: p.pin }, state.settings);
    const rc = await dnCloudPush(np);
    if (!rc.ok) { prog.close(); try { await deleteProfileLocal(np.id); } catch (e1) {} err(rc.status === 409 ? 'This email is already registered.' : rc.status === 0 ? 'No internet. Connect and register again.' : 'Online database is not ready (' + rc.status + '). Contact the administrator.'); return; }
    state.profiles.push(np);
    dnMarkUsed(p.email, p.name);
    await prog.done();
    try { localStorage.setItem('dn_tour_' + np.id, 'pending'); localStorage.setItem('dn_wn_v9', '1'); localStorage.removeItem('dn_regd'); } catch (e2) {}
    state.activeUser = np; state.isAuthenticated = true; state.dashTab = 'home'; state.errorMsg = '';
    d.remove();
    render();
  };
}

/* ---- page controls ---- */
document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'q-search') {
    const v = e.target.value.trim().toLowerCase();
    document.querySelectorAll('[data-q-item]').forEach(el => { el.style.display = !v || el.dataset.q.includes(v) ? '' : 'none'; });
  }
});

document.addEventListener('change', async (e) => {
  const id = e.target && e.target.id;
  if (!state.settings) return;
  const m = (txt) => { const el = document.getElementById('rm-status'); if (el) el.textContent = txt; };
  if (id === 'rm-repeat') { await dnSaveNotif({ repeatCount: parseInt(e.target.value, 10) }); m('Saved: each reminder repeats ' + e.target.value + ' time(s).'); }
  if (id === 'rm-every') { await dnSaveNotif({ repeatEvery: parseInt(e.target.value, 10) }); m('Saved: repeat every ' + e.target.value + ' minutes.'); }
  if (id === 'rm-snooze') { await dnSaveNotif({ snoozeMin: parseInt(e.target.value, 10) }); m('Saved: default snooze ' + e.target.value + ' minutes.'); }
});

document.addEventListener('click', async (e) => {
  const q = (s) => e.target.closest && e.target.closest(s);
  if (!state.settings) return;
  const go = q('.dn-go');
  if (go) { state.dashTab = go.dataset.tab; render(); window.scrollTo(0, 0); return; }

  const qo = q('[data-q-open]');
  if (qo) { P.quranOpen(parseInt(qo.dataset.qOpen, 10), render); window.scrollTo(0, 0); return; }
  if (q('[data-q-back]')) { P.quranClose(render); return; }
  const qs = q('[data-q-step]');
  if (qs) { P.quranStep(parseInt(qs.dataset.qStep, 10), render); window.scrollTo(0, 0); return; }
  const qf = q('[data-q-font]');
  if (qf) { const p = P.qPrefs(); const n = Math.min(56, Math.max(20, p.fontSize + parseInt(qf.dataset.qFont, 10))); P.qSetPrefs({ fontSize: n }); document.querySelectorAll('.q-ar').forEach(el => { el.style.fontSize = n + 'px'; }); return; }
  const qt = q('[data-q-tr]');
  if (qt) { const on = !P.qPrefs().tr; P.qSetPrefs({ tr: on }); document.querySelectorAll('.q-tr').forEach(el => { el.style.display = on ? '' : 'none'; }); qt.style.background = on ? 'var(--red)' : 'rgba(255,255,255,0.08)'; return; }
  const qp = q('[data-q-play]');
  if (qp) { P.qPlay(parseInt(qp.dataset.qPlay, 10)); return; }
  if (q('#q-listen')) { P.qPlay(0); return; }
  if (q('#q-stop')) { P.qStop(); return; }
  if (q('#q-retry')) { P.quranRetry(render); return; }

  if (q('#qb-start')) { P.qiblaStart(P.qiblaBearing(state.settings.lat, state.settings.lng)); return; }

  const tb = q('[data-tb]');
  if (tb) {
    const a = tb.dataset.tb;
    if (a === 'tap') P.tasbihTap();
    else { if (a === 'reset') P.tasbihReset(); else P.tasbihTarget(parseInt(a, 10)); render(); }
    return;
  }
  const ck = q('[data-dn-check]');
  if (ck) { P.toggleCheck(ck.dataset.dnCheck); render(); return; }

  const rmSt = (m) => { const el = document.getElementById('rm-status'); if (el) el.textContent = m; };
  if (q('#rm-test-overlay')) { dnReminderShow({ kind: 'reminder', title: 'Test reminder', body: 'This is how your reminders will appear on every device.' }); return; }
  if (q('#rm-add')) {
    const title = (document.getElementById('rm-title').value || '').trim();
    const time = document.getElementById('rm-time').value;
    const days = document.getElementById('rm-days').value;
    if (!title || !time) { rmSt('Enter a name and a time.'); return; }
    state.settings.customReminders = (state.settings.customReminders || []).concat([{ id: 'cr-' + Date.now(), title, time, days, enabled: true }]);
    await saveSettings(state.settings); render(); return;
  }
  const rd = q('[data-rm-del]');
  if (rd) { state.settings.customReminders = (state.settings.customReminders || []).filter(r => r.id !== rd.dataset.rmDel); await saveSettings(state.settings); render(); return; }
  const rt = q('[data-rm-toggle]');
  if (rt) { const r = (state.settings.customReminders || []).find(x => x.id === rt.dataset.rmToggle); if (r) { r.enabled = !r.enabled; await saveSettings(state.settings); render(); } return; }
  const rx = q('[data-rm-test]');
  if (rx) { const r = (state.settings.customReminders || []).find(x => x.id === rx.dataset.rmTest); if (r) dnReminderShow({ kind: 'reminder', title: r.title, body: 'Test of your reminder.' }); return; }

  const pfSt = (m) => { const el = document.getElementById('pf-status'); if (el) el.textContent = m; };
  if (q('#pf-save')) {
    const u = state.activeUser; if (!u) return;
    const name = (document.getElementById('pf-name').value || '').trim().replace(/\s+/g, ' ');
    const email = u.role === 'superadmin' ? u.email : (document.getElementById('pf-email').value || '').trim().toLowerCase();
    if (name.length < 3) { pfSt('Enter your full name.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { pfSt('Enter a valid email.'); return; }
    if (dnNameEmailTaken(name, email, u.id)) { pfSt('Another profile already uses that name or email.'); return; }
    u.name = name; u.email = email;
    const me = state.profiles.find(p => p.id === u.id); if (me) { me.name = name; me.email = email; }
    dnSetOverride(u.id, { name, email });
    dnMarkUsed(email, name);
    render(); pfSt('Profile saved.'); return;
  }
  if (q('#pf-chpin')) {
    const u = state.activeUser; if (!u) return;
    const o = (document.getElementById('pf-old').value || '').trim(), n = (document.getElementById('pf-new').value || '').trim();
    if (o !== u.pin) { pfSt('Current PIN is wrong.'); return; }
    if (!/^\d{4}$/.test(n)) { pfSt('New PIN must be exactly 4 digits.'); return; }
    u.pin = n; const me = state.profiles.find(p => p.id === u.id); if (me) me.pin = n;
    dnSetOverride(u.id, { pin: n });
    document.getElementById('pf-old').value = ''; document.getElementById('pf-new').value = '';
    pfSt('PIN changed.'); return;
  }
  if (q('#pf-locate')) { await autoLocate(); render(); return; }
});

/* dn-pro-layer: themes, confirm cards, forced notifications, report, compass, offline */
const _dnRender = render;
render = function () { _dnRender(); try { dnAfterRender(); } catch {} };
function dnAfterRender() {
  if (state.isAuthenticated && state.dashTab === 'qibla') CP.mount(state.settings); else CP.stop();
  dnGateCheck();
}

let dnGateSkip = false;
function dnGateCheck() {
  const need = state.isAuthenticated && state.settings && ('Notification' in window) && Notification.permission !== 'granted' && notifCfg(state.settings).forceGate !== false && !dnGateSkip;
  if (!need) { const el = document.getElementById('dn-gate'); if (el) el.remove(); return; }
  UI.showGate({
    perm: Notification.permission,
    onAllow: async () => {
      await setupDeviceAccess(); await requestNotifPermission(); dnGateCheck();
      if (Notification.permission === 'granted') { pushStatus(); UI.toast('Notifications are on'); }
    },
    onSkip: () => { dnGateSkip = true; dnGateCheck(); }
  });
}
setInterval(dnGateCheck, 1500);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') dnGateCheck(); });

setInterval(() => {
  const el = document.getElementById('hero-clock');
  if (el) el.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  const b = document.getElementById('hero-bar');
  if (b) { const s0 = +b.dataset.s, e0 = +b.dataset.e; b.style.width = Math.max(0, Math.min(100, (Date.now() - s0) / (e0 - s0) * 100)) + '%'; }
}, 1000);

const DN_CONFIRM = [
  ['#pf-save', 'Save profile changes?', 'Your name and email will be updated.'],
  ['#pf-chpin, #dn-chpin-btn', 'Change your PIN?', 'You will use the new PIN the next time you log in.'],
  ['.dn-reset-pin', 'Reset this client PIN?', 'The client must use the new PIN to log in.'],
  ['.del-profile-btn', 'Delete this profile?', 'The account will be removed from this device. This cannot be undone.', true],
  ['.del-rem-btn, [data-rm-del]', 'Delete this reminder?', 'It will stop ringing.', true],
  ['[data-rm-toggle]', 'Turn this reminder on or off?', 'The change applies immediately.'],
  ['#rm-add', 'Add this reminder?', 'It will ring at the time you chose.'],
  ['[data-nc-toggle]', 'Change this notification setting?', 'The new setting applies immediately.'],
  ['[data-nc-prayer]', 'Change prayer notifications?', 'This prayer will be switched on or off for notifications.'],
  ['#dn-nc-save-mins', 'Save reminder times?', 'Reminders before every prayer will use these minutes.'],
  ['#dn-nc-save-tpl', 'Save notification wording?', 'All notifications will use your new wording.'],
  ['#dn-nc-reset-tpl', 'Reset the wording?', 'The original notification wording will be restored.'],
  ['#dn-cl-save', 'Save the database connection?', 'The app will use these cloud details.'],
  ['#dn-cl-auto', 'Switch cloud auto-sync?', 'Backups will start or stop automatically.'],
  ['#logout-btn', 'Log out now?', 'You will return to the login screen.'],
  ['.toggle-alarm-btn', 'Change this prayer alarm?', 'The Adhan for this prayer will be switched on or off.'],
  ['.toggle-worship-btn', 'Change this worship reminder?', 'The reminder will be switched on or off.'],
  ['#dn-vibe-toggle', 'Change vibration?', 'Vibration during the Adhan will be switched.'],
  ['.city-preset-btn', 'Change your location?', 'Prayer times will be recalculated for this city.'],
  ['#pf-locate', 'Detect your location?', 'The app will ask your device for GPS and update prayer times.'],
  ['[data-theme-set]', 'Apply this appearance?', 'The look of the whole app will change.'],
  ['.lang-btn', 'Change language?', 'The app language will change.']
];
document.addEventListener('click', (e) => {
  if (window.__dnBypass || !state.isAuthenticated) return;
  const tg = e.target.closest && e.target.closest('button');
  if (!tg || tg.closest('#dn-confirm') || tg.closest('#dn-gate')) return;
  for (const [sel, title, msg, danger] of DN_CONFIRM) {
    if (tg.matches(sel)) {
      e.preventDefault(); e.stopImmediatePropagation();
      UI.confirmCard({ title, message: msg, danger, confirmText: danger ? 'Yes, delete' : 'Confirm' }).then(ok => {
        if (ok && document.contains(tg)) { window.__dnBypass = true; try { tg.click(); } finally { window.__dnBypass = false; } }
      });
      return;
    }
  }
}, true);

document.addEventListener('change', async (e) => {
  if (e.target && e.target.id === 'q-reciter') { P.qSetPrefs({ reciter: e.target.value }); UI.toast('Reciter changed'); }
});

document.addEventListener('click', async (e) => {
  const q = (s) => e.target.closest && e.target.closest(s);
  if (!state.settings) return;
  const ts = q('[data-theme-set]');
  if (ts) { const [k, v] = ts.dataset.themeSet.split(':'); TH.setTheme({ [k]: k === 'scale' ? parseFloat(v) : v }); render(); UI.toast('Appearance updated'); return; }
  if (q('[data-theme-cycle]')) {
    const order = ['classic', 'light', 'dim', 'dark', 'auto'], nx = order[(order.indexOf(TH.getTheme().mode) + 1) % order.length];
    TH.setTheme({ mode: nx }); render(); UI.toast('Theme: ' + nx); return;
  }
  const qp = q('[data-q-paper]'); if (qp) { P.qSetPrefs({ paperTone: qp.dataset.qPaper }); render(); return; }
  const qfn = q('[data-q-qfont]'); if (qfn) { P.qSetPrefs({ qfont: qfn.dataset.qQfont || qfn.dataset.qqfont }); render(); return; }
  const qv = q('[data-q-view]'); if (qv) { P.qSetPrefs({ paper: qv.dataset.qView === 'paper' }); render(); return; }
  if (q('#cp-locate')) { await autoLocate(); render(); return; }
  const rr = q('[data-rp-range]'); if (rr) { state.rpRange = rr.dataset.rpRange; render(); return; }
  const pm = q('[data-pray-mark]'); if (pm) { RP.togglePrayed(pm.dataset.prayMark); render(); return; }
  if (q('#rp-print')) { window.print(); return; }
  if (q('#rp-share')) {
    const txt = RP.textSummary({ state, range: state.rpRange || '7' });
    try { if (navigator.share) await navigator.share({ title: 'DADA NOOR report', text: txt }); else { await navigator.clipboard.writeText(txt); UI.toast('Summary copied'); } } catch {}
    return;
  }
  const tp = q('[data-tone-play]'); if (tp) { UI.playTone(tp.dataset.tonePlay); return; }
  const tk = q('[data-tone-pick]'); if (tk) { await dnSaveNotif({ tone: tk.dataset.tonePick }); UI.playTone(tk.dataset.tonePick); render(); UI.toast('Reminder sound saved'); return; }
  if (q('#off-check')) {
    const box = document.getElementById('off-res'); if (box) box.textContent = 'Checking...';
    const rows = await TH.offlineCheck();
    if (box) box.innerHTML = rows.map(([l, ok, d]) => '<div style="display:flex;align-items:center;gap:.5rem;">' + ico(ok ? 'check' : 'x' in {} ? 'minus' : 'minus', 15) + '<span style="color:' + (ok ? '#1fb868' : '#FF1744') + ';font-weight:800;">' + (ok ? 'Ready' : 'Not yet') + '</span><span>' + l + (d ? ' (' + d + ')' : '') + '</span></div>').join('');
    return;
  }
  if (q('#off-refresh')) {
    try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) { await reg.update(); (reg.active || navigator.serviceWorker.controller) && (reg.active || navigator.serviceWorker.controller).postMessage('refresh'); } } catch {}
    UI.toast('Refreshing offline files'); return;
  }
});

/* dn-ongoing: always-on prayer card, returns if cleared, shows the next two tasks */
function dnPushStatus() {
  if (!state.settings) return;
  const cfg = notifCfg(state.settings);
  if (cfg.persistent === false) return;
  const now = new Date();
  const sch = computePrayers(state.settings.lat, state.settings.lng, now, state.settings.method, state.settings.asrMethod, state.settings.adjustments);
  const ag = P.dnAgenda(state.settings, sch, now, t);
  const ln = (i) => i.label + '  ' + fmt(i.time);
  let title, first, more = [];
  if (ag.length) {
    title = 'Next:  ' + ln(ag[0]);
    first = ag.length > 1 ? 'Then:  ' + ag.slice(1, 3).map(ln).join('   |   ') : 'Nothing else is scheduled today';
    more = ag.slice(0, 5).map(i => '- ' + i.label + '   ' + fmt(i.time) + '   (in ' + P.rel(i.time - now) + ')');
  } else {
    title = 'Next:  ' + t(sch.nextPrayer) + '  ' + fmt(sch.nextPrayerTime);
    first = 'All of today\'s tasks are complete';
  }
  const row = sch.list.filter(p => p.key !== 'sunrise').map(p => t(p.key) + ' ' + fmt(p.time)).join('   |   ');
  const body = [first].concat(more.length ? ['Upcoming today:'] : [], more, [row, state.settings.locationName]).join('\n');
  notifyStatusRich(title, body);
}

async function dnEnsureStatus() {
  try {
    if (!state.settings || notifState() !== 'granted') return;
    if (notifCfg(state.settings).persistent === false) return;
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return;
    const list = await reg.getNotifications({ tag: 'dn-status' });
    if (!list.length) dnPushStatus();
  } catch {}
}
setInterval(dnEnsureStatus, 8000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') dnEnsureStatus(); });
window.addEventListener('focus', dnEnsureStatus);
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.ready.then(async (reg) => {
    try { if ('periodicSync' in reg) await reg.periodicSync.register('dn-keepalive', { minInterval: 15 * 60 * 1000 }); } catch {}
  }).catch(() => {});
}

/* dn-next-card: welcome card with the next action, plus page persistence after refresh */
(function () {
  if (document.getElementById('dn-next-css')) return;
  const s = document.createElement('style');
  s.id = 'dn-next-css';
  s.textContent = '.dn-nx{position:relative;overflow:hidden;border-radius:1.7rem;padding:1.15rem;color:#fff;background:radial-gradient(110% 90% at 0% 0%,var(--red-glow),transparent 60%),linear-gradient(145deg,#101018,#1d0d14);border:1.5px solid rgba(255,255,255,.18);box-shadow:0 20px 50px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.2)}' +
    '.dn-nx.gold{background:radial-gradient(110% 90% at 0% 0%,rgba(212,175,55,.5),transparent 60%),linear-gradient(145deg,#0c0a05,#1e1608);border-color:rgba(255,215,0,.55)}' +
    '.dn-nx-top{display:flex;gap:.85rem;align-items:center}' +
    '.dn-nx-ic{width:56px;height:56px;border-radius:17px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(145deg,var(--red),#2a0a12);box-shadow:0 0 24px var(--red-glow);border:1px solid rgba(255,255,255,.3)}' +
    '.dn-nx-w{font-size:.72rem;color:#c9ccd6;letter-spacing:.4px}' +
    '.dn-nx-k{display:inline-block;margin:.2rem 0;padding:.14rem .55rem;border-radius:2rem;font-size:.6rem;font-weight:800;letter-spacing:.8px;text-transform:uppercase;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);color:#FFD700}' +
    '.dn-nx-t{font-size:1.12rem;font-weight:900;line-height:1.25}' +
    '.dn-nx-m{font-size:.8rem;color:#d7d9e0;line-height:1.6;margin-top:.7rem}' +
    '.dn-nx-btn{width:100%;margin-top:.9rem;padding:.85rem;border:0;border-radius:1rem;background:linear-gradient(135deg,var(--red),color-mix(in srgb,var(--red) 62%,#000));color:#fff;font-weight:900;font-size:.9rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:.5rem;box-shadow:0 10px 26px var(--red-glow)}' +
    '.dn-nx-up{margin-top:.85rem;padding-top:.7rem;border-top:1px solid rgba(255,255,255,.14);font-size:.74rem;color:#c9ccd6;line-height:1.7}';
  document.head.appendChild(s);
})();

function dnNextCard(c) {
  try {
    const now = state.now || new Date();
    const sch = c.schedule, ag = c.agenda || [];
    const name = String((state.activeUser && state.activeUser.name) || '').trim().split(' ')[0];
    const isSuper = state.activeUser && state.activeUser.role === 'superadmin';
    const chk = P.getChecks(), prayed = RP.getPrayed();
    const FARD = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    const gl = (k) => (sch.list.find(x => x.key === k) || {}).time;
    const h = now.getHours();
    const hello = (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + (name ? ', ' + name : '');
    let a = null, skip = 0;

    if (!a && 'Notification' in window && Notification.permission !== 'granted') {
      a = { ic: 'bell', k: 'Do this first', title: 'Turn on notifications', msg: 'So the Adhan and your reminders can reach you, even when the screen is off.', btn: 'Allow notifications', attr: 'id="dn-next-notif"' };
    }
    if (!a && FARD.includes(sch.nextPrayer) && (sch.nextPrayerTime - now) / 60000 <= 30) {
      a = { ic: 'clock', k: 'Prayer is near', title: 'Prepare for ' + t(sch.nextPrayer), msg: t(sch.nextPrayer) + ' is at ' + fmt(sch.nextPrayerTime) + ', in ' + P.rel(sch.nextPrayerTime - now) + '. Make wudu and get ready.', btn: 'Open prayer times', tab: 'prayers' };
    }
    if (!a) {
      for (let i = FARD.length - 1; i >= 0; i--) {
        const k = FARD[i], tm = gl(k);
        if (tm && tm <= now && now - tm < 3 * 3600000 && !prayed[k]) {
          a = { ic: 'check', k: 'Keep your record', title: 'Have you prayed ' + t(k) + '?', msg: t(k) + ' was at ' + fmt(tm) + '. Tap below once you have prayed it.', btn: 'Mark ' + t(k) + ' as prayed', attr: 'data-pray-mark="' + k + '"' };
          break;
        }
      }
    }
    const fajr = gl('fajr'), dh = gl('dhuhr'), asr = gl('asr'), isha = gl('isha');
    if (!a && fajr && dh && now >= fajr && now < dh && !chk.adhkarM) a = { ic: 'sun', k: 'Morning', title: 'Read your morning adhkar', msg: 'Start the day with remembrance of Allah.', btn: 'Mark morning adhkar done', attr: 'data-dn-check="adhkarM"' };
    if (!a && sch.duha && dh && now >= sch.duha && now.getTime() < dh.getTime() - 25 * 60000 && !chk.duha) a = { ic: 'sun', k: 'Sunnah', title: 'Pray Salatul Duha', msg: 'The Duha prayer is best prayed now, before Dhuhr.', btn: 'Mark Duha done', attr: 'data-dn-check="duha"' };
    if (!a && asr && isha && now >= asr && now < isha && !chk.adhkarE) a = { ic: 'moon', k: 'Evening', title: 'Read your evening adhkar', msg: 'Protect your evening with remembrance of Allah.', btn: 'Mark evening adhkar done', attr: 'data-dn-check="adhkarE"' };
    if (!a && !chk.quran) {
      let pg = 1; try { pg = JSON.parse(localStorage.getItem('dn_mushaf') || '{}').page || 1; } catch {}
      a = { ic: 'book', k: 'Today\'s habit', title: 'Read some Quran', msg: 'Continue from page ' + pg + '. Tick it in the checklist when you finish.', btn: 'Continue reading', tab: 'quran' };
    }
    if (!a && ag.length) { a = { ic: 'bell', k: 'Coming up', title: ag[0].label, msg: 'At ' + fmt(ag[0].time) + ', in ' + P.rel(ag[0].time - now) + '.', btn: 'Open reminders', tab: 'reminders' }; skip = 1; }
    if (!a) a = { ic: 'beads', k: 'All done', title: 'You are on track today', msg: 'Everything for today is complete. Fill the time with dhikr.', btn: 'Open tasbih', tab: 'tasbih' };

    const up = ag.slice(skip, skip + 2).map(i => dnEsc(i.label) + '  ' + fmt(i.time) + '  (in ' + P.rel(i.time - now) + ')').join('<br>');
    const btn = a.tab
      ? '<button class="dn-go dn-nx-btn" data-tab="' + a.tab + '">' + ico('chevR', 16) + ' ' + dnEsc(a.btn) + '</button>'
      : '<button class="dn-nx-btn" ' + a.attr + '>' + ico('check', 16) + ' ' + dnEsc(a.btn) + '</button>';
    return '<div class="dn-nx' + (isSuper ? ' gold' : '') + '"><div class="dn-nx-top"><div class="dn-nx-ic">' + ico(a.ic, 27) + '</div><div><div class="dn-nx-w">' + dnEsc(hello) + '. Welcome back.</div><span class="dn-nx-k">' + dnEsc(a.k) + '</span><div class="dn-nx-t">' + dnEsc(a.title) + '</div></div></div>' +
      '<div class="dn-nx-m">' + dnEsc(a.msg) + '</div>' + btn + (up ? '<div class="dn-nx-up"><b style="color:#FFD700;">Then:</b><br>' + up + '</div>' : '') + '</div>';
  } catch (err) { return ''; }
}

document.addEventListener('click', async (e) => {
  if (!(e.target.closest && e.target.closest('#dn-next-notif'))) return;
  await setupDeviceAccess(); await requestNotifPermission();
  if (Notification.permission === 'granted') { pushStatus(); UI.toast('Notifications are on'); }
  render();
});

setInterval(() => {
  if (state.isAuthenticated && state.dashTab === 'home' && !document.getElementById('dn-overlay') && !document.getElementById('dn-confirm') && !document.getElementById('dn-gate')) render();
}, 30000);

/* ---- stay on the same page after refresh ---- */
const DN_SESS = 'dn_session';
let dnSessReady = false;
function dnSessSave() {
  if (!dnSessReady) return;
  try {
    if (state.isAuthenticated && state.activeUser) localStorage.setItem(DN_SESS, JSON.stringify({ id: state.activeUser.id, tab: state.dashTab, y: Math.round(window.scrollY) }));
    else localStorage.removeItem(DN_SESS);
  } catch {}
}
const _dnRenderS = render;
render = function () { _dnRenderS(); try { dnSessSave(); } catch {} };
let dnScrollT = 0;
window.addEventListener('scroll', () => { clearTimeout(dnScrollT); dnScrollT = setTimeout(dnSessSave, 300); }, { passive: true });
(function dnSessRestore() {
  let sess = null;
  try { sess = JSON.parse(localStorage.getItem(DN_SESS) || 'null'); } catch {}
  if (!sess || !sess.id) { dnSessReady = true; return; }
  let tries = 0;
  const iv = setInterval(() => {
    tries++;
    if (state.settings && state.profiles && state.profiles.length) {
      clearInterval(iv);
      const u = state.profiles.find(p => p.id === sess.id);
      dnSessReady = true;
      if (u) {
        state.activeUser = u; state.isAuthenticated = true; state.dashTab = sess.tab || 'home'; state.errorMsg = '';
        render();
        setTimeout(() => window.scrollTo(0, sess.y || 0), 80);
      }
    } else if (tries > 100) { clearInterval(iv); dnSessReady = true; }
  }, 100);
})();

/* dn-compact-welcome: shorter Home page and a 5-second welcome popup after login */
(function () {
  if (document.getElementById('dn-compact-css')) return;
  const s = document.createElement('style');
  s.id = 'dn-compact-css';
  s.textContent =
    '.dn-home{gap:.7rem!important}' +
    '.dn-home>.noor-glass-card{padding:1rem!important;border-radius:1.4rem!important}' +
    '.dn-home .dn-hero{padding:.95rem .95rem .85rem;border-radius:1.5rem}' +
    '.dn-home .dn-avatar{width:48px;height:48px;font-size:1.2rem}' +
    '.dn-home .dn-name{font-size:1.02rem}' +
    '.dn-home .dn-clock{font-size:1.9rem;margin:.55rem 0 .05rem}' +
    '.dn-home .dn-next{margin-top:.6rem;padding:.6rem .75rem}' +
    '.dn-tiles{padding:.8rem!important}' +
    '.dn-tiles>div{grid-template-columns:repeat(4,1fr)!important;gap:.4rem!important}' +
    '.dn-tiles .dn-go{padding:.55rem .15rem!important;gap:.3rem!important;border-radius:1rem!important}' +
    '.dn-tiles .dn-go>span:first-child{width:38px!important;height:38px!important;border-radius:12px!important}' +
    '.dn-tiles .dn-go>span:last-child{font-size:.62rem!important;line-height:1.2;text-align:center}' +
    '.dn-acc>:first-child{position:relative;cursor:pointer;padding-right:1.6rem}' +
    '.dn-acc>:first-child::after{content:"";position:absolute;right:.25rem;top:.3rem;width:.5rem;height:.5rem;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(225deg);transition:transform .2s}' +
    '.dn-acc.dn-closed>:first-child{margin-bottom:0!important}' +
    '.dn-acc.dn-closed>:first-child::after{transform:rotate(45deg)}' +
    '.dn-acc.dn-closed>:not(:first-child){display:none!important}' +
    '#dn-welcome{position:fixed;left:12px;right:12px;top:12px;z-index:100003;max-width:460px;margin:0 auto;animation:dnWin .35s cubic-bezier(.2,.9,.3,1.1)}' +
    '#dn-welcome .dn-nx{box-shadow:0 24px 60px rgba(0,0,0,.55)}' +
    '#dn-welcome-x{position:absolute;top:8px;right:10px;z-index:2;width:30px;height:30px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.35);color:#fff;font-size:18px;line-height:1;cursor:pointer}' +
    '#dn-welcome-bar{position:absolute;left:0;bottom:0;height:4px;width:100%;background:linear-gradient(90deg,#FFD700,var(--red));transform-origin:left;animation:dnBar 5s linear forwards;border-radius:0 0 1.7rem 1.7rem}' +
    '@keyframes dnWin{from{opacity:0;transform:translateY(-24px) scale(.96)}to{opacity:1;transform:none}}' +
    '@keyframes dnBar{from{transform:scaleX(1)}to{transform:scaleX(0)}}';
  document.head.appendChild(s);
})();

function dnHomeCompact() {
  if (!state.isAuthenticated || state.dashTab !== 'home') return;
  const col = document.querySelector('main > div');
  if (!col) return;
  col.classList.add('dn-home');
  let open = {};
  try { open = JSON.parse(localStorage.getItem('dn_home_open') || '{}'); } catch {}
  col.querySelectorAll(':scope > .noor-glass-card').forEach(card => {
    if (card.querySelector('.dn-go[data-tab]')) { card.classList.add('dn-tiles'); return; }
    const h = card.querySelector('h3');
    if (!h) return;
    const txt = h.textContent;
    const key = /Upcoming/.test(txt) ? 'up' : /Checklist/.test(txt) ? 'chk' : /Prayer Times/.test(txt) ? 'pt' : null;
    if (!key) return;
    card.classList.add('dn-acc');
    card.dataset.acc = key;
    const isOpen = open[key] === undefined ? key === 'pt' : open[key];
    card.classList.toggle('dn-closed', !isOpen);
  });
}

document.addEventListener('click', (e) => {
  const hd = e.target.closest && e.target.closest('.dn-acc > :first-child');
  if (!hd) return;
  const card = hd.parentElement;
  card.classList.toggle('dn-closed');
  let open = {};
  try { open = JSON.parse(localStorage.getItem('dn_home_open') || '{}'); } catch {}
  open[card.dataset.acc] = !card.classList.contains('dn-closed');
  try { localStorage.setItem('dn_home_open', JSON.stringify(open)); } catch {}
});

function dnShowWelcome() {
  try {
    if (!state.isAuthenticated || !state.settings) return;
    document.getElementById('dn-welcome')?.remove();
    const now = new Date();
    state.now = now;
    const sch = computePrayers(state.settings.lat, state.settings.lng, now, state.settings.method, state.settings.asrMethod, state.settings.adjustments);
    const ag = P.dnAgenda(state.settings, sch, now, t);
    const html = dnNextCard({ schedule: sch, agenda: ag });
    if (!html) return;
    const d = document.createElement('div');
    d.id = 'dn-welcome';
    d.innerHTML = html + '<button id="dn-welcome-x" aria-label="Close">&times;</button><div id="dn-welcome-bar"></div>';
    document.body.appendChild(d);
    const close = () => { clearTimeout(tm); d.remove(); };
    const tm = setTimeout(close, 5000);
    d.addEventListener('click', (ev) => { if (ev.target.closest('button')) setTimeout(close, 0); });
  } catch {}
}

let dnWasAuth = false, dnSkipFirst = false;
try { dnSkipFirst = !!localStorage.getItem('dn_session'); } catch {}
setTimeout(() => { dnSkipFirst = false; }, 12000);
const _dnRenderC = render;
render = function () {
  _dnRenderC();
  try { dnHomeCompact(); } catch {}
  try {
    if (state.isAuthenticated && !dnWasAuth) {
      dnWasAuth = true;
      if (dnSkipFirst) dnSkipFirst = false; else setTimeout(dnShowWelcome, 400);
    } else if (!state.isAuthenticated) {
      dnWasAuth = false;
      document.getElementById('dn-welcome')?.remove();
    }
  } catch {}
};

/* dn-instant-alarm: exact-time Adhan, keep-alive, notification dropdown */
(function () {
  if (document.getElementById('dn-nb-css')) return;
  const s = document.createElement('style');
  s.id = 'dn-nb-css';
  s.textContent =
    '.dn-nb{margin:.7rem 0;border-radius:1.4rem;color:#fff;overflow:hidden;background:radial-gradient(110% 120% at 0% 0%,var(--red-glow),transparent 60%),linear-gradient(145deg,#101018,#1d0d14);border:1.5px solid rgba(255,255,255,.18);box-shadow:0 14px 36px rgba(0,0,0,.35)}' +
    '.dn-nb-h{width:100%;display:flex;align-items:center;gap:.7rem;padding:.7rem .85rem;background:none;border:0;color:inherit;cursor:pointer;text-align:left}' +
    '.dn-nb-ic{width:38px;height:38px;border-radius:12px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(145deg,var(--red),#2a0a12);box-shadow:0 0 16px var(--red-glow)}' +
    '.dn-nb-t{flex:1;min-width:0}.dn-nb-t b{display:block;font-size:.84rem}.dn-nb-t span{display:block;font-size:.68rem;color:#c9ccd6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.dn-nb-badge{font-size:.6rem;font-weight:800;padding:.18rem .55rem;border-radius:2rem;border:1px solid currentColor;white-space:nowrap}' +
    '.dn-nb-ar{display:inline-flex;transition:transform .25s}.dn-nb.open .dn-nb-ar{transform:rotate(90deg)}' +
    '.dn-nb-b{display:none;padding:0 .85rem .85rem}.dn-nb.open .dn-nb-b{display:block}.dn-nb.anim .dn-nb-b{animation:dnNbIn .28s ease}' +
    '@keyframes dnNbIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}' +
    '.dn-nb-nx{padding:.7rem .8rem;border-radius:1rem;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16);margin-bottom:.6rem}' +
    '.dn-nb-nx small{font-size:.6rem;letter-spacing:1px;color:#bbb}.dn-nb-nx div{font-size:1.02rem;font-weight:900;margin-top:.1rem}' +
    '.dn-nb-g{display:grid;grid-template-columns:1fr 1fr;gap:.45rem;margin-bottom:.6rem}' +
    '.dn-nb-btn{padding:.65rem .5rem;border:1px solid rgba(255,255,255,.28);border-radius:.85rem;background:rgba(255,255,255,.08);color:#fff;font-weight:800;font-size:.72rem;cursor:pointer}' +
    '.dn-nb-btn.on{background:var(--red);border-color:transparent}' +
    '.dn-nb-h4{font-size:.7rem;font-weight:900;color:#FFD700;margin:.5rem 0 .3rem;letter-spacing:.5px}' +
    '.dn-nb-row{display:flex;justify-content:space-between;gap:.5rem;padding:.42rem 0;border-bottom:1px solid rgba(255,255,255,.1);font-size:.74rem;line-height:1.4}.dn-nb-row span:last-child{color:#c9ccd6;white-space:nowrap}' +
    '.dn-nb-warn{padding:.6rem .75rem;border-radius:.9rem;background:rgba(255,23,68,.15);border:1px solid var(--red);font-size:.7rem;line-height:1.55;margin-bottom:.6rem}';
  document.head.appendChild(s);
})();

/* ---- notification log ---- */
function dnLog(title, body) {
  try {
    const a = JSON.parse(localStorage.getItem('dn_nlog') || '[]');
    a.unshift({ t: Date.now(), title: String(title || ''), body: String(body || '') });
    localStorage.setItem('dn_nlog', JSON.stringify(a.slice(0, 20)));
  } catch {}
  try { if (typeof dnNOpen !== 'undefined' && dnNOpen) dnInjectBar(); } catch {}
}
const _dnRS = dnReminderShow;
dnReminderShow = function (info) { try { dnLog(info.title, info.body || ''); } catch {} return _dnRS(info); };

/* ---- instant Adhan ---- */
function dnFireAlarm(info) {
  if (!state.settings) return;
  state.activeAlertBanner = info;
  state.liveAdhanPlaying = info.sound;
  try { playLoudRealAdhan(info.sound, state.settings.alarmVolume || 1.6, null, () => { state.liveAdhanPlaying = null; render(); }); } catch {}
  try { dnPrayerNotify(info); } catch {}
  try { dnAlarmOverlay(info); } catch {}
  try { dnLog(info.title, info.label); } catch {}
  render();
}

['pointerdown', 'touchend', 'keydown'].forEach(ev => document.addEventListener(ev, () => { try { unlockAudio(); } catch {} }, { passive: true }));

let dnPreSig = '';
setInterval(() => {
  if (!state.settings) return;
  const ids = [state.settings.selectedSound || 'makkah_ali_mulla', 'makkah_fajr'];
  const sig = ids.join();
  if (sig !== dnPreSig) { dnPreSig = sig; preloadAdhan(ids).catch(() => {}); }
}, 3000);

let dnAlarmT = 0;
function dnArm() {
  clearTimeout(dnAlarmT);
  if (!state.settings) { dnAlarmT = setTimeout(dnArm, 2000); return; }
  const S = state.settings, now = new Date();
  const sch = computePrayers(S.lat, S.lng, now, S.method, S.asrMethod, S.adjustments);
  const c = [sch.nextPrayerTime.getTime()];
  sch.list.forEach(p => {
    if (p.time > now) c.push(p.time.getTime());
    ((S.advanceReminders && S.advanceReminders[p.key]) || []).forEach(r => {
      if (r.enabled) { const x = p.time.getTime() - r.minutesBefore * 60000; if (x > now.getTime()) c.push(x); }
    });
  });
  const nx = Math.min.apply(null, c.filter(x => x > now.getTime() - 1));
  const d = Math.max(0, nx - Date.now()) + 40;
  dnAlarmT = setTimeout(() => {
    try {
      const n2 = new Date();
      const s2 = computePrayers(S.lat, S.lng, n2, S.method, S.asrMethod, S.adjustments);
      evaluateAlarms(s2, state.settings, n2, dnFireAlarm);
    } catch {}
    dnArm();
  }, Math.min(d, 15000));
}
dnArm();
setInterval(dnArm, 20000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !state.settings) return;
  try { const n2 = new Date(), S = state.settings; evaluateAlarms(computePrayers(S.lat, S.lng, n2, S.method, S.asrMethod, S.adjustments), S, n2, dnFireAlarm); } catch {}
  dnArm();
});

/* ---- keep-alive so the alarm can run with the screen off ---- */
let dnKA = null, dnKAurl = null;
function dnKAon() { try { return localStorage.getItem('dn_ka') !== '0'; } catch { return true; } }
function dnKAwav() {
  if (dnKAurl) return dnKAurl;
  const sr = 8000, n = sr, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
  const w = (o, x) => { for (let i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.sin(2 * Math.PI * 150 * i / sr) * 40), true);
  dnKAurl = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  return dnKAurl;
}
function dnKAstart() {
  if (!dnKAon() || dnKA) return;
  const a = new Audio(dnKAwav());
  a.loop = true; a.volume = 1; dnKA = a;
  a.addEventListener('pause', () => { if (dnKAon() && dnKA === a) setTimeout(() => { try { a.play().catch(() => {}); } catch {} }, 1500); });
  a.play().then(() => {
    try {
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: 'DADA NOOR', artist: 'Prayer alarm is active', artwork: [{ src: './public/dadanoor.png', sizes: '512x512', type: 'image/png' }] });
        navigator.mediaSession.setActionHandler('pause', () => dnKAset(false));
      }
    } catch {}
    try { dnInjectBar(); } catch {}
  }).catch(() => { dnKA = null; });
}
function dnKAset(on) {
  try { localStorage.setItem('dn_ka', on ? '1' : '0'); } catch {}
  if (on) dnKAstart();
  else if (dnKA) { const a = dnKA; dnKA = null; try { a.pause(); } catch {} }
  try { dnInjectBar(); } catch {}
}
['pointerdown', 'touchend'].forEach(ev => document.addEventListener(ev, () => { if (state.isAuthenticated) dnKAstart(); }, { passive: true }));

/* ---- notification dropdown ---- */
let dnNOpen = false;
try { dnNOpen = localStorage.getItem('dn_nopen') === '1'; } catch {}

function dnNbarBody() {
  const S = state.settings; if (!S) return '';
  const now = new Date();
  const sch = computePrayers(S.lat, S.lng, now, S.method, S.asrMethod, S.adjustments);
  const ag = P.dnAgenda(S, sch, now, t);
  const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
  const nx = ag[0] || { label: t(sch.nextPrayer), time: sch.nextPrayerTime };
  const ka = dnKAon() && dnKA && !dnKA.paused;
  let log = []; try { log = JSON.parse(localStorage.getItem('dn_nlog') || '[]'); } catch {}
  const warn = perm === 'denied' ? '<div class="dn-nb-warn"><b>Notifications are blocked.</b> Tap the lock icon beside the address, then Permissions, Notifications, Allow. Then come back and tap Enable.</div>' : '';
  return warn +
    '<div class="dn-nb-nx"><small>NEXT</small><div>' + dnEsc(nx.label) + '  ' + fmt(nx.time) + '</div><span style="font-size:.7rem;color:#c9ccd6;">in ' + P.rel(nx.time - now) + '</span></div>' +
    '<div class="dn-nb-g">' +
    (perm !== 'granted' ? '<button class="dn-nb-btn on" id="dn-nb-enable">Enable notifications</button>' : '<button class="dn-nb-btn" id="dn-nb-test">Test Adhan alarm</button>') +
    (state.liveAdhanPlaying ? '<button class="dn-nb-btn on" id="dn-nb-stop">Stop Adhan</button>' : '<button class="dn-nb-btn' + (ka ? ' on' : '') + '" id="dn-nb-ka">Alarm keep-alive: ' + (ka ? 'ON' : 'OFF') + '</button>') +
    '</div>' +
    '<div class="dn-nb-h4">UPCOMING</div>' +
    (ag.slice(0, 4).map(i => '<div class="dn-nb-row"><span>' + dnEsc(i.label) + '</span><span>' + fmt(i.time) + '</span></div>').join('') || '<div class="dn-nb-row"><span>Nothing else today</span><span></span></div>') +
    '<div class="dn-nb-h4">RECENT</div>' +
    (log.slice(0, 5).map(l => '<div class="dn-nb-row"><span>' + dnEsc(l.title) + '</span><span>' + new Date(l.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }) + '</span></div>').join('') || '<div class="dn-nb-row"><span>No notifications yet</span><span></span></div>');
}

function dnInjectBar(anim) {
  const old = document.getElementById('dn-nbar');
  if (!state.isAuthenticated || !state.settings) { if (old) old.remove(); return; }
  const nav = document.querySelector('.nav-pills');
  if (!nav) return;
  const now = new Date();
  const sch = computePrayers(state.settings.lat, state.settings.lng, now, state.settings.method, state.settings.asrMethod, state.settings.adjustments);
  const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
  const bc = perm === 'granted' ? '#1fb868' : perm === 'denied' ? '#FF1744' : '#D4AF37';
  const bt = perm === 'granted' ? 'On' : perm === 'denied' ? 'Blocked' : 'Off';
  const el = document.createElement('div');
  el.id = 'dn-nbar';
  el.className = 'dn-nb' + (dnNOpen ? ' open' : '') + (anim ? ' anim' : '');
  el.innerHTML = '<button class="dn-nb-h" data-nb-toggle aria-expanded="' + dnNOpen + '"><span class="dn-nb-ic">' + ico('bell', 19) + '</span>' +
    '<span class="dn-nb-t"><b>Notifications</b><span>Next: ' + dnEsc(t(sch.nextPrayer)) + ' ' + fmt(sch.nextPrayerTime) + '</span></span>' +
    '<span class="dn-nb-badge" style="color:' + bc + '">' + bt + '</span><span class="dn-nb-ar">' + ico('chevR', 18) + '</span></button>' +
    '<div class="dn-nb-b">' + (dnNOpen ? dnNbarBody() : '') + '</div>';
  if (old) old.remove();
  nav.parentNode.insertBefore(el, nav);
}

const _dnRenderN = render;
render = function () { _dnRenderN(); try { dnInjectBar(); } catch {} };
setInterval(() => { if (dnNOpen && state.isAuthenticated && !document.getElementById('dn-overlay')) dnInjectBar(); }, 10000);

document.addEventListener('click', async (e) => {
  const q = (x) => e.target.closest && e.target.closest(x);
  if (q('[data-nb-toggle]')) {
    dnNOpen = !dnNOpen;
    try { localStorage.setItem('dn_nopen', dnNOpen ? '1' : '0'); } catch {}
    dnInjectBar(true);
    return;
  }
  if (q('#dn-nb-enable')) {
    await setupDeviceAccess(); await requestNotifPermission();
    if (Notification.permission === 'granted') { pushStatus(); UI.toast('Notifications are on'); }
    render();
    return;
  }
  if (q('#dn-nb-test')) {
    try { unlockAudio(); } catch {}
    dnFireAlarm({ title: 'TEST  DHUHR PRAYER TIME', label: 'Testing your Adhan alarm. Tap Stop to end it.', sound: (state.settings && state.settings.selectedSound) || 'makkah_ali_mulla', isAdhan: true });
    return;
  }
  if (q('#dn-nb-stop')) { stopAdhanPlayback(); state.liveAdhanPlaying = null; state.activeAlertBanner = null; render(); return; }
  if (q('#dn-nb-ka')) { dnKAset(!(dnKAon() && dnKA && !dnKA.paused)); return; }
});

/* dn-client-mgmt: Super Administrator client management (view, suspend, archive, activate, delete) */
(function () {
  if (document.getElementById('dn-cm-css')) return;
  const s = document.createElement('style');
  s.id = 'dn-cm-css';
  s.textContent =
    '.dn-cm-h{display:flex;align-items:center;gap:.7rem}' +
    '.dn-cm-ic{width:44px;height:44px;border-radius:14px;flex-shrink:0;display:flex;align-items:center;justify-content:center;color:#fff;background:linear-gradient(145deg,#d4af37,#5a3f0b);box-shadow:0 0 18px rgba(212,175,55,.45)}' +
    '.dn-cm-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:.4rem;margin:.85rem 0}' +
    '.dn-cm-stat{padding:.55rem .2rem;border-radius:.95rem;text-align:center;background:rgba(128,128,128,.14);font-size:.62rem}' +
    '.dn-cm-stat b{display:block;font-size:1.15rem;margin-bottom:.05rem}' +
    '.dn-cm-s{width:100%;padding:.7rem .9rem;border-radius:.9rem;border:1px solid rgba(128,128,128,.4);background:rgba(128,128,128,.12);color:inherit;font-size:.84rem;outline:none;margin-bottom:.5rem}' +
    '.dn-cm-chips{display:grid;grid-template-columns:repeat(4,1fr);gap:.35rem;margin-bottom:.7rem}' +
    '.dn-cm-chip{padding:.5rem .1rem;border-radius:.8rem;border:1px solid rgba(128,128,128,.4);background:rgba(128,128,128,.1);color:inherit;font-weight:800;font-size:.68rem;cursor:pointer}' +
    '.dn-cm-chip.on{background:var(--red);border-color:transparent;color:#fff}' +
    '.dn-cm-row{display:flex;align-items:center;gap:.7rem;width:100%;padding:.65rem .75rem;border-radius:1.1rem;border:1px solid rgba(128,128,128,.3);background:rgba(128,128,128,.1);color:inherit;cursor:pointer;text-align:left;margin-bottom:.45rem}' +
    '.dn-cm-av{width:42px;height:42px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:1.05rem;color:#fff;background:linear-gradient(145deg,var(--red),#2a0a12);border:2px solid rgba(255,255,255,.35)}' +
    '.dn-cm-t{flex:1;min-width:0}.dn-cm-t b{display:block;font-size:.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dn-cm-t span{display:block;font-size:.68rem;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.dn-cm-bd{font-size:.6rem;font-weight:800;padding:.18rem .55rem;border-radius:2rem;border:1px solid currentColor;white-space:nowrap}' +
    '.dn-cm-kv{display:flex;justify-content:space-between;gap:.8rem;padding:.55rem 0;border-bottom:1px solid var(--m-line);font-size:.8rem;text-align:left}.dn-cm-kv span:first-child{color:var(--m-sub)}.dn-cm-kv span:last-child{font-weight:800;text-align:right;word-break:break-all}' +
    '.dn-cm-act{width:100%;padding:.8rem;border:0;border-radius:.95rem;color:#fff;font-weight:800;font-size:.86rem;cursor:pointer;margin-top:.5rem}';
  document.head.appendChild(s);
})();

const DN_ST = { active: ['Active', '#1fb868'], suspended: ['Suspended', '#f59e0b'], archived: ['Archived', '#8b93a7'] };
const dnStOf = (p) => (p.status === 'suspended' || p.status === 'archived') ? p.status : 'active';
let dnCmF = 'all', dnCmQ = '';

function dnCmClients() {
  const sa = String(SUPER_ADMIN_EMAIL).toLowerCase();
  return (state.profiles || []).filter(p => p.role !== 'superadmin' && String(p.email).toLowerCase() !== sa);
}
function dnCmStatsHtml() {
  const l = dnCmClients(), n = (s) => l.filter(p => dnStOf(p) === s).length;
  const c = (v, k, col) => '<div class="dn-cm-stat"><b style="color:' + col + '">' + v + '</b>' + k + '</div>';
  return c(l.length, 'Total', 'inherit') + c(n('active'), 'Active', '#1fb868') + c(n('suspended'), 'Suspended', '#f59e0b') + c(n('archived'), 'Archived', '#8b93a7');
}
function dnCmListHtml() {
  const q = dnCmQ.trim().toLowerCase();
  const l = dnCmClients().filter(p => (dnCmF === 'all' || dnStOf(p) === dnCmF) && (!q || (p.name + ' ' + p.email).toLowerCase().includes(q)))
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  if (!l.length) return '<div style="font-size:.78rem;opacity:.7;padding:.6rem 0;text-align:center;">' + (dnCmClients().length ? 'No clients match.' : 'No clients registered yet.') + '</div>';
  return l.map(p => {
    const st = DN_ST[dnStOf(p)];
    return '<button class="dn-cm-row" data-cm-open="' + dnEsc(p.id) + '"><span class="dn-cm-av">' + dnEsc(String(p.name || '?').trim().charAt(0).toUpperCase()) + '</span>' +
      '<span class="dn-cm-t"><b>' + dnEsc(p.name) + '</b><span>' + dnEsc(p.email) + '</span></span>' +
      '<span class="dn-cm-bd" style="color:' + st[1] + '">' + st[0] + '</span>' + ico('chevR', 16) + '</button>';
  }).join('');
}
function dnCmMount() {
  document.getElementById('dn-cm')?.remove();
  if (!state.isAuthenticated || !state.activeUser || state.activeUser.role !== 'superadmin' || state.dashTab !== 'settings') return;
  const main = document.querySelector('main'); if (!main) return;
  const chip = (k, l) => '<button class="dn-cm-chip' + (dnCmF === k ? ' on' : '') + '" data-cm-f="' + k + '">' + l + '</button>';
  const el = document.createElement('div');
  el.id = 'dn-cm'; el.className = 'noor-glass-card';
  el.style.marginBottom = '1.1rem';
  el.innerHTML = '<div class="dn-cm-h"><span class="dn-cm-ic">' + ico('users', 22) + '</span><div><div style="font-size:1rem;font-weight:900;">Client Management</div><div style="font-size:.7rem;opacity:.65;">Tap a client to view details and manage the account</div></div></div>' +
    '<div class="dn-cm-stats" id="dn-cm-stats">' + dnCmStatsHtml() + '</div>' +
    '<input class="dn-cm-s" id="dn-cm-q" placeholder="Search name or email" value="' + dnEsc(dnCmQ) + '">' +
    '<div class="dn-cm-chips">' + chip('all', 'All') + chip('active', 'Active') + chip('suspended', 'Suspended') + chip('archived', 'Archived') + '</div>' +
    '<div id="dn-cm-list">' + dnCmListHtml() + '</div>';
  main.insertBefore(el, main.children[1] || null);
}

function dnCmOpen(id) {
  const p = (state.profiles || []).find(x => x.id === id); if (!p) return;
  document.getElementById('dn-cm-sheet')?.remove();
  const st = dnStOf(p), sv = DN_ST[st];
  const when = (v) => v ? new Date(v).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) : '';
  const reg = when(p.createdAt || p.created || p.registeredAt || p.at);
  const kv = (k, v) => '<div class="dn-cm-kv"><span>' + k + '</span><span>' + v + '</span></div>';
  const d = document.createElement('div');
  d.id = 'dn-cm-sheet'; d.className = 'dn-modal'; d.style.zIndex = '100001';
  d.innerHTML = '<div class="dn-modal-card" style="max-width:400px;">' +
    '<div class="dn-cm-av" style="width:68px;height:68px;font-size:1.7rem;margin:0 auto .6rem;">' + dnEsc(String(p.name || '?').trim().charAt(0).toUpperCase()) + '</div>' +
    '<div class="dn-mt">' + dnEsc(p.name) + '</div>' +
    '<span class="dn-cm-bd" style="color:' + sv[1] + '">' + sv[0] + '</span>' +
    '<div style="margin-top:.8rem;">' + kv('Email', dnEsc(p.email)) + kv('Role', 'Client') +
    kv('Status', sv[0] + (p.statusAt ? ' since ' + dnEsc(when(p.statusAt)) : '')) +
    (reg ? kv('Registered', dnEsc(reg)) : '') +
    kv('Client ID', dnEsc(String(p.id).slice(-8))) +
    '<div class="dn-cm-kv"><span>PIN</span><span><span id="dn-cm-pin">&bull;&bull;&bull;&bull;</span> <button data-cm-pin style="background:none;border:0;color:var(--red);font-weight:800;cursor:pointer;font-size:.75rem;">Show</button></span></div></div>' +
    (st !== 'active' ? '<button class="dn-cm-act" data-cm-act="activate" style="background:linear-gradient(135deg,#1fb868,#0d6b3a);">Activate account</button>' : '') +
    (st === 'active' ? '<button class="dn-cm-act" data-cm-act="suspend" style="background:linear-gradient(135deg,#f59e0b,#a8610a);">Suspend account</button>' : '') +
    (st !== 'archived' ? '<button class="dn-cm-act" data-cm-act="archive" style="background:linear-gradient(135deg,#8b93a7,#4b5163);">Archive account</button>' : '') +
    '<button class="dn-cm-act" data-cm-act="delete" style="background:linear-gradient(135deg,#e11d48,#7f1030);">Delete permanently</button>' +
    '<button class="dn-b ghost" data-cm-close style="width:100%;margin-top:.7rem;">Close</button></div>';
  document.body.appendChild(d);
  let shown = false;
  d.addEventListener('click', async (ev) => {
    if (ev.target === d || ev.target.closest('[data-cm-close]')) { d.remove(); return; }
    if (ev.target.closest('[data-cm-pin]')) {
      shown = !shown;
      d.querySelector('#dn-cm-pin').textContent = shown ? String(p.pin) : '\u2022\u2022\u2022\u2022';
      ev.target.closest('[data-cm-pin]').textContent = shown ? 'Hide' : 'Show';
      return;
    }
    const b = ev.target.closest('[data-cm-act]'); if (!b) return;
    const act = b.dataset.cmAct, nm = p.name;
    const cfg = {
      activate: ['Activate this account?', nm + ' will be able to log in again.', 'Activate', false],
      suspend: ['Suspend this account?', nm + ' will not be able to log in until you activate the account again.', 'Suspend', false],
      archive: ['Archive this account?', nm + ' will be hidden from active use and cannot log in. You can activate it later.', 'Archive', false],
      delete: ['Delete this account?', 'The profile of ' + nm + ' will be removed from this device. This cannot be undone. Consider Archive instead.', 'Continue', true]
    }[act];
    if (!await UI.confirmCard({ title: cfg[0], message: cfg[1], confirmText: cfg[2], danger: cfg[3] })) return;
    if (act === 'delete') {
      if (!navigator.onLine) { UI.toast('Connect to the internet to delete a client.'); return; }
      if (!await UI.confirmCard({ title: 'Last warning', message: 'Permanently delete ' + nm + ' (' + p.email + ')? There is no way to recover it.', confirmText: 'Yes, delete', danger: true })) return;
      try {
        try { await deleteProfileLocal(p.id); } catch (e0) {}
        await dnCloudDelete(p);
        state.profiles = state.profiles.filter(x => x.id !== p.id);
        const o = dnOverrides(); delete o[p.id];
        try { localStorage.setItem('dn_profile_overrides', JSON.stringify(o)); } catch {}
        d.remove(); dnCmMount(); UI.toast('Client deleted');
      } catch (err) { UI.toast('Could not delete the client'); }
      return;
    }
    const ns = act === 'activate' ? 'active' : act === 'suspend' ? 'suspended' : 'archived';
    p.status = ns; p.statusAt = Date.now();
    dnSetOverride(p.id, { status: ns, statusAt: p.statusAt });
    dnCloudStatus(p, ns);
    d.remove(); dnCmMount();
    UI.toast(act === 'activate' ? 'Account activated' : act === 'suspend' ? 'Account suspended' : 'Account archived');
  });
}

document.addEventListener('click', (e) => {
  const q = (s) => e.target.closest && e.target.closest(s);
  const f = q('[data-cm-f]');
  if (f) { dnCmF = f.dataset.cmF; dnCmMount(); return; }
  const o = q('[data-cm-open]');
  if (o) { dnCmOpen(o.dataset.cmOpen); }
});
document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'dn-cm-q') {
    dnCmQ = e.target.value;
    const l = document.getElementById('dn-cm-list'); if (l) l.innerHTML = dnCmListHtml();
  }
});

/* blocked accounts cannot log in */
document.addEventListener('submit', (e) => {
  const form = e.target;
  if (!form || form.id !== 'client-login-form') return;
  const sel = document.getElementById('client-prof-select');
  const p = sel && (state.profiles || []).find(x => x.id === sel.value);
  if (p && dnStOf(p) !== 'active') {
    e.preventDefault(); e.stopImmediatePropagation();
    state.errorMsg = 'This account is ' + dnStOf(p) + '. Please contact the administrator.';
    render();
  }
}, true);

const _dnRenderM = render;
render = function () {
  try {
    if (state.isAuthenticated && state.activeUser && state.activeUser.role !== 'superadmin') {
      const me = (state.profiles || []).find(x => x.id === state.activeUser.id);
      const st = me ? dnStOf(me) : 'deleted';
      if (st !== 'active') {
        try { stopAdhanPlayback(); } catch {}
        state.isAuthenticated = false; state.activeUser = null;
        state.errorMsg = st === 'deleted' ? 'This account no longer exists.' : 'This account is ' + st + '. Please contact the administrator.';
        try { localStorage.removeItem('dn_session'); } catch {}
      }
    }
  } catch {}
  _dnRenderM();
  try { dnCmMount(); } catch {}
};

/* dn-cloud-clients: online registration, cloud client list, offline recognition, settings dropdowns */
(function () {
  if (document.getElementById('dn-cc-css')) return;
  const s = document.createElement('style');
  s.id = 'dn-cc-css';
  s.textContent =
    '.dn-sacc{padding:.7rem .9rem!important}' +
    '.dn-sh{width:100%;display:flex;align-items:center;gap:.7rem;background:none;border:0;color:inherit;cursor:pointer;text-align:left;padding:.3rem 0}' +
    '.dn-sh-i{width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0;background:linear-gradient(145deg,var(--red),#2a0a12)}' +
    '.dn-sacc.admin-glass-card .dn-sh-i,#dn-cm .dn-sh-i{background:linear-gradient(145deg,#d4af37,#5a3f0b)}' +
    '.dn-sh-t{flex:1;font-size:.92rem;font-weight:900}.dn-sh-a{display:inline-flex;transition:transform .25s}.dn-sopen .dn-sh-a{transform:rotate(90deg)}' +
    '.dn-sacc:not(.dn-sopen)>.dn-sbody{display:none}.dn-sopen>.dn-sbody{margin-top:.8rem}' +
    '.dn-srcb{font-size:.58rem;font-weight:800;padding:.14rem .5rem;border-radius:2rem;border:1px solid currentColor;white-space:nowrap}';
  document.head.appendChild(s);
})();

function dnJ(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function dnW(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function dnDevice() { return ((navigator.userAgent.match(/\(([^)]+)\)/) || [])[1] || 'Unknown device').slice(0, 60); }

function dnMergeCache(list) {
  const cc = dnJ('dn_cc', {}), o = dnJ('dn_profile_overrides', {}), have = {};
  (list || []).forEach(p => { have[String(p.email).toLowerCase()] = p; });
  Object.keys(cc).forEach(e => {
    const x = cc[e]; let p = have[e];
    if (!p) { p = { id: x.id, name: x.name, email: e, role: 'client' }; if (o[p.id]) Object.assign(p, o[p.id]); list.push(p); }
    p.status = x.status; p.statusAt = x.statusAt; p.source = x.source; p.device = x.device;
  });
  return list;
}

async function dnRest(path, opt) {
  const c = cloudCfg();
  const h = Object.assign({ apikey: c.key, 'Content-Type': 'application/json' }, (opt && opt.headers) || {});
  if (/^eyJ/.test(c.key)) h.Authorization = 'Bearer ' + c.key;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(c.url.replace(/\/+$/, '') + '/rest/v1/' + path, Object.assign({}, opt || {}, { headers: h, signal: ctl.signal }));
    const tx = await r.text(); let b = null;
    try { b = tx ? JSON.parse(tx) : null; } catch (e) { b = tx; }
    return { ok: r.ok, status: r.status, body: b };
  } catch (e) { return { ok: false, status: 0, body: null }; } finally { clearTimeout(to); }
}

async function dnCloudExists(email, name) {
  const e = encodeURIComponent('"' + String(email).replace(/"/g, '') + '"');
  const n = encodeURIComponent('"' + String(name).replace(/["%_*,()]/g, '') + '"');
  const r = await dnRest('dn_profiles?select=id&or=(email.eq.' + e + ',name.ilike.' + n + ')&limit=1');
  if (!r.ok) return null;
  return Array.isArray(r.body) && r.body.length > 0;
}

async function dnRowOf(p, source) {
  const e = String(p.email).toLowerCase();
  const st = (p.status === 'suspended' || p.status === 'archived') ? p.status : 'active';
  return { id: p.id, name: p.name, email: e, role: 'client', pin_hash: p.pin ? await dnSha('dn1|' + e + '|' + p.pin) : null, status: st,
    status_at: p.statusAt ? new Date(p.statusAt).toISOString() : null, source: source, device: dnDevice(), registered_at: new Date(p.createdAt || Date.now()).toISOString() };
}
function dnCacheOf(row) {
  return { id: row.id, name: row.name, email: row.email, pinHash: row.pin_hash || null, status: row.status || 'active', statusAt: row.status_at ? Date.parse(row.status_at) : null, source: row.source || null, createdAt: row.registered_at, device: row.device || '' };
}

async function dnCloudPush(p) {
  const row = await dnRowOf(p, 'online');
  const r = await dnRest('dn_profiles', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([row]) });
  if (r.ok) { const cc = dnJ('dn_cc', {}); cc[row.email] = dnCacheOf(row); dnW('dn_cc', cc); p.source = 'online'; }
  return { ok: r.ok, status: r.status };
}
async function dnCloudStatus(p, ns) {
  const e = String(p.email).toLowerCase(), at = new Date().toISOString();
  const r = await dnRest('dn_profiles?email=eq.' + encodeURIComponent(e), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: ns, status_at: at }) });
  if (r.ok) { const cc = dnJ('dn_cc', {}); if (cc[e]) { cc[e].status = ns; cc[e].statusAt = Date.parse(at); dnW('dn_cc', cc); } }
  else { const pd = dnJ('dn_pstat', {}); pd[e] = { s: ns, at: at }; dnW('dn_pstat', pd); UI.toast('Saved here. It reaches the client phone when you are online.'); }
}
async function dnCloudDelete(p) {
  const e = String(p.email).toLowerCase();
  const r = await dnRest('dn_profiles?email=eq.' + encodeURIComponent(e), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
  if (r.ok) { const cc = dnJ('dn_cc', {}); delete cc[e]; dnW('dn_cc', cc); } else UI.toast('Could not delete online. Try again with internet.');
}

const dnSetOvRaw = dnSetOverride;
dnSetOverride = function (id, patch) {
  dnSetOvRaw(id, patch);
  try {
    if (patch && (patch.pin || patch.name || patch.email)) {
      const p = (state.profiles || []).find(x => x.id === id);
      if (p) { const d = dnJ('dn_dirty', {}); d[String(p.email).toLowerCase()] = 1; dnW('dn_dirty', d); }
    }
  } catch (e) {}
};

let dnPSBusy = false;
async function dnSyncProfiles() {
  if (dnPSBusy || !state.settings || !navigator.onLine) return;
  dnPSBusy = true;
  try {
    const pend = dnJ('dn_pstat', {});
    for (const e of Object.keys(pend)) {
      const u = await dnRest('dn_profiles?email=eq.' + encodeURIComponent(e), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: pend[e].s, status_at: pend[e].at }) });
      if (u.ok) delete pend[e];
    }
    dnW('dn_pstat', pend);
    const r = await dnRest('dn_profiles?select=*&limit=2000');
    if (!r.ok || !Array.isArray(r.body)) return;
    const sa = String(SUPER_ADMIN_EMAIL).toLowerCase();
    const rows = {};
    r.body.forEach(x => { const e = String(x.email).toLowerCase(); if (x.role !== 'superadmin' && e !== sa) rows[e] = x; });
    const prev = dnJ('dn_cc', {}), dirty = dnJ('dn_dirty', {}), next = {};
    let changed = false;
    const local = (state.profiles || []).filter(p => p.role !== 'superadmin' && String(p.email).toLowerCase() !== sa);
    const by = {}; local.forEach(p => { by[String(p.email).toLowerCase()] = p; });
    for (const e of Object.keys(rows)) {
      const x = rows[e]; let p = by[e];
      next[e] = dnCacheOf(x);
      if (!p) { p = { id: x.id, name: x.name, email: e, role: 'client' }; state.profiles.push(p); changed = true; }
      if (!dirty[e] && x.name && p.name !== x.name) { p.name = x.name; changed = true; }
      if (p.status !== next[e].status) { p.status = next[e].status; p.statusAt = next[e].statusAt; changed = true; }
      p.source = next[e].source; p.device = next[e].device;
      if (!p.createdAt && next[e].createdAt) p.createdAt = Date.parse(next[e].createdAt) || undefined;
      if (dirty[e] || (!x.pin_hash && p.pin)) {
        const body = { name: p.name, updated_at: new Date().toISOString() };
        if (p.pin) body.pin_hash = await dnSha('dn1|' + e + '|' + p.pin);
        const u = await dnRest('dn_profiles?email=eq.' + encodeURIComponent(e), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(body) });
        if (u.ok) { if (body.pin_hash) next[e].pinHash = body.pin_hash; next[e].name = p.name; delete dirty[e]; }
      }
    }
    const safe = Object.keys(rows).length > 0;
    for (const p of local) {
      const e = String(p.email).toLowerCase();
      if (rows[e]) continue;
      if (prev[e]) {
        if (!safe) continue;
        try { await deleteProfileLocal(p.id); } catch (e2) {}
        state.profiles = state.profiles.filter(z => z !== p); changed = true; continue;
      }
      if (!p.pin) continue;
      const row = await dnRowOf(p, 'offline');
      const u = await dnRest('dn_profiles?on_conflict=email', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify([row]) });
      if (u.ok) { next[e] = dnCacheOf(row); p.source = 'offline'; changed = true; }
    }
    dnW('dn_cc', next); dnW('dn_dirty', dirty);
    if (changed) {
      if (!state.isAuthenticated && !(document.getElementById('reg-name') || {}).value && state.profiles.some(p => p.role !== 'superadmin')) state.clientTab = 'login';
      if (!document.getElementById('dn-overlay') && !document.getElementById('dn-cm-sheet') && !document.getElementById('dn-verify')) render();
    }
  } catch (e) {} finally { dnPSBusy = false; }
}
setTimeout(dnSyncProfiles, 2500);
setInterval(dnSyncProfiles, 15000);
window.addEventListener('online', () => { dnSyncProfiles(); if (!state.isAuthenticated) render(); });
window.addEventListener('offline', () => { if (!state.isAuthenticated) render(); });

/* ---- login by email, cloud PIN check (works offline from the saved copy) ---- */
window.addEventListener('submit', async (e) => {
  const form = e.target;
  if (!form || form.id !== 'client-login-form') return;
  const ei = document.getElementById('dn-login-email'), sel = document.getElementById('client-prof-select');
  if (!ei || !sel) return;
  const em = ei.value.trim().toLowerCase();
  const p = (state.profiles || []).find(x => x.role !== 'superadmin' && String(x.email).toLowerCase() === em);
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (!p) { stop(); state.errorMsg = 'No account found for this email. Connect to the internet once and try again.'; render(); return; }
  sel.value = p.id;
  try { localStorage.setItem('dn_lastEmail', em); } catch (e3) {}
  const cc = dnJ('dn_cc', {})[em];
  if (!cc) return;
  stop();
  const pin = (document.getElementById('client-login-pin').value || '').trim();
  const st = (p.status === 'suspended' || p.status === 'archived') ? p.status : 'active';
  if (st !== 'active') { state.errorMsg = 'This account is ' + st + '. Please contact the administrator.'; render(); return; }
  const dirty = dnJ('dn_dirty', {})[em];
  const ok = (cc.pinHash && (await dnSha('dn1|' + em + '|' + pin)) === cc.pinHash) || ((dirty || !cc.pinHash) && p.pin === pin);
  if (!ok) { state.errorMsg = cc.pinHash || p.pin ? 'Invalid 4-digit Client PIN.' : 'No PIN is set for this account. Ask the administrator to reset it.'; render(); return; }
  if (p.pin !== pin) { p.pin = pin; dnSetOvRaw(p.id, { pin: pin }); }
  state.activeUser = p; state.isAuthenticated = true; state.errorMsg = ''; render();
}, true);

function dnLoginSel() {
  const i = document.getElementById('dn-login-email'), sel = document.getElementById('client-prof-select');
  if (!i || !sel) return;
  const p = (state.profiles || []).find(x => x.role !== 'superadmin' && String(x.email).toLowerCase() === i.value.trim().toLowerCase());
  if (p) sel.value = p.id;
}
document.addEventListener('input', (e) => { if (e.target && e.target.id === 'dn-login-email') dnLoginSel(); });

function dnLoginTweaks() {
  if (state.isAuthenticated) return;
  const rf = document.getElementById('client-reg-form');
  if (rf && !navigator.onLine && !document.getElementById('dn-offnote')) rf.insertAdjacentHTML('afterbegin', '<div id="dn-offnote" style="padding:.6rem .8rem;border-radius:.9rem;background:rgba(255,23,68,.15);border:1px solid var(--red);font-size:.72rem;line-height:1.5;">Internet is required to create an account. After you register once, the app works offline.</div>');
  const sel = document.getElementById('client-prof-select');
  if (sel && !document.getElementById('dn-login-email')) {
    const last = (function () { try { return localStorage.getItem('dn_lastEmail') || ''; } catch (e) { return ''; } })();
    sel.parentElement.style.display = 'none';
    sel.parentElement.insertAdjacentHTML('beforebegin', '<div><label style="font-size:0.72rem;color:var(--silver);display:block;margin-bottom:0.3rem;">Email</label><input id="dn-login-email" type="email" autocomplete="username" class="glass-input" placeholder="Your email" value="' + dnEsc(last) + '"></div>');
    dnLoginSel();
  }
}

/* ---- admin client list: offline / online recognition ---- */
dnCmListHtml = function () {
  const q = dnCmQ.trim().toLowerCase(), all = dnCmClients();
  const l = all.filter(p => (dnCmF === 'all' || dnStOf(p) === dnCmF) && (!q || (p.name + ' ' + p.email).toLowerCase().includes(q))).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const off = all.filter(p => p.source === 'offline').length;
  const note = '<div style="font-size:.68rem;opacity:.7;margin-bottom:.5rem;line-height:1.5;">' + off + ' registered offline (tagged Offline). A client appears here after opening the updated app online once.</div>';
  if (!l.length) return note + '<div style="font-size:.78rem;opacity:.7;padding:.6rem 0;text-align:center;">' + (all.length ? 'No clients match.' : 'No clients yet.') + '</div>';
  const sb = (p) => p.source === 'offline' ? ['Offline', '#f59e0b'] : p.source === 'online' ? ['Online', '#2e7cf6'] : ['Earlier', '#8b93a7'];
  return note + l.map(p => {
    const st = DN_ST[dnStOf(p)], sc = sb(p);
    return '<button class="dn-cm-row" data-cm-open="' + dnEsc(p.id) + '"><span class="dn-cm-av">' + dnEsc(String(p.name || '?').trim().charAt(0).toUpperCase()) + '</span>' +
      '<span class="dn-cm-t"><b>' + dnEsc(p.name) + '</b><span>' + dnEsc(p.email) + '</span></span>' +
      '<span style="display:flex;flex-direction:column;gap:.25rem;align-items:flex-end;"><span class="dn-cm-bd" style="color:' + st[1] + '">' + st[0] + '</span><span class="dn-srcb" style="color:' + sc[1] + '">' + sc[0] + '</span></span>' + ico('chevR', 16) + '</button>';
  }).join('');
};
const _dnCmOpen0 = dnCmOpen;
dnCmOpen = function (id) {
  _dnCmOpen0(id);
  try {
    const p = (state.profiles || []).find(x => x.id === id), sh = document.getElementById('dn-cm-sheet');
    if (!p || !sh) return;
    const pb = sh.querySelector('[data-cm-pin]'), row = pb && pb.closest('.dn-cm-kv');
    if (!row) return;
    const src = p.source === 'offline' ? 'Registered offline' : p.source === 'online' ? 'Registered online' : 'Registered earlier';
    row.insertAdjacentHTML('beforebegin', '<div class="dn-cm-kv"><span>Source</span><span>' + src + '</span></div>' + (p.device ? '<div class="dn-cm-kv"><span>Device</span><span>' + dnEsc(p.device) + '</span></div>' : ''));
    if (!p.pin) row.innerHTML = '<span>PIN</span><span>Hidden. Use Reset PIN in Power Settings</span>';
  } catch (e) {}
};

/* ---- Settings: every card is a dropdown ---- */
function dnSettingsAcc() {
  if (!state.isAuthenticated || state.dashTab !== 'settings') return;
  const main = document.querySelector('main'); if (!main) return;
  const open = dnJ('dn_sopen', { 'Client Management': true });
  main.querySelectorAll('.noor-glass-card,.admin-glass-card').forEach(c => {
    if (c.parentElement && c.parentElement.closest('.noor-glass-card,.admin-glass-card')) return;
    if (c.classList.contains('dn-sacc') || c.querySelector('#logout-btn')) return;
    if (c.querySelector('.del-profile-btn')) { c.style.display = 'none'; return; }
    const isCm = c.id === 'dn-cm', h = c.querySelector('h3');
    const title = isCm ? 'Client Management' : (h ? h.textContent.replace(/\s+/g, ' ').trim() : '');
    if (!title) return;
    const svg = isCm ? ico('users', 20) : ((h && h.querySelector('svg')) ? h.querySelector('svg').outerHTML : ico('gear', 20));
    if (h) h.style.display = 'none';
    const body = document.createElement('div'); body.className = 'dn-sbody';
    while (c.firstChild) body.appendChild(c.firstChild);
    const hd = document.createElement('button'); hd.type = 'button'; hd.className = 'dn-sh'; hd.dataset.sk = title;
    hd.innerHTML = '<span class="dn-sh-i">' + svg + '</span><span class="dn-sh-t">' + dnEsc(title) + '</span><span class="dn-sh-a">' + ico('chevR', 18) + '</span>';
    c.appendChild(hd); c.appendChild(body);
    c.classList.add('dn-sacc'); c.classList.toggle('dn-sopen', !!open[title]);
  });
}
document.addEventListener('click', (e) => {
  const hd = e.target.closest && e.target.closest('.dn-sh'); if (!hd) return;
  const c = hd.parentElement; c.classList.toggle('dn-sopen');
  const o = dnJ('dn_sopen', { 'Client Management': true }); o[hd.dataset.sk] = c.classList.contains('dn-sopen'); dnW('dn_sopen', o);
});
const _dnCmMount0 = dnCmMount;
dnCmMount = function () { _dnCmMount0(); try { dnSettingsAcc(); } catch (e) {} };
const _dnRenderCC = render;
render = function () { _dnRenderCC(); try { dnSettingsAcc(); } catch (e) {} try { dnLoginTweaks(); } catch (e) {} };

/* dn-look-pack: theme icons, no top card, client look, glass notifications, fast updates */
(function () {
  if (document.getElementById('dn-look-css')) return;
  const s = document.createElement('style');
  s.id = 'dn-look-css';
  s.textContent =
    '.shell>header{display:none!important}' +
    '.dn-mi{display:flex!important;flex-direction:column;align-items:center;gap:.3rem;padding:.65rem .1rem!important;font-size:.62rem!important}' +
    '.dn-mi svg{width:24px;height:24px}' +
    'body.client-mode.dn-defacc{--red:#0ea5a4;--red-glow:rgba(14,165,164,.45)}' +
    'body.client-mode .shell{max-width:none;padding:.75rem .8rem 1.5rem}' +
    'body.client-mode .grid-2{grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}' +
    'body.client-mode:not(.admin-mode) .ambient-bg{background:radial-gradient(circle at 12% 8%,rgba(14,165,164,.28),transparent 46%),radial-gradient(circle at 90% 90%,rgba(124,77,255,.18),transparent 50%),linear-gradient(180deg,#f4fbfb,#e8f1f3)}' +
    'html[data-theme=dark] body.client-mode .ambient-bg,html[data-theme=dim] body.client-mode .ambient-bg{background:radial-gradient(circle at 12% 8%,rgba(14,165,164,.32),transparent 46%),radial-gradient(circle at 90% 90%,rgba(124,77,255,.2),transparent 50%),linear-gradient(180deg,#071214,#0a0d16)}' +
    'body.client-mode .noor-glass-card{backdrop-filter:blur(22px) saturate(170%);-webkit-backdrop-filter:blur(22px) saturate(170%)}';
  document.head.appendChild(s);
})();

const DN_MI = {
  classic: ['Classic', '<path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4z"/>'],
  auto: ['Auto', '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'],
  light: ['Light', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'],
  dim: ['Dim', '<path d="M17 18a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.2A3.5 3.5 0 0 0 8 18z"/>'],
  dark: ['Dark', '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>']
};
const dnMiSvg = (k, z) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="' + (z || 24) + '" height="' + (z || 24) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + DN_MI[k][1] + '</svg>';

function dnLookApply() {
  try {
    const th = TH.getTheme();
    document.querySelectorAll('[data-theme-set^="mode:"]').forEach(b => {
      const k = b.dataset.themeSet.split(':')[1];
      if (DN_MI[k] && !b.classList.contains('dn-mi')) { b.classList.add('dn-mi'); b.innerHTML = dnMiSvg(k) + '<span>' + DN_MI[k][0] + '</span>'; }
    });
    const cy = document.querySelector('[data-theme-cycle]');
    if (cy && DN_MI[th.mode]) cy.innerHTML = dnMiSvg(th.mode, 19);
    const client = state.isAuthenticated && state.activeUser && state.activeUser.role !== 'superadmin';
    document.body.classList.toggle('client-mode', !!client);
    document.body.classList.toggle('dn-defacc', !!client && th.accent === 'crimson');
  } catch (e) {}
}
const _dnRenderLook = render;
render = function () { _dnRenderLook(); dnLookApply(); };
dnLookApply();

/* reminder before every upcoming task, with the in-app tone */
const dnFiredTK = new Set();
setInterval(() => {
  try {
    if (!state.settings || !state.isAuthenticated) return;
    const now = new Date(), cfg = setNotifConfig(state.settings);
    if (cfg.prayerAlert === false) return;
    const sch = computePrayers(state.settings.lat, state.settings.lng, now, state.settings.method, state.settings.asrMethod, state.settings.adjustments);
    const day = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
    P.dnAgenda(state.settings, sch, new Date(now.getTime() - 5000), t).filter(x => x.kind === 'task').forEach(x => {
      const _lm = ((window.__DNC && window.__DNC.taskLeadMins) || 10), at = x.time.getTime() - _lm * 60000, late = now.getTime() - at, id = day + '-tk-' + x.label;
      if (late >= 0 && late < 120000 && !dnFiredTK.has(id)) {
        dnFiredTK.add(id);
        notifyReminder(x.label + ' in ' + _lm + ' minutes', x.label + ' at ' + fmt(x.time) + '. Get ready.');
        try { UI.playTone(cfg.tone); } catch (e) {}
      }
    });
  } catch (e) {}
}, 5000);

/* installed apps pick up updates quickly */
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
  const chk = () => navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
  window.addEventListener('load', chk);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') chk(); });
  setInterval(chk, 5 * 60 * 1000);
}

/* dn-v9-pack: curved notification card, audit log, admin alerts, daily hub, hourly reminders */
(function () {
  if (document.getElementById('dn-v9-css')) return;
  const s = document.createElement('style'); s.id = 'dn-v9-css';
  s.textContent =
    '.dn-nb{border-radius:32px!important;background:linear-gradient(145deg,rgba(255,255,255,.16),rgba(255,255,255,.04)),radial-gradient(120% 140% at 0% 0%,var(--red-glow),transparent 60%),rgba(12,14,24,.82)!important;backdrop-filter:blur(24px) saturate(170%);-webkit-backdrop-filter:blur(24px) saturate(170%);border:1px solid rgba(255,255,255,.3)!important;box-shadow:0 18px 44px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.35)!important}' +
    '.dn-nb-h{padding:.85rem 1rem!important}.dn-nb-ic{border-radius:50%!important;width:42px!important;height:42px!important}' +
    '.dn-nb-ar{width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.16);align-items:center;justify-content:center}' +
    '.dn-nb-b{max-height:62vh;overflow:auto;padding:0 1rem 1rem!important}' +
    '.dn-nb-nx{border-radius:24px!important;padding:.85rem 1rem!important}.dn-nb-nx .big{font-size:1.5rem;font-weight:900;line-height:1.2}' +
    '.dn-nb-btn{border-radius:20px!important;padding:.75rem .5rem!important}' +
    '.dn-nb-tg{display:flex;align-items:center;justify-content:space-between;gap:.4rem;padding:.65rem .8rem;border-radius:20px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.07);color:#fff;font-weight:800;font-size:.7rem;cursor:pointer}' +
    '.dn-nb-tg i{width:34px;height:20px;border-radius:20px;background:rgba(255,255,255,.22);position:relative;flex-shrink:0}.dn-nb-tg i:after{content:"";position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:transform .2s}' +
    '.dn-nb-tg.on i{background:var(--red)}.dn-nb-tg.on i:after{transform:translateX(14px)}' +
    '.dn-nb-row{border-radius:14px}.dn-nb-st{font-size:.64rem;color:#c9ccd6;line-height:1.6;margin-top:.5rem}' +
    '.dn-hubcard{border-radius:28px;padding:.8rem;color:#fff;background:linear-gradient(145deg,rgba(255,255,255,.14),rgba(255,255,255,.04)),rgba(14,16,28,.8);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);border:1px solid rgba(255,255,255,.26);box-shadow:0 14px 36px rgba(0,0,0,.35)}' +
    '.dn-hub-c{display:grid;grid-template-columns:repeat(7,1fr);gap:.3rem;margin-bottom:.6rem}' +
    '.dn-hub-c button{height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}' +
    '.dn-hub-c button.on{background:var(--red);border-color:transparent;box-shadow:0 0 14px var(--red-glow)}' +
    '.dn-hub-p{min-height:128px;max-height:210px;overflow:auto;padding:.2rem .3rem;font-size:.8rem;line-height:1.6}' +
    '.dn-hub-p h4{font-size:.74rem;color:#FFD700;letter-spacing:.6px;margin-bottom:.35rem}.dn-hub-ar{direction:rtl;text-align:center;font-size:1.35rem;line-height:2;font-family:"Amiri Quran","Amiri",serif}' +
    '.dn-hub-b{padding:.5rem .8rem;border-radius:16px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);color:#fff;font-weight:800;font-size:.72rem;cursor:pointer}.dn-hub-b.on{background:var(--red);border-color:transparent}' +
    '.dn-au-r{padding:.6rem .75rem;border-radius:18px;background:rgba(128,128,128,.12);border:1px solid rgba(128,128,128,.28);margin-bottom:.4rem}' +
    '.dn-au-t{display:flex;justify-content:space-between;align-items:center;gap:.5rem}.dn-au-s{font-size:.68rem;opacity:.75;line-height:1.5;word-break:break-word}';
  document.head.appendChild(s);
})();

const dn9Key = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
const dn9Day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
const dnDevId = (function () { try { let d = localStorage.getItem('dn_devid'); if (!d) { d = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem('dn_devid', d); } return d; } catch (e) { return 'dx'; } })();

/* ---------- audit log ---------- */
let dnWhereC = null, dnWhereAt = 0;
async function dnWhere() {
  if (dnWhereC && Date.now() - dnWhereAt < 600000) return dnWhereC;
  let w = { ip: 'unknown', city: '', region: '', country: '', lat: null, lng: null, org: '' };
  if (!navigator.onLine) return Object.assign(w, { ip: 'offline' });
  const tryF = async (u, f) => { try { const c = new AbortController(); const to = setTimeout(() => c.abort(), 6000); const r = await fetch(u, { signal: c.signal }); clearTimeout(to); if (r.ok) return f(await r.json()); } catch (e) {} return null; };
  const a = await tryF('https://ipapi.co/json/', j => (j && j.ip) ? { ip: j.ip, city: j.city || '', region: j.region || '', country: j.country_name || '', lat: j.latitude, lng: j.longitude, org: j.org || '' } : null);
  if (a) w = a; else { const b = await tryF('https://api.ipify.org?format=json', j => (j && j.ip) ? { ip: j.ip } : null); if (b) w = Object.assign(w, b); }
  dnWhereC = w; dnWhereAt = Date.now(); return w;
}
async function dnAuditSend(rows) { if (!navigator.onLine) return false; const r = await dnRest('dn_audit', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(rows) }); return r.ok; }
async function dnAuditLog(event, x) {
  x = x || {};
  const w = await dnWhere().catch(() => ({})), u = state.activeUser || {};
  const row = { event: event, email: String(x.email || u.email || '').toLowerCase(), name: x.name || u.name || '', ip: w.ip || '', city: w.city || '', region: w.region || '', country: w.country || '', org: w.org || '',
    lat: w.lat == null ? null : Number(w.lat), lng: w.lng == null ? null : Number(w.lng), gps: (state.settings && state.settings.locationName) || '', device: dnDevice(), dev_id: dnDevId, detail: x.detail || '', at: new Date().toISOString() };
  const loc = dnJ('dn_auditc', []); loc.unshift(row); dnW('dn_auditc', loc.slice(0, 60));
  if (!(await dnAuditSend([row]))) { const q = dnJ('dn_auditq', []); q.push(row); dnW('dn_auditq', q.slice(-50)); }
}
setInterval(async () => { const q = dnJ('dn_auditq', []); if (q.length && navigator.onLine && await dnAuditSend(q)) dnW('dn_auditq', []); }, 20000);

const _dnCP9 = dnCloudPush;
dnCloudPush = async function (p) { const r = await _dnCP9(p); try { dnAuditLog(r.ok ? 'register' : 'register_failed', { email: p.email, name: p.name, detail: r.ok ? 'Account created online' : 'Database error ' + r.status }); } catch (e) {} return r; };
const _dnCS9 = dnCloudStatus;
dnCloudStatus = async function (p, ns) { try { dnAuditLog('admin_' + ns, { email: p.email, name: p.name, detail: 'Account ' + ns + ' by ' + ((state.activeUser && state.activeUser.name) || 'admin') }); } catch (e) {} return _dnCS9(p, ns); };
const _dnCD9 = dnCloudDelete;
dnCloudDelete = async function (p) { try { dnAuditLog('admin_deleted', { email: p.email, name: p.name, detail: 'Account deleted by ' + ((state.activeUser && state.activeUser.name) || 'admin') }); } catch (e) {} return _dnCD9(p); };

let dnA9Was = false, dnA9Last = null, dnA9Err = '', dnA9Skip = false;
try { dnA9Skip = !!localStorage.getItem('dn_session'); } catch (e) {}
setTimeout(() => { dnA9Skip = false; }, 12000);
document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button[type=submit]')) dnA9Err = ''; }, true);
function dnV9Post() {
  if (state.isAuthenticated && state.activeUser) {
    dnA9Last = { email: state.activeUser.email, name: state.activeUser.name };
    if (!dnA9Was) { dnA9Was = true; if (dnA9Skip) dnA9Skip = false; else dnAuditLog('login', { detail: state.activeUser.role === 'superadmin' ? 'Super Administrator' : 'Client' }); }
  } else {
    if (dnA9Was) { dnA9Was = false; if (dnA9Last) dnAuditLog('logout', dnA9Last); }
    const m = state.errorMsg || '';
    if (m && m !== dnA9Err && /^(Invalid|No account|This account)/.test(m)) {
      dnA9Err = m;
      const em = ((document.getElementById('dn-login-email') || document.getElementById('admin-email') || {}).value || '');
      dnAuditLog(/^This account/.test(m) ? 'login_blocked' : 'login_failed', { email: em, name: '', detail: m });
    }
  }
}

const DN_AU = { login: ['Login', '#1fb868'], logout: ['Logout', '#8b93a7'], login_failed: ['Failed login', '#FF1744'], login_blocked: ['Blocked login', '#f59e0b'], register: ['New account', '#2e7cf6'], register_failed: ['Account creation failed', '#FF1744'], admin_suspended: ['Suspended', '#f59e0b'], admin_archived: ['Archived', '#8b93a7'], admin_active: ['Activated', '#1fb868'], admin_deleted: ['Deleted', '#FF1744'] };
let dnAuF = 'all', dnAuAt = 0;
function dnAuHtml() {
  let rows = dnJ('dn_auditcloud', null); if (!rows || !rows.length) rows = dnJ('dn_auditc', []);
  const g = { all: () => true, login: x => /^(login|logout)$/.test(x.event), failed: x => /failed|blocked/.test(x.event), admin: x => /^admin_|^register/.test(x.event) }[dnAuF];
  const l = rows.filter(g).slice(0, 60);
  if (!l.length) return '<div style="font-size:.78rem;opacity:.7;padding:.6rem 0;text-align:center;">No records yet.</div>';
  return l.map(x => { const k = DN_AU[x.event] || [x.event, '#8b93a7'];
    return '<div class="dn-au-r"><div class="dn-au-t"><b style="font-size:.82rem;">' + dnEsc(k[0]) + '</b><span class="dn-cm-bd" style="color:' + k[1] + '">' + new Date(x.at).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) + '</span></div>' +
      '<div class="dn-au-s">' + dnEsc((x.name || '') + (x.email ? '  |  ' + x.email : '')) + '</div>' +
      '<div class="dn-au-s">IP ' + dnEsc(x.ip || '?') + '  |  ' + dnEsc([x.city, x.region, x.country].filter(Boolean).join(', ') || 'Location unknown') + '</div>' +
      '<div class="dn-au-s">' + dnEsc((x.device || '') + (x.detail ? '  |  ' + x.detail : '')) + '</div></div>'; }).join('');
}
function dnAuPaint() { const l = document.getElementById('dn-au-list'); if (l) l.innerHTML = dnAuHtml(); document.querySelectorAll('[data-au-f]').forEach(b => b.classList.toggle('on', b.dataset.auF === dnAuF)); }
async function dnAuRefresh() {
  const st = document.getElementById('dn-au-st'); dnAuAt = Date.now();
  const r = await dnRest('dn_audit?select=*&order=at.desc&limit=100');
  if (r.ok && Array.isArray(r.body)) { dnW('dn_auditcloud', r.body); if (st) st.textContent = 'Synced ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }) + '. Showing the latest ' + r.body.length + '.'; }
  else if (st) st.textContent = r.status === 404 ? 'Audit table missing. Run the SQL in Supabase once.' : r.status === 0 ? 'Offline. Showing saved records.' : 'Could not load (' + r.status + ').';
  dnAuPaint();
}
function dnAuditMount() {
  document.getElementById('dn-au')?.remove();
  if (!state.isAuthenticated || !state.activeUser || state.activeUser.role !== 'superadmin' || state.dashTab !== 'settings') return;
  const main = document.querySelector('main'); if (!main) return;
  const chip = (k, l) => '<button class="dn-cm-chip' + (dnAuF === k ? ' on' : '') + '" data-au-f="' + k + '" data-auf="' + k + '">' + l + '</button>';
  const el = document.createElement('div'); el.id = 'dn-au'; el.className = 'noor-glass-card'; el.style.marginBottom = '1.1rem';
  el.innerHTML = '<h3 style="font-size:1rem;font-weight:900;">Security Audit Log</h3>' +
    '<div id="dn-au-me" style="font-size:.7rem;opacity:.8;margin:.5rem 0;line-height:1.6;">Detecting this device...</div>' +
    '<div class="dn-cm-chips">' + chip('all', 'All') + chip('login', 'Logins') + chip('failed', 'Failed') + chip('admin', 'Accounts') + '</div>' +
    '<button class="dn-cm-chip" id="dn-au-rf" style="width:100%;margin-bottom:.4rem;">Refresh</button><div id="dn-au-st" style="font-size:.66rem;opacity:.7;margin-bottom:.5rem;"></div>' +
    '<div id="dn-au-list">' + dnAuHtml() + '</div>';
  const cm = document.getElementById('dn-cm'); main.insertBefore(el, cm ? cm.nextSibling : (main.children[1] || null));
  dnWhere().then(w => { const m = document.getElementById('dn-au-me'); if (m) m.innerHTML = 'This device now: IP <b>' + dnEsc(w.ip) + '</b>, ' + dnEsc([w.city, w.region, w.country].filter(Boolean).join(', ') || 'location unknown') + '<br>GPS place: ' + dnEsc((state.settings && state.settings.locationName) || ''); });
  if (Date.now() - dnAuAt > 20000) dnAuRefresh();
}
document.addEventListener('click', (e) => {
  const f = e.target.closest && e.target.closest('[data-au-f]'); if (f) { dnAuF = f.dataset.auF; dnAuPaint(); return; }
  if (e.target.closest && e.target.closest('#dn-au-rf')) dnAuRefresh();
});

/* ---------- admin alerts: new clients, suspicious logins ---------- */
function dnAdminNote(title, body) {
  try { notifyReminder(title, body); } catch (e) {} try { UI.toast(title); } catch (e) {} try { dnLog(title, body); } catch (e) {}
  try { if (document.getElementById('dn-au')) dnAuPaint(); } catch (e) {}
}
let dnWatchBusy = false;
async function dnAdminWatch() {
  if (dnWatchBusy || !state.isAuthenticated || !state.activeUser || state.activeUser.role !== 'superadmin' || !navigator.onLine) return;
  dnWatchBusy = true;
  try {
    const r = await dnRest('dn_profiles?select=email,name,registered_at&role=eq.client&order=registered_at.desc&limit=60');
    if (r.ok && Array.isArray(r.body)) {
      const cur = r.body.map(x => String(x.email).toLowerCase()), seen = dnJ('dn_seenc', null);
      if (seen === null) dnW('dn_seenc', cur);
      else { const set = new Set(seen); const fresh = r.body.filter(x => !set.has(String(x.email).toLowerCase()));
        fresh.forEach(x => dnAdminNote('New client registered', x.name + ' (' + x.email + ') has just created an account.'));
        if (fresh.length) dnW('dn_seenc', Array.from(new Set(cur.concat(seen))).slice(0, 400)); }
    }
    const a = await dnRest('dn_audit?select=*&order=at.desc&limit=40');
    if (a.ok && Array.isArray(a.body)) {
      dnW('dn_auditcloud', a.body);
      const last = dnJ('dn_seena', null), newest = a.body[0] && a.body[0].at;
      if (last === null) dnW('dn_seena', newest || '0');
      else {
        a.body.filter(x => x.at > last && x.dev_id !== dnDevId && (x.event === 'login_failed' || x.event === 'login_blocked' || x.event === 'register_failed' || (x.event === 'login' && /Super/.test(x.detail || '')))).reverse()
          .forEach(x => dnAdminNote((DN_AU[x.event] || [x.event])[0] + ' alert', (x.name || x.email || 'Unknown') + ' | IP ' + (x.ip || '?') + ' | ' + ([x.city, x.country].filter(Boolean).join(', ') || 'unknown place')));
        if (newest && newest > last) dnW('dn_seena', newest);
      }
    }
  } catch (e) {} finally { dnWatchBusy = false; }
}
setInterval(dnAdminWatch, 15000); setTimeout(dnAdminWatch, 4000);

/* ---------- admin can reveal a client PIN ---------- */
const _dnCmOpen9 = dnCmOpen;
dnCmOpen = function (id) {
  _dnCmOpen9(id);
  try {
    const p = (state.profiles || []).find(x => x.id === id), sh = document.getElementById('dn-cm-sheet'); if (!p || !sh || p.pin) return;
    const em = String(p.email).toLowerCase(), cc = dnJ('dn_cc', {})[em]; if (!cc || !cc.pinHash) return;
    let row = null; sh.querySelectorAll('.dn-cm-kv').forEach(kv => { if (kv.firstElementChild && kv.firstElementChild.textContent === 'PIN') row = kv; });
    if (!row) return;
    row.innerHTML = '<span>PIN</span><span><span id="dn-pin9">&bull;&bull;&bull;&bull;</span> <button data-cm-rv style="background:none;border:0;color:var(--red);font-weight:800;cursor:pointer;font-size:.75rem;">Reveal</button></span>';
    sh.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-cm-rv]'); if (!b) return;
      b.textContent = 'Working...'; let found = null;
      for (let i = 0; i < 10000 && !found; i++) { const pin = String(i).padStart(4, '0'); if (await dnSha('dn1|' + em + '|' + pin) === cc.pinHash) found = pin; }
      const o = sh.querySelector('#dn-pin9'); if (o) o.textContent = found || 'Not found';
      b.textContent = found ? 'Revealed' : 'Use Reset PIN';
    });
  } catch (e) {}
};
const _dnCmMount9 = dnCmMount;
dnCmMount = function () { _dnCmMount9(); try { dnAuditMount(); } catch (e) {} try { dnSettingsAcc(); } catch (e) {} };

/* ---------- curved notification dropdown with full details ---------- */
dnNbarBody = function () {
  const S = state.settings; if (!S) return '';
  const now = new Date(), cfg = notifCfg(S);
  const sch = computePrayers(S.lat, S.lng, now, S.method, S.asrMethod, S.adjustments), ag = P.dnAgenda(S, sch, now, t);
  const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
  const nx = ag[0] || { label: t(sch.nextPrayer), time: sch.nextPrayerTime };
  const ka = dnKAon() && dnKA && !dnKA.paused;
  let log = []; try { log = JSON.parse(localStorage.getItem('dn_nlog') || '[]'); } catch (e) {}
  const tg = (k, l) => '<button class="dn-nb-tg' + (cfg[k] !== false ? ' on' : '') + '" data-nb-t="' + k + '"><span>' + l + '</span><i></i></button>';
  const warn = perm === 'denied' ? '<div class="dn-nb-warn"><b>Notifications are blocked.</b> Tap the lock icon beside the address, then Permissions, Notifications, Allow. Then tap Enable.</div>' : '';
  return warn +
    '<div class="dn-nb-nx"><small>NEXT</small><div class="big">' + dnEsc(nx.label) + '</div><div style="font-size:.95rem;font-weight:800;">' + fmt(nx.time) + '  <span style="font-weight:600;color:#c9ccd6;font-size:.75rem;">in ' + P.rel(nx.time - now) + '</span></div></div>' +
    '<div class="dn-nb-g">' + (perm !== 'granted' ? '<button class="dn-nb-btn on" id="dn-nb-enable">Enable notifications</button>' : '<button class="dn-nb-btn" id="dn-nb-test">Test Adhan alarm</button>') +
    (state.liveAdhanPlaying ? '<button class="dn-nb-btn on" id="dn-nb-stop">Stop Adhan</button>' : '<button class="dn-nb-btn' + (ka ? ' on' : '') + '" id="dn-nb-ka">Keep-alive: ' + (ka ? 'ON' : 'OFF') + '</button>') + '</div>' +
    '<div class="dn-nb-h4">SETTINGS</div><div class="dn-nb-g">' + tg('prayerAlert', 'Prayer alerts') + tg('hourly', 'Hourly reminder') + tg('persistent', 'Always-on card') + tg('sticky', 'Stay until closed') + tg('vibrate', 'Vibration') + '</div>' +
    '<div class="dn-nb-h4">UPCOMING</div>' + (ag.slice(0, 6).map(i => '<div class="dn-nb-row"><span>' + dnEsc(i.label) + '</span><span>' + fmt(i.time) + '</span></div>').join('') || '<div class="dn-nb-row"><span>Nothing else today</span><span></span></div>') +
    '<div class="dn-nb-h4">RECENT</div>' + (log.slice(0, 8).map(l => '<div class="dn-nb-row"><span>' + dnEsc(l.title) + '</span><span>' + new Date(l.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }) + '</span></div>').join('') || '<div class="dn-nb-row"><span>No notifications yet</span><span></span></div>') +
    '<div class="dn-nb-st">Permission: ' + perm + '  |  ' + (navigator.onLine ? 'Online' : 'Offline') + '  |  Location: ' + dnEsc(S.locationName) + '</div>';
};
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-nb-t]'); if (!b || !state.settings) return;
  const k = b.dataset.nbT, cfg = notifCfg(state.settings);
  await dnSaveNotif({ [k]: cfg[k] === false });
  if (k === 'persistent') { if (cfg[k] === false) pushStatus(); else clearStatusNotification(); }
  dnInjectBar();
});

/* ---------- daily hub: seven features ---------- */
const DN_HAD = [['Actions are judged by intentions, and everyone gets what they intended.', 'Bukhari and Muslim'], ['The best of you are those who learn the Quran and teach it.', 'Bukhari'], ['Whoever believes in Allah and the Last Day, let him speak good or keep silent.', 'Bukhari and Muslim'], ['The strong person is the one who controls himself when angry.', 'Bukhari and Muslim'], ['Smiling in the face of your brother is charity.', 'Tirmidhi'], ['None of you truly believes until he loves for his brother what he loves for himself.', 'Bukhari and Muslim'], ['The most beloved deeds to Allah are the most consistent, even if small.', 'Bukhari and Muslim']];
const DN_DHK = [['سُبْحَانَ ٱللَّٰهِ وَبِحَمْدِهِ', 'SubhanAllahi wa bihamdihi', 'Glory and praise be to Allah'], ['أَسْتَغْفِرُ ٱللَّٰهَ', 'Astaghfirullah', 'I seek forgiveness from Allah'], ['لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِٱللَّٰهِ', 'La hawla wa la quwwata illa billah', 'There is no power or strength except with Allah'], ['ٱللَّٰهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ', 'Allahumma salli ala Muhammad', 'O Allah, send blessings upon Muhammad'], ['لَا إِلَٰهَ إِلَّا ٱللَّٰهُ', 'La ilaha illa Allah', 'There is no god but Allah'], ['سُبْحَانَ ٱللَّٰهِ ٱلْعَظِيمِ', 'SubhanAllahil Azim', 'Glory be to Allah, the Magnificent'], ['حَسْبُنَا ٱللَّٰهُ وَنِعْمَ ٱلْوَكِيلُ', 'Hasbunallahu wa niamal wakeel', 'Allah is sufficient for us, and the best disposer of affairs']];
const DN_VK = ['94:5', '13:28', '65:3', '2:152', '3:139', '39:53', '2:286', '2:186', '93:3', '29:69', '16:128', '2:153'];
const DN_EV = [[1, 1, 'Islamic New Year'], [1, 10, 'Day of Ashura'], [3, 12, 'Mawlid (12 Rabi al-Awwal)'], [9, 1, 'Start of Ramadan'], [10, 1, 'Eid al-Fitr'], [12, 9, 'Day of Arafah'], [12, 10, 'Eid al-Adha']];
const DN_HUB = [['verse', 'book', 'Verse'], ['hadith', 'report', 'Hadith'], ['dhikr', 'beads', 'Dhikr'], ['event', 'moon', 'Event'], ['streak', 'check', 'Streak'], ['khatm', 'compass', 'Khatm'], ['deed', 'plus', 'Deeds']];
let dnHubK = dnJ('dn_hubk', 'verse'), dnQd = null, dnQtr = null, dnQp = null, dnEvC = null, dnHF = null;
function dnQLoad() { if (dnQp) return dnQp; dnQp = Promise.all([fetch('./public/quran/mushaf.json').then(r => r.json()), fetch('./public/quran/quran.json').then(r => r.json())]).then(v => { dnQd = v[0]; dnQtr = v[1].s; }).catch(() => { dnQp = null; }); return dnQp; }
function dnVerseToday() {
  if (!dnQd) return null;
  const k = DN_VK[dn9Day() % DN_VK.length].split(':').map(Number);
  for (const pg of dnQd.p) for (const a of pg) if (a[0] === k[0] && a[1] === k[1]) return { s: k[0], n: k[1], ar: String(a[3]).replace(/[\u06D6-\u06DE\u06E9]/g, '').replace(/ {2,}/g, ' ').trim(), name: dnQd.sn[k[0] - 1][2], en: (dnQtr && dnQtr[k[0] - 1] && dnQtr[k[0] - 1][6][k[1] - 1]) || '' };
  return null;
}
function dnEvents() {
  const key = dn9Day(); if (dnEvC && dnEvC.k === key) return dnEvC.v;
  const out = [];
  try {
    dnHF = dnHF || new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
    const off = (state.settings && state.settings.hijriOffset) || 0;
    for (let i = 0; i < 400 && out.length < 3; i++) {
      const o = {}; dnHF.formatToParts(new Date(Date.now() + (i + off) * 864e5)).forEach(x => { o[x.type] = parseInt(x.value, 10); });
      const ev = DN_EV.find(e => e[0] === o.month && e[1] === o.day); if (ev) out.push({ name: ev[2], days: i });
    }
  } catch (e) {}
  dnEvC = { k: key, v: out }; return out;
}
function dnStreakInfo() {
  const all = (d) => { const p = dnJ('dn_prayed_' + dn9Key(d), {}); return ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].every(k => p[k]); };
  const td = new Date(), tp = dnJ('dn_prayed_' + dn9Key(td), {}), today = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].filter(k => tp[k]).length;
  let cur = 0, i = all(td) ? 0 : 1; while (i < 120 && all(new Date(td.getTime() - i * 864e5))) { cur++; i++; }
  let best = 0, run = 0; for (let j = 0; j < 120; j++) { if (all(new Date(td.getTime() - j * 864e5))) { run++; best = Math.max(best, run); } else run = 0; }
  return { cur: cur, best: best, today: today };
}
function dnHubHtml() {
  const k = dnHubK, wrap = (h, b) => '<h4>' + h + '</h4>' + b;
  if (k === 'verse') {
    const v = dnVerseToday(); if (!v) { dnQLoad().then(() => { dnHubPaint(); }); return wrap('VERSE OF THE DAY', 'Loading...'); }
    return wrap('VERSE OF THE DAY  |  ' + dnEsc(v.name) + ' ' + v.s + ':' + v.n, '<div class="dn-hub-ar">' + dnEsc(v.ar) + '</div><div style="opacity:.85;">' + dnEsc(v.en) + '</div>');
  }
  if (k === 'hadith') { const h = DN_HAD[dn9Day() % DN_HAD.length]; return wrap('HADITH OF THE DAY (MEANING)', '<div style="font-size:.88rem;">' + dnEsc(h[0]) + '</div><div style="opacity:.7;margin-top:.3rem;">Source: ' + dnEsc(h[1]) + '</div>'); }
  if (k === 'dhikr') { const d = DN_DHK[new Date().getHours() % DN_DHK.length], c = dnJ('dn_dh9_' + dn9Key(new Date()), 0);
    return wrap('DHIKR OF THIS HOUR', '<div class="dn-hub-ar">' + d[0] + '</div><div style="text-align:center;">' + dnEsc(d[1]) + '<br><span style="opacity:.75;">' + dnEsc(d[2]) + '</span></div><div style="text-align:center;margin-top:.5rem;"><button class="dn-hub-b" data-hub-dh>Count  |  ' + c + ' today</button></div>'); }
  if (k === 'event') { const e = dnEvents(); return wrap('NEXT ISLAMIC OCCASIONS', e.length ? e.map(x => '<div class="dn-nb-row"><span>' + dnEsc(x.name) + '</span><span>' + (x.days === 0 ? 'Today' : 'in ' + x.days + ' days') + '</span></div>').join('') + '<div style="opacity:.6;font-size:.66rem;margin-top:.3rem;">Dates follow the Umm al-Qura calendar and can differ by a day with moon sighting.</div>' : 'Could not calculate on this device.'); }
  if (k === 'streak') { const s = dnStreakInfo(); return wrap('PRAYER STREAK', '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem;text-align:center;"><div class="dn-cm-stat"><b>' + s.cur + '</b>day streak</div><div class="dn-cm-stat"><b>' + s.best + '</b>best</div><div class="dn-cm-stat"><b>' + s.today + '/5</b>today</div></div><div style="opacity:.7;margin-top:.4rem;">A day counts when all five prayers are marked in the Worship Report.</div>'); }
  if (k === 'khatm') { const pg = (dnJ('dn_mushaf', {}).page) || 1, days = dnJ('dn_khatm', 30), per = Math.max(1, Math.ceil((604 - pg) / days));
    return wrap('QURAN COMPLETION PLAN', 'You are on page <b>' + pg + '</b> of 604. To finish in <b>' + days + ' days</b>, read about <b>' + per + ' page' + (per > 1 ? 's' : '') + ' a day</b>.<div style="display:flex;gap:.35rem;margin:.5rem 0;flex-wrap:wrap;">' + [15, 30, 60, 90].map(d => '<button class="dn-hub-b' + (days === d ? ' on' : '') + '" data-hub-kd="' + d + '">' + d + ' days</button>').join('') + '</div><button class="dn-hub-b on" data-hub-go="quran">Continue reading</button>'); }
  const dk = 'dn_deed_' + dn9Key(new Date()), d = dnJ(dk, {}), item = (id, l) => '<button class="dn-hub-b" data-hub-deed="' + id + '" style="flex:1;">' + l + '<br><b style="font-size:1.1rem;">' + (d[id] || 0) + '</b></button>';
  return wrap('GOOD DEEDS TODAY', '<div style="display:flex;gap:.4rem;">' + item('charity', 'Charity') + item('help', 'Helped someone') + item('forgive', 'Forgave') + '</div><div style="opacity:.7;margin-top:.4rem;">Tap each time you do a good deed. It resets every day.</div>');
}
function dnHubPaint() {
  const p = document.getElementById('dn-hub-p'); if (p) p.innerHTML = dnHubHtml();
  document.querySelectorAll('[data-hub-k]').forEach(b => b.classList.toggle('on', b.dataset.hubK === dnHubK));
}
function dnHubMount() {
  document.getElementById('dn-hub')?.remove();
  if (!state.isAuthenticated || state.dashTab !== 'home') return;
  const hero = document.querySelector('main .dn-hero'); if (!hero) return;
  const el = document.createElement('div'); el.id = 'dn-hub'; el.className = 'dn-hubcard';
  el.innerHTML = '<div class="dn-hub-c">' + DN_HUB.map(h => '<button data-hub-k="' + h[0] + '" aria-label="' + h[2] + '" title="' + h[2] + '">' + ico(h[1], 18) + '</button>').join('') + '</div><div class="dn-hub-p" id="dn-hub-p"></div>';
  hero.insertAdjacentElement('afterend', el); dnHubPaint();
}
document.addEventListener('click', (e) => {
  const q = (s) => e.target.closest && e.target.closest(s);
  const k = q('[data-hub-k]'); if (k) { dnHubK = k.dataset.hubK; dnW('dn_hubk', dnHubK); dnHubPaint(); return; }
  if (q('[data-hub-dh]')) { const key = 'dn_dh9_' + dn9Key(new Date()); dnW(key, dnJ(key, 0) + 1); try { navigator.vibrate && navigator.vibrate(15); } catch (x) {} dnHubPaint(); return; }
  const kd = q('[data-hub-kd]'); if (kd) { dnW('dn_khatm', parseInt(kd.dataset.hubKd, 10)); dnHubPaint(); return; }
  const dd = q('[data-hub-deed]'); if (dd) { const key = 'dn_deed_' + dn9Key(new Date()), o = dnJ(key, {}); o[dd.dataset.hubDeed] = (o[dd.dataset.hubDeed] || 0) + 1; dnW(key, o); dnHubPaint(); return; }
  const go = q('[data-hub-go]'); if (go) { state.dashTab = go.dataset.hubGo; render(); window.scrollTo(0, 0); }
});

/* ---------- hourly reminders (verse, hadith or dhikr) ---------- */
setInterval(async () => {
  try {
    if (!state.settings || !state.isAuthenticated) return;
    const n = new Date(); if (n.getMinutes() !== 0) return;
    const key = dn9Key(n) + '-' + n.getHours(); if (dnJ('dn_hr9', '') === key) return; dnW('dn_hr9', key);
    if (notifCfg(state.settings).hourly === false || (window.__DNC && window.__DNC.hourlyReminders === false)) return;
    const h = n.getHours(); if (h >= ((window.__DNC && window.__DNC.hourlyEnd != null) ? window.__DNC.hourlyEnd : 23) || h < ((window.__DNC && window.__DNC.hourlyStart != null) ? window.__DNC.hourlyStart : 4)) return;
    let title, body;
    if (h === 8 || h === 20) { await dnQLoad(); const v = dnVerseToday(); if (v) { title = 'Verse of the day  |  ' + v.name + ' ' + v.s + ':' + v.n; body = v.en; } }
    if (!title && h % 3 === 0) { const x = DN_HAD[(dn9Day() + h) % DN_HAD.length]; title = 'Hadith reminder'; body = x[0] + '  (' + x[1] + ')'; }
    if (!title) { const d = DN_DHK[h % DN_DHK.length]; title = 'Dhikr time  |  ' + d[1]; body = d[0] + '\n' + d[2]; }
    notifyReminder(title, body); dnLog(title, body);
  } catch (e) {}
}, 20000);

/* ---------- what is new, once ---------- */
function dnWhatsNew() {
  try {
    if (!state.isAuthenticated || localStorage.getItem('dn_wn_v9')) return;
    localStorage.setItem('dn_wn_v9', '1');
    const isA = state.activeUser && state.activeUser.role === 'superadmin';
    const li = ['Verse of the day', 'Hadith of the day', 'Dhikr of the hour with a counter', 'Next Islamic occasions', 'Prayer streak', 'Quran completion plan', 'Good deeds counter'].map(x => '<div class="dn-cm-kv"><span>' + x + '</span><span></span></div>').join('');
    const d = document.createElement('div'); d.className = 'dn-modal'; d.style.zIndex = '100006';
    d.innerHTML = '<div class="dn-modal-card" style="max-width:400px;"><div class="dn-ic">' + ico('bell', 28) + '</div><div class="dn-mt">New features</div><div class="dn-ms">Open the Daily Hub on Home. It has seven features in one swipe-free card.' + (isA ? ' You also get a Security Audit Log in Settings and alerts for new clients and suspicious logins.' : '') + ' A reminder now arrives every hour.</div><div style="margin:.8rem 0;text-align:left;">' + li + '</div><button class="dn-b pri" style="width:100%;">Got it</button></div>';
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.dn-b')) d.remove(); });
    document.body.appendChild(d);
  } catch (e) {}
}
let dnWNdone = false;
const _dnRender9 = render;
render = function () {
  _dnRender9();
  try { dnV9Post(); } catch (e) {}
  try { dnHubMount(); } catch (e) {}
  if (state.isAuthenticated && !dnWNdone) { dnWNdone = true; setTimeout(dnWhatsNew, 6500); }
};

/* dn-v10-pack: 3D login, terms, progress ring, tour, owner card, announcements, avatars, toolkit, offline audio */
(function () {
  if (document.getElementById('dn-v10-css')) return;
  const s = document.createElement('style'); s.id = 'dn-v10-css';
  s.textContent =
    '.login-wrap{perspective:1100px}' +
    '.login-wrap>.noor-glass-card,.login-wrap>.admin-glass-card{transform-style:preserve-3d;transition:transform .18s ease-out;border:1px solid rgba(255,255,255,.28);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -2px 6px rgba(0,0,0,.45),0 40px 70px -20px rgba(0,0,0,.7),0 18px 30px -10px var(--red-glow)}' +
    '.login-wrap>.noor-glass-card{background-image:radial-gradient(120% 60% at 20% 0%,rgba(255,255,255,.2),transparent 55%),var(--glass-surface)}' +
    '.login-wrap .logo-halo{transform:translateZ(46px);box-shadow:0 18px 30px rgba(0,0,0,.5),0 0 34px var(--red-glow)}' +
    '.login-wrap h1{transform:translateZ(30px);text-shadow:0 3px 0 rgba(0,0,0,.4),0 10px 20px rgba(0,0,0,.4)}' +
    '.login-wrap .btn-electric,.login-wrap .btn-gold{transform:translateZ(24px);box-shadow:0 6px 0 rgba(0,0,0,.4),0 16px 26px var(--red-glow)}' +
    '.login-wrap .btn-electric:active,.login-wrap .btn-gold:active{transform:translateZ(8px) translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.4),0 6px 12px var(--red-glow)}' +
    '.login-wrap .glass-input{box-shadow:inset 0 3px 8px rgba(0,0,0,.45),0 1px 0 rgba(255,255,255,.14)}' +
    '.dn-spin{animation:dnSpin 6s linear infinite}@keyframes dnSpin{to{transform:rotate(360deg)}}' +
    '.dn-own{width:100%;max-width:min(94vw,520px);max-height:94vh;display:flex;flex-direction:column;gap:.8rem;padding:14px;border-radius:32px;overflow:auto;color:#fff;background:linear-gradient(145deg,rgba(255,255,255,.14),rgba(255,255,255,.04)),rgba(14,16,28,.92);border:1px solid rgba(255,255,255,.3);box-shadow:0 30px 80px rgba(0,0,0,.6);animation:dnPop .3s ease}' +
    '.dn-own-f{padding:6px;border-radius:30px;background:linear-gradient(135deg,#FFD700,#8a6a10,#fff3c4,#b8860b);box-shadow:0 10px 30px rgba(212,175,55,.35)}' +
    '.dn-own-i{border-radius:24px;overflow:hidden;background:#000;display:flex}.dn-own-i img{width:100%;height:auto;max-height:44vh;object-fit:cover;object-position:center 20%;display:block}' +
    '.dn-own-k{font-size:.62rem;letter-spacing:2px;color:#FFD700;font-weight:800}.dn-own-t{font-size:1.3rem;font-weight:900;margin:.2rem 0}.dn-own-m{font-size:.9rem;line-height:1.65;color:#dfe2ea}' +
    '.dn-annc{padding:.7rem .8rem}.dn-ann-h{display:flex;align-items:center;gap:.5rem;font-size:.85rem}.dn-ann-ic{width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--red)}' +
    '.dn-ann-n{font-size:.62rem;font-weight:800;padding:.1rem .45rem;border-radius:2rem;background:rgba(255,255,255,.18)}' +
    '.dn-ann-b{width:100%;margin-top:.6rem;display:flex;align-items:center;gap:.6rem;padding:.55rem;border-radius:20px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#fff;text-align:left;cursor:pointer}' +
    '.dn-ann-b>span{flex:1;min-width:0}.dn-ann-b b{display:block;font-size:.84rem}.dn-ann-b span span{display:block;font-size:.7rem;color:#c9ccd6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.dn-ann-th{width:52px;height:52px;border-radius:14px;object-fit:cover;flex-shrink:0}' +
    '.dn-annx{padding:.8rem;border-radius:22px;background:rgba(128,128,128,.12);border:1px solid var(--m-line);margin-bottom:.7rem}' +
    '.dn-annx img{width:100%;max-height:42vh;object-fit:contain;border-radius:16px;background:rgba(0,0,0,.25);margin-bottom:.6rem}' +
    '.dn-annx-t{font-size:1.05rem;font-weight:900;margin-bottom:.3rem}.dn-annx-m{font-size:.92rem;line-height:1.7;white-space:pre-wrap;color:var(--m-tx)}.dn-annx-d{font-size:.64rem;color:var(--m-sub);margin-top:.5rem}' +
    '.dn-avimg{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}' +
    '.dn-tl-r{display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding:.55rem 0;border-bottom:1px solid rgba(128,128,128,.25);font-size:.82rem}' +
    '.dn-tl-b{padding:.5rem .8rem;border-radius:.8rem;border:1px solid rgba(128,128,128,.45);background:rgba(128,128,128,.14);color:inherit;font-weight:800;font-size:.76rem;cursor:pointer}.dn-tl-b.on{background:var(--red);border-color:transparent;color:#fff}' +
    '.dn-tl-f{display:grid;grid-template-columns:repeat(6,1fr);gap:.3rem;margin:.5rem 0}.dn-tl-f button{padding:.45rem 0;font-size:.7rem}' +
    '.dn-tl-ar{direction:rtl;text-align:center;font-size:1.4rem;line-height:2;font-family:"Amiri Quran","Amiri",serif}' +
    '#dn-tour-hl{position:fixed;border:2px solid #FFD700;border-radius:18px;box-shadow:0 0 0 9999px rgba(0,0,0,.68),0 0 24px rgba(255,215,0,.5);pointer-events:none;z-index:100009;transition:all .25s}' +
    '#dn-tour-tip{position:fixed;left:50%;transform:translateX(-50%);width:calc(100% - 24px);max-width:420px;z-index:100010;padding:16px;border-radius:26px;color:#fff;background:linear-gradient(145deg,rgba(255,255,255,.14),rgba(255,255,255,.04)),rgba(14,16,28,.96);border:1px solid rgba(255,255,255,.3);box-shadow:0 20px 50px rgba(0,0,0,.6)}' +
    '#dn-tour-tip b.t{font-size:1.02rem}#dn-tour-tip p{font-size:.84rem;line-height:1.6;color:#d7d9e0;margin:.4rem 0 .7rem}' +
    '#dn-tour-tip .r{display:flex;gap:.4rem;align-items:center}#dn-tour-tip .r span{flex:1;font-size:.66rem;color:#aab}' +
    '#dn-tour-tip button{padding:.55rem .9rem;border-radius:14px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;font-weight:800;font-size:.76rem;cursor:pointer}#dn-tour-tip button.p{background:var(--red);border-color:transparent}';
  document.head.appendChild(s);
})();

document.addEventListener('pointermove', (e) => {
  const c = document.querySelector('.login-wrap>.noor-glass-card,.login-wrap>.admin-glass-card'); if (!c) return;
  const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  c.style.transform = 'rotateY(' + (x * 8).toFixed(2) + 'deg) rotateX(' + (-y * 8).toFixed(2) + 'deg)';
}, { passive: true });
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { const c = document.querySelector('.login-wrap>.noor-glass-card,.login-wrap>.admin-glass-card'); if (c) c.style.transform = ''; }, { passive: true }));

/* ---------- image helper ---------- */
function dnImgFit(file, maxDim, maxBytes, sq) {
  return new Promise(function (res, rej) {
    const fr = new FileReader();
    fr.onerror = function () { rej(new Error('read')); };
    fr.onload = function () {
      const im = new Image();
      im.onerror = function () { rej(new Error('img')); };
      im.onload = function () {
        let sx = 0, sy = 0, sw = im.width, sh = im.height;
        if (sq) { const m = Math.min(sw, sh); sx = Math.floor((sw - m) / 2); sy = Math.floor((sh - m) / 2); sw = m; sh = m; }
        const sc = Math.min(1, maxDim / Math.max(sw, sh));
        let w = Math.max(1, Math.round(sw * sc)), h = Math.max(1, Math.round(sh * sc)), q = 0.92, n = 0;
        const c = document.createElement('canvas');
        const draw = function () { c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, sx, sy, sw, sh, 0, 0, w, h); return c.toDataURL('image/jpeg', q); };
        let out = draw();
        while (out.length * 0.75 > maxBytes && n < 16) { if (q > 0.46) q -= 0.1; else { w = Math.round(w * 0.85); h = Math.round(h * 0.85); } out = draw(); n++; }
        if (out.length * 0.75 > maxBytes) rej(new Error('big')); else res(out);
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/* ---------- terms and conditions ---------- */
const DN_TERMS = [
  ['1. About DADA NOOR', 'DADA NOOR is a companion app for prayer times, Quran reading, reminders and daily worship tools. It is a helper, not a religious authority, and nothing in it is a fatwa.'],
  ['2. Accuracy of times and direction', 'Prayer times are calculated from your location with a standard method and can differ by a few minutes from your local mosque. The Qibla compass depends on your phone sensor. Please confirm important times with your local mosque or authority.'],
  ['3. Your account', 'Give your real name and a working email. One account is allowed for each email and each name. Keep your PIN secret. You are responsible for what happens under your account. The administrator may suspend, archive or delete accounts that break these terms.'],
  ['4. Information we keep', 'We keep your name, email, your PIN in a scrambled form that the administrator can access, your profile picture if you add one, and your device type. For security we also record the IP address, approximate location and time of logins and account actions. Your settings and reminders are kept on your device and backed up online.'],
  ['5. Permissions', 'The app may ask for notifications, location and motion sensors. These are used only for reminders, prayer times and the Qibla compass. You can turn them off in your phone settings at any time.'],
  ['6. Good use', 'Do not misuse the app, share your account, try to break its security, or upload pictures or messages that are unlawful or harmful.'],
  ['7. Messages from the administrator', 'The administrator may show announcements on your Home page. You can switch announcements off inside the app.'],
  ['8. Internet and offline use', 'You need the internet once to create your account. After that, the app works offline. Reminders and the Adhan can only ring while the app is allowed to run on your phone, so we cannot guarantee them if your phone stops the app.'],
  ['9. No guarantee', 'The app is provided as it is. We are not responsible for missed prayers, missed reminders or inaccurate times.'],
  ['10. Changes', 'These terms may be updated. By choosing Agree you confirm that you have read and accepted them.']
];
function dnTerms() {
  return new Promise(function (res) {
    document.getElementById('dn-terms')?.remove();
    const d = document.createElement('div'); d.id = 'dn-terms'; d.className = 'dn-modal'; d.style.zIndex = '100008';
    d.innerHTML = '<div class="dn-modal-card" style="max-width:440px;display:flex;flex-direction:column;max-height:92vh;padding:20px 18px;"><div class="dn-ic">' + ico('shield', 28) + '</div><div class="dn-mt">Terms and Conditions</div><div class="dn-ms" style="font-size:.72rem;">Please read to the end to continue.</div>' +
      '<div id="tm-sc" style="flex:1;min-height:0;overflow:auto;text-align:left;margin:.8rem 0;padding-right:.4rem;font-size:.8rem;line-height:1.65;">' + DN_TERMS.map(function (x) { return '<p style="margin-bottom:.7rem;"><b>' + x[0] + '</b><br>' + x[1] + '</p>'; }).join('') + '</div>' +
      '<label id="tm-l" style="display:flex;gap:.5rem;align-items:flex-start;font-size:.78rem;text-align:left;opacity:.45;"><input type="checkbox" id="tm-c" disabled style="margin-top:.2rem"><span>I have read and I agree to the Terms and Conditions.</span></label>' +
      '<div class="dn-row"><button class="dn-b ghost" id="tm-n">Cancel</button><button class="dn-b pri" id="tm-y" disabled style="opacity:.5">Agree and continue</button></div></div>';
    document.body.appendChild(d);
    const sc = d.querySelector('#tm-sc'), c = d.querySelector('#tm-c'), y = d.querySelector('#tm-y'), l = d.querySelector('#tm-l');
    const chk = function () { if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 10) { c.disabled = false; l.style.opacity = '1'; } };
    sc.addEventListener('scroll', chk); setTimeout(chk, 200);
    c.onchange = function () { y.disabled = !c.checked; y.style.opacity = c.checked ? '1' : '.5'; };
    d.querySelector('#tm-n').onclick = function () { d.remove(); res(false); };
    y.onclick = function () { if (!c.checked) return; d.remove(); res(true); };
  });
}
window.addEventListener('submit', async function (e) {
  const f = e.target; if (!f || f.id !== 'client-reg-form') return;
  if (window.__dnTermsOk) { window.__dnTermsOk = false; return; }
  if (window.__DNC && window.__DNC.registrationOpen === false) { e.preventDefault(); e.stopImmediatePropagation(); return dnRegErr(f, window.__DNC.closedMessage || 'Registration is closed at the moment. Please try again later.'); }
  e.preventDefault(); e.stopImmediatePropagation();
  const name = (document.getElementById('reg-name').value || '').trim(), email = (document.getElementById('reg-email').value || '').trim().toLowerCase(), pin = (document.getElementById('reg-pin').value || '').trim();
  if (!navigator.onLine) return dnRegErr(f, 'Internet is required to create an account. Register once online, then the app works offline.');
  if (name.length < 3) return dnRegErr(f, 'Enter your full name (at least 3 letters).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return dnRegErr(f, 'Enter a valid email address.');
  if (!/^\d{4}$/.test(pin)) return dnRegErr(f, 'PIN must be exactly 4 digits.');
  if (!(window.__DNC && window.__DNC.requireTerms === false) && !(await dnTerms())) return;
  try { dnAuditLog('terms_accepted', { email: email, name: name, detail: 'Terms v1 accepted' }); } catch (x) {}
  window.__dnTermsOk = true;
  try { f.requestSubmit(); } catch (x) { f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); }
}, true);

/* ---------- 22-second progress ring ---------- */
function dnRing() {
  document.getElementById('dn-ring')?.remove();
  const d = document.createElement('div'); d.id = 'dn-ring'; d.className = 'dn-modal'; d.style.cssText = 'z-index:100010;background:rgba(5,5,8,.95)';
  d.innerHTML = '<div style="text-align:center;color:#fff;width:100%;max-width:340px;"><div style="position:relative;width:210px;height:210px;margin:0 auto;">' +
    '<svg class="dn-spin" viewBox="0 0 120 120" width="210" height="210" style="position:absolute;inset:0"><circle cx="60" cy="60" r="57" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="1.5" stroke-dasharray="3 7"/></svg>' +
    '<svg viewBox="0 0 120 120" width="210" height="210" style="position:absolute;inset:0"><circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="8"/><circle id="rg-a" cx="60" cy="60" r="50" fill="none" stroke="#FF1744" stroke-width="8" stroke-linecap="round" stroke-dasharray="314.16" stroke-dashoffset="314.16" transform="rotate(-90 60 60)"/></svg>' +
    '<div id="rg-p" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:2.2rem;font-weight:900;">0%</div></div>' +
    '<div id="rg-t" style="font-size:1.15rem;font-weight:900;margin-top:1.2rem;">Creating your account</div><div id="rg-s" style="font-size:.78rem;color:#c9ccd6;margin-top:.4rem;">Please wait. Do not close the app.</div></div>';
  document.body.appendChild(d);
  const T0 = Date.now(), TOT = (((window.__DNC && window.__DNC.ringSeconds) || 22) * 1000), st = [['Creating your account', 'Setting up your profile'], ['Verifying your account', 'Checking your details securely'], ['Launching your dashboard', 'Almost ready']];
  let fin = false, resolveDone = null;
  const iv = setInterval(function () {
    const a = d.querySelector('#rg-a'); if (!a) { clearInterval(iv); return; }
    const el = Math.min(TOT, Date.now() - T0), p = el / TOT;
    a.style.strokeDashoffset = String(314.16 * (1 - p)); a.style.stroke = 'hsl(' + Math.round(p * 140) + ',88%,58%)';
    d.querySelector('#rg-p').textContent = Math.round(p * 100) + '%';
    const i = Math.min(2, Math.floor(p * 3)); d.querySelector('#rg-t').textContent = st[i][0]; d.querySelector('#rg-s').textContent = st[i][1];
    if (el >= TOT && !fin) { fin = true; clearInterval(iv); setTimeout(function () { d.remove(); if (resolveDone) resolveDone(); }, 500); }
  }, 100);
  setTimeout(function () { clearInterval(iv); d.remove(); }, 90000);
  return { close: function () { clearInterval(iv); d.remove(); }, done: function () { return new Promise(function (r) { resolveDone = r; if (fin && !document.getElementById('dn-ring')) r(); }); } };
}

/* ---------- guided tour ---------- */
const DN_TOUR_S = [
  ['.dn-hero', 'Your home', 'Your name, the live clock, the date and the countdown to the next prayer.'],
  ['#dn-hub', 'Daily Hub', 'Seven daily features in one card: verse, hadith, dhikr, occasions, prayer streak, Quran plan and good deeds. Tap the round icons.'],
  ['.dn-hbell', 'Notifications', 'Tap the bell to see what is next and to control your alerts.'],
  ['.dn-tiles', 'Your apps', 'Every part of DADA NOOR is one tap away from these icons.'],
  ['.dn-tiles .dn-go[data-tab="prayers"]', 'Prayer Times', 'All five prayers for today, with alarms you can switch on or off.'],
  ['.dn-tiles .dn-go[data-tab="quran"]', 'Holy Quran', 'Read page by page. It works offline, and you can save recitation for offline listening.'],
  ['.dn-tiles .dn-go[data-tab="qibla"]', 'Qibla', 'A compass that points to the Kaaba.'],
  ['.dn-tiles .dn-go[data-tab="reminders"]', 'Reminders', 'Make your own reminders and choose how often they repeat.'],
  ['.dn-tiles .dn-go[data-tab="worship"]', 'Worship', 'Switch on fasting, Duha, Tahajjud and adhkar reminders.'],
  ['.dn-tiles .dn-go[data-tab="tasbih"]', 'Tasbih', 'A counter for your dhikr.'],
  ['.dn-tiles .dn-go[data-tab="report"]', 'Worship Report', 'Mark your prayers and print or save your report as a PDF.'],
  ['.dn-tiles .dn-go[data-tab="tools"]', 'Toolkit', 'Qada tracker, Zakat calculator, fasting log, duas, journal and charity log.'],
  ['.dn-tiles .dn-go[data-tab="profile"]', 'My Profile', 'Change your name, PIN and profile picture.'],
  ['.nav-pill[data-tab="settings"]', 'Settings', 'Appearance, notifications and the offline center.'],
  [null, 'You are ready', 'May Allah accept your worship. You can replay this tour any time from My Profile.']
];
let dnTourI = 0;
function dnTourEnd() { document.getElementById('dn-tour')?.remove(); }
function dnTourStart() {
  const u = state.activeUser; if (u) { try { localStorage.setItem('dn_tour_' + u.id, 'done'); } catch (e) {} }
  dnTourI = 0; if (state.dashTab !== 'home') { state.dashTab = 'home'; render(); }
  setTimeout(dnTourShow, 500);
}
function dnTourShow() {
  document.getElementById('dn-tour')?.remove();
  while (dnTourI < DN_TOUR_S.length && DN_TOUR_S[dnTourI][0] && !document.querySelector(DN_TOUR_S[dnTourI][0])) dnTourI++;
  if (dnTourI >= DN_TOUR_S.length) return;
  const s = DN_TOUR_S[dnTourI], el = s[0] ? document.querySelector(s[0]) : null, n = DN_TOUR_S.length, last = dnTourI === n - 1;
  if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'auto' });
  setTimeout(function () {
    const root = document.createElement('div'); root.id = 'dn-tour';
    let pos = 'top:' + Math.max(10, window.innerHeight / 2 - 100) + 'px;', hl = '';
    const bl = '<div style="position:fixed;inset:0;z-index:100008;' + (el ? '' : 'background:rgba(0,0,0,.68);') + '"></div>';
    if (el) {
      const r = el.getBoundingClientRect();
      hl = '<div id="dn-tour-hl" style="left:' + (r.left - 6) + 'px;top:' + (r.top - 6) + 'px;width:' + (r.width + 12) + 'px;height:' + (r.height + 12) + 'px;"></div>';
      pos = (r.bottom + 12 + 210 < window.innerHeight) ? 'top:' + (r.bottom + 14) + 'px;' : 'bottom:' + (window.innerHeight - r.top + 14) + 'px;';
    }
    root.innerHTML = bl + hl + '<div id="dn-tour-tip" style="' + pos + '"><b class="t">' + dnEsc(s[1]) + '</b><p>' + dnEsc(s[2]) + '</p><div class="r"><span>Step ' + (dnTourI + 1) + ' of ' + n + '</span>' +
      (last ? '' : '<button data-tour="skip">Skip</button>') + (dnTourI > 0 ? '<button data-tour="back">Back</button>' : '') + '<button class="p" data-tour="next">' + (last ? 'Finish' : 'Next') + '</button></div></div>';
    document.body.appendChild(root);
  }, 120);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-tour]'); if (!b) return;
  const a = b.dataset.tour;
  if (a === 'skip') dnTourEnd(); else if (a === 'back') { dnTourI = Math.max(0, dnTourI - 1); dnTourShow(); }
  else { if (dnTourI >= DN_TOUR_S.length - 1) dnTourEnd(); else { dnTourI++; dnTourShow(); } }
});
function dnTourMaybe() {
  const u = state.activeUser; if (!u || u.role === 'superadmin') return;
  try { if (localStorage.getItem('dn_tour_' + u.id) !== 'pending') return; } catch (e) { return; }
  if (document.getElementById('dn-own') || document.getElementById('dn-gate')) return;
  setTimeout(dnTourStart, 600);
}

/* ---------- owner welcome card ---------- */
const DN_WMSG = [
  'Welcome back to DADA NOOR. May Allah fill your day with blessings, ease and light.',
  'A small deed done with sincerity is beloved to Allah. Start today with your prayer on time.',
  'Take a moment today to read a few verses of the Quran. Even one page brings peace.',
  'May Allah accept your fasting, your prayers and your every good intention.',
  'Remember Allah often today. Your tasbih, your adhkar and your reminders are ready for you.',
  'Be kind to your family and your neighbours today. Good character is part of faith.',
  'Thank you for being part of this community. May Allah keep your heart steady and grateful.'
];
function dnOwnerShow(force) {
  try {
    const u = state.activeUser; if (!u || u.role === 'superadmin') return;
    const k = 'dn_own_' + u.id + '_' + dn9Key(new Date());
    if (!force && localStorage.getItem(k)) return;
    localStorage.setItem(k, '1');
    document.getElementById('dn-own')?.remove();
    const nm = String(u.name || '').trim().split(' ')[0] || 'dear friend';
    const d = document.createElement('div'); d.id = 'dn-own'; d.className = 'dn-modal'; d.style.zIndex = '100007';
    d.innerHTML = '<div class="dn-own"><div class="dn-own-f"><div class="dn-own-i"><img alt="" src="./public/owner.webp" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'./public/owner.jpg\'}else{this.parentNode.parentNode.style.display=\'none\'}"></div></div>' +
      '<div><div class="dn-own-k">A MESSAGE FROM THE OWNER</div><div class="dn-own-t">Assalamu Alaikum, ' + dnEsc(nm) + '</div><div class="dn-own-m">' + dnEsc(DN_WMSG[dn9Day() % DN_WMSG.length]) + '</div></div>' +
      '<button class="dn-b pri" id="dn-own-x" style="width:100%;">Close</button></div>';
    document.body.appendChild(d);
    d.querySelector('#dn-own-x').onclick = function () { d.remove(); dnTourMaybe(); };
  } catch (e) {}
}
const _dnSW10 = dnShowWelcome;
dnShowWelcome = function () {
  const u = state.activeUser;
  if (u && u.role !== 'superadmin') { dnOwnerShow(false); dnTourMaybe(); return; }
  _dnSW10();
};

/* ---------- avatars ---------- */
const dnAvMap = {};
const dnAvKey = (u) => 'dn_av_' + String((u && u.email) || '').toLowerCase();
function dnAvOf(u) { try { return localStorage.getItem(dnAvKey(u)) || dnAvMap[String(u.email).toLowerCase()] || ''; } catch (e) { return ''; } }
async function dnAvPush(u, val) {
  const e = String(u.email).toLowerCase(); let ok = false;
  if (u.role === 'superadmin') ok = (await cloudPutSettings('avatar:' + e, { a: val })).ok;
  else ok = (await dnRest('dn_profiles?email=eq.' + encodeURIComponent(e), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ avatar: val }) })).ok;
  dnW('dn_avs_' + e, ok && val ? 1 : 0); return ok;
}
async function dnAvPull() {
  const u = state.activeUser; if (!u || !navigator.onLine) return;
  const e = String(u.email).toLowerCase(); let av = null, got = false;
  if (u.role === 'superadmin') { const r = await cloudGetSettings('avatar:' + e); if (r.ok) { got = true; av = (r.row && r.row.data && r.row.data.a) || null; } }
  else { const r = await dnRest('dn_profiles?select=avatar&email=eq.' + encodeURIComponent(e) + '&limit=1'); if (r.ok && Array.isArray(r.body)) { got = true; av = (r.body[0] && r.body[0].avatar) || null; } }
  if (!got) return;
  let loc = null; try { loc = localStorage.getItem(dnAvKey(u)); } catch (x) {}
  if (av && av.indexOf('data:image/') === 0) { try { localStorage.setItem(dnAvKey(u), av); } catch (x) {} dnW('dn_avs_' + e, 1); }
  else if (loc) { if (dnJ('dn_avs_' + e, 0) === 1) { try { localStorage.removeItem(dnAvKey(u)); } catch (x) {} dnW('dn_avs_' + e, 0); } else await dnAvPush(u, loc); }
}
function dnAvatarApply() {
  if (!state.isAuthenticated || !state.activeUser) return;
  const av = dnAvOf(state.activeUser); if (!av || av.indexOf('data:image/') !== 0) return;
  document.querySelectorAll('.dn-avatar').forEach(function (el) { el.innerHTML = '<img class="dn-avimg" alt="" src="' + av + '">'; });
  const pv = document.getElementById('av-prev'); if (pv) pv.innerHTML = '<img class="dn-avimg" alt="" src="' + av + '">';
}
function dnProfileExtra() {
  document.getElementById('dn-pfx')?.remove();
  if (!state.isAuthenticated || state.dashTab !== 'profile') return;
  const col = document.querySelector('main > div'); if (!col) return;
  const u = state.activeUser, adm = u.role === 'superadmin', av = dnAvOf(u);
  const el = document.createElement('div'); el.id = 'dn-pfx'; el.className = 'noor-glass-card';
  el.innerHTML = '<div style="display:flex;align-items:center;gap:.9rem;"><div id="av-prev" class="dn-avatar" style="width:72px;height:72px;font-size:1.8rem;">' + dnEsc(String(u.name || '?').trim().charAt(0).toUpperCase()) + '</div><div style="flex:1;"><div style="font-weight:900;">Profile picture</div><div style="font-size:.7rem;opacity:.7;">Maximum ' + (adm ? '2 MB' : '200 KB') + '. Bigger pictures are shrunk to fit.</div></div></div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem;margin-top:.7rem;"><label class="dn-cm-chip" style="text-align:center;display:block;">Upload picture<input id="av-file" type="file" accept="image/*" hidden></label><button class="dn-cm-chip" data-av-rm' + (av ? '' : ' disabled') + '>Remove picture</button></div>' +
    (adm ? '' : '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem;margin-top:.4rem;"><button class="dn-cm-chip" data-tour-go>Take the tour</button><button class="dn-cm-chip" data-own-go>Welcome card</button></div>');
  col.insertAdjacentElement('afterbegin', el);
}
document.addEventListener('change', async function (e) {
  if (!e.target || e.target.id !== 'av-file') return;
  const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f || !state.activeUser) return;
  if (!/^image\//.test(f.type)) { UI.toast('Choose an image file'); return; }
  const adm = state.activeUser.role === 'superadmin';
  try {
    const d = await dnImgFit(f, adm ? 900 : 320, adm ? ((window.__DNC && window.__DNC.adminAvatarMB) || 2) * 1048576 : ((window.__DNC && window.__DNC.clientAvatarKB) || 200) * 1024, true);
    try { localStorage.setItem(dnAvKey(state.activeUser), d); } catch (x) { UI.toast('Not enough storage for this picture'); return; }
    await dnAvPush(state.activeUser, d); UI.toast('Picture updated'); render();
  } catch (x) { UI.toast('Could not use this picture. Try another one.'); }
});
document.addEventListener('click', async function (e) {
  const q = (s) => e.target.closest && e.target.closest(s);
  if (q('[data-av-rm]') && state.activeUser) {
    try { localStorage.removeItem(dnAvKey(state.activeUser)); } catch (x) {}
    await dnAvPush(state.activeUser, null); UI.toast('Picture removed'); render(); return;
  }
  if (q('[data-tour-go]')) { dnTourStart(); return; }
  if (q('[data-own-go]')) { dnOwnerShow(true); return; }
  const rm = q('[data-cm-avrm]');
  if (rm) {
    const p = (state.profiles || []).find(function (x) { return x.id === rm.dataset.cmAvrm; }); if (!p) return;
    const em = String(p.email).toLowerCase();
    const r = await dnRest('dn_profiles?email=eq.' + encodeURIComponent(em), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ avatar: null }) });
    if (r.ok) { delete dnAvMap[em]; rm.remove(); UI.toast('Picture removed'); dnCmMount(); } else UI.toast('Could not remove. Check your internet.');
  }
});
let dnAvAllAt = 0;
async function dnAvAll() {
  if (!navigator.onLine || Date.now() - dnAvAllAt < 30000) { dnCmAvPaint(); return; }
  dnAvAllAt = Date.now();
  const r = await dnRest('dn_profiles?select=email,avatar&avatar=not.is.null&limit=500');
  if (r.ok && Array.isArray(r.body)) r.body.forEach(function (x) { dnAvMap[String(x.email).toLowerCase()] = x.avatar; });
  dnCmAvPaint();
}
function dnCmAvPaint() {
  document.querySelectorAll('.dn-cm-row').forEach(function (b) {
    const p = (state.profiles || []).find(function (x) { return x.id === b.dataset.cmOpen; });
    const av = p && dnAvMap[String(p.email).toLowerCase()], el = b.querySelector('.dn-cm-av');
    if (av && el && av.indexOf('data:image/') === 0) el.innerHTML = '<img class="dn-avimg" alt="" src="' + av + '">';
  });
}
document.addEventListener('input', (e) => { if (e.target && e.target.id === 'dn-cm-q') dnCmAvPaint(); });
const _dnCmOpen10 = dnCmOpen;
dnCmOpen = function (id) {
  _dnCmOpen10(id);
  try {
    const p = (state.profiles || []).find(function (x) { return x.id === id; }), sh = document.getElementById('dn-cm-sheet'); if (!p || !sh) return;
    const av = dnAvMap[String(p.email).toLowerCase()];
    if (av && av.indexOf('data:image/') === 0) {
      const a = sh.querySelector('.dn-cm-av'); if (a) a.innerHTML = '<img class="dn-avimg" alt="" src="' + av + '">';
      const cl = sh.querySelector('[data-cm-close]'); if (cl) cl.insertAdjacentHTML('beforebegin', '<button class="dn-cm-act" data-cm-avrm="' + dnEsc(p.id) + '" style="background:linear-gradient(135deg,#6b7280,#374151);">Remove profile picture</button>');
    }
  } catch (e) {}
};

/* ---------- announcements (clients) ---------- */
const dnAnnOn = () => { try { return localStorage.getItem('dn_ann_on') !== '0'; } catch (e) { return true; } };
function dnAnnLive() { const n = Date.now(); return dnJ('dn_ann', []).filter(function (x) { return x && x.active !== false && (!x.expires_at || Date.parse(x.expires_at) > n); }); }
const dnImgOk = (s) => typeof s === 'string' && s.indexOf('data:image/') === 0;
function dnAnnMount() {
  document.getElementById('dn-ann')?.remove();
  if (!state.isAuthenticated || state.dashTab !== 'home' || !state.activeUser || state.activeUser.role === 'superadmin') return;
  const live = dnAnnLive(); if (!live.length) return;
  const on = dnAnnOn(), m = live[0];
  const el = document.createElement('div'); el.id = 'dn-ann'; el.className = 'dn-hubcard dn-annc';
  el.innerHTML = '<div class="dn-ann-h"><span class="dn-ann-ic">' + ico('bell', 17) + '</span><b>Announcements</b><span class="dn-ann-n">' + live.length + '</span><button class="dn-nb-tg' + (on ? ' on' : '') + '" data-ann-t style="margin-left:auto;padding:.35rem .6rem;"><span>' + (on ? 'On' : 'Off') + '</span><i></i></button></div>' +
    (on ? '<button class="dn-ann-b" data-ann-open>' + (dnImgOk(m.image) ? '<img class="dn-ann-th" alt="" src="' + m.image + '">' : '') + '<span><b>' + dnEsc(m.title || 'New message') + '</b><span>' + dnEsc(String(m.body || '').replace(/\s+/g, ' ').slice(0, 90)) + '</span></span>' + ico('chevR', 16) + '</button>' : '');
  const anchor = document.getElementById('dn-hub') || document.querySelector('main .dn-hero'); if (anchor) anchor.insertAdjacentElement('afterend', el);
}
function dnAnnCard(m) {
  const link = (m.link && /^https?:\/\//i.test(m.link)) ? '<a href="' + dnEsc(m.link) + '" target="_blank" rel="noopener noreferrer" class="dn-b pri" style="display:block;text-align:center;text-decoration:none;margin-top:.6rem;">' + dnEsc(m.link_label || 'Open link') + '</a>' : '';
  return '<div class="dn-annx">' + (dnImgOk(m.image) ? '<img alt="" src="' + m.image + '">' : '') + '<div class="dn-annx-t">' + dnEsc(m.title || '') + '</div><div class="dn-annx-m">' + dnEsc(m.body || '') + '</div>' + link +
    '<div class="dn-annx-d">' + new Date(m.created_at).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) + (m.expires_at ? '  |  until ' + new Date(m.expires_at).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) : '') + '</div></div>';
}
function dnAnnOpen() {
  document.getElementById('dn-annm')?.remove();
  const d = document.createElement('div'); d.id = 'dn-annm'; d.className = 'dn-modal'; d.style.zIndex = '100006';
  d.innerHTML = '<div class="dn-modal-card" style="max-width:460px;text-align:left;padding:18px;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.6rem;"><div class="dn-mt" style="margin:0;">Announcements</div><button class="dn-b ghost" data-annm-x style="padding:.4rem .8rem;">Close</button></div>' + dnAnnLive().map(dnAnnCard).join('') + '</div>';
  d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-annm-x]')) d.remove(); });
  document.body.appendChild(d);
}
let dnAnnBusy = false;
async function dnAnnPoll() {
  if (dnAnnBusy || !navigator.onLine || !state.activeUser || state.activeUser.role === 'superadmin') return;
  dnAnnBusy = true;
  try {
    const r = await dnRest('dn_messages?select=*&active=eq.true&order=created_at.desc&limit=20');
    if (r.ok && Array.isArray(r.body)) {
      const prev = JSON.stringify(dnJ('dn_ann', [])); dnW('dn_ann', r.body);
      const seen = dnJ('dn_annseen', null), ids = r.body.map(function (x) { return x.id; });
      if (seen === null) dnW('dn_annseen', ids);
      else {
        if (dnAnnOn()) r.body.filter(function (x) { return seen.indexOf(x.id) < 0 && (!x.expires_at || Date.parse(x.expires_at) > Date.now()); }).forEach(function (x) { notifyReminder('New message: ' + (x.title || 'DADA NOOR'), String(x.body || '').slice(0, 120)); try { dnLog('New message: ' + (x.title || ''), x.body || ''); } catch (e) {} });
        dnW('dn_annseen', ids.concat(seen).slice(0, 100));
      }
      if (prev !== JSON.stringify(r.body) && !document.getElementById('dn-annm')) dnAnnMount();
    }
  } catch (e) {} finally { dnAnnBusy = false; }
}
setInterval(dnAnnPoll, 20000);
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') dnAnnPoll(); });
document.addEventListener('click', (e) => {
  const q = (s) => e.target.closest && e.target.closest(s);
  if (q('[data-ann-t]')) { try { localStorage.setItem('dn_ann_on', dnAnnOn() ? '0' : '1'); } catch (x) {} dnAnnMount(); return; }
  if (q('[data-ann-open]')) dnAnnOpen();
});

/* ---------- Message Center (Super Administrator) ---------- */
let dnMcD = { title: '', body: '', link: '', label: '', dur: '86400', img: '' }, dnMcRows = [];
function dnMcList() {
  const l = document.getElementById('mc-list'); if (!l) return;
  const n = Date.now();
  l.innerHTML = dnMcRows.length ? dnMcRows.map(function (m) {
    const exp = m.expires_at && Date.parse(m.expires_at) <= n, st = !m.active ? ['Off', '#8b93a7'] : exp ? ['Expired', '#f59e0b'] : ['Live', '#1fb868'];
    return '<div class="dn-au-r"><div class="dn-au-t"><b style="font-size:.82rem;">' + dnEsc(m.title || '(no title)') + '</b><span class="dn-cm-bd" style="color:' + st[1] + '">' + st[0] + '</span></div><div class="dn-au-s">' + dnEsc(String(m.body || '').slice(0, 80)) + '</div><div class="dn-au-s">' + (m.expires_at ? 'Until ' + new Date(m.expires_at).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) : 'No end time') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem;margin-top:.4rem;"><button class="dn-cm-chip" data-mc-tg="' + m.id + '">' + (m.active ? 'Turn off' : 'Turn on') + '</button><button class="dn-cm-chip" data-mc-del="' + m.id + '">Delete</button></div></div>';
  }).join('') : '<div style="font-size:.78rem;opacity:.7;text-align:center;padding:.5rem;">No messages yet.</div>';
}
async function dnMcLoad() { const r = await dnRest('dn_messages?select=*&order=created_at.desc&limit=30'); if (r.ok && Array.isArray(r.body)) { dnMcRows = r.body; dnMcList(); } else { const s = document.getElementById('mc-st'); if (s) s.textContent = r.status === 404 ? 'Messages table missing. Run the SQL in Supabase once.' : 'Could not load messages.'; } }
function dnMcMount() {
  document.getElementById('dn-mc')?.remove();
  if (!state.isAuthenticated || !state.activeUser || state.activeUser.role !== 'superadmin' || state.dashTab !== 'settings') return;
  const main = document.querySelector('main'); if (!main) return;
  const D = dnMcD, el = document.createElement('div'); el.id = 'dn-mc'; el.className = 'noor-glass-card'; el.style.marginBottom = '1.1rem';
  const durs = [['3600', '1 hour'], ['21600', '6 hours'], ['86400', '1 day'], ['259200', '3 days'], ['604800', '7 days'], ['2592000', '30 days'], ['0', 'Until I turn it off']];
  el.innerHTML = '<h3 style="font-size:1rem;font-weight:900;">Message Center</h3><div style="font-size:.7rem;opacity:.7;margin:.3rem 0 .7rem;">Post a message that every client sees on their Home page.</div>' +
    '<input class="dn-cm-s" id="mc-title" maxlength="80" placeholder="Title" value="' + dnEsc(D.title) + '">' +
    '<textarea class="dn-cm-s" id="mc-body" rows="5" maxlength="1500" placeholder="Message text" style="resize:vertical;">' + dnEsc(D.body) + '</textarea>' +
    '<div id="mc-pv">' + (D.img ? '<img alt="" src="' + D.img + '" style="width:100%;max-height:30vh;object-fit:contain;border-radius:14px;margin-bottom:.4rem;">' : '') + '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem;margin-bottom:.5rem;"><label class="dn-cm-chip" style="text-align:center;display:block;">Add picture<input id="mc-img" type="file" accept="image/*" hidden></label><button class="dn-cm-chip" data-mc-noimg>Remove picture</button></div>' +
    '<input class="dn-cm-s" id="mc-link" placeholder="Link (https://...) optional" value="' + dnEsc(D.link) + '"><input class="dn-cm-s" id="mc-label" maxlength="40" placeholder="Button text, e.g. Read more" value="' + dnEsc(D.label) + '">' +
    '<select class="dn-cm-s" id="mc-dur" style="background:#111;">' + durs.map(function (x) { return '<option value="' + x[0] + '"' + (D.dur === x[0] ? ' selected' : '') + '>Show for: ' + x[1] + '</option>'; }).join('') + '</select>' +
    '<button class="dn-cm-chip on" id="mc-post" style="width:100%;padding:.8rem;">Post message</button><div id="mc-st" style="font-size:.7rem;opacity:.8;margin:.5rem 0;"></div><div id="mc-list"></div>';
  main.insertBefore(el, document.getElementById('dn-cm') || main.children[1] || null);
  dnMcList(); dnMcLoad();
}
document.addEventListener('input', (e) => { const id = e.target && e.target.id; const m = { 'mc-title': 'title', 'mc-body': 'body', 'mc-link': 'link', 'mc-label': 'label' }; if (m[id]) dnMcD[m[id]] = e.target.value; });
document.addEventListener('change', async (e) => {
  if (!e.target) return;
  if (e.target.id === 'mc-dur') dnMcD.dur = e.target.value;
  if (e.target.id === 'mc-img') {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    try { dnMcD.img = await dnImgFit(f, 1000, 300000, false); const pv = document.getElementById('mc-pv'); if (pv) pv.innerHTML = '<img alt="" src="' + dnMcD.img + '" style="width:100%;max-height:30vh;object-fit:contain;border-radius:14px;margin-bottom:.4rem;">'; }
    catch (x) { UI.toast('Could not use this picture'); }
  }
});
document.addEventListener('click', async (e) => {
  const q = (s) => e.target.closest && e.target.closest(s), st = (m) => { const s = document.getElementById('mc-st'); if (s) s.textContent = m; };
  if (q('[data-mc-noimg]')) { dnMcD.img = ''; const pv = document.getElementById('mc-pv'); if (pv) pv.innerHTML = ''; return; }
  if (q('#mc-post')) {
    const D = dnMcD, title = D.title.trim(), body = D.body.trim(), link = D.link.trim();
    if (!title && !body && !D.img) { st('Add a title, text or a picture first.'); return; }
    if (link && !/^https?:\/\//i.test(link)) { st('The link must start with https://'); return; }
    if (!navigator.onLine) { st('Connect to the internet to post.'); return; }
    st('Posting...');
    const r = await dnRest('dn_messages', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([{ title: title || null, body: body || null, image: D.img || null, link: link || null, link_label: D.label.trim() || null, expires_at: D.dur !== '0' ? new Date(Date.now() + parseInt(D.dur, 10) * 1000).toISOString() : null, active: true, by_email: state.activeUser.email }]) });
    if (r.ok) { dnMcD = { title: '', body: '', link: '', label: '', dur: D.dur, img: '' }; UI.toast('Message posted'); dnMcMount(); }
    else st(r.status === 404 ? 'Messages table missing. Run the SQL in Supabase once.' : 'Could not post (' + (r.status || 'offline') + ').');
    return;
  }
  const tg = q('[data-mc-tg]');
  if (tg) { const m = dnMcRows.find(function (x) { return String(x.id) === tg.dataset.mcTg; }); if (!m) return; const r = await dnRest('dn_messages?id=eq.' + m.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ active: !m.active }) }); if (r.ok) { m.active = !m.active; dnMcList(); UI.toast(m.active ? 'Message is live' : 'Message turned off'); } else st('Could not change it.'); return; }
  const dl = q('[data-mc-del]');
  if (dl) { if (!await UI.confirmCard({ title: 'Delete this message?', message: 'Clients will stop seeing it.', confirmText: 'Delete', danger: true })) return; const r = await dnRest('dn_messages?id=eq.' + dl.dataset.mcDel, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); if (r.ok) { dnMcRows = dnMcRows.filter(function (x) { return String(x.id) !== dl.dataset.mcDel; }); dnMcList(); UI.toast('Message deleted'); } else st('Could not delete.'); }
});

/* ---------- Toolkit ---------- */
const DN_TOOLS = [['qada', 'Qada'], ['zakat', 'Zakat'], ['fast', 'Fasting'], ['dua', 'Duas'], ['journal', 'Journal'], ['charity', 'Charity']];
let dnToolK = dnJ('dn_toolk', 'qada');
const DN_DUA = [
  ['Before eating', 'بِسْمِ ٱللَّهِ', 'Bismillah', 'In the name of Allah'],
  ['After eating', 'ٱلْحَمْدُ لِلَّهِ ٱلَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِينَ', 'Alhamdu lillahil ladhi at-amana wa saqana wa ja-alana muslimin', 'Praise be to Allah who fed us, gave us drink and made us Muslims'],
  ['Before sleeping', 'بِاسْمِكَ ٱللَّهُمَّ أَمُوتُ وَأَحْيَا', 'Bismika Allahumma amutu wa ahya', 'In Your name, O Allah, I die and I live'],
  ['On waking up', 'ٱلْحَمْدُ لِلَّهِ ٱلَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ ٱلنُّشُورُ', 'Alhamdu lillahil ladhi ahyana ba-da ma amatana wa ilayhin nushur', 'Praise be to Allah who gave us life after death, and to Him is the return'],
  ['Leaving the home', 'بِسْمِ ٱللَّهِ تَوَكَّلْتُ عَلَى ٱللَّهِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِٱللَّهِ', 'Bismillah tawakkaltu alallah wa la hawla wa la quwwata illa billah', 'In the name of Allah, I trust in Allah, there is no power or strength except with Allah'],
  ['When travelling', 'سُبْحَانَ ٱلَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ', 'Subhanal ladhi sakhkhara lana hadha wa ma kunna lahu muqrinin wa inna ila rabbina lamunqalibun', 'Glory to Him who subjected this to us, and we could not have done it ourselves. To our Lord we shall return'],
  ['In distress', 'لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ ٱلظَّالِمِينَ', 'La ilaha illa anta subhanaka inni kuntu minaz zalimin', 'There is no god but You, glory to You, I was among the wrongdoers']
];
const dnToolsPage = () => '<div style="display:flex;flex-direction:column;gap:1.1rem;"><div class="noor-glass-card"><h3 style="font-size:1rem;font-weight:900;">Islamic Toolkit</h3><div style="font-size:.72rem;opacity:.7;margin:.2rem 0 .7rem;">Six everyday tools. Everything stays on your phone and works offline.</div><div class="dn-cm-chips" style="grid-template-columns:repeat(3,1fr);">' + DN_TOOLS.map(function (x) { return '<button class="dn-cm-chip' + (dnToolK === x[0] ? ' on' : '') + '" data-tl="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div id="dn-tl-p"></div></div></div>';
const _dnPage10 = dnPage;
dnPage = function (tab, sch) { if (tab === 'tools') return dnToolsPage(); return _dnPage10(tab, sch); };
function dnHYear() { try { const p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { year: 'numeric' }).formatToParts(new Date()); return (p.find(function (x) { return x.type === 'year'; }) || {}).value || 'x'; } catch (e) { return 'x'; } }
const dnNum = (v) => parseFloat(v) || 0;
function dnZakatRes() {
  const z = dnJ('dn_zakat', {}), assets = dnNum(z.cash) + dnNum(z.gold) + dnNum(z.silver) + dnNum(z.inv) - dnNum(z.debt), nisab = 85 * dnNum(z.gp);
  if (!dnNum(z.gp)) return 'Enter the current price of 1 gram of gold to see the nisab.';
  const f = function (n) { return n.toLocaleString(undefined, { maximumFractionDigits: 2 }); };
  return 'Net wealth: <b>' + f(assets) + '</b><br>Nisab (85 g of gold): <b>' + f(nisab) + '</b><br>' + (assets >= nisab ? 'Zakat due (2.5%): <b style="font-size:1.2rem;">' + f(assets * 0.025) + '</b>' : 'Your wealth is below the nisab, so zakat is not due now.');
}
function dnToolHtml() {
  const k = dnToolK, inp = 'class="dn-cm-s"';
  if (k === 'qada') {
    const q = dnJ('dn_qada', {}), PR = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']; let tot = 0;
    const rows = PR.map(function (p) { tot += q[p] || 0; return '<div class="dn-tl-r"><b>' + t(p) + '</b><span style="display:flex;gap:.4rem;align-items:center;"><button class="dn-tl-b" data-qd="' + p + ':-1">-</button><b style="min-width:2.4rem;text-align:center;">' + (q[p] || 0) + '</b><button class="dn-tl-b on" data-qd="' + p + ':1">+</button></span></div>'; }).join('');
    return '<div style="font-size:.74rem;opacity:.75;margin-bottom:.4rem;">Keep count of missed prayers you still owe. Tap - each time you make one up.</div>' + rows + '<div class="dn-tl-r"><b>Total owed</b><b style="font-size:1.1rem;">' + tot + '</b></div>';
  }
  if (k === 'zakat') {
    const z = dnJ('dn_zakat', {}), f = function (id, l) { return '<label style="font-size:.7rem;opacity:.75;">' + l + '</label><input ' + inp + ' inputmode="decimal" id="zk-' + id + '" value="' + dnEsc(z[id] || '') + '" placeholder="0">'; };
    return f('gp', 'Price of 1 gram of gold (your currency)') + f('cash', 'Cash and savings') + f('gold', 'Value of gold you own') + f('silver', 'Value of silver you own') + f('inv', 'Business goods and investments') + f('debt', 'Debts you owe now') + '<div id="zk-res" style="padding:.7rem;border-radius:1rem;background:rgba(128,128,128,.14);font-size:.82rem;line-height:1.7;">' + dnZakatRes() + '</div><div style="font-size:.64rem;opacity:.65;margin-top:.5rem;">Zakat is due after a full lunar year of owning wealth above the nisab. Scholars differ on details, so confirm with a trusted scholar.</div>';
  }
  if (k === 'fast') {
    const key = 'dn_fast_r_' + dnHYear(), r = dnJ(key, []), cnt = r.filter(Boolean).length, qf = dnJ('dn_fast_q', 0), sk = 'dn_fast_s_' + new Date().getFullYear() + '-' + (new Date().getMonth() + 1), sf = dnJ(sk, 0);
    let g = ''; for (let i = 0; i < 30; i++) g += '<button class="dn-tl-b' + (r[i] ? ' on' : '') + '" data-fr="' + i + '">' + (i + 1) + '</button>';
    const ctr = function (id, l, v) { return '<div class="dn-tl-r"><b>' + l + '</b><span style="display:flex;gap:.4rem;align-items:center;"><button class="dn-tl-b" data-fc="' + id + ':-1">-</button><b style="min-width:2rem;text-align:center;">' + v + '</b><button class="dn-tl-b on" data-fc="' + id + ':1">+</button></span></div>'; };
    return '<div style="font-size:.74rem;opacity:.75;">Ramadan this year: <b>' + cnt + '</b> of 30 days. Tap a day you fasted.</div><div class="dn-tl-f">' + g + '</div>' + ctr('q', 'Qada fasts still owed', qf) + ctr('s', 'Sunnah fasts this month', sf);
  }
  if (k === 'dua') return '<div style="max-height:58vh;overflow:auto;">' + DN_DUA.map(function (d) { return '<div class="dn-annx"><b style="font-size:.86rem;">' + d[0] + '</b><div class="dn-tl-ar">' + d[1] + '</div><div style="font-size:.76rem;font-style:italic;opacity:.85;">' + dnEsc(d[2]) + '</div><div style="font-size:.78rem;margin-top:.3rem;">' + dnEsc(d[3]) + '</div></div>'; }).join('') + '<div style="font-size:.64rem;opacity:.65;">Please check the wording against a trusted source before you memorise it.</div></div>';
  if (k === 'journal') {
    const j = dnJ('dn_journal', []);
    return '<textarea ' + inp + ' id="jn-t" rows="4" maxlength="800" placeholder="What are you grateful for today?" style="resize:vertical;"></textarea><button class="dn-cm-chip on" data-jn-add style="width:100%;padding:.7rem;margin-bottom:.6rem;">Save entry</button><div style="max-height:44vh;overflow:auto;">' +
      (j.length ? j.slice(0, 20).map(function (x, i) { return '<div class="dn-annx"><div class="dn-annx-m" style="font-size:.84rem;">' + dnEsc(x.txt) + '</div><div class="dn-annx-d">' + new Date(x.t).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) + '  |  <a href="#" data-jn-del="' + i + '" style="color:var(--red);">Delete</a></div></div>'; }).join('') : '<div style="font-size:.78rem;opacity:.7;text-align:center;">No entries yet.</div>') + '</div>';
  }
  const c = dnJ('dn_charity', []), mo = new Date().getFullYear() + '-' + new Date().getMonth(), tot = c.filter(function (x) { const d = new Date(x.t); return d.getFullYear() + '-' + d.getMonth() === mo; }).reduce(function (a, x) { return a + (x.amt || 0); }, 0);
  return '<div class="dn-tl-r"><b>Given this month</b><b style="font-size:1.1rem;">' + tot.toLocaleString(undefined, { maximumFractionDigits: 2 }) + '</b></div><input ' + inp + ' id="ch-a" inputmode="decimal" placeholder="Amount" style="margin-top:.5rem;"><input ' + inp + ' id="ch-n" maxlength="60" placeholder="Note (optional)"><button class="dn-cm-chip on" data-ch-add style="width:100%;padding:.7rem;margin-bottom:.5rem;">Add to log</button><div style="max-height:36vh;overflow:auto;">' +
    c.slice(0, 20).map(function (x, i) { return '<div class="dn-tl-r"><span>' + dnEsc(x.note || 'Charity') + '<br><span style="font-size:.64rem;opacity:.65;">' + new Date(x.t).toLocaleDateString([], { day: 'numeric', month: 'short' }) + '</span></span><span><b>' + (x.amt || 0).toLocaleString() + '</b> <a href="#" data-ch-del="' + i + '" style="color:var(--red);font-size:.7rem;">x</a></span></div>'; }).join('') + '</div>';
}
function dnToolPaint() {
  const p = document.getElementById('dn-tl-p'); if (!p) return;
  p.innerHTML = dnToolHtml();
  document.querySelectorAll('[data-tl]').forEach(function (b) { b.classList.toggle('on', b.dataset.tl === dnToolK); });
}
function dnTileTools() {
  if (!state.isAuthenticated || state.dashTab !== 'home') return;
  const g = document.querySelector('.dn-tiles > div'); if (!g || g.querySelector('[data-tab="tools"]')) return;
  g.insertAdjacentHTML('beforeend', '<button class="dn-go" data-tab="tools" style="display:flex;flex-direction:column;align-items:center;gap:0.5rem;padding:0.9rem 0.4rem;border-radius:1.2rem;background:rgba(255,255,255,0.05);border:1px solid rgba(192,192,192,0.25);color:#fff;cursor:pointer;"><span style="width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:linear-gradient(145deg,rgba(255,23,68,0.35),rgba(8,8,8,0.8));border:1px solid rgba(255,23,68,0.55);">' + ico('shield', 22) + '</span><span style="font-size:0.72rem;font-weight:800;">Toolkit</span></button>');
}
document.addEventListener('input', (e) => {
  const id = e.target && e.target.id; if (!id || id.indexOf('zk-') !== 0) return;
  const z = dnJ('dn_zakat', {}); z[id.slice(3)] = e.target.value; dnW('dn_zakat', z);
  const r = document.getElementById('zk-res'); if (r) r.innerHTML = dnZakatRes();
});
document.addEventListener('click', (e) => {
  const q = (s) => e.target.closest && e.target.closest(s);
  const tl = q('[data-tl]'); if (tl) { dnToolK = tl.dataset.tl; dnW('dn_toolk', dnToolK); dnToolPaint(); return; }
  const qd = q('[data-qd]'); if (qd) { const a = qd.dataset.qd.split(':'), o = dnJ('dn_qada', {}); o[a[0]] = Math.max(0, (o[a[0]] || 0) + parseInt(a[1], 10)); dnW('dn_qada', o); dnToolPaint(); return; }
  const fr = q('[data-fr]'); if (fr) { const key = 'dn_fast_r_' + dnHYear(), r = dnJ(key, []); r[parseInt(fr.dataset.fr, 10)] = !r[parseInt(fr.dataset.fr, 10)]; dnW(key, r); dnToolPaint(); return; }
  const fc = q('[data-fc]'); if (fc) { const a = fc.dataset.fc.split(':'), d = parseInt(a[1], 10), key = a[0] === 'q' ? 'dn_fast_q' : 'dn_fast_s_' + new Date().getFullYear() + '-' + (new Date().getMonth() + 1); dnW(key, Math.max(0, dnJ(key, 0) + d)); dnToolPaint(); return; }
  if (q('[data-jn-add]')) { const t0 = (document.getElementById('jn-t').value || '').trim(); if (!t0) return; const j = dnJ('dn_journal', []); j.unshift({ t: Date.now(), txt: t0 }); dnW('dn_journal', j.slice(0, 100)); dnToolPaint(); UI.toast('Saved'); return; }
  const jd = q('[data-jn-del]'); if (jd) { e.preventDefault(); const j = dnJ('dn_journal', []); j.splice(parseInt(jd.dataset.jnDel, 10), 1); dnW('dn_journal', j); dnToolPaint(); return; }
  if (q('[data-ch-add]')) { const a = dnNum(document.getElementById('ch-a').value); if (a <= 0) { UI.toast('Enter an amount'); return; } const c = dnJ('dn_charity', []); c.unshift({ t: Date.now(), amt: a, note: (document.getElementById('ch-n').value || '').trim() }); dnW('dn_charity', c.slice(0, 200)); dnToolPaint(); UI.toast('Added'); return; }
  const cd = q('[data-ch-del]'); if (cd) { e.preventDefault(); const c = dnJ('dn_charity', []); c.splice(parseInt(cd.dataset.chDel, 10), 1); dnW('dn_charity', c); dnToolPaint(); }
});

/* ---------- offline Quran recitation ---------- */
let dnAudStop = false, dnAudBusy = false;
function dnQuranDl() {
  document.getElementById('dn-qdl')?.remove();
  if (!state.isAuthenticated || state.dashTab !== 'quran') return;
  const pg = document.getElementById('mf-page'); if (!pg || !pg.previousElementSibling) return;
  const el = document.createElement('div'); el.id = 'dn-qdl'; el.className = 'noor-glass-card';
  el.innerHTML = '<div style="font-weight:900;font-size:.9rem;margin-bottom:.2rem;">Offline recitation</div><div style="font-size:.68rem;opacity:.7;margin-bottom:.6rem;">Save the recitation of your chosen reciter, then it plays with no internet.</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem;"><button class="dn-cm-chip" data-qd-page>Save this page</button><button class="dn-cm-chip" data-qd-surah>Save this surah</button></div><div id="dn-qdl-s" style="font-size:.68rem;opacity:.8;margin-top:.5rem;"></div>';
  pg.parentElement.appendChild(el);
}
let dnQdP = null, dnQdD = null;
function dnQdLoad() { if (dnQdP) return dnQdP; dnQdP = fetch('./public/quran/mushaf.json').then(function (r) { return r.json(); }).then(function (j) { dnQdD = j; }).catch(function () { dnQdP = null; }); return dnQdP; }
async function dnAudRun(ids) {
  const st = function (m) { const e = document.getElementById('dn-qdl-s'); if (e) e.textContent = m; };
  if (dnAudBusy) { dnAudStop = true; st('Stopping...'); return; }
  if (!navigator.onLine) { st('Connect to the internet to save recitation.'); return; }
  dnAudBusy = true; dnAudStop = false;
  const rec = dnJ('dn_mushaf', {}).reciter || 'ar.alafasy'; let done = 0, fail = 0, i = 0;
  try {
    const c = await caches.open('dn-qaudio');
    const work = async function () {
      while (i < ids.length && !dnAudStop) {
        const g = ids[i++], u = 'https://cdn.islamic.network/quran/audio/64/' + rec + '/' + g + '.mp3';
        try { if (!(await c.match(u))) { const r = await fetch(u); if (!r.ok) throw new Error('x'); await c.put(u, new Response(await r.blob(), { headers: { 'Content-Type': 'audio/mpeg' } })); } done++; } catch (e) { fail++; }
        st('Saved ' + done + ' of ' + ids.length + (fail ? ' (' + fail + ' failed)' : '') + '. Tap a save button again to stop.');
      }
    };
    await Promise.all([work(), work(), work()]);
  } catch (e) { fail = ids.length; }
  dnAudBusy = false;
  st(dnAudStop ? 'Stopped. ' + done + ' saved.' : (fail ? 'Finished with ' + fail + ' failed. Check your internet and run again.' : 'All ' + done + ' verses are saved for offline listening.'));
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
}
document.addEventListener('click', async (e) => {
  const q = (s) => e.target.closest && e.target.closest(s);
  const isP = q('[data-qd-page]'), isS = q('[data-qd-surah]'); if (!isP && !isS) return;
  await dnQdLoad(); if (!dnQdD) return;
  const pg = Math.min(604, Math.max(1, dnJ('dn_mushaf', {}).page || 1)), verses = dnQdD.p[pg - 1];
  if (isP) { dnAudRun(verses.map(function (a) { return a[2]; })); return; }
  const s0 = verses[0][0], ids = []; dnQdD.p.forEach(function (p) { p.forEach(function (a) { if (a[0] === s0) ids.push(a[2]); }); });
  dnAudRun(ids);
});

/* ---------- stay on the same page, including the login screen ---------- */
const DN_AUI = 'dn_authui';
function dnUiSave() { if (!state.isAuthenticated && state.settings) dnW(DN_AUI, { m: state.portalMode, c: state.clientTab }); }
(function () {
  let hasSess = false; try { hasSess = !!localStorage.getItem('dn_session'); } catch (e) {}
  if (hasSess) return;
  const sv = dnJ(DN_AUI, null); if (!sv) return;
  let n = 0; const iv = setInterval(function () {
    n++;
    if (state.settings && state.profiles) { clearInterval(iv); if (!state.isAuthenticated && (sv.m !== state.portalMode || sv.c !== state.clientTab)) { state.portalMode = sv.m || 'client'; state.clientTab = sv.c || state.clientTab; render(); } }
    else if (n > 100) clearInterval(iv);
  }, 100);
})();
document.addEventListener('input', (e) => { const id = e.target && e.target.id; if (id === 'reg-name' || id === 'reg-email') { const d = dnJ('dn_regd', {}); d[id] = e.target.value; dnW('dn_regd', d); } });
function dnDraftRestore() { if (state.isAuthenticated) return; const d = dnJ('dn_regd', {}); ['reg-name', 'reg-email'].forEach(function (id) { const el = document.getElementById(id); if (el && !el.value && d[id]) el.value = d[id]; }); }

/* ---------- wiring ---------- */
let dnAvPulled = null, dnAnnFirst = null;
function dnV10Post() {
  dnUiSave(); dnDraftRestore();
  if (!state.isAuthenticated || !state.activeUser) return;
  const id = state.activeUser.id;
  if (dnAvPulled !== id) { dnAvPulled = id; dnAvPull().then(dnAvatarApply).catch(function () {}); }
  if (dnAnnFirst !== id) { dnAnnFirst = id; setTimeout(dnAnnPoll, 1500); }
  dnTileTools(); dnAnnMount(); dnAvatarApply(); dnProfileExtra(); dnToolPaint(); dnMcMount(); dnQuranDl();
  if (state.activeUser.role === 'superadmin' && state.dashTab === 'settings') { dnAvAll(); dnSettingsAcc(); }
}
const _dnRender10 = render;
render = function () { _dnRender10(); try { dnV10Post(); } catch (e) {} };

/* dn-update-gate: online users must update before they can use the app */
(function () {
  const cur = String(window.__DN_BUILD || '0');
  function gate(v) {
    if (document.getElementById('dn-upd')) return;
    const d = document.createElement('div');
    d.id = 'dn-upd';
    d.style.cssText = 'position:fixed;inset:0;z-index:200000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(5,5,8,.96);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);';
    d.innerHTML = '<div style="width:100%;max-width:380px;text-align:center;padding:28px 22px;border-radius:30px;color:#fff;font-family:system-ui,sans-serif;background:linear-gradient(145deg,rgba(255,255,255,.14),rgba(255,255,255,.04)),rgba(14,16,28,.96);border:1px solid rgba(255,255,255,.3);box-shadow:0 30px 80px rgba(0,0,0,.6);">' +
      '<img src="./public/icon-192.png" alt="" style="width:84px;height:84px;border-radius:22px;object-fit:contain;margin-bottom:12px" onerror="this.style.display=\'none\'">' +
      '<div style="font-size:1.2rem;font-weight:900;">Update required</div>' +
      '<div id="upd-m" style="font-size:.86rem;line-height:1.6;color:#c9ccd6;margin:.5rem 0 1rem;">A new version of DADA NOOR is ready. Please update to continue. It takes a few seconds.</div>' +
      '<div style="height:8px;border-radius:8px;background:rgba(255,255,255,.14);overflow:hidden;margin-bottom:1rem;"><i id="upd-b" style="display:block;height:100%;width:0;border-radius:8px;background:linear-gradient(90deg,#FFD700,#FF1744);transition:width .4s"></i></div>' +
      '<button id="upd-go" style="width:100%;padding:14px;border:0;border-radius:16px;background:linear-gradient(135deg,#FF1744,#C4002B);color:#fff;font-weight:900;font-size:1rem;cursor:pointer;">Update now</button></div>';
    (document.body || document.documentElement).appendChild(d);
    const go = d.querySelector('#upd-go'), bar = d.querySelector('#upd-b'), msg = d.querySelector('#upd-m');
    go.onclick = async function () {
      go.disabled = true; go.style.opacity = '.6'; go.textContent = 'Updating...'; bar.style.width = '30%';
      try { sessionStorage.setItem('dn_upd', v); } catch (e) {}
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.update(); bar.style.width = '60%';
            const w = reg.installing || reg.waiting;
            if (w && w.state !== 'activated') await new Promise(function (res) { const t = setTimeout(res, 20000); w.addEventListener('statechange', function () { if (w.state === 'activated') { clearTimeout(t); res(); } }); });
          }
        }
      } catch (e) {}
      bar.style.width = '100%'; msg.textContent = 'Opening the new version...';
      setTimeout(function () { location.reload(); }, 400);
    };
  }
  async function check() {
    if (!navigator.onLine || document.getElementById('dn-upd')) return;
    try {
      const c = new AbortController(), to = setTimeout(function () { c.abort(); }, 5000);
      const r = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store', signal: c.signal });
      clearTimeout(to); if (!r.ok) return;
      const j = await r.json(), v = j && j.v ? String(j.v) : '';
      if (!v || v === cur) return;
      let tried = ''; try { tried = sessionStorage.getItem('dn_upd') || ''; } catch (e) {}
      if (tried === v) return;
      gate(v);
    } catch (e) {}
  }
  check(); setInterval(check, 120000);
  window.addEventListener('online', check);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
})();

/* dn-v12-pack: two-factor gate for the administrator, remote configuration, maintenance mode, pushed updates */
const DN_CD = dnCfgDefaults();
const DN_ARR = { welcomeMsgs: DN_WMSG, hadithList: DN_HAD, verseList: DN_VK, termsText: DN_TERMS };
const DN_ORIG = { tr: {}, arr: {} };
Object.keys(DN_ARR).forEach(function (k) { DN_ORIG.arr[k] = DN_ARR[k].slice(); });
let dnCfgSig = '';
function dnCfgLoad() { try { return JSON.parse(localStorage.getItem('dn_cfg') || '{}'); } catch (e) { return {}; } }
function dnParseLines(k, txt) {
  const L = String(txt || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
  if (k === 'welcomeMsgs') return L;
  if (k === 'verseList') return L.filter(function (x) { return /^\d{1,3}:\d{1,3}$/.test(x); });
  const P2 = L.map(function (x) { return x.split('|').map(function (s) { return s.trim(); }); });
  if (k === 'hadithList') return P2.filter(function (a) { return a[0]; }).map(function (a) { return [a[0], a[1] || '']; });
  if (k === 'termsText') return P2.filter(function (a) { return a[0] && a[1]; }).map(function (a) { return [a[0], a.slice(1).join(' | ')]; });
  return [];
}
function dnCfgApply(raw) {
  const c = Object.assign({}, DN_CD, raw || {}); window.__DNC = c;
  let st = document.getElementById('dn-cfg-css');
  if (!st) { st = document.createElement('style'); st.id = 'dn-cfg-css'; document.head.appendChild(st); }
  try { st.textContent = dnBuildCss(c); } catch (e) { st.textContent = ''; }
  DN_CFGSCHEMA.forEach(function (p) { p.fields.forEach(function (f) {
    if (!f.tr) return;
    Object.keys(translations).forEach(function (lang) {
      const key = lang + '.' + f.tr; if (!(key in DN_ORIG.tr)) DN_ORIG.tr[key] = translations[lang][f.tr];
      const v = String(c[f.k] || '').trim();
      if (v) translations[lang][f.tr] = v; else if (DN_ORIG.tr[key] === undefined) delete translations[lang][f.tr]; else translations[lang][f.tr] = DN_ORIG.tr[key];
    });
  }); });
  Object.keys(DN_ARR).forEach(function (k) { const p = dnParseLines(k, c[k]); const src = p.length ? p : DN_ORIG.arr[k]; DN_ARR[k].length = 0; src.forEach(function (x) { DN_ARR[k].push(x); }); });
  NOTIF_DEFAULTS.repeatCount = c.defaultRepeat; NOTIF_DEFAULTS.snoozeMin = c.defaultSnooze; NOTIF_DEFAULTS.forceGate = c.forceGate !== false; NOTIF_DEFAULTS.persistent = c.alwaysOn !== false; NOTIF_DEFAULTS.tone = c.defaultTone;
  try { MS.applyFont(); } catch (e) {}
  const sig = JSON.stringify(raw || {});
  if (sig !== dnCfgSig) { dnCfgSig = sig; if (state.settings && !document.querySelector('input:focus,textarea:focus,select:focus')) { try { render(); } catch (e) {} } }
  dnMaintCheck(); dnNonceCheck(c);
}
async function dnCfgFetch() {
  if (!navigator.onLine) return;
  const r = await dnRest('dn_config?select=value&key=eq.app&limit=1');
  if (r.ok && Array.isArray(r.body)) { const v = (r.body[0] && r.body[0].value) || {}; try { localStorage.setItem('dn_cfg', JSON.stringify(v)); } catch (e) {} dnCfgApply(v); }
}
function dnMaintCheck() {
  const c = window.__DNC || {}, old = document.getElementById('dn-maint');
  const admin = state.isAuthenticated && state.activeUser && state.activeUser.role === 'superadmin';
  let by = false; try { by = sessionStorage.getItem('dn_mbypass') === '1'; } catch (e) {}
  const show = c.maintOn === true && !admin && !(by && !state.isAuthenticated);
  if (!show) { if (old) old.remove(); return; }
  const sig = [c.maintTitle, c.maintMsg, c.maintEta, state.isAuthenticated].join('|');
  if (old && old.dataset.s === sig) return; if (old) old.remove();
  const d = document.createElement('div'); d.id = 'dn-maint'; d.dataset.s = sig;
  d.style.cssText = 'position:fixed;inset:0;z-index:190000;display:flex;align-items:center;justify-content:center;padding:20px;background:radial-gradient(circle at 50% 0%,rgba(255,23,68,.3),#05050a 60%);';
  d.innerHTML = '<div style="width:100%;max-width:400px;text-align:center;padding:30px 22px;border-radius:34px;color:#fff;font-family:system-ui,sans-serif;background:linear-gradient(145deg,rgba(255,255,255,.16),rgba(255,255,255,.04)),rgba(14,16,28,.94);border:1px solid rgba(255,255,255,.3);box-shadow:0 30px 80px rgba(0,0,0,.6);">' +
    '<img src="./public/icon-192.png" alt="" style="width:84px;height:84px;border-radius:22px;object-fit:contain;margin-bottom:12px"><div style="font-size:1.3rem;font-weight:900;">' + dnEsc(c.maintTitle || 'We will be right back') + '</div>' +
    '<div style="font-size:.9rem;line-height:1.65;color:#c9ccd6;margin:.6rem 0;white-space:pre-wrap;">' + dnEsc(c.maintMsg || 'DADA NOOR is being updated. Please try again soon.') + '</div>' +
    (c.maintEta ? '<div style="font-size:.82rem;color:#FFD700;font-weight:800;margin-bottom:.6rem;">Expected back: ' + dnEsc(c.maintEta) + '</div>' : '') +
    (state.isAuthenticated ? '' : '<button id="dn-mb" style="background:none;border:0;color:#8e99c4;font-size:.74rem;cursor:pointer;margin-top:.6rem;text-decoration:underline;">Administrator access</button>') + '</div>';
  document.body.appendChild(d);
  const b = d.querySelector('#dn-mb'); if (b) b.onclick = function () { try { sessionStorage.setItem('dn_mbypass', '1'); } catch (e) {} d.remove(); };
}
function dnNonceCheck(c) {
  const n = c.pushNonce; if (!n) return; let seen = null; try { seen = localStorage.getItem('dn_nonce'); } catch (e) {}
  if (seen === null) { try { localStorage.setItem('dn_nonce', String(n)); } catch (e) {} return; }
  if (String(n) === seen || document.getElementById('dn-fupd')) return;
  const d = document.createElement('div'); d.id = 'dn-fupd'; d.style.cssText = 'position:fixed;inset:0;z-index:250000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(5,5,8,.96);';
  d.innerHTML = '<div style="width:100%;max-width:380px;text-align:center;padding:28px 22px;border-radius:30px;color:#fff;font-family:system-ui,sans-serif;background:rgba(14,16,28,.96);border:1px solid rgba(255,255,255,.3);"><img src="./public/icon-192.png" alt="" style="width:80px;height:80px;border-radius:20px;object-fit:contain;margin-bottom:10px"><div style="font-size:1.2rem;font-weight:900;">Update required</div><div style="font-size:.86rem;line-height:1.6;color:#c9ccd6;margin:.5rem 0 1rem;">' + dnEsc(c.updateMsg || 'A new version is ready. Please update to continue.') + '</div><button id="dn-fu" style="width:100%;padding:14px;border:0;border-radius:16px;background:linear-gradient(135deg,#FF1744,#C4002B);color:#fff;font-weight:900;font-size:1rem;cursor:pointer;">Update now</button></div>';
  document.body.appendChild(d);
  d.querySelector('#dn-fu').onclick = async function () { try { localStorage.setItem('dn_nonce', String(n)); } catch (e) {} try { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); } catch (e) {} location.reload(); };
}
const _dnOwn12 = dnOwnerShow;
dnOwnerShow = function (force) {
  const m = (window.__DNC || {}).ownerCard;
  if (!force) { if (m === 'never') return; if (m === 'always') { try { const u = state.activeUser; if (u) localStorage.removeItem('dn_own_' + u.id + '_' + dn9Key(new Date())); } catch (e) {} } }
  return _dnOwn12(force);
};
const _dnTour12 = dnTourMaybe;
dnTourMaybe = function () { if ((window.__DNC || {}).tourOn === false) return; return _dnTour12(); };

/* ---- two-factor gate ---- */
function dnMfaCheck() {
  const need = state.isAuthenticated && state.activeUser && state.activeUser.role === 'superadmin';
  let ov = document.getElementById('dn-mfa');
  if (!need) { if (ov) ov.remove(); try { sessionStorage.removeItem('dn_mfa_ok'); } catch (e) {} return; }
  let ok = false; try { ok = sessionStorage.getItem('dn_mfa_ok') === '1'; } catch (e) {}
  if (ok || ov) return;
  ov = document.createElement('div'); ov.id = 'dn-mfa';
  ov.style.cssText = 'position:fixed;inset:0;z-index:300000;overflow:auto;display:flex;align-items:center;justify-content:center;padding:16px;background:radial-gradient(circle at 50% 0%,rgba(255,23,68,.28),#05050a 62%);';
  const box = document.createElement('div'); box.style.cssText = 'width:100%;max-width:440px;'; ov.appendChild(box); document.body.appendChild(ov);
  MFA.mountGate(box, { email: SUPER_ADMIN_EMAIL, redirect: location.origin + '/', onOk: function () {
    try { sessionStorage.setItem('dn_mfa_ok', '1'); } catch (e) {} ov.remove();
    try { dnAuditLog('mfa_ok', { detail: 'Two-factor verified' }); } catch (e) {} render();
  } });
}
function dnMfaCardMount() {
  document.getElementById('dn-mfa-card')?.remove();
  if (!state.isAuthenticated || !state.activeUser || state.activeUser.role !== 'superadmin' || state.dashTab !== 'settings') return;
  const main = document.querySelector('main'); if (!main) return;
  const el = document.createElement('div'); el.id = 'dn-mfa-card'; el.className = 'noor-glass-card'; el.style.marginBottom = '1.1rem';
  el.innerHTML = '<h3 style="font-size:1rem;font-weight:900;">Two-Factor Authentication</h3><div id="dn-mfa-st" style="font-size:.78rem;opacity:.8;margin:.5rem 0;line-height:1.6;">Checking...</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem;"><button class="dn-cm-chip" id="dn-mfa-reset">Reset authenticator</button><a class="dn-cm-chip" style="text-align:center;text-decoration:none;display:block;color:inherit" href="/maintenance.html" target="_blank">Open Maintenance</a></div>';
  main.insertBefore(el, document.getElementById('dn-cm') || main.children[1] || null);
  try { dnSettingsAcc(); } catch (e) {}
  MFA.status(SUPER_ADMIN_EMAIL).then(function (s) { const t = document.getElementById('dn-mfa-st'); if (t) t.textContent = (s.stage === 'ok' || s.stage === 'challenge') ? 'Enabled. An authenticator code is required every time you log in as Super Administrator.' : 'Not enabled yet. The setup screen appears on your next login.'; }).catch(function () { const t = document.getElementById('dn-mfa-st'); if (t) t.textContent = 'Could not check. Connect to the internet.'; });
}
document.addEventListener('click', async function (e) {
  if (!(e.target.closest && e.target.closest('#dn-mfa-reset'))) return;
  if (!await UI.confirmCard({ title: 'Reset the authenticator?', message: 'Your current authenticator stops working and you set up a new QR code now.', confirmText: 'Reset', danger: true })) return;
  try { await MFA.resetFactors(); try { sessionStorage.removeItem('dn_mfa_ok'); } catch (x) {} document.getElementById('dn-mfa')?.remove(); dnMfaCheck(); }
  catch (x) { UI.toast('Could not reset: ' + ((x && x.message) || 'try again')); }
});
const _dnRender12 = render;
render = function () { _dnRender12(); try { dnMfaCheck(); } catch (e) {} try { dnMfaCardMount(); } catch (e) {} try { dnMaintCheck(); } catch (e) {} };

dnCfgApply(dnCfgLoad());
setTimeout(dnCfgFetch, 1500); setInterval(dnCfgFetch, 60000);
window.addEventListener('online', dnCfgFetch);
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') dnCfgFetch(); });
if (/type=recovery|access_token/.test(location.hash)) { MFA.client().catch(function () {}); setTimeout(function () { try { UI.toast('Log in as Super Administrator to set your new password'); } catch (e) {} }, 1800); }

/* dn-v13-split: client site and Super Administrator site are separate pages */
const DN_ADMIN_PAGE = !!window.__DN_ADMIN_ONLY;
(function () {
  const s = document.createElement('style'); s.id = 'dn-v13-css';
  s.textContent = DN_ADMIN_PAGE ? '.portal-switch-btn[data-mode="client"]{display:none!important}' : '.portal-switch-btn[data-mode="superadmin"]{display:none!important}';
  document.head.appendChild(s);
  state.portalMode = DN_ADMIN_PAGE ? 'superadmin' : 'client';
})();
const _dnRender13 = render;
render = function () {
  try {
    if (DN_ADMIN_PAGE) {
      if (!state.isAuthenticated && state.portalMode !== 'superadmin') state.portalMode = 'superadmin';
      if (state.isAuthenticated && state.activeUser && state.activeUser.role !== 'superadmin') {
        state.isAuthenticated = false; state.activeUser = null;
        state.errorMsg = 'This page is for the Super Administrator only.';
        try { localStorage.removeItem('dn_session'); } catch (e) {}
      }
    } else {
      if (state.portalMode === 'superadmin') state.portalMode = 'client';
      if (state.isAuthenticated && state.activeUser && state.activeUser.role === 'superadmin') { location.replace('./super-administrator.html'); return; }
    }
  } catch (e) {}
  _dnRender13();
};

/* dn-v15-native: native Android prayer alarms, Adhan service, setup screen */
const DN_NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
let DN_PA = null;
try { if (DN_NATIVE) DN_PA = window.Capacitor.registerPlugin ? window.Capacitor.registerPlugin('PrayerAlarm') : window.Capacitor.Plugins.PrayerAlarm; } catch (e) { DN_PA = null; }
if (DN_PA) window.__DN_NATIVE = true;
const DN_SND = { turkiye: 'turkey.mp3', madinah_two: 'madina2.mp3', al_rajhi: 'rajhi.mp3', makkah_ali_mulla: 'makkah.mp3', madinah_nabawi: 'madina.mp3', makkah_fajr: 'fajr.mp3', al_aqsa: 'alaqsa.mp3' };

function dnNativePlan() {
  const S = state.settings; if (!S) return [];
  const cfg = notifCfg(S), out = [], now = Date.now();
  let n = 1000;
  const vol = Math.min(1, Math.max(0.2, (S.alarmVolume || 1.6) / 1.6));
  const snd = DN_SND[S.selectedSound] || 'makkah.mp3';
  for (let d = 0; d < 7; d++) {
    const day = new Date(now + d * 864e5);
    const sch = computePrayers(S.lat, S.lng, day, S.method, S.asrMethod, S.adjustments);
    sch.list.forEach(function (p) {
      const at = p.time.getTime(), name = t(p.key), tm = fmt(p.time);
      const v = { prayer: name, time: tm, minutes: 0, location: S.locationName };
      if (cfg.perPrayer[p.key] !== false) {
        cfg.preMins.forEach(function (m) {
          const a2 = at - m * 60000;
          if (a2 > now + 5000) out.push({ id: ++n, at: a2, adhan: false, title: fillTpl(cfg.preTitleTpl, Object.assign({}, v, { minutes: m })), body: fillTpl(cfg.preBodyTpl, Object.assign({}, v, { minutes: m })) });
        });
      }
      if (at > now + 5000 && S.alarms && S.alarms[p.key]) {
        const isAdhan = p.key !== 'sunrise';
        out.push({ id: ++n, at: at, adhan: isAdhan, sound: p.key === 'fajr' ? 'fajr.mp3' : snd, vol: vol, title: isAdhan ? fillTpl(cfg.titleTpl, v) : name, body: isAdhan ? fillTpl(cfg.bodyTpl, v) : 'The sun has risen at ' + tm + '.' });
      }
    });
    const ds = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 1);
    try {
      P.dnAgenda(S, sch, ds, t).filter(function (x) { return x.kind === 'task' && x.time.getTime() > now + 5000; }).forEach(function (x) {
        out.push({ id: ++n, at: x.time.getTime(), adhan: false, title: x.label, body: 'It is time for ' + x.label + ' (' + fmt(x.time) + ').' });
      });
    } catch (e) { }
    (S.customReminders || []).forEach(function (r) {
      if (!r.enabled) return;
      const dow = day.getDay();
      if (r.days === 'weekdays' && (dow === 0 || dow === 6)) return;
      if (r.days === 'weekends' && dow !== 0 && dow !== 6) return;
      const hm = String(r.time || '').split(':').map(Number);
      if (isNaN(hm[0]) || isNaN(hm[1])) return;
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hm[0], hm[1], 0).getTime();
      if (at > now + 5000) out.push({ id: ++n, at: at, adhan: false, title: r.title, body: 'Your reminder for ' + fmt(new Date(at)) + '.' });
    });
  }
  out.sort(function (a, b) { return a.at - b.at; });
  return out.slice(0, 280);
}
let dnNSig = '';
async function dnNativeSync(force) {
  if (!DN_PA || !state.settings) return;
  try {
    const plan = dnNativePlan();
    const sig = JSON.stringify(plan.map(function (p) { return [p.at, p.title, p.adhan, p.sound]; }));
    if (!force && sig === dnNSig) return;
    const r = await DN_PA.schedule({ alarms: plan });
    dnNSig = sig;
    try { localStorage.setItem('dn_nsync', JSON.stringify({ at: Date.now(), n: r.count })); } catch (e) { }
  } catch (e) { }
}
if (DN_PA) {
  setTimeout(function () { dnNativeSync(true); }, 3000);
  setInterval(function () { dnNativeSync(false); }, 60000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') dnNativeSync(false); });
}

const DN_TIPS = [
  [/xiaomi|redmi|poco/i, 'Xiaomi, Redmi, POCO: Settings > Apps > Manage apps > DADA NOOR > turn on Autostart, and set Battery saver to No restrictions.'],
  [/tecno|infinix|itel/i, 'Tecno, Infinix, itel: open Phone Master or Phone Manager, allow DADA NOOR under Auto-start, and set its battery usage to No restrictions.'],
  [/samsung/i, 'Samsung: Settings > Apps > DADA NOOR > Battery > Unrestricted. In Battery > Background usage limits, remove DADA NOOR from Sleeping apps.'],
  [/oppo|realme|oneplus/i, 'Oppo, Realme, OnePlus: Settings > Apps > DADA NOOR > turn on Auto-launch, and set Battery usage to Allow background activity.'],
  [/vivo|iqoo/i, 'Vivo, iQOO: Settings > Battery > Background power consumption > allow DADA NOOR, and turn on Autostart for it.']
];
async function dnNativeOpen() {
  if (!DN_PA) return;
  document.getElementById('dn-nat')?.remove();
  const d = document.createElement('div'); d.id = 'dn-nat'; d.className = 'dn-modal'; d.style.zIndex = '100020';
  document.body.appendChild(d);
  const paint = async function () {
    let s = {}; try { s = await DN_PA.status(); } catch (e) { }
    let sy = {}; try { sy = JSON.parse(localStorage.getItem('dn_nsync') || '{}'); } catch (e) { }
    const row = function (k, ok, extra) { return '<div class="dn-cm-kv"><span>' + k + '</span><span style="color:' + (ok ? '#1fb868' : '#FF1744') + '">' + (ok ? 'Ready' : 'Needs action') + (extra ? ' | ' + dnEsc(extra) : '') + '</span></div>'; };
    const tip = (DN_TIPS.find(function (x) { return x[0].test(s.manufacturer || ''); }) || [0, 'Open the battery settings for DADA NOOR and allow it to run in the background without restrictions. Menu names differ by phone.'])[1];
    d.innerHTML = '<div class="dn-modal-card" style="max-width:420px;text-align:left;max-height:92vh;overflow:auto;"><div class="dn-mt" style="text-align:center">Prayer alarm setup</div>' +
      '<div class="dn-ms" style="text-align:center;font-size:.76rem;">Android rings these alarms even when the app is closed. ' + dnEsc((s.manufacturer || '') + ' ' + (s.model || '') + ', Android SDK ' + (s.sdk || '?')) + '</div>' +
      '<div style="margin:.7rem 0;">' + row('Notifications allowed', !!s.notifications) + row('Battery unrestricted', !!s.batteryUnrestricted) + row('Alarms scheduled', (s.scheduled || 0) > 0, (s.scheduled || 0) + (s.next ? ', next ' + new Date(s.next).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) : '')) + '</div>' +
      '<div class="dn-steps" style="font-size:.72rem;">' + dnEsc(tip) + '</div>' +
      '<div style="display:grid;gap:.4rem;margin-top:.6rem;">' +
      '<button class="dn-b pri" data-nat="notif">1. Allow notifications</button>' +
      '<button class="dn-b ghost" data-nat="battery">2. Battery settings</button>' +
      '<button class="dn-b ghost" data-nat="appset">App settings (alarms, notifications)</button>' +
      '<button class="dn-b ghost" data-nat="sync">Re-schedule prayer alarms</button>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem;"><button class="dn-b ghost" data-nat="test">Test Adhan</button><button class="dn-b ghost" data-nat="stop">Stop</button></div>' +
      '<button class="dn-b pri" data-nat="close">Done</button></div></div>';
  };
  d.addEventListener('click', async function (e) {
    const b = e.target.closest('[data-nat]'); if (!b) return;
    const a = b.dataset.nat, S = state.settings || {};
    try {
      if (a === 'notif') { await DN_PA.requestNotifications(); setTimeout(paint, 1500); }
      else if (a === 'battery') await DN_PA.openBatterySettings();
      else if (a === 'appset') await DN_PA.openAppSettings();
      else if (a === 'sync') { await dnNativeSync(true); paint(); }
      else if (a === 'test') await DN_PA.playNow({ sound: DN_SND[S.selectedSound] || 'makkah.mp3', vol: Math.min(1, (S.alarmVolume || 1.6) / 1.6), title: 'DADA NOOR Adhan test', body: 'Tap Stop Adhan to end the test.' });
      else if (a === 'stop') await DN_PA.stopAdhan();
      else if (a === 'close') { try { localStorage.setItem('dn_nat_setup', '1'); } catch (x) { } d.remove(); }
    } catch (x) { }
  });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && document.getElementById('dn-nat')) paint(); });
  paint();
}
document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-nat-open]')) dnNativeOpen(); });
function dnNativeCardMount() {
  document.getElementById('dn-nat-card')?.remove();
  if (!DN_PA || !state.isAuthenticated || state.dashTab !== 'settings') return;
  const main = document.querySelector('main'); if (!main) return;
  const el = document.createElement('div'); el.id = 'dn-nat-card'; el.className = 'noor-glass-card'; el.style.marginBottom = '1.1rem';
  el.innerHTML = '<h3 style="font-size:1rem;font-weight:900;">Prayer alarms (Android)</h3><p style="font-size:.74rem;opacity:.75;margin:.4rem 0 .7rem;">Native alarms that ring with the app closed. Check permissions and battery settings, and test the Adhan.</p><button class="dn-cm-chip" data-nat-open style="width:100%;">Open alarm setup and test</button>';
  main.insertBefore(el, main.children[1] || null);
  try { dnSettingsAcc(); } catch (e) { }
}
let dnNatFirst = false;
const _dnRender15 = render;
render = function () {
  _dnRender15();
  try { dnNativeCardMount(); } catch (e) { }
  try {
    if (DN_PA && state.isAuthenticated && !dnNatFirst) {
      dnNatFirst = true;
      if (!localStorage.getItem('dn_nat_setup')) setTimeout(function () { if (!document.getElementById('dn-nat')) dnNativeOpen(); }, 2500);
    }
  } catch (e) { }
};

/* dn-v16-setup: automatic notification setup for clients, update policy */
function dnNatCard(title, msg, btn, act) {
  document.getElementById('dn-natm')?.remove();
  const d = document.createElement('div'); d.id = 'dn-natm'; d.className = 'dn-modal'; d.style.zIndex = '100020';
  d.innerHTML = '<div class="dn-modal-card"><div class="dn-ic">' + ico('bell', 28) + '</div><div class="dn-mt">' + dnEsc(title) + '</div><div class="dn-ms">' + dnEsc(msg) + '</div><div class="dn-row"><button class="dn-b ghost" data-x="later">Later</button><button class="dn-b pri" data-x="go">' + dnEsc(btn) + '</button></div></div>';
  d.onclick = async function (e) { const b = e.target.closest('[data-x]'); if (!b) return; d.remove(); if (b.dataset.x === 'go') { try { if (act === 'battery') await DN_PA.openBatterySettings(); else await DN_PA.openAppSettings(); } catch (x) { } } };
  document.body.appendChild(d);
}
async function dnNativeAuto(quiet, force) {
  if (!DN_PA || document.getElementById('dn-natm')) return;
  let s = {}; try { s = await DN_PA.status(); } catch (e) { return; }
  if (!s.notifications) {
    try { await DN_PA.requestNotifications(); } catch (e) { }
    for (let i = 0; i < 30 && !s.notifications; i++) { await new Promise(function (r) { setTimeout(r, 1000); }); try { s = await DN_PA.status(); } catch (e) { } }
  }
  await dnNativeSync(true);
  try { s = await DN_PA.status(); } catch (e) { }
  const asked = dnJ('dn_nat_ask', {});
  if (!s.notifications) {
    if (force || Date.now() - (asked.n || 0) > 3 * 864e5) { asked.n = Date.now(); dnW('dn_nat_ask', asked); dnNatCard('Notifications are off', 'Turn them on to receive prayer reminders and the Adhan.', 'Open settings', 'app'); }
    return;
  }
  const hard = /xiaomi|redmi|poco|tecno|infinix|itel|oppo|realme|vivo|iqoo|oneplus|samsung|huawei|honor/i.test(s.manufacturer || '');
  if (!s.batteryUnrestricted && hard && (force || !asked.b)) { asked.b = 1; dnW('dn_nat_ask', asked); dnNatCard('One last step', 'Allow DADA NOOR to run in the background so your Adhan is never missed.', 'Allow', 'battery'); return; }
  try { localStorage.setItem('dn_nat_setup', '1'); } catch (e) { }
  if (!quiet) UI.toast('Prayer reminders are ready');
}
if (DN_PA) {
  const _dnNOld = dnNativeOpen;
  dnNativeOpen = function () { return dnNativeAuto(false, true); };
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-nat-diag]')) _dnNOld(); });
  dnNativeCardMount = function () {
    document.getElementById('dn-nat-card')?.remove();
    if (!state.isAuthenticated || state.dashTab !== 'settings') return;
    const main = document.querySelector('main'); if (!main) return;
    const admin = state.activeUser && state.activeUser.role === 'superadmin';
    const el = document.createElement('div'); el.id = 'dn-nat-card'; el.className = 'noor-glass-card'; el.style.marginBottom = '1.1rem';
    el.innerHTML = admin
      ? '<h3 style="font-size:1rem;font-weight:900;">Prayer alarms: diagnostics</h3><p style="font-size:.74rem;opacity:.75;margin:.4rem 0 .7rem;">Technical status, permissions and a test Adhan. Visible to the administrator only.</p><button class="dn-cm-chip" data-nat-diag style="width:100%;">Open diagnostics</button>'
      : '<h3 style="font-size:1rem;font-weight:900;">Prayer reminders</h3><p id="dn-nat-line" style="font-size:.78rem;opacity:.8;margin:.4rem 0 .7rem;">Checking...</p><button class="dn-cm-chip" data-nat-open style="width:100%;">Check my reminders</button>';
    main.insertBefore(el, main.children[1] || null);
    if (!admin) DN_PA.status().then(function (s) { const l = document.getElementById('dn-nat-line'); if (l) l.textContent = s.notifications ? 'Reminders are on. ' + (s.scheduled || 0) + ' scheduled.' : 'Notifications are off. Tap below to fix.'; }).catch(function () { });
    try { dnSettingsAcc(); } catch (e) { }
  };
  let dnNat16 = false; const _r16 = render;
  render = function () { _r16(); try { if (state.isAuthenticated && !dnNat16) { dnNat16 = true; if (localStorage.getItem('dn_nat_setup')) setTimeout(function () { dnNativeAuto(true, false); }, 4000); } } catch (e) { } };
}
function dnVcmp(a, b) { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; }
async function dnUpdCheck() {
  if (!DN_PA || !window.__DNC) return;
  const c = window.__DNC, old = document.getElementById('dn-appupd');
  if (!c.minAppVersion || (state.activeUser && state.activeUser.role === 'superadmin')) { if (old) old.remove(); return; }
  let s = {}; try { s = await DN_PA.status(); } catch (e) { return; }
  if (!s.appVersion || dnVcmp(s.appVersion, c.minAppVersion) >= 0) { if (old) old.remove(); return; }
  const must = c.appUpdatePolicy === 'mandatory';
  if (!must && sessionStorage.getItem('dn_updlater')) return;
  if (old) return;
  const d = document.createElement('div'); d.id = 'dn-appupd'; d.className = 'dn-modal'; d.style.zIndex = '260000';
  d.innerHTML = '<div class="dn-modal-card"><div class="dn-ic">' + ico('refresh', 28) + '</div><div class="dn-mt">Update available</div><div class="dn-ms">' + dnEsc(c.appUpdateMsg || 'A new version of DADA NOOR is available. Please update.') + '</div><div class="dn-row" style="grid-template-columns:' + (must ? '1fr' : '1fr 1fr') + '">' + (must ? '' : '<button class="dn-b ghost" data-u="later">Later</button>') + '<a class="dn-b pri" style="text-decoration:none;display:block" target="_blank" rel="noopener" href="https://dada-noor.web.app/download.html">Update</a></div></div>';
  d.onclick = function (e) { if (e.target.closest('[data-u=later]')) { try { sessionStorage.setItem('dn_updlater', '1'); } catch (x) { } d.remove(); } };
  document.body.appendChild(d);
}
if (DN_PA) { setTimeout(dnUpdCheck, 6000); setInterval(dnUpdCheck, 45000); }

/* dn-v18-features: bottom navigation, Client Portal removed, gated More features */
(function () {
  if (document.getElementById('dn-v18-css')) return;
  const s = document.createElement('style'); s.id = 'dn-v18-css';
  s.textContent =
    '.portal-switch-btn[data-mode="client"]{display:none!important}' +
    'body:has(.nav-pills){padding-bottom:calc(86px + env(safe-area-inset-bottom))}' +
    '.nav-pills{position:fixed!important;left:0;right:0;bottom:0;margin:0!important;z-index:9000;gap:.25rem!important;padding:.45rem .6rem calc(.45rem + env(safe-area-inset-bottom))!important;background:color-mix(in srgb,var(--m-bg,#14151b) 92%,transparent);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border-top:1px solid var(--m-line,rgba(255,255,255,.18));border-radius:22px 22px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.28)}' +
    '.nav-pill{background:transparent!important;border:0!important;box-shadow:none!important;color:var(--m-sub,#b9bcc6)!important;padding:.45rem .2rem!important;border-radius:16px!important}' +
    '.nav-pill.active{background:var(--red)!important;color:#fff!important}' +
    'body:has(.nav-pills) #dn-install-bar{bottom:calc(88px + env(safe-area-inset-bottom))!important}';
  document.head.appendChild(s);
})();

function dnFtOn(f) { return !!(window.__DNC && window.__DNC[f.k] === true); }
function dnFtList() { return DN_FT.filter(dnFtOn); }
let dnFtOpenK = null;
const dnFtKey = (k) => 'dn_ft_' + k;
const dnFtNum = (v) => parseFloat(v) || 0;
const dnFtFmt = (n) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

function dnFtRes(f) {
  const v = dnJ(dnFtKey(f.k), {});
  if (f.type === 'mul') return 'Total: <b>' + dnFtFmt(dnFtNum(v.a) * dnFtNum(v.b)) + '</b>';
  if (f.type === 'zakat') { const w = dnFtNum(v.a); return 'Zakat due (2.5%): <b>' + dnFtFmt(w * 0.025) + '</b><br><span style="font-size:.66rem;opacity:.7">Only if your wealth is above the nisab and held for a full lunar year. Ask a trusted scholar.</span>'; }
  if (f.type === 'countdown') {
    if (!v.d) return 'Choose the date to start counting.';
    const p = String(v.d).split('-').map(Number), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const days = Math.round((new Date(p[0], p[1] - 1, p[2]) - t0) / 864e5);
    return days > 0 ? '<b style="font-size:1.6rem">' + days + '</b> days to go' : days === 0 ? 'It is <b>today</b>.' : 'That date has passed (' + (-days) + ' days ago).';
  }
  return '';
}
function dnFtDetail(f) {
  const BT = 'class="dn-cm-chip"', k = dnFtKey(f.k);
  let b = '';
  if (f.type === 'checklist' || f.type === 'notes') {
    const a = dnJ(k, []);
    b = '<div style="display:grid;grid-template-columns:1fr auto;gap:.4rem;margin-bottom:.5rem"><' + (f.type === 'notes' ? 'textarea rows="3"' : 'input') + ' class="dn-cm-s" id="ft-in" maxlength="' + (f.type === 'notes' ? 600 : 80) + '" placeholder="' + (f.type === 'notes' ? 'Write a note' : 'Add an item') + '" style="margin:0"></' + (f.type === 'notes' ? 'textarea' : 'input') + '><button class="dn-cm-chip on" data-ft-add>Add</button></div>' +
      (a.length ? a.map(function (x, i) {
        return f.type === 'checklist'
          ? '<div class="dn-tl-r"><button class="dn-tl-b' + (x.d ? ' on' : '') + '" data-ft-tg="' + i + '">' + (x.d ? 'Done' : 'To do') + '</button><span style="flex:1;' + (x.d ? 'text-decoration:line-through;opacity:.6' : '') + '">' + dnEsc(x.t) + '</span><button class="dn-tl-b" data-ft-del="' + i + '">Delete</button></div>'
          : '<div class="dn-annx"><div class="dn-annx-m" style="font-size:.86rem">' + dnEsc(x.t) + '</div><div class="dn-annx-d">' + new Date(x.at || 0).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) + '  |  <a href="#" data-ft-del="' + i + '" style="color:var(--red)">Delete</a></div></div>';
      }).join('') : '<div style="font-size:.78rem;opacity:.7;text-align:center;padding:.6rem">Nothing here yet.</div>');
  } else if (f.type === 'mul') {
    const v = dnJ(k, {}), L = DN_MULS[f.k];
    b = '<label style="font-size:.72rem;opacity:.75">' + L[0] + '</label><input class="dn-cm-s" id="ft-a" inputmode="decimal" value="' + dnEsc(v.a || '') + '"><label style="font-size:.72rem;opacity:.75">' + L[1] + '</label><input class="dn-cm-s" id="ft-b" inputmode="decimal" value="' + dnEsc(v.b || '') + '"><div id="ft-res" class="dn-annx">' + dnFtRes(f) + '</div>';
  } else if (f.type === 'zakat') {
    const v = dnJ(k, {});
    b = '<label style="font-size:.72rem;opacity:.75">Total wealth you hold now (your currency)</label><input class="dn-cm-s" id="ft-a" inputmode="decimal" value="' + dnEsc(v.a || '') + '"><div id="ft-res" class="dn-annx">' + dnFtRes(f) + '</div>';
  } else if (f.type === 'countdown') {
    const v = dnJ(k, {});
    b = '<label style="font-size:.72rem;opacity:.75">Date</label><input class="dn-cm-s" id="ft-d" type="date" value="' + dnEsc(v.d || '') + '"><div id="ft-res" class="dn-annx">' + dnFtRes(f) + '</div>';
  } else {
    b = '<div class="dn-annx"><b>In preparation</b><div class="dn-annx-m" style="font-size:.84rem;margin-top:.3rem">This feature is switched on, but its content or service is not built yet. It will start working in a coming update.</div></div>';
  }
  return '<div style="display:flex;flex-direction:column;gap:1.1rem"><div class="noor-glass-card"><button ' + BT + ' data-ft-back style="width:auto;padding:.5rem .9rem">Back</button><h3 style="font-size:1.05rem;font-weight:900;margin:.8rem 0 .2rem">' + dnEsc(f.l) + '</h3><div style="font-size:.7rem;opacity:.7;margin-bottom:.8rem">' + dnEsc(f.gt) + '</div>' + b + '</div></div>';
}
function dnFtPage() {
  const on = dnFtList();
  if (dnFtOpenK) { const f = on.find(function (x) { return x.k === dnFtOpenK; }); if (f) return dnFtDetail(f); dnFtOpenK = null; }
  if (!on.length) return '<div class="noor-glass-card"><h3 style="font-size:1rem;font-weight:900">More features</h3><p style="font-size:.8rem;opacity:.75;margin-top:.4rem">No extra features are switched on right now.</p></div>';
  const g = {}, order = [];
  on.forEach(function (f) { if (!g[f.gt]) { g[f.gt] = []; order.push(f.gt); } g[f.gt].push(f); });
  return '<div style="display:flex;flex-direction:column;gap:1.1rem">' + order.map(function (t) {
    return '<div class="noor-glass-card"><h3 style="font-size:.95rem;font-weight:900;margin-bottom:.6rem">' + dnEsc(t) + '</h3>' + g[t].map(function (f) {
      return '<button class="dn-cm-row" data-ft-open="' + f.k + '"><span class="dn-cm-t"><b>' + dnEsc(f.l) + '</b></span><span class="dn-cm-bd" style="color:' + (f.type === 'soon' ? '#f59e0b' : '#1fb868') + '">' + (f.type === 'soon' ? 'Preparing' : 'Ready') + '</span>' + ico('chevR', 16) + '</button>';
    }).join('') + '</div>';
  }).join('') + '</div>';
}
const _dnPage18 = dnPage;
dnPage = function (tab, sch) { if (tab === 'features') return dnFtPage(); return _dnPage18(tab, sch); };

function dnFtTile() {
  if (!state.isAuthenticated || state.dashTab !== 'home') return;
  const g = document.querySelector('.dn-tiles > div'); if (!g || g.querySelector('[data-tab="features"]') || !dnFtList().length) return;
  g.insertAdjacentHTML('beforeend', '<button class="dn-go" data-tab="features" style="display:flex;flex-direction:column;align-items:center;gap:0.5rem;padding:0.9rem 0.4rem;border-radius:1.2rem;background:rgba(255,255,255,0.05);border:1px solid rgba(192,192,192,0.25);color:#fff;cursor:pointer;"><span style="width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:linear-gradient(145deg,rgba(255,23,68,0.35),rgba(8,8,8,0.8));border:1px solid rgba(255,23,68,0.55);">' + ico('layers', 22) + '</span><span style="font-size:0.72rem;font-weight:800;">More features</span></button>');
}
document.addEventListener('input', function (e) {
  const id = e.target && e.target.id; if (!dnFtOpenK || !id || id.indexOf('ft-') !== 0 || id === 'ft-in') return;
  const f = DN_FT.find(function (x) { return x.k === dnFtOpenK; }); if (!f) return;
  const v = dnJ(dnFtKey(f.k), {});
  if (id === 'ft-a') v.a = e.target.value; if (id === 'ft-b') v.b = e.target.value; if (id === 'ft-d') v.d = e.target.value;
  dnW(dnFtKey(f.k), v);
  const r = document.getElementById('ft-res'); if (r) r.innerHTML = dnFtRes(f);
});
document.addEventListener('click', function (e) {
  const q = function (s) { return e.target.closest && e.target.closest(s); };
  const o = q('[data-ft-open]'); if (o) { dnFtOpenK = o.dataset.ftOpen; render(); window.scrollTo(0, 0); return; }
  if (q('[data-ft-back]')) { dnFtOpenK = null; render(); return; }
  if (!dnFtOpenK) return;
  const f = DN_FT.find(function (x) { return x.k === dnFtOpenK; }); if (!f) return;
  const k = dnFtKey(f.k);
  if (q('[data-ft-add]')) {
    const el = document.getElementById('ft-in'), t0 = (el && el.value || '').trim(); if (!t0) return;
    const a = dnJ(k, []); a.unshift(f.type === 'notes' ? { t: t0, at: Date.now() } : { t: t0, d: false }); dnW(k, a.slice(0, 200)); render(); return;
  }
  const tg = q('[data-ft-tg]'); if (tg) { const a = dnJ(k, []), i = parseInt(tg.dataset.ftTg, 10); if (a[i]) a[i].d = !a[i].d; dnW(k, a); render(); return; }
  const dl = q('[data-ft-del]'); if (dl) { e.preventDefault(); const a = dnJ(k, []); a.splice(parseInt(dl.dataset.ftDel, 10), 1); dnW(k, a); render(); }
});
const _dnRender18 = render;
render = function () { _dnRender18(); try { dnFtTile(); } catch (e) { } };

/* dn-v19-update: compares the installed version with the newest release */
let dnLatestC = null;
async function dnLatestRel() {
  if (dnLatestC && Date.now() - dnLatestC.at < 600000) return dnLatestC.r;
  try { const r = await fetch('https://api.github.com/repos/yalerimatechnologies-eng/dadanoor/releases/latest'); if (r.ok) { dnLatestC = { at: Date.now(), r: await r.json() }; return dnLatestC.r; } } catch (e) { }
  return dnLatestC ? dnLatestC.r : null;
}
dnUpdCheck = async function () {
  if (!DN_PA) return;
  const old = document.getElementById('dn-appupd');
  if (state.activeUser && state.activeUser.role === 'superadmin') { if (old) old.remove(); return; }
  let s = {}; try { s = await DN_PA.status(); } catch (e) { return; }
  if (!s.appVersion) return;
  const c = window.__DNC || {}, rel = await dnLatestRel();
  const latest = rel ? String(rel.tag_name).replace(/^v/, '').replace(/-.*$/, '') : '';
  const newer = latest && dnVcmp(latest, s.appVersion) > 0;
  const belowMin = c.minAppVersion && dnVcmp(s.appVersion, c.minAppVersion) < 0;
  if (!newer && !belowMin) { if (old) old.remove(); return; }
  const must = !!belowMin && c.appUpdatePolicy === 'mandatory', key = latest || c.minAppVersion;
  if (!must && sessionStorage.getItem('dn_updlater') === key) return;
  if (old) return;
  const when = rel && rel.published_at ? new Date(rel.published_at).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) : '';
  const d = document.createElement('div'); d.id = 'dn-appupd'; d.className = 'dn-modal'; d.style.zIndex = '260000';
  d.innerHTML = '<div class="dn-modal-card"><div class="dn-ic">' + ico('refresh', 28) + '</div><div class="dn-mt">Update available</div><div class="dn-ms">' + dnEsc(c.appUpdateMsg || 'A new version of DADA NOOR is available.') + (latest ? '<br>Version ' + dnEsc(latest) + (when ? ' | ' + dnEsc(when) : '') + '<br>You have ' + dnEsc(s.appVersion) : '') + '</div><div class="dn-row" style="grid-template-columns:' + (must ? '1fr' : '1fr 1fr') + '">' + (must ? '' : '<button class="dn-b ghost" data-u="later">Later</button>') + '<a class="dn-b pri" style="text-decoration:none;display:block" target="_blank" rel="noopener" href="https://dada-noor.web.app/download.html?from=' + encodeURIComponent(s.appVersion) + '">Update</a></div></div>';
  d.onclick = function (e) { if (e.target.closest('[data-u=later]')) { try { sessionStorage.setItem('dn_updlater', key); } catch (x) { } d.remove(); } };
  document.body.appendChild(d);
};

/* dn-v21-pass: on-screen passcode, automatic location, permission set-up */
(function () {
if (document.getElementById('dn-v21-css')) return;
const s = document.createElement('style'); s.id = 'dn-v21-css';
s.textContent =
'.dn-kp{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:radial-gradient(circle at 50% 0%,rgba(255,23,68,.3),transparent 65%),#05050a;color:#fff;font-family:system-ui,sans-serif}' +
'.dn-kp-c{width:100%;max-width:340px;text-align:center}.dn-kp-c img{width:64px;height:64px;border-radius:50%;margin-bottom:.4rem}' +
'.dn-kp-t{font-size:1.15rem;font-weight:900}.dn-kp-s{font-size:.8rem;color:#c9ccd6;min-height:1.3em;margin:.25rem 0 .9rem}' +
'.dn-kp-d{display:flex;justify-content:center;gap:14px;margin-bottom:.9rem}.dn-kp-d i{width:15px;height:15px;border-radius:50%;border:2px solid rgba(255,255,255,.6)}' +
'.dn-kp-d i.on{background:var(--red,#FF1744);border-color:var(--red,#FF1744);box-shadow:0 0 12px rgba(255,23,68,.5)}.dn-kp-d.bad{animation:dnShk .35s}' +
'@keyframes dnShk{25%{transform:translateX(-9px)}75%{transform:translateX(9px)}}' +
'.dn-kp-g{display:grid;grid-template-columns:repeat(3,72px);gap:14px;justify-content:center}' +
'.dn-kp-g button{height:72px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:linear-gradient(145deg,rgba(255,255,255,.2),rgba(255,255,255,.05)),rgba(24,28,46,.5);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);color:#fff;font-size:1.6rem;font-weight:700;cursor:pointer;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.5),0 6px 14px rgba(0,0,0,.4);transition:transform .08s}' +
'.dn-kp-g button:active{transform:scale(.92);background:var(--red,#FF1744)}.dn-kp-g button.f{font-size:.76rem;font-weight:800;color:#c9ccd6;background:none;border-color:transparent;box-shadow:none}' +
'.dn-kp-x{margin-top:1.1rem;background:none;border:0;color:#c9ccd6;font-size:.8rem;text-decoration:underline;cursor:pointer}';
document.head.appendChild(s);
})();

function dnKeypad(o) {
const id = o.id || 'dn-kp'; document.getElementById(id)?.remove();
const len = o.len || 4; let code = '', busy = false;
const d = document.createElement('div'); d.id = id; d.className = 'dn-kp'; d.style.zIndex = String(o.z || 300000);
const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" data-k="' + n + '">' + n + '</button>'; }).join('');
d.innerHTML = '<div class="dn-kp-c"><img src="./public/icon-round-192.png" alt=""><div class="dn-kp-t"></div><div class="dn-kp-s"></div><div class="dn-kp-d">' + '<i></i>'.repeat(len) + '</div><div class="dn-kp-g">' + keys + (o.cancel ? '<button type="button" class="f" data-k="cancel">Cancel</button>' : '<span></span>') + '<button type="button" data-k="0">0</button><button type="button" class="f" data-k="del">Delete</button></div>' + (o.extra ? '<button type="button" class="dn-kp-x" data-k="extra">' + dnEsc(o.extra) + '</button>' : '') + '</div>';
const T = d.querySelector('.dn-kp-t'), S = d.querySelector('.dn-kp-s'), D = d.querySelector('.dn-kp-d');
function paint() { D.querySelectorAll('i').forEach(function (x, i) { x.classList.toggle('on', i < code.length); }); }
const kd = function (e) { if (/^[0-9]$/.test(e.key)) push(e.key); else if (e.key === 'Backspace' && !busy) { code = code.slice(0, -1); paint(); } };
const api = { title: function (t) { T.textContent = t; }, sub: function (t) { S.textContent = t; }, clear: function () { code = ''; paint(); }, close: function () { document.removeEventListener('keydown', kd); d.remove(); } };
async function push(n) {
if (busy || code.length >= len) return;
code += n; paint(); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { }
if (code.length < len) return;
busy = true; const c = code; let r = null;
try { r = await o.onDone(c, api); } catch (e) { r = { ok: false, msg: 'Something went wrong.' }; }
busy = false;
if (!r || r.keep) { code = ''; paint(); }
else if (r.ok) { api.close(); if (o.after) o.after(); }
else { D.classList.add('bad'); S.textContent = r.msg || ''; setTimeout(function () { D.classList.remove('bad'); code = ''; paint(); }, 350); }
}
d.addEventListener('click', function (e) {
const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k;
if (k === 'del') { if (!busy) { code = code.slice(0, -1); paint(); } }
else if (k === 'cancel') { api.close(); if (o.onCancel) o.onCancel(); }
else if (k === 'extra') { if (o.onExtra) o.onExtra(b); }
else push(k);
});
document.addEventListener('keydown', kd);
T.textContent = o.title || ''; S.textContent = o.sub || '';
document.body.appendChild(d); return api;
}

const dnPKey = function (u) { return 'dn_pass_' + String((u && u.email) || '').toLowerCase(); };
const dnPRec = function (u) { return dnJ(dnPKey(u), null); };
let dnUnlocked = false, dnLockSeen = false, dnRestoring = false, dnHiddenAt = 0, dnLockApi = null, dnSuDone = false;
try { dnRestoring = !!localStorage.getItem('dn_session'); } catch (e) { }
async function dnPVerify(u, code) { const r = dnPRec(u); if (!r) return true; return (await dnSha('pc1|' + r.s + '|' + code)) === r.h; }

function dnPassSignOut() {
try { stopAdhanPlayback(); } catch (e) { }
try { localStorage.removeItem('dn_session'); } catch (e) { }
if (dnLockApi) { dnLockApi.close(); dnLockApi = null; }
state.isAuthenticated = false; state.activeUser = null; state.errorMsg = '';
dnUnlocked = false; dnLockSeen = false; dnRestoring = false; dnSuDone = false;
render();
}
function dnLockShow(u) {
const C = window.__DNC || {}, max = Number(C.passMaxTries) || 5, secs = Number(C.passLockSecs) || 30;
const nm = String(u.name || '').trim().split(' ')[0]; let armed = false;
return dnKeypad({
id: 'dn-lock', title: 'Welcome back' + (nm ? ', ' + nm : ''), sub: 'Enter your passcode', len: (dnPRec(u) || {}).n || 4, extra: 'Forgot passcode? Sign in again',
onExtra: function (b) {
if (!armed) { armed = true; b.textContent = 'Tap again to sign out'; setTimeout(function () { armed = false; b.textContent = 'Forgot passcode? Sign in again'; }, 4000); }
else { dnLoginSkip = true; try { localStorage.removeItem(dnPKey(u)); } catch (e) { } dnPassSignOut(); }
},
onDone: async function (c) {
const f = dnJ('dn_pass_f', { n: 0, until: 0 });
if (Date.now() < f.until) return { ok: false, msg: 'Too many tries. Wait ' + Math.ceil((f.until - Date.now()) / 1000) + 's.' };
if (await dnPVerify(u, c)) { dnW('dn_pass_f', { n: 0, until: 0 }); dnUnlocked = true; dnHold(false); setTimeout(dnSeen, 0); return { ok: true }; }
f.n = (f.n || 0) + 1;
if (f.n >= max) { f.until = Date.now() + secs * 1000; f.n = 0; dnW('dn_pass_f', f); return { ok: false, msg: 'Too many tries. Wait ' + secs + 's.' }; }
dnW('dn_pass_f', f); return { ok: false, msg: 'Wrong passcode. ' + (max - f.n) + ' tries left.' };
}
});
}
function dnLockCheck() {
const u = state.activeUser, C = window.__DNC || {};
if (!state.isAuthenticated || !u) { dnUnlocked = false; dnLockSeen = false; try { if (!localStorage.getItem('dn_session')) dnRestoring = false; } catch (e) { } dnSuDone = false; if (dnLockApi) { dnLockApi.close(); dnLockApi = null; } return; }
if (!dnLockSeen) { dnLockSeen = true; if (!dnRestoring) { dnUnlocked = true; dnHold(false); } else if (dnRecent()) dnUnlocked = true; }
const need = u.role !== 'superadmin' && C.passEnabled !== false && dnPRec(u);
if (!need) { if (dnLockApi) { dnLockApi.close(); dnLockApi = null; } return; }
if (!dnUnlocked && !document.getElementById('dn-lock')) { dnHold(true); dnLockApi = dnLockShow(u); }
}
document.addEventListener('visibilitychange', function () {
if (document.visibilityState === 'hidden') { dnHiddenAt = Date.now(); return; }
if (!dnHiddenAt) return;
const m = dnAwayMins(), away = Date.now() - dnHiddenAt; dnHiddenAt = 0;
if (state.isAuthenticated && state.activeUser && dnPRec(state.activeUser) && away >= m * 60000) { dnUnlocked = false; dnLockCheck(); }
});

function dnPassAsk(u, title, ok) {
dnKeypad({ id: 'dn-kp', title: title, sub: '', len: (dnPRec(u) || {}).n || 4, cancel: true, z: 300001, onDone: async function (c) { if (await dnPVerify(u, c)) { setTimeout(ok, 0); return { ok: true }; } return { ok: false, msg: 'Wrong passcode.' }; } });
}
function dnPassSet(u, n) {
n = n === 6 && (window.__DNC || {}).passSix !== false ? 6 : 4;
let first = '';
dnKeypad({
id: 'dn-kp', title: 'Create passcode', sub: 'Choose ' + n + ' digits', len: n, cancel: true, z: 300001,
extra: (window.__DNC || {}).passSix === false ? '' : 'Use ' + (n === 4 ? 6 : 4) + ' digits instead',
onExtra: function () { dnPassSet(u, n === 4 ? 6 : 4); },
onDone: async function (c, api) {
if (!first) { first = c; api.title('Confirm passcode'); api.sub('Enter the same ' + n + ' digits'); return { keep: true }; }
if (c !== first) { first = ''; api.title('Create passcode'); return { ok: false, msg: 'They did not match. Start again.' }; }
const a = new Uint8Array(8); crypto.getRandomValues(a);
const salt = Array.from(a).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
dnW(dnPKey(u), { h: await dnSha('pc1|' + salt + '|' + c), s: salt, n: n });
dnW('dn_pass_f', { n: 0, until: 0 }); dnUnlocked = true;
try { localStorage.removeItem(dnPOff(u)); } catch (e) { }
return { ok: true };
},
after: function () { UI.toast('Passcode saved'); render(); }
});
}
function dnPassCardMount() {
document.getElementById('dn-pass-card')?.remove();
if (!state.isAuthenticated || state.dashTab !== 'settings' || !state.activeUser || state.activeUser.role === 'superadmin' || (window.__DNC && window.__DNC.passEnabled === false)) return;
const main = document.querySelector('main'); if (!main) return;
const has = !!dnPRec(state.activeUser);
const el = document.createElement('div'); el.id = 'dn-pass-card'; el.className = 'noor-glass-card'; el.style.marginBottom = '1.1rem';
el.innerHTML = '<h3 style="font-size:1rem;font-weight:900;">Passcode login</h3><p style="font-size:.76rem;opacity:.8;margin:.4rem 0 .7rem;">' + (has ? 'On. You sign in with your passcode.' : 'Off. You sign in with your email and PIN.') + '</p><button type="button" class="dn-nb-tg' + (has ? ' on' : '') + '" data-pc="toggle" role="switch" aria-checked="' + has + '" style="width:100%;margin-bottom:.5rem;color:inherit;border-color:currentColor;"><span>Use passcode</span><i></i></button>' + (has ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem;"><button class="dn-cm-chip" data-pc="change">Change passcode</button><button class="dn-cm-chip" data-pc="lock">Lock now</button></div>' : '');
main.insertBefore(el, main.children[1] || null);
try { dnSettingsAcc(); } catch (e) { }
}
document.addEventListener('click', function (e) {
const b = e.target.closest && e.target.closest('[data-pc]'); if (!b || !state.activeUser) return;
const a = b.dataset.pc, u = state.activeUser, r = dnPRec(u);
if (!r) { if (a === 'toggle') dnPassSet(u, 4); return; }
if (a === 'lock') { dnUnlocked = false; dnLockCheck(); }
else dnPassAsk(u, 'Enter current passcode', function () {
if (a === 'toggle') { try { localStorage.removeItem(dnPKey(u)); localStorage.setItem(dnPOff(u), '1'); } catch (x) { } UI.toast('Passcode login is off'); render(); }
else dnPassSet(u, r.n || 4);
});
});

/* ---- location ---- */
function dnKm(a, b, c, d) { const r = Math.PI / 180, dp = (c - a) * r, dl = (d - b) * r, x = Math.sin(dp / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dl / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); }
function dnGeo(hi) {
return new Promise(function (res) {
if (!navigator.geolocation) return res({ err: 'unsupported' });
const fail = function (e) { return { err: e.code === 1 ? 'denied' : e.code === 2 ? 'unavailable' : 'timeout' }; };
if (!hi) { navigator.geolocation.getCurrentPosition(function (p) { res({ p: p }); }, function (e) { res(fail(e)); }, { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 }); return; }
// keep the best of several GPS readings for up to 15 seconds
let best = null, done = false, id = null, timer = null;
const end = function (err) { if (done) return; done = true; clearTimeout(timer); navigator.geolocation.clearWatch(id); res(best ? { p: best } : fail(err || { code: 3 })); };
id = navigator.geolocation.watchPosition(function (p) { if (!best || p.coords.accuracy < best.coords.accuracy) best = p; if (best.coords.accuracy <= 15) end(); }, function (e) { if (e.code === 1) end(e); }, { enableHighAccuracy: true, maximumAge: 0 });
timer = setTimeout(function () { end(); }, 15000);
});
}
async function dnPlace(lat, lng) {
try {
const c = new AbortController(), to = setTimeout(function () { c.abort(); }, 6000);
const r = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + lat + '&longitude=' + lng + '&localityLanguage=en', { signal: c.signal });
clearTimeout(to); if (!r.ok) return '';
const j = await r.json(); return [j.locality, j.city, j.principalSubdivision, j.countryName].filter(function (v, i, a) { return v && a.indexOf(v) === i; }).join(', ');
} catch (e) { return ''; }
}
async function dnLocate(manual) {
const S = state.settings; if (!S) return { err: 'nosettings' };
const C = window.__DNC || {};
const r = await dnGeo(!!manual); if (r.err) return r;
const lat = r.p.coords.latitude, lng = r.p.coords.longitude, moved = dnKm(S.lat, S.lng, lat, lng), first = !S.locAuto;
if (!manual && !first && moved < (Number(C.locMinKm) || 20)) return { ok: true, moved: false };
S.lat = lat; S.lng = lng; S.locAuto = true; S.locAt = Date.now(); S.locAcc = Math.round(r.p.coords.accuracy || 0); S.locManual = false;
let name = ''; if (C.geoName !== false && navigator.onLine) name = await dnPlace(lat, lng);
S.locationName = name || ('My Location (' + lat.toFixed(2) + ', ' + lng.toFixed(2) + ')');
if (first || moved > 300) S.method = pickMethod(lat, lng);
await saveSettings(S);
try { await dnNativeSync(true); } catch (e) { }
try { pushStatus(); } catch (e) { }
if (!document.querySelector('input:focus,textarea:focus,select:focus')) render();
return { ok: true, moved: true, name: S.locationName, km: Math.round(moved) };
}
autoLocate = async function () {
state.aladhanStatus = 'Detecting your location...';
const r = await dnLocate(true);
state.aladhanStatus = r.ok ? 'Location updated: ' + r.name : (r.err === 'denied' ? 'Location is blocked. Allow location for DADA NOOR in your phone settings.' : 'Could not get your location (' + r.err + ').');
try { render(); } catch (e) { }
};
async function dnLocWatch() {
const C = window.__DNC || {};
if (C.autoLocate === false || !state.isAuthenticated || !state.settings || !state.settings.locAuto || document.visibilityState !== 'visible') return;
try { if (navigator.permissions) { const p = await navigator.permissions.query({ name: 'geolocation' }); if (p.state !== 'granted') return; } } catch (e) { }
dnLocate(false);
}
setInterval(dnLocWatch, 20 * 60000);
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') setTimeout(dnLocWatch, 2500); });

/* ---- permission set-up after sign-up ---- */
async function dnPermState() {
let loc = 'ask'; try { if (navigator.permissions) { const p = (await navigator.permissions.query({ name: 'geolocation' })).state; loc = p === 'prompt' ? 'ask' : p; } } catch (e) { }
let nt = 'ask';
try { if (DN_PA) { const s = await DN_PA.status(); nt = s.notifications ? 'granted' : 'denied'; } else if ('Notification' in window) nt = Notification.permission === 'default' ? 'ask' : Notification.permission; else nt = 'na'; } catch (e) { }
return { loc: loc, nt: nt };
}
async function dnSetupShow() {
document.getElementById('dn-setup')?.remove();
const d = document.createElement('div'); d.id = 'dn-setup'; d.className = 'dn-modal'; d.style.zIndex = '100030'; document.body.appendChild(d);
const paint = async function () {
const s = await dnPermState();
const row = function (t, v, h) { return '<div class="dn-cm-kv"><span>' + t + '</span><span style="color:' + (v === 'granted' ? '#1fb868' : '#FF1744') + '">' + (v === 'granted' ? 'On' : v === 'denied' ? 'Blocked' : 'Not yet') + '</span></div>' + (v === 'denied' ? '<div style="font-size:.68rem;opacity:.75;text-align:left;margin-bottom:.3rem">' + h + '</div>' : ''); };
const bad = s.loc === 'denied' || s.nt === 'denied';
d.innerHTML = '<div class="dn-modal-card" style="text-align:left"><div class="dn-ic" style="margin-left:auto;margin-right:auto">' + ico('pin', 28) + '</div><div class="dn-mt" style="text-align:center">Set up your prayer times</div><div class="dn-ms" style="text-align:center;font-size:.78rem">Allow location so prayer times, Sahur and Iftar match where you are, and notifications so reminders reach you.</div><div style="margin:.8rem 0">' +
row('Location', s.loc, 'Open your phone settings for DADA NOOR and allow Location.') + row('Notifications', s.nt === 'na' ? 'granted' : s.nt, 'Open your phone settings for DADA NOOR and allow Notifications.') + '</div><div style="display:grid;gap:.4rem">' +
'<button class="dn-b pri" data-su="go">Allow location and notifications</button>' + (bad ? '<button class="dn-b ghost" data-su="settings">Open settings</button>' : '') + '<button class="dn-b ghost" data-su="close">' + (s.loc === 'granted' && (s.nt === 'granted' || s.nt === 'na') ? 'Done' : 'Not now') + '</button></div></div>';
};
d.onclick = async function (e) {
const b = e.target.closest('[data-su]'); if (!b) return; const a = b.dataset.su;
if (a === 'close') { try { localStorage.setItem('dn_su' + state.activeUser.id, String(Date.now())); } catch (x) { } d.remove(); return; }
if (a === 'settings') { if (DN_PA) { try { await DN_PA.openAppSettings(); } catch (x) { } } else UI.toast('Tap the lock icon beside the address, then Permissions'); return; }
if (a === 'go') {
b.disabled = true; b.textContent = 'Working...';
const r = await dnLocate(true);
try { if (DN_PA) await dnNativeAuto(true, true); else await setupDeviceAccess(); } catch (x) { }
if (r && r.ok) UI.toast('Location set: ' + (r.name || ''));
await paint();
}
};
paint();
}
function dnSetupSoon() {
if (dnSuDone || !state.isAuthenticated || !state.activeUser || state.activeUser.role === 'superadmin') return;
dnSuDone = true;
if ((window.__DNC || {}).askSetup === false) return;
const uid = state.activeUser.id; let tries = 0;
const attempt = async function () {
if (!state.isAuthenticated || !state.activeUser || state.activeUser.id !== uid) return;
if (document.querySelector('#dn-own,#dn-tour,#dn-terms,#dn-natm,#dn-lock,#dn-ring,#dn-gate,#dn-welcome,#dn-setup') && tries++ < 8) return setTimeout(attempt, 4000);
const s = await dnPermState(), last = Number(localStorage.getItem('dn_su' + uid) || 0);
const missing = s.loc !== 'granted' || (s.nt !== 'granted' && s.nt !== 'na');
if (!missing) { if (!last) { try { localStorage.setItem('dn_su' + uid, String(Date.now())); } catch (e) { } } return; }
if (!last || Date.now() - last > 3 * 864e5) dnSetupShow();
};
setTimeout(attempt, 9000);
}
const _dnRender21 = render;
render = function () {
_dnRender21();
try { dnLockCheck(); } catch (e) { }
try { dnPassCardMount(); } catch (e) { }
try { dnSetupSoon(); } catch (e) { }
};

/* dn-v23: passcode is the default login, auto sign-out, solid lock screen, hero bell */
var dnLoginSkip = false;
const dnPOff = function (u) { return 'dn_passoff_' + String((u && u.email) || '').toLowerCase(); };
let dnAsked = '', dnAway = 0;
function dnReadAway() { try { const t = Number(localStorage.getItem('dn_seen') || 0); dnAway = t ? Date.now() - t : 0; } catch (e) { } }
function dnIdleDue() { const v = (window.__DNC || {}).passIdleDays, d = v === undefined || v === '' ? 7 : Number(v); return d > 0 && dnAway > d * 864e5; }
function dnSeen() { if (state.isAuthenticated && !dnIdleDue() && !dnHeld()) { try { localStorage.setItem('dn_seen', String(Date.now())); } catch (e) { } } }
dnReadAway();
setInterval(function () { if (document.visibilityState === 'visible') dnSeen(); }, 60000);
document.addEventListener('visibilitychange', function () {
if (document.visibilityState === 'hidden') { dnSeen(); return; }
dnReadAway(); if (dnIdleDue() && state.isAuthenticated) render();
});

(function () {
const s = document.createElement('style'); s.id = 'dn-v23-css';
s.textContent =
'html.dn-locked,html.dn-locked body{overflow:hidden!important;overscroll-behavior:none}' +
'html.dn-locked body>*:not(.dn-kp):not(#dn-ring){visibility:hidden!important;pointer-events:none!important}' +
'.dn-kp{overflow:auto;overscroll-behavior:contain}' +
'.dn-hero .dn-ibtn+.dn-ibtn{margin-left:-.35rem}.dn-hbell{position:relative;flex-shrink:0}' +
'.dn-hbell i{position:absolute;top:-3px;right:-3px;width:11px;height:11px;border-radius:50%;border:2px solid #0b0b0f}';
document.head.appendChild(s);
new MutationObserver(function () { document.documentElement.classList.toggle('dn-locked', !!document.querySelector('#dn-lock,#dn-login-pass')); }).observe(document.body, { childList: true });
})();

/* signed out on this phone: the passcode screen is the login */
function dnLoginPass() {
const open = document.getElementById('dn-login-pass'), C = window.__DNC || {};
let last = '', sess = null;
try { last = localStorage.getItem('dn_pass_last') || ''; sess = localStorage.getItem('dn_session'); } catch (e) { }
const p = last && (state.profiles || []).find(function (x) { return String(x.email || '').toLowerCase() === last; });
const ok = !state.isAuthenticated && !sess && !dnLoginSkip && C.passEnabled !== false && state.portalMode !== 'superadmin' && p && p.role !== 'superadmin' && dnStOf(p) === 'active' && dnPRec(p);
if (!ok) { if (open) open.remove(); return; }
if (open) return;
const max = Number(C.passMaxTries) || 5, secs = Number(C.passLockSecs) || 30, nm = String(p.name || '').trim().split(' ')[0];
dnKeypad({
id: 'dn-login-pass', title: 'Welcome back' + (nm ? ', ' + nm : ''), sub: 'Enter your passcode to sign in', len: dnPRec(p).n || 4, extra: 'Use email and PIN instead',
onExtra: function () { dnLoginSkip = true; document.getElementById('dn-login-pass')?.remove(); },
onDone: async function (c) {
const f = dnJ('dn_pass_f', { n: 0, until: 0 });
if (Date.now() < f.until) return { ok: false, msg: 'Too many tries. Wait ' + Math.ceil((f.until - Date.now()) / 1000) + 's.' };
if (await dnPVerify(p, c)) { dnW('dn_pass_f', { n: 0, until: 0 }); return { ok: true }; }
f.n = (f.n || 0) + 1;
if (f.n >= max) { f.until = Date.now() + secs * 1000; f.n = 0; dnW('dn_pass_f', f); return { ok: false, msg: 'Too many tries. Wait ' + secs + 's.' }; }
dnW('dn_pass_f', f); return { ok: false, msg: 'Wrong passcode. ' + (max - f.n) + ' tries left.' };
},
after: function () { dnHold(false); dnUnlocked = true; dnLockSeen = true; dnRestoring = false; dnAway = 0; state.activeUser = p; state.isAuthenticated = true; state.dashTab = 'home'; state.errorMsg = ''; render(); }
});
}

function dnBellMount() {
const top = document.querySelector('main .dn-hero .dn-top');
if (!top || (window.__DNC || {}).heroBell === false || (window.__DNC || {}).showNotifBar === false || top.querySelector('.dn-hbell')) return;
const pal = top.querySelector('.dn-ibtn'), perm = ('Notification' in window) ? Notification.permission : 'default';
const b = document.createElement('button'); b.type = 'button'; b.className = 'dn-ibtn dn-hbell'; b.setAttribute('aria-label', 'Notifications');
b.innerHTML = ico('bell', 19) + '<i style="background:' + (perm === 'granted' ? '#1fb868' : perm === 'denied' ? '#FF1744' : '#D4AF37') + '"></i>';
b.onclick = function () { dnNOpen = true; dnInjectBar(true); };
top.insertBefore(b, pal);
if (typeof DN_PA !== 'undefined' && DN_PA) DN_PA.status().then(function (s) { const i = b.querySelector('i'); if (i) i.style.background = s.notifications ? '#1fb868' : '#FF1744'; }).catch(function () { });
}

const _dnRender23 = render;
render = function () {
if (dnIdleDue() && state.isAuthenticated) { dnAway = 0; dnLoginSkip = false; dnPassSignOut(); return; }
_dnRender23();
const u = state.activeUser, C = window.__DNC || {};
try {
if (state.isAuthenticated && u && u.role !== 'superadmin') {
dnSeen();
if (dnPRec(u)) localStorage.setItem('dn_pass_last', String(u.email || '').toLowerCase());
else if (C.passEnabled !== false && C.passDefault !== false && !localStorage.getItem(dnPOff(u)) && dnAsked !== u.id && !document.getElementById('dn-kp')) { dnAsked = u.id; dnPassSet(u, 4); }
} else if (!state.isAuthenticated) { dnAsked = ''; document.getElementById('dn-kp')?.remove(); }
} catch (e) { }
try { dnLoginPass(); } catch (e) { }
try { dnBellMount(); } catch (e) { }
};

/* dn-v24: ask for the passcode after 1 hour away, bell-only notifications, hero card fit */
function dnAwayMins() { const v = (window.__DNC || {}).passAwayMins; return v === undefined || v === '' || isNaN(Number(v)) ? 60 : Number(v); }
function dnHold(on) { try { if (on) localStorage.setItem('dn_locked', '1'); else localStorage.removeItem('dn_locked'); } catch (e) { } }
function dnHeld() { try { return localStorage.getItem('dn_locked') === '1'; } catch (e) { return true; } }
function dnRecent() { return !dnHeld() && dnAway > 0 && dnAway < dnAwayMins() * 60000; }
window.addEventListener('pagehide', function () { dnSeen(); });

/* no bar on top of the page: the same panel opens from the bell */
dnNOpen = false;
dnInjectBar = function () {
let w = document.getElementById('dn-nsheet');
if (!dnNOpen || !state.isAuthenticated || !state.settings) { if (w) w.remove(); document.getElementById('dn-nbar')?.remove(); return; }
const old = w && w.querySelector('.dn-nb-b'), y = old ? old.scrollTop : 0;
if (!w) {
w = document.createElement('div'); w.id = 'dn-nsheet';
w.addEventListener('click', function (e) { if (e.target === w) { dnNOpen = false; dnInjectBar(); } });
document.body.appendChild(w);
}
w.innerHTML = '<div id="dn-nbar" class="dn-nb open"><button type="button" class="dn-nb-h" data-nb-toggle><span class="dn-nb-ic">' + ico('bell', 19) + '</span><span class="dn-nb-t"><b>Notifications</b><span>Tap here to close</span></span><span style="font-size:1.5rem;line-height:1">&times;</span></button><div class="dn-nb-b">' + dnNbarBody() + '</div></div>';
w.querySelector('.dn-nb-b').scrollTop = y;
};

(function () {
const s = document.createElement('style'); s.id = 'dn-v24-css';
s.textContent =
'#dn-nsheet{position:fixed;inset:0;z-index:99995;display:flex;align-items:flex-start;justify-content:center;padding:calc(12px + env(safe-area-inset-top)) 10px 10px;background:rgba(5,5,8,.65)}' +
'#dn-nsheet .dn-nb{width:100%;max-width:460px;margin:0}#dn-nsheet .dn-nb-b{max-height:72vh;max-height:72dvh;overflow:auto;overscroll-behavior:contain}' +
'';
document.head.appendChild(s);
})();

/* dn-v26: lock after an hour without a touch, even while the app stays open */
let dnTouched = Date.now();
function dnIdleCheck() {
const mins = dnAwayMins();
if (mins <= 0 || !state.isAuthenticated || !state.activeUser || !dnPRec(state.activeUser) || document.getElementById('dn-lock')) return false;
if (Date.now() - dnTouched < mins * 60000) return false;
dnUnlocked = false; dnLockCheck(); return true;
}
['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (n) {
window.addEventListener(n, function () { if (!dnIdleCheck()) dnTouched = Date.now(); }, { capture: true, passive: true });
});
setInterval(dnIdleCheck, 30000);
(function () {
const s = document.createElement('style'); s.id = 'dn-v26-css';
s.textContent = '.dn-home{gap:.75rem!important;padding-top:.25rem}.dn-home>.noor-glass-card,.dn-home>.dn-hubcard,main .dn-hero.dn-h25,#dn-hub,#dn-ann{border-radius:1.5rem!important}';
document.head.appendChild(s);
})();

/* dn-v24b-update: Hisnul Muslim, manual location, Android back button */
;(function () {
  const page0 = dnPage;
  dnPage = function (tab, sch) { return tab === 'azkar' ? AZ.render(render) : page0(tab, sch); };
  let asked = false;
  const render0 = render;
  render = function () {
    render0();
    try {
      if (!state.isAuthenticated) return;
      if (state.dashTab === 'home') AZ.tile();
      const S = state.settings;
      if (state.dashTab === 'qibla' && !asked && S && !S.locAuto && !S.locManual) { asked = true; dnLocate(false); }
    } catch (e) { }
  };
  document.addEventListener('click', async function (e) {
    if (!(e.target.closest && e.target.closest('#cp-save'))) return;
    const a = document.getElementById('cp-lat').value.trim(), b = document.getElementById('cp-lng').value.trim(), lat = Number(a), lng = Number(b), S = state.settings;
    if (!a || !b || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) { UI.toast('Enter a valid latitude and longitude'); return; }
    Object.assign(S, { lat: lat, lng: lng, locAuto: false, locManual: true, locAt: Date.now(), locationName: 'Manual location', method: pickMethod(lat, lng) });
    await saveSettings(S);
    try { await dnNativeSync(true); } catch (x) { }
    try { pushStatus(); } catch (x) { }
    state.aladhanStatus = 'Location saved.'; render();
  });
  let A = null;
  try { if (DN_NATIVE) A = window.Capacitor.registerPlugin ? window.Capacitor.registerPlugin('App') : window.Capacitor.Plugins.App; } catch (e) { }
  if (!A || !A.addListener) return;
  const mini = function () { try { A.minimizeApp(); } catch (e) { } };
  A.addListener('backButton', function () {
    try {
      if (document.querySelector('#dn-lock,#dn-login-pass,#dn-gate,#dn-upd,#dn-fupd,#dn-maint,#dn-ring,#dn-mfa,#dn-appupd')) return mini();
      const ms = document.querySelectorAll('.dn-modal,#dn-kp,#dn-tour,#dn-overlay,#dn-nsheet');
      if (ms.length) {
        const top = ms[ms.length - 1], x = top.querySelector('[data-v="0"],[data-x="later"],[data-u="later"],[data-annm-x],[data-cm-close],[data-nb-toggle],#tm-n,#dn-ov-stop,#dn-own-x,[data-tour="skip"],[data-k="cancel"],.dn-b.ghost');
        if (x) x.click(); else top.remove();
        return;
      }
      if (!state.isAuthenticated) return mini();
      const q = document.querySelector('[data-mf-view="index"],[data-q-back]'); if (state.dashTab === 'quran' && q) return q.click();
      if (state.dashTab === 'azkar' && AZ.back()) return render();
      if (state.dashTab === 'features' && dnFtOpenK) { dnFtOpenK = null; return render(); }
      if (state.dashTab !== 'home') { state.dashTab = 'home'; render(); window.scrollTo(0, 0); return; }
      mini();
    } catch (e) { mini(); }
  });
})();

/* dn-v25: feature maintenance, true north, fingerprint unlock */
;(function () {
  const cfg = function () { return window.__DNC || {}; };
  const isAdmin = function () { return state.activeUser && state.activeUser.role === 'superadmin'; };
  const page0 = dnPage;
  dnPage = function (tab, sch) {
    const C = cfg(), off = (tab === 'quran' && C.quranMaint) || (tab === 'qibla' && C.qiblaMaint) || (tab === 'azkar' && (C.hisnulMaint || C.hisnulEnabled === false));
    if (off && !isAdmin()) return '<div class="noor-glass-card" style="text-align:center"><h3>Under maintenance</h3><p style="margin-top:.6rem">' + String(C.featureMaintMsg || 'This section is being improved. Please check back soon.').replace(/</g, '&lt;') + '</p></div>';
    return page0(tab, sch);
  };
  const bioKey = function (u) { return 'dn_bio_' + String((u && u.email) || '').toLowerCase(); };
  const bioId = function (u) { return String((u && u.email) || '').toLowerCase(); };
  const allowed = function () { return cfg().bioEnabled !== false && !cfg().bioMaint; };
  const fresh = function (u) { return Date.now() - Number(dnJ('dn_pass_at_' + bioId(u), 0)) < (Number(cfg().bioPassHours) || 24) * 3600000; };
  const bioOn = function (u) { return allowed() && u && !!dnPRec(u) && dnJ(bioKey(u), false) === true && fresh(u); };
  const verify0 = dnPVerify;
  dnPVerify = async function (u, code) { const ok = await verify0(u, code); if (ok) dnW('dn_pass_at_' + bioId(u), Date.now()); return ok; };
  const ask = function (u, enroll) { return DN_PA.bioAuth({ id: bioId(u), enroll: enroll, tries: Number(cfg().bioTries) || 3 }); };
  const failed = function (u, x) { if (String(x && x.message).indexOf('CHANGED') >= 0) { dnW(bioKey(u), false); UI.toast('Fingerprints changed on this phone. Turn fingerprint unlock on again in Settings.'); render(); } };
  let bioOk = false, bioWhy = DN_PA ? 'Update the app to use fingerprint.' : 'Fingerprint works in the installed Android app.';
  if (DN_PA) DN_PA.bioStatus().then(function (r) { bioOk = !!r.available; bioWhy = bioOk ? '' : 'No strong fingerprint found. Add one in your phone settings.'; render(); }).catch(function () { });
  function settingsCard() {
    const u = state.activeUser, col = document.querySelector('main > div');
    if (state.dashTab !== 'settings' || !u || !col || document.getElementById('dn-bio')) return;
    const on = dnJ(bioKey(u), false) === true;
    const why = !allowed() ? 'Fingerprint is switched off by the administrator for now.' : !bioOk ? bioWhy : !dnPRec(u) ? 'Set a passcode first, then turn this on.' : '';
    const el = document.createElement('div'); el.id = 'dn-bio'; el.className = 'noor-glass-card';
    el.innerHTML = '<div style="font-weight:900">Fingerprint unlock: ' + (on && !why ? 'On' : 'Off') + '</div><p style="font-size:.74rem;margin:.3rem 0 .6rem">' + (why || 'Strict mode: strong sensor only, passcode needed again after ' + (Number(cfg().bioPassHours) || 24) + ' hours, and adding a new fingerprint switches this off.') + '</p>' +
      (why ? '' : '<button id="dn-bio-t" style="width:100%;padding:.75rem;border:0;border-radius:.85rem;background:var(--red);color:#fff;font-weight:800">' + (on ? 'Turn off' : 'Turn on') + '</button>');
    col.insertAdjacentElement('afterbegin', el);
  }
  document.addEventListener('click', function (e) {
    if (!(e.target.closest && e.target.closest('#dn-bio-t'))) return;
    const u = state.activeUser;
    if (dnJ(bioKey(u), false) === true) { dnW(bioKey(u), false); render(); return; }
    dnPassAsk(u, 'Enter your passcode', async function () {
      try { await ask(u, true); dnW(bioKey(u), true); render(); UI.toast('Fingerprint unlock is on'); } catch (x) { UI.toast('Fingerprint not confirmed'); }
    });
  });
  async function unlock(pad) {
    const login = pad.id === 'dn-login-pass';
    let u = state.activeUser;
    if (login) { const last = localStorage.getItem('dn_pass_last') || ''; u = (state.profiles || []).find(function (x) { return String(x.email || '').toLowerCase() === last; }); }
    if (!bioOk || !bioOn(u)) return;
    try { await ask(u, false); } catch (x) { failed(u, x); return; }
    if (!pad.isConnected) return;
    dnHold(false); dnUnlocked = true;
    if (login) { pad.remove(); dnLockSeen = true; dnRestoring = false; dnAway = 0; state.activeUser = u; state.isAuthenticated = true; state.dashTab = 'home'; render(); }
    else { if (dnLockApi) { dnLockApi.close(); dnLockApi = null; } else pad.remove(); dnTouched = Date.now(); dnSeen(); }
  }
  new MutationObserver(function () {
    const pad = document.querySelector('#dn-lock,#dn-login-pass');
    if (!pad || pad.dataset.bio || !bioOk) return;
    const u = pad.id === 'dn-lock' ? state.activeUser : (state.profiles || []).find(function (x) { return String(x.email || '').toLowerCase() === (localStorage.getItem('dn_pass_last') || ''); });
    if (!bioOn(u)) return;
    pad.dataset.bio = '1';
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Use fingerprint';
    b.style.cssText = 'display:block;margin:.8rem auto 0;padding:.7rem 1.4rem;border-radius:2rem;border:1px solid #D4AF37;background:transparent;color:#D4AF37;font-weight:800';
    b.onclick = function () { unlock(pad); };
    (pad.querySelector('.dn-kp-c') || pad).appendChild(b);
    const go = function () { setTimeout(function () { unlock(pad); }, 350); };
    if (document.visibilityState === 'visible') go();
    else document.addEventListener('visibilitychange', function back() { if (document.visibilityState !== 'visible') return; document.removeEventListener('visibilitychange', back); go(); });
  }).observe(document.body, { childList: true });
  let declFor = '';
  const render0 = render;
  render = function () {
    render0();
    try {
      if (!state.isAuthenticated) return;
      if (cfg().hisnulEnabled === false) document.querySelector('.dn-go[data-tab="azkar"]')?.remove();
      settingsCard();
      const S = state.settings;
      if (state.dashTab === 'qibla' && S) {
        if (cfg().qiblaAuto === false || !DN_PA) { CP.setDecl(null); declFor = ''; return; }
        DN_PA.declination({ lat: S.lat, lng: S.lng }).then(function (r) { CP.setDecl(r.value); }).catch(function () { });
      }
    } catch (e) { }
  };
})();

/* dn-v26b: strict fingerprint */

/* dn-v27: Android sensor compass */
;(function () {
  if (!DN_PA) return;
  let on = false, heard = false;
  const render0 = render;
  render = function () {
    render0();
    try {
      const want = state.isAuthenticated && state.dashTab === 'qibla';
      if (want === on) return;
      on = want;
      if (!want) { DN_PA.headingStop().catch(function () { }); return; }
      if (!heard) { heard = true; DN_PA.addListener('heading', CP.nativeFeed); }
      DN_PA.headingStart().catch(function () { const el = document.getElementById('cp-status'); if (el) el.textContent = 'This phone has no compass sensor.'; });
    } catch (e) { }
  };
})();

/* dn-v28: lock on exit */
;(function () {
  let picking = 0;
  // choosing a photo or file also hides the app: do not lock for that
  document.addEventListener('click', function (e) { if (e.target && e.target.type === 'file') picking = Date.now(); }, true);
  const click0 = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () { if (this.type === 'file') picking = Date.now(); return click0.apply(this, arguments); };
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'hidden') { picking = 0; return; }
    if ((window.__DNC || {}).lockOnExit === false || Date.now() - picking < 120000) return;
    if (!state.isAuthenticated || !state.activeUser || !dnPRec(state.activeUser)) return;
    dnUnlocked = false; dnHold(true); dnLockCheck();
  });
})();

/* dn-v30: native vibration when the Qibla is found */
if (DN_PA) window.__dnBuzz = function () { DN_PA.buzz().catch(function () { try { navigator.vibrate([250, 100, 250]); } catch (e) { } }); };

/* dn-v31: faster taps */
;(function () {
  const s = document.createElement('style');
  // blur and long transitions are costly on phones; taps answer at once
  s.textContent = '*,*::before,*::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}' +
    'button,a,[data-tab],.dn-go,.dn-cm-row{touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .05s,opacity .05s!important}' +
    'button:active,a:active,[data-tab]:active,.dn-go:active,.dn-cm-row:active{transform:scale(.95);opacity:.75}' +
    '.dn-hero::after{animation:none!important;display:none}';
  document.head.appendChild(s);
  document.addEventListener('pointerdown', function (e) {
    const p = e.target.closest && e.target.closest('.nav-pill[data-tab]'); if (!p) return;
    p.parentElement.querySelectorAll('.nav-pill').forEach(function (b) { b.classList.toggle('active', b === p); });
  }, { passive: true, capture: true });
  // measure how long each screen takes to appear on this phone
  const KEY = 'dn_speed';
  document.addEventListener('click', function (e) {
    const t = e.target.closest && e.target.closest('[data-tab]'); if (!t) return;
    const tab = t.dataset.tab, t0 = performance.now();
    requestAnimationFrame(function () { setTimeout(function () { const m = dnJ(KEY, {}); m[tab] = Math.round(performance.now() - t0); dnW(KEY, m); }, 0); });
  }, true);
  let warmed = false;
  const render0 = render;
  render = function () {
    render0();
    try {
      if (!state.isAuthenticated) return;
      if (!warmed) { warmed = true; setTimeout(function () { MS.preload(); AZ.preload(); }, 1200); }
      const col = document.querySelector('main > div');
      if (state.dashTab === 'settings' && col && !document.getElementById('dn-speed')) {
        const m = dnJ(KEY, {}), el = document.createElement('div'); el.id = 'dn-speed'; el.className = 'noor-glass-card';
        el.innerHTML = '<div style="font-weight:900">Screen speed on this phone</div><p style="font-size:.74rem;margin-top:.3rem">' + (Object.keys(m).map(function (k) { return dnEsc(k) + ': ' + Number(m[k]) + ' ms'; }).join(' · ') || 'Open a few screens, then come back.') + '</p>';
        col.appendChild(el);
      }
    } catch (e) { }
  };
})();

/* dn-v32: a different verse and hadith every day, controlled from maintenance */
;(function () {
  const cfg = function () { return window.__DNC || {}; };
  const auto = function (k) { return cfg().dailyAuto !== false && !String(cfg()[k] || '').trim(); };
  const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
  let pool = null;
  const verse0 = dnVerseToday;
  dnVerseToday = function () {
    if (!auto('verseList') || !dnQd || !dnQtr) return verse0();
    if (!pool) {
      pool = [];
      dnQd.p.forEach(function (pg) { pg.forEach(function (v) { const en = dnQtr[v[0] - 1][6][v[1] - 1] || ''; if (en.length >= 60 && en.length <= 260) pool.push([v, en]); }); });
    }
    if (!pool.length) return verse0();
    let step = 2971; while (gcd(step, pool.length) > 1) step++;
    const p = pool[(dn9Day() * step) % pool.length], v = p[0];
    return { s: v[0], n: v[1], name: dnQd.sn[v[0] - 1][2], en: p[1], ar: String(v[3]).replace(/[\u06D6-\u06DE\u06E9]/g, '').replace(/ {2,}/g, ' ').trim() };
  };
  fetch('./public/daily/hadith.json').then(function (r) { return r.json(); }).then(function (list) {
    if (!Array.isArray(list) || list.length < 366) return;
    DN_ORIG.arr.hadithList = list.slice();
    if (auto('hadithList')) { DN_HAD.splice.apply(DN_HAD, [0, DN_HAD.length].concat(list)); try { dnHubPaint(); } catch (e) { } }
  }).catch(function () { });
  let duas = null;
  fetch('./public/azkar/hisn.json').then(function (r) { return r.json(); }).then(function (j) { duas = []; j.forEach(function (c) { c.i.forEach(function (x) { duas.push(x[0]); }); }); }).catch(function () { });
  const paint0 = dnHubPaint;
  dnHubPaint = function () {
    paint0.apply(this, arguments);
    const h = document.getElementById('dn-hub');
    if (!h || dnHubK !== 'dhikr' || !duas || cfg().duaDaily === false || h.querySelector('#dn-dua')) return;
    h.insertAdjacentHTML('beforeend', '<div id="dn-dua" style="margin-top:.8rem"><h4>DUA OF THE DAY</h4><div dir="rtl" style="font-family:var(--qf);font-size:1.25rem;line-height:2.1;text-align:center">' + dnEsc(duas[dn9Day() % duas.length]) + '</div></div>');
  };
})();

/* dn-v36: update inside the app with a percentage */
;(function () {
  if (!DN_PA) return;
  let heard = false, busy = false;
  document.addEventListener('click', async function (e) {
    const link = e.target.closest && e.target.closest('#dn-appupd a');
    if (!link) return;
    e.preventDefault();
    if (busy) return;
    busy = true;
    const href = link.href, say = function (t) { link.textContent = t; };
    try {
      say('Starting...');
      const rel = await dnLatestRel(), apk = rel && (rel.assets || []).filter(function (a) { return a.name === 'dadanoor.apk'; })[0];
      if (!apk) throw new Error('no file');
      if (!heard) { heard = true; DN_PA.addListener('updateProgress', function (p) { const b = document.querySelector('#dn-appupd a'); if (b) b.textContent = 'Downloading ' + p.percent + '%'; }); }
      await DN_PA.installUpdate({ url: apk.browser_download_url });
      say('Tap to install again');
    } catch (x) {
      if (String(x && x.message).indexOf('PERMISSION') >= 0) { say('Allow installs, then tap again'); }
      else { say('Update'); window.open(href, '_blank'); }
    }
    busy = false;
  }, true);
})();

/* dn-v38: readable buttons on light themes */
;(function () { const s = document.createElement('style'); s.textContent = 'div:has(>[data-mf-view="index"]),div:has(>[data-mf-lay="real"]):not(.noor-glass-card){background:#0b0d11;padding:.4rem;border-radius:1rem}.az{background:#07110e;padding:.6rem;border-radius:1.4rem}'; document.head.appendChild(s); })();

/* dn-v39: every planned feature has a screen; switches stay off until you turn them on */
;(function () {
  const detail0 = dnFtDetail, list0 = dnFtList;
  dnFtDetail = function (f) {
    const b = FX.body(f, render);
    if (b == null) return detail0(f);
    return '<div class="noor-glass-card"><button class="dn-cm-chip" data-ft-back style="width:auto;padding:.5rem .9rem">Back</button><h3 style="font-size:1.05rem;font-weight:900;margin:.8rem 0 .2rem">' + dnEsc(f.l) + '</h3><div style="font-size:.7rem;opacity:.7;margin-bottom:.8rem">' + dnEsc(f.gt) + '</div>' + b + '</div>';
  };
  dnFtList = function () {
    return list0().map(function (f) {
      const k = FX.kind(f.k, f.l);
      return Object.assign(f, { type: !k ? f.type : (k[0] === 'content' && !FX.content(f.k).length ? 'soon' : (k[0] === 'content' ? 'fx' : (f.type === 'soon' || f.type === 'countdown' ? 'fx' : f.type))) });
    });
  };
})();
