const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  for (const w of [1280, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 800 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#shop'); await p.waitForTimeout(300);
  for (const [n,q,pr,g,ai] of [['Soft margarine (non-hydrogenated)','1 tub','2.99',0,'B7'],['Chicken breast, skinless','2.5 lb','3.99',1,'M2'],['Green beans','10 cans','0.89',1,'A12'],['Paper towels','','5.49',0,''],['Milk, 1% or skim','1/2 gallon','4.20',0,'D104'],['Strawberries','2 packages','3.50',1,'a3']]) {
    await p.fill('#shopAdd [name=item]', n); await p.fill('#shopAdd [name=qty]', q); await p.click('#shopAdd button[type=submit]');
    const id = await p.$eval(`#shopList li:has-text("${n}") [data-price]`, e=>e.dataset.price); await p.fill(`[data-price="${id}"]`, pr); await p.press(`[data-price="${id}"]`, 'Tab'); if (ai) { await p.fill(`[data-aisle="${id}"]`, ai); await p.press(`[data-aisle="${id}"]`, 'Tab'); } if (g) await p.check(`[data-got="${id}"]`);
  }
  await p.check('#shopSortAisle'); console.log(w, 'sorted', await p.$$eval('#shopList li', l=>l.map(x=>(x.querySelector('.saisle')||{}).value+':'+x.querySelector('.sname').innerText.slice(0,12)))); await p.evaluate(()=>window.scrollTo(0,0)); await p.$eval('#shopBarTop', e=>e.scrollIntoView({block:'center'}));
  await p.screenshot({ path: `/tmp/shopw${w}.png` });
  console.log(w, await p.evaluate(()=>document.documentElement.scrollWidth), errs); await p.close(); }
  await b.close(); })();
