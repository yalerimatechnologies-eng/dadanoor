import json, re, urllib.request, urllib.error
src = open('src/cloud.js', encoding='utf-8').read()
URL = re.search(r"DEF_URL = '([^']+)'", src).group(1); KEY = re.search(r"DEF_KEY = '([^']+)'", src).group(1)
def get(p):
    try:
        r = urllib.request.urlopen(urllib.request.Request(URL + p, headers={'apikey': KEY}), timeout=20); return r.status, r.read().decode()
    except urllib.error.HTTPError as e: return e.code, e.read().decode()
    except Exception as e: return 0, str(e)
st, _ = get('/rest/v1/dn_config?select=key&limit=1')
print('dn_config table:', 'OK' if st == 200 else 'MISSING or blocked (HTTP %s): run the SQL above' % st)
st, tx = get('/auth/v1/settings')
if st == 200:
    j = json.loads(tx)
    print('Email sign-in enabled:', j.get('external', {}).get('email'))
    print('Sign-ups disabled:', j.get('disable_signup'), '| Auto-confirm emails:', j.get('mailer_autoconfirm'))
    if j.get('mailer_autoconfirm') and not j.get('disable_signup'):
        print('WARNING: anyone could sign up with your admin email before you do. Create your admin user in the dashboard, then turn sign-ups off.')
else: print('Could not read auth settings (HTTP %s)' % st)
