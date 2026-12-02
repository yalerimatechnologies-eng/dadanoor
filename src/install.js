let deferred = null, done = false;
const ADMIN = !!window.__DN_ADMIN_ONLY;
const standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: minimal-ui)').matches || navigator.standalone === true; } catch (e) { return false; } };

function guide() {
  document.getElementById('dn-ig')?.remove();
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const d = document.createElement('div');
  d.id = 'dn-ig';
  d.style.cssText = 'position:fixed;inset:0;z-index:100050;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(5,5,8,.8);backdrop-filter:blur(8px);';
  d.innerHTML = '<div style="width:100%;max-width:360px;text-align:center;padding:24px 20px;border-radius:28px;color:#fff;font-family:system-ui,sans-serif;background:rgba(14,16,28,.97);border:1px solid rgba(255,255,255,.3);"><img src="./public/icon-round-192.png" alt="" style="width:76px;height:76px;border-radius:50%;margin-bottom:10px"><div style="font-size:1.1rem;font-weight:900;">Install ' + (ADMIN ? 'DADA NOOR Admin' : 'DADA NOOR') + '</div><div style="font-size:.86rem;line-height:1.65;color:#c9ccd6;margin:.6rem 0 1rem;">' +
    (ios ? 'Tap the <b>Share</b> button, then choose <b>Add to Home Screen</b>.' : 'Open the browser menu (three dots), then tap <b>Install app</b> or <b>Add to Home screen</b>.') +
    '</div><button style="width:100%;padding:13px;border:0;border-radius:14px;background:#FF1744;color:#fff;font-weight:900;cursor:pointer;">Got it</button></div>';
  d.onclick = (e) => { if (e.target === d || e.target.tagName === 'BUTTON') d.remove(); };
  document.body.appendChild(d);
}
async function click() {
  if (!deferred) { guide(); return; }
  try { deferred.prompt(); await deferred.userChoice; } catch (e) {}
  deferred = null;
}
function ensure() {
  const old = document.getElementById('dn-install-bar');
  if ((window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) || standalone() || done || !document.body) { if (old) old.remove(); document.documentElement.classList.remove('dn-has-ib'); return; }
  if (old) return;
  if (!document.getElementById('dn-ib-css')) { const s = document.createElement('style'); s.id = 'dn-ib-css'; s.textContent = 'html.dn-has-ib body{padding-bottom:86px}'; document.head.appendChild(s); }
  document.documentElement.classList.add('dn-has-ib');
  const d = document.createElement('div');
  d.id = 'dn-install-bar';
  d.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;z-index:99990;display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:26px;color:#fff;font:600 13px system-ui,sans-serif;background:linear-gradient(145deg,rgba(255,255,255,.14),rgba(255,255,255,.04)),rgba(12,14,24,.94);border:1px solid rgba(255,255,255,.3);box-shadow:0 14px 40px rgba(0,0,0,.5);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);';
  d.innerHTML = '<img src="./public/icon-round-192.png" alt="" style="width:42px;height:42px;border-radius:50%;flex-shrink:0"><div style="flex:1;line-height:1.3;min-width:0"><b style="display:block;font-size:13px">' + (ADMIN ? 'Install DADA NOOR Admin' : 'Install DADA NOOR') + '</b><span style="font-size:11px;color:#c9ccd6">Faster, works offline, Adhan alerts</span></div><button style="flex-shrink:0;background:linear-gradient(135deg,#FF1744,#C4002B);color:#fff;border:0;border-radius:18px;padding:11px 18px;font-weight:900;font-size:13px;cursor:pointer;">Install</button>';
  d.querySelector('button').onclick = click;
  document.body.appendChild(d);
}
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; ensure(); });
window.addEventListener('appinstalled', () => { done = true; deferred = null; ensure(); });
setInterval(ensure, 2500);
window.addEventListener('load', ensure);
document.addEventListener('DOMContentLoaded', ensure);
