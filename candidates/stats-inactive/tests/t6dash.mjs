// Owner stats dashboard wording check (local, synthetic). Loads /admin with a locally minted owner session, seeds synthetic events, opens the stats panel.
import { createRequire } from 'module';import crypto from 'crypto';import { execSync } from 'child_process';
const require=createRequire(process.cwd()+'/');const puppeteer=require('puppeteer-core');
const LOC='http://127.0.0.1:8788',ADM='https://admin.local.test',SEC=process.env.LOCAL_DEV_SECRET,B='wrangler';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const sql=q=>execSync(`${B} d1 execute DB --local --persist-to ./.state --json --command "${q}"`,{cwd:'.',encoding:'utf8',env:{...process.env,CI:'1'}});
const ev=async(m,k)=>(await fetch(LOC+'/api/stats/event',{method:'POST',headers:{Origin:'https://app.test','Content-Type':'text/plain'},body:JSON.stringify({m,k})})).status;
for(const [m,k] of [['visit','zz-pub'],['share','zz-pub'],['q_wrong','zz-pub'],['quiz_done','zz-pub']]) for(let i=0;i<6;i++) await ev(m,k);
const b64u=x=>Buffer.from(x).toString('base64url'),hm=s=>crypto.createHmac('sha256',SEC).update(s).digest('base64url');
const sid=b64u(crypto.randomBytes(16));sql(`INSERT INTO sessions (sid,sub,exp) VALUES ('${sid}','owner',${Date.now()+36e5})`);
const cb=b64u(JSON.stringify({sub:'owner',exp:Date.now()+36e5,sid}));const cookie='sa='+cb+'.'+hm(cb);
const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--headless=new']});const p=await br.newPage();await p.setViewport({width:900,height:1000});
await p.setRequestInterception(true);
p.on('request',async r=>{const u=r.url();if(u.startsWith(ADM)){try{const h={...r.headers(),cookie};delete h.host;const f=await fetch(LOC+u.slice(ADM.length),{method:r.method(),body:['GET','HEAD'].includes(r.method())?undefined:r.postData(),headers:h,redirect:'manual'});return r.respond({status:f.status,headers:Object.fromEntries([...f.headers].filter(([k])=>['content-type','location'].includes(k))),body:Buffer.from(await f.arrayBuffer())})}catch(e){return r.abort()}}
 if(u.startsWith('http')&&!u.startsWith(LOC))return r.abort();r.continue()});
await p.goto(ADM+'/admin',{waitUntil:'domcontentloaded'});await sleep(2500);
await p.evaluate(()=>{const e=document.getElementById('btnStats');if(e)e.click()});await sleep(2000);
const t=await p.evaluate(()=>{const e=document.getElementById('stBody');return e?e.innerText:''});
if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
ok(t.length>20,'stats panel rendered');
ok(/وليست عدد أشخاص/.test(t),'says numbers are events, not people');
ok(/لا يضمن إخفاء الهوية/.test(t),'does not claim anonymity');
ok(!/حمايةً للخصوصية/.test(t),'no privacy-protection claim');
ok(/محاولات مشاركة/.test(t)&&/لا تثبت اكتمال/.test(t),'share labelled as attempts');
ok(/حسب الاختبار وليس حسب السؤال/.test(t),'wrong answers labelled quiz-level, not question-level');
ok(!/أسئلة أخطأ فيها الطلاب/.test(t),'old question-level label absent');
await br.close();console.log(fails?'FAILS '+fails:'ALL PASS');
