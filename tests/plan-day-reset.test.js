// "Planning this meal for" another day goes back to Today an hour after it was picked.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u = 'file://' + process.argv[2]; let fails = 0; const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fails++; };
  const ctx = await b.newContext();
  await ctx.addInitScript(() => { const off = +(sessionStorage.getItem('off') || 0); if (!off) return; const R = Date; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(u + '#meal'); await p.waitForTimeout(300);
  await p.selectOption('#planDay', '1'); await p.waitForTimeout(100);
  ok(await p.inputValue('#planDay') === '1', 'tomorrow picked');
  await p.evaluate(() => sessionStorage.setItem('off', String(30 * 60e3))); await p.reload(); await p.waitForTimeout(300);
  ok(await p.inputValue('#planDay') === '1', 'still tomorrow after 30 minutes');
  await p.evaluate(() => sessionStorage.setItem('off', String(61 * 60e3))); await p.reload(); await p.waitForTimeout(300);
  ok(await p.inputValue('#planDay') === '0', 'back to today after an hour');
  ok(!errs.length, 'no errors ' + errs.join('; '));
  console.log('fails', fails); await b.close(); })();
