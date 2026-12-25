import { PASSLOC } from './schema5.js';
import { PLAN } from './schema4.js';
import { RELEASE } from './schema3.js';
import { EXTRA, extraCss } from './schema2.js';
const f = (k, l, t, d, x) => Object.assign({ k: k, l: l, t: t, d: d }, x || {});
const tg = (k, l, g, d) => f(k, l, 'toggle', d === undefined ? true : d, { g: g });
const TILES = [['prayers', 'Prayer Times'], ['quran', 'Holy Quran'], ['qibla', 'Qibla'], ['reminders', 'Reminders'], ['worship', 'Worship'], ['tasbih', 'Tasbih'], ['sound', 'Adhan Studio'], ['report', 'Worship Report'], ['theme', 'Appearance'], ['offline', 'Offline Center'], ['tools', 'Toolkit'], ['profile', 'My Profile']];
export const DN_SCHEMA = [
  { id: 'brand', title: 'Brand & Identity', icon: 'badge', sub: 'Names and wording shown across the app. Leave a box empty to keep the original.', fields: [
    f('brand', 'App name', 'text', '', { tr: 'brand', ph: 'Original name' }),
    f('brandAr', 'Arabic name', 'text', '', { tr: 'brandAr' }),
    f('tagline', 'Login tagline', 'text', '', { tr: 'tagline' }),
    f('poweredBy', 'Footer line', 'text', '', { tr: 'poweredBy' }),
    f('website', 'Footer link text', 'text', '', { tr: 'website' })] },
  { id: 'colors', title: 'Colours', icon: 'palette', sub: 'Changes apply to every user. The main accent overrides the accent colour users picked themselves.', fields: [
    f('accent', 'Main accent', 'color', '', { fb: '#FF1744' }),
    f('clientAccent', 'Client accent', 'color', '', { fb: '#0ea5a4' }),
    f('gold', 'Gold (administrator)', 'color', '', { fb: '#FFD700' }),
    f('silver', 'Secondary text', 'color', '', { fb: '#C0C0C0' }),
    f('tint', 'Background tint colour', 'color', '', { fb: '#FF1744' }),
    f('tintStrength', 'Background tint strength', 'range', 0, { mn: 0, mx: 60, st: 1, u: '%' })] },
  { id: 'type', title: 'Typography & Quran', icon: 'type', sub: 'Text size, weight and the Quran reader defaults.', fields: [
    f('fontScale', 'Text size', 'range', 1, { mn: 0.85, mx: 1.25, st: 0.01, u: 'x' }),
    f('headingWeight', 'Heading weight', 'select', '', { o: [['', 'Original'], ['600', 'Medium'], ['700', 'Bold'], ['800', 'Extra bold'], ['900', 'Black']] }),
    f('letterSpacing', 'Letter spacing', 'range', 0, { mn: 0, mx: 0.08, st: 0.005, u: 'em' }),
    f('quranFont', 'Default Quran font', 'select', '', { o: [['', 'Original'], ['sch', 'Scheherazade'], ['amiri', 'Amiri Quran'], ['naskh', 'Naskh']] }),
    f('quranSize', 'Default Quran text size', 'range', 27, { mn: 18, mx: 44, st: 1, u: 'px' })] },
  { id: 'shape', title: 'Cards & Shape', icon: 'shape', sub: 'Corners, glass blur, shadows and page width.', fields: [
    f('cardRadius', 'Card corner radius', 'range', 1.85, { mn: 0.5, mx: 3, st: 0.05, u: 'rem' }),
    f('cardBlur', 'Glass blur', 'range', 30, { mn: 0, mx: 40, st: 1, u: 'px' }),
    f('buttonRadius', 'Button corner radius', 'range', 1.05, { mn: 0.3, mx: 2, st: 0.05, u: 'rem' }),
    f('tileRadius', 'Home icon tile radius', 'range', 1.2, { mn: 0.5, mx: 2, st: 0.05, u: 'rem' }),
    f('cardShadow', 'Shadow strength', 'range', 1, { mn: 0, mx: 1.5, st: 0.05, u: 'x' }),
    f('pageWidth', 'Administrator page width', 'range', 960, { mn: 640, mx: 1200, st: 10, u: 'px' }),
    f('noAnim', 'Reduce animations', 'toggle', false)] },
  { id: 'login', title: 'Login Screen', icon: 'lock', sub: 'The look and wording of the login and register card.', fields: [
    tg('tilt3d', '3D tilt effect', 'Appearance'),
    f('logoShape', 'Logo shape', 'select', 'rounded', { g: 'Appearance', o: [['rounded', 'Rounded'], ['circle', 'Circle'], ['square', 'Square']] }),
    f('logoSize', 'Logo size', 'range', 86, { g: 'Appearance', mn: 60, mx: 140, st: 2, u: 'px' }),
    tg('showLang', 'Language buttons', 'Appearance'),
    f('loginWidth', 'Card width', 'range', 445, { g: 'Appearance', mn: 340, mx: 560, st: 5, u: 'px' }),
    f('clientPortal', 'Client portal label', 'text', '', { g: 'Wording', tr: 'clientPortal' }),
    f('loginTab', 'Login tab', 'text', '', { g: 'Wording', tr: 'loginTab' }),
    f('registerTab', 'Register tab', 'text', '', { g: 'Wording', tr: 'registerTab' }),
    f('loginBtn', 'Login button', 'text', '', { g: 'Wording', tr: 'loginBtn' }),
    f('registerBtn', 'Create profile button', 'text', '', { g: 'Wording', tr: 'registerBtn' }),
    f('enterPin', 'PIN label', 'text', '', { g: 'Wording', tr: 'enterPin' })] },
  { id: 'tiles', title: 'Home Icons', icon: 'grid', sub: 'Switch each Home icon on or off for all clients.', fields: TILES.map(function (x) { return tg('tile_' + x[0], x[1], 'Icons on Home'); }) },
  { id: 'widgets', title: 'Home & Navigation', icon: 'layout', sub: 'Bottom tabs, Home cards and the welcome experience.', fields: [
    tg('nav_prayers', 'Prayers tab', 'Bottom tabs'), tg('nav_quran', 'Quran tab', 'Bottom tabs'), tg('nav_qibla', 'Qibla tab', 'Bottom tabs'),
    tg('showHub', 'Daily Hub card', 'Home cards'), tg('showAnn', 'Announcements card', 'Home cards'), tg('showNotifBar', 'Notifications bar', 'Home cards'),
    f('ownerCard', 'Owner welcome card', 'select', 'daily', { g: 'Welcome', o: [['daily', 'Once a day'], ['always', 'Every login'], ['never', 'Never']] }),
    tg('tourOn', 'Guided tour for new clients', 'Welcome')] },
  { id: 'content', title: 'Content', icon: 'book', sub: 'Your own text. Empty keeps the built-in content. One item per line.', fields: [
    f('welcomeMsgs', 'Owner welcome messages', 'textarea', '', { rows: 6, h: 'One message per line. They rotate daily.' }),
    f('termsText', 'Terms and Conditions', 'textarea', '', { rows: 8, h: 'One clause per line as: Title | Text' }),
    f('hadithList', 'Hadith list', 'textarea', '', { rows: 6, h: 'One per line as: Text | Source' }),
    f('verseList', 'Verse of the day list', 'textarea', '', { rows: 4, h: 'One per line as surah:verse, for example 94:5' })] },
  { id: 'notify', title: 'Notification Rules', icon: 'bell', sub: 'Defaults for reminders. Users can still change their own.', fields: [
    tg('hourlyReminders', 'Hourly reminders', 'Hourly'),
    f('hourlyStart', 'First hour (0-23)', 'number', 4, { g: 'Hourly', mn: 0, mx: 23 }),
    f('hourlyEnd', 'Stop at hour (0-23)', 'number', 23, { g: 'Hourly', mn: 0, mx: 23 }),
    f('defaultRepeat', 'Reminder repeats', 'select', 3, { g: 'Reminders', n: 1, o: [[1, '1 time'], [2, '2 times'], [3, '3 times'], [4, '4 times'], [5, '5 times']] }),
    f('defaultSnooze', 'Snooze minutes', 'select', 10, { g: 'Reminders', n: 1, o: [[5, '5'], [10, '10'], [15, '15'], [20, '20'], [30, '30']] }),
    f('taskLeadMins', 'Task reminder lead time (min)', 'select', 10, { g: 'Reminders', n: 1, o: [[5, '5'], [10, '10'], [15, '15'], [20, '20'], [30, '30']] }),
    tg('forceGate', 'Ask users to allow notifications', 'Defaults'),
    tg('alwaysOn', 'Always-on prayer card', 'Defaults'),
    f('defaultTone', 'Reminder sound', 'select', 'chime', { g: 'Defaults', o: [['chime', 'Soft Chime'], ['bell', 'Temple Bell'], ['crystal', 'Crystal'], ['gentle', 'Gentle Wave'], ['minaret', 'Minaret Call']] })] },
  { id: 'accounts', title: 'Account Rules', icon: 'users', sub: 'Registration, terms, picture limits and the sign-up animation.', fields: [
    tg('registrationOpen', 'Registration open', 'Registration'),
    f('closedMessage', 'Message when closed', 'text', '', { g: 'Registration', ph: 'Registration is closed at the moment.' }),
    tg('requireTerms', 'Require Terms and Conditions', 'Registration'),
    f('clientAvatarKB', 'Client picture limit (KB)', 'number', 200, { g: 'Pictures', mn: 50, mx: 500 }),
    f('adminAvatarMB', 'Administrator picture limit (MB)', 'number', 2, { g: 'Pictures', mn: 1, mx: 5 }),
    f('ringSeconds', 'Account creation wait (seconds)', 'number', 22, { g: 'Pictures', mn: 5, mx: 40 })] },
  { id: 'maint', title: 'Maintenance Mode', icon: 'tool', sub: 'Show a full-screen notice to all clients. The administrator can always log in.', fields: [
    f('maintOn', 'Maintenance mode on', 'toggle', false),
    f('maintTitle', 'Title', 'text', '', { ph: 'We will be right back' }),
    f('maintMsg', 'Message', 'textarea', '', { rows: 4, ph: 'DADA NOOR is being updated. Please try again soon.' }),
    f('maintEta', 'Expected back', 'text', '', { ph: 'For example: 6:00 PM' })] },
  { id: 'updates', title: 'Updates & Versions', icon: 'refresh', sub: 'Publish settings, and push a reload to every client.', x: 'updates', fields: [
    f('updateMsg', 'Message shown with a pushed update', 'text', '', { ph: 'A new version is ready.' })] },
  { id: 'css', title: 'Custom CSS', icon: 'code', sub: 'Advanced. Your CSS is added to every page. Imports and external URLs are removed for safety.', fields: [
    f('customCss', 'CSS', 'textarea', '', { rows: 16, ph: '.dn-hero { border-radius: 2rem; }' })] }
];
EXTRA.forEach(function (p) { DN_SCHEMA.push(p); });
DN_SCHEMA.push(RELEASE);
PLAN.forEach(function (p) { DN_SCHEMA.push(p); });
PASSLOC.forEach(function (p) { DN_SCHEMA.push(p); });
export function dnDefaults() { const d = {}; DN_SCHEMA.forEach(function (p) { p.fields.forEach(function (x) { d[x.k] = x.d; }); }); return d; }
const D = dnDefaults();
export function buildCss(c) {
  const o = [], ok = function (v) { return /^#[0-9a-fA-F]{6}$/.test(v || ''); }, rgb = function (h) { const n = parseInt(h.slice(1), 16); return (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255); };
  const ch = function (k) { return c[k] !== undefined && c[k] !== D[k]; }, N = function (k) { return Number(c[k]); };
  const CARD = '.noor-glass-card,.admin-glass-card,.hero-glass-banner';
  if (ok(c.accent)) o.push(':root{--red:' + c.accent + '!important;--red-glow:rgba(' + rgb(c.accent) + ',.45)!important}');
  if (ok(c.clientAccent)) o.push('body.client-mode.dn-defacc{--red:' + c.clientAccent + '!important;--red-glow:rgba(' + rgb(c.clientAccent) + ',.45)!important}');
  if (ok(c.gold)) o.push(':root{--gold:' + c.gold + '!important;--gold-bright:' + c.gold + '!important}');
  if (ok(c.silver)) o.push(':root{--silver:' + c.silver + '!important}');
  if (ok(c.tint) && N('tintStrength') > 0) o.push('.ambient-bg::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 0%,rgba(' + rgb(c.tint) + ',' + (N('tintStrength') / 100) + '),transparent 65%)}');
  if (ch('fontScale')) o.push('html{font-size:calc(16px * var(--dn-scale,1) * ' + N('fontScale') + ')}');
  if (c.headingWeight) o.push('h1,h2,h3{font-weight:' + String(c.headingWeight).replace(/\D/g, '') + '!important}');
  if (ch('letterSpacing')) o.push('body{letter-spacing:' + N('letterSpacing') + 'em}');
  if (ch('cardRadius')) o.push(CARD + '{border-radius:' + N('cardRadius') + 'rem!important}');
  if (ch('cardBlur')) o.push(CARD + '{backdrop-filter:blur(' + N('cardBlur') + 'px) saturate(170%)!important;-webkit-backdrop-filter:blur(' + N('cardBlur') + 'px) saturate(170%)!important}');
  if (ch('buttonRadius')) o.push('.btn-electric,.btn-gold,.dn-b,.dn-nx-btn{border-radius:' + N('buttonRadius') + 'rem!important}');
  if (ch('tileRadius')) o.push('.dn-go{border-radius:' + N('tileRadius') + 'rem!important}');
  if (ch('cardShadow')) o.push('.noor-glass-card,.admin-glass-card{box-shadow:0 28px 65px rgba(8,8,8,' + (0.38 * N('cardShadow')) + '),inset 0 1px 0 rgba(255,255,255,.18)!important}');
  if (ch('pageWidth')) o.push('body:not(.client-mode) .shell{max-width:' + N('pageWidth') + 'px!important}');
  if (c.noAnim === true) o.push('*,*::before,*::after{animation:none!important;transition:none!important}');
  if (c.tilt3d === false) o.push('.login-wrap>.noor-glass-card,.login-wrap>.admin-glass-card{transform:none!important}');
  if (c.logoShape === 'circle') o.push('.logo-halo,.logo-halo img{border-radius:50%!important}');
  if (c.logoShape === 'square') o.push('.logo-halo,.logo-halo img{border-radius:.4rem!important}');
  if (ch('logoSize')) o.push('.logo-halo{width:' + N('logoSize') + 'px!important;height:' + N('logoSize') + 'px!important}');
  if (c.showLang === false) o.push('.login-wrap .lang-btn{display:none!important}');
  if (ch('loginWidth')) o.push('.login-wrap>div{max-width:' + N('loginWidth') + 'px!important}');
  TILES.forEach(function (x) { if (c['tile_' + x[0]] === false) o.push('.dn-tiles .dn-go[data-tab="' + x[0] + '"]{display:none!important}'); });
  ['prayers', 'quran', 'qibla'].forEach(function (k) { if (c['nav_' + k] === false) o.push('.nav-pill[data-tab="' + k + '"]{display:none!important}'); });
  if (c.showHub === false) o.push('#dn-hub{display:none!important}');
  if (c.showAnn === false) o.push('#dn-ann{display:none!important}');
  if (c.showNotifBar === false) o.push('#dn-nbar{display:none!important}');
  extraCss(c, o);
  let u = String(c.customCss || '').slice(0, 20000).replace(/@import[^;]*;?/gi, '').replace(/expression\s*\(/gi, '').replace(/<\/?style/gi, '').replace(/url\(\s*(['"]?)(?!data:)[^)]*\)/gi, 'none');
  if (u.trim()) o.push(u);
  return o.join('\n');
}
