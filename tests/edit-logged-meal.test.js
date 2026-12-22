// Change a logged meal: open from My log, swap a food, save back to the same entry (same date/time), totals update.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u = 'file://' + process.argv[2]; let fails = 0; const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fails++; };
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(u + '#meal'); await p.evaluate(() => localStorage.setItem('dashdiet.v1', JSON.stringify({ profile: {}, meal: ['chicken', 'green_beans', 'rice'] }))); await p.reload(); await p.waitForTimeout(300);
  await p.click('#ateIt'); await p.waitForTimeout(800); console.log('msg', await p.textContent('#ateMsg'), errs);
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('dashdiet.v1')));
  const before = (await st()).log[0];
  await p.goto(u + '#log'); await p.waitForTimeout(200);
  await p.fill('.ltime', '08:30'); await p.keyboard.press('Tab'); await p.waitForTimeout(200);
  await p.click('[data-ledit]'); await p.waitForTimeout(200);
  ok((await p.evaluate(() => location.hash)) === '#meal' && await p.isVisible('#editBar') && !(await p.isVisible('#ateIt')), 'opens in edit mode');
  ok(/8:30 AM/.test(await p.textContent('#editText')), 'bar names the time');
  const amts = await p.$$eval('#portions li', a => a.length); ok(amts === 3, 'three foods on plate');
  // swap rice for pasta
  await p.click('#chips [data-id="rice"]'); await p.click('#chips [data-id="pasta"]').catch(async () => { await p.click('#chips .chip:not([aria-pressed="true"]) >> nth=20'); });
  await p.waitForTimeout(200);
  await p.click('#editSave'); await p.waitForTimeout(800);
  const s = await st(), after = s.log;
  ok(after.length === 1 && after[0].id === before.id && after[0].time === '08:30', 'same entry, same time');
  ok(!after[0].items.some(i => i.id === 'rice') && after[0].items.length === 3, 'rice swapped out: ' + after[0].items.map(i => i.id).join(','));
  const chick0 = before.items.find(i => i.id === 'chicken').amount, chick1 = after[0].items.find(i => i.id === 'chicken').amount;
  ok(Math.abs(chick0 - chick1) < 1e-6, 'other amounts kept');
  ok(!(await p.isVisible('#editBar')) && await p.isVisible('#ateIt'), 'edit mode ends');
  ok(!errs.length, 'no errors ' + errs.join('; '));
  console.log('fails', fails); await b.close(); })();
