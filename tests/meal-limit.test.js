const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 390, height: 900 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#have'); await p.waitForTimeout(300); await p.click('#addBox summary');
  await p.fill('#addForm [name=name]', 'Tomatoes'); await p.selectOption('#addForm [name=group]','veg');
  await p.fill('#addForm [name=qty]', '1'); await p.selectOption('#addForm [name=unit]', 'cup');
  await p.fill('#addForm [name=kcal]', '32'); await p.fill('#addForm [name=carb]', '7'); await p.fill('#addForm [name=na]', '9'); await p.fill('#addForm [name=k]', '430');
  await p.fill('#addForm [name=max]', '1/2'); await p.click('#addForm button[type=submit]'); console.log(await p.textContent('#addMsg'));
  const id = await p.$eval('.hitem:has-text("Tomatoes") input[data-h^="my_"]', e=>e.dataset.h);
  const row = async (fid) => p.$eval(`#portions li:has([data-up="${fid}"])`, e=>e.querySelector('.amt').innerText+' ~ '+((e.querySelector('.limat,.limover')||{}).innerText||''));
  await p.goto(u+'#meal'); await p.click('#clearMeal');
  await p.click(`.chip[data-id="${id}"]`); await p.click('.chip[data-id="chicken"]');
  console.log('start', await row(id));
  for (let i=0;i<3;i++){ await p.click(`[data-up="${id}"]`); console.log('+', await row(id)); }
  await p.click(`[data-dn="${id}"]`); console.log('-', await row(id));
  await p.click('#clearMeal'); await p.click('.chip[data-id="tomato"]');
  for (let i=0;i<3;i++){ await p.click('[data-up="tomato"]'); console.log('builtin +', await row('tomato')); }
  await p.screenshot({ path: '/tmp/lim.png' });
  console.log(errs); await b.close(); })();
