// After reopening, the browser asks again for the folder: the first tap anywhere should re-ask and sync,
// and an item edited on two devices keeps the latest edit.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'); const root = process.argv[2];
(async () => { const b = await chromium.launch(); let fails = 0; const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fails++; };
  const ctx = await b.newContext({ viewport: { width: 1000, height: 900 } });
  await ctx.route('https://triqstr.github.io/Dash-Diet/**', r => { let u = new URL(r.request().url()).pathname.replace('/Dash-Diet/', ''); if (!u) u = 'index.html';
    const f = path.join(root, u); r.fulfill({ status: 200, contentType: u.endsWith('.js') ? 'text/javascript' : u.endsWith('.css') ? 'text/css' : 'text/html', body: fs.existsSync(f) ? fs.readFileSync(f) : '' }); });
  await ctx.route('https://accounts.google.com/**', r => r.abort()); await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
  await ctx.addInitScript(() => {
    window.showDirectoryPicker = async () => { const r = await navigator.storage.getDirectory(); return r.getDirectoryHandle('Sync', { create: true }); };
    // like Chrome after a restart: permission is "prompt" until requestPermission runs during a tap
    let ok = sessionStorage.getItem('granted') === '1';
    const P = FileSystemHandle.prototype;
    P.queryPermission = async () => ok ? 'granted' : 'prompt';
    P.requestPermission = async () => { ok = navigator.userActivation && navigator.userActivation.isActive; window.__asked = (window.__asked || 0) + 1; return ok ? 'granted' : 'prompt'; };
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const readSync = () => p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Sync'); return (await (await d.getFileHandle('my-diet-helper-sync.json')).getFile()).text(); });
  await p.goto('https://triqstr.github.io/Dash-Diet/#settings'); await p.waitForTimeout(400);
  await p.evaluate(() => { const w = document.querySelector('#welcomeSkip'); if (w && w.offsetParent) w.click(); });
  await p.evaluate(() => { location.hash = 'settings'; }); await p.waitForTimeout(200);
  await p.click('#fsChoose'); await p.waitForTimeout(800);
  ok(/Synced/.test(await p.$eval('#fsMsg', e => e.innerText)), 'first sync');
  // reopen: permission back to "prompt"
  await p.reload(); await p.waitForTimeout(800);
  await p.evaluate(() => Store.set({ shop: (Store.get().shop || []).concat({ id: 'x1', name: 'Made after reopening', qty: '' }) })); await p.waitForTimeout(3600);
  ok(!(await readSync()).includes('Made after reopening'), 'nothing written before a tap (browser needs OK)');
  await p.mouse.click(500, 600); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => window.__asked) >= 1, 'first tap asked again');
  ok((await readSync()).includes('Made after reopening'), 'change written after the tap');
  // per-item: older edit on this device beats nothing, newer remote edit of another item merges in
  const t = JSON.parse(await readSync()); const it = t.data.shop.find(x => x.id === 'x1');
  await p.evaluate(() => Store.set({ shop: Store.get().shop.map(x => x.id === 'x1' ? Object.assign({}, x, { qty: 'local edit' }) : x) }));
  const remote = JSON.parse(JSON.stringify(t)); remote.data.savedAt = Date.now() + 60000; remote.data.shop = remote.data.shop.map(x => x.id === 'x1' ? Object.assign({}, x, { _t: it._t }) : x);
  await p.evaluate(r => Store.mergeIn(r.data), remote);
  ok((await p.evaluate(() => Store.get().shop.find(x => x.id === 'x1').qty)) === 'local edit', 'newer local item edit kept over a newer-saved remote copy');
  ok(!errs.length, 'no errors ' + errs.join('; '));
  console.log('fails', fails); await b.close(); })();
// folder moved or deleted while the app is open: the pill must stop saying Synced within a check
(async () => { const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'); const b = await chromium.launch(); const root = process.argv[2]; const fs = require('fs'), path = require('path');
  const ctx = await b.newContext(); await ctx.route('https://triqstr.github.io/Dash-Diet/**', r => { let u = new URL(r.request().url()).pathname.replace('/Dash-Diet/', ''); if (!u) u = 'index.html'; const f = path.join(root, u); r.fulfill({ status: 200, contentType: u.endsWith('.js') ? 'text/javascript' : u.endsWith('.css') ? 'text/css' : 'text/html', body: fs.existsSync(f) ? fs.readFileSync(f) : '' }); });
  await ctx.route('https://accounts.google.com/**', r => r.abort()); await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
  await ctx.addInitScript(() => { window.showDirectoryPicker = async () => { const r = await navigator.storage.getDirectory(); return r.getDirectoryHandle('Moved', { create: true }); }; });
  await ctx.clock && ctx.clock.install && await ctx.clock.install();
  const p = await ctx.newPage(); await p.goto('https://triqstr.github.io/Dash-Diet/#plan'); await p.waitForTimeout(300);
  await p.evaluate(() => { const w = document.querySelector('#welcomeSkip'); if (w && w.offsetParent) w.click(); location.hash = 'settings'; }); await p.waitForTimeout(200);
  await p.click('#fsChoose'); await p.waitForTimeout(800);
  const before = await p.$eval('#syncPill', e => e.innerText);
  await p.evaluate(async () => { const r = await navigator.storage.getDirectory(); await r.removeEntry('Moved', { recursive: true }); });
  if (ctx.clock && ctx.clock.runFor) await p.clock.runFor(21000); await p.waitForTimeout(800);
  const after = await p.$eval('#syncPill', e => e.innerText), msg = await p.$eval('#fsMsg', e => e.innerText);
  console.log((/Synced/.test(before) && !/Synced/.test(after) ? 'ok' : 'FAIL') + ' moved folder: pill ' + before + ' -> ' + after + ' | ' + msg.slice(0, 120));
  await b.close(); })();
