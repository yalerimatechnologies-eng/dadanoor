import json, re, urllib.request, urllib.error
src = open('src/cloud.js', encoding='utf-8').read()
URL = re.search(r"DEF_URL = '([^']+)'", src).group(1)
KEY = re.search(r"DEF_KEY = '([^']+)'", src).group(1)

def call(path, method='GET', body=None, extra=None):
    h = {'apikey': KEY, 'Content-Type': 'application/json'}
    if extra: h.update(extra)
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(URL + '/rest/v1/' + path, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()
    except Exception as e:
        return 0, str(e)

print('Project:', URL)
bad = 0
for t in ('dn_profiles', 'dn_settings'):
    st, tx = call(t + '?select=id&limit=1')
    if st == 200: print('OK       table', t)
    elif st == 404: print('MISSING  table', t, '-> run the SQL in Supabase SQL Editor'); bad += 1
    elif st in (401, 403): print('BLOCKED  table', t, '-> re-run the SQL (policies/grants)'); bad += 1
    elif st == 0: print('NO NETWORK', tx); bad += 1
    else: print('ERROR', st, t, tx[:120]); bad += 1

if not bad:
    import datetime
    st, tx = call('dn_settings?on_conflict=id', 'POST',
                  [{'id': 'healthcheck', 'data': {'at': datetime.datetime.utcnow().isoformat()}}],
                  {'Prefer': 'resolution=merge-duplicates,return=minimal'})
    print('OK       write test' if st in (200, 201, 204) else 'FAILED   write test %s %s' % (st, tx[:120]))
    st, tx = call('dn_settings?select=id&id=eq.healthcheck')
    print('OK       read-back test' if st == 200 and 'healthcheck' in tx else 'FAILED   read-back test')
print('\nDATABASE READY' if not bad else '\nFix the items above, then run: python3 dn_check.py')
