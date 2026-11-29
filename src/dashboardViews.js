import { icon } from './i18n.js';
import { SOUND_LIBRARY } from './soundAndSync.js';
import { SUPER_ADMIN_EMAIL } from './db.js';

export function renderPrayersTab(state, schedule, t, fmt) {
  const { settings, selectedPrayerForRem } = state;
  const activePrayer = selectedPrayerForRem || 'fajr';
  const rems = settings.advanceReminders?.[activePrayer] || [];

  return `
    <div class="grid-2">
      <div class="noor-glass-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.9rem;">
          <h3 style="font-size:0.95rem;font-weight:800;display:flex;align-items:center;gap:0.4rem;">${icon('clock',16)} ${t('tabPrayers')}</h3>
          <span style="font-size:0.72rem;color:var(--silver);">${settings.method} • ${settings.asrMethod}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.5rem;">
          ${schedule.list.map(p => {
            const isNext = schedule.nextPrayer === p.key;
            const isOn = settings.alarms[p.key];
            const remCount = (settings.advanceReminders?.[p.key] || []).filter(r => r.enabled).length;
            return `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:0.7rem 0.9rem;border-radius:1rem;background:${isNext?'rgba(255,23,68,0.18)':'rgba(255,255,255,0.05)'};border:1px solid ${isNext?'var(--red)':'rgba(192,192,192,0.22)'};">
                <div>
                  <div style="font-weight:800;font-size:0.9rem;">${t(p.key)}</div>
                  <div style="font-size:0.68rem;color:var(--silver);">${remCount} advance reminder(s)</div>
                </div>
                <div style="display:flex;align-items:center;gap:0.6rem;">
                  <span style="font-family:monospace;font-size:0.95rem;font-weight:800;">${fmt(p.time)}</span>
                  <button class="toggle-alarm-btn" data-key="${p.key}" style="padding:0.42rem 0.65rem;border-radius:0.7rem;border:none;cursor:pointer;background:${isOn?'var(--red)':'rgba(255,255,255,0.12)'};color:#fff;">
                    ${isOn ? icon('bell',15) : icon('bellOff',15)}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="noor-glass-card">
        <h3 style="font-size:0.95rem;font-weight:800;margin-bottom:0.75rem;display:flex;align-items:center;gap:0.4rem;">${icon('bell',16)} Custom Advance Reminders</h3>
        <div style="display:flex;gap:0.35rem;flex-wrap:wrap;margin-bottom:0.8rem;">
          ${['fajr','dhuhr','asr','maghrib','isha'].map(k => `
            <button class="select-rem-prayer" data-key="${k}" style="padding:0.35rem 0.7rem;border-radius:0.6rem;border:1px solid rgba(192,192,192,0.3);font-size:0.72rem;font-weight:800;cursor:pointer;background:${activePrayer===k?'var(--red)':'rgba(255,255,255,0.06)'};color:#fff;">
              ${t(k)}
            </button>
          `).join('')}
        </div>

        <div style="display:flex;flex-direction:column;gap:0.45rem;max-height:190px;overflow-y:auto;margin-bottom:0.8rem;">
          ${rems.length === 0 ? `<p style="font-size:0.75rem;color:var(--silver);">No advance reminders for ${t(activePrayer)}.</p>` : rems.map(r => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:0.55rem 0.75rem;border-radius:0.8rem;background:rgba(255,255,255,0.06);border:1px solid rgba(192,192,192,0.2);">
              <div>
                <div style="font-size:0.8rem;font-weight:800;">${r.minutesBefore} min before ${t(activePrayer)}</div>
                <div style="font-size:0.68rem;color:var(--silver);">${r.label} • ${r.sound}</div>
              </div>
              <button class="del-rem-btn" data-prayer="${activePrayer}" data-id="${r.id}" style="background:rgba(255,23,68,0.2);border:1px solid var(--red);color:#fff;padding:0.35rem;border-radius:0.5rem;cursor:pointer;">
                ${icon('trash',14)}
              </button>
            </div>
          `).join('')}
        </div>

        <form id="add-rem-form" style="display:grid;grid-template-columns:75px 1fr auto;gap:0.4rem;">
          <input type="number" id="rem-mins" min="1" max="180" value="15" class="glass-input" title="Minutes before" required />
          <input type="text" id="rem-label" placeholder="Reminder label (e.g. Sahur / Wudu)" class="glass-input" required />
          <button type="submit" class="btn-electric" style="width:auto;padding:0 0.85rem;">${icon('plus',16)}</button>
        </form>
      </div>
    </div>
  `;
}

export function renderWorshipTab(state, schedule, fmt) {
  const w = state.settings.worshipState || {};
  const sahurTime = new Date(schedule.fajr.getTime() - (w.sahurTimeOffset || 45) * 60000);
  const items = [
    { key: 'mondayThursday', title: 'Monday & Thursday Sunnah Fasting', sub: 'Pre-Fajr Sahur & Maghrib Iftar alerts' },
    { key: 'ayyamulBidh', title: 'Ayyamul Bidh (13th, 14th, 15th Hijri)', sub: 'Monthly White Days fasting tracker' },
    { key: 'shawwal', title: 'Six Days of Shawwal Fasting', sub: 'Post-Ramadan Sunnah completion' },
    { key: 'arafah', title: 'Day of Arafah & Ashura Fasting', sub: '9th Dhul-Hijjah & 10th Muharram' },
    { key: 'duhaReminder', title: `Salatul Duha (${fmt(schedule.duha)})`, sub: '20 mins after Sunrise prayer reminder' },
    { key: 'tahajjudReminder', title: `Tahajjud & Witr (${fmt(schedule.tahajjud)})`, sub: 'Last third of the night awakening' },
    { key: 'morningAdhkar', title: 'Morning & Evening Fortress Adhkar', sub: 'Post-Fajr and Post-Asr remembrance' },
    { key: 'kahfFriday', title: 'Friday Surah Al-Kahf & Salawat', sub: 'Jumuah light reminder' }
  ];

  return `
    <div class="noor-glass-card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;margin-bottom:1rem;">
        <h3 style="font-size:0.95rem;font-weight:800;display:flex;align-items:center;gap:0.4rem;">${icon('moon',16)} Worship, Fasting, Sahur & Adhkar Sanctuary</h3>
        <span class="badge" style="background:rgba(255,23,68,0.2);border:1px solid var(--red);color:#fff;">
          Sahur Target: ${fmt(sahurTime)} • Iftar: ${fmt(schedule.maghrib)}
        </span>
      </div>
      <div class="grid-2">
        ${items.map(it => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:0.75rem 0.9rem;border-radius:1rem;background:rgba(255,255,255,0.05);border:1px solid rgba(192,192,192,0.22);">
            <div>
              <div style="font-size:0.82rem;font-weight:800;">${it.title}</div>
              <div style="font-size:0.68rem;color:var(--silver);">${it.sub}</div>
            </div>
            <button class="toggle-worship-btn" data-key="${it.key}" style="padding:0.4rem 0.7rem;border-radius:0.7rem;border:none;font-size:0.72rem;font-weight:800;cursor:pointer;background:${w[it.key]?'var(--red)':'rgba(255,255,255,0.12)'};color:#fff;">
              ${w[it.key] ? 'ACTIVE' : 'OFF'}
            </button>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

export function renderSoundTab(state) {
  const { settings } = state;
  return `
    <div class="noor-glass-card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
        <h3 style="font-size:0.95rem;font-weight:800;display:flex;align-items:center;gap:0.4rem;">${icon('volume',16)} Offline Adhan & Alarm Sound Studio</h3>
        <button id="stop-sound-btn" style="padding:0.38rem 0.8rem;border-radius:0.7rem;background:rgba(255,255,255,0.12);border:1px solid var(--silver);color:#fff;font-size:0.72rem;font-weight:700;cursor:pointer;">Stop Audio</button>
      </div>
      <div style="margin-bottom:1rem;padding:0.75rem;border-radius:1rem;background:rgba(255,255,255,0.05);border:1px solid rgba(192,192,192,0.2);">
        <label style="font-size:0.75rem;color:var(--silver);display:block;margin-bottom:0.35rem;">Device Alarm Channel Volume: ${Math.round((settings.alarmVolume||0.85)*100)}%</label>
        <input type="range" id="vol-slider" min="0.1" max="1" step="0.05" value="${settings.alarmVolume||0.85}" style="width:100%;accent-color:var(--red);" />
      </div>
      <div class="grid-2">
        ${SOUND_LIBRARY.map(s => {
          const active = settings.selectedSound === s.id;
          return `
            <div style="padding:0.8rem;border-radius:1rem;background:${active?'rgba(255,23,68,0.16)':'rgba(255,255,255,0.05)'};border:1px solid ${active?'var(--red)':'rgba(192,192,192,0.24)'};display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-size:0.82rem;font-weight:800;">${s.name}</div>
                <div style="font-size:0.68rem;color:var(--silver);">${s.category} • Offline Ready</div>
              </div>
              <div style="display:flex;gap:0.4rem;">
                <button class="preview-sound-btn" data-id="${s.id}" style="padding:0.4rem 0.65rem;border-radius:0.6rem;background:rgba(255,255,255,0.12);border:none;color:#fff;font-size:0.72rem;font-weight:700;cursor:pointer;">Test</button>
                <button class="select-sound-btn" data-id="${s.id}" style="padding:0.4rem 0.65rem;border-radius:0.6rem;background:${active?'var(--red)':'rgba(255,255,255,0.18)'};border:none;color:#fff;font-size:0.72rem;font-weight:800;cursor:pointer;">${active?'Selected':'Use'}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div style="margin-top:1rem;padding-top:0.8rem;border-top:1px solid rgba(192,192,192,0.2);">
        <label style="font-size:0.75rem;color:var(--silver);display:block;margin-bottom:0.4rem;">Import Custom Adhan / MP3 Audio (Saved Offline in Device DB):</label>
        <input type="file" id="custom-audio-input" accept="audio/*" class="glass-input" />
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
    { name: 'Cairo, Egypt', lat: 30.0444, lng: 31.2357, method: 'Egyptian' }
  ];

  return `
    <div style="display:flex;flex-direction:column;gap:1rem;">
      <div class="noor-glass-card">
        <h3 style="font-size:0.95rem;font-weight:800;margin-bottom:0.8rem;display:flex;align-items:center;gap:0.4rem;">${icon('compass',16)} Location, Calculation & Optional AlAdhan Verification</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:0.45rem;margin-bottom:0.9rem;">
          ${presets.map(loc => `
            <button class="city-preset-btn" data-name="${loc.name}" data-lat="${loc.lat}" data-lng="${loc.lng}" data-method="${loc.method}"
              style="padding:0.55rem;border-radius:0.75rem;border:1px solid ${settings.locationName===loc.name?'var(--red)':'rgba(192,192,192,0.25)'};background:${settings.locationName===loc.name?'rgba(255,23,68,0.2)':'rgba(255,255,255,0.05)'};color:#fff;font-size:0.74rem;font-weight:700;cursor:pointer;text-align:left;">
              ${loc.name}
            </button>
          `).join('')}
        </div>
        <div style="display:flex;gap:0.6rem;flex-wrap:wrap;align-items:center;justify-content:space-between;padding-top:0.75rem;border-top:1px solid rgba(192,192,192,0.2);">
          <button id="verify-aladhan-btn" class="btn-electric" style="width:auto;padding:0.6rem 1rem;font-size:0.76rem;">
            ${icon('check',15)} Verify Schedule with AlAdhan API
          </button>
          <span style="font-size:0.74rem;color:var(--silver);">${aladhanStatus || '100% Local Solar Calculation Active'}</span>
        </div>
      </div>

      ${isSuperAdmin ? `
        <div class="admin-glass-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.9rem;">
            <div>
              <span class="badge" style="background:rgba(212,175,55,0.22);border:1px solid var(--gold-bright);color:var(--gold-bright);margin-bottom:0.3rem;">
                ${icon('crown',14)} SUPER ADMINISTRATOR COMMAND CENTER
              </span>
              <h3 style="font-size:1.05rem;font-weight:900;color:var(--gold-bright);">${SUPER_ADMIN_EMAIL}</h3>
            </div>
            <span style="font-size:0.75rem;color:var(--silver);">Total Profiles: <strong>${profiles.length}</strong></span>
          </div>

          <form id="supabase-config-form" style="display:grid;grid-template-columns:1fr 1fr auto;gap:0.5rem;margin-bottom:1rem;">
            <input type="url" id="sb-url" value="${settings.supabaseUrl||''}" placeholder="Supabase Project URL (https://xxx.supabase.co)" class="glass-input gold-input" />
            <input type="password" id="sb-key" value="${settings.supabaseKey||''}" placeholder="Supabase Anon Public Key" class="glass-input gold-input" />
            <button type="submit" class="btn-gold" style="width:auto;padding:0 1rem;font-size:0.78rem;">${icon('database',15)} Save & Sync Cloud</button>
          </form>

          <div style="display:flex;flex-direction:column;gap:0.45rem;">
            ${profiles.map(p => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:0.65rem 0.9rem;border-radius:0.85rem;background:rgba(255,255,255,0.05);border:1px solid ${p.role==='superadmin'?'var(--gold-bright)':'rgba(192,192,192,0.22)'};">
                <div>
                  <div style="font-size:0.82rem;font-weight:800;color:${p.role==='superadmin'?'var(--gold-bright)':'#fff'};">
                    ${p.name} (${p.email})
                  </div>
                  <div style="font-size:0.68rem;color:var(--silver);">Role: <strong>${p.role.toUpperCase()}</strong> • PIN: ${p.pin} • Cloud Synced: ${p.synced?'YES':'LOCAL ONLY'}</div>
                </div>
                ${p.role !== 'superadmin' ? `
                  <button class="del-profile-btn" data-id="${p.id}" style="padding:0.35rem 0.6rem;border-radius:0.5rem;background:rgba(255,23,68,0.25);border:1px solid var(--red);color:#fff;cursor:pointer;">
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
