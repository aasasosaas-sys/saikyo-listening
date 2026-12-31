// iPhone/web player with the same interface as the Android service. A whole session is joined into one MP3, so it goes on with the screen off.
(function(){'use strict';
const FB=120,FR=24,V='audio1',KEYS=Object.keys(window.DATA.dur),A=new Audio(),mem=new Map(),$=s=>document.querySelector(s);
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const quiet=Uint8Array.from(atob('//NUxAAAAANIAAAAAExBTUUzLjEwMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'),c=>c.charCodeAt(0));
const silence=n=>{const b=new Uint8Array(n*FB);for(let i=0;i<n;i++)b.set(quiet,i*FB);return b},blob=p=>URL.createObjectURL(new Blob(p,{type:'audio/mpeg'}));
const HUSH=blob([silence(80)]);A.preload='auto';A.setAttribute('playsinline','');
let items=[],names=[],at=[],limit=0,speed=1,want=false,ended=true,loading=false,ses=0,played=0,last=0,cur=0,err='',url='',shownG=-1,heard=0,savedAt=0,retry=null;
const say=t=>{const e=$('#toast');if(!e)return;e.textContent=t;e.className='on';clearTimeout(say.t);say.t=setTimeout(()=>e.className='',4000)};
let store=null;const cache=()=>store||(store=self.caches?caches.open(V).catch(()=>null):Promise.resolve(null));
async function clip(k){if(mem.has(k)){const b=mem.get(k);mem.delete(k);mem.set(k,b);return b}
  const u='audio/'+k+'.mp3',c=await cache();let r=c&&await c.match(u).catch(()=>null);
  if(!r){for(let n=0;;n++){try{const t=new AbortController(),h=setTimeout(()=>t.abort(),30000);try{r=await fetch(u,{signal:t.signal});if(!r.ok)throw Error(r.status);const b=await r.arrayBuffer();if(b.byteLength%FB||!b.byteLength)throw Error('size');r=new Response(b,{headers:{'content-type':'audio/mpeg'}})}finally{clearTimeout(h)}break}catch(e){if(n>1||navigator.onLine===false)throw e;await new Promise(f=>setTimeout(f,600*(n+1)))}}
    if(c)c.put(u,r.clone()).then(()=>{if(have>=0&&!saving)have=-1}).catch(()=>{})}
  const b=new Uint8Array(await r.arrayBuffer());mem.set(k,b);while(mem.size>60)mem.delete(mem.keys().next().value);return b}
async function pool(ks,f,n){let i=0;await Promise.all(Array.from({length:Math.min(n,ks.length)},async()=>{while(i<ks.length){const k=ks[i++];await f(k)}}))}
const idx=t=>{const f=t*1000/FR+.01;let a=0,b=items.length-1;while(a<b){const m=(a+b+1)>>1;if(at[m]<=f)a=m;else b=m-1}return a};
const grp=()=>items.length?items[Math.min(cur,items.length-1)].g:0,first=g=>Math.max(0,items.findIndex(x=>x.g===g)),T=i=>at[i]*FR/1000+.001;
const rate=()=>{A.preservesPitch=A.webkitPreservesPitch=true;A.defaultPlaybackRate=A.playbackRate=speed};
function flush(){if(heard<1000)return;const d=new Date(),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),l=get('mlog',{});l[k]=Math.round((l[k]||0)+heard);heard=0;put('mlog',l)}
function show(){const m=navigator.mediaSession;if(!m||!items.length)return;const g=grp();if(g!==shownG){shownG=g;try{m.metadata=new MediaMetadata({title:names[g]||'',artist:'最強リスニング',artwork:[{src:'icon-512.png',sizes:'512x512',type:'image/png'}]})}catch(e){}}m.playbackState=want?'playing':'paused'}
function step(){if(loading||!url||!items.length||ended)return;const t=A.currentTime,d=t-last;if(d>0){played+=d*1000/speed;heard+=d*1000/speed}last=t;const old=cur;cur=idx(t);
  // time is up: finish at a question boundary by going to the closing item
  const g=items[cur].g,e=names.length-1;if(limit&&g!==items[old].g&&g<e&&played>=limit)return seek(first(e));
  if(g!==shownG)show();if(heard>10000)flush()}
function seek(i){if(i<0||i>=items.length)return;cur=i;ended=false;if(loading)return;A.currentTime=last=T(i);show()}
function run(){want=true;show();const p=A.play();if(p)p.catch(e=>{if(e&&e.name==='AbortError')return;want=false;show()})}
function play(){if(!items.length)return;if(retry){const r=retry;retry=null;return load(r,cur)}if(ended){played=0;seek(0)}run()}
function pause(){want=false;if(!A.paused)A.pause();flush();show()}
async function load(o,start){const me=++ses;items=o.items;names=o.names;limit=o.limit||0;speed=o.speed||1;cur=Math.min(Math.max(0,start),items.length-1);ended=false;err='';retry=null;loading=true;want=true;shownG=-1;
  A.pause();A.loop=true;A.src=HUSH;A.playbackRate=1;const p=A.play();if(p)p.catch(()=>{}); // started inside the tap, so iOS lets the real audio follow
  // a timed session comes with spare questions; join only what can be reached, plus some for skipping
  let use=items.length,sum=0;const e=names.length-1,ms=x=>x.c?(x.e||DATA.dur[x.c]||0)-(x.o||0):x.s||0;
  if(limit){use=items.length;for(let i=cur;i<items.length;i++){if(items[i].g===e)break;if(i>cur&&items[i].g!==items[i-1].g&&sum/speed>limit*1.25+60000){use=i;break}sum+=ms(items[i])}}
  const on=(x,i)=>i<use||x.g===e,ks=[...new Set(items.filter((x,i)=>x.c&&on(x,i)).map(x=>x.c))],got={};let n=0,told=0;const slow=setTimeout(()=>{told=1},900);
  try{await pool(ks,async k=>{if(me!==ses)throw Error('stale');got[k]=await clip(k);n++;if(told&&me===ses)say(`音声を準備中 ${Math.round(n/ks.length*100)}%`)},8)}
  catch(x){clearTimeout(slow);if(me!==ses)return;loading=false;want=false;A.pause();A.loop=false;url='';retry=o;err='net';say(navigator.onLine===false?'電波がないので音声を読み込めません。設定で先に保存しておくと使えます':'音声を読み込めませんでした。もう一度 再生を押してください');show();return}
  clearTimeout(slow);if(me!==ses)return;const part=[];let f=0,carry=0;at=[];items.forEach((x,i)=>{at.push(f);if(!on(x,i))return;let b;
    if(x.c){const a=got[x.c],q=a.length/FB,s=Math.min(q,Math.floor((x.o||0)/FR)),t=x.e?Math.min(q,Math.ceil(x.e/FR)):q;b=a.subarray(s*FB,Math.max(s,t)*FB)}
    else if(x.s){carry+=x.s;const k=Math.floor(carry/FR);carry-=k*FR;b=silence(k)}
    if(b&&b.length){part.push(b);f+=b.length/FB}});
  part.push(silence(20));if(url)URL.revokeObjectURL(url);url=blob(part);A.loop=false;A.src=url;rate();loading=false;played=0;
  const s=last=T(cur),go=()=>{if(me===ses&&Math.abs(A.currentTime-s)>.3&&A.currentTime<s)A.currentTime=s;rate()};if(cur){A.currentTime=s;A.addEventListener('loadedmetadata',go,{once:true})}
  if(want)run();else A.pause()}
A.addEventListener('timeupdate',step);A.addEventListener('ended',()=>{if(loading||!url)return;step();ended=true;want=false;cur=items.length-1;flush();show()});
A.addEventListener('pause',()=>{if(!loading&&url&&!A.ended&&A.paused){want=false;flush();show()}});A.addEventListener('playing',()=>{if(!loading&&url){want=true;show()}});
A.addEventListener('error',()=>{if(!loading&&url&&A.src===url){want=false;err='play';say('音声を再生できませんでした')}});
function prev(){const g=grp(),f=first(g);seek(g===0||(!loading&&A.currentTime-T(f)>4)?f:first(g-1))}
function next(){const g=grp();if(g+1<names.length)seek(first(g+1))}
if(navigator.mediaSession)for(const [k,f] of [['play',play],['pause',pause],['nexttrack',next],['previoustrack',prev]])try{navigator.mediaSession.setActionHandler(k,f)}catch(e){}
let lock=null,keep=false;
window.Native={play(j){const o=JSON.parse(j);load(o,o.start||0)},toggle(){want?pause():play()},next,prev,go(i){seek(i)},speed(x){speed=x;rate()},
  stop(){ses++;loading=false;want=false;ended=true;items=[];names=[];retry=null;A.pause();A.loop=false;if(url){URL.revokeObjectURL(url);url=''}flush();if(navigator.mediaSession)navigator.mediaSession.playbackState='none'},
  state(){step();if(!items.length)return '{"on":false}';const i=Math.min(cur,items.length-1),x=items[i];return JSON.stringify({on:true,playing:want&&!ended,ended,i,n:ses,g:x.g,p:x.p,speed,tts:-1,err,played:Math.round(played),pos:loading||!url?x.o||0:Math.max(0,Math.round((A.currentTime-at[i]*FR/1000)*1000))+(x.o||0),dur:loading||!url?0:((i+1<items.length?at[i+1]:at[i])-at[i])*FR})},
  log(){flush();return JSON.stringify(get('mlog',{}))},ttsState(){return -1},ttsSettings(){},askNotify(){},
  keepOn(on){if(on===keep)return;keep=on;if(!navigator.wakeLock)return;if(on)navigator.wakeLock.request('screen').then(l=>{if(keep)lock=l;else l.release()}).catch(()=>{});else if(lock){lock.release().catch(()=>{});lock=null}}};
// ---- saving everything for places without a signal ----
let have=-1,saving=false,stopSave=false;const N=KEYS.length,MB=289;
const label=()=>saving?`保存中 ${Math.floor(have/N*100)}%（タップで止める）`:have>=N?'保存ずみ。電波がなくても使えます':have>0?`${Math.floor(have/N*100)}%保存ずみ。タップで続きから`:`約${MB}MB。Wi-Fiで保存しておくと、電波がなくても使えます`;
const draw=()=>{const e=$('#dlt');if(e)e.textContent=label()};
async function count(){const c=await cache();if(!c){have=0;return draw()}const ks=new Set((await c.keys()).map(r=>r.url.split('/').pop().slice(0,-4)));have=KEYS.filter(k=>ks.has(k)).length;draw();return ks}
async function save(){if(saving){stopSave=true;return}const c=await cache();if(!c)return say('このブラウザでは保存できません');saving=true;stopSave=false;try{navigator.storage&&navigator.storage.persist&&await navigator.storage.persist()}catch(e){}
  try{const ks=await count(),old=[...ks].filter(k=>!(k in DATA.dur));for(const k of old)await c.delete('audio/'+k+'.mp3');
    await pool(KEYS.filter(k=>!ks.has(k)),async k=>{if(stopSave)return;const u='audio/'+k+'.mp3';let r;for(let n=0;;n++){try{r=await fetch(u);if(!r.ok)throw Error(r.status);const b=await r.arrayBuffer();if(!b.byteLength||b.byteLength%FB)throw Error('size');await c.put(u,new Response(b,{headers:{'content-type':'audio/mpeg'}}));break}catch(e){if(n>2||stopSave)throw e;await new Promise(f=>setTimeout(f,1000*(n+1)))}}have++;draw()},6);
    if(!stopSave)say('全部の音声を保存しました')}
  catch(e){stopSave=true;say(e&&e.name==='QuotaExceededError'?'iPhoneの空き容量が足りません':'途中で止まりました。もう一度タップすると続きから保存します')}
  saving=false;await count()}
const alone=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
window.Web={save,alone,row(){if(have<0&&!saving)count();return `<h2>音声の保存</h2><button class="set" data-do="dl"><span><b>全部の音声をこのスマホに保存</b><span class="sub" id="dlt">${have<0?'確認しています':label()}</span></span></button>${alone?'':'<p class="sub" style="margin-top:8px">先に、Safariの共有ボタンから「ホーム画面に追加」をして、そのアイコンから開いて保存してください。Safariの中とは保存場所が別です。</p>'}`}};
document.addEventListener('visibilitychange',()=>{const v=!document.hidden;if(!v)flush();else if(keep){keep=false;window.Native.keepOn(true)}window.App&&App.visible(v)});addEventListener('pagehide',flush);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
