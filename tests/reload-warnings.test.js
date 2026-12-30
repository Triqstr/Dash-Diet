// Same meal must give the same warnings after a reload, before and after logging it.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch();
  const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  const snap = async () => JSON.stringify({sum: await p.$eval('#plateSum',e=>e.innerText), warn: await p.$eval('#mealWarn',e=>e.innerText), rows: await p.$$eval('#portions li .amt', l=>l.map(x=>x.innerText))});
  let fails = 0; const same = (a,b,t) => { if (a!==b) { fails++; console.log('FAIL', t, '\n  ', a, '\n  ', b); } else console.log('ok', t); };
  await p.goto(u+'#meal'); await p.waitForTimeout(300);
  await p.click('#clearMeal');
  for (const id of ['milk','cheese','peanut_butter','coffee']) await p.click(`.chip[data-id="${id}"]`);
  for (let i=0;i<3;i++) await p.click('[data-up="peanut_butter"]');
  for (let i=0;i<2;i++) await p.click('[data-up="coffee"]');
  const a = await snap();
  await p.reload(); await p.waitForTimeout(300); same(a, await snap(), 'reload keeps warnings');
  await p.click('#ateIt'); await p.waitForTimeout(100); same(a, await snap(), 'logging does not double count');
  await p.goto(u+'#log'); await p.goto(u+'#meal'); await p.waitForTimeout(100); same(a, await snap(), 'tab away and back');
  await p.reload(); await p.waitForTimeout(300); same(a, await snap(), 'reload after logging');
  await p.click('#ateIt'); await p.waitForTimeout(100); const w = await p.$eval('#mealWarn',e=>e.innerText);
  const counted = /already logged for today/.test(w); if (!counted) fails++;
  console.log(counted ? 'ok second log of same meal counts the first one' : 'FAIL no daily warning after eating twice: '+w);
  await p.goto(u+'#plan'); await p.fill('input[name=phCap]','250'); await p.press('input[name=phCap]','Tab');
  console.log(await p.inputValue('input[name=phCap]') === '300' ? 'ok clamped value shown' : 'FAIL clamp');
  console.log('errors', errs, 'fails', fails); await b.close(); process.exit(fails ? 1 : 0);
})();
