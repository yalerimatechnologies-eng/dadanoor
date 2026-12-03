import { PLAN } from './schema4.js';
const SKIP = { platform: 1, ops: 1, commerce: 1 };
export const MULS = {
  pf_ramadan_zakat_al_fitr_calculator: ['People', 'Amount for each person'],
  pf_ramadan_fidyah_calculator: ['Days missed', 'Cost of one meal']
};
const ZAK = { pf_giving_advanced_zakat_calculator: 1 };
export function typeOf(k, l) {
  if (MULS[k]) return 'mul';
  if (ZAK[k]) return 'zakat';
  const s = String(l).toLowerCase();
  if (/countdown/.test(s)) return 'countdown';
  if (/notes|bookmarks|questions|requests|feedback|bug report|favourite|journal|board/.test(s)) return 'notes';
  if (/chart|report|calendar|comparison|review/.test(s)) return 'soon';
  if (/tracker|checklist|challenge|goal|packing list|lists|chores|pledge|\blog\b|streak/.test(s)) return 'checklist';
  return 'soon';
}
export const FT = [];
PLAN.forEach(function (p) {
  const g = p.id.slice(5);
  if (SKIP[g]) return;
  p.fields.forEach(function (f) { FT.push({ k: f.k, l: f.l, g: g, gt: p.title, type: typeOf(f.k, f.l) }); });
});
