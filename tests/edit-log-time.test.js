const {chromium}=require(process.env.PLAYWRIGHT || 'playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.argv[2]+'#meal');await p.waitForTimeout(800);
await p.evaluate(()=>{document.querySelector('[data-h]')});
// tick first available foods on grocery then log
await p.goto('file://'+process.argv[2]+'#have');await p.waitForTimeout(500);
const boxes=await p.$$('[data-h]');for(const x of boxes.slice(0,3))await x.check();
await p.goto('file://'+process.argv[2]+'#meal');await p.waitForTimeout(500);
const pick=await p.$$('#v-meal input[type=checkbox]');for(const x of pick.slice(0,2))await x.check().catch(()=>{});
await p.waitForTimeout(300);await p.click('#ateIt').catch(e=>console.log('ate',e.message));
await p.goto('file://'+process.argv[2]+'#log');await p.waitForTimeout(500);
console.log('inputs',await p.$$eval('.ltime',a=>a.map(x=>x.value)));
await p.fill('.ltime','07:15');await p.dispatchEvent('.ltime','change');await p.keyboard.press('Tab');await p.waitForTimeout(200);
console.log('after',await p.$$eval('.ltime',a=>a.map(x=>x.value)), await p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>/state/.test(k))||'')||'{}').log?.map(m=>[m.date,m.time]))));
const y=await p.evaluate(()=>{const d=new Date(Date.now()-864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
await p.fill('.ldate',y);await p.dispatchEvent('.ldate','change');await p.keyboard.press('Tab');await p.waitForTimeout(200);
console.log('day',await p.inputValue('#logDate'),y,await p.$$eval('.ldate',a=>a.map(x=>x.value)));
await p.screenshot({path:require('os').tmpdir()+'/edit-log-time.png'});console.log('errors',errs);await b.close();})();
