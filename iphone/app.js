(function(){'use strict';
const D=window.DATA,$=s=>document.querySelector(s),N=window.Native||null;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const PARTS=['1','2','3','4','5','6'];
const SUB={1:['1a','1b'],2:['2'],3:['3'],4:['4a','4b','4c'],5:['5'],6:['6a','6b']};
const SUBN={'1a':'A 短い文','1b':'B 短い文と絵','2':'短い対話と絵','3':'短い対話','4a':'A 図表・並べかえ','4b':'A 表を埋める','4c':'B 条件に合うもの','5':'講義','6a':'A 二人の対話','6b':'B 四人の会話'};
const PN={1:'短い発話',2:'対話と絵',3:'対話',4:'図表と条件',5:'講義',6:'長い会話'};
const FIRST={'1a':1,'1b':5,'2':9,'3':12,'4a':18,'4b':22,'4c':26,'5':27,'6a':34,'6b':36};
const COUNT={'1a':4,'1b':4,'2':3,'3':6,'4a':1,'4b':1,'4c':1,'5':1,'6a':1,'6b':1};
const MAX={'1a':4,'1b':3,'2':4,'3':3,'4a':4,'4b':4,'4c':4,'5':16,'6a':6,'6b':8};
// seconds measured on the official recording
const T={pre:{'4a':12,'4b':18.8,'4c':15.9,'5':63,'6a':15.9,'6b':16.9},gap:{'1a':4.8,'1b':3.8,'2':3.8},ans:{'1a':6.8,'1b':4.8,'2':4.8,'3':8.8,'4a':20.8,'4b':24,'4c':9,'5':51,'6a':20.9,'6b':20.9}};
const big=p=>p[0],Q={};for(const p in D.parts)for(const q of D.parts[p]){q.p=p;Q[q.id]=q}
let H=load('h',{}),F=load('fav',{}),C=Object.assign({min:20,parts:['1','2','3','4','5','6'],ears:true,replay:true,ja:false,speed:1,theme:'auto',by:'min',tpt:30,tmin:10,tparts:['1','2','3','4','5','6'],pre:{},rway:'test',rby:'min',rpt:30,rmin:10,rparts:['1','2','3','4','5','6'],rfill:false,goal:null,tut:0,tr:true,exam:'2027-01-16',mm:20},load('cfg',{}));
const cfg=()=>{save('cfg',C);Sync.cfg()};
// reading time before the audio: the official one unless the user has set a number of seconds
const preOf=p=>C.pre[p]!=null?C.pre[p]:T.pre[p]||0,preSet=()=>Object.keys(C.pre).some(p=>Math.abs(C.pre[p]-(T.pre[p]||0))>=.5);

// ---------- answers and points (official allotment) ----------
function slots(q){const p=q.p,n=FIRST[p];
  if(p=='4a')return q.ans.map((a,i)=>({n:n+i,a,k:(q.pics||q.opt).length,g:0,pt:4}));
  if(p=='4b')return q.ans.map((a,i)=>({n:n+i,a,k:q.opt.length,g:i,pt:1}));
  if(p=='5')return [{n:27,a:q.a1,k:4,g:0,pt:3},...q.ans.map((a,i)=>({n:28+i,a,k:q.opt.length,g:1+(i>>1),pt:2})),{n:32,a:q.a2,k:4,g:3,pt:4},{n:33,a:q.a3,k:4,g:4,pt:5}];
  if(p=='6a')return q.Q.map((x,i)=>({n:34+i,a:x[2],k:4,g:i,pt:3}));
  if(p=='6b')return [{n:36,a:q.a1,k:q.ch1.length,g:0,pt:4},{n:37,a:q.a2,k:4,g:1,pt:4}];
  return [{n:n,a:q.a,k:4,g:0,pt:MAX[p]}]}
function points(q,an){const s=slots(q),ok={};let r=0;s.forEach((x,i)=>{ok[x.g]=(ok[x.g]??x.pt)*(an&&an[i]===x.a?1:0)});for(const g in ok)r+=ok[g];return r}
// points per day and part, for the trend chart: {day:{part:[got,max]}}
let TR=load('trend',{});
function trend(id,g,m){const p=Q[id].p[0],d=day(new Date()),o=TR[d]||(TR[d]={}),x=o[p]||(o[p]=[0,0]);x[0]+=g;x[1]+=m;save('trend',TR);Sync.trend(d,p,g,m)}
function record(id,pt){if(pt!=null)trend(id,pt,MAX[Q[id].p]);const h=H[id]||(H[id]={n:0});h.t=Date.now();h.n++;if(pt!=null){h.o=[h.s??(h.p!=null&&h.p<MAX[Q[id].p]?0:null),h.u||'',h.g||0];stage(id,pt);h.b=Math.max(h.b||0,pt)}save('h',H);Sync.touch()}
// ---------- review: a missed question comes back until it is right three times, a day and then three days apart ----------
// h.s = right answers in a row since the miss (0-2), h.u = day it is due, h.g = graduated, h.o = the state before the last answer
const inDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return day(d)};
function stage(id,pt){const h=H[id],[s,u,g]=h.o||[null,'',0];h.p=pt;delete h.s;delete h.u;delete h.g;if(g)h.g=g;if(pt<MAX[Q[id].p]){h.s=0;h.u=inDays(0);delete h.g}
  else if(s!=null){if(u&&u>inDays(0)){h.s=s;h.u=u}else if(s>=2)h.g=1;else{h.s=s+1;h.u=inDays([1,3][s])}}}
const inRev=q=>{const h=H[q.id];return !!h&&(h.s!=null||h.p!=null&&h.p<MAX[q.p])};
const later=q=>{const h=H[q.id];return !!h&&h.s>0&&h.u>inDays(0)};
const pool=ps=>ps.flatMap(p=>D.parts[p]);
const wrong=q=>inRev(q)&&!later(q); // to be solved again today
function gained(P){let g=0,m=0;for(const q of pool(SUB[P])){m+=MAX[q.p];g+=(H[q.id]&&H[q.id].p)||0}return [g,m]}
function shuffled(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
const fresh=l=>shuffled(l).sort((a,b)=>((H[a.id]||{}).t||0)-((H[b.id]||{}).t||0));

// ---------- timeline ----------
const dur=it=>it.c?(it.e||D.dur[it.c]||0)-(it.o||0):it.s||(it.t?it.t.length*165+400:0);
const say=t=>({t:t.replace(/，/g,'、').replace(/[〜～]/g,'から')});
const X=n=>({c:D.x[n]});
function items(q,mode,no){const p=q.p,k=q.k,o=[];let ph='m';const a=(x,P)=>{if(P)ph=P;o.push(Object.assign({p:ph},typeof x=='number'?{s:Math.round(x*1000)}:x))},m={c:k.m};
  if(mode=='ears'){
    if(C.ja){a(say('第'+big(p)+'問。'+(q.sc||'')),'pre');a(.5);if(p=='4c'){a(say('条件。'+q.c.join('。')+'。'));a(1.2)}}else a(.8,'pre');
    a(m,'m');
    if(p=='1a'){a(1.2);a(m);a(.8);a({c:k.q});a(3.5,'ans');a(X('a'+q.a),'rev')}
    else if(p=='1b'){a(1.8);a(m);a(3,'ans');a(.1,'rev')}
    else if(p=='2'){a(2.5);a(m);a(3.5,'ans');a(.1,'rev')}
    else if(p=='3'){a(.9);a({c:k.q});a(4,'ans');a(X('a'+q.a),'rev')}
    else if(p=='4c'){a(5,'ans');a(X('a'+q.sp.indexOf(q.a)),'rev')}
    else if(p=='5'){a(1.5);a({c:k.q});a(5,'ans');a(X('a'+q.a1));a(1.2);a({c:k.b});a(5);a(X('s'+q.a2));a(1.2);a({c:k.c});a(1);a({c:k.r});a(5);a(X('a'+q.a3),'rev')}
    else if(p=='6a'){a(1.2);a({c:k.q});a(4,'ans');a(X('a'+q.Q[0][2]));a(1);a({c:k.r});a(4);a(X('a'+q.Q[1][2]),'rev')}
    else if(p=='6b'){a(1.2);a({c:k.q});a(4,'ans');a(X('a'+q.a1),'rev')}
    else a(3,'ans'),a(.1,'rev');
    a(.7);if(C.ja){a(say(q.ex));a(.8)}
    if(C.replay&&p!='5'&&big(p)!='6'){a(X('again'),'re');a(.6);a(m);a(1.4)}else a(1.2);
    return o}
  const test=mode=='exam',f=test?1:.6;
  const rd=preOf(p);if(rd)a(rd*(mode=='watch'&&C.pre[p]==null?f:1),'pre');else if(mode!='exam')a(C.pre[p]!=null?.6:1.4,'pre');
  if(test){a(X((D.x['g'+no]?'g':'n')+no),'pre');a(2.3)}
  a(m,'m');if(T.gap[p]){a(T.gap[p],'gap');a(X('la'));a(1.9);a(m,'m')}
  if(p=='5'){a(T.ans['5']*f,'ans');if(test){a(X('n32'),'m');a(2.3)}a({c:k.b},'m');a(7.5,'ans');if(test){a(X('n33'),'m');a(2.3)}a({c:k.c},'m');a(30.9*f,'ans')}
  else if(mode!='slow')a(T.ans[p]*(test?1:p<'4'?.9:.7),'ans');
  if(mode=='watch'){if(['1a','1b','2','3','4c'].includes(p))a(X('a'+q.a),'rev');a(p<'4'?4.5:9,'rev')}
  if(mode=='slow')a(.3,'ans');
  return o}
const total=o=>o.reduce((s,x)=>s+dur(x),0);
let S=load('sess',null);if(S&&!S.gs.every(g=>g.id==='end'||Q[g.id]))S=null;
const keep=()=>save('sess',S);
const items_=(g,mode=S.mode)=>g.id=='end'?[{s:800,p:'m'},Object.assign({p:'m'},X('end')),{s:900,p:'m'}]:items(Q[g.id],mode,g.no);
function start(gs,mode,title,opt={}){
  let it=[];gs.forEach((g,i)=>{const o=items_(g,mode);o.forEach(x=>{x.g=i;it.push(x)})});
  S={gs,mode,title,items:it,an:{},done:{},peek:false,limit:opt.limit||0,over:false,t0:Date.now(),back:opt.back||null,seq:opt.seq||null,si:opt.si||0};keep();send(it,gs.map(name),opt.limit);openPlayer()}
function send(it,names,limit,at){if(!N)return;N.askNotify&&N.askNotify();N.play(JSON.stringify({items:it.map(x=>{const y={g:x.g||0,p:x.p};if(x.c)y.c=x.c;if(x.t)y.t=x.t;if(x.s)y.s=x.s;if(x.o)y.o=x.o;if(x.e)y.e=x.e;return y}),names,limit:limit||0,speed:C.speed,start:at||0}));st={on:true,playing:true,i:at||0,g:(it[at||0]||{}).g||0,p:(it[at||0]||{}).p}}
const name=g=>g.id=='end'?'おつかれさまでした':'第'+big(Q[g.id].p)+'問 '+SUBN[Q[g.id].p]+(g.no?'（問'+g.no+'）':'');

function bus(o={}){const parts=(o.parts||C.parts).slice(),src=o.src||(p=>D.parts[p]),mins=o.min||C.min,ears=o.ears||C.ears;let ps=parts.flatMap(P=>SUB[P]);if(ears&&(!C.ja||tts()<0))ps=ps.filter(p=>p!='4c');
  ps=ps.filter(p=>src(p).length);if(!ps.length){toast(o.src?'耳だけで出せるまちがいがありません':'大問を1つ以上えらんでください');return}
  // the part with the least playing time so far goes next, so the minutes are shared fairly
  const mode=ears?'ears':'watch',lim=mins*60000,L={},used={},sp={};ps.forEach(p=>L[p]=fresh(src(p)));parts.forEach(P=>used[P]=Math.random()*20000);
  const gs=[];let sum=0,last='';while(sum<lim*1.7*Math.max(1,C.speed)&&gs.length<1500){
    const P=parts.filter(P=>SUB[P].some(p=>L[p])).sort((a,b)=>used[a]-used[b]+(a==last?1e5:0)-(b==last?1e5:0))[0];last=P;
    const subs=SUB[P].filter(p=>L[p]),p=subs.sort((a,b)=>(sp[a]||0)-(sp[b]||0))[0];sp[p]=(sp[p]||0)+1;
    const n=sp[p]-1,q=L[p][n%L[p].length],d=total(items(q,mode));gs.push({id:q.id});used[P]+=d;sum+=d}
  gs.push({id:'end'});start(gs,mode,(o.title||'')+mins+'分ぶっとうし',{limit:lim})}
function mock(ps,title){const gs=[];for(const p of ps){const l=fresh(D.parts[p]).slice(0,COUNT[p]);l.forEach((q,i)=>gs.push({id:q.id,no:FIRST[p]+i}))}start(gs,'exam',title)}
// ---------- mini test: any number of points (or minutes), any parts, shared out like the real allotment ----------
let avg={};function secs(p){return avg[p]||(avg[p]=D.parts[p].reduce((a,q)=>a+total(items(q,'exam',FIRST[p])),0)/D.parts[p].length)}
const W=p=>MAX[p]*COUNT[p],PTMAX=300;
function plan(pt,parts,loose,av=p=>D.parts[p].length){
  const w=parts.flatMap(P=>SUB[P]).reduce((a,p)=>a+W(p),0);if(!w)return null;
  // best[x] = [cost, {sub:count}] for exactly x points; cost = distance from the real share, a chosen part left out costs a lot
  let best=[[0,{}]];
  for(const P of parts){let b=[[0,{}]];
    for(const p of SUB[P]){const nb=[];b.forEach((c,x)=>{for(let n=0;c&&x+n*MAX[p]<=pt&&n<=av(p);n++){const y=x+n*MAX[p],k=c[0]+(n*MAX[p]-pt*W(p)/w)**2/W(p);if(!nb[y]||k<nb[y][0])nb[y]=[k,Object.assign({},c[1],{[p]:n})]}});b=nb}
    // ...unless even one question would be more than twice its fair share (part 5 is 16 points and five minutes)
    if(b[0]&&!loose&&pt*SUB[P].reduce((a,p)=>a+W(p),0)/w>=Math.min(...SUB[P].map(p=>MAX[p]))/2)b[0]=[b[0][0]+1e7,b[0][1]];
    const nx=[];best.forEach((c,x)=>{if(c)b.forEach((d,y)=>{if(d&&x+y<=pt&&(!nx[x+y]||c[0]+d[0]<nx[x+y][0]))nx[x+y]=[c[0]+d[0],Object.assign({},c[1],d[1])]})});best=nx}
  let x=pt;while(x>0&&!best[x])x--;if(!x)return null;
  const n=best[x][1];return {pt:x,n,ms:Object.keys(n).reduce((a,p)=>a+n[p]*secs(p),0)}}
// m = mini test, r = the same thing built from the questions still marked wrong
const KEY={m:{by:'by',pt:'tpt',min:'tmin',parts:'tparts'},r:{by:'rby',pt:'rpt',min:'rmin',parts:'rparts'}},kind=()=>tab=='redo'?'r':'m',G=(k,x)=>C[KEY[k][x]];
const bad=p=>D.parts[p].filter(wrong),avail=k=>p=>k=='r'&&!C.rfill?bad(p).length:D.parts[p].length;
let pc={};
function test(k='m'){const by=G(k,'by'),pt=G(k,'pt'),lim=G(k,'min')*60000,parts=G(k,'parts'),av=avail(k),subs=parts.flatMap(P=>SUB[P]).filter(p=>av(p)),
  id=[k,by,pt,lim,parts,JSON.stringify(C.pre),k=='r'?subs.map(av)+'/'+C.rfill:''].join('|');if(pc[k]&&pc[k].id==id)return pc[k].v;
  let v=null;if(subs.length){const least=Math.min(...subs.map(p=>MAX[p]));
    if(by=='pt')v=plan(Math.max(pt,least),parts,0,av);
    else{const f=plan(100,parts,0,av),g=Math.round(lim/(f.ms/f.pt));
      for(let x=Math.max(least,g-14);x<=Math.min(PTMAX,g+14);x++)for(const lo of [0,1]){const c=plan(x,parts,lo,av),e=c&&Math.abs(c.ms-lim)+lo*25000;if(c&&c.pt==x&&(!v||e<v.e))v=Object.assign(c,{e})}
      if(!v)v=plan(Math.min(PTMAX,Math.max(least,g)),parts,0,av)}}
  pc[k]={id,v};return v}
function pick(k,p,n){if(k=='m')return fresh(D.parts[p]).slice(0,n);const w=fresh(bad(p)).slice(0,n);return w.concat(fresh(D.parts[p].filter(q=>!wrong(q))).slice(0,n-w.length))}
function mini(k='m'){const t=test(k);if(!t){toast(k=='r'?'まちがえた問題がまだありません':'大問を1つ以上えらんでください');return}
  const gs=[];for(const P of PARTS)for(const p of SUB[P])pick(k,p,t.n[p]||0).forEach((q,i)=>gs.push({id:q.id,no:FIRST[p]+i%COUNT[p]}));
  start(gs,'exam',(k=='r'?'まちがい模試 ':'ミニテスト ')+t.pt+'点');S.mini=true;if(k=='r'){S.redo=1;S.was=gs.filter(g=>wrong(Q[g.id])).map(g=>g.id)}keep()}
function slow(list,title,i=0,back){if(!list.length){toast('まだ問題がありません');return}start([{id:list[i].id||list[i]}],'slow',title,{seq:list.map(q=>q.id||q),si:i,back})}

// ---------- pages ----------
let tab='bus',sub=null,st={on:false},vis=true;
const I={set:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',bus:'<path d="M5 17V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11zM5 12h14M8 17v2M16 17v2M8.5 14.6h.01M15.5 14.6h.01"/>',list:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',mock:'<path d="M6 3h12v18H6zM9.5 8h5M9.5 12h5M9.5 16h3"/>',redo:'<path d="M4.5 12a7.5 7.5 0 1 1 2.4 5.5M4 20v-4.5h4.5"/>',rec:'<path d="M5 20V11M12 20V4M19 20v-6"/>',back:'<path d="M15 5l-7 7 7 7"/>',star:'<path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7l5.6-.7z"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',play:'<path d="M8 5v14l11-7z"/>',pause:'<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>',next:'<path d="M6 5l9 7-9 7zM16 5h2.5v14H16z"/>',prev:'<path d="M18 5l-9 7 9 7zM5.5 5H8v14H5.5z"/>'};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const min=ms=>Math.round(ms/60000);
function log(){try{return JSON.parse(N?N.log():'{}')}catch(e){return {}}}
const day=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const tts=()=>N&&N.ttsState?N.ttsState():0;
const sw=(k,t,d)=>`<button class="set" role="switch" aria-checked="${!!C[k]}" data-sw="${k}"><span><b>${t}</b><span class="sub">${d}</span></span><span class="sw"></span></button>`;
function home(){const live=S&&!S.over&&(st.on||S.mode!='slow');
  return `${live?`<button class="mini" data-do="resume"><span class="ic">${ic('play')}</span><span><b>${esc(S.title)}</b><br><span class="sub">つづきを開く</span></span></button>`:''}
  ${menuBox()}
  <h1 style="margin-top:26px">何分、耳を鍛える？</h1>
  <div class="mins"><button class="ov step" data-min="-5" aria-label="5分へらす">−</button><div class="num" aria-live="polite">${C.min}<small>分</small></div><button class="ov step" data-min="5" aria-label="5分ふやす">＋</button></div>
  <div class="row even">${[10,15,20,30,45,60].map(m=>`<button class="ov pill" style="padding:0" aria-pressed="${C.min==m}" data-set="${m}">${m}</button>`).join('')}</div>
  <h2>出す大問</h2><div class="row even">${PARTS.map(P=>`<button class="ov oval" aria-pressed="${C.parts.includes(P)}" data-part="${P}" aria-label="第${P}問">${P}</button>`).join('')}</div>
  <h2>きき方</h2>${sw('ears','耳だけで進める','設問・選択肢・正解まで読み上げます。画面を消してポケットに入れたままでOK。オフにすると、絵や図表を見てタップで答えます')}
  <button class="go" data-do="bus">${C.min}分 スタート</button><div style="margin-top:26px">${goalBox()}</div>`}
function listPage(){return `<h1>大問別</h1><p class="sub" style="margin:4px 0 14px">直近に取れた点の合計。各大問1000点満点をめざします。</p>`+PARTS.map(P=>{const [g,m]=gained(P);return `<button class="part" data-open="${P}"><span class="t"><b>第${P}問</b><span class="sub">${PN[P]}</span><i><strong>${g}</strong> / ${m}点</i></span><span class="bub">${Array.from({length:20},(_,i)=>{const f=g/m*20-i;return `<span class="${f>=1?'f':f>0?'h':''}"${f>0&&f<1?` style="--w:${Math.max(12,f*100)}%"`:''}></span>`}).join('')}</span></button>`}).join('')}
let filt={};
function partPage(P){const all=SUB[P],f=filt[P]&&all.includes(filt[P])?[filt[P]]:all,l=pool(f),w=l.filter(wrong),fv=l.filter(q=>F[q.id]),un=l.filter(q=>!H[q.id]);const [g,m]=gained(P);
  const n=l.length;return `<div class="ptop" style="padding:0;margin:-8px 0 6px -12px"><button class="ic" data-do="list" aria-label="もどる">${ic('back')}</button><div class="tt"><b style="font-size:20px">第${P}問 ${PN[P]}</b></div></div>
  <div class="stat"><div><strong>${g}<small style="font-size:16px"> / ${m}</small></strong>獲得点</div><div><strong>${un.length}</strong>未挑戦</div></div>
  ${all.length>1?`<div class="row" style="margin:14px 0">${[['','すべて'],...all.map(p=>[p,SUBN[p]])].map(([p,t])=>`<button class="ov pill" data-filt="${p}" aria-pressed="${(filt[P]||'')==p}">${t}</button>`).join('')}</div>`:''}
  <button class="go" data-run="slow">1問ずつ解く</button>
  <p class="sub" style="margin:8px 4px 20px;text-align:center">答えたらすぐ正解・解説・英文が出ます</p>
  <button class="set" data-run="exam"><span><b>本番と同じ間で解く</b><span class="sub">${f.map(p=>COUNT[p]).reduce((a,b)=>a+b)*(big(P)<'4'?1:3)}${big(P)<'4'?'問':'題'}を続けて流し、最後に採点</span></span></button>
  <button class="set" data-run="wrong"><span><b>まちがえた問題</b><span class="sub">今日やり直す分。3回続けて正解すると卒業</span></span><b>${w.length}</b></button>
  <button class="set" data-run="fav"><span><b>星をつけた問題</b><span class="sub">問題画面の右上の星で追加</span></span><b>${fv.length}</b></button>
  <button class="set" data-run="busone"><span><b>第${P}問だけで${C.min}分ぶっとうし</b><span class="sub">分数ときき方は「バス」の設定を使います</span></span></button>`}
const preIc='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 3h5"/></svg>';
const stepper=p=>`<div class="set"><span><b>第${big(p)}問 ${SUBN[p]}</b><span class="sub">本番 ${T.pre[p]?Math.round(T.pre[p])+'秒':'なし'}</span></span><span class="stp"><button class="ov" data-pd="${p},-1" aria-label="${SUBN[p]} へらす">−</button><label><input data-pi="${p}" type="text" inputmode="numeric" maxlength="3" value="${Math.round(preOf(p))}" aria-label="第${big(p)}問 ${SUBN[p]} の先読み秒数"><small>秒</small></label><button class="ov" data-pd="${p},1" aria-label="${SUBN[p]} ふやす">＋</button></span></div>`;
const preAll=()=>{const k=preKind();return `<div class="row even">${[['off','本番'],['5','+5秒'],['10','+10秒'],['0','なし']].map(([v,n])=>`<button class="ov pill" style="padding:0" data-pall="${v}" aria-pressed="${(k||(SUB_ALL(PARTS).every(p=>!Math.round(preOf(p)))?'0':''))==v}">${n}</button>`).join('')}</div>`};
// the reading-time card: change it right where a session is started
const preRow=ps=>`<div class="prec"><div class="pt0">${preIc}<b>先読み時間</b>${ps?'':`<button data-do="pre">小問ごとに決める ›</button>`}</div>${ps?ps.map(stepper).join(''):preAll()+`<p class="sub" style="margin-top:8px">音声の前に、設問や図を読む時間です。${preKind()||SUB_ALL(PARTS).every(p=>!Math.round(preOf(p)))?'':'いまは小問ごとに決めた秒数です。'}</p>`}</div>`;
const num=(v,u,pills,lab)=>`<div class="mins${v>99?' w3':''}" style="margin-top:14px"><button class="ov step" data-tv="-5" aria-label="5${u}へらす">−</button><label class="num"><input id="tv" type="text" inputmode="numeric" maxlength="3" value="${v}" aria-label="${lab}"><small>${u}</small></label><button class="ov step" data-tv="5" aria-label="5${u}ふやす">＋</button></div>
  <div class="row even">${pills.map(m=>`<button class="ov pill" style="padding:0" aria-pressed="${v==m}" data-tset="${m}">${m}${u}</button>`).join('')}</div>
  <p class="sub" style="text-align:center;margin:8px 0 0">大きい数字をタップすると、好きな数を打てます</p>`;
const seg=(key,cur,l)=>`<div class="row even">${l.map(([k,n])=>`<button class="ov pill" style="padding:0" data-${key}="${k}" aria-pressed="${cur==k}">${n}</button>`).join('')}</div>`;
function build(k){const by=G(k,'by'),u=by=='pt'?'点':'分';return seg('by',by,[['min','分数で決める'],['pt','点数で決める']])+num(G(k,by),u,by=='pt'?(k=='r'?[10,20,30,50,100]:[10,20,30,50,80]):[3,5,10,15,30],by=='pt'?'テストの点数':'テストの分数')}
function made(k){const t=test(k),av=avail(k);if(!t)return '';
  const row=P=>{const c=SUB[P].map(p=>[p,t.n[p]||0]),n=c.reduce((a,x)=>a+x[1],0),pt=c.reduce((a,x)=>a+x[1]*MAX[x[0]],0),w=k=='r'&&C.rfill?c.reduce((a,x)=>a+Math.min(x[1],bad(x[0]).length),0):n;if(!G(k,'parts').includes(P))return '';
    return `<div class="li"><span>第${P}問 ${PN[P]}</span><span>${n?`${n}題${w<n?`（まちがい${w}）`:''}　<b style="font-size:17px;color:var(--ink)">${pt}点</b>`:SUB[P].some(av)?`今回は入りません（1題${Math.min(...SUB[P].filter(av).map(p=>MAX[p]))}点）`:'まちがいなし'}</span></div>`};
  const all=k=='r'&&!C.rfill&&SUB_ALL(G(k,'parts')).every(p=>(t.n[p]||0)==av(p)),want=G(k,'by')=='pt'&&t.pt!=C[KEY[k].pt],short=G(k,'by')=='min'&&t.ms<G(k,'min')*60000-45000;
  return `<h2>できるテスト：${t.pt}点・約${Math.max(1,Math.round(t.ms/60000))}分</h2>${all&&(want||short)?'<p class="sub" style="margin-bottom:8px">まちがえた問題を全部入れて、この長さです。もっと長くしたいときは「足りない分を足す」をオンにしてください。</p>':want?`<p class="sub" style="margin-bottom:8px">えらんだ大問の配点では${G(k,'pt')}点ちょうどにならないので、いちばん近い${t.pt}点にしました。</p>`:''}${PARTS.map(row).join('')}`}
const SUB_ALL=ps=>ps.flatMap(P=>SUB[P]);
const ovals=(key,on,cnt)=>`<div class="row even">${PARTS.map(P=>`<button class="ov oval" aria-pressed="${on.includes(P)}" data-${key}="${P}" aria-label="第${P}問${cnt?' まちがい'+cnt(P)+'題':''}">${P}</button>`).join('')}</div>${cnt?`<div class="row even cnt">${PARTS.map(P=>`<span>${cnt(P)}題</span>`).join('')}</div>`:''}`;
function mockPage(){const h=load('mocks',[]),t=test('m'),full=plan(100,PARTS);
  return `<h1>ミニテストを作る</h1><p class="sub" style="margin:4px 0 12px">分数か点数を決めると、本番の配点の割合で問題を集めます。流れ方と解答時間も本番と同じです。</p>
  ${build('m')}<h2>出す大問</h2>${ovals('tpart',C.tparts)}
  ${t?made('m'):'<h2>大問を1つ以上えらんでください</h2>'}
  <button class="go" data-do="mini"${t?'':' disabled'}>ミニテストをはじめる</button>
  <h2 style="margin-top:34px">100点の模試</h2><p class="sub">全37問・約${Math.round(full.ms/60000)}分。読み上げの回数、解答時間、配点を本番にそろえています（日本語の説明は省いています）。${preSet()?'先読み時間は「設定」で決めた秒数を使います。':''}</p><button class="go" style="margin-top:12px" data-do="mock">模試をはじめる</button>
  <h2>これまでの点数</h2>${h.length?'<button class="set" data-do="graph"><span><b>点数の推移をグラフで見る</b><span class="sub">全体と大問ごと</span></span></button>'+h.slice().reverse().map(x=>`<div class="li"><span>${new Date(x.t).getMonth()+1}月${new Date(x.t).getDate()}日　${x.r?'まちがい模試':x.m?'ミニ':'模試'}${x.pr?'（先読み変更）':''}${x.d?`<br><small class="sub">${PARTS.filter(P=>x.d[P]).map(P=>P+'：'+x.d[P].join('/')).join('　')}</small>`:''}</span><span style="font-size:18px;color:var(--ink);font-weight:700">${x.s} / ${x.m||100}</span></div>`).join(''):'<p class="sub">まだありません。最後まで受けると、ここに点数が並びます。</p>'}`}
// ---------- redo: only what is still wrong ----------
const badIn=P=>SUB[P].reduce((a,p)=>a+bad(p).length,0),badList=()=>C.rparts.flatMap(P=>SUB[P].flatMap(bad));
function redoPage(){const all=PARTS.reduce((a,P)=>a+badIn(P),0),l=badList(),way=C.rway,A=pool(SUB_ALL(PARTS)),lt=A.filter(later),gr=A.filter(q=>H[q.id]&&H[q.id].g).length,nx=lt.map(q=>H[q.id].u).sort()[0],nd=nx?lt.filter(q=>H[q.id].u==nx).length:0,md=nx?+nx.slice(5,7)+'月'+ +nx.slice(8)+'日':'';
  const st=`<div class="stat"><div><strong>${all}</strong>今日やり直す</div><div><strong>${lt.length}</strong>日をあけて</div><div><strong>${gr}</strong>卒業</div></div>`,how='<p class="sub" style="margin:8px 0 0">正解しても、翌日と3日後にもう一度出ます。3回続けて正解すると卒業です。</p>';
  if(!all)return lt.length||gr?`<h1>解き直し</h1>${st}${how}<p style="margin:22px 0 0">${lt.length?`今日の分はおわりです。次は${md}に${nd}題。`:'まちがえた問題は、全部卒業しました。'}</p><button class="go" data-tab="bus">今日のメニューを見る</button>`:`<h1>解き直し</h1><p class="sub" style="margin:10px 0 0">まちがえた問題はまだありません。「大問別」や「模試」で答えると、満点を取れなかった問題がここにたまります。</p><button class="go" data-tab="list">問題を解きにいく</button>`;
  return `<h1>解き直し</h1>${st}${how}
  <h2>出す大問</h2>${ovals('tpart',C.rparts,badIn)}
  <h2>解き直し方</h2>${seg('way',way,[['test','まちがい模試'],['slow','1問ずつ'],['ears','耳だけ']])}
  ${way=='slow'?`<p class="sub" style="margin:14px 0 18px">答えたらすぐ正解・解説・英文が出ます。古いまちがいから順に出ます。</p><button class="go" data-do="redo"${l.length?'':' disabled'}>${l.length}問を解き直す</button>`
  :way=='ears'?`<p class="sub" style="margin:14px 0 0">まちがえた問題だけを、正解と解説つきで流し続けます。画面を消してOK。数が少ないときはくり返します。聞くだけなので、正解の回数には入りません。</p>${num(C.rmin,'分',[5,10,15,20,30],'聞く分数')}<button class="go" data-do="redo"${l.length?'':' disabled'}>${C.rmin}分 聞き直す</button>`
  :`<p class="sub" style="margin:14px 0 12px">自分がまちがえた問題だけで作るテストです。本番と同じ流れで、最後に採点します。</p>${build('r')}
  <div style="margin-top:18px">${sw('rfill','足りない分を足す','まちがいだけで足りないとき、ほかの問題を混ぜて本番の割合に近づけます')}</div>
  ${test('r')?made('r'):'<p class="sub">えらんだ大問には、まちがえた問題がありません。</p>'}
  <button class="go" data-do="redo"${test('r')?'':' disabled'}>まちがい模試をはじめる</button>`}`}
function redo(){if(C.rway=='slow')return slow(fresh(badList()),'解き直し');if(C.rway=='ears')return bus({parts:C.rparts,src:bad,min:C.rmin,ears:true,title:'まちがい '});mini('r')}
// ---------- skills ----------
const rSay=/\b(oh,? no|no,? thanks|no,? thank you|no problem|no way)\b/gi;
const KIND={num:['数字と計算','値段・時刻・人数'],neg:['否定','not・never・without'],turn:['話の転換','but・actually のあと'],para:['言いかえ','同じ意味を別の言葉で'],pos:['位置と向き','on・behind・left'],cmp:['比較と変化','than・増えた・減った'],cond:['条件さがし','3つとも合うもの'],who:['意見と賛否','だれが賛成か'],gist:['長い話の要点','講義・長い会話']};
const rNum=/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|half|quarter|twice|dozen)\b/i,rNeg=/n't\b|\b(not|never|nobody|nothing|none|no|without|hardly|unless|neither)\b/i,rTurn=/\b(but|actually|instead|though|although|however|except)\b/i,rPos=/\b(under|behind|between|next to|in front of|on the (left|right|top|wall|floor|table|chair|shelf|desk|bench|bed|sofa)|above|below|beside|corner|across from|middle)\b/i,rCmp=/\b\w+er than\b|\bmore\b.*\bthan\b|\bless\b.*\bthan\b|\bas \w+ as\b|\bthe \w+est\b/i;
const KC={};function kinds(q){if(KC[q.id])return KC[q.id];const p=q.p,k=[],say=q.lines&&p!='5'?q.lines.map(l=>l[1]).join(' '):typeof q.s=='string'?q.s:'',add=(x,c)=>{if(c&&!k.includes(x))k.push(x)};
  if(p=='1a'||p=='1b'){if(p=='1b'){add('pos',rPos.test(say));add('num',rNum.test(say.replace(/\bone\b/gi,'')))}add('cmp',rCmp.test(say));add('neg',rNeg.test(say.replace(rSay,'')));add('turn',rTurn.test(say));add('para',p=='1a')}
  else if(p=='2'){add('num',/how (many|much|old|long)|what time|\bwhen\b/i.test(q.q));add('pos',/\bwhere\b/i.test(q.q)||rPos.test(say));add('neg',/\bnot\b/i.test(q.q));add('cmp',rCmp.test(say));add('turn',rTurn.test(say));add('neg',rNeg.test(say.replace(rSay,'')))}
  else if(p=='3'){add('num',q.ch.filter(c=>rNum.test(c)).length>2||/how (many|much|long)|what time/i.test(q.q));add('turn',rTurn.test(say));add('para',true)}
  else k.push(...({'4a':['cmp'],'4b':['num'],'4c':['cond'],'5':['gist'],'6a':['gist'],'6b':['who']})[p]);
  return KC[q.id]=k.slice(0,2)}
function skills(){const o={};for(const id in H){const h=H[id],q=Q[id];if(!q||h.p==null)continue;for(const k of kinds(q)){const x=o[k]||(o[k]=[0,0,0]);x[0]+=h.p;x[1]+=MAX[q.p];x[2]++}}return Object.keys(KIND).map(k=>({k,n:(o[k]||[0,0,0])[2],r:o[k]?o[k][0]/o[k][1]:null}))}
function skillBox(){const l=skills(),a=l.filter(x=>x.n>=3).sort((x,y)=>x.r-y.r),b=l.filter(x=>x.n<3);return `<h2>苦手の種類</h2><p class="sub" style="margin:0 0 6px">直近の答えから出した得点率です。タップすると、その種類だけ10題解けます。</p>${a.concat(b).map(x=>`<button class="sk" data-kind="${x.k}"><span class="st"><b>${KIND[x.k][0]}</b><span class="sub">${KIND[x.k][1]}</span><i>${x.n>=3?Math.round(x.r*100)+'%':'まだ'}</i></span><span class="gm"><i style="width:${x.n>=3?Math.max(2,x.r*100):0}%"></i></span></button>`).join('')}`}
function drill(k){const l=pool(SUB_ALL(PARTS)).filter(q=>kinds(q).includes(k)),w=fresh(l.filter(wrong)).slice(0,4);slow(w.concat(fresh(l.filter(q=>!w.includes(q)&&!later(q))).slice(0,10-w.length)),KIND[k][0])}
// ---------- today's set ----------
const left=()=>{const [y,m,d]=(C.exam||'').split('-').map(Number);if(!d)return null;const a=new Date();return Math.round((new Date(y,m-1,d)-new Date(a.getFullYear(),a.getMonth(),a.getDate()))/864e5)};
const cost=q=>total(items(q,'slow'))+(T.ans[q.p]*.6+14)*1000;
function weakest(){const r={},ds=Object.keys(TR).sort().reverse();for(const P of PARTS){let g=0,m=0;for(const d of ds){const x=TR[d][P];if(x){g+=x[0];m+=x[1]}if(m>=30)break}r[P]=m>=6?g/m:.5+Math.random()*.01}return PARTS.slice().sort((a,b)=>r[a]-r[b])}
function makeMenu(){const B=C.mm*60000,ids=[],has=q=>ids.some(x=>x[0]==q.id),W=weakest();let sum=0;
  const take=(l,lim,tag)=>{for(const q of l){const c=cost(q);if(sum>=lim)break;if(has(q)||sum+c>B*1.06||c>B*.5)continue;ids.push([q.id,tag]);sum+=c}};
  const mix=Ps=>{const L=Ps.map(P=>SUB[P].map(p=>fresh(D.parts[p].filter(q=>!inRev(q))))),o=[];for(let i=0;i<40;i++)for(const x of L){const l=x[i%x.length];const q=l[Math.floor(i/x.length)];if(q)o.push(q)}return o};
  take(fresh(pool(SUB_ALL(PARTS)).filter(wrong)),B*.4,'r');take(mix(W.slice(0,2)),sum+(B-sum)*.6,'w');take(mix(W.slice(2)),B*.93,'o');
  const m={d:inDays(0),t:Date.now(),mm:C.mm,w:W.slice(0,2).sort(),ids,sum};save('menu',m);return m}
function menu(){const m=load('menu',null);return m&&m.d==inDays(0)&&(m.mm==C.mm||menuDone(m)==m.ids.length)&&m.ids.length?m:makeMenu()}
const mDone=(m,id)=>H[id]&&H[id].t>=m.t,menuDone=m=>m.ids.filter(x=>mDone(m,x[0])).length;
function menuBox(){const m=menu(),n=m.ids.length,k=menuDone(m),c=t=>m.ids.filter(x=>x[1]==t).length,L=left(),fin=k==n;
  const rest=m.ids.filter(x=>!mDone(m,x[0])).reduce((a,x)=>a+cost(Q[x[0]]),0);
  return `<div class="menu"><div class="mh"><b>今日のメニュー</b>${L!=null&&L>=0?`<span>${L?`本番まで<strong>${L}</strong>日`:'今日が本番'}</span>`:''}</div>${fin?'<p style="margin:2px 0 12px">今日の分は全部おわりました。</p>':`<div class="mc">${c('r')?`<span>復習 <b>${c('r')}</b>題</span>`:''}${c('w')?`<span>苦手の第${m.w.join('・')}問 <b>${c('w')}</b>題</span>`:''}${c('o')?`<span>ほか <b>${c('o')}</b>題</span>`:''}${k?`<span>あと約<b>${Math.max(1,Math.round(rest/60000))}</b>分</span>`:''}</div>${k?`<div class="gm"><i style="width:${k/n*100}%"></i></div>`:`<div class="row even" style="margin-bottom:12px">${[10,20,30].map(x=>`<button class="ov pill" style="padding:0" data-mm="${x}" aria-pressed="${C.mm==x}">${x}分</button>`).join('')}</div>`}`}
  <div class="mb">${fin?'<button class="btn main" data-do="menunew">もう1セット</button>':`<button class="btn main" data-do="menu">${k?`つづき ${k}/${n}題`:'1問ずつ解く'}</button><button class="btn" data-do="menuears">耳だけ</button>`}</div></div>`}
// ---------- goal ----------
// where the user is now on a 100-point scale: recent rate of every part (at least 30 points' worth), weighted by the official allotment
function pace(){let a=0,w=0;const none=[],ds=Object.keys(TR).sort().reverse();for(const P of PARTS){let g=0,m=0;for(const d of ds){const x=TR[d][P];if(x){g+=x[0];m+=x[1]}if(m>=30)break}const k=SUB[P].reduce((t,p)=>t+W(p),0);if(m){a+=g/m*k;w+=k}else none.push(P)}return w?{pt:Math.round(a/w*100),none}:null}
function goalBox(){const p=pace(),g=C.goal;if(g==null&&!p)return '';const d=g!=null&&p?g-p.pt:null;
  return `<button class="goal" data-do="goal"><span class="gt"><span>いま <b>${p?p.pt:'–'}</b>${p?'点ペース':''}</span><span>${g!=null?`目標 <b>${g}</b>点`:'目標点を決める ›'}</span></span><span class="gm"><i style="width:${p?p.pt:0}%"></i>${g!=null?`<u style="left:${g}%"></u>`:''}</span><span class="sub">${!p?'問題に答えると、いまの点数の目安が出ます。':(d==null?'':d>0?`目標まであと${d}点。`:'目標に届いています。')+(p.none.length?`第${p.none.join('・')}問はまだ入っていません。`:'最近の得点率を、本番の配点で100点に直した目安です。')}</span></button>`}
// ---------- first-run guide ----------
let tu=null;
const TUT=[
 ()=>`<div class="tw"><i></i><i></i><i></i><i></i><i></i></div><h1>バスの中で、<br>耳を鍛える。</h1><p>共通テスト英語リスニングの形式で作った1332問。画面を消しても流れ続けるので、イヤホンだけで練習できます。</p><p>はじめに、目標点と先読み時間を決めましょう。1分で終わります。</p>`,
 ()=>`<h1>本番での目標点は？</h1><p>100点満点です。いまの点数の目安と見くらべられるようになります。</p><div class="mins${goalV()>99?' w3':''}" style="margin-top:26px"><button class="ov step" data-tgd="-5" aria-label="5点へらす">−</button><label class="num"><input id="tg" type="text" inputmode="numeric" maxlength="3" value="${goalV()}" aria-label="目標点"><small>点</small></label><button class="ov step" data-tgd="5" aria-label="5点ふやす">＋</button></div><div class="row even">${[60,70,80,90,100].map(v=>`<button class="ov pill" style="padding:0" data-tgs="${v}" aria-pressed="${goalV()==v}">${v}点</button>`).join('')}</div><p class="sub" style="text-align:center;margin-top:12px">大きい数字をタップすると、好きな点数を打てます</p>`,
 ()=>{const k=preKind();return `<h1>先読み時間は？</h1><p>音声が流れる前に、設問や図を読む時間です。長いほど楽になります。</p><div class="tp">${[['off','本番と同じ','第4問で12〜19秒、第5問で63秒、第6問で16〜17秒'],['5','本番より5秒長く','慣れるまでのおすすめ'],['10','本番より10秒長く','図や選択肢をじっくり読みたいとき']].map(([v,t,d])=>`<button class="set" data-pall="${v}" aria-pressed="${k==v}"><span><b>${t}</b><span class="sub">${d}</span></span><span class="ov rd${k==v?' on':''}"></span></button>`).join('')}</div>${k==''?'<p class="sub">いまは自分で決めた秒数になっています。このまま進めば変わりません。</p>':''}<p class="sub" style="margin-top:12px">小問ごとの秒数も、あとから「設定」タブで変えられます。読み終わったら「すぐ聞く」で飛ばせます。</p>`},
 ()=>`<h1>6つのタブ</h1><div style="margin-top:14px">${[['bus','バス','今日のメニューと、分数指定の流しっぱなし'],['list','大問別','苦手な大問だけを1問ずつ。すぐ解説'],['redo','解き直し','まちがいを、忘れたころにもう一度'],['mock','模試','100点の模試と、好きな長さのミニテスト'],['rec','記録','点数の推移と、苦手の種類'],['set','設定','先読み時間、目標点、再生の速さ']].map(([i,t,d])=>`<div class="ti">${ic(i)}<span><b>${t}</b><span class="sub">${d}</span></span></div>`).join('')}</div>`,
 ()=>`<h1>音を確かめて、スタート</h1><p>イヤホンをつけて押してください。聞きやすい音量にしておきましょう。</p><button class="btn" data-do="tsound" style="width:100%;margin:22px 0 0;min-height:60px"><span style="display:inline-flex;align-items:center;justify-content:center">${ic('play')}<span style="margin-left:8px">英語をためしに聞く</span></span></button><p style="margin-top:26px">${Web.alone?'電波がない場所でも使うなら、「設定」タブで先に音声を保存しておいてください。':'Safariの共有ボタンから「ホーム画面に追加」すると、アプリのように使えます。記録もそのアイコンの中に残ります。'}</p><p>まずは10分のミニテストで、いまの実力を見てみましょう。</p>`];
let gv=null;const goalV=()=>gv!=null?gv:C.goal!=null?C.goal:80;
const preKind=()=>{const ps=SUB_ALL(PARTS),is=n=>ps.every(p=>Math.round(preOf(p))==Math.round(T.pre[p]||0)+n);return is(0)?'off':is(5)?'5':is(10)?'10':''};
const setG=v=>{if(v>0)gv=Math.max(1,Math.min(100,Math.round(v)))};
function guide(i,one){tu={i,one:!!one};drawTut()}
function drawTut(){let e=$('#tut');if(!tu){if(e)e.remove();return}if(!e){e=document.createElement('div');e.id='tut';document.body.append(e)}
  const n=TUT.length,l=tu.i==n-1,nogo=tu.i==1&&!tu.one;
  e.innerHTML=`<div class="tb0">${tu.one?`<button data-do="tclose">とじる</button>`:`<button data-do="tprev"${tu.i?'':' style="visibility:hidden"'}>もどる</button><span class="td" role="img" aria-label="${n}ページ中${tu.i+1}ページ">${TUT.map((_,k)=>`<i class="${k<=tu.i?'on':''}"></i>`).join('')}</span><button data-do="tclose"${l?' style="visibility:hidden"':''}>とばす</button>`}</div><div class="tc">${TUT[tu.i]()}</div><div class="tf">${tu.one?`<button class="go" data-do="tnext">決定</button>${tu.i==1&&C.goal!=null?'<button class="tl" data-do="tnogoal">目標をなしにする</button>':''}`:l?`<button class="go" data-do="ttest">10分のミニテストを受ける</button><button class="tl" data-do="tclose">あとで。ホームへ</button>`:`<button class="go" data-do="tnext">${tu.i?'次へ':'はじめる'}</button>${nogo?'<button class="tl" data-do="tnogoal">まだ決めない</button>':''}`}</div>`}
function endTut(){if(tu&&tu.snd&&N)N.stop();tu=null;gv=null;C.tut=1;cfg();drawTut();render()}
const TA={goal(){gv=null;guide(1,1)},tut(){gv=null;tab='bus';guide(0)},tclose(){endTut()},tprev(){if(tu.i)tu.i--;drawTut()},tnogoal(){C.goal=null;gv=null;cfg();if(tu.one)return endTut();tu.i++;drawTut()},
  tnext(){if(tu.i==1){C.goal=goalV();gv=null;cfg()}if(tu.one)return endTut();tu.i++;drawTut()},
  tsound(){if(!N)return;if(S&&!S.over&&st.on){toast('いま流れている練習を終えてからためせます');return}const q=D.parts['1a'][0];tu.snd=1;N.play(JSON.stringify({items:[{s:200,g:0,p:'m'},{c:q.k.m,g:0,p:'m'}],names:['音の確認'],limit:0,speed:1,start:0}))},
  ttest(){C.by='min';C.tmin=10;C.tparts=PARTS.slice();tab='mock';endTut();mini('m')}};
// ---------- reading time ----------
let prePg=false;
// ---------- account ----------
let ac=null; // open account page: {m:'login'|'signup'|'pass',id,pw,msg,busy,sure}
const acTime=t=>{const d=new Date(t),n=x=>String(x).padStart(2,'0');return (day(d)==day(new Date())?'今日':(d.getMonth()+1)+'/'+d.getDate())+' '+d.getHours()+':'+n(d.getMinutes())};
const acStat=()=>{const s=Sync.state;return s.busy?'同期しています':s.err?esc(s.err):s.dirty?'まだ送っていない記録があります。つながると自動で送ります':s.at?'最後の同期：'+acTime(s.at):''};
function acRow(){const s=Sync.state;return `<h2>記録の引き継ぎ</h2>`+(s.on?`<div class="set acb"><b>${esc(s.id)} でログイン中</b><span class="sub" id="acs">${acStat()}</span><div class="row" style="margin-top:10px"><button class="ov pill" data-do="acsync">今すぐ同期</button><button class="ov pill" data-do="acpass">パスワード変更</button><button class="ov pill" data-do="acout">ログアウト</button></div></div>`
  :`<button class="set" data-do="aclogin"><span><b>ログイン・新しく登録</b><span class="sub">${s.id?esc(s.err||'ログアウト中です（前回のID：'+s.id+'）'):'機種変更や2台目のスマホでも、点数・解き直し・星がそろいます。しなくても今まで通り使えます'}</span></span></button>`)}
function acPage(){const m=ac.m,up=m=='signup',pa=m=='pass';return `<button class="back" data-do="acback" style="min-height:44px;color:var(--sub)">‹ 設定</button><h1 style="margin:4px 0 14px">${pa?'パスワードの変更':up?'新しく登録':'ログイン'}</h1>
  ${pa?'':`<div class="seg2">${[['login','ログイン'],['signup','新しく登録']].map(([k,n])=>`<button class="ov pill" data-ac="${k}" aria-pressed="${m==k}">${n}</button>`).join('')}</div>`}
  <form id="acf" autocomplete="on">${pa?`<input type="text" name="username" autocomplete="username" value="${esc(Sync.state.id||'')}" hidden>`:`<label class="fl"><b>ID</b><input id="aci" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20" value="${esc(ac.id)}"></label>${up?'<p class="sub">半角の英数字と_で3〜20文字。本名は使わないでください。</p>':''}`}
  <label class="fl"><b>${pa?'新しいパスワード':'パスワード'}</b><input id="acp" name="password" type="${ac.see?'text':'password'}" autocomplete="${up||pa?'new-password':'current-password'}" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(ac.pw)}"></label>${up||pa?'<p class="sub">8文字以上。ほかで使っているものは避けてください。</p>':''}
  <button type="button" class="tl" data-do="acsee" style="text-align:left;width:auto">${ac.see?'パスワードを隠す':'パスワードを表示'}</button>
  <p class="acm" role="alert">${esc(ac.msg||'')}</p><button class="go" type="submit" style="margin-top:6px"${ac.busy?' disabled':''}>${ac.busy?'お待ちください':pa?'変更する':up?'登録する':'ログインする'}</button></form>
  ${pa?'<p class="sub" style="margin-top:16px">変更すると、ほかのスマホではログインし直しになります。</p>':up?'<p class="sub" style="margin-top:16px">メールアドレスは使いません。そのかわり、パスワードを忘れると元に戻せないので、必ずメモしてください。</p><p class="sub" style="margin-top:8px">送るのは、ID・問題ごとの正誤と日時・点数・星・設定だけです。いまこのスマホにある記録も引き継がれます。</p>':'<p class="sub" style="margin-top:16px">このスマホの記録と、IDに保存した記録を合わせます。</p>'}
  ${pa?'<button class="tl" data-do="acdel" style="margin-top:26px;color:var(--ng)">アカウントを消す</button><p class="sub">保存した記録がサーバーから消えます。このスマホの記録は残ります。</p>':''}`}
const acErr=t=>{ac.busy=false;ac.msg=t;render()};
async function acSend(){if(!ac||ac.busy)return;const m=ac.m,me=ac;document.activeElement&&document.activeElement.blur();if(m!='pass'&&!ac.id.trim()||!ac.pw)return acErr(m=='pass'?'パスワードを入れてください':'IDとパスワードを入れてください');
  ac.busy=true;ac.msg='';render();const r=m=='pass'?await Sync.password(ac.pw):await Sync[m](ac.id,ac.pw,ac.sure==ac.id);if(ac!==me)return render();
  if(r.ask){ac.sure=ac.id;return acErr(r.ask)}if(r.error)return acErr(r.error);ac=null;render();top0();toast(m=='pass'?'パスワードを変えました':m=='signup'?'登録しました':r.synced?'ログインして記録をそろえました':'ログインしました。記録はあとで同期します')}
const ACA={aclogin(){ac={m:Sync.state.id?'login':'signup',id:Sync.state.id||'',pw:''};render();top0()},acpass(){ac={m:'pass',id:'',pw:''};render();top0()},acback(){ac=null;render()},acsee(){ac.see=!ac.see;render()},
  acsync(){Sync.now().then(ok=>toast(ok?'同期しました':Sync.state.err||'同期できませんでした'))},
  acout(){if(!Sync.state.dirty||ACA.out>Date.now()-4000){Sync.logout().then(()=>{render();toast('ログアウトしました。記録はこのスマホに残っています')})}else{ACA.out=Date.now();toast('まだ送っていない記録があります。もう一度押すとログアウト')}},
  acdel(){if(!(ACA.del>Date.now()-4000)){ACA.del=Date.now();return toast('もう一度押すと、アカウントを消します')}ACA.del=0;Sync.remove().then(r=>{if(r.error)return ac&&acErr(r.error);ac=null;render();toast('アカウントを消しました')})}};
document.addEventListener('input',e=>{if(!ac)return;if(e.target.id=='aci'){ac.id=e.target.value;ac.sure=null}if(e.target.id=='acp')ac.pw=e.target.value});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id=='acf'){const i=$('#aci'),p=$('#acp');if(i)ac.id=i.value;ac.pw=p.value;acSend()}});
function prePage(){const ps=SUB_ALL(PARTS);
  return `<div class="ptop" style="padding:0;margin:-8px 0 6px -12px"><button class="ic" data-do="preback" aria-label="もどる">${ic('back')}</button><div class="tt"><b style="font-size:20px">先読み時間</b></div></div>
  <p class="sub" style="margin:0 0 14px">音声が流れる前に、設問・選択肢・図表を読む時間です。「1問ずつ」「本番と同じ間」「模試」「画面を見ながら」で使います。読み終わったら「すぐ聞く」で飛ばせます。「+5秒」は全部の大問に足します。</p>
  ${preAll()}
  <div style="margin-top:16px">${ps.map(stepper).join('')}</div>
  <p class="sub" style="margin-top:14px">第1〜3問は、本番では問題ごとの先読み時間がありません。前の問題を早く解き終えて、次を読んでおくのが本番のコツです。</p>`}
function setPre(p,v){if(!(v>=0))return;v=Math.max(0,Math.min(180,Math.round(v)));if(v==Math.round(T.pre[p]||0))delete C.pre[p];else C.pre[p]=v;avg={};cfg()}
// ---------- trend chart: one line, 0-100% of the points on offer ----------
let gp='',gk='day',gi0=null;
function series(){const sum=o=>{const k=gp?[gp]:Object.keys(o||{});let g=0,m=0;k.forEach(P=>{const x=(o||{})[P];if(x){g+=x[0];m+=x[1]}});return [g,m]};
  const l=gk=='day'?Object.keys(TR).sort().map(d=>{const [,m,a]=d.split('-');return [+m+'/'+ +a,...sum(TR[d])]}):load('mocks',[]).filter(x=>!x.r).map(x=>{const d=new Date(x.t),[g,m]=x.d?sum(x.d):gp?[0,0]:[x.s,x.m||100];return [(d.getMonth()+1)+'/'+d.getDate(),g,m,x.m?'ミニ':'模試']});
  return l.filter(x=>x[2]>0).slice(-14)}
function chart(){const l=series(),n=l.length,nm=gp?'第'+gp+'問':'全体';
  const head=`<h2 style="margin-top:22px">点数の推移</h2><div class="row even">${[['day','毎日の練習'],['test','模試・ミニ']].map(([k,t])=>`<button class="ov pill" style="padding:0" data-gk="${k}" aria-pressed="${gk==k}">${t}</button>`).join('')}</div>
  <div class="row even" style="margin-top:10px">${[['','全体'],...PARTS.map(P=>[P,P])].map(([k,t])=>`<button class="ov oval" style="height:46px;padding:0;font-size:${k?17:14}px" data-gp="${k}" aria-pressed="${gp==k}" aria-label="${k?'第'+k+'問':'全体'}">${t}</button>`).join('')}</div>`;
  if(!n)return head+`<p class="sub" style="margin:14px 0 0">${gk=='day'?`${nm}の問題に答えると、その日の得点率がここに並びます。耳だけで聞いた分は点数に入りません。`:`${gp?nm+'が入った':''}模試かミニテストを最後まで受けると、ここに並びます。`}</p>`;
  const i=gi0==null||gi0>=n?n-1:gi0,W=324,X0=30,X1=W-12,Y=v=>10+(100-v)*1.2,X=k=>n==1?(X0+X1)/2:X0+8+(X1-X0-16)*k/(n-1),v=l.map(x=>x[1]/x[2]*100),c=l[i],bw=(X1-X0)/n;
  const lab=k=>n<=7||k==0||k==n-1||k==i;
  let tx='',last=-99;l.forEach((x,k)=>{if(n>7&&k!=n-1&&X(n-1)-X(k)<34||!(n<=7||k%Math.ceil(n/6)==0||k==n-1)||X(k)-last<30)return;last=X(k);tx+=`<text x="${X(k)}" y="150" text-anchor="middle">${x[0]}</text>`});
  return head+`<div class="gv" aria-live="polite"><strong>${Math.round(v[i])}<small>%</small></strong><span>${c[0]}${c[3]?' '+c[3]:''}　${nm}<br>${c[2]}点中${c[1]}点</span></div>
  <svg class="gr" viewBox="0 0 ${W} 156" role="img" aria-label="${nm}の得点率の推移。${l.map((x,k)=>x[0]+' '+Math.round(v[k])+'%').join('、')}">${[0,50,100].map(y=>`<line x1="${X0}" x2="${X1}" y1="${Y(y)}" y2="${Y(y)}" class="${y?'gd':'gd b'}"/><text x="${X0-6}" y="${Y(y)+4}" text-anchor="end">${y}</text>`).join('')}
  <line x1="${X(i)}" x2="${X(i)}" y1="${Y(100)}" y2="${Y(0)}" class="gc"/>${C.goal!=null?`<line x1="${X0}" x2="${X1}" y1="${Y(C.goal)}" y2="${Y(C.goal)}" class="gl"/><text x="${X0+4}" y="${Y(C.goal)+(C.goal>92?13:-5)}" class="gx">目標 ${C.goal}</text>`:''}${n>1?`<polyline points="${v.map((y,k)=>X(k).toFixed(1)+','+Y(y).toFixed(1)).join(' ')}"/>`:''}${v.map((y,k)=>`<circle cx="${X(k)}" cy="${Y(y)}" r="${k==i?6:4}"${k==i?' class="on"':''}/>`).join('')}${tx}</svg><div class="gh" style="margin:0 ${(W-X1)/W*100}% 0 ${X0/W*100}%">${l.map((x,k)=>`<button data-gi="${k}" aria-label="${x[0]} ${Math.round(v[k])}%"></button>`).join('')}</div>
  <p class="sub">グラフをタップすると、その${gk=='day'?'日':'回'}の点が見られます。${n<2?'2'+(gk=='day'?'日':'回')+'分たまると線になります。':''}</p>`}
function recPage(){const l=log(),ds=[],now=new Date();for(let i=6;i>=0;i--){const d=new Date(now);d.setDate(d.getDate()-i);ds.push([d,l[day(d)]||0])}
  let sum=0;for(const k in l)sum+=l[k];let str=0;for(let i=0;;i++){const d=new Date(now);d.setDate(d.getDate()-i);if((l[day(d)]||0)>=60000)str++;else if(i>0)break}
  const mx=Math.max(1,...ds.map(d=>d[1])),done=Object.keys(H).length;
  const t=tts();
  return `<h1>記録</h1>${C.goal!=null||pace()?`<div style="margin-top:12px">${goalBox()}</div>`:''}<div class="stat"><div><strong>${min(sum)}</strong>聞いた分数</div><div><strong>${str}</strong>連続日数</div><div><strong>${done}</strong>聞いた問題</div></div>
  <div class="days" role="img" aria-label="この7日間に聞いた分数">${ds.map(([d,v])=>`<div>${v>=60000?min(v):''}<span class="${v?'':'z'}" style="height:${v?Math.max(4,v/mx*72):2}px"></span>${'日月火水木金土'[d.getDay()]}</div>`).join('')}</div>
  ${skillBox()}
  ${chart()}`}
function setPage(){const t=tts();return `<h1 style="margin-bottom:14px">設定</h1>${preRow()}
  ${acRow()}
  <h2>本番での目標点</h2>${goalBox()||'<button class="set" data-do="goal"><span><b>目標点を決める</b><span class="sub">本番での目標点を入れると、いまの点数とくらべられます</span></span></button>'}
  <h2>本番の日</h2><label class="set" style="cursor:pointer"><span><b>共通テスト</b><span class="sub">「今日のメニュー」に残りの日数が出ます</span></span><input id="xd" type="date" value="${esc(C.exam||'')}" aria-label="本番の日"></label>
  <h2>再生の設定</h2>
  <div style="padding:4px 0 14px"><b style="font-size:15.5px;font-weight:600">速さ</b><div class="row even" style="margin-top:8px">${[.8,.9,1,1.1,1.2,1.35,1.5].map(v=>`<button class="ov pill" style="padding:0;min-width:0" data-sp="${v}" aria-pressed="${C.speed==v}">${v}</button>`).join('')}</div></div>
  ${sw('replay','答えのあとにもう一度きく','耳だけモード用。意味がわかった状態でもう一度流します')}
  <div class="set" style="display:block"><b>画面の色</b><div class="row" style="margin-top:8px">${[['auto','自動'],['light','明るい'],['dark','暗い']].map(([v,n])=>`<button class="ov pill" data-th="${v}" aria-pressed="${C.theme==v}">${n}</button>`).join('')}</div></div>
  <button class="set" data-do="tut"><span><b>使い方をもう一度見る</b><span class="sub">はじめの案内を開きます</span></span></button>
  ${Web.row()}
  <h2>このアプリについて</h2><p class="sub">問題はすべて、公表された共通テストの形式を分析して新しく作ったものです。過去問の文章や音声は入っていません。大学入試センターとは関係ありません。音声は合成音声です。</p>
  <p class="sub" style="margin-top:8px">絵の一部：OpenMoji（openmoji.org）を白黒に加工、CC BY-SA 4.0。音声：Kokoro-82M、Apache License 2.0。</p>
  <h2>コピー・AI利用の禁止</h2><p class="sub">自分の勉強には無料で使えます。配布ページのリンクも共有できます。</p>
  <p class="sub" style="margin-top:8px">問題文・音声・解説・訳・図・プログラムのコピー、再配布、作り変えと、AIの学習・抜き出し・複製に使うことは、持ち主（GitHub：aasasosaas-sys）本人以外は禁止です。他の人が作った素材には、それぞれのライセンスが適用されます。</p>
  <p class="sub" style="margin-top:8px">© 2026 aasasosaas-sys. No copying, scraping or AI training by anyone other than the owner.</p>`}
function render(){document.documentElement.dataset.theme=C.theme;const m=$('#main');m.innerHTML=tab=='bus'?home():tab=='list'?(sub?partPage(sub):listPage()):tab=='mock'?mockPage():tab=='redo'?redoPage():tab=='set'?setPage():recPage();if(prePg)m.innerHTML=prePage();if(ac)m.innerHTML=acPage();
  $('#nav').innerHTML=[['bus','bus','バス'],['list','list','大問別'],['redo','redo','解き直し'],['mock','mock','模試'],['rec','rec','記録'],['set','set','設定']].map(([t,i,n])=>`<button data-tab="${t}"${tab==t?' aria-current="page"':''}>${ic(i)}${n}</button>`).join('')}

// ---------- question view ----------
let cur=-1,shown='',plOpen=false,snip=null;
const ov=(i,on,cls='')=>`<span class="ov ${on?'on ':''}${cls}">${i+1}</span>`;
let resUp=true,tapA='';
function view(q,an,rev,gi){const sl=slots(q),p=q.p;
  const cls=(s,i)=>rev?(i==sl[s].a?' ok':an[s]===i?' ng':''):'';
  const A=(s,i)=>`data-a="${s},${i}" aria-pressed="${an[s]===i}"${rev?' disabled':''}`;
  const list=(s,ch)=>ch.map((c,i)=>`<button class="ch${cls(s,i)}" ${A(s,i)}>${ov(i)}<span>${esc(c)}</span></button>`).join('');
  const pics=(s,a)=>`<div class="pics">${a.map((c,i)=>`<button class="pic${cls(s,i)}" ${A(s,i)} aria-label="絵${i+1}">${Pic.svg(c)}${ov(i)}</button>`).join('')}</div>`;
  const row=s=>`<div class="bl"><b>${sl[s].n}</b>${Array.from({length:sl[s].k},(_,i)=>`<button class="ov${cls(s,i)}" ${A(s,i)}>${i+1}</button>`).join('')}</div>`;
  const opts=o=>`<div class="opts">${o.map((x,i)=>`<span>${'①②③④⑤⑥'[i]} ${esc(x)}</span>`).join('')}</div>`;
  const bx=(s,o)=>`<span class="bx">${sl[s].n}</span>${rev?`<span class="an">${esc(o[sl[s].a])}</span>`:`<span class="pk">${an[s]!=null?'①②③④⑤⑥'[an[s]]:''}</span>`}`;
  const st=x=>`<div class="stk">${x}</div>`,se=x=>`<section>${x}</section>`;
  const qt=(n,t)=>`<div class="qt"><em>問${n}</em>${esc(t)}</div>`;
  let h=q.sc?`<div class="sc">${esc(q.sc)}</div>`:'';
  if(p=='1a')h+='<div class="sc">聞こえてくる英文の内容に最も近いものを選びなさい。</div>'+list(0,q.ch);
  else if(p=='1b')h+='<div class="sc">聞こえてくる英文の内容に最も近い絵を選びなさい。</div>'+pics(0,q.pics);
  else if(p=='2'){h+=`<div class="qt">${esc(q.q)}</div>`;h+=q.pic?`<div class="pic big">${Pic.svg(q.pic)}</div><div class="bl" style="gap:14px;justify-content:center">${[0,1,2,3].map(i=>`<button class="ov${cls(0,i)}" style="width:52px;height:60px" ${A(0,i)}>${i+1}</button>`).join('')}</div>`:pics(0,q.pics)}
  else if(p=='3')h+=`<div class="qt">${esc(q.q)}</div>`+list(0,q.ch);
  else if(p=='4a'){if(q.g)h+=`<div class="sc">話を聞き，グラフの空所に最も適切なものを選びなさい。</div>`+st(`<div class="gc">${Chart.svg(q.g,{blank:['18','19','20','21']})}</div>`)+opts(q.opt);else h+=`<div class="sc">話を聞き，内容を表した絵を，聞こえてくる順番に並べなさい。${q.pics.length>4?'使わない絵が1枚あります。':''}</div>`+st(`<div class="pics sm">${q.pics.map((c,i)=>`<div class="pic">${Pic.svg(c)}${ov(i)}</div>`).join('')}</div>`);h+=[0,1,2,3].map(row).join('')}
  else if(p=='4b')h+=`<div class="sc">話を聞き，表の空所に最も適切なものを選びなさい。同じ選択肢を2回以上使ってもかまいません。</div>`+st(`<table><tr>${q.h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr>${q.r.map(r=>`<tr>${r.map(c=>/^#\d$/.test(c)?`<td>${bx(+c[1],q.opt)}</td>`:`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`)+opts(q.opt)+[0,1,2,3].map(row).join('');
  else if(p=='4c'){const M=S.memo||(S.memo={});h+=`<div class="sc">四人の説明を聞き，三つの条件をすべて満たすものを選びなさい。表はメモ用です（タップで○×）。</div><div class="stk"><div class="opts" style="display:block">${q.c.map((c,i)=>`<div>${'ABC'[i]}. ${esc(c)}</div>`).join('')}</div><table><tr><th></th><th>A</th><th>B</th><th>C</th></tr>${q.ch.map((n,i)=>`<tr><th style="text-align:left">${'①②③④'[i]} ${esc(n)}</th>${[0,1,2].map(j=>{const mk=rev?q.ox[q.sp.indexOf(i)][j]=='o'?'○':'×':M[gi+','+i+j]||'';return `<td class="m" data-memo="${gi},${i}${j}">${mk}</td>`}).join('')}</tr>`).join('')}</table></div><div class="qt">条件に最も合うのは</div>`+list(0,q.ch)}
  else if(p=='5'){h+=se(st(`<div class="wk"><h3>${esc(q.title)}</h3><ul>${q.w.map(x=>`<li>${esc(x).replace('[27]','<span class="bx">27</span>'+(rev?` <b style="color:var(--ok)">${esc(q.ch1[q.a1])}</b>`:''))}</li>`).join('')}</ul><table><tr>${q.h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr>${q.r.map(r=>`<tr>${r.map(c=>/^#\d$/.test(c)?`<td>${bx(1+ +c[1],q.opt)}</td>`:`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`)
    +qt(27,'空所27に入るものを選びなさい。')+list(0,q.ch1)+`<div class="qt"><em>問28〜31</em>表の空所に入るものを選びなさい。</div>`+opts(q.opt)+[1,2,3,4].map(row).join(''))
    +`<div class="qt"><em>問32</em>学生A・Bの発言のうち，講義の内容と一致するものは</div>`+list(5,['Aの発言のみ','Bの発言のみ','どちらの発言も一致する','どちらの発言も一致しない'])
    +se(st(qt(33,q.q3)+`<div class="gc">${Chart.svg(q.g)}</div>`)+list(6,q.ch3))}
  else if(p=='6a')h+=q.Q.map((x,i)=>qt(34+i,x[0])+list(i,x[1])).join('');
  else if(p=='6b')h+=qt(36,q.q1)+list(0,q.ch1)+qt(37,q.q2)+q.g.map((g,i)=>`<button class="gc${cls(1,i)}" ${A(1,i)} aria-label="図${i+1}">${Chart.svg(g,{pad:1})}${ov(i)}</button>`).join('');
  if(rev){h=se(h);h=resUp?result(q,an,gi)+h+script(q):h+result(q,an,gi)+script(q)}
  return h}
function result(q,an,gi){const g=S.gs[gi],any=an.some(x=>x!=null),pt=points(q,an),m=MAX[q.p];return (any||S.mode=='exam'||S.mode=='slow'?`<div class="res ${pt==m?'o':'x'}">${pt==m?'正解':pt?'一部正解':'不正解'}　${pt} / ${m}点</div>`:'')+`<div class="ex">${esc(q.ex)}<span class="kd">${kinds(q).map(k=>`<i>${KIND[k][0]}</i>`).join('')}</span></div>`}
function lines(q){const nm=v=>v=='W'?'女性':v=='M'?'男性':v;
  if(q.p=='1a'||q.p=='1b')return [[['',q.s]]];if(q.lines&&q.p!='5')return [q.lines.map(l=>[nm(l[0]),l[1]])];
  if(q.p=='4a'||q.p=='4b')return [q.s.map(s=>['',s])];if(q.p=='4c')return [q.t.flatMap((t,i)=>[[String(i+1),q.ch[q.sp[i]]+' について',1],...t.map(s=>['',s])])];
  return [q.s.map(s=>['',s[0]]),[['A',q.A],['B',q.B]],q.lines]}
function script(q){const L=lines(q),key=[q.k.m,q.k.b,q.k.c],hd=q.p=='5'?['講義','問32の発言','問33の会話']:['英文'],J=(window.JA||{})[q.id];let n=0;
  return `<div class="tr${C.tr?'':' nj'}"><p class="sub" style="margin-top:14px">英文をタップすると、その行からもう一度聞けます。</p>${L.map((l,j)=>`<h2 class="hj">${hd[j]}${J&&!j?`<button data-do="tr">${C.tr?'訳をかくす':'訳を見る'}</button>`:''}</h2>${l.map((x,i)=>{const t=J&&!x[2]?J[n++]:'';return `<button class="ln" data-ln="${key[j]},${i}">${x[0]?`<b>${esc(x[0])}</b>`:''}${esc(x[1])}${t?`<span class="ja">${esc(t)}</span>`:''}</button>`}).join('')}`).join('')}</div>`}

// ---------- player ----------
function openPlayer(){plOpen=true;cur=-1;shown='';$('#player').hidden=false;$('#player').innerHTML=`<div class="ptop"><button class="ic" data-do="close" aria-label="とじる">${ic('back')}</button><div class="tt"><b id="pt"></b><span id="ps"></span></div><button class="ic star" data-do="star" id="star" aria-label="星をつける">${ic('star')}</button></div><div class="bar"><i id="pb"></i></div><div class="q" id="q"></div><div class="ctl"><div class="nx" id="nx"></div><div class="ph"><b id="ph"></b><div class="bar"><i id="hb"></i></div><span id="pl"></span></div><div class="tb"><button class="tx" data-do="speed" id="sp" aria-label="再生の速さ"></button><button class="ic" data-do="prev" aria-label="前へ">${ic('prev')}</button><button class="ic pp" data-do="toggle" id="pp"></button><button class="ic" data-do="next" aria-label="次へ">${ic('next')}</button><button class="tx" data-do="stop">終了</button></div></div>`;tick()}
function closePlayer(){plOpen=false;$('#player').hidden=true;N&&N.keepOn&&N.keepOn(false);render()}
const an=gi=>S.an[gi]||(S.an[gi]=slots(Q[S.gs[gi].id]).map(()=>null));
function finish(gi){const g=S.gs[gi];if(S.done[gi]||g.id=='end')return;const a=S.an[gi],any=a&&a.some(x=>x!=null);S.done[gi]=1;record(g.id,S.mode=='exam'||S.mode=='slow'||any?points(Q[g.id],a||[]):null);keep()}
const LBL={pre:'先読み',m:'リスニング',gap:'2回目の前',ans:'解答',rev:'正解',re:'もう一度'};
function tick(){if(!S)return;if(N&&!snip){try{st=JSON.parse(N.state())}catch(e){}}else if(N&&snip){try{const x=JSON.parse(N.state());snip.st=x;if(x.ended||!x.on)snip.over=true}catch(e){}}
  if(S.over){if(plOpen&&shown!='over'){shown='over';results()}return sync()}
  if(!snip&&st.on===false&&S.mode!='slow'&&!S.stopped){S.stopped=true;S.at=st.i||S.at||0}
  if(st.on&&!snip){S.stopped=false;S.at=st.i}
  const it=S.items[S.at||0]||S.items[0],gi=it.g;
  if(S.mode!='slow'){for(let i=0;i<gi;i++)if(!S.done[i]&&(S.seen||{})[i])finish(i);
    if(st.on&&!snip){(S.seen=S.seen||{});if(!S.seen[gi]&&(it.p=='ans'||it.p=='rev'||it.p=='re')){S.seen[gi]=1;for(let i=gi-1;i>=0&&!S.seen[i];i--){S.seen[i]=1;if(S.gs[i].id!='end')finish(i)}keep()}
      if(st.ended){finish(gi);S.over=true;S.end=Date.now();if(S.mode=='exam')endExam();keep();if(plOpen){shown='over';results()}return sync()}}}
  if(!plOpen)return;const g=S.gs[gi],q=Q[g.id],rev=S.mode=='slow'?!!S.done[gi]:(S.mode!='exam'&&(it.p=='rev'||it.p=='re'||!!S.done[gi]));
  if(S.mode=='watch'&&rev&&!S.done[gi]&&q&&S.an[gi]&&S.an[gi].some(x=>x!=null))finish(gi);
  const sig=[gi,rev,S.peek,JSON.stringify(S.an[gi]||0),S.memoN||0].join();
  if(sig!=shown){const top=gi!=cur;shown=sig;cur=gi;const b=$('#q'),y=b.scrollTop,ears=S.mode=='ears'&&!S.peek;if(top)resUp=rev;S.revd=rev?gi:S.revd;const hit=!top&&!ears&&tapA?b.querySelector(`[data-a="${tapA}"]`):null,hy=hit?hit.getBoundingClientRect().top:0,key=tapA;tapA='';
    if(!q)b.innerHTML='<div class="ears"><div class="big">おつかれさまでした</div></div>';
    else if(S.mode=='ears'&&!S.peek)b.innerHTML=`<div class="ears"><div class="wave" id="wave"><i></i><i></i><i></i><i></i><i></i></div><div class="big">第${big(q.p)}問 ${SUBN[q.p]}</div><p class="sub">${esc(q.sc||'')}</p></div>${rev?result(q,[],gi)+script(q):`<div style="text-align:center;margin-top:22px"><button class="btn" data-do="peek">問題を見る</button></div>`}`;
    else b.innerHTML=view(q,an(gi),rev,gi);
    b.scrollTop=top?0:y;if(hit){const n=b.querySelector(`[data-a="${key}"]`);if(n){const d=n.getBoundingClientRect().top-hy;if(Math.abs(d)>1)b.scrollTop+=d}}
    $('#star').setAttribute('aria-pressed',!!(q&&F[q.id]));$('#star').style.visibility=q?'':'hidden';
    $('#pt').textContent=S.mode=='slow'?S.title:q?name(g):S.title}
  $('#ps').textContent=S.mode=='slow'?`${S.si+1} / ${S.seq.length}問目`:S.limit?`${S.title}　のこり${Math.max(0,Math.ceil((S.limit-(st.played||0))/60000))}分`:`${gi+1} / ${S.gs.length}`;
  $('#pb').style.width=(S.limit?Math.min(1,(st.played||0)/S.limit):S.mode=='slow'?S.si/S.seq.length:gi/S.gs.length)*100+'%';
  sync(it,gi,rev)}
function sync(it,gi,rev){if(!plOpen)return;const pl=snip?!snip.over&&snip.st&&snip.st.playing:st.on&&st.playing&&!st.ended;const pp=$('#pp');if(pp&&pp.dataset.s!=String(!!pl)){pp.dataset.s=String(!!pl);pp.innerHTML=ic(pl?'pause':'play');pp.setAttribute('aria-label',pl?'一時停止':'再生')}
  if(!$('#sp'))return;const w=$('#wave');if(w)w.className='wave'+(pl?' on':'');$('#sp').textContent=C.speed+'x';N&&N.keepOn&&N.keepOn(!!pl&&S.mode!='ears'&&vis);
  if(!it){$('#ph').textContent='';$('#pl').textContent='';$('#nx').innerHTML='';$('#hb').style.width=0;return}
  // progress inside the current phase
  let a=S.at||0,b=a;while(a>0&&S.items[a-1].g==gi&&S.items[a-1].p==it.p)a--;while(b<S.items.length-1&&S.items[b+1].g==gi&&S.items[b+1].p==it.p)b++;
  let d=0,t=0;for(let i=a;i<=b;i++){const x=i==(S.at||0)&&st.dur?st.dur:dur(S.items[i]);if(i<(S.at||0))d+=x;t+=x}if(st.on)d+=Math.min(st.pos||0,dur(it)||1e9);
  const e=S.mode=='slow'&&(st.ended||snip||rev&&!st.on),q=Q[S.gs[gi].id],mk=S.mode=='slow'&&rev&&!snip&&q&&S.an[gi]?[points(q,S.an[gi]),MAX[q.p]].join():'',ph=$('#ph'),pw=ph.parentElement;if((pw.dataset.k||'')!=mk){pw.dataset.k=mk;pw.classList.toggle('mk',!!mk);if(mk){const [a,m]=mk.split(',');ph.innerHTML=`<span class="${a==m?'o':'x'}">${a==m?'正解':+a?'一部正解':'不正解'}　${a} / ${m}点</span>`;$('#pl').innerHTML='<button data-do="exsc">解説を見る</button>'}}
  if(!mk){ph.textContent=snip?'もう一度':e?(rev?'':'答えをえらぶ'):S.mode=='ears'&&it.p=='pre'?'場面':LBL[it.p]||'';$('#hb').style.width=(t&&!snip&&!e?Math.min(1,d/t)*100:0)+'%';$('#pl').textContent=snip||e||!t?'':Math.max(0,Math.ceil((t-d)/1000/C.speed))+'秒'}
  const rs=S.mode!='ears'&&!(S.mode=='slow'&&rev)&&st.on&&!st.ended&&!snip&&!S.stopped&&it.p=='pre'&&it.s>=2500&&(!S.at||S.items[S.at-1].g!=gi);
  let nx='';if(rs)nx='<button class="btn sm" data-do="rm" aria-label="先読みを5秒へらす">−5秒</button><button class="btn sm" data-do="rp" aria-label="先読みを5秒ふやす">＋5秒</button><button class="btn main" data-do="skip">すぐ聞く</button>';else if(S.mode=='slow'){if(rev)nx=`<button class="btn" data-do="again">もう一度きく</button><button class="btn main" data-do="nextq">${S.si+1<S.seq.length?'次の問題':'おわる'}</button>`;else if(it.p=='pre'&&st.on&&!st.ended&&t>4000)nx='<button class="btn" data-do="skip">すぐ聞く</button>';else{const x=an(gi),n=x.filter(v=>v!=null).length;if(x.length>1||S.multi)nx=`<button class="btn${n==x.length?' main':''}" data-do="grade">${n==x.length?'答え合わせ':'ここまでで答え合わせ'}</button>`;else if(st.ended)nx='<button class="btn" data-do="again">もう一度きく</button><button class="btn" data-do="grade">わからない</button>'}}
  else if(S.stopped)nx='<button class="btn main" data-do="cont">つづきから再生</button>';
  else if(it.p=='pre'&&t>4000&&S.mode!='ears')nx='<button class="btn" data-do="skip">すぐ聞く</button>';
  else if(it.p=='ans'&&S.mode!='ears'&&S.an[gi]&&S.an[gi].every(v=>v!=null)&&!S.items.slice(S.at,S.items.length).some(x=>x.g==gi&&x.p=='m'))nx=`<button class="btn main" data-do="go">${S.mode=='exam'?'次へ進む':'答えを見る'}</button>`;
  else if(S.mode=='ears'&&S.peek&&!rev)nx='<button class="btn" data-do="peek">問題をかくす</button>';
  const el=$('#nx');if(el.dataset.h!=nx){el.dataset.h=nx;el.innerHTML=nx}}
function endExam(){let s=0,m=0;const d={};S.gs.forEach((g,i)=>{if(g.id!='end'){const a=points(Q[g.id],S.an[i]||[]),b=MAX[Q[g.id].p],P=big(g.id),x=d[P]||(d[P]=[0,0]);s+=a;m+=b;x[0]+=a;x[1]+=b}});S.score=[s,m];if(S.mini){const h=load('mocks',[]);h.push({t:Date.now(),s,m,d,...(S.redo?{r:1}:{}),...(preSet()?{pr:1}:{}),ps:PARTS.filter(P=>S.gs.some(g=>big(g.id)==P)).join('・')});save('mocks',h);Sync.touch()}else if(m==100&&S.gs.length>=20){const h=load('mocks',[]);h.push({t:Date.now(),s,d,...(preSet()?{pr:1}:{})});save('mocks',h);Sync.touch()}}
function results(){const miss=S.mode=='exam'?S.gs.filter((g,i)=>g.id!='end'&&points(Q[g.id],S.an[i]||[])<MAX[Q[g.id].p]).length:0;$('.ctl').innerHTML=`<div class="nx">${miss?`<button class="btn" data-do="wrongs">${miss}題を解き直す</button>`:''}<button class="btn main" data-do="close">おわる</button></div>`;const b=$('#q'),ex=S.mode=='exam';$('#pt').textContent=S.title;$('#ps').textContent='';$('#pb').style.width='100%';$('#star').style.visibility='hidden';
  const L=S.gs.map((g,i)=>[g,i]).filter(([g,i])=>g.id!='end'&&(S.done[i]));let s=0,m=0;if(ex)[s,m]=S.score;else L.forEach(([g,i])=>{if(S.an[i]&&S.an[i].some(x=>x!=null)){s+=points(Q[g.id],S.an[i]);m+=MAX[Q[g.id].p]}});
  const by=ex?PARTS.map(P=>{let a=0,c=0;L.forEach(([g,i])=>{if(big(g.id)==P){a+=points(Q[g.id],S.an[i]||[]);c+=MAX[Q[g.id].p]}});return c?`<span>第${P}問 <b>${a}</b>/${c}</span>`:''}).join(''):'';
  b.innerHTML=`<div style="padding:18px 0 8px">${m?`<div class="score">${s}<small> / ${m}点</small></div>`:'<h1>おつかれさまでした</h1>'}<p class="sub" style="margin-top:10px">${L.length}題を${ex?'解きました':'聞きました'}。タップすると英文と解説を見直せます。${ex&&!S.redo&&C.goal!=null&&m>=20?`<br><b style="color:var(--ink)">目標${C.goal}点のペースは${m}点中${Math.ceil(C.goal*m/100)}点。${s>=Math.ceil(C.goal*m/100)?'届いています。':`あと${Math.ceil(C.goal*m/100)-s}点。`}</b>`:''}${S.was?`<br><b style="color:var(--ok)">${(o=>{const g=o.filter(id=>H[id].g).length;return `${o.length}題クリア。${g?`${g}題は卒業です。`:''}${o.length>g?'日をあけて、もう一度出します。':''}`})(S.was.filter(id=>!wrong(Q[id])))}</b>`:''}</p></div>${by?`<div class="opts">${by}</div>`:''}${L.map(([g,i])=>{const a=S.an[i],any=ex||a&&a.some(x=>x!=null),q=Q[g.id],p=points(q,a||[]);return `<button class="li" data-rv="${i}"><span class="k ${any?p==MAX[q.p]?'o':'x':''}">${any?p==MAX[q.p]?'○':p?'△':'×':'♪'}</span><span>${esc(q.s&&typeof q.s=='string'?q.s:q.sc||'')}</span><span>第${big(q.p)}問</span></button>`}).join('')}`;b.scrollTop=0}
function review(i){const g=S.gs[i],prev=S;const n={gs:[{id:g.id}],mode:'slow',title:'見直し',items:items(Q[g.id],'slow').map(x=>(x.g=0,x)),an:{0:(prev.an[i]||slots(Q[g.id]).map(()=>null)).slice()},done:{0:1},seq:[g.id],si:0,at:0,ret:prev};N&&N.stop();st={on:false,ended:true};S=n;snip=null;openPlayer()}
function snippet(k,i){const u=D.lt[k],o=u?u[i]||0:0;snip={st:{playing:true}};N&&N.play(JSON.stringify({items:[{c:k,o,g:0,p:'re'}],names:['もう一度'],limit:0,speed:C.speed,start:0}));sync(S.items[S.at||0],0,true)}
const toast=t=>{const e=$('#toast');e.textContent=t;e.className='on';clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='',2600)};
function quit(){N&&N.stop();st={on:false};snip=null;if(S&&S.ret){S=S.ret;shown='';openPlayer();return}if(S&&S.mode!='slow'&&!S.over&&S.mode!='exam'&&Object.keys(S.done).length){S.over=true;keep();shown='';tick();return}S=null;save('sess',null);closePlayer()}
function jump(f){for(let i=(S.at||0)+1;i<S.items.length;i++)if(f(S.items[i],S.items[S.at||0])){N&&N.go(i);S.at=i;return}}
const top0=()=>{$('#main').scrollTop=0};
// longer or shorter reading time in the middle of it: this question gets the difference, the rest of the session the new value
function reread(d){const gi=(S.items[S.at||0]||{}).g||0,p=Q[S.gs[gi].id].p,old=preOf(p),el=Math.min(st.pos||0,dur(S.items[S.at||0])),left=dur(S.items[S.at||0])-el;setPre(p,Math.max(0,Math.round(old)+d));
  const it=[];S.gs.forEach((g,i)=>items_(g).forEach(x=>{x.g=i;it.push(x)}));const at=it.findIndex(x=>x.g==gi),a=it[at];
  if(a.p=='pre'&&a.s)a.s=Math.max(300,left+(preOf(p)-old)*1000);S.items=it;S.at=at;if(S.limit)S.limit=Math.max(60000,S.limit-(st.played||0));keep();send(it,S.gs.map(name),S.limit,at);toast(`第${big(p)}問 ${SUBN[p]}：先読み${Math.round(preOf(p))}秒（次からも）`);tick()}
const ACT={...TA,...ACA,menu(){const m=menu(),l=m.ids.filter(x=>!mDone(m,x[0])).map(x=>Q[x[0]]);slow(l,'今日のメニュー')},menunew(){makeMenu();render();top0()},menuears(){const m=menu(),l=m.ids.filter(x=>!mDone(m,x[0])).map(x=>Q[x[0]]);bus({parts:PARTS.filter(P=>l.some(q=>big(q.p)==P)),src:p=>l.filter(q=>q.p==p),min:C.mm,ears:true,title:'今日のメニュー '})},tr(){C.tr=!C.tr;cfg();const b=$('#q'),y=b.scrollTop;b.querySelectorAll('.tr').forEach(e=>e.classList.toggle('nj',!C.tr));b.querySelectorAll('[data-do=tr]').forEach(e=>e.textContent=C.tr?'訳をかくす':'訳を見る');b.scrollTop=y},rp(){reread(5)},rm(){reread(-5)},pre(){prePg=$('#main').scrollTop+1;render();top0()},preback(){const y=prePg-1;prePg=false;render();$('#main').scrollTop=y},redo,wrongs(){const l=S.gs.map((g,i)=>g.id!='end'&&points(Q[g.id],S.an[i]||[])<MAX[Q[g.id].p]?Q[g.id]:0).filter(Boolean);slow(l,'まちがい直し')},graph(){tab='rec';gk='test';gi0=null;render();const m=$('#main'),e=$('.gr');m.scrollTop=e?e.getBoundingClientRect().top-m.getBoundingClientRect().top+m.scrollTop-260:0},bus(){bus()},mini(){mini()},resume(){openPlayer()},list(){sub=null;render()},mock(){mock(['1a','1b','2','3','4a','4b','4c','5','6a','6b'],'模試 100点')},close(){if(S&&(S.over||S.mode=='slow'))quit();else closePlayer()},stop(){if(S&&S.mode=='exam'&&!S.over){if(!ACT.sure||Date.now()-ACT.sure>3000){ACT.sure=Date.now();toast('採点せずに終了します。もう一度押すと終了');return}}quit()},
  star(){const g=S.gs[cur];if(!g)return;if(F[g.id])delete F[g.id];else{F[g.id]=1;toast('星をつけました')}save('fav',F);Sync.fav(g.id,!!F[g.id]);$('#star').setAttribute('aria-pressed',!!F[g.id])},
  toggle(){if(S.over)return;if(snip){if(snip.over){const u=snip.k;ACT.again()}else N&&N.toggle();return}if(S.stopped)return ACT.cont();if(S.mode=='slow'&&(!st.on||st.ended))return ACT.again();N&&N.toggle()},
  next(){if(S.over)return;if(S.mode=='slow')return S.done[0]?ACT.nextq():toast('答えると次へ進めます');N&&N.next()},prev(){if(S.over)return;if(S.mode=='slow')return ACT.again();N&&N.prev()},
  speed(){const v=[.8,.9,1,1.1,1.2,1.35,1.5];C.speed=v[(v.indexOf(C.speed)+1)%v.length];cfg();N&&N.speed(C.speed);$('#sp').textContent=C.speed+'x'},
  peek(){S.peek=!S.peek;tick()},cont(){S.stopped=false;if(S.limit)S.limit=Math.max(60000,S.limit-(st.played||0));send(S.items,S.gs.map(name),S.limit,S.at||0);tick()},
  skip(){jump((x,c)=>x.p!='pre'&&x.g==c.g)},go(){jump((x,c)=>x.g>c.g||x.p=='rev')},
  again(){if(S.done[0]){const q=Q[S.gs[0].id];snippet(q.k.m,0);return}snip=null;const i=S.items.findIndex(x=>x.p=='m');send(S.items,S.gs.map(name),0,i);tick()},
  grade(){finish(0);if(!S.done[0])S.done[0]=1;tick()},
  nextq(){if(S.ret)return quit();const i=S.si+1;snip=null;if(i>=S.seq.length){toast('最後まで解きました');quit();return}const b=S.back,t=S.title,s=S.seq;slow(s,t,i,b)},
  dl(){Web.save()},exsc(){const b=$('#q'),e=b.querySelector('.res');if(e)b.scrollTo({top:b.scrollTop+e.getBoundingClientRect().top-b.getBoundingClientRect().top-12,behavior:'smooth'})}};
const tvKey=()=>{const k=kind(),e=k=='r'&&C.rway=='ears';return KEY[k][e?'min':G(k,'by')]};
function setTv(v){if(!(v>0))return;v=Math.round(v);const k=tvKey(),pt=k=='tpt'||k=='rpt';C[k]=pt?Math.max(3,Math.min(PTMAX,v)):Math.max(1,Math.min(k=='rmin'&&C.rway=='ears'?180:60,v));cfg()}
document.addEventListener('focusin',e=>{if(e.target.id=='tv'||e.target.id=='tg'||e.target.dataset.pi)e.target.select()});
document.addEventListener('keydown',e=>{if((e.target.id=='tv'||e.target.id=='tg'||e.target.dataset.pi)&&e.key=='Enter')e.target.blur()});
document.addEventListener('input',e=>{const x=e.target,v=x.value.replace(/[０-９]/g,c=>'０１２３４５６７８９'.indexOf(c));if(x.id=='tv'){x.closest('.mins').classList.toggle('w3',v.length>2);setTv(+v)}else if(x.id=='tg'){x.closest('.mins').classList.toggle('w3',v.length>2);setG(+v)}else if(x.dataset.pi&&v!=='')setPre(x.dataset.pi,+v)});
document.addEventListener('change',e=>{if(e.target.id=='xd'){C.exam=e.target.value;cfg()}});
document.addEventListener('focusout',e=>{if(e.target.id=='tg'){setTimeout(()=>{if(tu&&tu.i==1)drawTut()},120);return}if(e.target.id=='tv'||e.target.dataset.pi)setTimeout(()=>{const a=document.activeElement;if(a&&(a.id=='tv'||a.dataset&&a.dataset.pi))return;const y=$('#main').scrollTop;render();$('#main').scrollTop=y},120)});
document.addEventListener('click',e=>{const b=e.target.closest('button,[data-memo]');if(!b)return;const d=b.dataset;
  if(d.do)return ACT[d.do]();
  if(d.ac){ac.m=d.ac;ac.msg='';return render()}
  if(d.tab){tab=d.tab;sub=null;prePg=false;ac=null;render();$('#main').scrollTop=0;return}
  if(d.min){C.min=Math.max(5,Math.min(180,C.min+ +d.min));cfg();return render()}
  if(d.gk){gk=d.gk;gi0=null;return render()}
  if(d.gp!=null){gp=d.gp;gi0=null;return render()}
  if(d.gi){gi0=+d.gi;return render()}
  if(d.way){C.rway=d.way;cfg();return render()}
  if(d.mm){C.mm=+d.mm;cfg();makeMenu();return render()}
  if(d.kind)return drill(d.kind);
  if(d.tgs||d.tgd){setG(d.tgs?+d.tgs:goalV()+ +d.tgd);return drawTut()}
  if(d.pall){PARTS.flatMap(P=>SUB[P]).forEach(p=>setPre(p,d.pall=='off'?Math.round(T.pre[p]||0):d.pall=='0'?0:Math.round(T.pre[p]||0)+ +d.pall));if(tu)return drawTut();const y=$('#main').scrollTop;render();$('#main').scrollTop=y;return}
  if(d.pd){const [p,k]=d.pd.split(','),v=Math.round(preOf(p)),n=k>0?(v<20?v+1:v-v%5+5):v<=20?v-1:v%5?v-v%5:v-5;setPre(p,Math.max(0,n));const y=$('#main').scrollTop;render();$('#main').scrollTop=y;return}
  if(d.by){C[KEY[kind()].by]=d.by;cfg();return render()}
  if(d.tset){setTv(+d.tset);return render()}
  if(d.tv){setTv(C[tvKey()]+ +d.tv);return render()}
  if(d.tpart){const l=C[KEY[kind()].parts],i=l.indexOf(d.tpart);if(i>=0)l.splice(i,1);else l.push(d.tpart);l.sort();cfg();return render()}
  if(d.set){C.min=+d.set;cfg();return render()}
  if(d.part){const i=C.parts.indexOf(d.part);if(i>=0)C.parts.splice(i,1);else C.parts.push(d.part);C.parts.sort();cfg();return render()}
  if(d.sw){C[d.sw]=!C[d.sw];cfg();return render()}
  if(d.sp){C.speed=+d.sp;cfg();N&&N.speed(C.speed);return render()}
  if(d.th){C.theme=d.th;cfg();return render()}
  if(d.open){sub=d.open;render();$('#main').scrollTop=0;return}
  if(d.filt!=null){filt[sub]=d.filt;return render()}
  if(d.run){const P=sub,f=filt[P]?[filt[P]]:SUB[P],l=pool(f),t='第'+P+'問';
    if(d.run=='slow')return slow(fresh(l),t);if(d.run=='wrong')return slow(fresh(l.filter(wrong)),t+' まちがい直し');if(d.run=='fav')return slow(l.filter(q=>F[q.id]),t+' 星の問題');
    if(d.run=='busone'){const o=C.parts;C.parts=[P];try{bus()}finally{C.parts=o}return}
    const gs=[];for(let r=0,R=P<'4'?1:3;r<R;r++)for(const p of f)fresh(D.parts[p]).slice(r*COUNT[p],(r+1)*COUNT[p]).forEach((q,i)=>gs.push({id:q.id,no:FIRST[p]+i}));return start(gs,'exam',t+' 本番の間')}
  if(d.a){tapA=d.a;const [s,i]=d.a.split(',').map(Number),gi=cur,x=an(gi);if(S.mode!='slow'&&S.done[gi]&&S.mode!='exam')return;x[s]=x[s]===i?null:i;if(S.mode=='exam'&&S.done[gi]){/* late change: keep the record honest */const id=S.gs[gi].id,np=points(Q[id],x);trend(id,np-(H[id].p||0),0);stage(id,np);H[id].t=Date.now();save('h',H);Sync.touch()}keep();if(S.mode=='slow'&&x.length==1&&x[0]!=null)finish(0);tick();return}
  if(d.memo){const M=S.memo||(S.memo={});M[d.memo]={'':'○','○':'×','×':''}[M[d.memo]||''];S.memoN=(S.memoN||0)+1;tick();return}
  if(d.ln){const [k,i]=d.ln.split(',');if(S.mode!='slow'){toast('再生中は使えません。終わったあとの見直しで使えます');return}snippet(k,+i);document.querySelectorAll('.ln.now').forEach(x=>x.classList.remove('now'));b.classList.add('now');return}
  if(d.rv)return review(+d.rv)});
window.App={kinds,skills,menu,makeMenu,later,inRev,inDays,record,visible(v){vis=v;if(v){if(S)tick();if(!plOpen&&!ac)render();Sync.show()}else Sync.hide()},back(){if(tu){if(tu.one){endTut();return true}if(tu.i){TA.tprev();return true}return false}if(plOpen){ACT.close();return true}if(ac){ACT.acback();return true}if(prePg){ACT.preback();return true}if(sub){ACT.list();return true}if(tab!='bus'){tab='bus';render();return true}return false},get S(){return S},get st(){return st},plan,test,pace,C,H,wrong,preOf,items,slots,points,Q,total,start,view:(q,a,r)=>{S=S||{mode:'slow',gs:[{id:q.id}]};return view(q,a,r,0)}};
Sync.init({H,F,C,TR,changed(){if(!plOpen&&!ac&&!tu&&!prePg){const a=document.activeElement;if(!(a&&a.tagName=='INPUT')){const y=$('#main').scrollTop;render();$('#main').scrollTop=y}}},status(){const e=$('#acs');if(e)e.innerHTML=acStat();else if(tab=='set'&&!ac&&!plOpen&&!prePg&&!tu&&!Sync.state.on)render()}});
render();setInterval(()=>{if(vis&&S)tick()},200);
if(S&&N){try{st=JSON.parse(N.state())}catch(e){}if(S.mode=='slow'){S=null;save('sess',null)}else if(st.on&&!S.over)openPlayer();render()}

if(!C.tut&&!(S&&!S.over&&st.on))guide(0);
})();
