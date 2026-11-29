import crypto from 'crypto';import { execSync } from 'child_process';
const LOC='http://127.0.0.1:8788',SEC=process.env.SESSION_SECRET,B=(process.env.WRANGLER||'wrangler');
const sql=q=>execSync(`${B} d1 execute DB --local --persist-to ${process.env.D1_STATE} --json --command "${q}"`,{cwd:process.env.WORKER_DIR,encoding:'utf8',env:{...process.env,CI:'1'}});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const b64u=x=>Buffer.from(x).toString('base64url'),hm=s=>crypto.createHmac('sha256',SEC).update(s).digest('base64url');
const sid=b64u(crypto.randomBytes(16));sql(`INSERT INTO sessions (sid,sub,exp) VALUES ('${sid}','owner',${Date.now()+36e5})`);
const cb=b64u(JSON.stringify({sub:'owner',exp:Date.now()+36e5,sid}));const H={cookie:'sa='+cb+'.'+hm(cb)};
const me=await (await fetch(LOC+'/api/admin/me',{headers:H})).json();
const hd={...H,'x-csrf-token':me.csrf,'content-type':'application/json',origin:LOC};
const post=async(p,b,m='POST')=>{const r=await fetch(LOC+p,{method:m,headers:hd,body:JSON.stringify(b)});let j;try{j=await r.json()}catch(e){j=null}return [r.status,j]};
const mk=async(type,title,payload,status='draft')=>post('/api/admin/items',{type,title,payload,status});
console.log('migrate',(await post('/api/admin/migrate',{}))[0]);const ids={};
for(const [k,t,p] of [['stage','ZZ stage',{sid:'zzst',title:'ZZ stage',ord:5,grades:['zzg']}],['grade','ZZ grade',{id:'zzg',title:'ZZ grade'}],['term','ZZ term',{g:'zzg',tid:'zzt',title:'ZZ term',ord:1}],['unit','ZZ unit',{g:'zzg',uid:'zzu',title:'ZZ unit',ord:1}]]){
  const [s,j]=await mk(k,t,p);ids[k]=j&&(j.id||(j.item&&j.item.id));ok(s===200||s===201,'create empty '+k+' ('+s+') id='+ids[k]);}
const [bs,bj]=await mk('unit','bad',{g:'zzg',uid:'BAD ID!',title:'x'});ok(bs>=400,'invalid unit id refused ('+bs+')');
let tax=await (await fetch(LOC+'/api/admin/taxonomy',{headers:H})).json();
ok(tax.stage_items===undefined&&tax.stages.some(x=>x.sid==='zzst')&&tax.grade_items.some(x=>x.id==='zzg')&&tax.term_items.some(x=>x.tid==='zzt')&&tax.unit_items.some(x=>x.uid==='zzu'),'all 4 empty entities appear in the admin taxonomy view');
// edit (reorder + hide)
const g=await (await fetch(LOC+'/api/admin/items/'+ids.term,{headers:H})).json();
const it=g.item;const [us,uj]=await post('/api/admin/items/'+ids.term,{type:'term',title:'ZZ term',payload:{...JSON.parse(typeof it.payload==='string'?it.payload:JSON.stringify(it.payload)),ord:7,hide:true},rev:it.rev,ts:it.updated_at,status:it.status},'PUT');
console.log('PUT',us,JSON.stringify(uj).slice(0,150));ok(us===200,'edit term: reorder to 7 and hide');
tax=await (await fetch(LOC+'/api/admin/taxonomy',{headers:H})).json();
const tt=tax.term_items.find(x=>x.tid==='zzt');ok(tt&&tt.ord===7&&tt.hide===true,'term shows ord 7 and hidden');
// publish then public feed
const [ps,pj]=await post('/api/admin/items/'+ids.grade+'/status',{status:'published'});console.log('pub',ps,JSON.stringify(pj).slice(0,120));
const feed=await (await fetch(LOC+'/api/public/content')).json();ok(feed.items.some(x=>x.id===ids.grade),'published grade is in the public feed');
ok(!feed.items.some(x=>x.id===ids.unit),'draft unit is NOT in the public feed');
const [as,aj]=await post('/api/admin/items/'+ids.grade+'/status',{status:'archived'});ok(as===200,'archive grade ('+as+')');
const feed2=await (await fetch(LOC+'/api/public/content')).json();ok(!feed2.items.some(x=>x.id===ids.grade),'archived grade leaves the feed');
const ds=(await fetch(LOC+'/api/admin/items/'+ids.unit,{method:'DELETE',headers:hd})).status;ok(ds===200||ds===204,'delete empty unit ('+ds+')');
console.log(fails?'FAILS '+fails:'ALL PASS');
