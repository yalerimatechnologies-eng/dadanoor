const f = (k, l, t, d, x) => Object.assign({ k: k, l: l, t: t, d: d }, x || {});
export const PASSLOC = [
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
