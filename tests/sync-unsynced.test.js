const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs=require('fs'), path=require('path'); const root=process.argv[2];
(async () => { const b = await chromium.launch(); 
 for (const exp of [3600, 30]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 } });
  await ctx.route('https://triqstr.github.io/Dash-Diet/**', r => { let u=new URL(r.request().url()).pathname.replace('/Dash-Diet/',''); if(!u) u='index.html';
    const f=path.join(root,u); const ct=u.endsWith('.js')?'text/javascript':u.endsWith('.css')?'text/css':'text/html';
    r.fulfill({status: fs.existsSync(f)?200:404, contentType:ct, body: fs.existsSync(f)?fs.readFileSync(f):''}); });
  await ctx.route('https://accounts.google.com/**', r => r.fulfill({status:200, contentType:'text/javascript', body:'window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>setTimeout(()=>o.callback({access_token:"t",expires_in:'+exp+'}),10)})}}};'}));
  let ups=0; await ctx.route('https://www.googleapis.com/**', r => { const u=r.request().url(); if (u.includes('upload')) { ups++; return r.fulfill({status:200, contentType:'application/json', body:'{"id":"f1"}'}); } r.fulfill({status:200, contentType:'application/json', body:'{"files":[]}'}); });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('https://triqstr.github.io/Dash-Diet/#shop'); await p.waitForTimeout(400);
  await p.evaluate(() => { window.Sync.start(); }); await p.waitForTimeout(500);
  console.log('exp',exp,'after sign-in', await p.$eval('#syncPill',e=>e.innerText), 'ups', ups);
  await p.fill('#shopAdd [name=item]','Test item'); await p.click('#shopAdd button'); await p.waitForTimeout(4800);
  console.log('after change', await p.$eval('#syncPill',e=>e.innerText), 'ups', ups);
  console.log(errs); await ctx.close(); }
  await b.close(); })();
