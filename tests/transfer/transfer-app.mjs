// Real app (APPDIR) in headless Chrome, synthetic data only: save progress to a file on "device A", restore it on "device B" (fresh profile), merge, and refuse hostile files.
import { createRequire } from 'module';import fs from 'fs';import path from 'path';import os from 'os';const TMP=fs.mkdtempSync(path.join(os.tmpdir(),'saad-xfer-'));
const require=createRequire((process.env.PUPPETEER_DIR||process.cwd())+'/');const puppeteer=require('puppeteer-core');
const D=process.env.APPDIR,APP='https://app.test',sleep=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0,n=0;const chk=(c,m)=>{n++;console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webmanifest':'application/json','.png':'image/png'};
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--headless=new']});
async function page(){const ctx=await b.createBrowserContext();const p=await ctx.newPage();await p.setRequestInterception(true);const ext=[];
 p.on('request',r=>{const u=r.url();if(u.startsWith('https://secureadmin.mrsaad70541.workers.dev/api/public/content'))return r.respond({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({now:new Date().toISOString(),items:[]})});
 if(u.startsWith(APP)){let pa=decodeURIComponent(new URL(u).pathname);if(pa.endsWith('/'))pa+='index.html';if(pa==='/sw.js')return r.respond({status:200,contentType:'text/javascript',body:'//noop'});const fp=path.join(D,pa);if(!fs.existsSync(fp)||fs.statSync(fp).isDirectory())return r.respond({status:404,body:'nf'});return r.respond({status:200,contentType:mime[path.extname(fp)]||'application/octet-stream',body:fs.readFileSync(fp)})}
 if(!/^(data|blob):/.test(u))ext.push(u);return /^(data|blob):/.test(u)?r.continue():r.abort()});
 const errs=[];p.on('pageerror',e=>{if(!/ServiceWorker/.test(e.message))errs.push(e.message)});await p.goto(APP+'/#/account',{waitUntil:'domcontentloaded'});await sleep(1500);return {p,ext,errs}}
const A=await page();
await A.p.evaluate(()=>{const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));s('saad.saved.v1',[{u:'#/g/g1/l/a/v/1',t:'ZZ saved <b>x</b>'}]);s('saad.ach.v1',{fix:'2026-11-20T10:00:00Z'});s('saad.quizbest.v1',{'ZZ set':8});s('saad.mistakes.v1',[{q:'ZZ mistake'}]);localStorage.setItem('saad.theme.v1','dark')});
await A.p.reload({waitUntil:'domcontentloaded'});await sleep(1200);
chk(await A.p.evaluate(()=>!!document.getElementById('xfer')&&!!document.getElementById('pimp')&&typeof window.SaadTransfer==='object'),'account page shows the two buttons and the module is loaded');
await A.p.evaluate(()=>{window.__cap=[];const o=URL.createObjectURL;URL.createObjectURL=function(bl){window.__cap.push(bl);return o.call(URL,bl)}});
await A.p.evaluate(()=>exportProgress());await sleep(500);
const txt=await A.p.evaluate(async()=>window.__cap.length?await window.__cap[0].text():null);
const F=JSON.parse(txt||'{}');
chk(F.app==='saad-progress'&&F.data&&F.data.saved&&F.data.saved.length===1&&F.data.ach.fix&&F.data.quizbest['ZZ set']===8,'export button produced a file with saved, achievements and quiz best');
chk(!/ZZ mistake|dark|errlog/.test(txt),'exported file has no mistakes bank, theme or error log');
fs.writeFileSync(TMP+'/exported.json',txt);
// device B: fresh profile, has its own data
const B=await page();
await B.p.evaluate(()=>{const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));s('saad.saved.v1',[{u:'#/g/g1/l/b/v/2',t:'ZZ B saved'}]);s('saad.quizbest.v1',{'ZZ set':9,'ZZ b':4});s('saad.ach.v1',{fix:'2026-11-25T10:00:00Z',other:'2026-11-26'})});
await B.p.reload({waitUntil:'domcontentloaded'});await sleep(1200);
const inp=await B.p.$('#pimp');await inp.uploadFile(TMP+'/exported.json');await sleep(800);
const st=await B.p.evaluate(()=>({s:JSON.parse(localStorage.getItem('saad.saved.v1')),q:JSON.parse(localStorage.getItem('saad.quizbest.v1')),a:JSON.parse(localStorage.getItem('saad.ach.v1')),toast:(document.getElementById('toast')||document.body).innerText.slice(-80)}));
chk(st.s.length===2&&st.s[0].u==='#/g/g1/l/b/v/2'&&st.s[1].u==='#/g/g1/l/a/v/1','device B: saved merged (own first, imported added)');
chk(st.q['ZZ set']===9&&st.q['ZZ b']===4,'device B: higher own quiz best kept, own other set kept');
chk(st.a.fix==='2026-11-20T10:00:00Z'&&st.a.other==='2026-11-26','device B: earliest unlock date taken, own achievement kept');
await B.p.goto(APP+'/#/saved',{waitUntil:'domcontentloaded'});await sleep(1000);
chk(await B.p.evaluate(()=>/ZZ saved/.test(document.body.innerText)&&!document.querySelector('.vrow b')),'saved page renders imported title as text (markup in a title is escaped)');
// hostile file on device B
const evil={app:'saad-progress',v:1,data:{saved:[{u:'javascript:alert(1)',t:'x'},{u:'#/x"onmouseover="window.__pwn=1',t:'y'}],ach:{'<img src=x onerror=window.__pwn=1>':'2026-01-01'}}};
fs.writeFileSync(TMP+'/evil.json',JSON.stringify(evil));fs.writeFileSync(TMP+'/junk.json','this is not json');
await B.p.goto(APP+'/#/account',{waitUntil:'domcontentloaded'});await sleep(1000);
const before=await B.p.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
await (await B.p.$('#pimp')).uploadFile(TMP+'/evil.json');await sleep(600);
await B.p.goto(APP+'/#/saved',{waitUntil:'domcontentloaded'});await sleep(800);
chk(await B.p.evaluate(()=>window.__pwn===undefined&&!document.querySelector('a[href^="javascript"]')&&!document.querySelector('[onmouseover]')),'hostile file: no script runs and no javascript:/handler link appears');
chk(await B.p.evaluate(()=>JSON.parse(localStorage.getItem('saad.saved.v1')).length===2),'hostile file: no hostile entry stored');
await B.p.goto(APP+'/#/account',{waitUntil:'domcontentloaded'});await sleep(800);
await (await B.p.$('#pimp')).uploadFile(TMP+'/junk.json');await sleep(600);
chk(B.errs.length===0&&A.errs.length===0,'no page errors on either device: '+JSON.stringify(B.errs.concat(A.errs)));
chk(A.ext.length===0&&B.ext.length===0,'zero external requests made by export or import (only the mocked feed): '+JSON.stringify(A.ext.concat(B.ext)));
await b.close();console.log(`${n-fails}/${n} passed`);console.log(fails?'FAILS '+fails:'ALL PASS');
