// exam-style black and white charts: Chart.svg({k:line|bar|pie,t,u,x,n?,s},{blank:[labels]})
(function(root){
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const wid=(s,f)=>{let w=0;for(const c of String(s))w+=c>'\u2e80'?1:/[il.,'| ]/.test(c)?.32:/[A-Zmw%]/.test(c)?.72:.55;return w*f};
const wrap=(s,max,f)=>{const o=[''];for(const w of String(s).split(' ')){const l=o[o.length-1];if(l&&wid(l+' '+w,f)>max)o.push(w);else o[o.length-1]=l?l+' '+w:w}return o};
const fmt=v=>v>=10000?v.toLocaleString('en-US'):String(v);
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.f||11}" text-anchor="${o.a||'middle'}"${o.b?' font-weight="700"':''} fill="#111">${E(s)}</text>`;
let uid=0;
function nice(m){const p=Math.pow(10,Math.floor(Math.log10(m||1)));for(const k of [1,1.5,2,2.5,3,4,5,6,8,10])if(k*p>=m*1.02)return k*p;return 10*p}
function defs(id){return `<defs><pattern id="${id}h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><rect width="2" height="5" fill="#111"/></pattern><pattern id="${id}d" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#fff"/><circle cx="2.5" cy="2.5" r="1.1" fill="#111"/></pattern></defs>`}
const fills=id=>['#222',`url(#${id}h)`,'#bdbdbd','#fff',`url(#${id}d)`,'#888'];
function mark(i,x,y){return [`<circle cx="${x}" cy="${y}" r="3.6" fill="#111"/>`,`<rect x="${x-3.4}" y="${y-3.4}" width="6.8" height="6.8" fill="#fff" stroke="#111" stroke-width="1.5"/>`,`<path d="M${x} ${y-4.6}L${x+4.3} ${y+3.4}H${x-4.3}Z" fill="#111"/>`,`<path d="M${x} ${y-4.8}L${x+4.8} ${y}L${x} ${y+4.8}L${x-4.8} ${y}Z" fill="#fff" stroke="#111" stroke-width="1.5"/>`][i%4]}
const dash=['','6 3','2 2.5','9 3 2 3'];
function box(x,y,s){return `<rect x="${x-12}" y="${y-9}" width="24" height="17" fill="#fff" stroke="#111" stroke-width="1.3"/>`+T(x,y+3.8,s,{f:11.5,b:1})}
function legend(names,W,y,kind,id){ // rows of keys
  let x=0,rows=[[]];for(let i=0;i<names.length;i++){const w=22+wid(names[i],10.5)+12;if(x+w>W-16&&rows[rows.length-1].length){rows.push([]);x=0}rows[rows.length-1].push([i,w]);x+=w}
  let s='';rows.forEach((r,j)=>{let X=(W-r.reduce((a,b)=>a+b[1],0))/2+6;for(const [i,w] of r){const Y=y+j*15;s+=kind=='line'?`<path d="M${X} ${Y-4}h18" stroke="#111" stroke-width="1.6" stroke-dasharray="${dash[i%4]}"/>${mark(i,X+9,Y-4)}`:`<rect x="${X+3}" y="${Y-9}" width="11" height="10" fill="${fills(id)[i%6]}" stroke="#111"/>`;s+=T(X+22,Y,names[i],{a:'start',f:10.5});X+=w}});return [s,rows.length*15]}
function svg(g,o={}){const W=340,id='c'+(++uid);let y=16,s='';const bl=o.blank;
  for(const l of wrap(g.t,W-(o.pad?84:24),12.5)){s+=T(W/2,y,l,{f:12.5,b:1});y+=15}
  const names=!bl&&g.n&&g.s.length>1?g.n:null;
  if(names){const [a,h]=legend(names,W,y+4,g.k,id);s+=a;y+=h+4}
  const max=Math.max(...g.s.flat()),n=g.x.length;
  if(g.k=='pie'){const v=g.s[0],tot=v.reduce((a,b)=>a+b,0),cx=88,R=60,cy=y+R+4;let a=-Math.PI/2;
    v.forEach((q,i)=>{const b=a+q/tot*2*Math.PI,L=b-a>Math.PI?1:0;s+=v.length==1?'':`<path d="M${cx} ${cy}L${cx+R*Math.cos(a)} ${cy+R*Math.sin(a)}A${R} ${R} 0 ${L} 1 ${cx+R*Math.cos(b)} ${cy+R*Math.sin(b)}Z" fill="${fills(id)[i%6]}" stroke="#111" stroke-width="1.2"/>`;a=b});
    let ly=cy-(n-1)*9.5;const ls=g.x.map(l=>wrap(l,118,11));const tl=ls.reduce((a,l)=>a+l.length*12.5+5,0);ly=Math.max(y+8,cy-tl/2+8);
    ls.forEach((l,i)=>{s+=`<rect x="168" y="${ly-9.5}" width="12" height="11" fill="${fills(id)[i%6]}" stroke="#111"/>`;l.forEach((z,j)=>s+=T(186,ly+j*12.5,z,{a:'start',f:11}));s+=T(W-10,ly,fmt(v[i])+(g.u.startsWith('%')?'%':''),{a:'end',f:11.5,b:1});ly+=l.length*12.5+5});
    return out(W,Math.max(cy+R+8,ly+2),defs(id)+s)}
  const horiz=g.k=='bar'&&!bl&&(g.x.some(l=>wrap(l,(W-50)/n-6,10.5).some(z=>wid(z,10.5)>(W-50)/n-4)||wrap(l,(W-50)/n-6,10.5).length>2)||g.s.length*n>12);
  if(horiz){const lw=112,m=nice(max),pw=W-lw-46;const bh=g.s.length>1?11:15;y+=4;s+=T(W-8,y+2,`(${g.u})`,{a:'end',f:10});y+=6;const y0=y;
    g.x.forEach((l,i)=>{const ls=wrap(l,lw-8,10.5),h=Math.max(bh*g.s.length,ls.length*12)+9,c=y+h/2;ls.forEach((z,j)=>s+=T(lw-5,c+3.8+(j-(ls.length-1)/2)*12,z,{a:'end',f:10.5}));
      g.s.forEach((v,k)=>{const Y=c-bh*g.s.length/2+k*bh,w=v[i]/m*pw;s+=`<rect x="${lw}" y="${Y+1}" width="${w}" height="${bh-2}" fill="${fills(id)[g.s.length>1?k:2]}" stroke="#111"/>`+T(lw+w+4,Y+bh/2+3.6,fmt(v[i]),{a:'start',f:10.5})});y+=h});
    s+=`<path d="M${lw} ${y0-2}V${y}" stroke="#111" stroke-width="1.4"/>`;return out(W,y+6,defs(id)+s)}
  // vertical axes
  const L=40,Rr=bl&&g.k=='line'?34:12,H=bl?170:104,m=nice(max),lo=Math.min(...g.s.flat()),top=y+(bl&&g.k=='bar'?22:bl?12:20),bot=top+H,ew=bl?12:Math.max(12,Math.min(34,Math.max(...[g.x[0],g.x[n-1]].map(l=>Math.max(...wrap(l,(W-L-Rr)/n-4,10).map(z=>wid(z,10)))))/2-2)),X=i=>g.k=='line'?L+ew+i*(W-L-Rr-2*ew)/Math.max(1,n-1):L+(i+.5)*(W-L-Rr)/n,mn=lo<0?-m/3:0,Y=v=>bot-(v-mn)/(m-mn)*H;
  s+=T(o.pad?36:6,top-(bl?6:14),`(${g.u})`,{a:'start',f:10});
  const ld=String(+(m/Math.pow(10,Math.floor(Math.log10(m)+1e-9))).toFixed(2)),st=m/({'1':5,'1.5':3,'2':4,'2.5':5,'3':3,'4':4,'5':5,'6':3,'8':4,'10':5}[ld]||4);for(let v=mn;v<=m+1e-9;v+=st){s+=`<path d="M${L} ${Y(v)}H${W-Rr}" stroke="${v?'#c4c4c4':'#111'}" stroke-width="${v?.8:1.4}"/>`+T(L-5,Y(v)+3.6,fmt(+v.toFixed(2)),{a:'end',f:10})}
  s+=`<path d="M${L} ${top-2}V${bot}" stroke="#111" stroke-width="1.4"/>`;let deep=0;
  g.x.forEach((l,i)=>{const w=(W-L-Rr)/n-3,ls=wrap(l,w,10);deep=Math.max(deep,ls.length);ls.forEach((z,j)=>s+=T(X(i),bot+13+j*11.5,z,{f:10}))});
  if(g.k=='line'){g.s.forEach((v,k)=>{s+=`<polyline points="${v.map((q,i)=>X(i)+','+Y(q)).join(' ')}" fill="none" stroke="#111" stroke-width="1.8" stroke-dasharray="${dash[k%4]}"/>`+v.map((q,i)=>mark(k,X(i),Y(q))).join('')});
    if(bl){const e=g.s.map((v,k)=>[k,Y(v[n-1])]).sort((a,b)=>a[1]-b[1]);for(let r=0;r<20;r++)for(let i=1;i<e.length;i++){const d=19-(e[i][1]-e[i-1][1]);if(d>0){e[i][1]+=d/2;e[i-1][1]-=d/2}}e.forEach(([k,yy])=>{s+=`<path d="M${X(n-1)+5} ${Y(g.s[k][n-1])}L${W-30} ${yy}" stroke="#111" stroke-width=".8"/>`+box(W-17,yy,bl[k])})}
    else if(g.s.length==1)g.s[0].forEach((q,i)=>s+=T(X(i),Y(q)-7,fmt(q),{f:10}))
    else if(n<=6){for(let i=0;i<n;i++){const put=[],pts=g.s.map(w=>Y(w[i]));[...g.s.keys()].sort((a,b)=>pts[a]-pts[b]).forEach((k,r)=>{const v=g.s[k][i];if(put.some(p=>p[1]==v))return;const u=pts[k]-7,d=pts[k]+14,bad=y=>y>bot-2||y<top-8||put.some(p=>Math.abs(p[0]-y)<9.5)||pts.some((q,j)=>j!=k&&q>y-11&&q<y+3);const y=[...(r==0?[u,d]:[d,u])].find(q=>!bad(q));if(y===undefined&&r)return;const yy=y===undefined?u:y;put.push([yy,v]);s+=T(X(i),yy,fmt(v),{f:9.5})})}}}
  else{const bw=Math.min(bl?17:26,(W-L-Rr)/n*.8/g.s.length);g.x.forEach((_,i)=>g.s.forEach((v,k)=>{const x=X(i)-bw*g.s.length/2+k*bw;s+=`<rect x="${x}" y="${Y(v[i])}" width="${bw}" height="${bot-Y(v[i])}" fill="${fills(id)[g.s.length>1?k:2]}" stroke="#111"/>`;if(!bl)s+=T(x+bw/2,Y(v[i])-4,fmt(v[i]),{f:9.5})}));
    if(bl){let q='';bl.forEach((b,k)=>{const x=60+k*70;q+=`<rect x="${x-26}" y="${y-2}" width="12" height="11" fill="${fills(id)[k]}" stroke="#111"/>`+box(x+2,y+4,b)});s+=`<g transform="translate(0,${bot+deep*11.5+14-y})">${q}</g>`;deep+=2.2}}
  return out(W,bot+deep*11.5+8,defs(id)+s)}
function out(W,H,s){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Math.round(H)}" font-family="Arial,Helvetica,sans-serif" role="img"><rect width="100%" height="100%" fill="#fff"/>${s}</svg>`}
root.Chart={svg};
})(typeof window!='undefined'?window:globalThis);
