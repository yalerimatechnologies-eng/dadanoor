import { kindOf } from './fxkinds.js';
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const SETS = [
  ['worship', 'Worship and Prayer', 'clock', 'Prayer features clients are likely to ask for.', ['Missed prayer tracker', 'Sunnah prayers reminder', 'Prayer streak badges', 'Jumuah checklist', 'Taraweeh tracker', 'Tahajjud challenge', 'Congregation prayer log', 'Prayer time home widget', 'Eid prayer times', 'Travel (Qasr) mode']],
  ['quran', 'Quran Plus', 'book', 'Reading and study tools.', ['Memorisation tracker', 'Tafsir reader', 'Word-by-word translation', 'Bookmarks and notes', 'Audio download manager', 'Daily reading goals', 'Tajweed colour mode', 'Khatm reminders', 'Hausa translation', 'Share verse as image']],
  ['adhkar', 'Adhkar and Dua', 'heart', 'Remembrance content.', ['Dua library', 'Morning and evening adhkar audio', 'Dhikr home widget', 'Daily dua notification', 'Favourite duas', 'Share dua of the day', 'Post-prayer adhkar guide', 'Ruqyah collection', 'Custom dhikr lists', 'Tasbih haptics']],
  ['ramadan', 'Ramadan and Fasting', 'clock', 'Seasonal tools.', ['Ramadan timetable', 'Suhoor and iftar alarms', 'Fasting analytics', 'Zakat al-fitr calculator', 'Laylatul Qadr reminders', 'Ramadan sadaqah tracker', 'Qiyam tracker', 'Ramadan challenges', 'Fidyah calculator', 'Eid countdown']],
  ['hajj', 'Hajj and Umrah', 'list', 'Pilgrim support.', ['Hajj step guide', 'Umrah step guide', 'Pilgrim checklist', 'Hajj and Umrah duas', 'Hajj countdown', 'Packing list', 'Ihram reminders', 'Arafah day mode', 'Pilgrim notes', 'Health tips']],
  ['learning', 'Learning', 'book', 'Education content.', ['Islamic courses', 'Hausa lessons', 'Kids learning corner', 'Quiz of the day', 'Arabic alphabet trainer', 'Seerah timeline', 'Names of Allah', 'Names of the Prophet', 'Islamic history', 'Lecture audio library']],
  ['community', 'Community', 'users', 'Local and social features.', ['Mosque finder', 'Halal places', 'Community events', 'Prayer partner reminders', 'Study circles', 'Local announcements', 'Imam questions', 'Sadaqah requests', 'Volunteering board', 'Family groups']],
  ['giving', 'Giving', 'heart', 'Charity tools.', ['Advanced zakat calculator', 'Sadaqah jariyah log', 'Donation campaigns', 'Waqf information', 'Charity receipts', 'Monthly giving goal', 'Giving reminders', 'Zakat due date reminder', 'Pledge tracker', 'Impact reports']],
  ['family', 'Family and Kids', 'users', 'Household use.', ['Family accounts', 'Kids profile mode', 'Parental controls', 'Family prayer leaderboard', 'Kids rewards', 'Worship chores', 'Family reminders', 'Shared goals', 'Bedtime stories', 'Duas for kids']],
  ['personal', 'Personalisation', 'palette', 'Look and sound options.', ['Extra themes', 'Custom Adhan upload', 'Muezzin voice packs', 'Widget layouts', 'Language packs', 'Font packs', 'Home screen shortcuts', 'Scheduled dark mode', 'Icon packs', 'Profile badges']],
  ['notify', 'Reminders and Notifications', 'bell', 'Smarter alerts.', ['Smart quiet hours', 'Reminder escalation', 'Location-based reminders', 'Snooze policies', 'Reminder templates', 'Weekly digest', 'Reminder analytics', 'Silent mode during prayer', 'Wear OS notifications', 'Notification grouping']],
  ['account', 'Accounts and Security', 'lock', 'Protection and privacy.', ['Biometric unlock', 'PIN change reminders', 'Two-device sync', 'Email account recovery', 'Login alerts', 'Data export', 'Delete my data', 'Session manager', 'Privacy dashboard', 'Backup and restore']],
  ['commerce', 'Plans and Payments', 'tool', 'Money features. Needs a payment provider and legal review.', ['Premium plan', 'Free trial', 'In-app donations', 'Gift subscriptions', 'Coupons', 'Payment methods', 'Invoices', 'Referral rewards', 'Islamic book store', 'Merchant listings']],
  ['reports', 'Reports and Insights', 'list', 'Progress reporting.', ['Weekly worship report email', 'Goal progress charts', 'Year in review', 'Streak calendar', 'Month comparison', 'Printable certificates', 'Share report card', 'Admin cohort reports', 'Retention dashboard', 'CSV export']],
  ['platform', 'Platform and Distribution', 'download', 'App delivery.', ['iPhone app', 'Google Play listing', 'In-app update prompts', 'Staged rollout', 'Crash reporting', 'Offline pack manager', 'Low-data mode', 'Home screen widgets', 'Wear OS app', 'Tablet layout']],
  ['ops', 'Operations and Support', 'shield', 'Running the service.', ['Help centre', 'Contact support form', 'Feedback and ratings', 'Bug report with logs', 'Status page', 'Announcement templates', 'Scheduled announcements', 'Sub-administrator roles', 'Content moderation', 'Maintenance window calendar']]
];
export const PLAN = SETS.map(function (s) {
  return { id: 'plan_' + s[0], title: s[1], icon: s[2], sub: s[3] + ' Switch on to show it to clients under Home > More features. Where there is a content box, type what clients should see; while it is empty they see Coming soon.',
    fields: s[4].reduce(function (out, l) {
      var k = 'pf_' + s[0] + '_' + slug(l), kind = kindOf(k, l);
      out.push({ k: k, l: l, t: 'toggle', d: false, g: 'Planned' });
      if (kind && kind[0] === 'content') out.push({ k: k.replace(/^pf_/, 'pc_'), l: l + ': content (one per line: Title | text or https link)', t: 'textarea', d: '', g: 'Planned' });
      return out;
    }, []) };
});
