const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u='file://'+process.argv[2];
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await p.goto(u+'#shop'); await p.click('#spBox summary'); await p.setInputFiles('#spFile', process.argv[3] || __dirname + '/samples/item-list.json'); await p.waitForTimeout(300); await p.click('#spAdd');
  await p.goto(u+'#have'); await p.waitForTimeout(200);
  console.log(await p.$$eval('[data-mode]', a=>a.map(x=>x.dataset.mode+':'+x.getAttribute('aria-pressed')+':'+!!x.offsetParent).join(' ')));
  await p.click('[data-mode=shop]'); await p.waitForTimeout(200);
  console.log('ticked', await p.$$eval('#haveList input[data-h]:checked',a=>a.map(x=>x.dataset.h).join(',')));
  await b.close(); })();
