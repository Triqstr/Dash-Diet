const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#plan'); await p.waitForTimeout(300);
  await p.check('#v-plan input[name=kidney]').catch(()=>{});
  await p.goto(u+'#meal'); await p.click('#clearMeal');
  // log a big potassium day
  for (const id of ['potato','beans','orange','milk']) await p.click(`.chip[data-id="${id}"]`);
  for (let i=0;i<3;i++){ for (let j=0;j<4;j++) { await p.click('[data-up="potato"]'); await p.click('[data-up="beans"]'); } await p.click('#ateIt'); await p.click('#clearMeal'); for (const id of ['potato','beans','orange','milk']) await p.click(`.chip[data-id="${id}"]`); }
  await p.click('#clearMeal');
  for (const id of ['oatmeal','blueberries','eggs']) await p.click(`.chip[data-id="${id}"]`);
  const w = () => p.$eval('#mealWarn', e=>e.innerText.replace(/\n+/g,' / '));
  console.log('TODAY:', await w());
  await p.selectOption('#planDay','1'); console.log('TOMORROW:', await w() || '(no warnings)');
  await p.click('#ateIt'); console.log('msg', await p.textContent('#ateMsg'));
  await p.reload(); await p.waitForTimeout(300); console.log('after reload', await p.inputValue('#planDay'));
  await p.selectOption('#planDay','pick'); console.log('pick', await p.inputValue('#planDate'), await p.isVisible('#planDate'));
  await p.selectOption('#planDay','0'); await p.screenshot({path:'/tmp/planday.png'});
  await p.goto(u+'#log'); console.log('log today meals', await p.$$eval('#logMeals > li', l=>l.length));
  console.log(errs); await b.close(); })();
