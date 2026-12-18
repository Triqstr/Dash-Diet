// Medicines tab: add a medicine, tick doses, daily check saves weight + BP, report lists them, K pill not in food totals.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u = 'file://' + process.argv[2]; let fails = 0; const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fails++; };
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(u + '#meds'); await p.waitForTimeout(300);
  ok(await p.isVisible('#v-meds'), 'tab shows');
  await p.click('#medEditSum'); await p.fill('#medForm [name=name]', 'Test pill A'); await p.fill('#medForm [name=dose]', '10 mg'); await p.selectOption('#medForm [name=times]', '2'); await p.click('#medForm button[type=submit]');
  await p.click('#medEditSum'); await p.fill('#medForm [name=name]', 'Potassium test'); await p.check('#medForm [name=kpill]'); await p.click('#medForm button[type=submit]');
  ok((await p.$$('#medToday [data-take]')).length === 3, 'three dose boxes');
  ok(await p.isVisible('#medKNote'), 'potassium note shows');
  const before = await p.$eval('#medCount', e => e.textContent);
  await p.check('#medToday [data-take] >> nth=0'); await p.waitForTimeout(100);
  const after = await p.$eval('#medCount', e => e.textContent);
  ok(before.startsWith('0 of 3') && after.startsWith('1 of 3'), 'count ' + before + ' -> ' + after);
  await p.fill('#ckForm [name=lb]', '250.4'); await p.selectOption('#ckForm [name=swell]', '1'); await p.fill('#ckForm [name=sys]', '132'); await p.fill('#ckForm [name=dia]', '84'); await p.click('#ckForm button[type=submit]'); await p.waitForTimeout(100);
  ok((await p.$eval('#ckList', e => e.innerText)).includes('132/84'), 'check in list');
  await p.reload(); await p.waitForTimeout(300);
  ok(await p.isChecked('#medToday [data-take] >> nth=0'), 'tick kept after reload');
  await p.goto(u + '#progress'); await p.waitForTimeout(300);
  const rep = await p.$eval('#report', e => e.innerText);
  ok(rep.includes('132/84') && rep.includes('Test pill A 10 mg, twice a day: 1 of 14') && /Swelling: .* mild/.test(rep), 'report');
  ok((await p.$eval('#wList', e => e.textContent)).includes('250.4'), 'weight in Progress');
  await p.goto(u + '#log'); await p.waitForTimeout(200);
  const dt = await p.$eval('#dayTotals', e => e.innerText.replace(/\s+/g, ' ')); ok(/Potassium 0 of/.test(dt), 'K pill not in food potassium: ' + dt.slice(0, 160));
  for (const s of ['dark']) { const q = await b.newPage({ viewport: { width: 400, height: 900 }, colorScheme: s }); await q.goto(u + '#meds'); await q.waitForTimeout(200); await q.screenshot({ path: require('os').tmpdir() + '/meds-phone.png', fullPage: true }); await q.close(); }
  ok(!errs.length, 'no errors ' + errs.join('; '));
  console.log('fails', fails); await b.close(); })();
