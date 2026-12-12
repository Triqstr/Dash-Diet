const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 400, height: 850 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#have'); await p.waitForTimeout(300);
  for (const q of ['brocoli','sweet pot','Peaches','strawbery','chiken','grnd beef','egg','oats','tomatos','pb','pnut butter','blue','xyzzy','Green Beans','cheeze']) {
    await p.fill('#gq', q); console.log(q.padEnd(12), '->', (await p.$$eval('#gqHits button', l=>l.map(x=>x.innerText))).slice(0,4).join(' | ') || await p.textContent('#gqHits'));
  }
  await p.fill('#gq','brocoli'); await p.press('#gq','Enter'); await p.waitForTimeout(800);
  const vis = await p.$eval('#h-broccoli', e=>{const r=e.getBoundingClientRect(); return [Math.round(r.top), e.classList.contains('flash')];}); console.log('jump', vis);
  await p.screenshot({ path: '/tmp/gsearch.png' });
  await p.goto(u+'#have'); await p.fill('#gq','pea'); await p.screenshot({ path: '/tmp/gsearch2.png' });
  console.log(errs); await b.close(); })();
