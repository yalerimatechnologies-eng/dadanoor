export function icon(name, size = 18) {
  const paths = {
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    crown: '<path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    bellOff: '<path d="M13.73 21a2 2 0 0 1-3.46 0"/><path d="M18.63 13A17.89 17.89 0 0 1 18 8"/><path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"/><line x1="1" y1="1" x2="23" y2="23"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9"/>'
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;flex-shrink:0;">${paths[name] || paths.shield}</svg>`;
}

export const translations = {
  en: {
    brand: "DADA NOOR", brandAr: "دادا نور", tagline: "Your Daily Light of Worship.",
    clientPortal: "Client Portal", adminPortal: "Super Admin Portal",
    loginTab: "Client Sign In", registerTab: "Create Client Profile",
    adminLoginTitle: "Super Administrator Command Access",
    selectProfile: "Select Client Profile", fullName: "Full Name", email: "Email Address",
    enterPin: "4-Digit Security PIN", loginBtn: "Authenticate & Enter",
    registerBtn: "Create Client Profile & Enter", adminLoginBtn: "Unlock Super Admin Sanctuary",
    poweredBy: "Powered by Yalerima Technologies Limited", website: "www.yalerima.com.ng",
    nextPrayer: "Next Prayer", fajr: "Fajr", sunrise: "Sunrise", dhuhr: "Dhuhr", asr: "Asr", maghrib: "Maghrib", isha: "Isha",
    duha: "Duha", tahajjud: "Tahajjud", witr: "Witr",
    tabPrayers: "Prayers & Alarms", tabWorship: "Fasting & Adhkar", tabSound: "Sound Studio", tabSettings: "Location & DB",
    lock: "Sign Out"
  },
  ar: {
    brand: "دادا نور", brandAr: "DADA NOOR", tagline: "نور عبادتك اليومي",
    clientPortal: "بوابة المستخدم", adminPortal: "بوابة المشرف العام",
    loginTab: "دخول المستخدم", registerTab: "إنشاء حساب مستخدم",
    adminLoginTitle: "بوابة المشرف الأعلى للنظام",
    selectProfile: "اختر حساب المستخدم", fullName: "الاسم الكامل", email: "البريد الإلكتروني",
    enterPin: "رمز الحماية (4 أرقام)", loginBtn: "تأكيد الدخول",
    registerBtn: "إنشاء الحساب والدخول", adminLoginBtn: "دخول لوحة المشرف العام",
    poweredBy: "بدعم وتطوير شركة ياليريما للتكنولوجيا المحدودة", website: "www.yalerima.com.ng",
    nextPrayer: "الصلاة القادمة", fajr: "الفجر", sunrise: "الشروق", dhuhr: "الظهر", asr: "العصر", maghrib: "المغرب", isha: "العشاء",
    duha: "الضحى", tahajjud: "التهجد", witr: "الوتر",
    tabPrayers: "المواقيت والمنبه", tabWorship: "الصيام والأذكار", tabSound: "استوديو الأذان", tabSettings: "الموقع وقاعدة البيانات",
    lock: "خروج"
  },
  ha: {
    brand: "DADA NOOR", brandAr: "دادا نور", tagline: "Hasken Ibadarku na Yau da Kullum.",
    clientPortal: "Shafin Masu Ibada", adminPortal: "Shafin Babban Admin",
    loginTab: "Shiga Ciki", registerTab: "Bude Sabon Asusu",
    adminLoginTitle: "Shafin Babban Mai Kula (Super Admin)",
    selectProfile: "Zabi Asusun Ka", fullName: "Cikakken Suna", email: "Adireshin Imel",
    enterPin: "Lambar Sirri (PIN 4)", loginBtn: "Tantance Ka Shiga",
    registerBtn: "Bude Asusun Client", adminLoginBtn: "Shiga Shafin Super Admin",
    poweredBy: "Kamfanin Yalerima Technologies Limited Ne Ya Samar Da Shi", website: "www.yalerima.com.ng",
    nextPrayer: "Sallah Ta Gaba", fajr: "Asuba", sunrise: "Ketowar Rana", dhuhr: "Azahar", asr: "La'asar", maghrib: "Magariba", isha: "Isha'i",
    duha: "Walha", tahajjud: "Tahajjud", witr: "Wutiri",
    tabPrayers: "Sallah & Kararrawa", tabWorship: "Azumi & Azkar", tabSound: "Sautin Adhan", tabSettings: "Wuri & Database",
    lock: "Fita"
  }
};
