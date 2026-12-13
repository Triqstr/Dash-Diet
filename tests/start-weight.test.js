const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 390, height: 900 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#plan'); console.log('blank shows:', JSON.stringify(await p.inputValue('[name=startLb]')));
  await p.goto(u+'#progress');
  for (const [d,lb] of [['2026-12-01','360'],['2026-12-06','357'],['2026-12-11','355.3']]) { await p.fill('#wForm [name=date]', d); await p.fill('#wForm [name=lb]', lb); await p.click('#wForm button'); }
  await p.fill('#repEnd','2026-12-13'); await p.dispatchEvent('#repEnd','change');
  console.log('--- no start set'); console.log((await p.$eval('#report',e=>e.innerText)).split('Weight')[1].slice(0,300));
  await p.goto(u+'#plan'); await p.fill('[name=startLb]','400'); await p.dispatchEvent('[name=startLb]','change'); await p.dispatchEvent('[name=startLb]','input');
  const sv = await p.$('#planForm button[type=submit], #planSave'); if (sv) await sv.click();
  await p.goto(u+'#plan'); console.log('saved shows:', await p.inputValue('[name=startLb]'));
  await p.goto(u+'#progress'); await p.fill('#repEnd','2026-12-13'); await p.dispatchEvent('#repEnd','change');
  console.log('--- start 400'); console.log((await p.$eval('#report',e=>e.innerText)).split('Weight')[1].slice(0,300));
  console.log(await p.$eval('#wSummary',e=>e.innerText));
  await (await p.$('#wSummary')).screenshot({path:'/tmp/shots/startw.png'});
  console.log(errs); await b.close(); })();
