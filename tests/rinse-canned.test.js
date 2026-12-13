const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 390, height: 900 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#grocery'); await p.waitForTimeout(150);
  console.log('grocery tags', await p.$$eval('#haveList .tag.rinse', a => a.map(x=>x.closest('.hrow').id+':'+x.textContent).join(' ')));
  await p.goto(u+'#meal'); await p.waitForTimeout(300);
  for (const id of ['tuna','beans','rice']) { await p.fill('#q',''); const c = await p.$('#chips [data-id='+id+'], [data-id='+id+']'); if (c) await c.click(); else console.log('no chip',id); }
  await p.waitForTimeout(200);
  console.log('note', await p.$eval('#mealNotes',e=>e.innerText).catch(()=>'-'));
  await p.goto(u+'#shop'); await p.fill('#shopAdd [name=item]','Canned diced tomatoes'); await p.click('#shopAdd button');
  console.log('shop', await p.$$eval('#shopList .tag.rinse', a=>a.map(x=>x.textContent)));
  await p.screenshot({path:'/tmp/shots/rinse.png'});
  console.log(errs); await b.close(); })();
