// 入口頁 index.html 跳不跳的判斷（不用瀏覽器）：把頁首的程式放進假的 window 跑，看各種打開方式會不會跳進系統。
// 跑法：node tools/entry-add.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const head = html.match(/<script>([\s\S]*?)<\/script>/)[1];
function run(search, standalone) {
  const out = { jump: null, url: '/unilux-log/' + search };
  const loc = { search, pathname: '/unilux-log/', origin: 'https://morrislala.github.io', replace: u => { out.jump = u; } };
  const win = { navigator: { standalone: standalone === 'ios' }, matchMedia: q => ({ matches: standalone === 'android' && /standalone/.test(q) }) };
  const ctx = { window: win, location: loc, navigator: win.navigator,
    history: { replaceState: (a, b, u) => { out.url = u; } } };
  vm.runInNewContext(head, ctx);
  return out;
}
const rows = [];
function check(name, ok, info) { rows.push((ok ? 'PASS  ' : 'FAIL  ') + name + (ok ? '' : '  ← ' + JSON.stringify(info))); }
const APP = /script\.google\.com\/macros\/s\/.+\/exec$/;
let r;
for (const sa of [false, 'ios', 'android']) {
  const tag = sa ? '主畫面 App 裡（' + sa + '）' : 'Safari／Chrome';
  r = run('?add', sa); check(tag + '：系統「加到手機主畫面」?add 停在這頁', r.jump === null, r);
  check(tag + '：?add 停下後網址換回不帶 ?add（iPhone 加入主畫面存這個）', r.url === '/unilux-log/', r);
}
r = run('', false); check('瀏覽器直接開入口網址：不跳', r.jump === null, r);
r = run('', 'ios'); check('iPhone 主畫面 Logo 圖示（存的是入口網址）：直接進系統', APP.test(r.jump || ''), r);
r = run('?go', 'android'); check('Android 主畫面圖示（start_url ?go）：直接進系統', APP.test(r.jump || ''), r);
r = run('?go', false); check('網址帶 ?go：直接進系統', APP.test(r.jump || ''), r);
r = run('?m=PL-001', false); check('物料 QR 標籤：帶代號進系統', /exec\?m=PL-001$/.test(r.jump || ''), r);
r = run('?m=PL-001&add', false); check('物料 QR 標籤（就算多帶 add）：照樣帶代號進系統', /exec\?m=PL-001$/.test(r.jump || ''), r);
r = run('?t=AB-001-01', 'ios'); check('工具 QR 標籤：帶代號進系統', /exec\?t=AB-001-01$/.test(r.jump || ''), r);
r = run('?x=TB-001', false); check('工具箱 QR 標籤：帶代號進系統', /exec\?x=TB-001$/.test(r.jump || ''), r);
console.log(rows.join('\n'));
if (rows.some(x => x.startsWith('FAIL'))) process.exit(1);
