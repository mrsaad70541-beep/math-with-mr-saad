import { createRequire } from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('./');const puppeteer=require('puppeteer-core');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const W='http://localhost:8788/api/stats/event',APP='https://app.test',D='./app-copy';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webmanifest':'application/json','.woff2':'font/woff2'};
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--headless=new']});
const p=await b.newPage();const reqs=[];const resp=[];await p.setRequestInterception(true);
p.on('request',async r=>{const u=r.url();
 if(u.startsWith('https://stats.test/')){reqs.push(r.postData());const x=await fetch(W,{method:'POST',body:r.postData(),headers:{'Content-Type':'text/plain',Origin:APP}});resp.push(x.status);return r.respond({status:x.status,headers:{'access-control-allow-origin':APP},body:''})}
 if(u.startsWith(APP)){let pa=decodeURIComponent(new URL(u).pathname);if(pa.endsWith('/'))pa+='index.html';
  if(pa==='/boom.js')return r.respond({status:200,contentType:'text/javascript',body:"setTimeout(function(){throw new TypeError('synthetic boom')},10)"});
  if(pa==='/stats.js')return r.respond({status:200,contentType:'text/javascript',body:fs.readFileSync('./stats.js')});
  const fp=path.join(D,pa);if(!fs.existsSync(fp)||fs.statSync(fp).isDirectory())return r.respond({status:404,body:'nf'});
  let body=fs.readFileSync(fp);
  if(pa==='/index.html')body=Buffer.from(body.toString().replace('<head>','<head><script>window.SAAD_STATS={url:"https://stats.test/e",allowLocal:true}</script><script src="/stats.js"></script>'));
  if(pa==='/sw.js')return r.respond({status:200,contentType:'text/javascript',body:'//noop'});
  return r.respond({status:200,contentType:mime[path.extname(fp)]||'application/octet-stream',body})}
 return r.abort()});
await p.goto(APP+'/#/',{waitUntil:'domcontentloaded'});await sleep(3500);
await p.goto(APP+'/#/g/g1/l/g1l1',{waitUntil:'domcontentloaded'});await sleep(2500);
await p.goto(APP+'/#/',{waitUntil:'domcontentloaded'});await sleep(2500);
await p.goto(APP+'/#/g/g1/l/g1l1',{waitUntil:'domcontentloaded'});await sleep(2000);
const shared=await p.evaluate(()=>{Object.defineProperty(navigator,'share',{value:undefined,configurable:true});const bt=[...document.querySelectorAll('button')].find(x=>/shareLink/.test(x.getAttribute('onclick')||''));if(bt){bt.click();return true}return false});await sleep(1200);
await p.evaluate(()=>{var s=document.createElement('script');s.src='/boom.js';document.head.appendChild(s)});await sleep(800);
await p.evaluate(()=>{document.addEventListener('click',()=>{const e=performance.now()+260;while(performance.now()<e){}},true)});await p.mouse.click(50,300);await sleep(900);
await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await sleep(800);
await p.goto(APP+'/#/',{waitUntil:'domcontentloaded'});await sleep(1500);
const has=await p.evaluate(()=>!!document.getElementById('q'));
if(has){await p.type('#q','مثلث متساوي الاضلاع');await sleep(2500)}
console.log('reqs',reqs.join(' '));console.log('resp',resp.join(','));
const J=reqs.map(x=>JSON.parse(x));
ok(has,'home search box present');ok(J.some(o=>o.m==='perf'&&/^inp:(good|ni|poor)$/.test(o.k)),'inp bucket sent after a real click with a synthetic 260 ms busy handler (lab Chrome only, not field): '+J.filter(o=>o.m==='perf').map(o=>o.k).join('|'));ok(shared,'real share button found and clicked');ok(J.some(o=>o.m==='share'&&o.k==='g1l1'),'share g1l1 sent from the real share button');ok(J.some(o=>o.m==='js_error'&&o.k==='TypeError')&&!reqs.join().includes('boom'),'js_error TypeError sent, no message');ok(J.filter(o=>o.m==='perf').length>=2&&J.filter(o=>o.m==='perf').every(o=>/^(lcp|cls|inp):(good|ni|poor)$/.test(o.k)),'perf buckets sent (real app LCP/CLS): '+J.filter(o=>o.m==='perf').map(o=>o.k).join('|'));
ok(J.some(o=>o.m==='source'),'source sent');
ok(J.some(o=>o.m==='visit'&&o.k==='g1l1'),'visit g1l1 sent from the real route');
ok(J.filter(o=>o.m==='search').length===1&&J.find(o=>o.m==='search').k==='11+','search: ONE debounced length-bucket event, no text');
ok(!reqs.join().includes('مثلث'),'no query text in any payload');
ok(resp.every(s=>s===204),'worker accepted all (204)');
ok(J.every(o=>Object.keys(o).sort().join()==='k,m'),'payload shape m,k');
await b.close();console.log(fails?'FAILS '+fails:'ALL PASS');
