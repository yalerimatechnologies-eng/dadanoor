import { renderNotifPanel, renderCloudPanel } from './cloudUi.js';
import { dnIcon } from './icons.js';
import { icon } from './i18n.js';
import { REAL_ADHAN_LIBRARY } from './soundAndSync.js';
import { SUPER_ADMIN_EMAIL } from './db.js';

export function renderPrayersTab(state, schedule, t, fmt) {
  const { settings, selectedPrayerForRem, liveAdhanPlaying } = state;
  const activePrayer = selectedPrayerForRem || 'fajr';
  const rems = settings.advanceReminders?.[activePrayer] || [];

  return `
    <div class="grid-2">
      <div class="noor-glass-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
          <div>
            <h3 style="font-size:1rem;font-weight:900;display:flex;align-items:center;gap:0.45rem;">
              ${icon('clock',18)} <span>Live Prayer Schedule</span>
            </h3>
            <span style="font-size:0.7rem;color:var(--silver);">${settings.locationName} • ${settings.method}</span>
          </div>
          <span class="badge" style="background:rgba(255,23,68,0.2);border:1px solid var(--red);color:#fff;">
            ● Live Sync Active
          </span>
        </div>

        <div style="display:flex;flex-direction:column;gap:0.55rem;">
          ${schedule.list.map(p => {
            const isNext = schedule.nextPrayer === p.key;
            const isOn = settings.alarms[p.key];
            const remCount = (settings.advanceReminders?.[p.key] || []).filter(r => r.enabled).length;
            return `
              <div class="prayer-tile ${isNext ? 'active-prayer' : ''}">
                <div>
                  <div style="display:flex;align-items:center;gap:0.45rem;">
                    <span style="font-weight:900;font-size:0.95rem;">${t(p.key)}</span>
                    ${isNext ? `
                      <span class="badge" style="background:var(--red);color:#fff;font-size:0.6rem;padding:0.15rem 0.45rem;">NEXT PRAYER</span>
                      ${liveAdhanPlaying ? `<div class="equalizer-wave"><span></span><span></span><span></span><span></span></div>` : ''}
                    ` : ''}
                  </div>
                  <div style="font-size:0.7rem;color:var(--silver);margin-top:0.15rem;">
                    Adhan: ${p.key === 'fajr' ? 'Mecca Dawn (Fajr)' : 'Grand Mosque Ali Mulla'} • ${remCount} advance alert(s)
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:0.75rem;">
                  <span style="font-family:monospace;font-size:1.05rem;font-weight:900;">${fmt(p.time)}</span>
                  <button class="toggle-alarm-btn" data-key="${p.key}" title="Toggle Adhan Calling Alarm"
                    style="padding:0.45rem 0.75rem;border-radius:0.8rem;border:none;cursor:pointer;background:${isOn?'var(--red)':'rgba(255,255,255,0.12)'};color:#fff;box-shadow:${isOn?'0 0 15px rgba(255,23,68,0.5)':'none'};">
                    ${isOn ? icon('bell',16) : icon('bellOff',16)}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="noor-glass-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.8rem;">
          <h3 style="font-size:0.95rem;font-weight:900;display:flex;align-items:center;gap:0.45rem;">
            ${icon('bell',17)} Custom Advance Reminders
          </h3>
          <span style="font-size:0.7rem;color:var(--silver);">Unlimited alerts per prayer</span>
        </div>

        <div style="display:flex;gap:0.35rem;flex-wrap:wrap;margin-bottom:0.9rem;">
          ${['fajr','sunrise','dhuhr','asr','maghrib','isha'].map(k => `
            <button class="select-rem-prayer" data-key="${k}" style="padding:0.35rem 0.75rem;border-radius:0.7rem;border:1px solid rgba(192,192,192,0.3);font-size:0.72rem;font-weight:800;cursor:pointer;background:${activePrayer===k?'var(--red)':'rgba(255,255,255,0.06)'};color:#fff;">
              ${t(k)}
            </button>
          `).join('')}
        </div>

        <div style="display:flex;flex-direction:column;gap:0.5rem;max-height:190px;overflow-y:auto;margin-bottom:0.9rem;">
          ${rems.length === 0 ? `<p style="font-size:0.75rem;color:var(--silver);padding:0.5rem 0;">No advance reminders configured for ${t(activePrayer)}.</p>` : rems.map(r => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:0.6rem 0.85rem;border-radius:0.85rem;background:rgba(255,255,255,0.06);border:1px solid rgba(192,192,192,0.2);">
              <div>
                <div style="font-size:0.82rem;font-weight:800;">${r.minutesBefore} min before ${t(activePrayer)}</div>
                <div style="font-size:0.68rem;color:var(--silver);">${r.label} • Loud Adhan Reminder</div>
              </div>
              <button class="del-rem-btn" data-prayer="${activePrayer}" data-id="${r.id}" style="background:rgba(255,23,68,0.2);border:1px solid var(--red);color:#fff;padding:0.35rem 0.5rem;border-radius:0.6rem;cursor:pointer;">
                ${icon('trash',14)}
              </button>
            </div>
          `).join('')}
        </div>

        <form id="add-rem-form" style="display:grid;grid-template-columns:85px 1fr auto;gap:0.45rem;">
          <input type="number" id="rem-mins" min="1" max="180" value="15" class="glass-input" title="Minutes Before" required />
          <input type="text" id="rem-label" placeholder="Reminder name (e.g. Sahur / Wudu)" class="glass-input" required />
          <button type="submit" class="btn-electric" style="width:auto;padding:0 1rem;">${icon('plus',16)}</button>
        </form>
      </div>
    </div>
  `;
}

export function renderWorshipTab(state, schedule, fmt) {
  const w = state.settings.worshipState || {};
  const sahurTime = new Date(schedule.fajr.getTime() - (w.sahurTimeOffset || 45) * 60000);
  const items = [
    { key: 'mondayThursday', title: 'Monday & Thursday Sunnah Fasting', sub: 'Sahur awake & Maghrib Iftar reminders' },
    { key: 'ayyamulBidh', title: 'Ayyamul Bidh (13, 14, 15 Hijri)', sub: 'White days monthly fasting tracking' },
    { key: 'shawwal', title: 'Six Days of Shawwal Fasting', sub: 'Sunnah fasting after Ramadan' },
    { key: 'arafah', title: 'Day of Arafah & Ashura Fasting', sub: 'Major Sunnah fasting days' },
    { key: 'duhaReminder', title: `Salatul Duha (${fmt(schedule.duha)})`, sub: 'Ishraq & Duha worship alert' },
    { key: 'tahajjudReminder', title: `Tahajjud Awakening (${fmt(schedule.tahajjud)})`, sub: 'Qiyam al-Layl pre-dawn wake-up' },
    { key: 'morningAdhkar', title: 'Morning & Evening Fortress Adhkar', sub: 'Post-Fajr & Post-Asr remembrance' },
    { key: 'kahfFriday', title: 'Surah Al-Kahf & Salawat', sub: 'Friday blessing reminders' }
  ];

  return `
    <div class="noor-glass-card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.6rem;margin-bottom:1.1rem;">
        <div>
          <h3 style="font-size:1rem;font-weight:900;display:flex;align-items:center;gap:0.45rem;">
            ${icon('moon',18)} Worship, Fasting & Sahur Sanctuary
          </h3>
          <span style="font-size:0.72rem;color:var(--silver);">Automatic Hijri calendar alignment</span>
        </div>
        <span class="badge" style="background:rgba(255,23,68,0.22);border:1px solid var(--red);color:#fff;">
          Sahur Awakening: ${fmt(sahurTime)} • Iftar: ${fmt(schedule.maghrib)}
        </span>
      </div>

      <div class="grid-2">
        ${items.map(it => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:0.85rem 1rem;border-radius:1.1rem;background:rgba(255,255,255,0.05);border:1px solid rgba(192,192,192,0.22);">
            <div>
              <div style="font-size:0.85rem;font-weight:800;">${it.title}</div>
              <div style="font-size:0.7rem;color:var(--silver);">${it.sub}</div>
            </div>
            <button class="toggle-worship-btn" data-key="${it.key}"
              style="padding:0.42rem 0.8rem;border-radius:0.8rem;border:none;font-size:0.72rem;font-weight:900;cursor:pointer;background:${w[it.key]?'var(--red)':'rgba(255,255,255,0.12)'};color:#fff;box-shadow:${w[it.key]?'0 0 14px rgba(255,23,68,0.4)':''};">
              ${w[it.key] ? 'ENABLED' : 'OFF'}
            </button>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

export function renderSoundTab(state) {
  const { settings, liveAdhanPlaying } = state;
  const volPct = Math.round((settings.alarmVolume || 1.6) / 2.0 * 100);

  return `
    <div class="noor-glass-card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.1rem;">
        <div>
          <h3 style="font-size:1rem;font-weight:900;display:flex;align-items:center;gap:0.45rem;">
            ${icon('volume',18)} Live Mecca & Medina Adhan Studio
          </h3>
          <span style="font-size:0.72rem;color:var(--silver);">Authentic Grand Mosque Adhan recordings with Audio Booster</span>
        </div>
        <button id="stop-sound-btn" class="btn-electric" style="width:auto;padding:0.45rem 0.9rem;font-size:0.74rem;">
          Stop Adhan Audio
        </button>
      </div>

      <div style="margin-bottom:1.1rem;padding:0.95rem 1.15rem;border-radius:1.2rem;background:rgba(255,23,68,0.12);border:1px solid rgba(255,23,68,0.4);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">
          <label style="font-size:0.82rem;font-weight:800;color:#fff;">
            ${dnIcon('volume',16)} Audio Booster Loudness Channel: <span style="color:var(--red);font-size:0.95rem;">${volPct}% (High Volume Boost)</span>
          </label>
          <span style="font-size:0.7rem;color:var(--silver);">Powered by Web Audio Dynamic Limiter</span>
        </div>
        <input type="range" id="vol-slider" min="0.5" max="2.0" step="0.05" value="${settings.alarmVolume || 1.6}" style="width:100%;accent-color:var(--red);" />
      </div>

      <div id="dn-test-panel" style="margin-bottom:1.1rem;padding:0.95rem 1.15rem;border-radius:1.2rem;background:rgba(255,255,255,0.06);border:1px solid rgba(192,192,192,0.35);">
        <div style="font-size:0.9rem;font-weight:900;margin-bottom:0.2rem;">${dnIcon('flask',16)} Prayer Tone Test Lab</div>
        <div style="font-size:0.7rem;color:var(--silver);margin-bottom:0.7rem;">Test the Adhan, notification and location without waiting for prayer time.</div>
        <select id="test-tone" class="glass-input" style="background:#111;margin-bottom:0.6rem;">
          ${REAL_ADHAN_LIBRARY.map(s => `<option value="${s.id}" ${(settings.selectedSound||'makkah_ali_mulla')===s.id?'selected':''}>${s.name}</option>`).join('')}
        </select>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;margin-bottom:0.5rem;">
          <button id="test-start-btn" class="btn-electric">${dnIcon('play',16)} Start Tone</button>
          <button id="test-stop-btn" class="btn-electric" style="background:rgba(255,255,255,0.18);box-shadow:none;">${dnIcon('stop',16)} Stop Tone</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
          <button id="test-notify-btn" class="btn-electric" style="background:rgba(255,255,255,0.12);box-shadow:none;">${dnIcon('bell',16)} Test Notification</button>
          <button id="test-loc-btn" class="btn-electric" style="background:rgba(255,255,255,0.12);box-shadow:none;">${dnIcon('pin',16)} Test Location</button>
        </div>
        <div id="test-status" style="font-size:0.74rem;color:var(--silver);margin-top:0.6rem;">Ready.</div>
      </div>

      <div class="grid-2">
        ${REAL_ADHAN_LIBRARY.map(s => {
          const isSelected = (settings.selectedSound || 'makkah_ali_mulla') === s.id;
          const isCurrentlyPlaying = liveAdhanPlaying === s.id;
          return `
            <div style="padding:0.95rem 1.1rem;border-radius:1.2rem;background:${isSelected?'rgba(255,23,68,0.18)':'rgba(255,255,255,0.05)'};border:1.5px solid ${isSelected?'var(--red)':'rgba(192,192,192,0.24)'};display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
              <div style="flex:1;">
                <div style="font-size:0.86rem;font-weight:900;display:flex;align-items:center;gap:0.4rem;">
                  <span>${s.name}</span>
                  ${isCurrentlyPlaying ? `<div class="equalizer-wave"><span></span><span></span><span></span></div>` : ''}
                </div>
                <div style="font-size:0.7rem;color:var(--silver);margin-top:0.2rem;">${s.reciter}</div>
              </div>
              <div style="display:flex;gap:0.4rem;">
                <button class="preview-sound-btn" data-id="${s.id}" style="padding:0.45rem 0.75rem;border-radius:0.7rem;background:rgba(255,255,255,0.12);border:1px solid rgba(192,192,192,0.4);color:#fff;font-size:0.74rem;font-weight:800;cursor:pointer;">
                  ${isCurrentlyPlaying ? 'Playing...' : 'Play Loud'}
                </button>
                <button class="select-sound-btn" data-id="${s.id}" style="padding:0.45rem 0.8rem;border-radius:0.7rem;background:${isSelected?'var(--red)':'rgba(255,255,255,0.18)'};border:none;color:#fff;font-size:0.74rem;font-weight:900;cursor:pointer;">
                  ${isSelected ? 'Active Adhan' : 'Select'}
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

export function renderSettingsAndAdminTab(state, activeUser) {
  const { settings, profiles, aladhanStatus } = state;
  const isSuperAdmin = activeUser?.role === 'superadmin' || activeUser?.email === SUPER_ADMIN_EMAIL;
  const presets = [
    { name: 'Mecca, Saudi Arabia', lat: 21.4225, lng: 39.8262, method: 'UmmAlQura' },
    { name: 'Medina, Saudi Arabia', lat: 24.4672, lng: 39.6112, method: 'UmmAlQura' },
    { name: 'Kano, Nigeria', lat: 12.0022, lng: 8.5920, method: 'MWL' },
    { name: 'Abuja, Nigeria', lat: 9.0765, lng: 7.3986, method: 'MWL' },
    { name: 'Maiduguri, Nigeria', lat: 11.8311, lng: 13.1510, method: 'MWL' },
    { name: 'Cairo, Egypt', lat: 30.0444, lng: 31.2357, method: 'Egyptian' },
    { name: 'London, UK', lat: 51.5072, lng: -0.1276, method: 'MWL' }
  ];

  const esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const preMin = settings.preReminderMin ?? 10;
  const vibeOn = settings.vibrate !== false;
  const inp = 'width:100%;padding:0.7rem 0.9rem;border-radius:0.8rem;background:rgba(255,255,255,0.08);border:1px solid rgba(192,192,192,0.35);color:#fff;font-size:0.85rem;outline:none;';
  const clientRows = (profiles || []).filter(p => p.role !== 'superadmin').map(p => `
    <div style="padding:0.7rem 0.9rem;border-radius:0.9rem;background:rgba(255,255,255,0.05);border:1px solid rgba(192,192,192,0.22);margin-bottom:0.5rem;">
      <div style="font-size:0.82rem;font-weight:800;margin-bottom:0.45rem;">${esc(p.name)} <span style="color:var(--silver);font-weight:600;">(${esc(p.email)})</span></div>
      <div style="display:grid;grid-template-columns:1fr auto auto;gap:0.4rem;">
        <input class="dn-newpin-input" data-id="${esc(p.id)}" type="password" inputmode="numeric" maxlength="4" placeholder="New 4-digit PIN" style="${inp}" />
        <button class="dn-reset-pin" data-id="${esc(p.id)}" style="padding:0 0.8rem;border:none;border-radius:0.8rem;background:var(--red);color:#fff;font-weight:800;font-size:0.74rem;cursor:pointer;">Reset PIN</button>
        <button class="dn-rename" data-id="${esc(p.id)}" style="padding:0 0.8rem;border:1px solid rgba(192,192,192,0.4);border-radius:0.8rem;background:transparent;color:#fff;font-weight:800;font-size:0.74rem;cursor:pointer;">Rename</button>
      </div>
    </div>`).join('');
  const powerPanel = `
      <div id="dn-power-panel" class="noor-glass-card">
        <h3 style="font-size:1rem;font-weight:900;margin-bottom:0.2rem;">${dnIcon('gear',16)} Power Settings</h3>
        <div id="dn-set-status" style="font-size:0.74rem;color:var(--silver);margin-bottom:0.9rem;">Changes save automatically.</div>

        <div style="font-size:0.82rem;font-weight:900;margin-bottom:0.45rem;">${dnIcon('bell',16)} Alerts & Vibration</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;margin-bottom:0.5rem;">
          <div style="font-size:0.74rem;color:var(--silver);align-self:center;">Reminder times are managed in Notification Center below.</div>
          <button id="dn-vibe-toggle" style="padding:0.7rem;border:none;border-radius:0.8rem;background:${vibeOn ? 'var(--red)' : 'rgba(255,255,255,0.15)'};color:#fff;font-weight:800;font-size:0.78rem;cursor:pointer;">${vibeOn ? `${dnIcon('vibrate',15)} Vibration ON` : `${dnIcon('vibrateOff',15)} Vibration OFF`}</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;margin-bottom:1.1rem;">
          <button id="dn-notif-enable" style="padding:0.7rem;border:1px solid rgba(192,192,192,0.4);border-radius:0.8rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:0.76rem;cursor:pointer;">${dnIcon('bell',16)} Enable Notifications</button>
          <button id="dn-vibe-test" style="padding:0.7rem;border:1px solid rgba(192,192,192,0.4);border-radius:0.8rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:0.76rem;cursor:pointer;">${dnIcon('vibrate',16)} Test Vibration</button>
        </div>

        <div style="font-size:0.82rem;font-weight:900;margin-bottom:0.45rem;">${dnIcon('lock',16)} Change My PIN</div>
        <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:0.45rem;margin-bottom:${isSuperAdmin ? '1.1rem' : '0'};">
          <input id="dn-old-pin" type="password" inputmode="numeric" maxlength="4" placeholder="Current PIN" style="${inp}" />
          <input id="dn-new-pin" type="password" inputmode="numeric" maxlength="4" placeholder="New PIN" style="${inp}" />
          <button id="dn-chpin-btn" style="padding:0 1rem;border:none;border-radius:0.8rem;background:var(--red);color:#fff;font-weight:800;font-size:0.76rem;cursor:pointer;">Save</button>
        </div>

        ${isSuperAdmin ? `
          <div style="font-size:0.82rem;font-weight:900;margin-bottom:0.45rem;">${dnIcon('users',16)} Manage Client Profiles</div>
          ${clientRows || '<div style="font-size:0.75rem;color:var(--silver);">No client profiles registered yet.</div>'}
          <div style="font-size:0.68rem;color:var(--silver);">Delete a client from the Super Administrator card below.</div>
        ` : ''}
      </div>
  `;
  return `
    <div style="display:flex;flex-direction:column;gap:1.1rem;">
      ${powerPanel}
      ${renderNotifPanel(state)}
      ${renderCloudPanel(state, isSuperAdmin)}
      <div class="noor-glass-card">
        <h3 style="font-size:1rem;font-weight:900;margin-bottom:0.9rem;display:flex;align-items:center;gap:0.45rem;">
          ${icon('compass',18)} Worldwide GPS Location • Offline Prayer Engine
        </h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:0.5rem;margin-bottom:1rem;">
          ${presets.map(loc => `
            <button class="city-preset-btn" data-name="${loc.name}" data-lat="${loc.lat}" data-lng="${loc.lng}" data-method="${loc.method}"
              style="padding:0.65rem 0.8rem;border-radius:0.85rem;border:1.2px solid ${settings.locationName===loc.name?'var(--red)':'rgba(192,192,192,0.25)'};background:${settings.locationName===loc.name?'rgba(255,23,68,0.22)':'rgba(255,255,255,0.05)'};color:#fff;font-size:0.76rem;font-weight:800;cursor:pointer;text-align:left;">
              ${loc.name}
            </button>
          `).join('')}
        </div>
        <div style="display:flex;gap:0.6rem;flex-wrap:wrap;align-items:center;justify-content:space-between;padding-top:0.85rem;border-top:1px solid rgba(192,192,192,0.2);">
          <button id="sync-live-aladhan-btn" class="btn-electric" style="width:auto;padding:0.6rem 1.15rem;font-size:0.78rem;">
            ${icon('check',16)} Detect My Location (GPS)
          </button>
          <span style="font-size:0.75rem;color:var(--silver);font-weight:700;">${aladhanStatus || 'Live AlAdhan API Verified'}</span>
        </div>
      </div>

      ${isSuperAdmin ? `
        <div class="admin-glass-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
            <div>
              <span class="badge" style="background:rgba(212,175,55,0.22);border:1px solid var(--gold-bright);color:var(--gold-bright);margin-bottom:0.3rem;">
                ${icon('crown',14)} SUPER ADMINISTRATOR COMMAND CENTER
              </span>
              <h3 style="font-size:1.1rem;font-weight:900;color:var(--gold-bright);">${SUPER_ADMIN_EMAIL}</h3>
            </div>
            <span style="font-size:0.76rem;color:var(--silver);">Total Profiles: <strong>${profiles.length}</strong></span>
          </div>

          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            ${profiles.map(p => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:0.75rem 1rem;border-radius:0.95rem;background:rgba(255,255,255,0.05);border:1px solid ${p.role==='superadmin'?'var(--gold-bright)':'rgba(192,192,192,0.22)'};">
                <div>
                  <div style="font-size:0.85rem;font-weight:800;color:${p.role==='superadmin'?'var(--gold-bright)':'#fff'};">
                    ${p.name} (${p.email})
                  </div>
                  <div style="font-size:0.7rem;color:var(--silver);">Role: <strong>${p.role.toUpperCase()}</strong> • PIN: ${p.pin}</div>
                </div>
                ${p.role !== 'superadmin' ? `
                  <button class="del-profile-btn" data-id="${p.id}" style="padding:0.4rem 0.65rem;border-radius:0.6rem;background:rgba(255,23,68,0.25);border:1px solid var(--red);color:#fff;cursor:pointer;">
                    ${icon('trash',14)}
                  </button>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}
