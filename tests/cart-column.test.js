const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  for (const w of [390,1280]) {
  const p = await b.newPage({ viewport: { width: w, height: 800 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#shop');
  for (const n of ['Bread','Paper towels','Soft margarine (non-hydrogenated)']) { await p.fill('#shopAdd [name=item]',n); await p.click('#shopAdd button'); }
  for (const i of [0,1]) { const el = p.locator('#shopList input[data-price]').nth(i); await el.fill(i?'10.00':'2.00'); await el.dispatchEvent('change'); await p.waitForTimeout(50); }
  await p.locator('#shopList li',{hasText:'Bread'}).locator('[data-got]').check(); await p.waitForTimeout(50);
  console.log(w,'$ only:', await p.$eval('#shopTotal',e=>e.innerText.replace(/\s+/g,' ')), 'crossed:', await p.$$eval('#shopList li.incart',a=>a.length));
  await p.locator('#shopList li',{hasText:'Paper towels'}).locator('[data-cart]').check(); await p.waitForTimeout(50);
  console.log('cart towels:', await p.$eval('#shopTotal',e=>e.innerText.replace(/\s+/g,' ')), 'crossed:', await p.$$eval('#shopList li.incart .sname',a=>a.map(x=>x.textContent)));
  await p.screenshot({path:'/tmp/shots/cart-'+w+'.png'});
  await p.click('#shopUntick'); console.log('after clear:', await p.$$eval('#shopList input:checked',a=>a.length));
  console.log(errs); await p.close(); }
  await b.close(); })();
