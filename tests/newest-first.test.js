const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 390, height: 900 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#meal'); await p.waitForTimeout(300); const cm=await p.$('#clearMeal'); if (cm) await cm.click();
  const names = () => p.$$eval('#portions li', a => a.map(x => (x.querySelector('b,strong,.fname')||x).textContent.trim().slice(0,22)));
  for (const id of ['chicken','rice','green_beans','apple']) { await p.click('#chips [data-id='+id+']'); await p.waitForTimeout(150); console.log('after', id, '->', (await names())[0]); }
  console.log(await names());
  console.log(errs); await b.close(); })();
