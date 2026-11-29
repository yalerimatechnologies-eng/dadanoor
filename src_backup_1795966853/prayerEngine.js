const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

const METHODS = {
  UmmAlQura: { fajrAngle: 18.5, ishaAngle: 0, ishaInterval: 90 },
  MWL: { fajrAngle: 18, ishaAngle: 17 },
  Egyptian: { fajrAngle: 19.5, ishaAngle: 17.5 },
  Karachi: { fajrAngle: 18, ishaAngle: 18 },
  ISNA: { fajrAngle: 15, ishaAngle: 15 }
};

function julianDay(year, month, day) {
  if (month <= 2) { year -= 1; month += 12; }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
}

function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = (357.529 + 0.98560028 * D) % 360;
  const q = (280.459 + 0.98564736 * D) % 360;
  const L = (q + 1.915 * Math.sin(g * D2R) + 0.020 * Math.sin(2 * g * D2R)) % 360;
  const e = 23.439 - 0.00000036 * D;
  const RA = Math.atan2(Math.cos(e * D2R) * Math.sin(L * D2R), Math.cos(L * D2R)) * R2D;
  const dec = Math.asin(Math.sin(e * D2R) * Math.sin(L * D2R)) * R2D;
  const EqT = (q / 15) - ((RA < 0 ? RA + 360 : RA) / 15);
  return { dec, EqT };
}

export function computePrayers(lat, lng, date = new Date(), method = 'UmmAlQura', asrMethod = 'Shafi', adj = {}) {
  const jd = julianDay(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const { dec, EqT } = sunPosition(jd);
  const tzOffset = -date.getTimezoneOffset() / 60;
  const noon = 12 + tzOffset - (lng / 15) - EqT;

  const sunAngleTime = (angle, isMorning = true) => {
    const sinAlt = Math.sin(-angle * D2R);
    const cosLat = Math.cos(lat * D2R);
    const cosDec = Math.cos(dec * D2R);
    const sinLat = Math.sin(lat * D2R);
    const sinDec = Math.sin(dec * D2R);
    const cosH = (sinAlt - (sinLat * sinDec)) / (cosLat * cosDec);
    if (cosH > 1 || cosH < -1) return null;
    const hourAngle = Math.acos(cosH) * R2D / 15;
    return isMorning ? noon - hourAngle : noon + hourAngle;
  };

  const asrFactor = asrMethod === 'Hanafi' ? 2 : 1;
  const asrAngle = -Math.atan(1 / (asrFactor + Math.tan(Math.abs(lat - dec) * D2R))) * R2D;
  const cfg = METHODS[method] || METHODS.UmmAlQura;

  const fajrH = sunAngleTime(cfg.fajrAngle, true) || (noon - 1.5);
  const sunriseH = sunAngleTime(0.833, true) || (noon - 1);
  const dhuhrH = noon + (1 / 60);
  const asrH = sunAngleTime(asrAngle, false) || (noon + 3);
  const maghribH = sunAngleTime(0.833, false) || (noon + 6);
  const ishaH = cfg.ishaInterval ? maghribH + (cfg.ishaInterval / 60) : (sunAngleTime(cfg.ishaAngle, false) || (noon + 7.5));

  const toDate = (h, mOffset = 0) => {
    const totalMinutes = Math.round(h * 60) + mOffset;
    const d = new Date(date);
    d.setHours(Math.floor(totalMinutes / 60), totalMinutes % 60, 0, 0);
    return d;
  };

  const fajr = toDate(fajrH, adj.fajr || 0);
  const sunrise = toDate(sunriseH, adj.sunrise || 0);
  const dhuhr = toDate(dhuhrH, adj.dhuhr || 0);
  const asr = toDate(asrH, adj.asr || 0);
  const maghrib = toDate(maghribH, adj.maghrib || 0);
  const isha = toDate(ishaH, adj.isha || 0);
  const duha = new Date(sunrise.getTime() + 20 * 60000);
  const tahajjud = new Date(fajr.getTime() - 90 * 60000);

  const list = [
    { key: 'fajr', time: fajr },
    { key: 'sunrise', time: sunrise },
    { key: 'dhuhr', time: dhuhr },
    { key: 'asr', time: asr },
    { key: 'maghrib', time: maghrib },
    { key: 'isha', time: isha }
  ];

  const now = date.getTime();
  const next = list.find(p => p.time.getTime() > now) || { key: 'fajr', time: new Date(fajr.getTime() + 86400000) };

  return { fajr, sunrise, dhuhr, asr, maghrib, isha, duha, tahajjud, nextPrayer: next.key, nextPrayerTime: next.time, list };
}

export function formatHijri(date = new Date(), offsetDays = 0, lang = 'en') {
  const d = new Date(date.getTime() + offsetDays * 86400000);
  const locale = lang === 'ar' ? 'ar-SA' : (lang === 'ha' ? 'ha-NG' : 'en-US');
  try {
    return new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura`, {
      day: 'numeric', month: 'long', year: 'numeric'
    }).format(d);
  } catch {
    return new Intl.DateTimeFormat('en-u-ca-islamic', {
      day: 'numeric', month: 'long', year: 'numeric'
    }).format(d);
  }
}
