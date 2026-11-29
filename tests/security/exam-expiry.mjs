import crypto from 'crypto';import { execSync } from 'child_process';
const LOC='http://127.0.0.1:8788',SEC=process.env.SESSION_SECRET,B=(process.env.WRANGLER||'wrangler');
const sql=q=>JSON.parse(execSync(`${B} d1 execute DB --local --persist-to ${process.env.D1_STATE} --json --command "${q}"`,{cwd:process.env.WORKER_DIR,encoding:'utf8',env:{...process.env,CI:'1'}}))[0].results;
const cnt=t=>sql(`SELECT COUNT(*) AS c FROM ${t}`)[0].c;
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const b64u=x=>Buffer.from(x).toString('base64url'),hm=s=>crypto.createHmac('sha256',SEC).update(s).digest('base64url');
const sid=b64u(crypto.randomBytes(16));sql(`INSERT INTO sessions (sid,sub,exp) VALUES ('${sid}','owner',${Date.now()+36e5})`);
const cb=b64u(JSON.stringify({sub:'owner',exp:Date.now()+36e5,sid}));const H={cookie:'sa='+cb+'.'+hm(cb)};
const me=await (await fetch(LOC+'/api/admin/me',{headers:H})).json();const HA={...H,'x-csrf-token':me.csrf};
let ipn=0;const call=async(p,{m='GET',b,h={},ip}={})=>{const r=await fetch(LOC+p,{method:m,headers:{'content-type':'application/json','CF-Connecting-IP':ip||('10.0.0.'+(++ipn)),...h},body:b?JSON.stringify(b):undefined});let j=null,t=await r.text();try{j=JSON.parse(t)}catch(e){}return [r.status,j,t,r]};
const adm=(p,o={})=>call(p,{...o,h:{...HA,...(o.h||{})}});
const BE=t=>({Authorization:'Bearer '+t});
const norm=c=>c.replace(/[^A-Za-z0-9]/g,'');
await adm('/api/admin/exam/setup',{m:'POST',b:{}});
const ex=id=>({id,title:'ZZ-QA exam '+id,questions:[1,2,3].map(n=>({n,skill:'sk'+n,skill_title:'Skill '+n,level:'A',stem:'Question '+n,opts:{A:'a',B:'b',C:'c',D:'d'},answer:'A'}))});
let r=await adm('/api/admin/exam/import',{m:'POST',b:ex('zz-qa-x1')});ok(r[0]===200,'import synthetic exam');
await adm('/api/admin/exam/release',{m:'POST',b:{exam:'zz-qa-x1',released:true}});
const x=await adm('/api/admin/exam/students',{m:'POST',b:{name:'ZZ-QA X'}});
const l=await call('/api/exam/login',{m:'POST',b:{code:norm(x[1].code)}});ok(l[0]===200,'login ok');
const tk=l[1].token;const pay=JSON.parse(Buffer.from(tk.split('.')[0],'base64url').toString());
const life=pay.exp-Date.now();ok(life>5.9*36e5&&life<=6*36e5,'issued student token lifetime is about 6h: '+Math.round(life/6e4)+' min');
const row=sql(`SELECT id,code_hash FROM exam_students WHERE id='${x[1].id}'`)[0];
const mkTok=exp=>{const b=b64u(JSON.stringify({r:'stu',sid:row.id,h:row.code_hash.slice(0,16),exp}));return b+'.'+hm(b)};
const L=async t=>(await call('/api/exam/list',{h:BE(t)}))[0];
// student token: synthetic clock via exp field (server compares to Date.now)
ok(await L(mkTok(Date.now()+6e4))===200,'student token exp +60s accepted');
ok(await L(mkTok(Date.now()+36e5))===200,'student token exp +1h accepted');
ok(await L(mkTok(Date.now()-1000))===401,'student token exp -1s rejected');
ok(await L(mkTok(Date.now()-6*36e5))===401,'student token exp -6h rejected');
ok(await L(mkTok(0))===401,'student token exp 0 rejected');
ok(await L(mkTok(undefined))===401,'student token without exp rejected');
console.log('INFO string-typed far-future exp (needs the signing secret to forge) ->',await L(mkTok('9999999999999999')));
ok(await L(mkTok(Date.now()+6e4)+'x')===401,'tampered signature rejected');
ok(await L(tk)===200,'real issued token still accepted');
// expired token cannot start or submit either
r=await call('/api/exam/start',{m:'POST',b:{exam:'zz-qa-x1'},h:BE(mkTok(Date.now()-1000))});ok(r[0]===401,'expired token cannot start: '+r[0]);
r=await call('/api/exam/submit',{m:'POST',b:{exam:'zz-qa-x1',attempt:'x',answers:{}},h:BE(mkTok(Date.now()-1000))});ok(r[0]===401,'expired token cannot submit: '+r[0]);
// revocation marker outlives the token it revokes
await call('/api/exam/logout',{m:'POST',h:BE(tk)});
ok(await L(tk)===401,'logout revokes token');
const mk=sql(`SELECT n,exp FROM exam_fail WHERE k='rev:${row.id}'`)[0];
ok(mk&&mk.exp>=pay.exp,'revocation marker expiry is not before the token expiry (marker outlives token)');
// marker with past exp is ignored by the server (synthetic clock: marker aged out)
sql(`UPDATE exam_fail SET exp=${Date.now()-1000} WHERE k='rev:${row.id}'`);
const old=mkTok(Date.now()+36e5);console.log('INFO token after its revocation marker aged out ->',await L(old));
// housekeeping: expired rate-limit counters are deleted on next login attempt, live ones stay
sql(`INSERT OR REPLACE INTO exam_fail (k,n,exp) VALUES ('zz-old',3,${Date.now()-1000}),('zz-live',3,${Date.now()+36e5})`);
await call('/api/exam/login',{m:'POST',b:{code:'AAAABBBBCCCCDDDD'}});
ok(sql(`SELECT COUNT(*) AS c FROM exam_fail WHERE k='zz-old'`)[0].c===0,'expired exam_fail row is purged on next login attempt');
ok(sql(`SELECT COUNT(*) AS c FROM exam_fail WHERE k='zz-live'`)[0].c===1,'unexpired exam_fail row retained');
// admin session expiry: cookie exp and DB row exp both enforced
const mkc=(s,exp)=>{const b=b64u(JSON.stringify({sub:'owner',exp,sid:s}));return {cookie:'sa='+b+'.'+hm(b)}};
const adminCode=async h=>(await call('/api/admin/exam/students',{h}))[0];
const s1=b64u(crypto.randomBytes(16));sql(`INSERT INTO sessions (sid,sub,exp) VALUES ('${s1}','owner',${Date.now()+36e5})`);
ok(await adminCode(mkc(s1,Date.now()+36e5))===200,'admin session valid before expiry');
ok(await adminCode(mkc(s1,Date.now()-1000))===401,'admin cookie exp in the past rejected (row still live)');
sql(`UPDATE sessions SET exp=${Date.now()-1000} WHERE sid='${s1}'`);
ok(await adminCode(mkc(s1,Date.now()+36e5))===401,'admin DB session row expired rejected (cookie still live)');
ok(await adminCode(mkc(b64u(crypto.randomBytes(16)),Date.now()+36e5))===401,'admin cookie with unknown session id rejected');
// cleanup
await adm('/api/admin/exam/purge-test',{m:'POST',b:{}});await adm('/api/admin/exam/delete-exam',{m:'POST',b:{exam:'zz-qa-x1'}});
sql(`DELETE FROM exam_fail WHERE k IN ('zz-old','zz-live')`);
ok(cnt('exam_students')===0&&cnt('exam_attempts')===0&&cnt('exam_exams')===0,'cleanup leaves no students/attempts/exams');
console.log('residual exam_fail rows (rate-limit counters/revocation markers, no names):',cnt('exam_fail'));
console.log(fails?'FAILS '+fails:'ALL PASS');
