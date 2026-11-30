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
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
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
    const acc = kind === 'prayer' ? '#FF1744' : kind === 'reminder' ? '#FFD700' : '#2e9bff';
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0b0d18'); g.addColorStop(1, '#1b0b17');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    [[170, 120, 230, acc], [860, 410, 260, '#7c4dff'], [880, 70, 150, '#12b8a6']].forEach(([x, y, r, col]) => {
      const o = c.createRadialGradient(x, y, 0, x, y, r); o.addColorStop(0, col + 'aa'); o.addColorStop(1, col + '00');
      c.fillStyle = o; c.fillRect(0, 0, W, H);
    });
    c.save(); rr(c, 28, 28, W - 56, H - 56, 96); c.clip();
    const gl = c.createLinearGradient(0, 28, 0, H - 28); gl.addColorStop(0, 'rgba(255,255,255,.22)'); gl.addColorStop(1, 'rgba(255,255,255,.06)');
    c.fillStyle = gl; c.fillRect(0, 0, W, H);
    const sh = c.createLinearGradient(0, 28, W, 200); sh.addColorStop(0, 'rgba(255,255,255,.25)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sh; c.fillRect(28, 28, W - 56, 150);
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2.5; rr(c, 28, 28, W - 56, H - 56, 96); c.stroke();
    const im = await loadLogo();
    if (im) { c.save(); c.beginPath(); c.arc(112, 112, 42, 0, 7); c.clip(); c.drawImage(im, 70, 70, 84, 84); c.restore(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(112, 112, 42, 0, 7); c.stroke(); }
    const x0 = im ? 176 : 76;
    c.fillStyle = '#fff'; c.font = '800 34px sans-serif'; c.fillText('DADA NOOR', x0, 108);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.font = '500 21px sans-serif'; c.fillText('Prayer companion', x0, 138);
    c.fillStyle = acc; c.beginPath(); c.arc(W - 90, 100, 10, 0, 7); c.fill();
    let tt = String(title || '').replace(/^DADA NOOR\s*\|\s*/, ''), fs = 54;
    c.fillStyle = '#fff';
    do { c.font = '900 ' + fs + 'px sans-serif'; fs -= 2; } while (c.measureText(tt).width > W - 152 && fs > 28);
    c.fillText(tt, 76, 224);
    const lines = []; String(body || '').split('\n').forEach(l => { if (l.trim()) lines.push(l.trim()); });
    c.font = '500 26px sans-serif'; let y = 276, used = 0;
    for (const l of lines) {
      const b = l.startsWith('- '), txt = b ? l.slice(2) : l;
      for (const p of wrap(c, txt, W - (b ? 190 : 152))) {
        if (used >= 5) break;
        if (b) { c.fillStyle = acc; c.beginPath(); c.arc(90, y - 8, 5, 0, 7); c.fill(); }
        c.fillStyle = b ? '#fff' : 'rgba(255,255,255,.78)'; c.fillText(p, b ? 110 : 76, y); y += 38; used++;
      }
    }
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(76, H - 92, W - 152, 2);
    c.fillStyle = 'rgba(255,255,255,.75)'; c.font = 'italic 500 22px sans-serif'; c.fillText('May Allah accept your worship', 76, H - 54);
    c.textAlign = 'right'; c.fillText(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }), W - 76, H - 54);
    return cv.toDataURL('image/jpeg', 0.88);
  } catch { return null; }
};
