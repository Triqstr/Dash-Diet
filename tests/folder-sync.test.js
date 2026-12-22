const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs=require('fs'), path=require('path'); const root=process.argv[2];
async function dev(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 } });
  await ctx.route('https://triqstr.github.io/Dash-Diet/**', r => { let u=new URL(r.request().url()).pathname.replace('/Dash-Diet/',''); if(!u) u='index.html';
    const f=path.join(root,u); r.fulfill({status:200, contentType: u.endsWith('.js')?'text/javascript':u.endsWith('.css')?'text/css':'text/html', body: fs.existsSync(f)?fs.readFileSync(f):''}); });
  await ctx.route('https://accounts.google.com/**', r=>r.abort()); await ctx.route('https://fonts.googleapis.com/**', r=>r.abort());
  await ctx.addInitScript(() => { window.showDirectoryPicker = async () => { const root = await navigator.storage.getDirectory(); return root.getDirectoryHandle('Sync', { create: true }); }; });
  const p = await ctx.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); p.on('console', m => { if (m.type()==='error') console.log('CONSOLE', m.text()); });
  await p.goto('https://triqstr.github.io/Dash-Diet/#settings'); await p.waitForTimeout(400);
  await p.evaluate(()=>{const w=document.querySelector('#welcomeSkip'); if(w&&w.offsetParent) w.click();});
  return p;
}
const readSync = p => p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Sync'); return (await (await d.getFileHandle('my-diet-helper-sync.json')).getFile()).text(); });
const writeSync = (p, t, name='my-diet-helper-sync.json') => p.evaluate(async ([t, name]) => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Sync', {create:true}); const w = await (await d.getFileHandle(name, {create:true})).createWritable(); await w.write(t); await w.close(); }, [t, name]);
(async () => { const b = await chromium.launch();
  const A = await dev(b), B = await dev(b);
  console.log('pill before', await A.$eval('#syncPill', e=>e.innerText));
  await A.goto('https://triqstr.github.io/Dash-Diet/#shop'); await A.fill('#shopAdd [name=item]','Item from PC'); await A.click('#shopAdd button');
  await A.goto('https://triqstr.github.io/Dash-Diet/#settings'); await A.click('#fsChoose'); await A.waitForTimeout(800);
  console.log('A:', await A.$eval('#fsMsg', e=>e.innerText), '| pill', await A.$eval('#syncPill', e=>e.innerText));
  // "Syncthing" copies A's file to B
  await writeSync(B, await readSync(A));
  await B.goto('https://triqstr.github.io/Dash-Diet/#shop'); await B.fill('#shopAdd [name=item]','Item from phone'); await B.click('#shopAdd button');
  await B.goto('https://triqstr.github.io/Dash-Diet/#settings'); await B.click('#fsChoose'); await B.waitForTimeout(800);
  console.log('B shop:', await B.evaluate(() => Store.get().shop.map(x=>x.name)));
  // phone change auto-written after 3 s
  await B.goto('https://triqstr.github.io/Dash-Diet/#shop'); await B.fill('#shopAdd [name=item]','Later phone item'); await B.click('#shopAdd button'); await B.waitForTimeout(3800);
  // Syncthing copies back, plus a conflict copy
  const bt = await readSync(B); await writeSync(A, bt);
  const conf = JSON.parse(bt); conf.data.shop.push({id:'x_conf', name:'Conflict item', qty:'', got:false}); await writeSync(A, JSON.stringify(conf), 'my-diet-helper-sync.sync-conflict-20261216-000000-ABC.json');
  await A.evaluate(() => window.FolderSync.now()); await A.waitForTimeout(800);
  console.log('A shop:', await A.evaluate(() => Store.get().shop.map(x=>x.name)));
  console.log('A files:', await A.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Sync'); const n=[]; for await (const [k] of d.entries()) n.push(k); return n; }));
  await A.reload(); await A.waitForTimeout(800); console.log('after reload pill', await A.$eval('#syncPill', e=>e.innerText));
  await b.close(); })();
