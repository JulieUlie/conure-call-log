// Paints a bird feather by feather onto separate layers, so each part can move without repainting.
const ART=(()=>{
const W=400,H=480;let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,j=a=>(rnd()-.5)*2*a;
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mix=(a,b,t)=>{a=hex(a);b=hex(b);t=Math.max(0,Math.min(1,t));return'#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const dk=(c,t)=>mix(c,'#0d0a12',t),lt=(c,t)=>mix(c,'#fffbe8',t),sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const P=d=>new Path2D(d);
function layer(k){const c=document.createElement('canvas');c.width=W*k;c.height=H*k;const g=c.getContext('2d');g.scale(k,k);g.lineCap='round';g.k=k;return g}
function feather(g,x,y,l,w,a,c,o={}){g.save();g.translate(x,y);g.rotate(a);
 const p=new Path2D();p.moveTo(-l*.15,0);p.bezierCurveTo(l*.1,-w*.62,l*.72,-w*.62,l,o.sharp?0:-w*.12);if(!o.sharp)p.quadraticCurveTo(l*1.06,0,l,w*.12);p.bezierCurveTo(l*.72,w*.62,l*.1,w*.62,-l*.15,0);
 const q=g.createLinearGradient(0,0,l,0);q.addColorStop(0,dk(c,.26));q.addColorStop(.55,c);q.addColorStop(.86,lt(c,.13));q.addColorStop(1,o.edge||lt(c,.05));g.fillStyle=q;g.fill(p);
 if(o.half){g.save();g.clip(p);g.fillStyle=o.half;g.globalAlpha=.85;g.fillRect(-l*.2,0,l*1.4,w);g.restore()}
 if(o.bar){g.save();g.clip(p);g.strokeStyle=o.bar;g.lineWidth=w*.24;g.beginPath();g.ellipse(l*.38,0,l*.42,w*.42,0,-1.35,1.35);g.stroke();g.restore()}
 g.globalAlpha=l>30?.32:.17;g.strokeStyle=dk(c,.72);g.lineWidth=Math.max(.35,w*.035);g.stroke(p);
 g.save();g.clip(p);const nb=Math.max(5,l/(l>30?1.5:1.3));g.lineWidth=l>30?.4:.32;
 for(const[off,col,al]of[[0,dk(c,.6),l>30?.26:.2],[.5,lt(c,.55),l>30?.2:.24]]){g.globalAlpha=al;g.strokeStyle=col;g.beginPath();for(let i=0;i<nb;i++){const u=(i+off)/nb,X=l*u,s=l*.16,e=w*.52;g.moveTo(X,0);g.quadraticCurveTo(X+s*.45,-e*.35,X+s,-e);g.moveTo(X,0);g.quadraticCurveTo(X+s*.45,e*.35,X+s,e)}g.stroke()}
 if(l>30){g.globalAlpha=.3;g.strokeStyle=dk(c,.75);g.lineWidth=.6;g.beginPath();for(let i=0;i<3;i++){const X=l*(.45+rnd()*.45),sd=rnd()>.5?1:-1;g.moveTo(X+l*.06,sd*w*.5);g.lineTo(X,sd*w*(.12+rnd()*.15))}g.stroke()}
 g.restore();g.globalAlpha=l>30?.55:.26;g.strokeStyle=dk(c,.5);g.lineWidth=l>30?1.1:.5;g.beginPath();g.moveTo(0,0);g.lineTo(l*.94,0);g.stroke();if(l>30){g.globalAlpha=.35;g.strokeStyle=lt(c,.6);g.lineWidth=.45;g.beginPath();g.moveTo(0,-.6);g.lineTo(l*.9,-.6);g.stroke()}
 g.restore()}
// rows of small feathers inside a shape, lowest first so upper ones overlap
function plume(g,path,box,step,size,ang,col,opt){const t=document.createElement('canvas').getContext('2d'),L=[];for(let y=box[1];y<box[3];y+=step*.8)for(let x=box[0]+((y/step/.8|0)%2)*step/2;x<box[2];x+=step){const X=x+j(step*.22),Y=y+j(step*.2);if(t.isPointInPath(path,X,Y))L.push([X,Y])}
 L.map(p=>[...p,ang(p[0],p[1])]).sort((a,b)=>opt?.radial?opt.radial(b)-opt.radial(a):b[1]-a[1]).forEach(([x,y,a])=>{const s=typeof size==='function'?size(x,y):size,c=col(x,y),o=opt?.each?.(x,y,c)||{};feather(g,x,y,s*(1+j(.1)),s*.74,a+j(.1),mix(c,rnd()>.5?'#ffffff':'#000000',rnd()*.07),o)})}
// loose down: thousands of hair-fine strokes that soften every edge
function down(g,path,box,n,ang,col,len=8){const t=document.createElement('canvas').getContext('2d');for(let i=0;i<n;i++){const x=box[0]+rnd()*(box[2]-box[0]),y=box[1]+rnd()*(box[3]-box[1]);if(!t.isPointInPath(path,x,y))continue;const a=ang(x,y)+j(.28),l=len*(.6+rnd()*.8),c=col(x,y),b=j(.35);g.globalAlpha=.16+rnd()*.34;g.strokeStyle=rnd()>.42?lt(c,.2+rnd()*.3):dk(c,.15+rnd()*.3);g.lineWidth=.35+rnd()*.5;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a+b)*l*.5,y+Math.sin(a+b)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}g.globalAlpha=1}
// fine hairs across the outline, so the silhouette is soft instead of scalloped
function fringe(g,path,box,n,ang,col,len=7,wide=9){const t=document.createElement('canvas').getContext('2d');t.lineWidth=wide;for(let i=0,k=0;k<n&&i<n*30;i++){const x=box[0]+rnd()*(box[2]-box[0]),y=box[1]+rnd()*(box[3]-box[1]);if(!t.isPointInStroke(path,x,y))continue;k++;const a=ang(x,y)+j(.2),l=len*(.6+rnd()*.7),c=col(x,y),b=j(.3);g.globalAlpha=.3+rnd()*.5;g.strokeStyle=rnd()>.5?lt(c,rnd()*.3):dk(c,rnd()*.35);g.lineWidth=.4+rnd()*.55;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a+b)*l*.5,y+Math.sin(a+b)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}g.globalAlpha=1}
function shade(g,f){g.save();g.globalCompositeOperation='source-atop';f(g);g.restore()}
const rad=(g,x,y,r,c,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c+a);q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(0,0,W,H)};
const lin=(g,x,y,X,Y,...s)=>{const q=g.createLinearGradient(x,y,X,Y);s.forEach((c,i)=>q.addColorStop(i/(s.length-1),c));return q};

const SP={
 gcc:{head:'#51433a',crown:'#3f342e',cheek:'#5d9c3a',body:'#58a336',belly:'#5da53a',vent:'#9a2b36',chest:'#93876a',wing:'#4c9a33',cov:'#5fae3c',fl:'#2c62ae',flD:'#1c3f7c',tail:'#96263a',tail2:'#6d1c2c',beak:'#45403e',feet:'#6b6360',ring:1,beakS:.8,headR:1},
 tiel:{head:'#f2dc6c',crown:'#efd75f',cheek:'#ec7a38',body:'#8f9298',belly:'#a3a6ab',vent:'#a3a6ab',chest:'#989ba1',wing:'#7f8288',cov:'#f3f1ea',fl:'#696c73',flD:'#4b4e55',tail:'#83868d',tail2:'#5e6168',beak:'#8b8682',feet:'#a08d88',ring:0,beakS:.66,headR:.94},
 budgie:{head:'#f8e24e',crown:'#f9e65c',cheek:'#5a62c4',body:'#79cb3a',belly:'#84d243',vent:'#7ccb3c',chest:'#80d03f',wing:'#ecdf6a',cov:'#eee06a',fl:'#6f7f4a',flD:'#39412c',tail:'#27568f',tail2:'#173a68',beak:'#c9b46a',feet:'#8d93a8',ring:0,beakS:.56,headR:.96}};
const BODY='M204 78C170 106 140 172 126 238C117 286 122 322 142 340L196 346C246 334 284 290 290 232C294 192 284 160 268 132Z',
 WING='M178 150C216 158 238 204 226 258C214 306 170 352 122 384C112 336 112 252 134 194C146 166 160 150 178 150Z',HX=232,HY=106;
function paint(sp,k=2.4){const c=SP[sp],out={};seed=11;const tiel=sp==='tiel',bud=sp==='budgie',gcc=sp==='gcc';
 // tail
 let g=out.tail=layer(k);const tl=gcc?136:tiel?146:142;for(let i=0;i<12;i++){const s=i%2?1:-1,n=Math.ceil((11-i)/2),a=2.0+s*n*.034;feather(g,152+s*n*2.4,326+n*1.5,tl*(1-n*(gcc?.055:.075)),23,a,i%2?c.tail2:mix(c.tail,c.tail2,.25),{half:dk(c.tail2,.2)+'70',edge:gcc?'#6a2c4c':dk(c.tail,.15)})}
 if(gcc)for(let i=0;i<3;i++)feather(g,158-i*5,322,74-i*8,17,1.98+i*.05,mix(c.body,'#3d7d3a',.4))
 shade(g,g=>{g.fillStyle=lin(g,150,320,112,400,'#000000b0','#00000000');g.fillRect(0,0,W,H)});
 // body
 g=out.body=layer(k);
 const bp=P(BODY);g.fillStyle=dk(c.body,.35);g.fill(bp);
 const bcol=(x,y)=>{const front=sm(196,262,x+(y-200)*.12),neck=1-sm(140,166,y+(x-230)*.12);let q=mix(c.body,c.chest,front*(1-sm(205,248,y)));q=mix(q,c.belly,sm(225,275,y));if(gcc)q=mix(q,c.vent,sm(262,292,y+(x-215)*.25)*sm(176,214,x)*(1-sm(322,338,y)));return mix(q,gcc?mix(c.head,c.cheek,.35):c.head,neck)};
 const bd=[110,76,300,350],ba=(x,y)=>1.75+(230-x)*.0035;plume(g,bp,bd,7.2,(x,y)=>10.5+sm(120,300,y)*5,(x,y)=>1.75+(230-x)*.0035,bcol,{each:(x,y,q)=>gcc&&x>206&&y>150&&y<240?{edge:'#ddd3ae',bar:'#5b4f3f66'}:{}});
 down(g,bp,bd,8000,ba,bcol,8);fringe(g,bp,bd,3000,ba,bcol,6.5,10);
 shade(g,g=>{rad(g,262,196,96,'#fff6d0','55');g.fillStyle=lin(g,120,240,300,240,'#00001070','#00001000','#00001000','#00001038');g.fillRect(0,0,W,H);g.fillStyle=lin(g,0,262,0,350,'#00001000','#0c081a78');g.fillRect(0,0,W,H);rad(g,236,160,52,'#0c0814','4d')});
 // loose plumes on breast and flank: a separate layer that can stir and puff up
 g=out.fluff=layer(k);const fz=P('M238 176C268 176 284 206 283 238C280 284 250 322 204 336C186 338 196 306 214 280C232 250 226 200 238 176Z'),fb=[176,170,292,342];
 plume(g,fz,fb,15,(x,y)=>13+sm(170,320,y)*5,(x,y)=>ba(x,y)+j(.16),(x,y)=>lt(bcol(x,y),.1),{each:(x,y)=>gcc&&y<236?{edge:'#ddd3ae'}:{}});
 down(g,fz,fb,1500,ba,bcol,9);g.globalCompositeOperation='destination-in';rad(g,238,254,92,'#000000','ff');g.globalCompositeOperation='source-over';
 // feet: a scaly shank, then two toes that lie over the top of the perch and hold its front
 g=out.feet=layer(k);const ft=mix(c.feet,'#cbbdb2',.38),fd=dk(ft,.42),fl=lt(ft,.38);
 for(const[x,f]of[[186,.88],[229,1]]){g.save();g.translate(x,352);g.scale(f,f);
  g.fillStyle=lin(g,-8,0,8,0,fd,ft,fl,ft,fd);g.beginPath();g.moveTo(-6,-26);g.lineTo(6,-26);g.quadraticCurveTo(6,-8,11,-1);g.quadraticCurveTo(0,5,-11,-1);g.quadraticCurveTo(-6,-8,-6,-26);g.fill();
  // each toe is one tapering form with soft joints, so it reads as a grip and not as beads
  for(const[sx,tx,len]of[[-5,-10,23],[5,11,26]]){const pt=u=>[sx+(tx-sx)*Math.sin(u*1.57),-9+(len+9)*u-2.5*Math.sin(u*3.14)],wd=u=>6.9-1.7*u+.55*Math.cos(u*3*6.28)*sm(0,.2,u),n=30;
   g.save();g.beginPath();g.rect(-60,1,120,37/f);g.clip();g.globalAlpha=.4;g.filter=`blur(${1.5*k}px)`;g.strokeStyle='#1d0e04';g.lineWidth=12;g.beginPath();for(let u=.2;u<=1.15;u+=.1){const q=pt(u);g.lineTo(q[0]+2.4,q[1]+2)}g.stroke();g.restore();
   // claw: short, curved in under the perch
   const[cx,cy]=pt(1),d=tx<0?1:-1,K=new Path2D(`M${cx-3} ${cy+1}Q${cx} ${cy-2} ${cx+3} ${cy+1}Q${cx+3+d*.6} ${cy+7} ${cx+d*2.2} ${cy+11}Q${cx-2.4+d*.4} ${cy+7} ${cx-3} ${cy+1}Z`);g.fillStyle=lin(g,cx-3,0,cx+3,0,'#5b4e47','#a89a8f','#665851');g.fill(K);g.strokeStyle='#fff8';g.lineWidth=.7;g.beginPath();g.moveTo(cx-.8,cy+4);g.lineTo(cx+d*.8,cy+8);g.stroke();
   const T=new Path2D();for(let i=0;i<=n;i++){const q=pt(i/n);T.lineTo(q[0]-wd(i/n),q[1])}{const q=pt(1),r=wd(1);T.bezierCurveTo(q[0]-r*.9,q[1]+r*.95,q[0]+r*.9,q[1]+r*.95,q[0]+r,q[1])}for(let i=n;i>=0;i--){const q=pt(i/n);T.lineTo(q[0]+wd(i/n),q[1])}T.closePath();
   const m=(sx+tx)/2;g.fillStyle=lin(g,m-9,0,m+9,0,fd,ft,fl,ft,fd);g.fill(T);g.save();g.clip(T);
   // scales: overlapping rows with a light upper edge
   for(let i=1;i<15;i++){const u=i/14.5,[X,Y]=pt(u),r=wd(u)+1;g.lineWidth=.6;g.strokeStyle=fd;g.globalAlpha=.6;g.beginPath();g.moveTo(X-r,Y-1.6);g.quadraticCurveTo(X,Y+1.8,X+r,Y-1.6);g.stroke();g.strokeStyle='#fff';g.globalAlpha=.3;g.beginPath();g.moveTo(X-r*.7,Y-.4);g.quadraticCurveTo(X,Y+2.4,X+r*.6,Y-.4);g.stroke()}
   // joint creases, and shade where the toe turns under the perch and up into the belly
   g.globalAlpha=.4;g.strokeStyle=dk(ft,.6);g.lineWidth=1;for(const u of[.5,.83]){const[X,Y]=pt(u);g.beginPath();g.moveTo(X-8,Y-1.5);g.quadraticCurveTo(X,Y+2,X+8,Y-1.5);g.stroke()}
   g.globalAlpha=1;g.fillStyle=lin(g,0,-10,0,len+6,'#1a100a66','#1a100a00','#1a100a00','#1a100a66');g.fillRect(-30,-20,60,70);g.restore();g.globalAlpha=.4;g.strokeStyle=dk(ft,.65);g.lineWidth=.6;g.stroke(T);g.globalAlpha=1}
  g.restore()}
 // wing
 g=out.prim=layer(k);const wp=P(WING);
 for(let i=0;i<8;i++)feather(g,176-i*3+j(1),232+i*6,148-i*7,22,2.02+i*.028,i%2?c.fl:mix(c.fl,c.flD,.4),{half:c.flD+'aa',edge:bud?'#e9e08a':tiel?'#8b8e95':lt(c.fl,.12)});
 shade(g,g=>{g.fillStyle=lin(g,150,280,130,390,'#00001000','#00001066');g.fillRect(0,0,W,H)});
 g=out.wing=layer(k);g.save();g.beginPath();g.rect(0,0,W,236);g.clip();g.fillStyle=dk(c.wing,.12);g.fill(wp);g.restore();
 for(let i=0;i<8;i++)feather(g,214-i*9.5,238+i*4-Math.abs(i-3)*2,82-i*2,24,1.86+i*.035,gcc?mix(c.wing,c.fl,sm(3,7,i)*.75):bud?mix('#4b5236','#7d8450',i/9):tiel&&i<3?mix('#f3f1e8','#dedcd4',i/3):mix(c.wing,c.fl,i/9),{edge:bud?'#f4ea86':lt(c.wing,.2)});
  const cp=P('M178 148C216 156 238 202 228 246C204 262 160 262 126 244C130 200 152 150 178 148Z');
 // cockatiel: a broad white band along the front of the wing
 const lead=y=>y<200?196+36*Math.sin(Math.max(0,Math.min(1,(y-150)/50))*1.57):232-(y-200)*.06,band=(x,y)=>sm(-38,-29,x-lead(y))*sm(160,180,y);
 plume(g,cp,[112,146,240,262],bud?12:11.5,(x,y)=>bud?21:18+sm(160,250,y)*5,(x,y)=>1.86+(200-x)*.003,(x,y)=>tiel?mix(mix(c.wing,'#9b9ea4',sm(200,150,y)),'#f6f4ec',band(x,y)):mix(c.cov,c.wing,sm(170,245,y)),{each:()=>bud?{bar:'#23261c',edge:'#f6ec90'}:{edge:lt(c.wing,.16)}});
 down(g,cp,[112,146,240,262],bud?1200:3400,(x,y)=>1.86,(x,y)=>bud?'#d9cc62':tiel?mix(c.wing,'#efede5',band(x,y)):mix(c.cov,c.wing,sm(170,245,y)),8);
  fringe(g,cp,[108,140,246,266],bud?500:900,()=>1.86,(x,y)=>bud?(rnd()>.6?'#3a3d2a':'#e6d96a'):tiel?mix(c.wing,'#efede5',band(x,y)):mix(c.cov,c.wing,sm(170,245,y)),7,6);
 shade(g,g=>{rad(g,196,186,70,'#fffbe0','50');g.fillStyle=lin(g,120,260,232,260,'#00001060','#00001000');g.fillRect(0,0,W,H);g.fillStyle=lin(g,150,280,130,390,'#00001000','#00001066');g.fillRect(0,0,W,H)});
 // jaw
 g=out.jaw=layer(k);const bs=c.beakS,BX=276,BY=104,beak=g=>{g.translate(BX,BY);g.scale(bs,bs);g.translate(-BX,-BY);if(bs<1)g.translate(bud?-5:-3,bud?14:gcc?4:9)};
 g.save();beak(g);g.fillStyle='#3a1418';g.fill(P('M256 112C286 108 306 122 306 146C296 154 268 152 256 140Z'));g.fillStyle=lin(g,270,124,292,154,lt(c.beak,.2),dk(c.beak,.4));g.fill(P('M260 128C276 134 290 136 302 132C303 146 292 156 279 154C268 152 260 142 260 128Z'));g.restore();
 // head
 g=out.head=layer(k);g.save();g.translate(HX,HY);g.scale(c.headR,c.headR);g.translate(-HX,-HY);
 const hp=P('M196 66C214 42 256 42 278 70C292 90 288 120 276 140C262 164 226 170 200 154C176 138 178 92 196 66Z');g.fillStyle=dk(c.head,.3);g.fill(hp);
 const hcol=(x,y)=>{if(gcc){let q=mix(c.head,c.crown,1-sm(62,92,y));const ch=Math.hypot((x-236)/30,(y-134)/20);q=mix(q,c.cheek,1-sm(.65,1.25,ch));return mix(q,c.body,sm(0,1,(205-x)/22)*sm(84,130,y))}
  if(tiel){const q=mix(mix(c.head,'#fdf3b0',sm(110,150,y)*.4),c.body,sm(0,1,(214-x)/20)*sm(60,130,y+20)),d=Math.hypot((x-232)/17,(y-130)/16);return mix(q,mix('#ee7f3c','#f5a066',sm(.3,1,d)),(1-sm(.72,1.18,d))*.95)};return mix(c.head,'#fff08a',sm(100,140,y)*.4)};
 plume(g,hp,[176,44,292,168],5.2,(x,y)=>7.5+(280-x)*.03,(x,y)=>Math.atan2(y-104,x-288),hcol,{radial:p=>Math.hypot(p[0]-288,p[1]-104),each:(x,y)=>bud&&(x<228-(y-60)*.12)&&y<150?{bar:'#26281e'}:gcc&&y<150&&x<232?{edge:lt(c.head,.2)}:{}});
 down(g,hp,[176,44,292,168],bud?2200:5200,(x,y)=>Math.atan2(y-104,x-288),(x,y)=>bud&&x<228-(y-60)*.12?'#8f8433':hcol(x,y),6.5);
 fringe(g,hp,[176,40,296,172],1700,(x,y)=>Math.atan2(y-104,x-288),(x,y)=>bud&&x<228-(y-60)*.12&&y<150&&rnd()>.5?'#3a3a26':hcol(x,y),5,7);
 if(bud){const cp=new Path2D();cp.ellipse(238,139,12,9,-.35,0,7);plume(g,cp,[220,125,256,155],3.4,7,()=>2.5,()=>mix('#6f78d8','#4a52b4',rnd()));fringe(g,cp,[220,125,256,155],220,()=>2.5,()=>'#5a62c4',5,5);for(const[x,y]of[[262,150],[246,158],[228,160]]){g.fillStyle='#1d1f24';g.beginPath();g.ellipse(x,y,4.6,5.6,.2,0,7);g.fill()}}
 shade(g,g=>{rad(g,244,66,58,'#fffbe6',gcc?'38':'66');g.fillStyle=lin(g,0,118,0,172,'#0a061400','#0a061455');g.fillRect(0,0,W,H);g.fillStyle=lin(g,176,0,222,0,'#0a061455','#0a061400');g.fillRect(0,0,W,H)});
 // eye
 const ex=254,ey=98,er=bud?9.5:11;if(c.ring){g.fillStyle=lin(g,ex-14,ey-16,ex+12,ey+16,'#fffdf6','#cfc7ba');g.beginPath();g.ellipse(ex,ey,18.5,16.5,.1,0,7);g.fill();g.strokeStyle='#8f867a88';g.lineWidth=.7;for(let r=13;r<18;r+=2){g.beginPath();g.ellipse(ex,ey,r,r*.9,.1,0,7);g.stroke()}}else{g.fillStyle=bud?'#d9d2b4':'#8a8378';g.beginPath();g.ellipse(ex,ey,er+2.8,er+2.4,0,0,7);g.fill()}
 g.fillStyle='#120c0b';g.beginPath();g.arc(ex,ey,er+.8,0,7);g.fill();let q=g.createRadialGradient(ex+2,ey+4,1,ex,ey,er);q.addColorStop(0,'#7a4a2a');q.addColorStop(.6,'#4a2917');q.addColorStop(1,'#1c0f0a');g.fillStyle=q;g.beginPath();g.arc(ex,ey,er-.6,0,7);g.fill();g.fillStyle='#060404';g.beginPath();g.arc(ex+.6,ey,er*.62,0,7);g.fill();
 g.fillStyle='#fff';g.beginPath();g.ellipse(ex+3.6,ey-4.2,3.3,2.7,-.5,0,7);g.fill();g.globalAlpha=.5;g.beginPath();g.arc(ex-3.6,ey+4.6,1.5,0,7);g.fill();g.globalAlpha=1;
 // bristles around the beak, painted first so cere and nostril stay clean
 for(let i=0;i<210;i++){const y=84+rnd()*60,x=264-Math.abs(y-108)*.1+j(4),a=j(.5)+(y-108)*.014;if(Math.hypot(x-ex,y-ey)<20&&x<ex+16)continue;g.globalAlpha=.35+rnd()*.45;g.strokeStyle=rnd()>.5?lt(c.head,.25):dk(c.head,.2);g.lineWidth=.55;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+4,y,x+Math.cos(a)*8,y+Math.sin(a)*8);g.stroke()}g.globalAlpha=1;
 // upper beak
 g.save();beak(g);const ub=P('M270 82C294 72 324 86 326 116C327 136 319 152 310 160C307 145 300 133 283 131C274 130 266 128 263 120C260 104 262 88 270 82Z');g.shadowColor='#0008';g.shadowBlur=6*k;g.shadowOffsetY=2*k;g.fillStyle=lin(g,276,76,306,156,lt(c.beak,.42),c.beak,dk(c.beak,.5));g.fill(ub);g.shadowColor='transparent';g.save();g.clip(ub);g.strokeStyle='#ffffff70';g.lineWidth=5;g.filter='blur(1.5px)';g.beginPath();g.moveTo(284,88);g.quadraticCurveTo(312,90,315,120);g.stroke();g.filter='none';g.strokeStyle='#0002';g.lineWidth=.8;for(let i=0;i<5;i++){g.beginPath();g.moveTo(274+i*8,80);g.quadraticCurveTo(300+i*7,96,302+i*6,150);g.stroke()}g.restore();
 g.fillStyle=lin(g,264,80,284,104,bud?'#8fb0f0':gcc?'#f3ece0':'#b5aea8',bud?'#3f62b8':gcc?'#b9afa2':'#7d7671');g.beginPath();g.ellipse(273,92,bud?15:10,bud?15:12,-.35,0,7);g.fill();g.fillStyle='#1a1210';g.beginPath();g.ellipse(275,91,2.6,2.1,-.3,0,7);g.fill();g.restore();g.restore();
 // eyelid
 g=out.lid=layer(k);g.save();g.translate(HX,HY);g.scale(c.headR,c.headR);g.translate(-HX,-HY);g.fillStyle=lin(g,0,84,0,112,lt(gcc?'#cfc5b6':c.head,.1),gcc?'#a79d8f':dk(c.head,.2));g.beginPath();g.ellipse(ex,ey,er+2,er+1.8,0,0,7);g.fill();g.strokeStyle='#0007';g.lineWidth=1.4;g.beginPath();g.ellipse(ex,ey,er+1,er+1,0,.25,2.9);g.stroke();g.restore();
 // crest
 if(tiel){g=out.crest=layer(k);for(let i=0;i<9;i++){const x=246-i*5,y=62+i*.8,l=80-Math.abs(i-4)*7,a=-1.95-i*.075;g.save();g.translate(x,y);g.rotate(a);const p=new Path2D(`M0 -4Q${l*.55} ${-14} ${l} ${-l*.2}Q${l*.6} 3 0 5Z`),cc=mix('#f6e070','#b9b48c',i/12);g.fillStyle=lin(g,0,0,l,0,dk(cc,.12),cc,lt(cc,.3));g.fill(p);g.strokeStyle='#5b4c1a55';g.lineWidth=.7;g.stroke(p);g.restore()}}
 for(const n in out)out[n]=out[n].canvas;return out}
const ORDER=['tail','feet','body','fluff','prim','wing','crest','jaw','head','lid'];
return{W,H,paint,ORDER,
 flat(sp,k,only){const L=paint(sp,k),g=layer(k);g.setTransform(1,0,0,1,0,0);for(const n of ORDER)if(L[n]&&n!=='lid'&&(!only||only.includes(n)))g.drawImage(L[n],0,0);return g.canvas},
 // one small down feather that floats away when the bird shakes itself
 plumelet(sp,k=3){const c=SP[sp],g=layer(k);seed=9;feather(g,14,20,40,17,.12,sp==='tiel'?c.belly:c.body,{edge:lt(c.body,.4)});for(let i=0;i<26;i++){const x=6+rnd()*16,d=rnd()>.5?1:-1;g.globalAlpha=.6;g.strokeStyle=lt(c.body,.45);g.lineWidth=.6;g.beginPath();g.moveTo(x,20);g.quadraticCurveTo(x+3,20+d*5,x-3+rnd()*8,20+d*(8+rnd()*5));g.stroke()}g.globalAlpha=1;return g.canvas},
 // a length of bark that repeats without a seam, so it fits any screen
 bark(w=1400,h=44,k=2){const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.scale(k,k);seed=5;const n=w/28,q=6.28319/w,jj=Array.from({length:n+1},()=>[j(1.2),j(1.2)]);jj[n]=jj[0];const p=new Path2D(),top=i=>4+Math.sin(i*28*q*3)*2+jj[i][0],bot=i=>h-4+Math.sin(i*28*q*4)*2+jj[i][1];for(let i=0;i<=n;i++)p.lineTo(i*28,top(i));for(let i=n;i>=0;i--)p.lineTo(i*28,bot(i));g.clip(p);g.fillStyle=lin(g,0,0,0,h,'#b08c62','#86603b','#4c3320');g.fillRect(0,0,w,h);
  for(let i=0;i<800;i++){const y=rnd()*h,x=rnd()*w,l=20+rnd()*90,a=j(3),b=j(2);g.strokeStyle=rnd()>.45?'#2d190a':'#dcb98a';g.globalAlpha=.08+rnd()*.2;g.lineWidth=.6+rnd()*1.6;for(const o of[0,-w]){g.beginPath();g.moveTo(x+o,y);g.quadraticCurveTo(x+o+l/2,y+a,x+o+l,y+b);g.stroke()}}
  for(let i=0;i<5;i++){const x=60+rnd()*(w-120),y=h*.3+rnd()*h*.4;for(let r=9;r>1;r-=2){g.globalAlpha=.3;g.strokeStyle='#2d190a';g.lineWidth=1.2;g.beginPath();g.ellipse(x,y,r*1.7,r*.75,0,0,7);g.stroke()}}return c}}
})();
