const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  for (const w of [390, 1100]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#shop'); await p.waitForTimeout(300);
  if (w === 390) {
    for (const [n,q,pr] of [['Chicken breast','2.5 lb','3.99'],['Green beans','10 cans','0.89'],['Paper towels','',''],['Milk','1/2 gallon','4.20']]) {
      await p.fill('#shopAdd [name=item]', n); await p.fill('#shopAdd [name=qty]', q); await p.click('#shopAdd button[type=submit]');
      if (pr) { const id = await p.$eval(`#shopList li:has-text("${n}") [data-price]`, e=>e.dataset.price); await p.fill(`[data-price="${id}"]`, pr); await p.press(`[data-price="${id}"]`, 'Tab'); }
    }
    const id = await p.$eval('#shopList li:has-text("Green beans") [data-got]', e=>e.dataset.got); await p.check(`[data-got="${id}"]`);
    // remove then re-add: price remembered
    const cid = await p.$eval('#shopList li:has-text("Chicken breast") [data-sdel]', e=>e.dataset.sdel); await p.click(`[data-sdel="${cid}"]`);
    await p.fill('#shopAdd [name=item]', 'chicken breast'); await p.fill('#shopAdd [name=qty]', '2 lb'); await p.click('#shopAdd button[type=submit]');
  }
  console.log(w, await p.$$eval('#shopList li', l=>l.map(x=>x.innerText.replace(/\s+/g,' ').trim())));
  console.log('total', await p.textContent('#shopTotal'));
  await p.screenshot({ path: `/tmp/price${w}.png` });
  console.log(errs); await p.close(); }
  await b.close(); })();
