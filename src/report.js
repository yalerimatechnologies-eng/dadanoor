import { ico } from './icons2.js';
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dk = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
const rd = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch { return {}; } };
export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const CHECKS = [['adhkarM', 'Morning adhkar'], ['duha', 'Salatul Duha'], ['quran', 'Read Quran'], ['adhkarE', 'Evening adhkar'], ['witr', 'Witr prayer']];
const WORSHIP = [['mondayThursday', 'Monday and Thursday fasting'], ['ayyamulBidh', 'Ayyamul Bidh fasting (13, 14, 15)'], ['shawwal', 'Six days of Shawwal'], ['arafah', 'Arafah and Ashura fasting'], ['duhaReminder', 'Salatul Duha reminder'], ['tahajjudReminder', 'Tahajjud reminder'], ['morningAdhkar', 'Morning and evening adhkar'], ['kahfFriday', 'Surah Al-Kahf on Friday']];
export const getPrayed = (d = new Date()) => rd('dn_prayed_' + dk(d));
export function togglePrayed(k) { const p = getPrayed(); p[k] = !p[k]; try { localStorage.setItem('dn_prayed_' + dk(new Date()), JSON.stringify(p)); } catch {} }
function stats(n) {
  let pd = 0, cd = 0; const rows = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const p = getPrayed(d), c = rd('dn_checks_' + dk(d));
    const pc = PRAYERS.filter(k => p[k]).length, cc = CHECKS.filter(([k]) => c[k]).length;
    pd += pc; cd += cc; rows.push({ d, pc, cc });
  }
  return { rows, pd, cd, pt: n * 5, ct: n * 5 };
}
const hijri = (now, off) => { try { const o = {}; new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(new Date(now.getTime() + (off || 0) * 86400000)).forEach((x) => { o[x.type] = parseInt(x.value, 10); }); const n = ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah'][o.month - 1]; return n ? o.day + ' ' + n + ' ' + (o.year || o.relatedYear) + ' AH' : ''; } catch { return ''; } };
const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
const bar = (p) => '<div class="rp-bar"><i style="width:' + p + '%"></i></div>';
const B = 'padding:0.7rem 0.9rem;border:1px solid rgba(192,192,192,0.4);border-radius:0.8rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:0.76rem;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:.4rem;';
const R = B.replace('border:1px solid rgba(192,192,192,0.4)', 'border:none').replace('rgba(255,255,255,0.08)', 'var(--red)');

export function renderReport(c) {
  const { state, schedule, t, fmt } = c, u = state.activeUser || {}, s = state.settings, now = state.now;
  const n = c.range === '1' ? 1 : 7, st = stats(n), w = s.worshipState || {}, tb = rd('dn_tasbih'), nc = s.notif || {}, today = getPrayed(), chk = rd('dn_checks_' + dk(now));
  const log = '<div class="noor-glass-card"><h3 style="font-size:.95rem;font-weight:900;margin-bottom:.2rem;">Today\'s prayer log</h3><div style="font-size:.72rem;color:var(--silver);margin-bottom:.6rem;">Tap a prayer after you have prayed it.</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:.4rem;">' +
    PRAYERS.map(k => { const it = schedule.list.find(x => x.key === k); return '<button data-pray-mark="' + k + '" style="' + (today[k] ? R : B) + 'flex-direction:column;padding:.6rem .2rem;">' + (today[k] ? ico('check', 16) : ico('clock', 16)) + '<span>' + t(k) + '</span><span style="font-size:.62rem;font-weight:600;">' + (it ? fmt(it.time) : '') + '</span></button>'; }).join('') + '</div></div>';
  const actions = '<div class="noor-glass-card"><div style="display:grid;grid-template-columns:1fr 1fr;gap:.5rem;margin-bottom:.5rem;"><button data-rp-range="1" style="' + (n === 1 ? R : B) + '">Today</button><button data-rp-range="7" style="' + (n === 7 ? R : B) + '">Last 7 days</button></div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.5rem;"><button id="rp-print" style="' + R + '">' + ico('print', 15) + ' Print / Save PDF</button><button id="rp-share" style="' + B + '">' + ico('share', 15) + ' Share summary</button></div></div>';
  const prayRows = schedule.list.map(p => {
    const isP = PRAYERS.includes(p.key), done = !!today[p.key];
    const status = !isP ? '<span class="rp-off">-</span>' : done ? '<span class="rp-ok">Prayed</span>' : p.time <= now ? '<span class="rp-no">Not marked</span>' : '<span class="rp-off">Upcoming</span>';
    return '<tr><td>' + esc(t(p.key)) + '</td><td>' + esc(fmt(p.time)) + '</td><td>' + status + '</td></tr>';
  }).join('');
  const dayRows = st.rows.map(r => '<tr><td>' + esc(r.d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })) + '</td><td>' + r.pc + ' / 5</td><td>' + bar(pct(r.pc, 5)) + '</td><td>' + r.cc + ' / 5</td></tr>').join('');
  const wr = WORSHIP.map(([k, l]) => '<tr><td>' + esc(l) + '</td><td>' + (w[k] ? '<span class="rp-ok">Enabled</span>' : '<span class="rp-off">Off</span>') + '</td></tr>').join('');
  const ck = CHECKS.map(([k, l]) => '<tr><td>' + esc(l) + '</td><td>' + (chk[k] ? '<span class="rp-ok">Done</span>' : '<span class="rp-no">Pending</span>') + '</td></tr>').join('');
  const rep = '<div id="dn-report" class="rp-card">' +
    '<div class="rp-head"><img src="./public/dadanoor.png" alt="" onerror="this.style.display=\'none\'"><div><div style="font-size:1.4rem;font-weight:900;letter-spacing:1px;color:#FFD700;">DADA NOOR</div><div style="font-size:.8rem;color:#e8e8e8;">Islamic Worship Report</div><div style="font-size:.7rem;color:#bbb;">' + (n === 1 ? 'Today' : 'Last 7 days') + ' | Generated ' + esc(now.toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })) + '</div></div></div>' +
    '<div class="rp-sec"><h4>Member</h4><table class="rp-tbl"><tr><td>Name</td><td><b>' + esc(u.name) + '</b></td></tr><tr><td>Email</td><td>' + esc(u.email) + '</td></tr><tr><td>Role</td><td>' + (u.role === 'superadmin' ? 'Super Administrator' : 'Member') + '</td></tr><tr><td>Location</td><td>' + esc(s.locationName) + '</td></tr><tr><td>Date</td><td>' + esc(now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + ' | ' + esc(hijri(now, s.hijriOffset)) + '</td></tr></table></div>' +
    '<div class="rp-sec"><h4>Summary</h4><div class="rp-grid"><div class="rp-stat"><b>' + st.pd + '/' + st.pt + '</b>Prayers completed</div><div class="rp-stat"><b>' + pct(st.pd, st.pt) + '%</b>Prayer consistency</div><div class="rp-stat"><b>' + st.cd + '/' + st.ct + '</b>Daily worship tasks</div><div class="rp-stat"><b>' + (tb.total || 0) + '</b>Tasbih total</div></div></div>' +
    '<div class="rp-sec"><h4>Today\'s prayers</h4><table class="rp-tbl"><tr><th>Prayer</th><th>Time</th><th>Status</th></tr>' + prayRows + '</table></div>' +
    (n > 1 ? '<div class="rp-sec"><h4>Daily progress</h4><table class="rp-tbl"><tr><th>Day</th><th>Prayers</th><th>Progress</th><th>Tasks</th></tr>' + dayRows + '</table></div>' : '') +
    '<div class="rp-sec"><h4>Today\'s worship checklist</h4><table class="rp-tbl">' + ck + '</table></div>' +
    '<div class="rp-sec"><h4>Fasting and sunnah reminders</h4><table class="rp-tbl">' + wr + '</table></div>' +
    '<div class="rp-sec"><h4>Quran, dhikr and reminders</h4><table class="rp-tbl"><tr><td>Last surah opened</td><td>' + (c.quranLast && c.quranLast.n ? esc(c.quranLast.n + (c.quranLast.name ? ' - ' + c.quranLast.name : '')) : 'None yet') + '</td></tr><tr><td>Tasbih rounds / target</td><td>' + (tb.rounds || 0) + ' rounds / ' + (tb.target || 33) + '</td></tr><tr><td>Custom reminders</td><td>' + ((s.customReminders || []).length) + '</td></tr><tr><td>Reminders before prayer</td><td>' + ((nc.preMins || [10]).join(', ') || 'Off') + ' min, repeated ' + (nc.repeatCount || 3) + ' times</td></tr></table></div>' +
    '<div class="rp-foot">May Allah accept your prayers and worship.<br>DADA NOOR | Powered by Yalerima Technologies | www.yalerima.com.ng</div></div>';
  return '<div style="display:flex;flex-direction:column;gap:1.1rem;">' + actions + log + rep + '</div>';
}
export function textSummary(c) {
  const n = c.range === '1' ? 1 : 7, st = stats(n), u = c.state.activeUser || {};
  return 'DADA NOOR - Worship report (' + (n === 1 ? 'today' : 'last 7 days') + ')\n' + (u.name || '') + ' | ' + c.state.settings.locationName + '\nPrayers: ' + st.pd + '/' + st.pt + ' (' + pct(st.pd, st.pt) + '%)\nDaily tasks: ' + st.cd + '/' + st.ct + '\nMay Allah accept your worship.';
}
