const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.argv[2] + '#meal'); await p.waitForTimeout(300);
  const ids = await p.$$eval('.chip', c => c.map(x => x.dataset.id));
  const kcal = async () => +(await p.$eval('#plateSum b', e => e.textContent).catch(() => '0')).replace(/,/g, '');
  let bad = 0, steps = 0;
  for (let s = 0; s < 25; s++) {
    await p.click('#clearMeal'); let prev = 0; const seq = [];
    for (let i = 0; i < 6; i++) {
      const id = ids[Math.floor(Math.random() * ids.length)]; if (seq.includes(id)) continue; seq.push(id);
      await p.click(`.chip[data-id="${id}"]`); const k = await kcal(); steps++;
      if (k < prev) { bad++; if (bad < 4) console.log('DROP', seq.join(','), prev, '->', k); }
      prev = k;
    }
  }
  // John's case: breakfast then applesauce
  await p.click('#clearMeal'); for (const id of ['eggs', 'ww_bread', 'margarine', 'coffee']) await p.click(`.chip[data-id="${id}"]`);
  const before = await kcal(); await p.click('.chip[data-id="applesauce"]'); const after = await kcal();
  console.log('breakfast', before, '-> with applesauce', after, '| note:', (await p.$eval('#mealNotes', e => e.innerText)).slice(0, 120));
  await p.click('#rebalance'); console.log('after share evenly', await kcal());
  console.log('steps', steps, 'drops', bad, errs); if (bad || after < before) process.exitCode = 1; await b.close(); })();
