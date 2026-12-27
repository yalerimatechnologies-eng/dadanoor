#!/data/data/com.termux/files/usr/bin/bash
cd ~/dadanoor || exit 1
T="${TMPDIR:-$PREFIX/tmp}"; mkdir -p "$T"
for f in src/*.js; do cp "$f" "$T/rl.mjs"; node --check "$T/rl.mjs" 2>/dev/null || { echo "Syntax error in $f. Release stopped."; exit 1; }; done
cp sw.js "$T/rl_sw.js"; node --check "$T/rl_sw.js" 2>/dev/null || { echo "Syntax error in sw.js. Release stopped."; exit 1; }
python3 - << 'PY'
import re, json, glob, os, time
V = str(int(time.time()))
open('src/build.js', 'w').write("window.__DN_BUILD='" + V + "';\n")
open('version.json', 'w').write(json.dumps({'v': V}))
w = open('sw.js', encoding='utf-8').read()
files = ['./', './index.html', './super-administrator.html', './manifest.json', './manifest-admin.json', './admin-flag.js']
for pat in ['src/*.js', 'public/*', 'public/audio/*', 'public/quran/*', 'public/fonts/*', 'public/daily/*', 'public/azkar/*']:
    for f in sorted(glob.glob(pat)):
        if os.path.isfile(f): files.append('./' + f)
files = list(dict.fromkeys(files))
w = re.sub(r"const CORE = \[.*?\];", lambda m: 'const CORE = ' + json.dumps(files) + ';', w, count=1, flags=re.S)
w = re.sub(r"const CACHE = '[^']*';", "const CACHE = 'dn-v" + V + "';", w, count=1)
open('sw.js', 'w', encoding='utf-8').write(w)
print('Release version', V, '-', len(files), 'files cached')
PY
V=$(python3 -c "import json;print(json.load(open('version.json'))['v'])")
git add -A
git commit -q -m "release $V"
git push -u origin main
firebase deploy --only hosting --project dada-noor
URL=https://dada-noor.web.app
for n in 1 2 3 4 5 6; do
  LIVE=$(curl -s --max-time 20 "$URL/version.json?x=$RANDOM")
  echo "$LIVE" | grep -q "$V" && break
  echo "Waiting... ($n/6)"; sleep 10
done
echo "$LIVE" | grep -q "$V" && echo "OK    production is on version $V" || echo "NOT YET  production still shows: $LIVE"
for p in "" src/app.js src/mushaf.js version.json public/fonts/quran-fonts2.css; do echo "$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 "$URL/$p")  /$p"; done
echo "Unpublished commits: $(git log origin/main..HEAD --oneline | wc -l)"
