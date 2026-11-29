import { createRequire } from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('./');const puppeteer=require('puppeteer-core');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const W='http://localhost:8788/api/stats/event',APP='https://app.test',D='./app-copy';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webmanifest':'application/json','.woff2':'font/woff2'};
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--headless=new']});
const p=await b.newPage();const reqs=[];const resp=[];await p.setRequestInterception(true);
p.on('request',async r=>{const u=r.url();
 if(u.startsWith('https://stats.test/')){reqs.push(r.postData());const x=await fetch(W,{method:'POST',body:r.postData(),headers:{'Content-Type':'text/plain',Origin:APP}});resp.push(x.status);return r.respond({status:x.status,headers:{'access-control-allow-origin':APP},body:''})}
 if(u.startsWith('https://secureadmin.mrsaad70541.workers.dev/api/public/content'))return r.respond({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({now:new Date().toISOString(),items:[{id:'zz-quiz',type:'quiz',status:'published',payload:{id:'zzq',title:'ZZ synthetic quiz',skill:'s',questions:[{q:'one plus one',t:'mcq',o:['1','2','3'],a:1},{q:'two plus two',t:'mcq',o:['3','4','5'],a:1}]}}]})});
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
await p.goto(APP+'/#/test/zzq',{waitUntil:'domcontentloaded'});await sleep(2500);
const log=[];
for(let i=0;i<8;i++){
  const r=await p.evaluate(()=>{const o=document.querySelectorAll('.quiz .opts button');if(o.length&&!o[0].disabled){o[0].click();return 'opt'}const bs=[...document.querySelectorAll('.quiz button, .quiz .btn2')].filter(x=>!x.disabled&&/التالي|التالى|إنهاء|النتيجة|السؤال/.test(x.innerText));if(bs.length){bs[0].click();return 'btn:'+bs[0].innerText.trim().slice(0,14)}return 'none:'+[...document.querySelectorAll('.quiz button')].map(x=>x.innerText.trim().slice(0,10)).join('/')});
  log.push(r);await sleep(900)}
console.log('steps',log.join(' | '));
console.log('reqs',reqs.join(' '));
const J=reqs.map(x=>JSON.parse(x));
ok(J.some(o=>o.m==='q_wrong'&&o.k==='zz-quiz'),'q_wrong zz-quiz sent from a real wrong answer');
ok(J.some(o=>o.m==='quiz_done'&&o.k==='zz-quiz'),'quiz_done zz-quiz sent when the real quiz finished');
ok(!reqs.join().includes('plus'),'no question text sent');
ok(J.every(o=>Object.keys(o).sort().join()==='k,m'),'payload shape m,k');
await b.close();console.log(fails?'FAILS '+fails:'ALL PASS');
