// Typing a new time digit by digit (as a person does) must work, in light and dark mode.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u = 'file://' + process.argv[2]; let fails = 0;
  for (const scheme of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 }, colorScheme: scheme }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(u + '#log'); await p.waitForTimeout(200);
    await p.selectOption('#snackPick', 'sn_icecream'); await p.fill('#snackAmt', '1'); await p.click('#snackLog'); await p.waitForTimeout(200);
    await p.focus('.ltime'); for (const k of ['0', '7', '1', '5', 'A']) await p.keyboard.press(k);
    await p.keyboard.press('Tab'); await p.waitForTimeout(200);
    const v = await p.inputValue('.ltime'); const ok = v === '07:15';
    const col = await p.$eval('.ltime', e => { const s = getComputedStyle(e); return [s.color, s.backgroundColor]; });
    const lum = c => { const [r, g, bb] = c.match(/\d+/g).map(Number); return (r * 299 + g * 587 + bb * 114) / 1000; };
    const contrast = Math.abs(lum(col[0]) - lum(col[1])) > 100;
    console.log(scheme, 'time', v, ok ? 'ok' : 'FAIL', 'colors', col.join(' on '), contrast ? 'ok' : 'FAIL', errs);
    if (!ok || !contrast || errs.length) fails++;
    await p.close(); }
  console.log('fails', fails); await b.close(); })();
