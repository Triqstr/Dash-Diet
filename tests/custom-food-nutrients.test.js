const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#have'); await p.waitForTimeout(200); await p.click('#addBox summary');
  await p.fill('#addForm [name=name]','Tater Tots'); await p.selectOption('#addForm [name=group]','starch'); await p.fill('#addForm [name=qty]','9'); await p.selectOption('#addForm [name=unit]','piece');
  await p.fill('#addForm [name=kcal]','160'); await p.fill('#addForm [name=carb]','19'); await p.fill('#addForm [name=k]','410'); await p.fill('#addForm [name=pro]','1.1'); await p.click('#addForm button[type=submit]');
  const id = await p.$eval('.hitem:has-text("Tater Tots") input', e=>e.dataset.h);
  await p.goto(u+'#meal'); await p.click('#clearMeal'); await p.click(`.chip[data-id="${id}"]`);
  const nok = async () => p.$eval('#plateSum .nok', e=>e.innerText).catch(()=> 'none');
  console.log('1:', await nok());
  await p.goto(u+'#have'); await p.click(`[data-ph="${id}"]`); await p.keyboard.type('60'); // type only, don't leave the box
  await p.goto(u+'#meal'); console.log('2:', await nok());
  await p.goto(u+'#have'); await p.fill(`[data-na="${id}"]`, '310'); await p.press(`[data-na="${id}"]`,'Tab');
  await p.goto(u+'#meal'); console.log('3:', await nok(), '|', await p.$eval('#plateSum',e=>e.innerText.split('\n').slice(-1)[0]));
  await p.reload(); await p.waitForTimeout(200); console.log('after reload', await p.$eval('#plateSum',e=>e.innerText.split('\n').slice(-1)[0]));
  console.log(errs); await b.close(); })();
