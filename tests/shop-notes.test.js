const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  for (const w of [1280, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 800 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#shop'); await p.waitForTimeout(300);
  for (const [n,q,pr,note] of [['Soft margarine (non-hydrogenated)','1 tub','2.99','Smart Balance, no salt'],['Green beans','10 cans','0.89','No salt added. Coupon $1 off 5'],['Milk, 1% or skim','1/2 gallon','4.20','']]) {
    await p.fill('#shopAdd [name=item]', n); await p.fill('#shopAdd [name=qty]', q); await p.click('#shopAdd button[type=submit]');
    const id = await p.$eval(`#shopList li:has-text("${n}") [data-price]`, e=>e.dataset.price); await p.fill(`[data-price="${id}"]`, pr); await p.press(`[data-price="${id}"]`, 'Tab');
    if (note) await p.fill(`[data-snote="${id}"]`, note + (n.startsWith("Soft") ? ". Get the big tub if it is on sale this week, otherwise the small one is fine, and check the date." : ""));
  }
  if (w === 1280) {
    // remove and re-add: note remembered
    const id = await p.$eval('#shopList li:has-text("Green beans") [data-sdel]', e=>e.dataset.sdel); await p.click(`[data-sdel="${id}"]`);
    await p.fill('#shopAdd [name=item]', 'green beans'); await p.click('#shopAdd button[type=submit]');
    console.log('remembered', await p.$eval('#shopList li:has-text("green beans") .snote', e=>e.value));
    await p.reload(); await p.waitForTimeout(300); console.log('after reload', await p.$$eval('.snote', l=>l.map(x=>x.value)));
    await p.emulateMedia({ media: 'print' }); console.log('print', await p.$$eval('#shopList li', l=>l.map(x=>x.innerText.replace(/\s+/g,' ').trim()))); await p.emulateMedia({ media: 'screen' });
  }
  await p.$eval('#shopBarTop', e=>e.scrollIntoView({block:'start'}));
  await p.screenshot({ path: `/tmp/snote${w}.png` });
  console.log(w, await p.evaluate(()=>document.documentElement.scrollWidth), errs); await p.close(); }
  await b.close(); })();
