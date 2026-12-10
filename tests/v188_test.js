/* v188: novo logo/ícone e efeitos — checagens estáticas (sem navegador). */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
let fail = 0;
function ok(cond, msg) { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) fail = 1; }
function read(p) { return fs.readFileSync(path.join(root, p), 'utf8'); }
function pngSize(p) {
  const b = fs.readFileSync(path.join(root, p));
  ok(b.slice(1, 4).toString() === 'PNG', p + ' é PNG');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
const NEW = 'M15 12.5H85V27.5H35V37.5H85V47.5H15z';
const index = read('index.html');
const V = (index.match(/estoque99-version" content="(\d+)"/)||[])[1]||'0';
ok(index.includes('<title>StoK · Estoque 99</title>'), 'título StoK');
ok(index.includes('name="application-name" content="StoK"'), 'application-name StoK');
ok(+V >= 188, 'meta versão ' + V + ' (>=188)');
ok(index.includes('icons/stok.svg'), 'favicon SVG com logo novo');
ok(index.includes('app/css/v188-ui.css?v=' + V) && index.includes('app/js/v188-efeitos.js?v=' + V), 'blocos v188 registrados');
const manifest = JSON.parse(read('manifest.webmanifest'));
ok(manifest.icons.some(i => i.src === 'icons/stok.svg'), 'manifest com ícone SVG novo');
const sw = read('sw.js');
ok(sw.includes("CACHE = 'estoque99-v" + V + "'"), 'CACHE v' + V);
ok(sw.includes("'app/css/v188-ui.css'") && sw.includes("'app/js/v188-efeitos.js'"), 'pré-cache v188');
for (const p of ['privacidade.html', 'termos.html']) ok(read(p).includes('icons/stok.svg'), p + ' favicon SVG novo');
for (const p of ['app/js/intro.js', 'app/js/v114-logo.js', 'app/js/v123.js', 'app/js/seasons.js'])
  ok(read(p).includes(NEW), p + ' com o S novo');
for (const [p, w, h] of [['icons/icon-192-v192.png', 192, 192], ['icons/icon-512-v192.png', 512, 512],
  ['icons/icon-maskable-v192.png', 512, 512], ['icons/apple-touch-v192.png', 180, 180],
  ['icons/favicon-v192.png', 32, 32]]) {
  const [aw, ah] = pngSize(p);
  ok(aw === w && ah === h, p + ' ' + w + 'x' + h);
}
const css = read('app/css/v188-ui.css');
ok(css.includes('prefers-reduced-motion'), 'CSS respeita prefers-reduced-motion');
ok((css.match(/{/g) || []).length === (css.match(/}/g) || []).length, 'CSS com chaves balanceadas');
const js = read('app/js/v188-efeitos.js');
ok(js.includes('prefers-reduced-motion') && js.includes('locked'), 'JS respeita reduced-motion e login/bloqueio');
console.log(fail ? 'FAIL v188' : 'PASS v188');
process.exit(fail);
