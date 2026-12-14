const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  for (const w of [390,1280]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#shop');
  for (const [n,q,pr] of [['Bread','1','2.00'],['Paper towels','1','10.00']]) { await p.fill('#shopAdd [name=item]',n); await p.fill('#shopAdd [name=qty]',q); await p.click('#shopAdd button'); }
  for (const i of [0,1]) { const el = p.locator('#shopList input[data-price]').nth(i); await el.fill(i? '10.00':'2.00'); await el.dispatchEvent('change'); await p.waitForTimeout(50); }
  for (const i of [0,1]) { await p.locator('#shopList input[data-got]').nth(i).check(); await p.waitForTimeout(50); }
  console.log('no tax:', await p.$eval('#shopTotal',e=>e.innerText.replace(/\s+/g,' ')));
  await p.click('#taxBox summary'); await p.selectOption('#taxState','TN'); await p.fill('#taxLocal','2.75'); await p.dispatchEvent('#taxLocal','change');
  console.log(await p.$eval('#taxRates',e=>e.innerText));
  console.log('TN all food:', await p.$eval('#shopTotal',e=>e.innerText.replace(/\s+/g,' ')));
  const towels = p.locator('#shopList li', { hasText: 'Paper towels' }).locator('[data-nonfood]'); await towels.check();
  await p.waitForTimeout(100);
  console.log('towels not food:', await p.$eval('#shopTotal',e=>e.innerText.replace(/\s+/g,' ')));
  await p.reload(); await p.waitForTimeout(200); console.log('after reload:', await p.$eval('#taxSum',e=>e.innerText), '|', await p.$eval('#shopTotal',e=>e.innerText.replace(/\s+/g,' ')));
  await p.click('#taxBox summary'); await p.screenshot({path:'/tmp/shots/tax-'+w+'.png'});
  console.log(errs); await p.close(); }
  await b.close(); })();
