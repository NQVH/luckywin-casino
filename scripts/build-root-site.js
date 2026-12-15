'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(ROOT, process.argv[2] || 'site-root');

function ensureDir(dir) { fs.mkdirSync(dir, { recursive: true }); }
function read(file) { return fs.readFileSync(file, 'utf8'); }
function write(file, content) { ensureDir(path.dirname(file)); fs.writeFileSync(file, content); }
function replaceAll(str, from, to) { return str.split(from).join(to); }

fs.rmSync(OUT, { recursive: true, force: true });
ensureDir(OUT);

// Copy the entire real public site (same files served at localhost:3000)
fs.cpSync(path.join(ROOT, 'public'), OUT, { recursive: true });

// Universal localStorage backend shim for GitHub Pages
fs.copyFileSync(
  path.join(ROOT, 'pages/shared/lw-site-backend.js'),
  path.join(OUT, 'js/lw-site-backend.js')
);

// Inject shim before common.js in every HTML page
function findHtml(dir) {
  const list = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) list.push(...findHtml(full));
    else if (ent.name.endsWith('.html')) list.push(full);
  }
  return list;
}
for (const file of findHtml(OUT)) {
  let html = read(file);
  if (html.includes('/js/common.js') && !html.includes('/js/lw-site-backend.js')) {
    html = replaceAll(
      html,
      '<script src="/js/common.js"></script>',
      '<script src="/js/lw-site-backend.js"></script>\n<script src="/js/common.js"></script>'
    );
    write(file, html);
  }
}

// Clean extensionless routes matching the Node server (/banca, /xocdia, /md5, ...)
const routes = [
  ['banca.html', 'banca/index.html'],
  ['xocdia.html', 'xocdia/index.html'],
  ['md5.html', 'md5/index.html'],
  ['game.html', 'game/index.html'],
  ['account.html', 'account/index.html'],
  ['admin.html', 'admin/index.html'],
  ['md5.html', 'game/md5/index.html']
];
for (const [src, dest] of routes) {
  const from = path.join(OUT, src);
  if (!fs.existsSync(from)) continue;
  write(path.join(OUT, dest), read(from));
}

write(path.join(OUT, '.nojekyll'), '');
console.log('Built root site to ' + OUT);
console.log('Pages: ' + findHtml(OUT).length + ' HTML files');
