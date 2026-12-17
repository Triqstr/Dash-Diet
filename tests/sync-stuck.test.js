const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs=require('fs'), path=require('path'); const root=process.argv[2];
let drive=null;
async function dev(b, hangFirst) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 } });
  await ctx.route('https://triqstr.github.io/Dash-Diet/**', r => { let u=new URL(r.request().url()).pathname.replace('/Dash-Diet/',''); if(!u) u='index.html';
    const f=path.join(root,u); const ct=u.endsWith('.js')?'text/javascript':u.endsWith('.css')?'text/css':'text/html';
    r.fulfill({status: fs.existsSync(f)?200:404, contentType:ct, body: fs.existsSync(f)?fs.readFileSync(f):''}); });
  await ctx.route('https://accounts.google.com/**', r => r.fulfill({status:200, contentType:'text/javascript', body:'window.__n=0;window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>{ if('+hangFirst+' && !window.__n++) return; setTimeout(()=>o.callback({access_token:"t",expires_in:3600}),10);}})}}};'}));
  await ctx.route('https://www.googleapis.com/**', async r => { const q=r.request(), u=q.url();
    if (u.includes('upload')) { let body=q.postData()||''; if (body.includes('--dashsync')) body=body.split('\r\n\r\n')[2].split('\r\n--')[0]; drive=body; return r.fulfill({status:200, contentType:'application/json', body:'{"id":"f1"}'}); }
    if (u.includes('alt=media')) return r.fulfill({status:200, contentType:'application/json', body: drive||'{}'});
    r.fulfill({status:200, contentType:'application/json', body: JSON.stringify({files: drive?[{id:'f1'}]:[]})}); });
  const p = await ctx.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); return p;
}
(async () => { const b = await chromium.launch();
  const A = await dev(b, true); await A.goto('https://triqstr.github.io/Dash-Diet/#meal'); await A.waitForTimeout(400);
  await A.evaluate(()=>{const w=document.querySelector('#welcomeSkip'); if(w&&w.offsetParent) w.click();});
  await A.evaluate(() => { window.Sync.start(); }); await A.waitForTimeout(700); console.log('A first (hung)', await A.$eval('#syncPill',e=>e.innerText));
  await A.waitForTimeout(5500); await A.evaluate(() => { window.Sync.start(); }); await A.waitForTimeout(800); console.log('A after tap', await A.$eval('#syncPill',e=>e.innerText));
  await A.goto('https://triqstr.github.io/Dash-Diet/#meal'); await A.waitForTimeout(300);
  for (const id of ['chicken','rice','green_beans']) { const c=await A.$('#chips [data-id='+id+']'); if (c) await c.click(); }
  await A.waitForTimeout(300); const mealA = await A.evaluate(()=>JSON.stringify(Store.get().meal));
  await A.evaluate(() => { window.Sync.start(); }); await A.waitForTimeout(1500); console.log('A meal', mealA, await A.$eval('#syncPill',e=>e.innerText));
  const B = await dev(b, false); await B.goto('https://triqstr.github.io/Dash-Diet/#meal'); await B.waitForTimeout(400);
  await B.evaluate(()=>{const w=document.querySelector('#welcomeSkip'); if(w&&w.offsetParent) w.click();});
  await B.evaluate(() => { window.Sync.start(); }); await B.waitForTimeout(1500);
  console.log('B meal', await B.evaluate(()=>JSON.stringify(Store.get().meal)), await B.$eval('#portions',e=>e.innerText.split('\n').filter(Boolean).slice(0,3).join(' | ')));
  await b.close(); })();
