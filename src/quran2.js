import { ico } from './icons2.js';
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const QFONTS = {
  amiri: ["'Amiri Quran','Scheherazade New','Noto Naskh Arabic','Traditional Arabic',serif", 'Amiri'],
  sch: ["'Scheherazade New','Amiri Quran','Noto Naskh Arabic',serif", 'Scheherazade'],
  naskh: ["'Noto Naskh Arabic','Amiri Quran','Traditional Arabic',serif", 'Naskh']
};
export const RECITERS = [['ar.alafasy', 'Mishary Alafasy'], ['ar.abdulbasitmurattal', 'Abdul Basit'], ['ar.husary', 'Mahmoud Al-Husary'], ['ar.minshawi', 'Al-Minshawi'], ['ar.abdurrahmaansudais', 'Abdurrahman As-Sudais'], ['ar.saoodshuraym', 'Saud Ash-Shuraim'], ['ar.mahermuaiqly', 'Maher Al-Muaiqly']];
const PAPER = {
  cream: { bg: 'linear-gradient(135deg,#fbf3dc 0%,#f1e2b8 100%)', ink: '#2a1c0c', edge: '#b88a2c', mark: '#9a6b12' },
  white: { bg: 'linear-gradient(135deg,#ffffff,#f3f3ee)', ink: '#1a1a1a', edge: '#9aa0a6', mark: '#7a6a2a' },
  night: { bg: 'linear-gradient(135deg,#171a22,#0e1016)', ink: '#efe6cf', edge: '#8a6d2a', mark: '#e0b84a' }
};
const B = 'padding:0.6rem 0.7rem;border:1px solid rgba(192,192,192,0.4);border-radius:0.8rem;background:rgba(255,255,255,0.08);color:#fff;font-weight:800;font-size:0.74rem;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:0.35rem;';
const R = B.replace('border:1px solid rgba(192,192,192,0.4)', 'border:none').replace('rgba(255,255,255,0.08)', 'var(--red)');

export function renderPaper(Q, pr) {
  const s = Q.surah, pk = PAPER[pr.paperTone] || PAPER.cream, qf = (QFONTS[pr.qfont] || QFONTS.amiri)[0], fs = pr.fontSize || 30;
  const chips = (attr, obj, cur, f) => Object.entries(obj).map(([k, v]) => '<button ' + attr + '="' + k + '" style="' + (cur === k ? R : B) + '">' + f(k, v) + '</button>').join('');
  const verses = s.ayahs.map((a, i) => '<span class="dn-vs" data-q-ayah="' + i + '" data-q-play="' + i + '">' + esc(a.ar) + ' <span class="dn-end">&#1757;' + AR(a.n) + '</span></span> ').join('');
  const tr = s.ayahs.map(a => '<div style="padding:.55rem 0;border-bottom:1px solid rgba(192,192,192,0.18);font-size:.82rem;line-height:1.65;"><b style="color:var(--gold-bright);">' + a.n + '.</b> ' + esc(a.en) + '</div>').join('');
  return '<div style="display:flex;flex-direction:column;gap:1.1rem;">' +
    '<div class="noor-glass-card"><div style="display:grid;grid-template-columns:auto 1fr auto;gap:.5rem;align-items:center;margin-bottom:.7rem;">' +
    '<button data-q-back style="' + B + '">' + ico('chevL', 15) + ' Surahs</button><div style="text-align:center;font-weight:900;font-size:.9rem;">' + esc(s.en) + '</div>' +
    '<button data-q-view="cards" style="' + B + '">Cards</button></div>' +
    '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:.4rem;margin-bottom:.6rem;">' +
    '<button data-q-font="-3" style="' + B + '">' + ico('minus', 13) + ' A</button><button data-q-font="3" style="' + B + '">' + ico('plus', 13) + ' A</button>' +
    '<button data-q-tr style="' + (pr.tr ? R : B) + '">Trans.</button><button id="q-listen" style="' + B + '">' + ico('play', 13) + ' Listen</button><button id="q-stop" style="' + B + '">' + ico('stop', 13) + ' Stop</button></div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem;margin-bottom:.5rem;">' + chips('data-q-paper', PAPER, pr.paperTone || 'cream', (k) => k.charAt(0).toUpperCase() + k.slice(1)) + '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem;margin-bottom:.5rem;">' + chips('data-q-qfont', QFONTS, pr.qfont || 'amiri', (k, v) => v[1]) + '</div>' +
    '<select id="q-reciter" style="width:100%;padding:.65rem .8rem;border-radius:.8rem;background:#111;color:#fff;border:1px solid rgba(192,192,192,0.4);font-size:.8rem;">' + RECITERS.map(([id, n]) => '<option value="' + id + '"' + ((pr.reciter || 'ar.alafasy') === id ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>' +
    '<div id="q-status" style="font-size:.7rem;color:var(--silver);margin-top:.5rem;">Tap any verse to hear it. Recitation needs internet; reading works offline.</div></div>' +
    '<div class="dn-mushaf" style="background:' + pk.bg + ';--pe:' + pk.edge + ';--pm:' + pk.mark + ';--pk:' + pk.ink + ';"><div class="dn-mushaf-in">' +
    '<div class="dn-banner"><div style="font-family:' + qf + ';font-size:1.9rem;line-height:1.5;">' + esc(s.ar) + '</div><div style="font-size:.72rem;opacity:.85;">' + esc(s.en) + ' - ' + esc(s.tr) + '</div><div style="font-size:.66rem;opacity:.7;">' + s.count + ' ayahs - ' + esc(s.type) + '</div></div>' +
    (s.n !== 1 && s.n !== 9 ? '<div dir="rtl" style="text-align:center;font-family:' + qf + ';font-size:' + Math.round(fs * 1.05) + 'px;color:' + pk.mark + ';margin:.2rem 0 .9rem;">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : '') +
    '<div class="q-ar" dir="rtl" style="font-family:' + qf + ';font-size:' + fs + 'px;line-height:2.45;text-align:justify;text-align-last:center;color:' + pk.ink + ';">' + verses + '</div>' +
    '<div style="text-align:center;margin-top:1.2rem;color:' + pk.mark + ';font-size:.8rem;letter-spacing:3px;">&#10022; ' + s.n + ' &#10022;</div></div></div>' +
    '<div class="noor-glass-card q-tr" style="' + (pr.tr ? '' : 'display:none;') + '"><h3 style="font-size:.9rem;font-weight:900;margin-bottom:.4rem;">Translation (Sahih International)</h3>' + tr + '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.5rem;"><button data-q-step="-1" style="' + B + '"' + (s.n <= 1 ? ' disabled' : '') + '>' + ico('chevL', 15) + ' Previous</button><button data-q-step="1" style="' + B + '"' + (s.n >= 114 ? ' disabled' : '') + '>Next ' + ico('chevR', 15) + '</button></div></div>';
}
