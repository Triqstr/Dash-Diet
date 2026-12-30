const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2]; // repo folder
let drive = null; // the one file in the fake app folder
async function mock(ctx) {
  await ctx.route('https://triqstr.github.io/Dash-Diet/**', r => {
    let f = new URL(r.request().url()).pathname.replace('/Dash-Diet/', '') || 'index.html';
    let body = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (f === 'js/sync.js') body = body;
    r.fulfill({ body, contentType: f.endsWith('.css') ? 'text/css' : f.endsWith('.js') ? 'text/javascript' : 'text/html' });
  });
  await ctx.route('https://accounts.google.com/gsi/client', r => r.fulfill({ contentType: 'text/javascript', body:
    'window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>setTimeout(()=>o.callback({access_token:"tok",expires_in:3600}),10)})}}};' }));
  await ctx.route('https://www.googleapis.com/**', async r => {
    const u = new URL(r.request().url()), m = r.request().method();
    if (m === 'GET' && u.pathname === '/drive/v3/files') return r.fulfill({ json: { files: drive ? [{ id: 'F1' }] : [] } });
    if (m === 'GET' && u.pathname === '/drive/v3/files/F1') return r.fulfill({ body: drive, contentType: 'application/json' });
    if (m === 'POST') { const b = r.request().postData(); drive = b.split('\r\n\r\n')[2].split('\r\n--')[0]; return r.fulfill({ json: { id: 'F1' } }); }
    if (m === 'PATCH') { drive = r.request().postData(); return r.fulfill({ json: { id: 'F1' } }); }
    r.fulfill({ status: 404, body: '' });
  });
}
(async () => {
  const b = await chromium.launch(); const U = 'https://triqstr.github.io/Dash-Diet/index.html';
  const pc = await b.newContext(), phone = await b.newContext({ viewport: { width: 390, height: 800 } });
  await mock(pc); await mock(phone);
  const P = await pc.newPage(), Q = await phone.newPage(); const errs = []; [P, Q].forEach(x => x.on('pageerror', e => errs.push(e.message)));
  // PC: log a meal and a weigh-in, sign in
  await P.goto(U + '#plan'); await P.waitForTimeout(300); await P.fill('input[name=carbCap]','75'); await P.press('input[name=carbCap]','Tab');
  await P.goto(U + '#meal'); await P.waitForTimeout(300); await P.click('#ateIt');
  await P.goto(U + '#progress'); await P.fill('#wForm [name=lb]', '349'); await P.click('#wForm button');
  console.log('PC info:', await P.textContent('#syncInfo'));
  await P.goto(U + '#settings'); await P.waitForTimeout(300); // the sync button is on the Settings tab
  await P.click('#syncGo'); await P.waitForTimeout(500); console.log('PC pill', await P.textContent('#syncPill')); console.log('PC:', await P.textContent('#syncMsg'), '| drive has file', !!drive);
  // phone: snack, then sign in -> should get PC data and add its own
  await Q.goto(U + '#log'); await Q.waitForTimeout(300); await Q.click('#snackLog');
  await Q.goto(U + '#settings'); await Q.click('#syncGo'); await Q.waitForTimeout(600);
  console.log('Phone:', await Q.textContent('#syncMsg'), '| weigh-ins', await Q.$$eval('#wList li', l => l.length), '| plan weight', await Q.$eval('input[name=weightLb]', e => e.value), 'carb', await Q.$eval('input[name=carbCap]', e => e.value));
  await Q.goto(U + '#log'); console.log('Phone log entries', await Q.$$eval('#logMeals > li', l => l.length));
  // phone deletes the meal; PC syncs and should lose it too, keep the snack
  const mealDel = await Q.$$('#logMeals [data-unlog]'); await mealDel[0].click(); await Q.waitForTimeout(4600);
  await P.goto(U + '#settings'); await P.waitForTimeout(1200); await P.click('#syncGo'); await P.waitForTimeout(600);
  await P.goto(U + '#log'); console.log('PC log entries after phone delete', await P.$$eval('#logMeals > li', l => l.map(x => x.innerText.split('\n')[0])));
  // file:// copy shows the online link
  const F = await pc.newPage(); await F.goto('file://' + ROOT + '/index.html#settings'); console.log('file copy:', (await F.textContent('#syncInfo')).slice(0, 80), await F.isHidden('#syncBtns'));
  console.log(errs); await b.close();
})();
