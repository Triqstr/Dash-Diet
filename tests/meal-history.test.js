// Meal history: a meal on Build a meal for an hour is saved; entries older than 2 days are cleared; Use again and I ate this work.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u = 'file://' + process.argv[2]; let fails = 0; const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fails++; };
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.addInitScript(() => { if (window.__shift == null) { const real = Date.now; const off = +(sessionStorage.getItem('off') || 0); Date.now = () => real() + off; const R = Date; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }; window.__shift = off; } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(u + '#meal'); await p.evaluate(() => { localStorage.setItem('dashdiet.v1', JSON.stringify({ profile: {}, meal: ['chicken', 'green_beans', 'rice'], have: ['chicken', 'green_beans', 'rice'] })); }); await p.reload(); await p.waitForTimeout(300);
  const meal = await p.evaluate(() => JSON.parse(localStorage.getItem('dashdiet.v1')).meal);
  console.log('meal', meal);
  await p.reload(); await p.waitForTimeout(300);
  ok((await p.$$('#mealHist [data-huse]')).length === 0 && /Empty for now/.test(await p.$eval('#mealHist', e => e.textContent)), 'not saved before an hour, empty note shows');
  // jump ahead 61 minutes
  await p.evaluate(() => sessionStorage.setItem('off', String(61 * 60e3))); await p.reload(); await p.waitForTimeout(400);
  const t = await p.$eval('#mealHist', e => e.innerText);
  ok(/Meal history/.test(t) && /Chicken/.test(t), 'saved after an hour: ' + t.slice(0, 80).replace(/\n/g, ' '));
  await p.reload(); await p.waitForTimeout(300);
  ok((await p.$$('#mealHist [data-huse]')).length === 1, 'only saved once');
  await p.click('#clearMeal').catch(() => {}); await p.waitForTimeout(100);
  await p.click('#mealHist [data-huse]'); await p.waitForTimeout(100);
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('dashdiet.v1')).meal)).length === meal.length, 'use again restores meal');
  await p.click('#mealHist [data-hate]'); await p.waitForTimeout(100);
  ok(/Logged for/.test(await p.textContent('#histMsg')), 'logged from history');
  // jump 2 days + 2 hours: cleared
  await p.evaluate(() => sessionStorage.setItem('off', String((2 * 24 + 2) * 3600e3))); await p.reload(); await p.waitForTimeout(400);
  const hs = await p.evaluate(() => JSON.parse(localStorage.getItem('dashdiet.v1')).mealHist.map(h => h.at));
  ok(hs.every(a => Date.now() - a < 2 * 864e5), 'old entries cleared (' + hs.length + ' left)');
  ok(!errs.length, 'no errors ' + errs.join('; '));
  console.log('fails', fails); await b.close(); })();
