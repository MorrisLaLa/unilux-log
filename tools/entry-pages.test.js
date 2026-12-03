const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = require('path').resolve(__dirname, '..');
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p.startsWith('/unilux-log')) p = p.slice('/unilux-log'.length);
  let f = path.join(ROOT, p);
  if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => e ? (r.writeHead(404), r.end('404'))
    : (r.writeHead(200, {'Content-Type': f.endsWith('.png') ? 'image/png' : 'text/html; charset=utf-8'}), r.end(d)));
});
const APP = /script\.google\.com/;

(async () => {
  await new Promise(ok => srv.listen(8765, ok));
  const b = await chromium.launch();
  const out = [];
  const mk = async () => {
    const ctx = await b.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
    const jumps = [];
    await ctx.route('**/*', route => {
      const u = route.request().url();
      if (APP.test(u)) { jumps.push(u); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, k: 'TICKET123' }) }); }
      route.continue();
    });
    return { ctx, jumps };
  };
  const check = (name, cond, extra='') => out.push((cond ? 'PASS  ' : 'FAIL  ') + name + (extra ? '  ← ' + extra : ''));

  // 1. 設定頁（指揮官）：?app=1、?stay=1、純網址 三種進來都不可以跳，重新整理也不可以跳
  for (const q of ['?app=1', '?stay=1', '']) {
    const { ctx, jumps } = await mk(); const pg = await ctx.newPage();
    await pg.goto('http://localhost:8765/unilux-log/pig/cmd/' + q); await pg.waitForTimeout(2000);
    check('指揮官設定頁 "' + (q || '純網址') + '"：不跳進系統', jumps.length === 0, jumps.join(','));
    check('指揮官設定頁 "' + (q || '純網址') + '"：網址沒被改成 go/', !pg.url().includes('/go/'), pg.url());
    await pg.reload(); await pg.waitForTimeout(1500);
    check('指揮官設定頁 "' + (q || '純網址') + '"：重新整理還是不跳', jumps.length === 0, jumps.join(','));
    await ctx.close();
  }

  // 2. 按「準備加到主畫面」才把網址換成 go/（存下去的圖示才會直接進系統）
  { const { ctx, jumps } = await mk(); const pg = await ctx.newPage();
    await pg.goto('http://localhost:8765/unilux-log/pig/cmd/'); await pg.waitForTimeout(800);
    await pg.click('#prep'); await pg.waitForTimeout(500);
    check('按「準備加到主畫面」：網址變成 go/', pg.url().endsWith('/pig/cmd/go/'), pg.url());
    check('按「準備加到主畫面」：按了也還沒跳走', jumps.length === 0, jumps.join(','));
    check('按「準備加到主畫面」：畫面出現「現在按分享」提示', !(await pg.locator('#prepNote').isHidden()), '');
    { const ic = await pg.evaluate(() => document.querySelector('link[rel="apple-touch-icon"]').href);
      const st = await pg.evaluate(u => fetch(u).then(r => r.status).catch(() => 0), ic);
      check('按「準備加到主畫面」：指揮官 PIG 圖示抓得到（不能 404）', st === 200, ic + ' -> ' + st); }
    await ctx.close(); }

  // 2b. 組員設定頁同樣：不跳、按了才換網址
  { const { ctx, jumps } = await mk(); const pg = await ctx.newPage();
    await pg.goto('http://localhost:8765/unilux-log/pig/?app=1'); await pg.waitForTimeout(2000);
    check('組員設定頁 ?app=1：不跳進系統', jumps.length === 0, jumps.join(','));
    await pg.click('#prep'); await pg.waitForTimeout(400);
    check('組員設定頁：按了才變 go/', pg.url().endsWith('/pig/go/'), pg.url());
    { const ic = await pg.evaluate(() => document.querySelector('link[rel="apple-touch-icon"]').href);
      const st = await pg.evaluate(u => fetch(u).then(r => r.status).catch(() => 0), ic);
      check('按「準備加到主畫面」：組員 PIG 圖示抓得到（不能 404）', st === 200, ic + ' -> ' + st); }
    await ctx.close(); }

  // 3. 圖示頁 go/（沒存登入）→ 應該直接進系統
  { const { ctx, jumps } = await mk(); const pg = await ctx.newPage();
    await pg.goto('http://localhost:8765/unilux-log/pig/cmd/go/'); await pg.waitForTimeout(3000);
    check('指揮官圖示頁（未登入）：直接進指揮官入口', jumps.some(u => u.includes('cmd=1&via=home')), jumps.join(','));
    await ctx.close(); }

  // 4. 圖示頁 go/（有存指揮官登入）→ 換通行碼再進，網址不帶登入
  { const { ctx, jumps } = await mk(); const pg = await ctx.newPage();
    await pg.goto('http://localhost:8765/unilux-log/pig/cmd/');
    await pg.evaluate(() => localStorage.setItem('pigCmdLogin', 'eyJ0ZXN0IjoxfQ.sig'));
    await pg.goto('http://localhost:8765/unilux-log/pig/cmd/go/'); await pg.waitForTimeout(3500);
    check('指揮官圖示頁（已記住登入）：先換 5 分鐘通行碼', jumps.some(u => u.includes('fn=ticket')), jumps.join(','));
    check('指揮官圖示頁：進系統的網址帶通行碼、不帶登入', jumps.some(u => u.includes('k=TICKET123')) && !jumps.some(u => /[?&]t=/.test(u)), jumps.join(','));
    await ctx.close(); }

  // 5. 組員圖示頁（有存組員登入）→ 帶登入進系統
  { const { ctx, jumps } = await mk(); const pg = await ctx.newPage();
    await pg.goto('http://localhost:8765/unilux-log/pig/');
    await pg.evaluate(() => localStorage.setItem('pigLogin', 'eyJ4IjoxfQ.sig'));
    await pg.goto('http://localhost:8765/unilux-log/pig/go/'); await pg.waitForTimeout(2500);
    check('組員圖示頁（已記住登入）：帶著登入進系統', jumps.some(u => u.includes('via=home') && /[?&]t=/.test(u)), jumps.join(','));
    await ctx.close(); }

  // 6. 系統按「記住這支手機」→ 設定頁 #save=token 要存起來、且不跳
  { const { ctx, jumps } = await mk(); const pg = await ctx.newPage();
    await pg.goto('http://localhost:8765/unilux-log/pig/cmd/#save=abc.def'); await pg.waitForTimeout(2000);
    const saved = await pg.evaluate(() => localStorage.getItem('pigCmdLogin'));
    check('記住這支手機：憑證存進去了', saved === 'abc.def', String(saved));
    check('記住這支手機：停在頁面上不跳', jumps.filter(u=>!u.includes('fn=ticket')).length === 0, jumps.join(','));
    await ctx.close(); }

  await b.close(); srv.close();
  console.log(out.join('\n'));
  process.exit(out.some(l => l.startsWith('FAIL')) ? 1 : 0);
})();
