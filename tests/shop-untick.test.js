const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 390, height: 700 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#shop'); await p.waitForTimeout(300); console.log('bar hidden when empty', await p.isHidden('#shopBarTop'));
  for (let i=0;i<10;i++){ await p.fill('#shopAdd [name=item]', 'Item '+i); await p.fill('#shopAdd [name=qty]', '2 cans'); await p.click('#shopAdd button[type=submit]');
    const id = await p.$eval(`#shopList li:has-text("Item ${i}") [data-price]`, e=>e.dataset.price); await p.fill(`[data-price="${id}"]`, '1.50'); await p.press(`[data-price="${id}"]`,'Tab'); await p.check(`[data-got="${id}"]`); }
  console.log('before', await p.textContent('#shopTotal'));
  await p.evaluate(()=>window.scrollTo(0, 1500)); await p.waitForTimeout(200);
  console.log('bar top', await p.$eval('#shopBarTop', e=>Math.round(e.getBoundingClientRect().top)), 'tabs', await p.$eval('.tabs', e=>Math.round(e.getBoundingClientRect().bottom)));
  await p.screenshot({ path: '/tmp/untick.png' });
  await p.click('#shopUntick');
  console.log('after', await p.textContent('#shopTotal'), 'ticked', (await p.$$('[data-got]:checked')).length, 'items', (await p.$$('#shopList li')).length, 'prices kept', (await p.$$eval('[data-price]', l=>l.filter(x=>x.value==='1.50').length)));
  await p.reload(); await p.waitForTimeout(300); console.log('after reload ticked', (await p.$$('[data-got]:checked')).length);
  console.log(errs); await b.close(); })();
