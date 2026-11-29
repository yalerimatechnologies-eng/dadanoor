let deferred = null;
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

function bar(text, withButton) {
  if (standalone() || sessionStorage.getItem('dn_install_dismissed')) return;
  document.getElementById('dn-install-bar')?.remove();
  const d = document.createElement('div');
  d.id = 'dn-install-bar';
  d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:18px;background:linear-gradient(135deg,#0c0c0c,#2a0a12);border:1.5px solid #FF1744;box-shadow:0 12px 40px rgba(255,23,68,.4);color:#fff;font:600 13px system-ui,sans-serif;';
  d.innerHTML = '<img src="./public/dadanoor.png" style="width:38px;height:38px;border-radius:10px;object-fit:contain" onerror="this.style.display=\'none\'"><div style="flex:1;line-height:1.3">' + text + '</div>' +
    (withButton ? '<button id="dn-install-yes" style="background:#FF1744;color:#fff;border:0;border-radius:12px;padding:9px 14px;font-weight:800">Install</button>' : '') +
    '<button id="dn-install-no" style="background:transparent;color:#C0C0C0;border:0;font-size:20px;padding:4px 8px"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18"/><path d="M6 6l12 12"/></svg></button>';
  document.body.appendChild(d);
  document.getElementById('dn-install-no').onclick = () => { sessionStorage.setItem('dn_install_dismissed', '1'); d.remove(); };
  const yes = document.getElementById('dn-install-yes');
  if (yes) yes.onclick = async () => {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch {}
    deferred = null; d.remove();
  };
}

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferred = e;
  bar('Install <b>DADA NOOR</b> for Adhan alerts, offline use and faster opening.', true);
});

window.addEventListener('appinstalled', () => document.getElementById('dn-install-bar')?.remove());

window.addEventListener('load', () => {
  setTimeout(() => {
    if (standalone() || deferred) return;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    bar(ios
      ? 'Install: tap <b>Share</b>, then <b>Add to Home Screen</b>.'
      : 'Install: open the browser menu ⋮, then tap <b>Install app</b> or <b>Add to Home screen</b>.', false);
  }, 4000);
});
