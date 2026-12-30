const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
(async () => { const dir = process.argv[2]; const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 800 } }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  let served = 0;
  await p.route('https://triqstr.github.io/**', async route => {
    const u = new URL(route.request().url()); let f = u.pathname.replace('/Dash-Diet/', '') || 'index.html';
    let body = fs.readFileSync(path.join(dir, f));
    if (f === 'index.html' && u.searchParams.get('check')) { served++; body = body.toString().replace(/name="app-version" content="[^"]+"/, 'name="app-version" content="99.99"'); }
    const type = f.endsWith('.js') ? 'application/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html';
    route.fulfill({ status: 200, contentType: type, body });
  });
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await p.route('https://accounts.google.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await p.goto('https://triqstr.github.io/Dash-Diet/#shop'); await p.waitForTimeout(800);
  console.log('version shown', await p.textContent('#appVer'), 'checks', served, 'bar', await p.isVisible('#updateBar'), await p.textContent('#updateBar'));
  await p.screenshot({ path: '/tmp/update.png' });
  await p.click('#doUpdate'); await p.waitForTimeout(500); console.log('url after', p.url());
  console.log(errs); await b.close(); })();
