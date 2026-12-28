// Which planned features have a built-in screen. Everything else shows what you type in maintenance.
const K = {
  pf_ramadan_eid_countdown: ['hijri', 10, 1], pf_hajj_hajj_countdown: ['hijri', 12, 8],
  pf_adhkar_dua_library: ['dua', ''], pf_adhkar_post_prayer_adhkar_guide: ['dua', 'بعد السلام|بعد الصلاة'],
  pf_adhkar_morning_and_evening_adhkar_audio: ['dua', 'الصباح'], pf_hajj_hajj_and_umrah_duas: ['dua', 'الحج|العمرة|عرفة|الحجر|الصفا|المشعر|الجمار'],
  pf_family_duas_for_kids: ['dua', 'النوم|الطعام|الخلاء|المنزل'], pf_adhkar_share_dua_of_the_day: ['daydua'],
  pf_adhkar_tasbih_haptics: ['counter'], pf_community_mosque_finder: ['map', 'mosque'], pf_community_halal_places: ['map', 'halal food'],
  pf_quran_memorisation_tracker: ['surahs'], pf_quran_daily_reading_goals: ['khatm'], pf_quran_khatm_reminders: ['khatm'],
  pf_learning_quiz_of_the_day: ['quiz'], pf_learning_arabic_alphabet_trainer: ['alphabet'],
  pf_quran_audio_download_manager: ['go', 'quran', 'Open the Quran to save recitations'], pf_account_biometric_unlock: ['go', 'settings', 'Open Settings'],
  pf_account_pin_change_reminders: ['go', 'settings', 'Open Settings'], pf_account_data_export: ['export'], pf_account_delete_my_data: ['wipe']
};
const LIST = /notes|bookmarks|questions|requests|feedback|bug report|favourite|journal|tracker|checklist|challenge|goal|packing list|lists|chores|pledge|\blog\b|streak/i;
export function kindOf(k, label) {
  if (K[k]) return K[k];
  if (/zakat_calculator|zakat_al_fitr|fidyah/.test(k) || (LIST.test(label) && !/report|chart|board/i.test(label))) return null;
  return ['content'];
}
