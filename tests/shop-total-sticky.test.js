const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 390, height: 700 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#shop'); await p.waitForTimeout(300);
  for (let i=0;i<12;i++){ await p.fill('#shopAdd [name=item]', 'Item '+i); await p.fill('#shopAdd [name=qty]', (i+1)+' cans'); await p.click('#shopAdd button[type=submit]');
    const id = await p.$eval(`#shopList li:has-text("Item ${i}") [data-price]`, e=>e.dataset.price); await p.fill(`[data-price="${id}"]`, '1.25'); await p.press(`[data-price="${id}"]`,'Tab'); }
  await p.evaluate(()=>window.scrollTo(0, 1800)); await p.waitForTimeout(200);
  const r = await p.$eval('#shopTotal', e=>{const b=e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom), e.innerText];});
  const tabs = await p.$eval('.tabs', e=>Math.round(e.getBoundingClientRect().bottom));
  console.log('total box', r, 'tabs bottom', tabs);
  await p.screenshot({ path: '/tmp/price2.png' }); console.log(errs); await b.close(); })();
