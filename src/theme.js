import { ico } from './icons2.js';
const KEY = 'dn_theme';
const DEF = { mode: 'classic', accent: 'crimson', font: 'modern', scale: 1 };
export const ACCENTS = { crimson: ['#FF1744', 'Crimson'], emerald: ['#12b76a', 'Emerald'], gold: ['#d4a017', 'Gold'], sapphire: ['#2e7cf6', 'Sapphire'], violet: ['#8b5cf6', 'Violet'] };
export const FONTS = {
  modern: ["'Inter','Segoe UI',system-ui,-apple-system,sans-serif", 'Modern'],
  rounded: ["'Nunito','Segoe UI',system-ui,sans-serif", 'Rounded'],
  classic: ["'Lora',Georgia,'Times New Roman',serif", 'Classic']
};
export const MODES = [['classic', 'Classic'], ['auto', 'Auto'], ['light', 'Light'], ['dim', 'Dim'], ['dark', 'Dark']];
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; };

export function getTheme() { try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEF }; } }
export function resolveMode(m) {
  if (m === 'auto') { try { return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'; } catch { return 'dark'; } }
  return m;
}
export function applyTheme() {
  const t = getTheme(), r = document.documentElement;
  const mode = resolveMode(t.mode);
  r.dataset.theme = mode;
  const a = (ACCENTS[t.accent] || ACCENTS.crimson)[0];
  r.style.setProperty('--red', a);
  r.style.setProperty('--red-glow', hexA(a, 0.45));
  r.style.setProperty('--dn-font', (FONTS[t.font] || FONTS.modern)[0]);
  r.style.setProperty('--dn-scale', String(t.scale || 1));
  let m = document.querySelector('meta[name="theme-color"]');
  if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
  m.content = mode === 'light' ? '#eef0f5' : mode === 'dim' ? '#1b1e27' : mode === 'dark' ? '#050507' : a;
}
export function setTheme(p) { const n = { ...getTheme(), ...p }; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} applyTheme(); return n; }

const STAR = "url(\"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><path d='M32 4l6 15 15-6-6 15 15 6-15 6 6 15-15-6-6 15-6-15-15 6 6-15-15-6 15-6-6-15 15 6z' fill='none' stroke='white' stroke-width='1'/></svg>") + "\")";

const CSS = `
html{font-size:calc(16px * var(--dn-scale,1))}
html body *{font-family:var(--dn-font)}
:root{--m-bg:#14151b;--m-tx:#fff;--m-sub:#b9bcc6;--m-line:rgba(192,192,192,.3)}
html[data-theme=light]{--m-bg:#fff;--m-tx:#16181d;--m-sub:#5f6673;--m-line:rgba(20,24,40,.16);--silver:#5f6673}
html[data-theme=dim]{--m-bg:#262b38;--m-tx:#f1f3f8;--m-sub:#aab1c0;--m-line:rgba(190,200,220,.28);--silver:#aab1c0}
html[data-theme=dark]{--m-bg:#101116}
html[data-theme=dark] body,html[data-theme=dark] body.admin-mode{background:#050507;color:#fff}
html[data-theme=dark] .ambient-bg,html[data-theme=dark] body.admin-mode .ambient-bg{background:radial-gradient(circle at 85% 10%,var(--red-glow),transparent 45%),linear-gradient(180deg,#050507,#0b0a10)}
html[data-theme=dim] body,html[data-theme=dim] body.admin-mode{background:#1b1e27;color:#f1f3f8}
html[data-theme=dim] .ambient-bg,html[data-theme=dim] body.admin-mode .ambient-bg{background:radial-gradient(circle at 85% 8%,var(--red-glow),transparent 46%),linear-gradient(180deg,#1f2330,#161921)}
html[data-theme=dim] .noor-glass-card{background:linear-gradient(145deg,rgba(52,58,74,.92),rgba(36,40,52,.92))}
html[data-theme=dim] .admin-glass-card{background:linear-gradient(145deg,rgba(56,50,36,.94),rgba(36,36,42,.94))}
html[data-theme=light] body{background:#eef0f5;color:#16181d}
html[data-theme=light] body.admin-mode{background:#faf6ea;color:#1b1608}
html[data-theme=light] .ambient-bg{background:radial-gradient(circle at 86% 10%,var(--red-glow),transparent 42%),linear-gradient(180deg,#fff,#e9ecf3)}
html[data-theme=light] body.admin-mode .ambient-bg{background:radial-gradient(circle at 85% 12%,rgba(212,175,55,.3),transparent 46%),linear-gradient(180deg,#fffdf6,#f4ead0)}
html[data-theme=light] .noor-glass-card{background:rgba(255,255,255,.95);color:#16181d;border-color:rgba(20,24,40,.12);box-shadow:0 14px 40px rgba(30,40,70,.12),inset 0 1px 0 #fff}
html[data-theme=light] .admin-glass-card{background:linear-gradient(145deg,#fffaf0,#f6ecd2);color:#2a1f08;border-color:rgba(184,138,44,.7);box-shadow:0 14px 40px rgba(120,90,20,.18),inset 0 1px 0 #fff}
html[data-theme=light] .noor-glass-card [style*="color:#fff"]:not([style*="background:var(--red)"]):not([style*="gradient"]),
html[data-theme=light] .admin-glass-card [style*="color:#fff"]:not([style*="background:var(--red)"]):not([style*="gradient"]){color:#16181d!important}
html[data-theme=light] .noor-glass-card [style*="rgba(255,255,255,0.0"],html[data-theme=light] .noor-glass-card [style*="rgba(255,255,255,0.1"],
html[data-theme=light] .admin-glass-card [style*="rgba(255,255,255,0.0"],html[data-theme=light] .admin-glass-card [style*="rgba(255,255,255,0.1"]{background:rgba(20,24,40,.05)!important}
html[data-theme=light] .btn-electric[style*="rgba(255,255,255"]{color:#16181d!important}
html[data-theme=light] .glass-input,html[data-theme=light] .noor-glass-card input,html[data-theme=light] .noor-glass-card select{background:#fff!important;color:#16181d!important;border-color:rgba(20,24,40,.22)!important}
html[data-theme=light] .prayer-tile{background:rgba(20,24,40,.04);border-color:rgba(20,24,40,.12)}
html[data-theme=light] .prayer-tile.active-prayer{background:linear-gradient(135deg,var(--red-glow),rgba(255,255,255,.95));border-color:var(--red)}
html[data-theme=light] .nav-pill{background:#fff;color:#5f6673;border-color:rgba(20,24,40,.14)}
html[data-theme=light] .nav-pill.active{background:var(--red);color:#fff}
.btn-electric{background:linear-gradient(135deg,var(--red),color-mix(in srgb,var(--red) 65%,#000))}
.dn-hero{position:relative;overflow:hidden;border-radius:1.9rem;padding:1.25rem 1.2rem 1.15rem;color:#fff;background:radial-gradient(120% 90% at 88% -10%,var(--red-glow),transparent 58%),linear-gradient(145deg,#0b0b0f,#1b0a11 60%,#0b0b0f);border:1.5px solid rgba(255,255,255,.2);box-shadow:0 26px 60px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.22)}
.dn-hero.gold{background:radial-gradient(120% 90% at 88% -10%,rgba(212,175,55,.55),transparent 58%),linear-gradient(145deg,#0c0a05,#1e1608 60%,#0b0905);border-color:rgba(255,215,0,.65);box-shadow:0 26px 60px rgba(0,0,0,.5),0 0 38px rgba(212,175,55,.28),inset 0 1px 0 rgba(255,215,0,.35)}
.dn-hero::before{content:"";position:absolute;inset:0;background-image:${STAR};opacity:.06;pointer-events:none}
.dn-hero::after{content:"";position:absolute;top:0;bottom:0;width:60%;left:-70%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.1),transparent);animation:dnSweep 7s ease-in-out infinite;pointer-events:none}
@keyframes dnSweep{0%,60%{left:-70%}100%{left:130%}}
.dn-hero>*{position:relative;z-index:1}
.dn-top{display:flex;align-items:center;gap:.8rem}
.dn-avatar{width:58px;height:58px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:1.5rem;font-weight:900;background:linear-gradient(145deg,var(--red),#2a0a12);border:2px solid var(--silver);box-shadow:0 0 22px var(--red-glow)}
.dn-hero.gold .dn-avatar{border-color:#FFD700;background:linear-gradient(145deg,#d4af37,#5a3f0b);box-shadow:0 0 24px rgba(212,175,55,.5)}
.dn-greet{font-size:.72rem;color:#c0c0c0;letter-spacing:.5px}
.dn-name{font-size:1.18rem;font-weight:900;line-height:1.2}
.dn-role{display:inline-flex;align-items:center;gap:.3rem;margin-top:.25rem;padding:.18rem .6rem;border-radius:2rem;font-size:.62rem;font-weight:800;letter-spacing:.6px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.25)}
.dn-hero.gold .dn-role{color:#FFD700;border-color:rgba(255,215,0,.6);background:rgba(212,175,55,.16)}
.dn-ibtn{margin-left:auto;width:40px;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.08);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}
.dn-clock{font-size:2.35rem;font-weight:900;font-variant-numeric:tabular-nums;margin:.9rem 0 .1rem;letter-spacing:.5px}
.dn-date{font-size:.76rem;color:#d4d4d4}
.dn-loc{font-size:.7rem;color:#aaa;margin-top:.15rem;display:flex;align-items:center;gap:.3rem}
.dn-next{margin-top:.9rem;padding:.8rem .9rem;border-radius:1.1rem;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16)}
.dn-next b{font-size:1.15rem}
.dn-track{height:6px;border-radius:6px;background:rgba(255,255,255,.14);margin-top:.6rem;overflow:hidden}
.dn-track i{display:block;height:100%;width:0;border-radius:6px;background:linear-gradient(90deg,#FFD700,var(--red))}
.dn-modal{position:fixed;inset:0;z-index:100002;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(5,5,8,.62);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);animation:dnFade .18s ease}
.dn-modal-card{width:100%;max-width:380px;max-height:92vh;overflow:auto;text-align:center;padding:26px 22px 20px;border-radius:26px;background:var(--m-bg);color:var(--m-tx);border:1.5px solid var(--m-line);box-shadow:0 30px 80px rgba(0,0,0,.5);animation:dnPop .24s cubic-bezier(.2,.9,.3,1.2)}
.dn-ic{width:62px;height:62px;border-radius:50%;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;color:#fff;background:linear-gradient(145deg,var(--red),#2a0a12);box-shadow:0 0 28px var(--red-glow)}
.dn-ic.dgr{background:linear-gradient(145deg,#e11d48,#5f0a1f)}
.dn-mt{font-size:1.1rem;font-weight:900;margin-bottom:6px}
.dn-ms{font-size:.84rem;color:var(--m-sub);line-height:1.55}
.dn-steps{margin:12px 0;padding:11px 13px;border-radius:14px;text-align:left;font-size:.76rem;line-height:1.6;background:rgba(255,23,68,.12);border:1px solid var(--red);color:var(--m-tx)}
.dn-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}
.dn-b{padding:13px;border-radius:14px;border:0;font-weight:800;font-size:.88rem;cursor:pointer;color:#fff}
.dn-b.pri{background:linear-gradient(135deg,var(--red),color-mix(in srgb,var(--red) 65%,#000))}
.dn-b.dgr{background:linear-gradient(135deg,#e11d48,#7f1030)}
.dn-b.ghost{background:transparent;border:1px solid var(--m-line);color:var(--m-tx)}
.dn-toast{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:100005;display:flex;align-items:center;gap:.5rem;padding:.7rem 1.1rem;border-radius:2rem;background:var(--m-bg);color:var(--m-tx);border:1.5px solid var(--red);box-shadow:0 14px 40px rgba(0,0,0,.4);font-size:.82rem;font-weight:800;animation:dnDrop .3s ease}
@keyframes dnFade{from{opacity:0}to{opacity:1}}
@keyframes dnPop{from{opacity:0;transform:scale(.88)}to{opacity:1;transform:scale(1)}}
@keyframes dnDrop{from{opacity:0;transform:translate(-50%,-16px)}to{opacity:1;transform:translate(-50%,0)}}
.dn-mushaf{position:relative;border-radius:1.4rem;padding:10px;box-shadow:0 22px 50px rgba(0,0,0,.35),inset 0 0 40px rgba(120,80,10,.18)}
.dn-mushaf-in{border:2px solid var(--pe);outline:1px solid var(--pe);outline-offset:-7px;border-radius:1rem;padding:1.3rem 1rem 1.6rem;background-image:repeating-linear-gradient(0deg,rgba(120,90,30,.04) 0 2px,transparent 2px 5px)}
.dn-banner{text-align:center;margin:0 auto 1rem;padding:.7rem .5rem;border:2px double var(--pe);border-radius:.9rem;background:rgba(184,138,44,.14);color:var(--pk)}
.dn-vs{border-bottom:2px solid transparent;border-radius:6px;cursor:pointer;transition:background .2s}
.dn-end{color:var(--pm);font-size:.7em}
.rp-card{background:#fff;color:#1a1a1f;border-radius:20px;overflow:hidden;border:2px solid #c9a24a;box-shadow:0 18px 50px rgba(0,0,0,.25)}
.rp-head{display:flex;align-items:center;gap:14px;padding:18px 20px;color:#fff;background:linear-gradient(135deg,#0c0c10,#2a0a12 60%,#0c0c10);border-bottom:4px solid #c9a24a}
.rp-head img{width:64px;height:64px;object-fit:contain;border-radius:14px;border:1.5px solid #c9a24a;background:#111}
.rp-sec{padding:14px 20px;border-bottom:1px solid #ece6d6}
.rp-sec h4{font-size:.92rem;font-weight:900;color:#8a1a2e;margin:0 0 8px}
.rp-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.rp-stat{border:1px solid #e6dcc0;border-radius:12px;padding:10px;text-align:center;background:#fbf7ea;font-size:.7rem;color:#555}
.rp-stat b{display:block;font-size:1.3rem;color:#1a1a1f}
.rp-tbl{width:100%;border-collapse:collapse;font-size:.78rem}
.rp-tbl th{text-align:left;background:#f4ecd4;padding:6px 8px;font-size:.7rem}
.rp-tbl td{padding:6px 8px;border-bottom:1px solid #eee}
.rp-bar{height:8px;border-radius:6px;background:#eee;overflow:hidden;min-width:60px}
.rp-bar i{display:block;height:100%;background:linear-gradient(90deg,#c9a24a,#FF1744)}
.rp-ok{color:#14804a;font-weight:800}.rp-no{color:#b45309;font-weight:800}.rp-off{color:#888}
.rp-foot{padding:12px 20px;font-size:.7rem;color:#666;text-align:center;background:#faf6ea}
@media(max-width:460px){.rp-grid{grid-template-columns:repeat(2,1fr)}}
@media print{@page{size:A4;margin:10mm}body *{visibility:hidden!important}#dn-report,#dn-report *{visibility:visible!important}#dn-report{position:absolute;left:0;top:0;width:100%;box-shadow:none;border-radius:0}.rp-card,.rp-head,.rp-stat,.rp-bar i{-webkit-print-color-adjust:exact;print-color-adjust:exact}.rp-sec{break-inside:avoid}}
`;

function boot() {
  if (!document.getElementById('dn-theme-css')) {
    const s = document.createElement('style'); s.id = 'dn-theme-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  if (!document.getElementById('dn-fonts')) {
    const l = document.createElement('link'); l.id = 'dn-fonts'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800;900&family=Nunito:wght@400;700;900&family=Lora:wght@500;700&family=Amiri+Quran&family=Scheherazade+New:wght@400;700&display=swap';
    document.head.appendChild(l);
  }
  applyTheme();
  try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (getTheme().mode === 'auto') applyTheme(); }); } catch {}
}
boot();

const hijri = (now, off) => { try { const o = {}; new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(new Date(now.getTime() + (off || 0) * 86400000)).forEach((x) => { o[x.type] = parseInt(x.value, 10); }); const n = ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah'][o.month - 1]; return n ? o.day + ' ' + n + ' ' + (o.year || o.relatedYear) + ' AH' : ''; } catch { return ''; } };

export function renderHero(c) {
  const { state, schedule, t, fmt } = c;
  const u = state.activeUser || {}, now = state.now, isSuper = u.role === 'superadmin';
  const h = now.getHours();
  const greet = h < 5 ? 'Peaceful night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const next = schedule.nextPrayerTime;
  let prev = null;
  schedule.list.forEach(p => { if (p.time <= now) prev = p.time; });
  const start = prev || new Date(next.getTime() - 6 * 3600000);
  const pct = Math.max(0, Math.min(100, ((now - start) / (next - start)) * 100));
  return '<div class="dn-hero dn-h25' + (isSuper ? ' gold' : '') + '">' + /* dn-v25-hero */
    '<div class="dn-top"><div class="dn-avatar">' + esc((u.name || '?').trim().charAt(0).toUpperCase()) + '</div>' +
    '<div class="dn-who"><div class="dn-greet">' + greet + (isSuper ? ' · ' + ico('crown', 11) + ' Admin' : '') + '</div><div class="dn-name">' + esc(u.name) + '</div></div>' +
    '<button class="dn-ibtn" data-theme-cycle aria-label="Change theme">' + ico('palette', 18) + '</button></div>' +
    '<div class="dn-mid"><div class="dn-clock" id="hero-clock">' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }) + '</div>' +
    '<div class="dn-date">' + esc(now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })) + '<br>' + esc(hijri(now, state.settings.hijriOffset)) + '</div></div>' +
    '<div class="dn-loc">' + ico('pin', 12) + '<span>' + esc(state.settings.locationName) + '</span></div>' +
    '<div class="dn-next"><div class="dn-nrow"><div><small>NEXT PRAYER</small><b>' + t(schedule.nextPrayer) + '  ' + fmt(next) + '</b></div><div id="hm-count">--:--:--</div></div>' +
    '<div class="dn-track"><i id="hero-bar" data-s="' + start.getTime() + '" data-e="' + next.getTime() + '" style="width:' + pct + '%"></i></div></div></div>';
}
(function () {
  const s = document.createElement('style'); s.id = 'dn-v25-css';
  const H = 'main .dn-hero.dn-h25';
  s.textContent =
    H + '{padding:.85rem!important;border-radius:1.4rem;margin:0}' +
    H + ' .dn-top{display:flex;align-items:center;gap:.55rem}' +
    H + ' .dn-avatar{width:40px;height:40px;font-size:1.05rem;border-width:1.5px}' +
    H + ' .dn-who{flex:1;min-width:0}' + H + ' .dn-greet{font-size:.68rem}' +
    H + ' .dn-name{font-size:.98rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    H + ' .dn-ibtn{margin:0;width:38px;height:38px;flex-shrink:0;border-radius:50%}' +
    H + ' .dn-mid{display:flex;align-items:center;justify-content:space-between;gap:.5rem;margin-top:.7rem}' +
    H + ' .dn-clock{font-size:clamp(1.45rem,7.4vw,2rem);margin:0;white-space:nowrap;line-height:1.1}' +
    H + ' .dn-date{font-size:.68rem;text-align:right;line-height:1.45}' +
    H + ' .dn-loc{margin-top:.25rem;min-width:0}' + H + ' .dn-loc span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    H + ' .dn-next{margin-top:.65rem;padding:.55rem .7rem;border-radius:.9rem}' +
    H + ' .dn-nrow{display:flex;justify-content:space-between;align-items:center;gap:.5rem}' +
    H + ' small{display:block;font-size:.58rem;letter-spacing:1px;color:#bbb}' +
    H + ' .dn-next b{font-size:clamp(.86rem,4vw,1.02rem)}' +
    H + ' #hm-count{font:900 clamp(.95rem,4.6vw,1.15rem) monospace;white-space:nowrap}' +
    H + ' .dn-track{height:4px;margin-top:.45rem}';
  document.head.appendChild(s);
})();

const INP = 'padding:0.7rem 0.9rem;border:1px solid rgba(192,192,192,0.4);border-radius:0.8rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:0.76rem;cursor:pointer;';
const ON = 'padding:0.7rem 0.9rem;border:none;border-radius:0.8rem;background:var(--red);color:#fff;font-weight:800;font-size:0.76rem;cursor:pointer;';
const H = 'font-size:0.82rem;font-weight:900;margin:1rem 0 0.45rem;';
export function renderThemePanel() {
  const t = getTheme();
  const mk = (k, v, label, cur) => '<button data-theme-set="' + k + ':' + v + '" style="' + (cur ? ON : INP) + '">' + label + '</button>';
  const modes = MODES.map(([v, l]) => mk('mode', v, l, t.mode === v)).join('');
  const acc = Object.entries(ACCENTS).map(([v, a]) => '<button data-theme-set="accent:' + v + '" aria-label="' + a[1] + '" style="height:46px;border-radius:14px;cursor:pointer;background:' + a[0] + ';border:3px solid ' + (t.accent === v ? '#fff' : 'transparent') + ';box-shadow:0 0 0 1.5px ' + a[0] + ';"></button>').join('');
  const fonts = Object.entries(FONTS).map(([v, f]) => '<button data-theme-set="font:' + v + '" style="' + (t.font === v ? ON : INP) + 'font-family:' + f[0].replace(/"/g, '') + '">' + f[1] + '</button>').join('');
  const sizes = [['0.92', 'Small'], ['1', 'Normal'], ['1.1', 'Large'], ['1.2', 'X-Large']].map(([v, l]) => mk('scale', v, l, String(t.scale) === v)).join('');
  return '<div class="noor-glass-card"><h3 style="font-size:1rem;font-weight:900;display:flex;align-items:center;gap:.5rem;">' + ico('palette', 20) + ' Appearance</h3>' +
    '<div style="font-size:.72rem;color:var(--silver);margin:.2rem 0 .6rem;">Classic keeps your current look. Auto follows your device light or dark setting.</div>' +
    '<div style="' + H + 'margin-top:.4rem;">Theme</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:.4rem;">' + modes + '</div>' +
    '<div style="' + H + '">Accent colour</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:.5rem;">' + acc + '</div>' +
    '<div style="' + H + '">Font style</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem;">' + fonts + '</div>' +
    '<div style="' + H + '">Text size</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.4rem;">' + sizes + '</div></div>';
}

export function renderOfflinePanel() {
  const on = navigator.onLine;
  return '<div class="noor-glass-card"><h3 style="font-size:1rem;font-weight:900;display:flex;align-items:center;gap:.5rem;">' + ico('wifi', 20) + ' Offline Center</h3>' +
    '<div style="font-size:.74rem;color:var(--silver);margin:.3rem 0 .8rem;">Right now you are <b>' + (on ? 'online' : 'offline') + '</b>. The app, the Quran text, fonts and the Adhan files are kept on this device.</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.5rem;"><button id="off-check" style="' + ON + '">Check offline readiness</button><button id="off-refresh" style="' + INP + '">Refresh offline files</button></div>' +
    '<div id="off-res" style="margin-top:.8rem;font-size:.78rem;line-height:1.9;"></div></div>';
}

export async function offlineCheck() {
  const rows = [];
  const add = (l, ok, d) => rows.push([l, !!ok, d || '']);
  add('Service worker controlling this page', navigator.serviceWorker && navigator.serviceWorker.controller);
  const has = async (u) => { try { return !!(await caches.match(u, { ignoreSearch: true })); } catch { return false; } };
  add('App pages and scripts', (await has('./index.html')) && (await has('./src/app.js')));
  add('Full Quran text (114 surahs)', await has('./public/quran/quran.json'));
  const au = await Promise.all(['makkah', 'madina', 'fajr', 'alaqsa'].map(n => has('./public/audio/' + n + '.mp3')));
  add('Adhan audio files', au.every(Boolean), au.filter(Boolean).length + ' of 4');
  try { const c = await caches.open('dn-fonts'); const k = await c.keys(); add('Fonts saved', k.length > 0, k.length + ' files'); } catch { add('Fonts saved', false); }
  try { add('Storage protected from cleanup', navigator.storage && (await navigator.storage.persisted())); } catch { add('Storage protected from cleanup', false); }
  return rows;
}
