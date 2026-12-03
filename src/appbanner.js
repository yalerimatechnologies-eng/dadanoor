(function () {
  const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  const ua = navigator.userAgent, android = /android/i.test(ua), ios = /iphone|ipad|ipod/i.test(ua);
  if (native || window.__DN_ADMIN_ONLY || !(android || ios)) return;
  try { if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return; } catch (e) {}
  if (/download/.test(location.pathname)) return;
  let until = 0; try { until = Number(localStorage.getItem('dn_appbn_until')) || 0; } catch (e) {}
  if (Date.now() < until) return;
  function show() {
    if (document.getElementById('dn-appbn') || !document.body) return;
    if (window.__DNC && window.__DNC.androidDownload === false && android) return;
    const d = document.createElement('div');
    d.id = 'dn-appbn';
    d.style.cssText = 'position:fixed;left:10px;right:10px;top:10px;z-index:99980;display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:26px;color:#fff;font:600 13px system-ui,sans-serif;background:linear-gradient(145deg,rgba(255,255,255,.16),rgba(255,255,255,.04)),rgba(12,14,24,.95);border:1px solid rgba(255,255,255,.3);box-shadow:0 14px 40px rgba(0,0,0,.5);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);';
    d.innerHTML = '<img src="./public/icon-round-192.png" alt="" style="width:44px;height:44px;border-radius:50%;flex-shrink:0"><div style="flex:1;min-width:0;line-height:1.3"><b style="display:block;font-size:13px">Get the DADA NOOR app</b><span style="font-size:11px;color:#c9ccd6">Reliable Adhan and prayer reminders</span></div><a href="./download.html" style="flex-shrink:0;background:linear-gradient(135deg,#FF1744,#C4002B);color:#fff;border-radius:18px;padding:11px 14px;font-weight:900;font-size:12px;text-decoration:none">Download Dada Noor App</a><button aria-label="Close" style="flex-shrink:0;background:none;border:0;color:#c9ccd6;font-size:22px;line-height:1;cursor:pointer;padding:0 2px">&times;</button>';
    d.querySelector('button').onclick = function () { try { localStorage.setItem('dn_appbn_until', String(Date.now() + 14 * 864e5)); } catch (e) {} d.remove(); };
    document.body.appendChild(d);
  }
  setTimeout(show, 3500);
})();
