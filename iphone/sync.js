// account and record sync. The page works without it; everything here runs only after the user logs in.
(function(){'use strict';
const URL_='https://umbhnuthgduedqwummes.supabase.co/rest/v1/rpc/listening_',KEY='sb_publishable_oziI--e4MEe-ajxMZhW6iQ_6pm_ONA7';
const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const rid=()=>[...crypto.getRandomValues(new Uint8Array(6))].map(x=>x.toString(16).padStart(2,'0')).join('');
const obj=x=>x&&typeof x=='object'&&!Array.isArray(x)?x:{},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// settings that belong to the phone, not to the person
const LOCAL=['theme','ja','tut'];
const pick=C=>{const o={};for(const k of Object.keys(C).sort())if(!LOCAL.includes(k))o[k]=C[k];return o};

// ---------- merge: never loses an answer made on either side ----------
// doc = {v,h:{question:record},f:{question:[on,time]},d:{device:{day:{part:[got,max]}}},m:[tests],c:[time,settings]}
function merge(a,b,first){const o={v:1,h:{},f:{},d:{},m:[],c:null};
  const A=obj(a.h),B=obj(b.h);for(const id of new Set([...Object.keys(A),...Object.keys(B)])){const x=A[id],y=B[id];if(!x||!y){o.h[id]=x||y;continue}
    const w=(y.t||0)>(x.t||0)?y:x,r=Object.assign({},w,{n:Math.max(x.n||0,y.n||0)}),best=Math.max(x.b||0,y.b||0);if(x.b!=null||y.b!=null)r.b=best;o.h[id]=r}
  const f=obj(a.f),g=obj(b.f);for(const id of new Set([...Object.keys(f),...Object.keys(g)])){const x=f[id],y=g[id];o.f[id]=!x?y:!y?x:y[1]>x[1]?y:x}
  // each phone counts its own points; the shown total is the sum over phones
  const d=obj(a.d),e=obj(b.d);for(const v of new Set([...Object.keys(d),...Object.keys(e)])){const x=obj(d[v]),y=obj(e[v]),r=o.d[v]={};for(const k of new Set([...Object.keys(x),...Object.keys(y)])){const p=obj(x[k]),q=obj(y[k]),s=r[k]={};for(const P of new Set([...Object.keys(p),...Object.keys(q)]))s[P]=!p[P]?q[P]:!q[P]?p[P]:q[P][1]>p[P][1]?q[P]:p[P]}}
  const seen=new Set();for(const x of [...(a.m||[]),...(b.m||[])]){const k=x.t+'/'+x.s;if(!seen.has(k)){seen.add(k);o.m.push(x)}}o.m.sort((x,y)=>x.t-y.t);
  const c=a.c,k=b.c;o.c=!c?k:!k?c:first||k[0]>c[0]?k:c;return o}

let acc=get('acc',null),P=null,busy=null,timer=0,again=false,err='';
const keep=()=>acc?put('acc',acc):localStorage.removeItem('acc');
async function call(f,body){const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);
  try{const r=await fetch(URL_+f,{method:'POST',headers:{apikey:KEY,'content-type':'application/json'},body:JSON.stringify(body),signal:c.signal});if(!r.ok)throw Error('http '+r.status);return await r.json()}finally{clearTimeout(t)}}
const NET='つながりませんでした。電波のある所でもう一度ためしてください';

// ---------- what this phone holds ----------
let dev=get('dev',null);if(!dev){dev=rid();put('dev',dev)}
let D=get('td',null),FM=get('fm',null),CT=get('ct',0),last='';
function doc(){return {v:1,h:P.H,f:FM,d:D,m:get('mocks',[]),c:[CT,pick(P.C)]}}
function sum(){const o={};for(const v in D)for(const k in D[v]){const s=o[k]||(o[k]={});for(const p in D[v][k]){const x=s[p]||(s[p]=[0,0]);x[0]+=D[v][k][p][0];x[1]+=D[v][k][p][1]}}return o}
const into=(t,s)=>{for(const k in t)delete t[k];Object.assign(t,s)};
function apply(o){into(P.H,o.h);FM=o.f;D=o.d;if(!D[dev])D[dev]={};into(P.F,Object.fromEntries(Object.entries(FM).filter(x=>x[1][0]).map(x=>[x[0],1])));into(P.TR,sum());
  if(o.c&&o.c[1]){CT=o.c[0];for(const k in o.c[1])if(!LOCAL.includes(k))P.C[k]=o.c[1][k];last=JSON.stringify(pick(P.C));put('cfg',P.C)}
  put('h',P.H);put('fm',FM);put('td',D);put('fav',P.F);put('trend',P.TR);put('mocks',o.m);put('ct',CT);P.changed()}
function dirty(){if(!acc)return;if(!acc.dirty){acc.dirty=1;keep()}acc.n=(acc.n||0)+1;if(acc.token&&!timer)timer=setTimeout(()=>{timer=0;sync()},20000)}

// ---------- sync: take the newest copy, merge, send; repeat if another phone was faster ----------
async function run(first){for(let i=0;i<6;i++){if(!acc||!acc.token)return false;const who=acc.token,n=acc.n||0;let r=await call('pull',{p_token:who,p_rev:first?-1:acc.rev||0});if(!acc||acc.token!==who)return false;
    if(r.error){if(r.code=='auth'){acc.token=null;keep()}throw Error(r.error)}
    if(r.data){if(r.data.v>1)throw Error('アプリを新しくしてください');const b=doc(),o=merge(b,r.data,first);if(!same(o,b))apply(o);if(!same(canon(doc()),canon(r.data)))acc.dirty=1}else if(!r.rev)acc.dirty=1;
    acc.rev=r.rev;first=false;if(!acc.dirty){acc.at=Date.now();keep();return true}
    const m=acc.n||0;r=await call('push',{p_token:who,p_rev:acc.rev,p_data:doc()});if(!acc||acc.token!==who)return false;
    if(r.error){if(r.code=='auth'){acc.token=null;keep()}throw Error(r.error)}
    if(r.conflict)continue;acc.rev=r.rev;acc.at=Date.now();if((acc.n||0)===m)acc.dirty=0;keep();return true}
  throw Error('混み合っています。少し待ってください')}
const canon=x=>x&&typeof x=='object'?Array.isArray(x)?x.map(canon):Object.keys(x).sort().reduce((o,k)=>(o[k]=canon(x[k]),o),{}):x;
function sync(first){if(!acc||!acc.token)return Promise.resolve(false);if(busy){again=true;return busy}
  busy=run(first).then(r=>{err='';return r},e=>{err=/^(http|Failed|The |signal|Load|Network)|abort/i.test(e.message)||e.name!='Error'?NET:e.message;return false}).then(r=>{busy=null;P.status();if(again){again=false;if(acc&&acc.dirty)sync()}return r});P.status();return busy}

async function enter(f,id,pw,sure){id=id.trim().toLowerCase();
  const swap=acc&&acc.id&&acc.id!==id;if(swap&&acc.dirty&&!sure)return {ask:`このスマホには「${acc.id}」の、まだ送っていない記録があります。別のIDで入ると消えます。よければもう一度押してください`};
  let r;try{r=await call(f,{p_id:id,p_pass:pw})}catch(e){return {error:NET}}if(r.error)return r;
  // records of another account stay out of this one
  if(swap){dev=rid();put('dev',dev);apply({h:{},f:{},d:{},m:[],c:null});CT=0;put('ct',0)}
  const link=!acc||acc.id!==r.id;acc={id:r.id,token:r.token,rev:0,dirty:0};keep();if(busy)await busy;await sync(link);return {ok:true,synced:!err}}

window.Sync={merge,
  init(p){P=p;if(!D){D={[dev]:JSON.parse(JSON.stringify(P.TR))};put('td',D)}if(!D[dev])D[dev]={};if(!FM){FM={};for(const k in P.F)FM[k]=[1,1];put('fm',FM)}last=JSON.stringify(pick(P.C));if(acc&&acc.token)setTimeout(()=>sync(),1500)},
  trend(day,p,g,m){const o=D[dev][day]||(D[dev][day]={}),x=o[p]||(o[p]=[0,0]);x[0]+=g;x[1]+=m;put('td',D);dirty()},
  fav(id,on){FM[id]=[on?1:0,Date.now()];put('fm',FM);dirty()},
  cfg(){const s=JSON.stringify(pick(P.C));if(s===last)return;last=s;CT=Date.now();put('ct',CT);dirty()},
  touch:dirty,
  hide(){if(acc&&acc.token&&acc.dirty){clearTimeout(timer);timer=0;sync()}},
  show(){if(acc&&acc.token&&(acc.dirty||Date.now()-(acc.at||0)>60000))sync()},
  now:()=>sync(),login:(i,p,s)=>enter('login',i,p,s),signup:(i,p,s)=>enter('signup',i,p,s),
  async password(p){try{return await call('password',{p_token:acc.token,p_pass:p})}catch(e){return {error:NET}}},
  // logging out keeps the records on this phone
  async logout(){if(busy)await busy;if(acc.dirty)await sync();const t=acc.token;acc.token=null;err='';keep();P.status();if(t)call('logout',{p_token:t}).catch(()=>{});return !acc.dirty},
  async remove(){let r;try{r=await call('delete',{p_token:acc.token})}catch(e){return {error:NET}}if(r.error)return r;acc=null;err='';keep();return r},
  get state(){return {id:acc&&acc.id,on:!!(acc&&acc.token),at:acc&&acc.at,dirty:!!(acc&&acc.dirty),busy:!!busy,err}}};
})();
