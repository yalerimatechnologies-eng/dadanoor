import { cloudCfg } from './cloud.js';
let sb = null, libP = null, ENR = null;
const LIB = new URL('../public/vendor/supabase.js', import.meta.url).href;
const LOGO = new URL('../public/icon-192.png', import.meta.url).href;
const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function loadLib() {
  if (window.supabase && window.supabase.createClient) return Promise.resolve();
  if (libP) return libP;
  libP = new Promise(function (res, rej) {
    const s = document.createElement('script'); s.src = LIB;
    s.onload = function () { (window.supabase && window.supabase.createClient) ? res() : rej(new Error('Auth library did not start')); };
    s.onerror = function () { libP = null; rej(new Error('Could not load the auth library. Check your internet.')); };
    document.head.appendChild(s);
  });
  return libP;
}
export async function client() {
  await loadLib();
  if (!sb) {
    const c = cloudCfg();
    try { if (/type=recovery/.test(location.hash)) sessionStorage.setItem('dn_recov', '1'); } catch (e) {}
    sb = window.supabase.createClient(c.url, c.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'dn-auth' } });
    sb.auth.onAuthStateChange(function (ev) { if (ev === 'PASSWORD_RECOVERY') { try { sessionStorage.setItem('dn_recov', '1'); } catch (e) {} } });
  }
  return sb;
}
export async function status(email) {
  const s = await client(), g = await s.auth.getSession(), session = g.data && g.data.session;
  if (!session) return { stage: 'signin' };
  if (email && String(session.user.email || '').toLowerCase() !== String(email).toLowerCase()) { await s.auth.signOut(); return { stage: 'signin', err: 'This account is not the administrator account.' }; }
  const f = await s.auth.mfa.listFactors(); if (f.error) throw f.error;
  const ver = (f.data && f.data.totp) || [];
  if (!ver.length) return { stage: 'enroll', session: session };
  const a = await s.auth.mfa.getAuthenticatorAssuranceLevel(); if (a.error) throw a.error;
  return { stage: a.data.currentLevel === 'aal2' ? 'ok' : 'challenge', factor: ver[0], session: session, factors: ver };
}
export async function resetFactors() { const s = await client(), l = await s.auth.mfa.listFactors(); const all = (l.data && l.data.all) || []; for (const x of all) { const r = await s.auth.mfa.unenroll({ factorId: x.id }); if (r.error) throw r.error; } ENR = null; }
export async function signOut(scope) { const s = await client(); await s.auth.signOut(scope ? { scope: scope } : undefined); ENR = null; }
export async function changePassword(pw) { const s = await client(); const r = await s.auth.updateUser({ password: pw }); if (r.error) throw r.error; }

function css() {
  if (document.getElementById('mfa-css')) return;
  const s = document.createElement('style'); s.id = 'mfa-css';
  s.textContent = '.mfa-c{width:100%;max-width:440px;margin:0 auto;padding:26px 22px;border-radius:34px;text-align:center;color:#fff;font-family:system-ui,-apple-system,sans-serif;background:linear-gradient(145deg,rgba(255,255,255,.16),rgba(255,255,255,.04)),rgba(14,16,28,.94);border:1px solid rgba(255,255,255,.3);box-shadow:0 30px 80px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.35)}' +
    '.mfa-logo{width:72px;height:72px;border-radius:20px;object-fit:contain;margin-bottom:8px}.mfa-k{font-size:.62rem;letter-spacing:3px;color:#FFD700;font-weight:800}' +
    '.mfa-c h2{font-size:1.2rem;font-weight:900;margin:.3rem 0}.mfa-s{font-size:.82rem;line-height:1.6;color:#c9ccd6;margin-bottom:.9rem}' +
    '.mfa-qr{display:inline-block;padding:12px;background:#fff;border-radius:22px;margin:.2rem 0 .6rem;box-shadow:0 10px 30px rgba(0,0,0,.4)}.mfa-qr img{display:block;width:200px;height:200px}' +
    '.mfa-sec{display:flex;gap:.4rem;align-items:center;justify-content:center;margin:.3rem 0}.mfa-sec code{flex:1;min-width:0;word-break:break-all;padding:.6rem .7rem;border-radius:14px;background:rgba(255,255,255,.1);border:1px dashed rgba(255,255,255,.4);font-size:.82rem;letter-spacing:1.5px;user-select:all}' +
    '.mfa-n{font-size:.68rem;line-height:1.6;color:#aab;margin:.5rem 0;text-align:left}' +
    '.mfa-i{width:100%;padding:13px;border-radius:16px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;font-size:1rem;outline:none;margin:.3rem 0;text-align:center}.mfa-i.code{font-size:1.5rem;letter-spacing:10px;font-weight:800;font-family:monospace}' +
    '.mfa-b{width:100%;padding:14px;border:0;border-radius:16px;background:linear-gradient(135deg,#FF1744,#C4002B);color:#fff;font-weight:900;font-size:.95rem;cursor:pointer;margin-top:.4rem}.mfa-b.g{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.3);font-weight:800;font-size:.8rem;padding:11px}.mfa-b.s{width:auto;padding:11px 14px;font-size:.78rem}' +
    '.mfa-row{display:grid;grid-template-columns:1fr 1fr;gap:.4rem}.mfa-err{min-height:1.2em;color:#ff6b86;font-size:.78rem;font-weight:700;margin-top:.5rem}.mfa-info{color:#7be0a8;font-size:.78rem;font-weight:700}';
  document.head.appendChild(s);
}
async function doEnroll() {
  const s = await client(), l = await s.auth.mfa.listFactors(), all = (l.data && l.data.all) || [];
  for (const x of all) { if (x.status === 'unverified') await s.auth.mfa.unenroll({ factorId: x.id }); }
  const r = await s.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'DADA NOOR ' + new Date().toISOString().slice(0, 16), issuer: 'DADA NOOR' });
  if (r.error) throw r.error; return r.data;
}
export function mountGate(box, opts) {
  css();
  const email = String(opts.email).toLowerCase(); let busy = false, cur = null;
  const wrap = function (t, s, body) { box.innerHTML = '<div class="mfa-c"><img class="mfa-logo" src="' + LOGO + '" alt=""><div class="mfa-k">' + esc(opts.brand || 'DADA NOOR') + '</div><h2>' + esc(t) + '</h2><p class="mfa-s">' + esc(s) + '</p>' + body + '<div class="mfa-err"></div><div class="mfa-info"></div></div>'; };
  const E = function (m) { const e = box.querySelector('.mfa-err'); if (e) e.textContent = m || ''; };
  const I = function (m) { const e = box.querySelector('.mfa-info'); if (e) e.textContent = m || ''; };
  const val = function (id) { const e = box.querySelector(id); return e ? e.value.trim() : ''; };
  function fail(e) { wrap('Cannot verify right now', 'Internet is required for two-factor verification.', '<button class="mfa-b" data-a="retry" data-main>Try again</button>'); E(String((e && e.message) || e)); }
  function signin(msg) {
    wrap('Administrator sign-in', 'Sign in with the password of your Supabase account (' + email + '), then verify with your authenticator.',
      '<input class="mfa-i" value="' + esc(email) + '" readonly><input class="mfa-i" id="mfa-pw" type="password" autocomplete="current-password" placeholder="Password"><button class="mfa-b" data-a="signin" data-main>Sign in</button><div class="mfa-row" style="margin-top:.4rem"><button class="mfa-b g" data-a="forgot">Forgot password</button><button class="mfa-b g" data-a="signup">Create account</button></div>');
    if (msg) E(msg);
  }
  async function enroll() {
    wrap('Set up two-factor authentication', 'Scan the QR code with Google Authenticator, Authy or Microsoft Authenticator, then enter the 6-digit code.', '<div class="mfa-qr"><div style="width:200px;height:200px;display:flex;align-items:center;justify-content:center;color:#333">Preparing...</div></div>');
    if (!ENR) ENR = await doEnroll();
    cur = ENR.id;
    wrap('Set up two-factor authentication', 'Scan the QR code with Google Authenticator, Authy or Microsoft Authenticator, then enter the 6-digit code.',
      '<div class="mfa-qr"><img alt="QR code" src="' + ENR.totp.qr_code + '"></div><div class="mfa-n" style="text-align:center">Cannot scan? Enter this setup key in your app:</div><div class="mfa-sec"><code>' + esc(ENR.totp.secret) + '</code><button class="mfa-b g s" data-a="copy">Copy</button></div>' +
      '<input class="mfa-i code" id="mfa-code" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code"><button class="mfa-b" data-a="verify" data-main>Verify and enable</button>' +
      '<div class="mfa-n">This screen stays until two-factor is on. Save the setup key in a password manager: it restores your authenticator on a new phone. If you ever lose access, open Supabase, Authentication, Users, select your user and remove the MFA factor.</div>');
  }
  function challenge(factor) {
    cur = factor.id;
    wrap('Two-factor verification', 'Enter the 6-digit code from your authenticator app.', '<input class="mfa-i code" id="mfa-code" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code"><button class="mfa-b" data-a="verify" data-main>Verify</button><button class="mfa-b g" data-a="signout" style="margin-top:.4rem">Use a different account</button>');
    const i = box.querySelector('#mfa-code'); if (i) i.focus();
  }
  function recovery() {
    wrap('Set a new password', 'Choose a strong password for your administrator account.', '<input class="mfa-i" id="mfa-p1" type="password" placeholder="New password (10+ characters)" autocomplete="new-password"><input class="mfa-i" id="mfa-p2" type="password" placeholder="Repeat password" autocomplete="new-password"><button class="mfa-b" data-a="newpw" data-main>Save password</button>');
  }
  async function route() {
    wrap('Checking security', 'Please wait...', '');
    let st; try { st = await status(email); } catch (e) { return fail(e); }
    if (st.stage === 'signin') return signin(st.err);
    let rec = false; try { rec = sessionStorage.getItem('dn_recov') === '1'; } catch (e) {}
    if (rec) return recovery();
    if (st.stage === 'enroll') { try { return await enroll(); } catch (e) { return fail(e); } }
    return challenge(st.factor);
  }
  box.onkeydown = function (e) { if (e.key === 'Enter') { const b = box.querySelector('[data-main]'); if (b) b.click(); } };
  box.onclick = async function (e) {
    const b = e.target.closest('[data-a]'); if (!b || busy) return; busy = true; const a = b.dataset.a;
    try {
      const s = await client();
      if (a === 'retry') await route();
      else if (a === 'signin') { const pw = val('#mfa-pw'); if (!pw) throw new Error('Enter your password.'); const r = await s.auth.signInWithPassword({ email: email, password: pw }); if (r.error) throw r.error; await route(); }
      else if (a === 'signup') { const pw = val('#mfa-pw'); if (pw.length < 8) throw new Error('Type a password of at least 8 characters first.'); const r = await s.auth.signUp({ email: email, password: pw, options: { emailRedirectTo: opts.redirect } }); if (r.error) throw r.error; if (!r.data.session) I('Check your Gmail and confirm the email, then sign in here.'); else await route(); }
      else if (a === 'forgot') { const r = await s.auth.resetPasswordForEmail(email, { redirectTo: opts.redirect }); if (r.error) throw r.error; I('A reset link was sent to ' + email + '.'); }
      else if (a === 'copy') { try { await navigator.clipboard.writeText(ENR.totp.secret); I('Setup key copied.'); } catch (x) { I('Press and hold the key to copy it.'); } }
      else if (a === 'verify') {
        const code = val('#mfa-code'); if (!/^\d{6}$/.test(code)) throw new Error('Enter the 6-digit code.');
        const ch = await s.auth.mfa.challenge({ factorId: cur }); if (ch.error) throw ch.error;
        const v = await s.auth.mfa.verify({ factorId: cur, challengeId: ch.data.id, code: code }); if (v.error) throw v.error;
        ENR = null; opts.onOk();
      }
      else if (a === 'newpw') { const p1 = val('#mfa-p1'), p2 = val('#mfa-p2'); if (p1.length < 10) throw new Error('Use at least 10 characters.'); if (p1 !== p2) throw new Error('The passwords do not match.'); await changePassword(p1); try { sessionStorage.removeItem('dn_recov'); } catch (x) {} await route(); }
      else if (a === 'signout') { await signOut(); await route(); }
    } catch (x) { E(String((x && x.message) || x)); }
    busy = false;
  };
  route();
}
