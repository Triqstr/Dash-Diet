const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#have'); await p.waitForTimeout(200); await p.click('#addBox summary');
  const add = async (name, form, qty, unit, kcal, carb, na, k, other) => {
    await p.fill('#addForm [name=name]', name); await p.selectOption('#addForm [name=form]', form); await p.selectOption('#addForm [name=group]','starch');
    await p.fill('#addForm [name=qty]', qty); await p.selectOption('#addForm [name=unit]', unit); if (other) await p.fill('#addForm [name=unitOther]', other);
    await p.fill('#addForm [name=kcal]', kcal); await p.fill('#addForm [name=carb]', carb); await p.fill('#addForm [name=na]', na); await p.fill('#addForm [name=k]', k);
    await p.click('#addForm button[type=submit]'); console.log(await p.textContent('#addMsg'));
  };
  await add('Sweet potatoes', 'Fresh', '1', 'each:medium', '103', '24', '41', '542');
  const id = await p.$eval('.hitem:has-text("Sweet potatoes, fresh") input', e=>e.dataset.h);
  await p.click(`[data-again="${id}"]`); console.log('prefill', await p.inputValue('#addForm [name=name]'), await p.textContent('#addMsg'));
  await add('Sweet potatoes', 'Canned', '2/3', 'cup', '120', '28', '60', '250');
  await add('Hash brown', '', '1', 'each:other', '150', '15', '290', '200', 'patty');
  console.log('list', await p.$$eval('.hitem', l=>l.filter(x=>/Sweet|Hash/.test(x.innerText)).map(x=>x.innerText.replace(/\s+/g,' '))));
  await p.goto(u+'#meal'); await p.click('#clearMeal');
  for (const n of ['Sweet potatoes, fresh','Hash brown']) { const i = await p.$eval(`.chip:has-text("${n}")`, e=>e.dataset.id); await p.click(`.chip[data-id="${i}"]`); }
  console.log('portions', await p.$$eval('#portions li .amt', l=>l.map(x=>x.innerText)));
  const sp = await p.$eval('.chip:has-text("Sweet potatoes, fresh")', e=>e.dataset.id); await p.click(`[data-up="${sp}"]`); console.log('after +', await p.$$eval('#portions li .amt', l=>l.map(x=>x.innerText)));
  await p.goto(u+'#facts'); await p.fill('#fq','sweet'); console.log('facts', await p.$$eval('#factTable tbody tr', r=>r.map(x=>x.innerText.replace(/\s+/g,' ').slice(0,60))));
  console.log(errs); await b.close(); })();
