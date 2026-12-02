/* ---------- 1.1 polish for the plainer modes: Mitochondria, Smooth ER, Lysosome (top-down) and Mitosis (shooter) ----------
   Game rules are untouched. What changes is what you see: a real place under your feet instead of a dark floor,
   effects when something is hit or cleaned, score pop-ups and combos (shfxKill / shfxPops from shooterfx.js). */
const TDFX={ves:[],atp:[],fume:[]};
function tdfxSeeded(n){return dgSeeded(n);}
/* ---------- floors ---------- */
function tdfxCytosolFloor(){const g=ctx;   // the lysosome roams the cytoplasm
 if(environment&&environment.width){const bgW=H*environment.width/environment.height;g.globalAlpha=.55;g.drawImage(environment,(W-bgW)/2,0,bgW,H);g.globalAlpha=1;}
 const gr=g.createRadialGradient(320,190,40,320,190,440);gr.addColorStop(0,'rgba(40,90,110,.55)');gr.addColorStop(1,'rgba(8,22,34,.86)');g.fillStyle=gr;g.fillRect(0,0,W,H);
 // rough ER sheets hugging the corners
 for(const [cx,cy,rot] of [[0,40,0],[W,H,Math.PI]]){g.save();g.translate(cx,cy);g.rotate(rot);for(let i=0;i<4;i++){g.strokeStyle='rgba(255,170,120,'+(.32-i*.05)+')';g.lineWidth=7;g.beginPath();for(let a=0;a<=20;a++){const x=a*9,y=20+i*16+Math.sin(a*.6+i)*5;a?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();g.fillStyle='rgba(255,210,170,.45)';for(let a=0;a<20;a+=2)g.fillRect(a*9,20+i*16+Math.sin(a*.6+i)*5-5,3,3);}g.restore();}
 // microtubules: long hollow fibers criss-crossing the cell
 const R=tdfxSeeded(31);for(let i=0;i<5;i++){const x0=R()*W,y0=R()<.5?0:H,x1=R()*W,y1=y0?0:H;g.strokeStyle='rgba(150,220,240,.12)';g.lineWidth=6;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.strokeStyle='rgba(220,250,255,.14)';g.lineWidth=1.5;g.setLineDash([3,4]);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.setLineDash([]);}
 // drifting transport vesicles
 if(!TDFX.ves.length)for(let i=0;i<9;i++)TDFX.ves.push({x:Math.random()*W,y:40+Math.random()*(H-60),r:4+Math.random()*8,vx:(Math.random()-.5)*14,vy:(Math.random()-.5)*10});
 for(const v of TDFX.ves){v.x+=v.vx/60;v.y+=v.vy/60;if(v.x<-12)v.x=W+12;if(v.x>W+12)v.x=-12;if(v.y<30)v.y=H-10;if(v.y>H-6)v.y=34;g.fillStyle='rgba(180,240,255,.12)';g.beginPath();g.arc(v.x,v.y,v.r,0,7);g.fill();g.strokeStyle='rgba(200,250,255,.45)';g.lineWidth=1.2;g.stroke();}
 const R2=tdfxSeeded(5);for(let i=0;i<110;i++){g.fillStyle='#bfe8f2';g.globalAlpha=.18+R2()*.3;g.fillRect(R2()*W,R2()*H,1.5,1.5);}g.globalAlpha=1;}
function tdfxSerFloor(){const g=ctx;   // inside the smooth ER: a lumen threaded with glossy tubules
 if(environment&&environment.width){const bgW=H*environment.width/environment.height;g.globalAlpha=.45;g.drawImage(environment,(W-bgW)/2,0,bgW,H);g.globalAlpha=1;}
 const gr=g.createRadialGradient(320,190,40,320,190,440);gr.addColorStop(0,'rgba(30,96,104,.62)');gr.addColorStop(1,'rgba(8,26,34,.88)');g.fillStyle=gr;g.fillRect(0,0,W,H);
 const R=tdfxSeeded(17),tube=(pts,w)=>{for(const [lw,col] of [[w+4,'rgba(10,40,48,.7)'],[w,'rgba(80,200,200,.35)'],[w*.35,'rgba(200,255,250,.35)']]){g.strokeStyle=col;g.lineWidth=lw;g.lineCap='round';g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();}};
 for(let i=0;i<9;i++){let x=R()*W,y=TD_TOP+R()*(H-TD_TOP),a=R()*6.28;const pts=[[x,y]];for(let k=0;k<7;k++){a+=(R()-.5)*1.2;x+=Math.cos(a)*44;y+=Math.sin(a)*30;pts.push([x,y]);}tube(pts,10+R()*6);}
 for(let i=0;i<14;i++){const x=R()*W,y=TD_TOP+R()*(H-TD_TOP);g.fillStyle='rgba(255,230,140,.22)';g.beginPath();g.arc(x,y,3+R()*4,0,7);g.fill();}}  // lipid droplets the smooth ER makes
const tdFloorPlain=tdFloor;
tdFloor=function(c0,c1,speck){if(ranger?.id==='lysosome')return tdfxCytosolFloor();if(ranger?.id==='smoother')return tdfxSerFloor();return tdFloorPlain(c0,c1,speck);};

/* ---------- Lysosome ---------- */
(function(){const L=SHOOTERS.lysosome;if(!L)return;const up=L.update,dr=L.draw;
 L.update=function(s,dt){const before=s.debris?s.debris.slice():[];const rv=s.rivals?s.rivals.map(r=>r.gone):[];up.call(this,s,dt);if(!s.p)return;
  s.comboT=Math.max(0,(s.comboT||0)-dt);if(!s.comboT)s.combo=0;
  for(const d of before)if(d.eaten&&!s.debris.includes(d)){s.combo=(s.comboT>0?s.combo||0:0)+1;s.comboT=1.8;s.fx.push({kind:'digest',x:d.x,y:d.y,r:d.r,t:0,dur:.55,size:d.size});
   if(s.combo>1)run.score+=Math.min(5,s.combo)*5;if(s.combo>=5&&s.combo%5===0){s.fx.push({kind:'pop',x:s.p.x,y:s.p.y-s.p.r-14,t:0,dur:.8,txt:'SPREE ×'+s.combo,big:s.combo>3,color:'#ffd0dc'});}}
  if(s.rivals)s.rivals.forEach((r,i)=>{if(r.gone>0&&!(rv[i]>0))s.fx.push({kind:'shock',x:r.x,y:r.y,t:0,dur:.45});});};
 L.draw=function(s){dr.call(this,s);if(s.phase!=='fight'||!s.p)return;const p=s.p,g=ctx;
  // enzymes swirling inside your lysosome, and a soft glow around it
  const gl=g.createRadialGradient(p.x,p.y,p.r*.8,p.x,p.y,p.r*1.6);gl.addColorStop(0,'rgba(255,150,190,.25)');gl.addColorStop(1,'rgba(255,150,190,0)');g.fillStyle=gl;g.beginPath();g.arc(p.x,p.y,p.r*1.6,0,7);g.fill();
  for(let i=0;i<10;i++){const a=clock*(1.4+i%3*.4)+i*.63,rr=p.r*(.35+.45*((i*37)%10)/10);g.fillStyle=i%2?'rgba(255,230,120,.75)':'rgba(255,120,170,.75)';g.beginPath();g.arc(p.x+Math.cos(a)*rr,p.y+Math.sin(a)*rr*.9,1.6+p.r*.03,0,7);g.fill();}
  for(const f of s.fx){const k=f.t/f.dur;
   if(f.kind==='digest'){const x=lerpN(f.x,p.x,k),y=lerpN(f.y,p.y,k),r=f.r*(1-k);g.globalAlpha=1-k*.6;g.fillStyle=f.size===2?'#b8c49a':f.size===1?'#f6b46e':'#ffd0dc';g.beginPath();g.arc(x,y,Math.max(1,r),0,7);g.fill();
    for(let i=0;i<4;i++){const a=i*1.57+k*8;g.fillStyle='#fff6';g.beginPath();g.arc(x+Math.cos(a)*r*1.3,y+Math.sin(a)*r*1.3,1.5,0,7);g.fill();}g.globalAlpha=1;}
   if(f.kind==='shock'){g.strokeStyle='rgba(255,154,184,'+(1-k)+')';g.lineWidth=4*(1-k)+1;g.beginPath();g.arc(f.x,f.y,10+70*k,0,7);g.stroke();}}
  shfxPops(s);};
})();

/* ---------- Smooth ER ---------- */
(function(){const S=SHOOTERS.smoother;if(!S)return;const up=S.update,dr=S.draw;
 S.update=function(s,dt){const was=s.tiles?Array.from(s.tiles):null,hp=s.spreaders?s.spreaders.map(b=>b.hp):[];up.call(this,s,dt);if(!s.tiles||!was)return;
  s.comboT=Math.max(0,(s.comboT||0)-dt);if(!s.comboT)s.combo=0;
  for(let k=0;k<s.tiles.length;k++)if(was[k]>.05&&s.tiles[k]<=.05){const i=k%TD_COLS,j=(k/TD_COLS)|0;s.fx.push({kind:'sparkle',x:i*TD_TILE+10,y:TD_TOP+j*TD_TILE+10,t:0,dur:.5});}
  s.spreaders.forEach((b,i)=>{if(hp[i]>0&&b.hp<=0)shfxKill(s,b.x,b.y-20,'#9effc4',150,false);});
  // toxic fumes rising off thick goo
  if(Math.random()<.6){const k=(Math.random()*s.tiles.length)|0;if(s.tiles[k]>.6){const i=k%TD_COLS,j=(k/TD_COLS)|0;TDFX.fume.push({x:i*TD_TILE+10,y:TD_TOP+j*TD_TILE+8,t:0,dur:1.4+Math.random()});}}
  for(const f of TDFX.fume)f.t+=dt;TDFX.fume=TDFX.fume.filter(f=>f.t<f.dur);};
 S.draw=function(s){dr.call(this,s);if(s.phase!=='fight'||!s.p)return;const p=s.p,g=ctx;
  for(const f of TDFX.fume){const k=f.t/f.dur;g.fillStyle='rgba(168,224,90,'+(.35*(1-k))+')';g.beginPath();g.arc(f.x+Math.sin(f.t*3+f.x)*4,f.y-k*26,3+k*5,0,7);g.fill();}
  if(p.spray){const ox=p.x+p.dir[0]*16,oy=p.y-26+p.dir[1]*16,ang=Math.atan2(p.dir[1],p.dir[0]),gr=g.createRadialGradient(ox,oy,4,ox,oy,124);gr.addColorStop(0,'rgba(127,241,226,.45)');gr.addColorStop(1,'rgba(127,241,226,0)');g.fillStyle=gr;g.beginPath();g.moveTo(ox,oy);g.arc(ox,oy,124,ang-.42,ang+.42);g.closePath();g.fill();}
  for(const f of s.fx)if(f.kind==='sparkle'){const k=f.t/f.dur;g.strokeStyle='rgba(220,255,250,'+(1-k)+')';g.lineWidth=1.5;const r=3+k*7;g.beginPath();g.moveTo(f.x-r,f.y);g.lineTo(f.x+r,f.y);g.moveTo(f.x,f.y-r);g.lineTo(f.x,f.y+r);g.stroke();}
  else if(f.kind==='shock'){const k=f.t/f.dur;g.strokeStyle='rgba(158,255,196,'+(1-k)+')';g.lineWidth=4*(1-k)+1;g.beginPath();g.arc(f.x,f.y,8+70*k,0,7);g.stroke();}
  shfxPops(s);};
})();

/* ---------- Mitochondria ---------- */
(function(){const M=SHOOTERS.mito;if(!M)return;const up=M.update;
 M.update=function(s,dt){const hp=s.vir?s.vir.map(v=>v.hp):[];up.call(this,s,dt);if(!s.vir)return;s.comboT=Math.max(0,(s.comboT||0)-dt);if(!s.comboT)s.combo=0;
  s.vir.forEach((v,i)=>{if(hp[i]>0&&v.hp<=0)shfxKill(s,v.x,v.y-20,'#ffd36b',60,false);else if(hp[i]>v.hp)s.fx.push({kind:'shock',x:v.x,y:v.y-20,t:0,dur:.3});});
  // the healthy ring keeps sending ATP out to the cell
  if(s.seg&&Math.random()<dt*9){const k=(Math.random()*SEGS)|0;if(!s.hacked[k]&&s.seg[k]<.5){const a=(k+.5)/SEGS*Math.PI*2;TDFX.atp.push({a,r:RING.rOut+6,v:90+Math.random()*60});}}
  for(const q of TDFX.atp)q.r+=q.v*dt;TDFX.atp=TDFX.atp.filter(q=>q.r<420);};
 function cristae(){const g=ctx;
  const gr=g.createRadialGradient(320,194,30,320,194,400);gr.addColorStop(0,'#8a3c18');gr.addColorStop(.6,'#4a1c0a');gr.addColorStop(1,'#1e0904');g.fillStyle=gr;g.fillRect(0,0,W,H);
  // the folded inner membrane: cristae reaching in from the top and bottom, studded with ATP synthase
  for(let i=0;i<9;i++){const top=i%2===0,x=10+i*78,len=110+((i*53)%40),wob=Math.sin(clock*.6+i)*3;
   g.save();g.translate(x+wob,top?-10:H+10);if(!top)g.scale(1,-1);
   g.fillStyle='rgba(246,180,110,.42)';g.strokeStyle='rgba(255,214,160,.8)';g.lineWidth=2.5;g.beginPath();g.moveTo(-15,0);g.bezierCurveTo(-17,len*.6,-10,len,0,len);g.bezierCurveTo(10,len,17,len*.6,15,0);g.closePath();g.fill();g.stroke();
   g.strokeStyle='rgba(120,40,10,.5)';g.lineWidth=1.5;g.beginPath();g.moveTo(-7,4);g.bezierCurveTo(-8,len*.6,-4,len-8,0,len-8);g.bezierCurveTo(4,len-8,8,len*.6,7,4);g.stroke();
   for(let k=1;k<6;k++){const yy=k*len/6.5;for(const sd of [-1,1]){const xx=sd*16;g.strokeStyle='rgba(255,230,190,.7)';g.lineWidth=1.5;g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+sd*6,yy);g.stroke();g.fillStyle='rgba(255,226,120,.85)';g.beginPath();g.arc(xx+sd*9,yy,3,0,7);g.fill();g.fillStyle='rgba(255,255,255,.6)';g.fillRect(xx+sd*9+Math.cos(clock*8+k)*1.5-.5,yy-1,1.5,1.5);}}
   g.restore();}
  // matrix granules and mitochondrial ribosomes
  const R=dgSeeded(9);for(let i=0;i<120;i++){g.fillStyle=R()<.5?'#d08050':'#ffcc88';g.globalAlpha=.25+R()*.35;g.beginPath();g.arc(R()*W,R()*H,.8+R()*1.6,0,7);g.fill();}g.globalAlpha=1;
  // outer membrane framing the screen
  g.strokeStyle='rgba(255,190,130,.5)';g.lineWidth=4;g.strokeRect(4,4,W-8,H-8);g.strokeStyle='rgba(255,190,130,.25)';g.lineWidth=2;g.strokeRect(11,11,W-22,H-22);}
 function halo(s){const g=ctx,{x,y,rIn,rOut}=RING,pulse=.5+.5*Math.sin(clock*2.2),gr=g.createRadialGradient(x,y,rIn-20,x,y,rOut+40);gr.addColorStop(0,'rgba(255,200,120,0)');gr.addColorStop(.55,'rgba(255,200,120,'+(.18+.12*pulse)+')');gr.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,rOut+40,0,7);g.fill();
  for(const q of TDFX.atp){const px=x+Math.cos(q.a)*q.r,py=y+Math.sin(q.a)*q.r*.9,al=clamp(1-(q.r-rOut)/260,0,1);g.globalAlpha=al;g.fillStyle='#ffe066';g.beginPath();g.arc(px,py,3,0,7);g.fill();g.fillStyle='#fff';g.fillRect(px-1,py-1,2,2);g.strokeStyle='rgba(255,224,102,.5)';g.lineWidth=2;g.beginPath();g.moveTo(px,py);g.lineTo(px-Math.cos(q.a)*10,py-Math.sin(q.a)*9);g.stroke();}g.globalAlpha=1;}
 M.draw=function(s){const g=ctx;cristae();halo(s);this.drawRing(s);
  if(s.phase==='card'){const st=MITO_STAGES[Math.min(MITO_STAGES.length-1,s.stage)];rect('#050c1aee',70,64,500,168);rect('#ffb470',70,64,500,3);text(st.guide[0],320,90,11,'#ffd2a0','center');st.guide.slice(1).forEach((l,i)=>text(l,320,120+i*18,9,'#e8f6ff','center'));text('Press Z, tap or click to start',320,212,9,'#ffb470','center');return;}
  if(!s.p)return;const p=s.p,ents=[];
  for(const v of s.vir){if(v.hp<=0)continue;
   if(v.state==='fly'){const k=v.fly,sx=v.x+Math.cos(v.a)*140*k,sy=v.y+Math.sin(v.a)*140*k-120*k;g.fillStyle='#00000066';g.beginPath();g.ellipse(v.x,v.y,14*(1-k*.5),5,0,0,7);g.fill();g.strokeStyle='rgba(255,80,110,'+(.6*(1-k))+')';g.lineWidth=1.5;g.beginPath();g.arc(v.x,v.y,10+12*k,0,7);g.stroke();
    ents.push({y:sy,d:()=>{const gl=g.createRadialGradient(sx,sy-20,2,sx,sy-20,30);gl.addColorStop(0,'rgba(190,120,255,.5)');gl.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gl;g.beginPath();g.arc(sx,sy-20,30,0,7);g.fill();tdEnemy('miniphage',3,sx,sy,1,v.boss?1.05:.56);}});continue;}
   ents.push({y:v.y,d:()=>{const gl=g.createRadialGradient(v.x,v.y-18,2,v.x,v.y-18,v.boss?40:28);gl.addColorStop(0,v.state==='on'?'rgba(255,60,90,.45)':'rgba(190,120,255,.35)');gl.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gl;g.beginPath();g.arc(v.x,v.y-18,v.boss?40:28,0,7);g.fill();
    tdEnemy('miniphage',v.state==='on'?2+Math.floor(v.walk)%2:0,v.x,v.y,v.x<RING.x?1:-1,v.boss?1.05:.56,v.hurt>0?.5:1);
    if(v.state==='on'){g.strokeStyle='rgba(255,60,90,'+(.5+.4*Math.sin(clock*10))+')';g.lineWidth=2;g.beginPath();g.arc(v.x,v.y,v.boss?24:14,0,7);g.stroke();for(let i=0;i<3;i++){const a=clock*6+i*2.1;rect('#ff5d78',v.x+Math.cos(a)*9-1,v.y+Math.sin(a)*4-1,2,2);}}
    }});}
  ents.push({y:p.y,d:()=>tdRanger(p.x,p.y,p.face,p.act>0?(p.act>.22?4:p.act>.12?6:7):(keys.size||s.held?[1,2,3][Math.floor(p.walk)%3]:0),.62)});
  ents.sort((a,b)=>a.y-b.y).forEach(e=>e.d());
  if(p.act>.1&&p.act<.24){g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=3;g.beginPath();g.arc(p.x+p.face*20,p.y-24,22,p.face>0?-1:Math.PI-.6,p.face>0?.6:Math.PI+1);g.stroke();}
  for(const f of s.fx)if(f.kind==='shock'){const k=f.t/f.dur;g.strokeStyle='rgba(255,211,107,'+(1-k)+')';g.lineWidth=4*(1-k)+1;g.beginPath();g.arc(f.x,f.y,8+60*k,0,7);g.stroke();}
  shfxPops(s);
  const big=s.vir.find(v=>v.boss&&v.hp>0&&v.state!=='fly');if(big)arcadeBossBar('GIANT HACKER',big.hp,big.max);
  const k=clamp(this.atp(s),0,1);rect('#06101ecc',W-236,H-30,228,22);text('ATP →',W-228,H-15,8,'#ffd2a0');text('CELL',W-190,H-15,8,'#9effc4');rect('#ff5d78',W-156,H-23,110,8);rect('#9effc4',W-156,H-23,110*k,8);text('VIRUS',W-42,H-15,8,'#ffb0c0');
  if(s.held)shooterCrosshair(s,'#ffd2a0');};
})();

/* ---------- Mitosis (first-person laser) ---------- */
(function(){const X=SHOOTERS.mitosis;if(!X)return;const pr=X.press,up=X.update;
 X.press=function(s,byPointer){const hp=s.targets.map(t=>t.hp);pr.call(this,s,byPointer);if(s.phase!=='fight')return;s.recoil=.15;
  s.targets.forEach((t,i)=>{if(hp[i]>0&&t.hp<=0&&t.tumor){const [x,y]=this.center(t);shfxKill(s,x,y,'#c58cff',60,false);for(let n=0;n<6;n++)s.fx.push({kind:'bleb',x,y,vx:(Math.random()-.5)*120,vy:(Math.random()-.5)*120-40,t:0,dur:.6,r:3+Math.random()*4});}
   else if(hp[i]>t.hp&&t.tumor){const [x,y]=this.center(t);s.fx.push({kind:'pop',x,y:y-14,t:0,dur:.6,txt:'HIT',color:'#e6c8ff'});}
   else if(!t.tumor&&t.hurt>=.39){const [x,y]=this.center(t);s.fx.push({kind:'nope',x,y,t:0,dur:.7});s.combo=0;s.comboT=0;}});};
 X.update=function(s,dt){up.call(this,s,dt);s.recoil=Math.max(0,(s.recoil||0)-dt);s.comboT=Math.max(0,(s.comboT||0)-dt);if(!s.comboT)s.combo=0;for(const f of s.fx)if(f.kind==='bleb'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=200*dt;}};
 X.draw=function(s){shooterBackdrop('197,140,255');const c=TUMOR_STAGES[Math.min(2,s.stage)],g=ctx;
  const order=s.targets.filter(t=>t.hp>0).sort((a,b)=>b.z-a.z);
  for(const t of order){const q=shProj(t.lx,t.z),[cx,cy]=this.center(t),bob=t.tumor?Math.sin(t.ph*4)*3*q.s:0,r=30*q.s;
   g.fillStyle='#04070f66';g.beginPath();g.ellipse(q.x,q.y,26*q.s,6*q.s,0,0,7);g.fill();
   const gl=g.createRadialGradient(cx,cy,r*.5,cx,cy,r*1.7);gl.addColorStop(0,t.tumor?'rgba(197,140,255,.35)':'rgba(255,190,220,.25)');gl.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gl;g.beginPath();g.arc(cx,cy,r*1.7,0,7);g.fill();
   this.drawCell(cx,cy+bob,r,t,c.feature,Math.min(1,(1-t.z)*2.4+.45));
   // a few organelles inside each cell, so they read as cells and not blobs
   if(r>9){g.globalAlpha=Math.min(1,(1-t.z)*2.4+.45);for(let i=0;i<3;i++){const a=t.seed+i*2.1,rr=r*.62;g.fillStyle=i===0?'#f6b46e':'#ffffffaa';g.beginPath();g.ellipse(cx+Math.cos(a)*rr,cy+bob+Math.sin(a)*rr*.8,r*.11,r*.06,a,0,7);g.fill();}g.globalAlpha=1;}
   if(t.tumor&&t.split>0){g.strokeStyle='rgba(255,120,200,'+(.4+.4*Math.sin(clock*12))+')';g.lineWidth=1.5;g.setLineDash([3,3]);g.beginPath();g.moveTo(cx,cy-r);g.lineTo(cx,cy+r);g.stroke();g.setLineDash([]);}}
  for(const f of s.fx){const k=f.t/f.dur;
   if(f.kind==='bleb'){g.globalAlpha=1-k;g.fillStyle='#d58ab4';g.beginPath();g.arc(f.x,f.y,f.r*(1-k*.5),0,7);g.fill();g.globalAlpha=1;}
   if(f.kind==='shock'){g.strokeStyle='rgba(197,140,255,'+(1-k)+')';g.lineWidth=4*(1-k)+1;g.beginPath();g.arc(f.x,f.y,8+80*k,0,7);g.stroke();}
   if(f.kind==='nope'){g.strokeStyle='rgba(255,60,90,'+(1-k)+')';g.lineWidth=4;g.beginPath();g.moveTo(f.x-12,f.y-12);g.lineTo(f.x+12,f.y+12);g.moveTo(f.x+12,f.y-12);g.lineTo(f.x-12,f.y+12);g.stroke();text('HEALTHY!',f.x,f.y-20-k*10,9,'#ff9aa8','center');}}
  if(s.phase==='fight')shfxDanger(s);
  // the spindle laser: a bundle of fibers from the Ranger's gauntlet
  const gx=W-74,gy=H-26+(s.recoil||0)*30;
  if(s.beam){const k=1-s.beam.t/.12;for(let i=-2;i<=2;i++){g.strokeStyle=i?'rgba(124,247,223,'+(k*.6)+')':'rgba(230,255,250,'+k+')';g.lineWidth=i?2:4*k+1;g.beginPath();g.moveTo(gx+i*3,gy-14);g.quadraticCurveTo((gx+s.beam.x)/2+i*10,(gy+s.beam.y)/2-20,s.beam.x,s.beam.y);g.stroke();}
   const gl=g.createRadialGradient(s.beam.x,s.beam.y,1,s.beam.x,s.beam.y,24);gl.addColorStop(0,'rgba(255,255,255,'+k+')');gl.addColorStop(1,'rgba(124,247,223,0)');g.fillStyle=gl;g.beginPath();g.arc(s.beam.x,s.beam.y,24,0,7);g.fill();}
  g.fillStyle='#e8eef4';g.strokeStyle='#3a4658';g.lineWidth=2;g.beginPath();g.moveTo(gx-40,H+4);g.lineTo(gx-16,gy-10);g.lineTo(gx+16,gy-10);g.lineTo(gx+40,H+4);g.closePath();g.fill();g.stroke();
  g.fillStyle='#ff5fb0';g.fillRect(gx-12,gy-4,24,6);g.fillStyle='#3ddc84';g.beginPath();g.arc(gx,gy+12,6,0,7);g.fill();
  g.fillStyle='rgba(124,247,223,'+(.5+.4*Math.sin(clock*9))+')';g.beginPath();g.arc(gx,gy-14,6,0,7);g.fill();
  if(s.phase==='fight'||s.phase==='station')shooterCrosshair(s,'#7cf7df');
  shfxPops(s);
  if(s.phase==='card')this.drawGuide(s);};
})();
