const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 390, height: 900 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  const count = async () => { await p.goto(u+'#grocery'); await p.waitForTimeout(150); return p.$$eval('.tag.pref', a => a.length); };
  console.log('default', await count()); await p.goto(u+'#plan'); await p.uncheck('[name=kidney]'); await p.waitForTimeout(100); console.log('nothing', await count());
  for (const c of ['kidney','lymph','diabetes']) { await p.goto(u+'#plan'); await p.check('[name='+c+']'); await p.waitForTimeout(100); console.log('+'+c, await count()); }
  console.log(await p.$eval('.tag.pref', e => e.title));
  await p.screenshot({path:'/tmp/shots/pref.png'});
  console.log(errs); await b.close(); })();
