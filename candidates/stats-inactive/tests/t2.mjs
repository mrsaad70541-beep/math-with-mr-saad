import crypto from 'crypto';import { execSync } from 'child_process';
const LOC='http://127.0.0.1:8788',SEC=process.env.LOCAL_DEV_SECRET,B='wrangler';
const sql=q=>execSync(`${B} d1 execute DB --local --persist-to ./.state --json --command "${q}"`,{cwd:'.',encoding:'utf8',env:{...process.env,CI:'1'}});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const ev=async(m,k,o='https://app.test')=>(await fetch(LOC+'/api/stats/event',{method:'POST',headers:{Origin:o,'Content-Type':'text/plain'},body:JSON.stringify({m,k})})).status;
const b64u=x=>Buffer.from(x).toString('base64url'),hm=s=>crypto.createHmac('sha256',SEC).update(s).digest('base64url');
const sid=b64u(crypto.randomBytes(16));sql(`INSERT INTO sessions (sid,sub,exp) VALUES ('${sid}','owner',${Date.now()+36e5})`);
const cb=b64u(JSON.stringify({sub:'owner',exp:Date.now()+36e5,sid}));const H={cookie:'sa='+cb+'.'+hm(cb)};
ok(await ev('visit','zz-pub')===204,'published key accepted 204');
ok(await ev('visit','zz-draft')===400,'DRAFT key rejected 400');
ok(await ev('visit','not-a-published-id')===400,'unknown key rejected 400');
ok(await ev('visit','g1l1')===204,'bundled id g1l1 accepted');
for(let i=0;i<5;i++)await ev('visit','zz-pub'); // 6 total
for(let i=0;i<4;i++)await ev('source','social'); // 4 total, under 5
for(let i=0;i<5;i++)await ev('source','search'); // 5 = threshold
ok(await ev('source','direct','https://evil.test')===403,'wrong origin 403');
const un=await fetch(LOC+'/api/admin/stats');ok(un.status===401,'admin stats without session 401 ('+un.status+')');
const r=await fetch(LOC+'/api/admin/stats',{headers:H});const j=await r.json();console.log(r.status,JSON.stringify(j));
const src=(j.metrics.source||[]);
ok(r.status===200&&j.min_cell===5,'admin 200, min_cell 5');
ok(!src.find(x=>x.key==='social'),'social (4) hidden below threshold');
ok(src.find(x=>x.key==='search'&&x.count===5),'search (5) shown at threshold');
ok(j.metrics.visit&&j.metrics.visit.find(x=>x.key==='zz-pub'&&x.count===6),'visit zz-pub 6 shown');
ok(j.hidden_cells>=1,'hidden_cells counted');
ok(!/ip|ua|user|cookie|hash/i.test(Object.keys(j).join()),'no identifier fields in response keys');
// synthetic old row for retention
sql("INSERT INTO stats_daily (day,metric,key,count) VALUES ('2025-01-01','visit','old-synth',9)");
const rows0=JSON.parse(sql("SELECT count(*) c FROM stats_daily WHERE key='old-synth'"))[0].results[0].c;
const sc=await fetch('http://127.0.0.1:8788/cdn-cgi/handler/scheduled');console.log('scheduled',sc.status);
await new Promise(r=>setTimeout(r,1500));
const rows1=JSON.parse(sql("SELECT count(*) c FROM stats_daily WHERE key='old-synth'"))[0].results[0].c;
ok(rows0===1&&rows1===0,'synthetic 2025-01-01 row deleted by cleanup ('+rows0+'->'+rows1+')');
const cols=JSON.parse(sql("SELECT sql FROM sqlite_master WHERE name IN ('stats_daily','stat_rl')"))[0].results.map(x=>x.sql).join(' | ');console.log(cols);
console.log(fails?'FAILS '+fails:'ALL PASS');
