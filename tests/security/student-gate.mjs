import crypto from 'crypto';import { execSync } from 'child_process';
const LOC='http://127.0.0.1:8788',SEC=process.env.SESSION_SECRET,B=(process.env.WRANGLER||'wrangler'),MODE=process.env.MODE||'OFF';
const sql=q=>JSON.parse(execSync(`${B} d1 execute DB --local --persist-to ${process.env.D1_STATE} --json --command "${q}"`,{cwd:process.env.WORKER_DIR,encoding:'utf8',env:{...process.env,CI:'1'}}))[0].results;
const cnt=t=>sql(`SELECT COUNT(*) AS c FROM ${t}`)[0].c;
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const b64u=x=>Buffer.from(x).toString('base64url'),hm=s=>crypto.createHmac('sha256',SEC).update(s).digest('base64url');
const sid=b64u(crypto.randomBytes(16));sql(`INSERT INTO sessions (sid,sub,exp) VALUES ('${sid}','owner',${Date.now()+36e5})`);
const cb=b64u(JSON.stringify({sub:'owner',exp:Date.now()+36e5,sid}));const H={cookie:'sa='+cb+'.'+hm(cb)};
const me=await (await fetch(LOC+'/api/admin/me',{headers:H})).json();
const HA={...H,'x-csrf-token':me.csrf,'content-type':'application/json'};
const call=async(p,{m='GET',b,h={}}={})=>{const r=await fetch(LOC+p,{method:m,headers:{'content-type':'application/json',...h},body:b?JSON.stringify(b):undefined});let j=null,t=await r.text();try{j=JSON.parse(t)}catch(e){}return [r.status,j,t]};
const rnd=n=>crypto.randomBytes(n).toString('hex');
console.log('MODE',MODE);
let r=await call('/api/admin/exam/setup',{m:'POST',b:{},h:HA});ok(r[0]===200,'owner admin exam setup works (admin path unaffected): '+r[0]);
const s0=cnt('exam_students'),f0=cnt('exam_fail'),a0=cnt('exam_attempts');
const reg=()=>call('/api/exam/register',{m:'POST',b:{name:'Synthetic Reg',salt:rnd(16),dk:rnd(32)}});
if(MODE==='OFF'){
 r=await reg();ok(r[0]===404&&r[1]&&r[1].error==='closed','OFF: anonymous register rejected 404 closed: '+r[0]);
 r=await call('/api/exam/register',{m:'POST',b:{name:'Synthetic Reg',salt:rnd(16),dk:rnd(32)},h:H});ok(r[0]===404,'OFF: register rejected even with owner session: '+r[0]);
 for(const [p,m] of [['/exam','GET'],['/api/exam/salt','POST'],['/api/exam/login','POST'],['/api/exam/list','GET'],['/api/exam/start','POST'],['/api/exam/submit','POST'],['/api/exam/logout','POST']]){r=await call(p,{m,b:m==='POST'?{name:'zz',code:'AAAA'}:undefined});ok(r[0]===404&&r[2].indexOf('closed')>0||r[0]===404,'OFF: anonymous '+m+' '+p+' -> '+r[0])}
 r=await call('/api/exam/login',{m:'POST',b:{name:'zz',dk:rnd(32)},h:{cookie:'sa=garbage.garbage'}});ok(r[0]===404,'OFF: forged owner cookie does not open the area: '+r[0]);
 ok(cnt('exam_students')===s0&&cnt('exam_fail')===f0&&cnt('exam_attempts')===a0,`OFF: no insert / no rate-limit write before rejection (students ${s0}->${cnt('exam_students')}, exam_fail ${f0}->${cnt('exam_fail')})`);
 // owner pilot preserved
 r=await call('/exam',{h:H});ok(r[0]===200&&/<html/.test(r[2]),'OFF: owner-authenticated /exam page opens: '+r[0]);
 r=await call('/api/admin/exam/students',{m:'POST',b:{name:'Synthetic Pilot',test:true},h:HA});ok(r[0]===200&&r[1].code,'OFF: owner creates a synthetic test student');const code=r[1]&&r[1].code;
 r=await call('/api/exam/login',{m:'POST',b:{code:code.replace(/[^A-Za-z0-9]/g,'')},h:H});ok(r[0]===200&&r[1].token,'OFF: owner-session pilot student login works: '+r[0]);const tok=r[1]&&r[1].token;
 r=await call('/api/exam/list',{h:{...H,Authorization:'Bearer '+tok}});ok(r[0]===200&&Array.isArray(r[1].exams),'OFF: owner-session pilot list works: '+r[0]);
 r=await call('/api/exam/list',{h:{Authorization:'Bearer '+tok}});ok(r[0]===404,'OFF: same student token WITHOUT owner session is closed: '+r[0]);
 r=await call('/admin/exams',{h:H});ok(r[0]===200,'OFF: owner /admin/exams page opens: '+r[0]);
 r=await call('/api/admin/exam/students',{h:H});ok(r[0]===200&&r[1].students.length===1,'OFF: owner student list works');
 r=await call('/api/admin/exam/students/'+(await call('/api/admin/exam/students',{h:H}))[1].students[0].id+'/delete',{m:'POST',b:{},h:HA});ok(r[0]===200,'OFF: owner can delete the synthetic student: '+r[0]);
}else{
 r=await reg();ok(r[0]===200&&r[1].status==='pending','ON (synthetic): register creates a pending student: '+r[0]);
 ok(cnt('exam_students')===s0+1,'ON: one row inserted');
 const dk=rnd(32),salt=rnd(16);r=await call('/api/exam/register',{m:'POST',b:{name:'Synthetic Two',salt,dk}});ok(r[0]===200,'ON: second register');
 r=await call('/api/exam/login',{m:'POST',b:{name:'Synthetic Two',dk}});ok(r[0]===403&&r[1].error==='pending','ON: pending student cannot log in: '+r[0]);
 const pend=(await call('/api/admin/exam/pending',{h:H}))[1].pending;ok(pend.length===2,'ON: owner sees pending');
 r=await call('/api/admin/exam/students/'+pend[1].id+'/approve',{m:'POST',b:{},h:HA});ok(r[0]===200,'ON: owner approves one (trial): '+r[0]);
 const two=pend.find(x=>x.name==='Synthetic Two');await call('/api/admin/exam/students/'+two.id+'/approve',{m:'POST',b:{},h:HA});
 r=await call('/api/exam/login',{m:'POST',b:{name:'Synthetic Two',dk}});ok(r[0]===200&&r[1].token,'ON: approved student logs in without any owner session: '+r[0]);
 r=await call('/api/exam/list',{h:{Authorization:'Bearer '+r[1].token}});ok(r[0]===200,'ON: student list works anonymously: '+r[0]);
 r=await call('/exam');ok(r[0]===200,'ON: /exam page public: '+r[0]);
 const e=await call('/api/admin/exam/end-trial',{m:'POST',b:{},h:HA});ok(e[0]===200,'ON: owner cleanup (end-trial) removes self-registered rows: '+JSON.stringify(e[1]));
}
console.log(fails?'FAILS '+fails:'ALL PASS');
