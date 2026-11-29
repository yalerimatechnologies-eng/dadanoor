let logo = null, tried = false;
function loadLogo() {
  return new Promise(res => {
    if (logo || tried) return res(logo);
    tried = true;
    const i = new Image();
    const to = setTimeout(() => res(null), 900);
    i.onload = () => { clearTimeout(to); logo = i; res(i); };
    i.onerror = () => { clearTimeout(to); res(null); };
    i.src = './public/dadanoor.png';
  });
}
function wrap(ctx, text, maxW) {
  const words = String(text).split(' '), out = []; let line = '';
  words.forEach(w => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
  if (line) out.push(line);
  return out;
}
window.__dnCard = async function (title, body, kind) {
  try {
    const W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const pal = kind === 'prayer' ? ['#3a0714', '#0a0a0d', '#FF1744'] : kind === 'reminder' ? ['#2b1f05', '#0a0a0d', '#FFD700'] : ['#0e1320', '#1c0b12', '#FF1744'];
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const rg = c.createRadialGradient(W * 0.9, 0, 10, W * 0.9, 0, 520); rg.addColorStop(0, pal[2] + '66'); rg.addColorStop(1, 'transparent');
    c.fillStyle = rg; c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = 0.07; c.strokeStyle = '#fff'; c.lineWidth = 2;
    for (let k = 0; k < 3; k++) { c.beginPath(); for (let a = 0; a < 16; a++) { const r = a % 2 ? 90 + k * 40 : 160 + k * 40, ang = a * Math.PI / 8; c.lineTo(860 + Math.cos(ang) * r, 300 + Math.sin(ang) * r); } c.closePath(); c.stroke(); }
    c.restore();
    c.strokeStyle = '#D4AF37'; c.lineWidth = 5; c.strokeRect(12, 12, W - 24, H - 24);
    c.strokeStyle = 'rgba(212,175,55,.35)'; c.lineWidth = 1.5; c.strokeRect(24, 24, W - 48, H - 48);
    const im = await loadLogo();
    if (im) { c.save(); c.beginPath(); c.arc(92, 90, 44, 0, 7); c.clip(); c.drawImage(im, 48, 46, 88, 88); c.restore(); c.strokeStyle = '#D4AF37'; c.lineWidth = 3; c.beginPath(); c.arc(92, 90, 44, 0, 7); c.stroke(); }
    const x0 = im ? 156 : 56;
    c.fillStyle = '#FFD700'; c.font = '800 36px sans-serif'; c.fillText('DADA NOOR', x0, 86);
    c.fillStyle = '#c9c9c9'; c.font = '500 21px sans-serif'; c.fillText('Islamic prayer companion', x0, 118);
    let tt = String(title || '').replace(/^DADA NOOR\s*\|\s*/, '');
    let fs = 54; c.fillStyle = '#fff';
    do { c.font = '900 ' + fs + 'px sans-serif'; fs -= 2; } while (c.measureText(tt).width > W - 112 && fs > 28);
    c.fillText(tt, 56, 206);
    const lines = []; String(body || '').split('\n').forEach(l => { if (l.trim()) lines.push(l.trim()); });
    c.font = '500 26px sans-serif'; let y = 262, used = 0;
    for (const l of lines) {
      const bullet = l.startsWith('- ');
      const txt = bullet ? l.slice(2) : l;
      const parts = wrap(c, txt, W - (bullet ? 140 : 112));
      for (const p of parts) {
        if (used >= 6) break;
        if (bullet) { c.fillStyle = '#FFD700'; c.beginPath(); c.arc(70, y - 8, 5, 0, 7); c.fill(); }
        c.fillStyle = bullet ? '#f2f2f2' : '#cfcfcf'; c.fillText(p, bullet ? 92 : 56, y); y += 38; used++;
      }
    }
    c.fillStyle = 'rgba(212,175,55,.6)'; c.fillRect(56, H - 70, W - 112, 2);
    c.fillStyle = '#d9c88a'; c.font = 'italic 500 22px sans-serif'; c.fillText('May Allah accept your worship', 56, H - 36);
    c.textAlign = 'right'; c.fillText(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }), W - 56, H - 36);
    return cv.toDataURL('image/jpeg', 0.86);
  } catch { return null; }
};
