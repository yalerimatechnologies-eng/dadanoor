import os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
os.makedirs('www/public/mushaf', exist_ok=True)
URLS = ['https://files.quran.app/hafs/madani/width_1024/page%03d.png', 'https://android.quran.com/data/width_1024/page%03d.png']
def get(n):
    for u in URLS * 3:
        try:
            d = urllib.request.urlopen(urllib.request.Request(u % n, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
            if d[:8] == b'\x89PNG\r\n\x1a\n':
                open('www/public/mushaf/page%03d.png' % n, 'wb').write(d); return True
        except Exception:
            pass
    return False
bad = [n for n, ok in zip(range(1, 605), ThreadPoolExecutor(8).map(get, range(1, 605))) if not ok]
print('Pages saved:', 604 - len(bad))
if bad: sys.exit('Could not download pages: %s' % bad[:10])
