// Progress: week-by-week weight table, newest week first, change from the weigh-in before each week.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u = 'file://' + process.argv[2]; let fails = 0; const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fails++; };
  const key = d => { const x = new Date(Date.now() - d * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const st = { profile: { startLb: 300 }, weights: [{ date: key(21), lb: 296 }, { date: key(14), lb: 293 }, { date: key(7), lb: 291.5 }, { date: key(0), lb: 292 }] };
  const ctx = await b.newContext({ viewport: { width: 1100, height: 1000 } });
  await ctx.addInitScript(s => { if (!localStorage.getItem('dashdiet.v1')) localStorage.setItem('dashdiet.v1', s); }, JSON.stringify(st));
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(u + '#progress'); await p.waitForTimeout(300);
  const rows = await p.$$eval('#wWeeks tr', a => a.map(r => r.innerText.replace(/\s+/g, ' ')));
  console.log(rows.join('\n'));
  ok(rows.length >= 4, 'weeks listed');
  ok(/292 lb gained 0\.5 lb lost 8 lb/.test(rows[0]), 'newest week first: gained 0.5, total lost 8');
  ok(rows.some(r => /291\.5 lb lost 1\.5 lb lost 8\.5 lb/.test(r)), 'previous week lost 1.5');
  ok(rows.some(r => /296 lb lost 4 lb lost 4 lb/.test(r)), 'first week counts from starting weight');
  ok(!errs.length, 'no errors ' + errs.join('; '));
  console.log('fails', fails); await b.close(); })();
