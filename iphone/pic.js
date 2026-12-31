/* Exam-style monochrome picture engine. Works in the WebView and in node (for checking).
   Picture spec: tokens separated by spaces on a 200x150 canvas.
   token = name(args)@x,y*scale^rot~   (~ flip)   without @ : laid out evenly on the ground line. */
(function(root){
const K='#222',G1='#e6e6e6',G2='#bdbdbd',G3='#7d7d7d',D='#3a3a3a',W='#fff';
const st=(f=W,w=1.6)=>`fill="${f}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const R=(x,y,w,h,f,r=0,sw)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${st(f,sw)}/>`;
const C=(x,y,r,f,sw)=>`<circle cx="${x}" cy="${y}" r="${r}" ${st(f,sw)}/>`;
const L=(x1,y1,x2,y2,w=1.6)=>`<path d="M${x1} ${y1}L${x2} ${y2}" ${st('none',w)}/>`;
const P=(d,f='none',w)=>`<path d="${d}" ${st(f,w)}/>`;
const T=(x,y,s,z=12,o='')=>`<text x="${x}" y="${y}" font-size="${z}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" fill="${K}" ${o}>${String(s).replace(/_/g,' ')}</text>`;
const fillOf={white:W,light:G1,gray:G2,dark:G3,black:D};
let uid=0;
function pat(kind,base){ // returns [defs, fill]
  const id='p'+(uid++);
  const d={stripe:`<pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="${W}"/><rect width="7" height="3" fill="${G3}"/></pattern>`,
   vstripe:`<pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="${W}"/><rect width="3" height="7" fill="${G3}"/></pattern>`,
   dots:`<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${W}"/><circle cx="4" cy="4" r="1.9" fill="${D}"/></pattern>`,
   check:`<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${W}"/><path d="M0 2H8M2 0V8" stroke="${G3}" stroke-width="2.2"/></pattern>`}[kind];
  return d?['<defs>'+d+'</defs>',`url(#${id})`]:['',fillOf[kind]||W];
}
const O={};           // drawable objects, each drawn around (0,0) = bottom centre
function A(a){const o={_:[]};a.forEach(x=>{const i=x.indexOf(':');if(i>0)o[x.slice(0,i)]=x.slice(i+1);else{o[x]=1;o._.push(x)}});return o}
/* ---------- people: man woman boy girl oldman oldwoman ---------- */
function person(kind){return a=>{
  const o=A(a),kid=kind=='boy'||kind=='girl',fem=/woman|girl/.test(kind),old=/^old/.test(kind);
  const H=kid?72:100, hr=kid?11:11.5, legs=kid?24:40, tor=H-legs-hr*2; let s='',defs='';
  const pk=['stripe','vstripe','dots','check','white','light','gray','dark','black'].find(k=>o[k])||(fem?'light':'gray');
  const [df,sf]=pat(pk);defs+=df;
  const sit=o.sit, hip=sit?-(kid?22:28):-legs, sh=hip-tor, hy=sh-hr+1, bw=kid?9:(fem?10:12);
  const pants=o.pants=='white'?W:D, skirt=o.skirt||(fem&&!o.trousers&&!sit&&!o.run);
  if(o.long||(fem&&!o.short&&!o.bun&&!o.pony)) s+=P(`M${-hr-1.5} ${hy}q-1 ${hr*2} -1 ${hr*1.9}h${2*hr+5}q0 0 -1 ${-hr*1.9}z`,old?W:D);
  // legs
  if(o.run) s+=P(`M-3 ${hip}L-14 ${hip+legs*.55}L-26 ${hip+legs*.4}`,'none',7)+P(`M3 ${hip}L15 ${hip+legs*.45}L11 ${hip+legs}h7`,'none',7);
  else if(sit) s+=`<path d="M-4 ${hip-3}H17V-2h6M-4 ${hip+2}" fill="none" stroke="${K}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>`;
  else if(skirt) s+=P(`M-5 ${hip}V-2h-4M5 ${hip}V-2h4`,'none',4)+'';
  else s+=P(`M${-bw+2} ${hip}h${2*bw-4}l1 ${legs-3}h-8l-2 ${-legs+10}l-2 ${legs-10}h-8z`,pants);
  // torso
  if(o.coat) s+=P(`M${-bw} ${sh}h${2*bw}l5 ${tor+legs*.55}h${-2*bw-10}z`,G2)+L(0,sh,0,sh+tor+legs*.5);
  else { s+=P(`M${-bw} ${sh+3}q0 -3 4 -3h${2*bw-8}q4 0 4 3l-1 ${tor-1}h${-2*bw+2}z`,sf);
    if(skirt) s+=P(`M${-bw+1} ${hip-3}h${2*bw-2}l6 ${legs*.5}h${-2*bw-10}z`,G3); }
  if(o.tie) s+=P(`M-2 ${sh+1}h4l-1 4l2 13l-3 4l-3 -4l2 -13z`,D);
  if(o.apron) s+=P(`M${-bw+4} ${sh+8}h${2*bw-8}v10h3v${tor-8}h${-2*bw+2}v${-tor+8}h3z`,W);
  // arms
  const aw=kid?5:5.5,arm=(x1,y1,x2,y2,x3,y3)=>`<path d="M${x1} ${y1}L${x2} ${y2}L${x3} ${y3}" fill="none" stroke="${K}" stroke-width="${aw+2.6}" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x1} ${y1}L${x2} ${y2}L${x3} ${y3}" fill="none" stroke="${o.coat?G2:pk=='white'?W:fillOf[pk]||G1}" stroke-width="${aw}" stroke-linecap="round" stroke-linejoin="round"/>`+C(x3,y3,2.9,o.gloves?D:W,1.3);
  const ax=bw-1,ay=sh+5,u=kid?11:15; let hand=[ax+13,ay+u+3];
  if(o.wave) s+=arm(-ax,ay,-ax-5,ay+u,-ax-4,ay+2*u-2)+arm(ax,ay,ax+9,ay+3,ax+13,ay-u);
  else if(o.up) s+=arm(-ax,ay,-ax-7,ay-4,-ax-6,ay-u-10)+arm(ax,ay,ax+7,ay-4,ax+6,ay-u-10);
  else if(o.point) s+=arm(-ax,ay,-ax-5,ay+u,-ax-4,ay+2*u-2)+arm(ax,ay,ax+10,ay+1,ax+23,ay-1);
  else if(o.cross) s+=arm(-ax,ay,-ax-3,ay+u,5,ay+u-3)+arm(ax,ay,ax+3,ay+u,-5,ay+u);
  else if(o.phone) s+=arm(-ax,ay,-ax-5,ay+u,-ax-4,ay+2*u-2)+arm(ax,ay,ax+9,ay+u-3,hr+1,hy+4)+R(hr-1.5,hy-5,4,11,D,1);
  else if(o.hold||o.sit||o.both) {s+=arm(-ax,ay,-ax-3,ay+u,ax-1,ay+u+5)+arm(ax,ay,ax+4,ay+u,ax+13,ay+u+1);hand=[ax+15,ay+u+3]}
  else if(o.run) s+=arm(-ax,ay,-ax-10,ay+8,-ax-5,ay+18)+arm(ax,ay,ax+9,ay+9,ax+17,ay);
  else s+=arm(-ax,ay,-ax-4,ay+u,-ax-3,ay+2*u-1)+arm(ax,ay,ax+4,ay+u,ax+3,ay+2*u-1);
  // bags
  if(o.boots) s+=sit?P(`M10 -14h9v9h6v5h-15z`,G3):P(`M${-bw+1} -15h8v15h-12v-5h4zM${bw-1} -15h-8v15h12v-5h-4z`,G3);
  if(o.backpack) s+=P(`M${-bw+3} ${sh+1}q-3 8 -1 15M${bw-3} ${sh+1}q3 8 1 15`,'none',2.6)+P(`M${-bw-1} ${sh+4}h-5q-4 0 -4 5v13h9`,G3);
  if(o.bag) s+=P(`M${ax+3} ${ay+2*u}l-5 8h11z`,'none',1.4)+R(ax-5,ay+2*u+7,16,12,G3,2);
  if(o.shoulder) s+=L(-bw+2,sh+2,bw+2,hip-2,2)+R(bw-3,hip-5,13,10,G3,2);
  if(o.case) s+=L(ax+3,ay+2*u,ax+9,-26,2)+R(ax+3,-27,15,24,G2,2)+C(ax+6,-1.5,1.7,D)+C(ax+15,-1.5,1.7,D);
  // head
  s+=C(0,hy,hr,W);
  const hc=old?W:(o.blond?W:D);
  if(o.bald) s+=''; else if(fem) s+=P(`M${-hr} ${hy+2}q-1 ${-hr-5} ${hr} ${-hr-3}q${hr+1} -2 ${hr} ${hr+3}q-4 -7 -9 -8q-7 6 -13 8z`,hc);
  else s+=P(`M${-hr} ${hy-1}q0 ${-hr-2} ${hr} ${-hr-1}q${hr+1} -1 ${hr} ${hr+1}l-3 -4l-3 1l-3 -3l-4 3l-4 -2z`,hc);
  if(o.bun) s+=C(0,hy-hr-4,5,hc); if(o.pony) s+=P(`M${-hr} ${hy-4}q-10 3 -7 18q5 -3 8 -14z`,hc);
  if(o.curly) for(let i=0;i<7;i++){const t=Math.PI*(1+i/6);s+=C(Math.cos(t)*hr,hy+Math.sin(t)*hr,4,hc,1)}
  s+=`<circle cx="-4" cy="${hy+1}" r="1.3" fill="${K}"/><circle cx="4" cy="${hy+1}" r="1.3" fill="${K}"/>`;
  s+=o.sad?P(`M-3.5 ${hy+7}q3.5 -3.5 7 0`,'none',1.3):o.surprise?C(0,hy+6,2,W,1.2):P(`M-3.5 ${hy+5}q3.5 3.5 7 0`,'none',1.3);
  if(o.glasses) s+=C(-4.2,hy+1,3.4,'none',1.2)+C(4.2,hy+1,3.4,'none',1.2)+L(-1,hy+1,1,hy+1,1.2);
  if(o.sunglasses) s+=R(-8,hy-2,7,5,D,2)+R(1,hy-2,7,5,D,2)+L(-1,hy,1,hy);
  if(o.beard) s+=P(`M${-hr+1} ${hy+3}q1 ${hr+4} ${hr-1} ${hr+3}q${hr-2} 1 ${hr-1} ${-hr-3}q-5 3 -${hr-1} 0q-5 3 -${hr-1} 0z`,old?W:D);
  if(o.mustache) s+=P(`M-6 ${hy+5}q3 -3 6 -1q3 -2 6 1q-3 2 -6 0q-3 2 -6 0z`,D,1);
  if(o.mask) s+=P(`M-8 ${hy+3}h16v5q-8 6 -16 0z`,W,1.3);
  if(o.hat) s+=P(`M${-hr-6} ${hy-6}h${2*hr+12}M${-hr+1} ${hy-6}q0 -13 5 -13h${2*hr-12}q5 0 5 13z`,G2);
  if(o.cap) s+=P(`M${-hr} ${hy-5}q0 -11 ${hr} -11q${hr} 0 ${hr} 11h9v2h${-2*hr-9}z`,G3);
  if(o.knit) s+=P(`M${-hr-1} ${hy-4}q0 -13 ${hr+1} -13q${hr+1} 0 ${hr+1} 13z`,G2)+C(0,hy-hr-7,3,W)+R(-hr-2,hy-7,2*hr+4,4,W,1);
  if(o.helmet) s+=P(`M${-hr-2} ${hy-3}q0 -14 ${hr+2} -14q${hr+2} 0 ${hr+2} 14z`,W)+P(`M-6 ${hy-4}q0 -7 2 -12M6 ${hy-4}q0 -7 -2 -12`);
  if(o.ribbon) s+=P(`M-3 ${hy-hr-2}l-7 -4v8zl7 4v-8z`,G3,1.2);
  if(o.crown) s+=P(`M-8 ${hy-9}v-10l4 5l4 -6l4 6l4 -5v10z`,W);
  if(o.scarf){const [d2,f2]=pat(o.scarf==1?'stripe':o.scarf);defs+=d2;s+=P(`M-9 ${sh-1}q9 5 18 0v6q-9 5 -18 0z`,f2)+P(`M2 ${sh+5}h7v17h-7z`,f2)}
  if(o.headphones) s+=P(`M${-hr-1} ${hy}q0 -15 ${hr+1} -15q${hr+1} 0 ${hr+1} 15`,'none',2.6)+R(-hr-4,hy-3,5,9,D,2)+R(hr-1,hy-3,5,9,D,2);
  if(o.hold&&o.hold!=1) s+=put(o.hold,hand[0]+4,hand[1]+9,+(o.hs||.55));
  if(o.left) s+=put(o.left,-ax-13,ay+2*u+10,.5);
  return defs+s;
}}
['man','woman','boy','girl','oldman','oldwoman'].forEach(k=>O[k]=person(k));
/* ---------- objects ---------- */
O.table=a=>{const w=+(A(a).w||90),h=+(A(a).h||42);return R(-w/2,-h,w,6,G2)+L(-w/2+6,-h+6,-w/2+6,0,3)+L(w/2-6,-h+6,w/2-6,0,3)};
O.roundtable=a=>`<ellipse cx="0" cy="-38" rx="34" ry="7" ${st(G2)}/>`+L(0,-31,0,-3,4)+P('M-14 0q14 -8 28 0','none',3);
O.desk=a=>R(-50,-44,100,6,G2)+R(14,-38,32,36,G1)+L(14,-20,46,-20)+C(30,-29,1.5,D)+C(30,-11,1.5,D)+L(-45,-38,-45,0,3);
O.chair=a=>R(-12,-24,24,5,G2)+L(-10,-19,-10,0,3)+L(10,-19,10,0,3)+P('M-12 -24V-52h4v28',G1);
O.bench=a=>R(-40,-24,80,5,G2)+R(-40,-44,80,5,G2)+R(-40,-36,80,5,G2)+L(-32,-19,-32,0,4)+L(32,-19,32,0,4)+L(-32,-44,-32,-24)+L(32,-44,32,-24);
O.sofa=a=>{const o=A(a),w=o._.includes('single')?26:50;return R(-w+4,-46,2*w-8,28,G1,6)+R(-w,-32,10,30,G2,5)+R(w-10,-32,10,30,G2,5)+R(-w+10,-24,2*w-20,14,W,3)+(w>30?L(0,-24,0,-10):'')+R(-w+10,-10,2*w-20,7,G2)};
O.bed=a=>R(-52,-18,104,12,G1)+R(-54,-44,6,42,G2)+R(48,-28,6,26,G2)+R(-46,-27,24,10,W,4)+P('M-20 -20H48V-8H-20z',G2);
O.shelf=a=>{const o=A(a),n=+(o.n||3),w=+(o.w||80),h=+(o.h||90);let s=R(-w/2,-h,w,h,W);for(let i=1;i<n;i++)s+=R(-w/2,-h+i*h/n-2,w,4,G2);return s+R(-w/2,-h,w,3,G2)+R(-w/2,-3,w,3,G2)};
O.books=a=>{const n=+(a[0]||5);let s='';for(let i=0;i<n;i++)s+=R(-n*3.5+i*7,-(18+(i*5)%7),7,18+(i*5)%7,[G2,W,G3,G1][i%4]);return s};
O.stack=a=>{const n=+(a[0]||4);let s='';for(let i=0;i<n;i++)s+=R(-14+(i%2)*2,-(i+1)*6,28,6,[G2,W,G3,G1][i%4]);return s};
O.window=a=>{const o=A(a);return R(-24,-60,48,48,o.dark?D:W)+(o.open?P('M-24 -60l-12 5v48l12 5zM24 -60l12 5v48l-12 5z',G1):L(0,-60,0,-12)+L(-24,-36,24,-36))+(o.curtain?P('M-28 -64h18q2 30 -14 54h-4zM28 -64h-18q-2 30 14 54h4z',G2):'')};
O.door=a=>A(a).open?P('M-16 0V-70h32V0z',D)+P('M-16 0V-70l-16 7V6z',G1)+C(-27,-28,1.8,D):R(-16,-70,32,70,G1)+C(10,-34,2,D);
O.box=a=>{const o=A(a),w=+(o.w||34),h=+(o.h||26);const [d,f]=pat(o._.find(k=>/stripe|dots|check|gray|white|dark/.test(k))||'light');return d+(o.open?P(`M${-w/2} ${-h}l-9 -7h${w*.55}l8 7M${w/2} ${-h}l9 -7h${-w*.55}l-8 7`,W):'')+R(-w/2,-h,w,h,f)+(o.ribbon?R(-2.5,-h,5,h,W)+P(`M0 ${-h}q-12 -12 -12 -2q0 4 12 2q12 2 12 -2q0 -10 -12 2`,W):'')+(o.t?T(0,-h/2+4,o.t,10):'')+(o.heart?P(`M0 ${-h/2+7}q-11 -8 -6 -12q4 -3 6 2q2 -5 6 -2q5 4 -6 12z`,D):'')+(o.star?T(0,-h/2+6,'★',17):'')};
O.gift=a=>O.box(a.concat('ribbon'));
O.basket=a=>P('M-20 -20h40l-5 20h-30z',G1)+P('M-20 -13h39M-18 -7h36M-10 -20l2 20M0 -20v20M10 -20l-2 20')+P('M-16 -20q16 -28 32 0');
O.cup=a=>{const o=A(a);const [d,f]=pat(o._.find(k=>/stripe|dots|check|gray|white|dark/.test(k))||'white');const h=o.tall?34:22;return d+(o.nohandle?'':P(`M12 ${-h+4}q12 0 10 8q-1 6 -10 5`,'none',3))+P(`M-13 ${-h}h26l-2 ${h}h-22z`,f)+(o.heart?P(`M0 ${-h/2+7}q-9 -7 -5 -10q3 -2 5 2q2 -4 5 -2q4 3 -5 10z`,D):'')+(o.star?T(0,-h/2+6,'★',14):'')+(o.lid?R(-15,-h-5,30,5,G2,2):'')+(o.steam?P(`M-5 ${-h-4}q-4 -5 0 -9q4 -4 0 -9M5 ${-h-4}q-4 -5 0 -9q4 -4 0 -9`):'')+(o.straw?L(3,-h,9,-h-16,2.5):'')+(o.spoon?L(6,-h,14,-h-12,2.5):'')};
O.glass=a=>{const f=A(a);const l=f.full?-26:f.half?-15:f.low?-7:0;return P('M-10 -30h20l-2 30h-16z',W)+(l?P(`M${-9.6+(30+l)/15} ${l}h${19.2-2*(30+l)/15}L8 0h-16z`,G2):'')+(f.ice?R(-6,l+2,6,6,W)+R(1,l+4,6,6,W):'')+(f.straw?L(2,-4,10,-42,2.5):'')+(f.lemon?C(10,-30,6,G1)+P('M4 -30h12M10 -36v12'):'')};
O.bottle=a=>{const o=A(a);const h=o.small?30:44;return P(`M-5 ${-h}h10v7q6 3 6 9v${h-16}h-22v${-h+16}q0 -6 6 -9z`,o.dark?G3:o.gray?G2:W)+R(-5,-h-4,10,5,D,1)+(o.label||o.t||o.star||o.flower?R(-11,-h/2-4,22,15,W)+(o.t?T(0,-h/2+7,o.t,8):o.star?T(0,-h/2+8,'★',12):o.flower?T(0,-h/2+8,'✿',13):''):'')};
O.plate=a=>`<ellipse cx="0" cy="-5" rx="28" ry="7" ${st(W)}/><ellipse cx="0" cy="-6" rx="18" ry="4" ${st('none',1)}/>`;
O.bowl=a=>P('M-20 -18h40q-2 16 -12 16h-16q-10 0 -12 -16z',G1)+R(-8,-3,16,3,G2);
O.pot=a=>R(-22,-26,44,24,G2,3)+R(-24,-30,48,4,G3)+C(0,-32,3,D)+L(-22,-18,-30,-18,4)+L(22,-18,30,-18,4);
O.vase=a=>{const o=A(a);const n=+(o.n||3);let s='';for(let i=0;i<n;i++){const x=(i-(n-1)/2)*11;s+=L(0,-24,x,-46,1.4)+C(x,-48,5,o.dark?G3:W)+C(x,-48,1.6,D)}const b=o.square?R(-11,-28,22,28,G1):o.round?C(0,-14,14,G1)+R(-6,-31,12,5,G1):P('M-7 -30h14q-3 8 4 16q3 10 -5 14h-12q-8 -4 -5 -14q7 -8 4 -16z',G1);return s+b};
O.plant=a=>{const o=A(a),h=o.tall?70:o.small?26:44;return P(`M0 -18V${-h}M0 ${-h*.6}q-16 -4 -18 -16q14 0 18 12q4 -14 18 -14q-2 14 -18 18M0 ${-h}q-12 -4 -12 -14q10 2 12 10q2 -10 12 -10q0 12 -12 14`,G2)+P('M-13 -20h26l-4 20h-18z',W)+R(-15,-23,30,5,W)};
O.clock=a=>{const t=(a[0]||'3:00').split(':'),h=+t[0],m=+t[1],o=A(a.slice(1));const n=(d,r,w)=>L(0,-26,Math.sin(d)*r,-26-Math.cos(d)*r,w);let s=(o.square?R(-26,-52,52,52,W,3):C(0,-26,26,W,2));for(let i=0;i<12;i++){const d=i*Math.PI/6;s+=L(Math.sin(d)*21,-26-Math.cos(d)*21,Math.sin(d)*23.5,-26-Math.cos(d)*23.5,i%3?1:2.4)}return s+n((h%12+m/60)*Math.PI/6,12,3.2)+n(m*Math.PI/30,19,2)+C(0,-26,1.8,D)};
O.digital=a=>R(-30,-28,60,28,D,4)+R(-25,-23,50,18,W)+T(0,-9,a[0],14,'font-weight="bold"');
O.calendar=a=>{const o=A(a),first=+(o.first||0),days=+(o.days||30),mk=(o.mark||'').split('+').map(Number),x=(o.x||'').split('+').map(Number);let s=R(-60,-104,120,104,W)+R(-60,-104,120,16,G2)+T(0,-92,o.m||'May',11,'font-weight="bold"');'SMTWTFS'.split('').forEach((c,i)=>s+=T(-50+i*16.6,-78,c,8));for(let d=1;d<=days;d++){const k=d+first-1,cx=-50+(k%7)*16.6,cy=-64+Math.floor(k/7)*12;if(mk.includes(d))s+=C(cx,cy-3,6.5,G1);if(x.includes(d))s+=P(`M${cx-5} ${cy-8}l10 10m0 -10l-10 10`);s+=T(cx,cy,d,8)}return s};
O.sign=a=>{const o=A(a.slice(1)),t=a[0]||'',w=Math.max(30,t.length*7+10);return (o.nopost?'':L(0,-30,0,0,3))+R(-w/2,-52,w,22,W,2)+T(0,-37,t,11,'font-weight="bold"')};
O.tag=a=>{const t=a[0],w=t.length*8+10;return R(-w/2,-17,w,17,W,1)+T(0,-4,t,12)};
O.text=a=>T(0,0,a[0],+(a[1]||12));
O.arrow=a=>P('M-22 -5h28v-7l16 12l-16 12v-7h-28z',G2);
O.line=a=>L(-(+a[0]||100),0,+a[0]||100,0,1.4);
O.ground=a=>L(-98,0,98,0,1.4);
O.floor=a=>P('M-100 0H100V40H-100z',G1);
O.water=a=>P('M-100 0q8 -5 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0V60H-100z',G1);
O.hill=a=>P('M-100 0Q-30 -60 100 -6V40H-100z',G1);
O.road=a=>P('M-100 -20H100V20H-100z',G2)+`<path d="M-95 0H100" stroke="#fff" stroke-width="3" stroke-dasharray="14 10"/>`;
O.tree=a=>{const o=A(a);return R(-4,-46,8,46,G3)+(o.bare?P('M0 -26V-70M0 -40L-18 -62M0 -46L16 -68M-9 -51l-10 -2M8 -57l11 -1','none',2.6):P('M0 -78q-16 0 -16 13q-13 3 -10 17q2 12 14 10q12 8 24 0q12 2 14 -10q3 -14 -10 -17q0 -13 -16 -13z',G1)+(o.fruit?C(-9,-50,3,D)+C(6,-60,3,D)+C(12,-44,3,D)+C(-2,-40,3,D):''))+(o.leaves?P('M-24 -4l5 -3l1 5zM-14 -1l5 -4l2 5zM14 -2l5 -4l2 5zM24 -5l5 -1l-1 5z',G2,1):'')};
O.pine=a=>P('M0 -82l18 26h-9l14 22h-9l12 20h-52l12 -20h-9l14 -22h-9z',G2)+R(-4,-14,8,14,G3)+(A(a).lights?C(-6,-40,2.4,W)+C(7,-52,2.4,W)+C(8,-26,2.4,W)+C(-10,-22,2.4,W):'')+(A(a).star?T(0,-78,'★',16):'');
O.house=a=>{const o=A(a),two=o.two,h=two?56:34;return R(-30,-h,60,h,W)+(o.flat?R(-34,-h-6,68,6,G2):P(`M-37 ${-h}L0 ${-h-26}L37 ${-h}z`,G2))+(o.chimney?R(14,-h-26,8,16,G3):'')+R(-6,-20,12,20,G3)+(o.round?C(-18,-h+14,6,G1)+C(18,-h+14,6,G1):R(-24,-h+8,12,11,G1)+R(12,-h+8,12,11,G1))+(two?R(-24,-22,12,11,G1)+R(12,-22,12,11,G1):'')+(o.fence?P('M-60 0v-14M-52 0v-14M-44 0v-14M-64 -9h26M60 0v-14M52 0v-14M44 0v-14M64 -9h-26'):'')};
O.building=a=>{const o=A(a),n=+(o.n||5),w=+(o.w||44);let s=R(-w/2,-n*15-4,w,n*15+4,o.dark?G3:o.white?W:G1);for(let i=0;i<n;i++)for(let j=0;j<3;j++)if(!(i==0&&j==1))s+=R(-w/2+5+j*(w-10)/3,-i*15-13,(w-10)/3-3,8,W,0,1);return s+R(-5,-13,10,13,D)+(o.t?R(-w/2+2,-n*15-18,w-4,14,W)+T(0,-n*15-7,o.t,9):'')};
O.tshirt=a=>{const o=A(a);const [d,f]=pat(o._.find(k=>/^(stripe|vstripe|dots|check|gray|white|dark|black|light)$/.test(k))||'white');const body=o.long?'M-12 -58q12 8 24 0l14 6l10 40l-10 3l-8 -28V0h-36V-37l-8 28l-10 -3l10 -40z':o.sleeveless?'M-12 -58q12 14 24 0l5 0q-2 14 3 20V0h-40V-38q5 -6 3 -20z':'M-12 -58q12 8 24 0l22 10l-6 16l-10 -4V0h-36V-36l-10 4l-6 -16z';return d+P(body,f)+(o.pocket?R(5,-36,9,10,W):'')+(o.collar?P('M-12 -58l6 10l6 -6l6 6l6 -10q-12 8 -24 0z',W):'')+(o.buttons?L(0,-53,0,0)+C(3,-40,1,D)+C(3,-28,1,D)+C(3,-16,1,D):'')+(o.hood?P('M-13 -58q13 -16 26 0q-4 10 -13 12q-9 -2 -13 -12z',G2):'')+(o.star?T(0,-20,'★',22):'')+(o.heart?P('M0 -14q-15 -11 -8 -17q5 -3 8 3q3 -6 8 -3q7 6 -8 17z',D):'')+(o.t?T(0,-22,o.t,13,'font-weight="bold"'):'')};
O.bag=a=>{const o=A(a);const [d,f]=pat(o._.find(k=>/^(stripe|vstripe|dots|check|gray|white|dark|light)$/.test(k))||'light');const body=o.round?`<ellipse cx="0" cy="-20" rx="25" ry="20" ${st(f)}/>`:o.backpack?P('M-18 -40q0 -12 18 -12q18 0 18 12V-2h-36z',f)+R(-12,-22,24,16,W,2)+P('M-6 -52q6 -10 12 0'):R(-24,-36,48,36,f,3);return d+(o.backpack?'':o.longstrap?P('M-22 -34Q0 -92 22 -34','none',2):P('M-12 -36q0 -18 12 -18q12 0 12 18','none',2.4))+body+(o.pocket?R(-10,-20,20,14,W,2):'')+(o.star?T(0,-12,'★',18):'')+(o.flower?T(0,-12,'✿',20):'')+(o.zip?P('M-20 -28H20','none',2.6):'')};
O.umb=a=>{const o=A(a);const [d,f]=pat(o._.find(k=>/^(stripe|vstripe|dots|check|gray|white|dark)$/.test(k))||'white');return d+(o.closed?P('M0 -62L-7 -20q7 5 14 0z',f)+P('M0 -66v52M0 -16v12q0 6 7 5','none',2.4):P('M0 -40V-6q0 6 7 5','none',2.4)+P('M-34 -34Q-30 -64 0 -64Q30 -64 34 -34q-6 -6 -11 0q-6 -6 -12 0q-5 -6 -11 0q-6 -6 -11 0q-6 -6 -12 0q-5 -6 -11 0z',f)+L(0,-68,0,-64))};
O.hatobj=a=>{const o=A(a);const [d,f]=pat(o._.find(k=>/^(stripe|dots|check|gray|white|dark)$/.test(k))||'white');return d+(o.cap?P('M-20 -8q0 -24 20 -24q20 0 20 24h16v4h-56z',f)+(o.t?T(0,-13,o.t,12,'font-weight="bold"'):''):P('M-20 -8q0 -26 8 -26h24q8 0 8 26',f)+`<ellipse cx="0" cy="-7" rx="36" ry="6" ${st(f)}/>`+(o.band?R(-20,-15,40,6,D):'')+(o.flower?C(14,-15,6,W)+C(14,-15,2,D):'')+(o.ribbon?R(-20,-15,40,6,G3)+P('M18 -12l12 -7v13z',G3):''))};
O.cake=a=>{const o=A(a),n=+(o.candles||0),r=o.square;let s=R(-28,-24,56,22,o.dark?G3:W,r?0:4)+P('M-28 -18q5 6 9 0q5 6 9 0q5 6 10 0q5 6 9 0q5 6 9 0q5 6 10 0',W)+`<path d="M-34 -1H34" stroke="${K}" stroke-width="3"/>`;if(o.two)s+=R(-18,-42,36,18,o.dark?G3:W,3);const y=o.two?-42:-24;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*Math.min(9,44/Math.max(1,n));s+=R(x-1.3,y-11,2.6,11,G2,0,1)+P(`M${x} ${y-18}q3 4 0 6q-3 -2 0 -6z`,W,1)}if(o.berries)for(let i=0;i<4;i++)s+=C(-15+i*10,y-3,4,G3);if(o.t)s+=T(0,-6,o.t,9);return s};
O.bus=a=>{const o=A(a);return R(-54,-50,108,42,W,6)+R(-48,-44,18,15,G1)+R(-26,-44,18,15,G1)+R(-4,-44,18,15,G1)+R(20,-44,14,36,o.open?D:G2)+R(38,-44,14,18,G1)+R(-54,-24,72,5,G3,0,1)+C(-30,-7,8,D)+C(-30,-7,3,W)+C(42,-7,8,D)+C(42,-7,3,W)+(o.t?R(-22,-60,44,11,W)+T(0,-51,o.t,9):'')};
O.phoneobj=a=>{const o=A(a);let s=R(-22,-82,44,82,D,6)+R(-18,-74,36,64,W)+C(0,-5,2.6,W);const row=(y,n)=>{for(let i=0;i<n;i++)s+=R(-15+(i%4)*8,y+Math.floor(i/4)*8,6,6,G2,1.5,.8)};if(o.top)row(-70,+o.top);if(o.bottom)row(-20-(Math.ceil(o.bottom/4)-1)*8,+o.bottom);if(o.t)s+=T(0,-38,o.t,11);if(o.e)s+=put(o.e,0,-24,.5);return s};
O.tv=a=>{const o=A(a);return R(-44,-60,88,52,D,3)+R(-39,-55,78,42,W)+L(-16,-2,16,-2,4)+L(0,-8,0,-2,4)+(o.e?put(o.e,0,-18,.55):'')+(o.t?T(0,-30,o.t,12):'')};
O.laptop=a=>{const o=A(a);return P('M-24 -36h48v28h-48z',W)+P('M-24 -8h48l8 8h-64z',G2)+(o.t?T(0,-18,o.t,9):o.e?put(o.e,0,-10,.35):R(-20,-32,40,20,G1,0,1))};
O.frame=a=>{const o=A(a);return R(-26,-44,52,40,G2)+R(-21,-39,42,30,W)+(o.e?put(o.e,0,-11,.42):'')};
O.lamp=a=>{const o=A(a);return o.floor?L(0,-84,0,-3,2.5)+P('M-12 0h24l-4 -4h-16z',G3)+P('M-10 -100h20l8 20h-36z',W):o.hang?L(0,-60,0,-24,1.4)+P('M-7 -24h14l9 18h-32z',G1):P('M-9 0h18l-3 -4h-12z',G3)+L(0,-4,0,-22,3)+P('M-8 -40h16l7 18h-30z',W)};
O.rug=a=>`<ellipse cx="0" cy="-4" rx="${a[0]||44}" ry="8" ${st(G1)}/>`;
O.sunpic=a=>{let s=C(0,-14,8,W);for(let i=0;i<8;i++){const t=i*Math.PI/4;s+=L(Math.cos(t)*11,-14+Math.sin(t)*11,Math.cos(t)*16,-14+Math.sin(t)*16)}return s};
O.cloudpic=a=>P('M-20 -6q-8 -1 -6 -9q2 -6 9 -5q4 -10 15 -7q9 -3 12 6q9 0 9 8q0 7 -8 7z',A(a).dark?G2:W);
O.rainpic=a=>O.cloudpic(['dark'])+P('M-15 0l-3 9M-5 0l-3 9M5 0l-3 9M15 0l-3 9');
O.snowpic=a=>O.cloudpic([])+C(-13,3,1.8,W)+C(-3,7,1.8,W)+C(7,3,1.8,W)+C(15,8,1.8,W);
O.fence=a=>{let s='';const n=+(a[0]||8);for(let i=0;i<n;i++)s+=P(`M${-n*6+i*12} 0v-22l4 -5l4 5v22z`,W);return R(-n*6-2,-17,n*12+2,4,W)+s};
O.bar=a=>{const v=a.map(Number),m=Math.max(...v);let s=L(-40,0,40,0,2)+L(-40,0,-40,-60,2);v.forEach((x,i)=>s+=R(-32+i*70/v.length,-x/m*54,50/v.length,x/m*54,[G2,W,G3,G1][i%4]));return s};
O.map=a=>'';
O.wall=a=>R(-90,-110,180,110,W);
O.stairs=a=>P('M-40 0V-12h16V-24h16V-36h16V-48h16V-60h16V0z',G1);
O.bridge=a=>P('M-60 0V-14Q0 -50 60 -14V0h-14Q0 -34 -46 0z',G1)+P('M-60 -22Q0 -58 60 -22M-40 -32v10M-20 -39v10M0 -41v10M20 -39v10M40 -32v10');
O.counter=a=>R(-44,-36,88,36,G1)+R(-48,-41,96,6,G2)+(a[0]?T(0,-14,a[0],12,'font-weight="bold"'):'');
O.shop=a=>{const t=a[0]||'SHOP';return R(-34,-50,68,50,W)+P('M-38 -50h76v8q-6 6 -13 0q-6 6 -12 0q-7 6 -13 0q-6 6 -13 0q-6 6 -12 0q-7 6 -13 0z',G2)+R(-34,-66,68,16,W)+T(0,-54,t,10,'font-weight="bold"')+R(-28,-32,26,20,G1)+R(8,-32,18,32,G3)};
O.fish=a=>P('M-14 0q12 -12 26 0q-14 12 -26 0zM-14 0l-9 -7v14z',a.includes('dark')?G3:G1)+(a.includes('stripe')?P('M-7 -5v10M-2 -6.5v13M3 -5.5v11','none',1.8):'')+`<circle cx="6" cy="-1" r="1.4" fill="${K}"/>`;
O.balance=a=>{const o=A(a),t=+(o.t||0)*13;return P('M-16 0h32l-8 -6h-16z',G2)+L(0,-6,0,-70,3)+L(-48,-66+t,48,-66-t,3)+C(0,-70,4,D)+[[-48,t,o.l],[48,-t,o.r]].map(([x,d,k])=>P(`M${x} ${-66+d}l-16 32h32z`,'none',1.2)+P(`M${x-19} ${-34+d}h38q-6 9 -19 9q-13 0 -19 -9z`,G1)+(k?put(k,x,-34+d,.6):'')).join('')};
const pie=(n)=>a=>{const k=+a[0];let s='<ellipse cx="0" cy="-32" rx="40" ry="40" '+st(W)+'/>';for(let i=0;i<k;i++){const t=i*2*Math.PI/n-Math.PI/2,u=t+2*Math.PI/n;s+=P(`M0 -32L${Math.cos(t)*33} ${-32+Math.sin(t)*33}A33 33 0 0 1 ${Math.cos(u)*33} ${-32+Math.sin(u)*33}z`,G2)}return s};
O.pie8=pie(8);O.pie4=pie(4);O.pie6=pie(6);
O.cutlery=a=>a[0]=='f'?L(0,0,0,-24,3)+P('M-6 -44v12q0 8 6 8q6 0 6 -8v-12M0 -44v20','none',2):a[0]=='k'?L(0,0,0,-20,3.4)+P('M-3 -20V-46q8 6 7 26z',G1):L(0,0,0,-24,3)+`<ellipse cx="0" cy="-34" rx="7" ry="11" ${st(G1)}/>`;
O.silver=a=>{let s='',f=+a[0],k=+a[1],n=f+k;for(let i=0;i<n;i++)s+=`<g transform="translate(${(i-(n-1)/2)*18},0)">${O.cutlery([i<f?'f':'k'])}</g>`;return s};
O.num=a=>C(0,0,8,W,1.4)+T(0,4,a[0],11,'font-weight="bold"');
O.lab=a=>R(-a[0].length*3.1-4,-13,a[0].length*6.2+8,15,W,2,1)+T(0,-2,a[0],10);
O.room=a=>R(-95,-140,190,140,W);
O.donut=a=>{let t=-Math.PI/2,s='',tot=0;const v=a.map(x=>x.split(':'));v.forEach(x=>tot+=+x[0]);v.forEach((x,i)=>{const u=t+x[0]/tot*2*Math.PI,m=(t+u)/2,c=Math.cos,n=Math.sin;s+=P(`M0 -40L${c(t)*40} ${-40+n(t)*40}A40 40 0 ${x[0]/tot>.5?1:0} 1 ${c(u)*40} ${-40+n(u)*40}z`,[G2,W,G1,'#ddd'][i%4])+T(c(m)*24,-36+n(m)*24,x[1],10);t=u});return s};
O.boat=a=>P('M-46 -14h92l-14 18h-64z',G2);
O.cage=a=>{let s=P('M-26 0V-40q0 -26 26 -26q26 0 26 26V0z',W)+C(0,-70,4,'none');const q=A(a);for(let i=-18;i<=18;i+=9)if(!(q.open&&i>0))s+=L(i,0,i,-60+Math.abs(i)*.45);return s+(q.open?P('M8 -4h22v-36h-22z',W):'')+R(-28,-4,56,5,G2)};
O.ladder=a=>{let s=L(-9,0,-9,-90,3)+L(9,0,9,-90,3);for(let y=-10;y>-88;y-=13)s+=L(-9,y,9,y,2.4);return s};
O.cycle=a=>'';
O.pool=a=>R(-80,-40,160,40,G1,8)+P('M-60 -28q8 -5 16 0t16 0M10 -14q8 -5 16 0t16 0');
O.stage=a=>R(-90,-14,180,14,G2)+P('M-90 -130h20q8 60 -12 112h-8zM90 -130h-20q-8 60 12 112h8z',G3);
O.board=a=>R(-55,-90,110,56,G3,2)+R(-50,-85,100,46,D)+`<text x="0" y="-56" font-size="14" text-anchor="middle" fill="#fff" font-family="Helvetica,Arial">${(a[0]||'').replace(/_/g,' ')}</text>`;
O.circle=a=>C(0,-(+a[0]||20),+a[0]||20,a[1]?pat(a[1])[1]:W);
O.rect=a=>R(-(+a[0])/2,-a[1],+a[0],+a[1],fillOf[a[2]]||W,+(a[3]||0));
O.watch=a=>{const o=A(a);const b=o.band=='dark'?G3:o.band=='gray'?G2:W,f=o.face=='dark'?G3:o.face=='gray'?G2:W;return R(-10,-90,20,90,b,3)+(o.square?R(-21,-66,42,42,f,3):C(0,-45,23,f))+(o.digital?T(0,-41,'10:08',13,'font-weight="bold"'):L(0,-45,0,-60,2)+L(0,-45,9,-39,2.6))};
O.dogx=a=>dogcat(A(a),1);O.catx=a=>dogcat(A(a),0);
function dogcat(o,dog){const [d,f]=pat(o._.find(k=>/^(stripe|vstripe|dots|gray|white|dark|black|light)$/.test(k))||'white');const tail=o.shorttail?'M-24 -24q-7 -3 -6 -8':'M-24 -22q-18 -4 -14 -26';
 return d+`<path d="${tail}" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="${tail}" fill="none" stroke="${o.black?D:o.dark?G3:o.gray?G2:W}" stroke-width="5" stroke-linecap="round"/>`+(o.whitetip?C(-38,-47,3.4,W):o.blacktip?C(-38,-47,3.4,D):'')+(o.sit?P('M-26 0q-4 -34 22 -36h14V0z',f):P('M-26 -30h40q6 0 6 8V0h-7V-12h-26V0h-8V-14q-6 -2 -5 -16z',f))+C(18,-38,13,f)+(dog?(o.earsup?P('M9 -47l-2 -13l9 8zM21 -51l7 -9l3 12z',f):P('M8 -48q-9 2 -7 18q7 0 9 -10zM27 -48q9 2 7 18q-7 0 -9 -10z',G3)):P('M7 -45l-1 -13l10 7zM20 -51l9 -7l1 13z',f))+`<circle cx="14" cy="-39" r="1.6" fill="${o.black?W:K}"/><circle cx="23" cy="-39" r="1.6" fill="${o.black?W:K}"/>`+P('M16.5 -34h4l-2 2.4z',D,1)+(dog?'':P('M10 -33l-9 -2M10 -31l-9 2M27 -33l9 -2M27 -31l9 2','none',1))+(o.collar?R(8,-27,19,4,D,1):'')+(o.ribbon?P('M18 -24l-8 -4v8zl8 4v-8z',D):'')+(o.hat?P('M10 -50h16l-8 -16z',G2):'')}
/* ---------- emoji (OpenMoji, shown in grayscale) ---------- */
function emoji(n){const e=(root.OM||{})[n];if(!e)throw new Error('unknown picture: '+n);return `<g transform="translate(-36,-64)" style="filter:grayscale(1) contrast(.95)">${e}</g>`}
const names=()=>Object.keys(O);
function parse(tok){const m=/^([A-Za-z][\w-]*)(?:\(((?:[^()]|\([^()]*\))*)\))?(?:@(-?[\d.]+),(-?[\d.]+))?(?:\*([\d.]+))?(?:\^(-?[\d.]+))?(~)?$/.exec(tok);if(!m)throw new Error('bad token '+tok);return{n:m[1],a:m[2]?split(m[2],','):[],x:m[3],y:m[4],s:m[5],r:m[6],f:m[7]}}
function split(s,c){const o=[];let d=0,b='';for(const ch of s){if(ch=='(')d++;if(ch==')')d--;if(ch==c&&!d){if(b)o.push(b);b=''}else b+=ch}if(b)o.push(b);return o}
function put(tok,x,y,s,r,f){const t=typeof tok=='string'?parse(tok):tok;const g=O[t.n]?O[t.n](t.a):emoji(t.n);const k=(s||1)*(+(t.s||1));return `<g transform="translate(${x},${y}) scale(${(t.f||f)?-k:k},${k})${(t.r||r)?` rotate(${t.r||r})`:''}">${g}</g>`}
const BG=/^(ground|floor|water|hill|road|wall)$/;
function inner(spec){const toks=split(spec.trim(),' ').map(parse);for(const t of toks){if(t.x===undefined)continue;if(t.n=='num'){t.x=Math.max(10,Math.min(190,+t.x));t.y=Math.max(10,Math.min(140,+t.y))}else if(t.n=='lab'){const w=t.a[0].length*3.1+6;t.x=Math.max(w,Math.min(200-w,+t.x));t.y=Math.max(15,Math.min(147,+t.y))}}const free=toks.filter(t=>t.x===undefined&&!BG.test(t.n));let i=0,s='';for(const t of toks){let x=t.x,y=t.y,k=1;if(x===undefined){if(BG.test(t.n)){x=100;y=t.n=='wall'?130:t.n=='water'||t.n=='floor'?112:132}else{x=200*(++i-.5)/free.length;y=136;if(!t.s&&!O[t.n])k=free.length==1?1.6:free.length==2?1.25:.95;else if(!t.s)k=free.length==1&&!/man|boy|girl/.test(t.n)?1.4:1}}s+=put(t,+x,+y,k)}return s}
function svg(spec,vb='0 0 200 150'){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><rect width="100%" height="100%" fill="#fff"/>${inner(spec)}</svg>`}
root.Pic={svg,inner,put,names,parse,split};
})(typeof window!=='undefined'?window:globalThis);
