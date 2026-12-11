const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(); const u='file://'+process.argv[2];
  for (const w of [1280, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(u+'#log'); await p.waitForTimeout(300);
  console.log('options', await p.$$eval('#snackPick option', o=>o.map(x=>x.textContent)));
  console.log('preview', await p.textContent('#snackPreview'));
  await p.fill('#snackAmt','1'); console.log('1 cup', await p.textContent('#snackPreview'));
  await p.click('#snackLog'); console.log(await p.textContent('#snackMsg'));
  await p.selectOption('#snackPick','sn_crackers'); await p.fill('#snackAmt','10'); await p.click('#snackLog');
  console.log('meals', await p.$eval('#logMeals',e=>e.innerText.replace(/\n+/g,' | ')));
  console.log('sweets', (await p.$eval('#weekTotals',e=>e.innerText)).match(/Sweets\n[^\n]*/)[0], '| sodium', (await p.$eval('#dayTotals',e=>e.innerText)).match(/Sodium\n[^\n]*/)[0]);
  // new snack
  await p.selectOption('#snackPick','new');
  const f='#snackForm '; await p.fill(f+'[name=name]','Graham crackers'); await p.fill(f+'[name=qty]','2'); await p.fill(f+'[name=unit]','sheets'); await p.fill(f+'[name=kcal]','130'); await p.fill(f+'[name=carb]','24'); await p.check(f+'[name=sweet]'); await p.click('#snackSave');
  console.log('after save', await p.$eval('#snackPick',e=>e.selectedOptions[0].textContent), await p.textContent('#snackMsg'));
  await p.reload(); await p.waitForTimeout(300);
  console.log('persist', await p.$$eval('#snackPick option', o=>o.length), await p.$$eval('#logMeals > li', l=>l.length));
  await p.screenshot({path:`/tmp/shots/snack-${w}.png`});
  console.log('hscroll', await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth), errs);
  await p.close(); }
  await b.close();
})();
