const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 390, height: 900 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#shop');
  await p.fill('#shopAdd [name=item]','Ground beef, 90% lean'); await p.click('#shopAdd button');
  await p.fill('#shopAdd [name=item]','Paper towels'); await p.click('#shopAdd button');
  // John's own price for ground beef
  await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('dashdiet'))||'{}'));});
  const pin = (await p.$$('#shopList input[inputmode=decimal], #shopList input[type=number]'))[0]; await pin.fill('5'); await pin.dispatchEvent('change'); await pin.dispatchEvent('input'); await p.waitForTimeout(100);
  await p.click('#spBox summary'); await p.setInputFiles('#spFile', process.argv[3] || __dirname + '/samples/store-prices.json'); await p.waitForTimeout(300);
  console.log(await p.$eval('#spPreview',e=>e.innerText));
  await p.click('#spBlanks'); await p.waitForTimeout(200);
  console.log(await p.$eval('#spPreview',e=>e.innerText));
  console.log(await p.$eval('#shopList',e=>e.innerText.slice(0,500)));
  await p.fill('#spText','{"kind":"x"}'); await p.click('#spCheck'); console.log(await p.$eval('#spPreview',e=>e.innerText));
  await p.reload(); await p.waitForTimeout(200);
  console.log('after reload', await p.$$eval('#shopList input, #shopList textarea', a=>a.map(x=>x.value).filter(Boolean).join(' | ').slice(0,300)));
  await p.screenshot({path:'/tmp/shots/sp.png', fullPage:true});
  console.log(errs); await b.close(); })();
