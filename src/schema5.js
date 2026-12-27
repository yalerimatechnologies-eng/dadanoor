const f = (k, l, t, d, x) => Object.assign({ k: k, l: l, t: t, d: d }, x || {});
export const PASSLOC = [
{ id: 'daily', title: 'Daily Content and Qibla', icon: 'shield', sub: 'A new verse, hadith and dua each day. Your own verse or hadith list, if filled in, is used instead.', fields: [
{ k: 'dailyAuto', l: 'Automatic daily verse and hadith', t: 'toggle', d: true, g: 'Daily' },
{ k: 'autoSaveAudio', l: 'Save heard recitation automatically', t: 'toggle', d: true, g: 'Daily' },
{ k: 'hisnulAudio', l: 'Hisnul Muslim recitation', t: 'toggle', d: true, g: 'Daily' },
{ k: 'duaDaily', l: 'Show Dua of the day', t: 'toggle', d: true, g: 'Daily' },
{ k: 'qiblaVibrate', l: 'Vibrate when Qibla is found', t: 'toggle', d: true, g: 'Qibla' },
{ k: 'sunCheck', l: 'Show the sun check', t: 'toggle', d: true, g: 'Qibla' }
] },
{ id: 'fingerprint', title: 'Fingerprint Security', icon: 'shield', sub: 'Strict fingerprint unlock in the Android app. Strong sensors only, and a new fingerprint on the phone switches it off.', fields: [
{ k: 'lockOnExit', l: 'Lock as soon as the app is left', t: 'toggle', d: true, g: 'App lock' },
{ k: 'bioEnabled', l: 'Allow fingerprint unlock', t: 'toggle', d: true, g: 'Fingerprint' },
{ k: 'bioMaint', l: 'Fingerprint under maintenance (passcode only)', t: 'toggle', d: false, g: 'Fingerprint' },
{ k: 'bioTries', l: 'Failed scans before passcode is required', t: 'number', d: 3, g: 'Strictness', mn: 1, mx: 5 },
{ k: 'bioPassHours', l: 'Require the passcode again after (hours)', t: 'number', d: 24, g: 'Strictness', mn: 1, mx: 168 }
] },
{ id: 'dnfeatures', title: 'Quran, Qibla and Hisnul Muslim', icon: 'shield', sub: 'Switch features on or off, put one under maintenance, and set reader defaults.', fields: [
{ k: 'quranMaint', l: 'Quran under maintenance', t: 'toggle', d: false, g: 'Maintenance' },
{ k: 'qiblaMaint', l: 'Qibla under maintenance', t: 'toggle', d: false, g: 'Maintenance' },
{ k: 'hisnulMaint', l: 'Hisnul Muslim under maintenance', t: 'toggle', d: false, g: 'Maintenance' },
{ k: 'featureMaintMsg', l: 'Maintenance message', t: 'text', d: '', g: 'Maintenance', ph: 'This section is being improved. Please check back soon.' },
{ k: 'hisnulEnabled', l: 'Show Hisnul Muslim', t: 'toggle', d: true, g: 'Features' },
{ k: 'qiblaAuto', l: 'Automatic true north correction', t: 'toggle', d: true, g: 'Features' },
{ k: 'quranLayout', l: 'Default page layout', t: 'select', d: 'real', g: 'Quran defaults', o: [['real', 'Real Mushaf pages'], ['center', 'Centred'], ['verse', 'Verse by verse'], ['justify', 'Full width']] },
{ k: 'quranTheme', l: 'Default background', t: 'select', d: 'dark', g: 'Quran defaults', o: [['dark', 'Black'], ['dim', 'Slate'], ['light', 'Light']] }
] },
{ id: 'applock', title: 'App Passcode', icon: 'lock', sub: 'Rules for the on-screen passcode clients can set in Settings.', fields: [
f('passEnabled', 'Allow clients to use a passcode', 'toggle', true, { g: 'Passcode' }),
f('passMaxTries', 'Wrong tries before a short lock', 'number', 5, { g: 'Passcode', mn: 3, mx: 10 }),
f('passLockSecs', 'Lock time after too many tries (seconds)', 'number', 30, { g: 'Passcode', mn: 10, mx: 600 }),
f('passAwayMins', 'Ask for the passcode after the app was away (minutes, 0 = every time)', 'number', 60, { g: 'Passcode', mn: 0, mx: 600 })
,
f('passDefault', 'Offer passcode login as soon as a client signs in', 'toggle', true, { g: 'Passcode' }),
f('passSix', 'Allow 6-digit passcodes', 'toggle', true, { g: 'Passcode' }),
f('passIdleDays', 'Sign out after the app is unused for (days, 0 = never)', 'number', 7, { g: 'Sign out', mn: 0, mx: 90 }),
f('heroBell', 'Show the notification bell on the Home card', 'toggle', true, { g: 'Home card' })
] },
{ id: 'locrules', title: 'Location, Sahur & Iftar', icon: 'clock', sub: 'Location detection, permission set-up and fasting-time rules for every client.', fields: [
f('askSetup', 'Ask clients to allow location and notifications after sign-up', 'toggle', true, { g: 'Location' }),
f('autoLocate', 'Keep prayer times in step with the phone location', 'toggle', true, { g: 'Location' }),
f('locMinKm', 'Update the location after moving more than (km)', 'number', 20, { g: 'Location', mn: 1, mx: 200 }),
f('geoName', 'Look up the city name (free online service)', 'toggle', true, { g: 'Location' }),
f('ramadanMode', 'Ramadan fasting days', 'select', '', { g: 'Sahur and Iftar', o: [['', 'Automatic (Hijri calendar)'], ['on', 'Force Ramadan on'], ['off', 'Force Ramadan off']] }),
f('hijriAdjust', 'Hijri date correction for moon sighting (days, -2 to 2)', 'number', 0, { g: 'Sahur and Iftar', mn: -2, mx: 2 }),
f('sahurMins', 'Default Sahur reminder before Fajr (minutes)', 'select', 45, { g: 'Sahur and Iftar', n: 1, o: [[15, '15'], [30, '30'], [45, '45'], [60, '60'], [90, '90']] })
] }
];
