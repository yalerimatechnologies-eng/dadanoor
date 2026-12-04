const f = (k, l, t, d, x) => Object.assign({ k: k, l: l, t: t, d: d }, x || {});
export const RELEASE = { id: 'releases', title: 'App Releases & Download', icon: 'download', x: 'releases', sub: 'Download page content, update policy and release list. Only the verified administrator can change these.', fields: [
  f('androidDownload', 'Android download enabled', 'toggle', true, { g: 'Download page' }),
  f('iosStatus', 'iPhone status', 'select', 'soon', { g: 'Download page', o: [['soon', 'Coming soon'], ['testflight', 'TestFlight'], ['store', 'App Store']] }),
  f('iosUrl', 'TestFlight or App Store link', 'text', '', { g: 'Download page', ph: 'https://...' }),
  f('dlBanner', 'Banner message', 'text', '', { g: 'Download page', ph: 'Optional notice at the top' }),
  f('dlIntro', 'Introduction text', 'textarea', '', { g: 'Download page', rows: 3, ph: 'Empty keeps the original' }),
  f('releaseNotes', 'Release notes shown on the page', 'textarea', '', { g: 'Download page', rows: 4 }),
  f('supportContact', 'Support email or phone', 'text', '', { g: 'Download page' }),
  f('dlGuideEn', 'Install steps (English, one per line)', 'textarea', '', { g: 'Download page', rows: 5, ph: 'Empty keeps the original' }),
  f('dlGuideHa', 'Install steps (Hausa, one per line)', 'textarea', '', { g: 'Download page', rows: 5, ph: 'Empty keeps the original' }),
  f('minAppVersion', 'Minimum supported app version', 'text', '', { g: 'Update policy', ph: 'For example 1.0.5' }),
  f('appUpdatePolicy', 'When the app is older than the minimum', 'select', 'optional', { g: 'Update policy', o: [['optional', 'Ask (can postpone)'], ['mandatory', 'Mandatory (blocks the app)']] }),
  f('appUpdateMsg', 'Update message', 'text', '', { g: 'Update policy', ph: 'A new version of DADA NOOR is available.' })
] };
