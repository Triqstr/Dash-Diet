// Warnings for daily carbs and weekly sweets: on Build a meal (even with nothing logged yet), on Log a snack (before and after).
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u = 'file://' + process.argv[2]; let fails = 0; const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fails++; };
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const today = await p.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
  // 4 sweets already this week, 170 g carbs today (limit 60 x 3 = 180)
  const log = [{ id: 'm1', date: today, time: '08:00', items: [{ id: 'x', name: 'Test', group: 'grain', serv: 1, kcal: 600, carb: 170, na: 100 }] },
    { id: 's1', date: today, time: '09:00', snack: true, items: [{ id: 'sn_icecream', name: 'Ice cream', group: 'sweet', serv: 4.5, kcal: 100, carb: 0 }] }];
  await p.goto(u + '#log'); await p.evaluate(l => localStorage.setItem('dashdiet.v1', JSON.stringify({ profile: { carbLimit: true, carbCap: 60, meals: 3, sweetWeek: 5 }, log: l })), log); await p.reload(); await p.waitForTimeout(300);
  await p.selectOption('#snackPick', 'sn_icecream'); await p.fill('#snackAmt', '1'); await p.waitForTimeout(100);
  const pre = await p.textContent('#snackPreview'); ok(/would put you over .*limit for sweets/.test(pre) && /carbs/.test(pre), 'preview warns: ' + pre.slice(-140));
  await p.click('#snackLog'); await p.waitForTimeout(100);
  const msg = await p.textContent('#snackMsg'); ok(/This snack put you over/.test(msg) && /sweets/.test(msg), 'after logging warns');
  await p.goto(u + '#meal'); await p.waitForTimeout(300);
  const mw = await p.$eval('#mealWarn', e => e.innerText); ok(/already over this week's limit for sweets/.test(mw) && /carbs/.test(mw), 'Build a meal warns about week sweets and day carbs: ' + mw.replace(/\n/g, ' | ').slice(0, 200));
  // fresh day, nothing logged: a big carb meal still warns about the day
  await p.evaluate(() => localStorage.setItem('dashdiet.v1', JSON.stringify({ profile: { carbLimit: true, carbCap: 10, meals: 1 }, meal: ['rice', 'pasta'], adj: { rice: 3, pasta: 3 } }))); await p.reload(); await p.waitForTimeout(300);
  const mw2 = await p.$eval('#mealWarn', e => e.innerText); ok(/daily limit for .*carbs/.test(mw2), 'nothing logged yet still warns: ' + mw2.replace(/\n/g, ' | ').slice(0, 160));
  // jelly on Build a meal counts toward the weekly sweets limit
  await p.evaluate(t => localStorage.setItem('dashdiet.v1', JSON.stringify({ profile: { sweetWeek: 5 }, meal: ['jam', 'chicken'], adj: { jam: 1 }, log: [{ id: 's9', date: t, time: '08:00', snack: true, items: [{ id: 'sn', name: 'Cookies', group: 'sweet', serv: 5, kcal: 0 }] }] })), today); await p.reload(); await p.waitForTimeout(300);
  const mw3 = await p.$eval('#mealWarn', e => e.innerText); ok(/week's limit for sweets/.test(mw3), 'jelly warns about weekly sweets: ' + mw3.replace(/\n/g, ' | ').slice(0, 160));
  ok(!errs.length, 'no errors ' + errs.join('; '));
  console.log('fails', fails); await b.close(); })();
