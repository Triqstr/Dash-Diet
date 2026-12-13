const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  for (const w of [390,1280]) { const p = await b.newPage({ viewport: { width: w, height: 600 } });
  await p.goto(u+'#shop'); for (const n of ['Chicken breast, skinless','Soft margarine (non-hydrogenated)']) { await p.fill('#shopAdd [name=item]',n); await p.click('#shopAdd button'); }
  await p.evaluate(()=>scrollTo(0,0)); await p.fill('#sq','mar'); await p.waitForTimeout(100); await p.evaluate(()=>scrollTo(0,0));
  await p.screenshot({path:'/tmp/shots/sqtop-'+w+'.png'}); await p.close(); } await b.close(); })();
