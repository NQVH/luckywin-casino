'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function write(rel, content) {
  const file = path.join(DOCS, rel);
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, content);
}

function copyFile(srcRel, destRel) {
  const src = path.join(ROOT, srcRel);
  const dest = path.join(DOCS, destRel);
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function copyDir(srcRel, destRel) {
  const src = path.join(ROOT, srcRel);
  const dest = path.join(DOCS, destRel);
  ensureDir(path.dirname(dest));
  fs.cpSync(src, dest, { recursive: true });
}

function replaceAll(str, from, to) {
  return str.split(from).join(to);
}

fs.rmSync(DOCS, { recursive: true, force: true });
ensureDir(DOCS);

// Portal source
copyDir('pages', '.');
write('.nojekyll', '');

// Shared static assets
copyFile('public/favicon.svg', 'favicon.svg');
copyDir('public/assets/banca', 'assets/banca');

// ---- Bắn Cá static build ----
copyDir('public/css', 'css');
const bancaCss = replaceAll(read('public/css/banca.css'), '/assets/banca/', '../assets/banca/');
write('css/banca.css', bancaCss);

const bancaJs = replaceAll(read('public/js/banca.js'), '/assets/banca/', '../assets/banca/');
write('banca/banca.js', bancaJs);

let bancaHtml = read('public/banca.html');
bancaHtml = replaceAll(bancaHtml, 'href="/favicon.svg"', 'href="../favicon.svg"');
bancaHtml = replaceAll(bancaHtml, 'href="/css/base.css"', 'href="../css/base.css"');
bancaHtml = replaceAll(bancaHtml, 'href="/css/banca.css"', 'href="../css/banca.css"');
bancaHtml = replaceAll(bancaHtml, 'href="/"', 'href="../index.html"');
bancaHtml = replaceAll(bancaHtml, '/assets/banca/', '../assets/banca/');
bancaHtml = replaceAll(
  bancaHtml,
  '<script src="/js/common.js"></script>',
  '<script src="../shared/lw-static.js"></script>'
);
bancaHtml = replaceAll(
  bancaHtml,
  '<script src="/js/banca.js"></script>',
  '<script src="./banca.js"></script>'
);
write('banca/index.html', bancaHtml);

// ---- Xóc Đĩa static build ----
copyFile('preview-xocdia/style.css', 'xocdia/style.css');
copyFile('preview-xocdia/game.js', 'xocdia/game.js');
let xocdiaHtml = read('preview-xocdia/index.html');
xocdiaHtml = replaceAll(
  xocdiaHtml,
  '<div class="top-actions">',
  '<div class="top-actions">\n      <a class="ghost-btn" href="../index.html" style="text-decoration:none;display:inline-flex;align-items:center">← Cổng game</a>\n      <span class="ghost-btn" style="cursor:default;display:inline-flex;align-items:center;gap:5px" title="Tài khoản demo"><span data-username>Khách</span> · <b data-balance>0</b>đ</span>'
);
xocdiaHtml = replaceAll(
  xocdiaHtml,
  '<script src="game.js"></script>',
  '<script src="../shared/lw-static.js"></script>\n<script src="game.js"></script>'
);
write('xocdia/index.html', xocdiaHtml);

const files = [];
function walk(dir, base) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, base);
    else files.push(path.relative(base, full));
  }
}
walk(DOCS, DOCS);
console.log('Built docs/: ' + files.length + ' files');
console.log('Includes: portal, banca, xocdia, assets/banca (' +
  fs.readdirSync(path.join(DOCS, 'assets/banca/img')).length + ' images, ' +
  fs.readdirSync(path.join(DOCS, 'assets/banca/snd')).length + ' sounds)');
