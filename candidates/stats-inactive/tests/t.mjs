import { createRequire } from 'module';import fs from 'fs';
const require=createRequire('./');const puppeteer=require('puppeteer-core');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const W='http://localhost:8788/api/stats/event';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--headless=new']});
async function page(cfg,body){const p=await b.newPage();const reqs=[];await p.setRequestInterception(true);
 p.on('request',async r=>{const u=r.url();
  if(u==='https://app.test/')return r.respond({status:200,contentType:'text/html',body:'<!doctype html><html><head>'+(cfg?'<script>window.SAAD_STATS='+JSON.stringify(cfg)+'</script>':'')+'<script src="/stats.js"></script></head><body>x</body></html>'});
  if(u==='https://app.test/stats.js')return r.respond({status:200,contentType:'text/javascript',body:fs.readFileSync('./stats.js')});
  if(u.startsWith('https://stats.test/')){reqs.push({method:r.method(),ct:r.headers()['content-type'],body:r.postData(),cred:r.headers()['cookie']||null});
   const resp=await fetch(W,{method:'POST',body:r.postData(),headers:{'Content-Type':'text/plain',Origin:'https://app.test'}});
   return r.respond({status:resp.status,headers:{'access-control-allow-origin':'https://app.test'},body:''})}
  return r.abort()});
 await p.goto('https://app.test/',{waitUntil:'load'});await sleep(500);await body(p);await sleep(2500);return {p,reqs}}
// A: no config => zero requests
let a=await page(null,async p=>{await p.evaluate(()=>{window.dispatchEvent(new ErrorEvent('error',{error:new TypeError('x')}))})});
ok(a.reqs.length===0,'no config: 0 requests ('+a.reqs.length+')');
// B: https config required (http without allowLocal ignored)
let c=await page({url:'http://insecure.test/x'},async p=>{});ok(c.reqs.length===0,'non-https url without allowLocal: 0 requests');
// C: enabled
let d=await page({url:'https://stats.test/e',allowLocal:true},async p=>{
 await p.evaluate(()=>{for(let i=0;i<6;i++)SAAD_STATS_EVENT('visit','g1l1');SAAD_STATS_SEARCH('مثلث متساوي');SAAD_STATS_SEARCH('');SAAD_STATS_EVENT('visit','not-a-published-id');SAAD_STATS_EVENT('evil','x');window.dispatchEvent(new ErrorEvent('error',{error:new TypeError('secret message')}));});});
const bodies=d.reqs.map(r=>r.body);console.log(bodies.join(' '));
ok(d.reqs.every(r=>r.method==='POST'&&r.ct==='text/plain;charset=UTF-8'||r.ct==='text/plain'),'all simple text/plain POST (no preflight)');
ok(d.reqs.every(r=>{const o=JSON.parse(r.body);return Object.keys(o).sort().join()==='k,m'}),'payload keys are exactly m,k');
ok(d.reqs.every(r=>!r.cred),'no cookies sent');
ok(!bodies.some(x=>/secret message|مثلث متساوي|evil/.test(x)),'no free text, message or unknown metric leaves the page');
ok(d.reqs.filter(r=>JSON.parse(r.body).m==='search').length===0,'search is debounced 1.5 s and an empty query cancels the pending event (0 search events here)');
await b.close();console.log(fails?'FAILS '+fails:'ALL PASS');
