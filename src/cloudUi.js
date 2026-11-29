import { notifCfg, notifState } from './notify.js';
import { cloudCfg } from './cloud.js';

const esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (path, s) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="' + (s || 17) + '" height="' + (s || 17) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-0.2em">' + path + '</svg>';
const BELL = '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>';
const CLOUD = '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>';
const INP = 'width:100%;padding:0.7rem 0.9rem;border-radius:0.8rem;background:rgba(255,255,255,0.08);border:1px solid rgba(192,192,192,0.35);color:#fff;font-size:0.82rem;outline:none;';
const BTN = 'padding:0.7rem;border:1px solid rgba(192,192,192,0.4);border-radius:0.8rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:0.76rem;cursor:pointer;';
const BTN_ON = 'padding:0.7rem;border:none;border-radius:0.8rem;background:var(--red);color:#fff;font-weight:800;font-size:0.76rem;cursor:pointer;';
const H = 'font-size:0.82rem;font-weight:900;margin:1rem 0 0.45rem;';
const G2 = 'display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;';

export function renderNotifPanel(state) {
  const settings = state.settings || {};
  const cfg = notifCfg(settings);
  const perm = notifState();
  const badge = perm === 'granted' ? ['Allowed', '#1fb868'] : perm === 'denied' ? ['Blocked', '#FF1744'] : perm === 'default' ? ['Not asked yet', '#D4AF37'] : ['Not supported', '#C0C0C0'];
  const tg = (key, label) => '<button data-nc-toggle="' + key + '" style="' + (cfg[key] ? BTN_ON : BTN) + '">' + label + ': ' + (cfg[key] ? 'ON' : 'OFF') + '</button>';
  const names = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const chips = names.map(k => '<button data-nc-prayer="' + k + '" style="' + (cfg.perPrayer[k] !== false ? BTN_ON : BTN) + '">' + k.charAt(0).toUpperCase() + k.slice(1) + '</button>').join('');
  const denied = perm === 'denied' ? `
    <div style="padding:0.8rem 0.95rem;border-radius:0.9rem;background:rgba(255,23,68,0.14);border:1px solid var(--red);font-size:0.76rem;line-height:1.55;margin-bottom:0.8rem;">
      <b>Notifications are blocked for this address.</b> The browser will not ask again, so allow it manually:<br>
      1. Tap the lock or settings icon beside the web address.<br>
      2. Tap Permissions, then Notifications, then Allow.<br>
      3. Installed app: press and hold the app icon, tap App info, then Notifications, and switch them on.<br>
      4. Check Android Settings, Apps, Chrome, Notifications is on.<br>
      Each address has its own permission, so localhost and your Vercel link must be allowed separately.
    </div>` : '';
  return `
  <div id="dn-notif-center" class="noor-glass-card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:0.6rem;">
      <h3 style="font-size:1rem;font-weight:900;">${ic(BELL, 18)} Notification Center</h3>
      <span class="badge" style="border:1px solid ${badge[1]};color:${badge[1]};background:transparent;">${badge[0]}</span>
    </div>
    <div id="dn-nc-status" style="font-size:0.74rem;color:var(--silver);margin:0.3rem 0 0.8rem;">Every option here saves instantly.</div>
    ${denied}
    <div style="${G2}">
      <button id="dn-nc-enable" style="${BTN_ON}">Enable Notifications</button>
      <button id="dn-nc-test-prayer" style="${BTN}">Test Prayer Alert</button>
    </div>
    <div style="margin-top:0.5rem;"><button id="dn-nc-test-rem" style="${BTN}width:100%;">Test Reminder Alert</button></div>

    <div style="${H}">Behaviour</div>
    <div style="${G2}">
      ${tg('prayerAlert', 'Prayer-time alert')}
      ${tg('persistent', 'Always-on status')}
      ${tg('sticky', 'Stay until dismissed')}
      ${tg('vibrate', 'Vibrate')}
      ${tg('forceGate', 'Require notifications')}
      ${tg('cardImage', 'Card picture')}
    </div>

    <div style="${H}">Reminders before prayer (minutes, comma separated)</div>
    <div style="display:grid;grid-template-columns:1fr auto;gap:0.5rem;">
      <input id="dn-nc-mins" value="${esc(cfg.preMins.join(', '))}" placeholder="e.g. 30, 10, 5 (leave empty for none)" style="${INP}" />
      <button id="dn-nc-save-mins" style="${BTN_ON}">Save</button>
    </div>

    <div style="${H}">Prayers that send notifications</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.5rem;">${chips}</div>

    <div style="${H}">Message wording</div>
    <div style="font-size:0.68rem;color:var(--silver);margin-bottom:0.5rem;">Use {prayer} {time} {minutes} {location}</div>
    <div style="display:flex;flex-direction:column;gap:0.45rem;">
      <input id="dn-nc-t1" value="${esc(cfg.titleTpl)}" placeholder="Prayer alert title" style="${INP}" />
      <input id="dn-nc-t2" value="${esc(cfg.bodyTpl)}" placeholder="Prayer alert message" style="${INP}" />
      <input id="dn-nc-t3" value="${esc(cfg.preTitleTpl)}" placeholder="Reminder title" style="${INP}" />
      <input id="dn-nc-t4" value="${esc(cfg.preBodyTpl)}" placeholder="Reminder message" style="${INP}" />
    </div>
    <div style="${G2}margin-top:0.5rem;">
      <button id="dn-nc-save-tpl" style="${BTN_ON}">Save wording</button>
      <button id="dn-nc-reset-tpl" style="${BTN}">Reset wording</button>
    </div>
  </div>`;
}

export function renderCloudPanel(state, isSuperAdmin) {
  if (!isSuperAdmin) return '';
  const c = cloudCfg();
  return `
  <div id="dn-cloud-panel" class="admin-glass-card">
    <h3 style="font-size:1rem;font-weight:900;color:var(--gold-bright);">${ic(CLOUD, 18)} Cloud Database (Supabase)</h3>
    <div id="dn-cl-status" style="font-size:0.74rem;color:var(--silver);margin:0.3rem 0 0.8rem;">Settings and the profile list back up automatically when online.</div>
    <div style="display:flex;flex-direction:column;gap:0.45rem;">
      <input id="dn-cl-url" value="${esc(c.url)}" placeholder="Project URL" style="${INP}" />
      <input id="dn-cl-key" type="password" value="${esc(c.key)}" placeholder="Publishable key" style="${INP}" />
    </div>
    <div style="${G2}margin-top:0.5rem;">
      <button id="dn-cl-save" style="${BTN_ON}">Save connection</button>
      <button id="dn-cl-auto" style="${c.auto ? BTN_ON : BTN}">Auto-sync: ${c.auto ? 'ON' : 'OFF'}</button>
      <button id="dn-cl-test" style="${BTN}">Test connection</button>
      <button id="dn-cl-sync" style="${BTN}">Sync now</button>
    </div>
  </div>`;
}
