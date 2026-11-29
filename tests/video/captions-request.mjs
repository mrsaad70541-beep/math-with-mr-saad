// Row 71 check (local, synthetic feed item, public YouTube developer demo video id used only as a player target; nothing is imported or published).
// Proves: the real app lists a synthetic video item, and its player iframe requests captions. It does NOT prove captions render (headless Chrome left the player un-started).
import { createRequire } from 'module';import fs from 'fs';import path from 'path';
const require=createRequire((process.env.PUPPETEER_DIR||process.cwd())+'/');const puppeteer=require('puppeteer-core');
const D=process.env.APPDIR,APP='https://app.test',VID=process.env.VID||'M7lc1UVf-VE',sleep=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const chk=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webmanifest':'application/json','.png':'image/png'};
const feed={now:new Date().toISOString(),items:[{id:'zzv1',type:'video',status:'published',payload:{g:'g1',li:0,yt:VID,n:'ZZ-QA caption capability test'}}]};
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--headless=new','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage();await p.setRequestInterception(true);
p.on('request',async r=>{const u=r.url();
 if(u.startsWith('https://secureadmin.mrsaad70541.workers.dev/api/public/content'))return r.respond({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(feed)});
 if(u.startsWith(APP)){let pa=decodeURIComponent(new URL(u).pathname);if(pa.endsWith('/'))pa+='index.html';if(pa==='/sw.js')return r.respond({status:200,contentType:'text/javascript',body:'//noop'});
  const fp=path.join(D,pa);if(!fs.existsSync(fp)||fs.statSync(fp).isDirectory())return r.respond({status:404,body:'nf'});return r.respond({status:200,contentType:mime[path.extname(fp)]||'application/octet-stream',body:fs.readFileSync(fp)})}
 return r.continue()});
await p.goto(APP+'/#/',{waitUntil:'domcontentloaded'});await sleep(1500);
await p.goto(APP+'/#/g/g1/l/0',{waitUntil:'domcontentloaded'});await p.reload({waitUntil:'domcontentloaded'});await sleep(3000);
const href=await p.evaluate(id=>{const a=[...document.querySelectorAll('a')].filter(x=>/\/v\//.test(x.getAttribute('href')||''));return a.map(x=>x.getAttribute('href'))},VID);
console.log('video links on lesson 0:',JSON.stringify(href));
const mine=href[href.length-1];chk(!!mine,'the synthetic video item appears as a link in the real app lesson list');
await p.goto(APP+'/'+mine,{waitUntil:'domcontentloaded'});await sleep(8000);
const src=await p.evaluate(()=>{const f=document.getElementById('ytframe');return f&&f.src});
console.log('iframe src:',src);
chk(!!src&&/cc_load_policy=1/.test(src),'player iframe requests captions (cc_load_policy=1)');
chk(!!src&&src.startsWith('https://www.youtube-nocookie.com/embed/'+VID),'player uses youtube-nocookie embed for the item id');
const fr=p.frames().find(f=>f.url().includes('youtube-nocookie.com/embed/'+VID));
chk(!!fr,'player frame loaded (network reachable)');
if(fr){await p.evaluate(()=>{const f=document.getElementById('ytframe');for(const c of ['mute','playVideo'])f.contentWindow.postMessage(JSON.stringify({event:'command',func:c,args:[]}),'*')});await sleep(1500);await p.mouse.click(400,400);await sleep(9000);
 const st=await fr.evaluate(()=>{const mp=document.getElementById('movie_player');const btn=document.querySelector('.ytp-subtitles-button');
  let tl=null,tr=null;try{tl=mp.getOption('captions','tracklist')}catch(e){}try{tr=mp.getOption('captions','track')}catch(e){}
  let opts=null,ps=null;try{opts=mp.getOptions()}catch(e){}try{ps=mp.getPlayerState()}catch(e){}return {opts,ps,capSeg:document.querySelectorAll('.ytp-caption-segment').length,capWin:document.querySelectorAll('.ytp-caption-window-container').length,hasPlayer:!!mp,btn:btn?{pressed:btn.getAttribute('aria-pressed'),disp:getComputedStyle(btn).display}:null,tracks:tl&&tl.length,track:tr&&tr.languageCode||null,err:document.querySelector('.ytp-error')?document.querySelector('.ytp-error').innerText.slice(0,80):null}}).catch(e=>({evalErr:e.message}));
 console.log('player state:',JSON.stringify(st));
 globalThis.ST=st;}
await p.screenshot({path:process.env.SHOT||'caption-check.png'});
await b.close();console.log(fails?'FAILS '+fails:'ALL PASS(static)');
