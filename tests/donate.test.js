const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  await p.goto(u+'#help'); await p.waitForTimeout(300);
  console.log(await p.$$eval('a.donate', l=>l.map(a=>a.href+' visible:'+!!a.offsetParent)));
  await p.$eval('.foot', e=>e.scrollIntoView()); await p.screenshot({path:'/tmp/donate.png'}); await b.close(); })();
