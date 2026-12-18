// Patterns chart on the Medicines tab: four panels on one day axis, hover tip, table view, light and dark.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const b = await chromium.launch(); const u = 'file://' + process.argv[2]; let fails = 0; const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fails++; };
  const key = d => { const x = new Date(Date.now() - d * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const made = (Date.now() - 20 * 864e5).toString(36);
  const st = { profile: { sodiumCap: 2000 }, weights: [], checks: [], log: [], medTaken: [],
    meds: [{ id: 'md_' + made, name: 'Water pill', dose: '40 mg', times: 1 }, { id: 'md_' + (Date.now() - 19 * 864e5).toString(36), name: 'Potassium', dose: '10 mEq', times: 2, kpill: true }] };
  for (let d = 25; d >= 0; d--) {
    st.weights.push({ date: key(d), lb: 260 - d * 0.3 + (d % 5 === 0 ? 2.5 : 0) });
    st.checks.push({ date: key(d), swell: d % 5 === 0 ? 2 : d % 3 === 0 ? 1 : 0, sys: 128, dia: 80 });
    st.log.push({ id: 'm' + d, date: key(d), time: '12:00', items: [{ name: 'Salty test food', big: '1', kcal: 500, na: d % 5 === 1 ? 2600 : 1400, carb: 40 }] });
    if (d <= 20) { st.medTaken.push({ id: key(d) + '|md_' + made + '|0', date: key(d), med: 'md_' + made, n: 0 }); if (d % 4) st.medTaken.push({ id: key(d) + '|md_' + (Date.now() - 19 * 864e5).toString(36) + '|0', date: key(d), med: 'md_' + (Date.now() - 19 * 864e5).toString(36), n: 0 }); }
  }
  for (const scheme of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: +(process.env.W||1100), height: 1000 }, colorScheme: scheme, deviceScaleFactor: 2 });
    await ctx.addInitScript(s => { if (!localStorage.getItem('dashdiet.v1')) localStorage.setItem('dashdiet.v1', s); }, JSON.stringify(st));
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(u + '#meds'); await p.waitForTimeout(400);
    const bars = await p.$$eval('#patChart rect[fill="var(--pat-over)"]', a => a.length);
    ok(bars >= 4, scheme + ' over-limit sodium bars ' + bars);
    ok(await p.$$eval('#patChart polyline', a => a.length) === 1, 'weight line');
    ok((await p.$eval('#patChart', e => e.textContent)).includes("limit 2,000 (dashed)"), 'limit label');
    await p.$eval('#patChart', e => e.scrollIntoView()); const box = await p.$eval('#patChart', e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
    await p.mouse.move(box[0] + box[2] - 20, box[1] + box[3] / 2); await p.waitForTimeout(100);
    const tip = await p.$eval('#patTip', e => e.hidden ? '' : e.innerText);
    ok(/Weight .*lb/.test(tip) && /Missed doses \d of 3/.test(tip), 'tip: ' + tip.replace(/\n/g, ' | '));
    ok((await p.$$eval('#patTable tr', a => a.length)) >= 20, 'table rows');
    await p.$eval('#patCard', e => e.scrollIntoView()); await p.screenshot({ path: require('os').tmpdir() + '/patterns-' + (process.env.W||'') + scheme + '.png', clip: await p.$eval('#patCard', e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: Math.min(r.height, 900) }; }), fullPage: true });
    ok(!errs.length, 'no errors ' + errs.join('; '));
    await ctx.close();
  }
  console.log('fails', fails); await b.close(); })();
