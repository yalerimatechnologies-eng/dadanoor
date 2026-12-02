import { cpSync, rmSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
rmSync('www', { recursive: true, force: true });
mkdirSync('www', { recursive: true });
const items = ['index.html', 'super-administrator.html', 'manifest.json', 'manifest-admin.json', 'admin-flag.js', 'sw.js', 'version.json', 'src', 'public'];
let n = 0;
for (const i of items) { if (existsSync(i)) { cpSync(i, 'www/' + i, { recursive: true }); n++; } else console.log('skip (missing): ' + i); }
if (!existsSync('www/index.html')) { console.error('index.html missing'); process.exit(1); }
console.log('www ready: ' + n + ' items, build ' + (existsSync('version.json') ? JSON.parse(readFileSync('version.json', 'utf8')).v : 'unknown'));
