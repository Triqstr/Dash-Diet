// Recipe ideas: add your own recipe, it portions, survives reload, can be changed and deleted.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u = 'file://' + process.argv[2]; let fails = 0; const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fails++; };
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(u + '#recipes'); await p.waitForTimeout(300);
  await p.click('#recEditSum');
  await p.fill('#recForm [name=name]', 'Test chicken bowl');
  for (const q of ['chiken', 'green beans', 'rice']) { await p.fill('#recQ', q); await p.waitForTimeout(50); await p.press('#recQ', 'Enter'); }
  ok((await p.$$('#recIng [data-recrm]')).length === 3, 'three ingredients added (typo ok)');
  await p.fill('#recForm [name=other]', '1 tbsp vinegar'); await p.fill('#recForm [name=extras]', 'garlic, pepper'); await p.fill('#recForm [name=steps]', 'Cook it.\nEat it.');
  await p.click('#recForm button[type=submit]'); await p.waitForTimeout(100);
  await p.reload(); await p.waitForTimeout(300);
  const card = p.locator('.rcard', { hasText: 'Test chicken bowl' });
  ok(await card.count() === 1, 'card shows after reload');
  const t = await card.innerText(); ok(/my recipe/i.test(t) && /Also: 1 tbsp vinegar/.test(t) && /deck of cards/.test(t), 'portioned with extras');
  await card.locator('[data-redit]').click(); ok(await p.inputValue('#recForm [name=name]') === 'Test chicken bowl', 'edit fills form');
  await p.fill('#recForm [name=name]', 'Test chicken bowl 2'); await p.click('#recForm button[type=submit]'); await p.waitForTimeout(100);
  ok(await p.locator('.rcard', { hasText: 'Test chicken bowl 2' }).count() === 1 && await p.locator('.rcard h3', { hasText: /^Test chicken bowl$/ }).count() === 0, 'renamed, not duplicated');
  await p.locator('.rcard', { hasText: 'Test chicken bowl 2' }).locator('[data-r]').click(); await p.waitForTimeout(200);
  ok((await p.evaluate(() => location.hash)) === '#meal', 'portion goes to Build a meal');
  await p.goto(u + '#recipes'); await p.waitForTimeout(200);
  await p.locator('.rcard', { hasText: 'Test chicken bowl 2' }).locator('[data-redit]').click(); await p.click('#recDel'); await p.waitForTimeout(100);
  ok(await p.locator('.rcard', { hasText: 'Test chicken bowl' }).count() === 0, 'deleted');
  ok(!errs.length, 'no errors ' + errs.join('; '));
  console.log('fails', fails); await b.close(); })();
// typed-but-not-tapped ingredient, and a recipe with only free-text ingredients, both save
(async () => { const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'); const b = await chromium.launch(); const u = 'file://' + process.argv[2]; let fails = 0; const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fails++; };
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(u + '#recipes'); await p.waitForTimeout(300);
  await p.click('#recEditSum'); await p.fill('#recForm [name=name]', 'Typed only'); await p.fill('#recQ', 'chicken'); await p.click('#recForm button[type=submit]'); await p.waitForTimeout(100);
  const c1 = p.locator('.rcard', { hasText: 'Typed only' }); ok(await c1.count() === 1 && /deck of cards/.test(await c1.innerText()), 'typed ingredient added on save');
  ok(/Saved Typed only/.test(await p.textContent('#recSaved')), 'saved note shows');
  await p.click('#recEditSum'); await p.fill('#recForm [name=name]', 'Free text only'); await p.fill('#recForm [name=other]', '2 cups zzqx stuff'); await p.click('#recForm button[type=submit]'); await p.waitForTimeout(100);
  const c2 = p.locator('.rcard', { hasText: 'Free text only' }); ok(await c2.count() === 1 && await c2.locator('[data-r]').count() === 0, 'saves without food-list foods, no portion button');
  ok(!errs.length, 'no errors ' + errs.join('; ')); console.log('fails2', fails); await b.close(); })();
