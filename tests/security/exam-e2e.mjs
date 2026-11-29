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
const ex=(id,rel)=>({id,title:'ZZ-QA exam '+id,questions:[1,2,3].map(n=>({n,skill:'sk'+n,skill_title:'Skill '+n,level:'A',stem:'Question '+n,opts:{A:'a'+n,B:'b'+n,C:'c'+n,D:'d'+n},answer:['A','B','C'][n-1]}))});
let r=await adm('/api/admin/exam/import',{m:'POST',b:ex('zz-qa-e1')});ok(r[0]===200,'import synthetic exam e1');
r=await adm('/api/admin/exam/import',{m:'POST',b:ex('zz-qa-e2')});ok(r[0]===200,'import synthetic exam e2 (stays unreleased)');
r=await adm('/api/admin/exam/release',{m:'POST',b:{exam:'zz-qa-e1',released:true}});ok(r[0]===200,'release e1 only');
const mk=async(name,test)=>{const x=await adm('/api/admin/exam/students',{m:'POST',b:{name,test:!!test}});const l=await call('/api/exam/login',{m:'POST',b:{code:norm(x[1].code)}});return {id:x[1].id,code:x[1].code,tok:l[1]&&l[1].token,st:l[0]}};
const A=await mk('ZZ-QA A'),Bs=await mk('ZZ-QA B'),T=await mk('ZZ-QA T',true);
ok(A.tok&&Bs.tok&&T.tok,'3 synthetic students log in by code');
// visibility
r=await call('/api/exam/list',{h:BE(A.tok)});ok(r[0]===200&&r[1].exams.length===1&&r[1].exams[0].id==='zz-qa-e1','student A sees only the released exam');
r=await call('/api/exam/list',{h:BE(T.tok)});ok(r[1].exams.length===2,'test student sees both (pilot scope)');
r=await call('/api/exam/start',{m:'POST',b:{exam:'zz-qa-e2'},h:BE(A.tok)});ok(r[0]===404,'student A cannot start unreleased exam: '+r[0]);
// no answer leak pre-submit
r=await call('/api/exam/start',{m:'POST',b:{exam:'zz-qa-e1'},h:BE(A.tok)});const att=r[1]&&r[1].attempt;ok(r[0]===200&&att,'A starts e1');
const keys=new Set();(r[1].questions||[]).forEach(q=>Object.keys(q).forEach(k=>keys.add(k)));
ok([...keys].sort().join()==='comp,fig,id,n,opts,stem','question payload has only id,n,stem,comp,opts,fig: '+[...keys].sort().join());
ok(!/"answer"|"skill"|"level"/.test(r[2]),'start response has no answer/skill/level fields');
r=await call('/api/exam/list',{h:BE(A.tok)});ok(r[1].exams[0].score===null&&r[1].exams[0].started===true,'list shows no score before submit');
// cross-student isolation
r=await call('/api/exam/submit',{m:'POST',b:{attempt:att,answers:{}},h:BE(Bs.tok)});ok(r[0]===404,'student B cannot submit student A attempt: '+r[0]);
r=await call('/api/exam/start',{m:'POST',b:{exam:'zz-qa-e1'},h:BE(Bs.tok)});const attB=r[1].attempt;ok(attB&&attB!==att,'B gets own attempt id');
// A submits (q1 right, q2 wrong, q3 right)
const qs=(await call('/api/exam/start',{m:'POST',b:{exam:'zz-qa-e1'},h:BE(A.tok)}))[1].questions;ok((await call('/api/exam/start',{m:'POST',b:{exam:'zz-qa-e1'},h:BE(A.tok)}))[1].attempt===att,'restart returns same attempt (resumable)');
const ans={};ans[qs[0].id]='A';ans[qs[1].id]='D';ans[qs[2].id]='C';
r=await call('/api/exam/submit',{m:'POST',b:{attempt:att,answers:ans},h:BE(A.tok)});ok(r[0]===200&&r[1].score===2&&r[1].total===3,'A submit scored 2/3: '+JSON.stringify(r[1]));
ok(!/answer/.test(r[2]),'submit response does not reveal correct letters');
r=await call('/api/exam/submit',{m:'POST',b:{attempt:att,answers:ans},h:BE(A.tok)});ok(r[0]===409,'double submit refused: '+r[0]);
r=await call('/api/exam/start',{m:'POST',b:{exam:'zz-qa-e1'},h:BE(A.tok)});ok(r[0]===409,'re-start after submit refused (no retake): '+r[0]);
r=await call('/api/exam/list',{h:BE(Bs.tok)});ok(r[1].exams[0].done===false&&r[1].exams[0].score===null,'B list unaffected by A result');
r=await call('/api/exam/submit',{m:'POST',b:{attempt:attB,answers:{[qs[0].id]:'Z',[qs[1].id]:'__proto__',x:'A'}},h:BE(Bs.tok)});ok(r[0]===200&&r[1].score===0,'B junk answers score 0 without error');
// permission boundaries
for(const [p,m] of [['/api/admin/exam/students','GET'],['/api/admin/exam/results?exam=zz-qa-e1','GET'],['/api/admin/exam/results.csv?exam=zz-qa-e1','GET'],['/api/admin/me','GET']]){r=await call(p,{m,h:BE(A.tok)});ok(r[0]===401,'student bearer token rejected on '+p+': '+r[0])}
r=await call('/api/exam/list',{h:H});ok(r[0]===401,'owner cookie alone is not a student identity: '+r[0]);
r=await call('/api/admin/exam/students',{m:'POST',b:{name:'x'},h:H});ok(r[0]===403,'owner cookie without CSRF token refused on write: '+r[0]);
// results/csv owner
r=await adm('/api/admin/exam/results?exam=zz-qa-e1');ok(r[0]===200&&r[1].attempts.length===2,'owner results lists 2 submitted attempts');
ok(!/code_hash|"code"/.test(r[2]),'results do not expose code hashes/codes');
// CSV formula injection
const evil=await adm('/api/admin/exam/students',{m:'POST',b:{name:'=HYPERLINK("http://x")',test:false}});const el=await call('/api/exam/login',{m:'POST',b:{code:norm(evil[1].code)}});
await call('/api/exam/start',{m:'POST',b:{exam:'zz-qa-e1'},h:BE(el[1].token)});const aq=(await call('/api/exam/start',{m:'POST',b:{exam:'zz-qa-e1'},h:BE(el[1].token)}))[1];
await call('/api/exam/submit',{m:'POST',b:{attempt:aq.attempt,answers:{}},h:BE(el[1].token)});
r=await adm('/api/admin/exam/results.csv?exam=zz-qa-e1');ok(r[0]===200&&/"'=HYPERLINK/.test(r[2])&&!/(^|,)"=HYPERLINK/.test(r[2]),'CSV neutralises a formula-looking student name');
// revocation
r=await adm('/api/admin/exam/students/'+Bs.id+'/deactivate',{m:'POST',b:{}});r=await call('/api/exam/list',{h:BE(Bs.tok)});ok(r[0]===401,'deactivated student token dead immediately: '+r[0]);
await adm('/api/admin/exam/students/'+Bs.id+'/activate',{m:'POST',b:{}});
r=await adm('/api/admin/exam/students/'+Bs.id+'/newcode',{m:'POST',b:{}});const newc=r[1].code;r=await call('/api/exam/list',{h:BE(Bs.tok)});ok(r[0]===401,'newcode revokes the old token: '+r[0]);
r=await call('/api/exam/login',{m:'POST',b:{code:norm(newc)}});ok(r[0]===200,'new code works');const tok2=r[1].token;
r=await call('/api/exam/logout',{m:'POST',b:{},h:BE(tok2)});r=await call('/api/exam/list',{h:BE(tok2)});ok(r[0]===401,'logout revokes that token server-side: '+r[0]);
r=await adm('/api/admin/exam/students/'+A.id+'/delete',{m:'POST',b:{}});ok(r[0]===200&&r[1].attempts>=1,'owner deletes student A with attempts: '+JSON.stringify(r[1]));
r=await call('/api/exam/list',{h:BE(A.tok)});ok(r[0]===401,'deleted student token dead: '+r[0]);
ok(sql(`SELECT COUNT(*) AS c FROM exam_attempts WHERE student_id='${A.id}'`)[0].c===0&&sql(`SELECT COUNT(*) AS c FROM exam_students WHERE id='${A.id}'`)[0].c===0,'no row left for deleted student (students/attempts)');
r=await adm('/api/admin/exam/results?exam=zz-qa-e1');ok(!/ZZ-QA A"/.test(r[2]),'deleted student absent from results');
// void -> retake
const Tq=(await call('/api/exam/start',{m:'POST',b:{exam:'zz-qa-e1'},h:BE(T.tok)}))[1];
await call('/api/exam/submit',{m:'POST',b:{attempt:Tq.attempt,answers:{}},h:BE(T.tok)});
await adm('/api/admin/exam/attempts/'+Tq.attempt+'/void',{m:'POST',b:{}});r=await call('/api/exam/start',{m:'POST',b:{exam:'zz-qa-e1'},h:BE(T.tok)});ok(r[0]===200&&r[1].attempt!==Tq.attempt,'owner void allows a fresh attempt');
// import integrity
r=await adm('/api/admin/exam/import',{m:'POST',b:ex('zz-qa-e1')});ok(r[0]===409,'re-import of an exam with submitted attempts refused: '+r[0]);
const bad=ex('zz-qa-bad');bad.questions[0].stem='<img src=x onerror=alert(1)>';r=await adm('/api/admin/exam/import',{m:'POST',b:bad});ok(r[0]===400,'import with HTML in stem refused: '+r[0]);
const bad2=ex('zz-qa-bad2');bad2.questions[0].fig='<svg><script>1</script></svg>';r=await adm('/api/admin/exam/import',{m:'POST',b:bad2});ok(r[0]===400,'import with script in figure refused: '+r[0]);
// rate limits
const ip='9.9.9.9';let last;for(let i=0;i<12;i++){last=await call('/api/exam/login',{m:'POST',b:{code:'AAAABBBBCCCCDDDD'},ip});}
ok(last[0]===429,'12 bad code logins from one IP end in 429: '+last[0]);
r=await call('/api/exam/login',{m:'POST',b:{code:norm(T.code)},ip});ok(r[0]===429,'that IP is also blocked for a valid code during the window: '+r[0]);
r=await call('/api/exam/login',{m:'POST',b:{code:norm(T.code)},ip:'9.9.9.10'});ok(r[0]===200,'another IP still logs in (valid login refunds its claim)');
let reg=[];for(let i=0;i<7;i++){reg.push((await call('/api/exam/register',{m:'POST',b:{name:'ZZ-QA R'+i,salt:crypto.randomBytes(16).toString('hex'),dk:crypto.randomBytes(32).toString('hex')},ip:'8.8.8.8'}))[0])}
ok(reg.slice(0,5).every(x=>x===200)&&reg[5]===429,'register: 5 per IP then 429: '+reg.join(','));
// cleanup
await adm('/api/admin/exam/students/'+evil[1].id+'/delete',{m:'POST',b:{}});
r=await adm('/api/admin/exam/end-trial',{m:'POST',b:{}});ok(r[0]===200,'end-trial removes self-registered rows: '+JSON.stringify(r[1]));
r=await adm('/api/admin/exam/purge-test',{m:'POST',b:{}});ok(r[0]===200,'purge-test removes ZZ-QA students: '+JSON.stringify(r[1]));
for(const e of ['zz-qa-e1','zz-qa-e2'])await adm('/api/admin/exam/delete-exam',{m:'POST',b:{exam:e}});
ok(cnt('exam_students')===0&&cnt('exam_attempts')===0&&cnt('exam_exams')===0&&cnt('exam_questions')===0,`cleanup leaves no students/attempts/exams/questions (students ${cnt('exam_students')}, attempts ${cnt('exam_attempts')})`);
console.log('residual exam_fail rows (rate-limit counters/revocation markers, no names):',cnt('exam_fail'));
console.log(fails?'FAILS '+fails:'ALL PASS');
