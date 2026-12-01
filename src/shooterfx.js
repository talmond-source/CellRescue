/* ---------- Shooter polish (1.1): a livelier first-person view ----------
   Shared: drifting molecules in the tunnel, a danger glow when something gets close, score pop-ups, combos.
   Ribosome: a real two-subunit ribosome cannon with the mRNA running through it, interferon missiles drawn as
   bead chains with a trail, pixel explosions, and three virion types:
     virion   one hit
     capsid   armored (stage 2+): the first hit cracks the protein shell, the second destroys it
     carrier  big (stage 3): bursts into three mini-virions when destroyed */
const SHFX={drift:[],t:0};
function shfxDrift(rgb){const g=ctx;SHFX.t+=1/60;
 if(!SHFX.drift.length)for(let i=0;i<26;i++)SHFX.drift.push({a:Math.random()*Math.PI*2,z:Math.random(),k:Math.random()<.5?0:1,sp:.08+Math.random()*.12,r:Math.random()});
 for(const d of SHFX.drift){d.z+=d.sp/60;if(d.z>1){d.z=0;d.a=Math.random()*Math.PI*2;d.k=Math.random()<.5?0:1;d.r=Math.random();}
  const p=d.z*d.z,x=320+Math.cos(d.a)*(20+420*p),y=SH_HOR+Math.sin(d.a)*(12+260*p),s=1+7*p;g.globalAlpha=Math.min(.75,.15+p);
  if(d.k===0){g.fillStyle='rgba('+rgb+',.55)';g.beginPath();g.arc(x,y,s*1.3,0,7);g.fill();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(x-s*.4,y-s*.4,s*.45,0,7);g.fill();}
  else{g.strokeStyle='rgba(160,220,255,.5)';g.lineWidth=Math.max(1,s*.35);g.beginPath();for(let j=0;j<4;j++){const xx=x+(j-1.5)*s*1.4;g.lineTo(xx,y+Math.sin(d.r*9+j)*s*.6);}g.stroke();}}
 g.globalAlpha=1;}
function shfxDanger(s){const near=s.targets.reduce((m,t)=>t.hp>0?Math.min(m,t.z):m,1);if(near>.32)return;
 const k=(.32-near)/.32*(.55+.45*Math.sin(clock*14)),g=ctx,grd=g.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,W*.62);
 grd.addColorStop(0,'rgba(255,40,80,0)');grd.addColorStop(1,'rgba(255,40,80,'+(.45*k)+')');g.fillStyle=grd;g.fillRect(0,0,W,H);
 if(Math.sin(clock*7)>0)text('⚠ VIRIONS CLOSE',W/2,52,10,'#ff8fa6','center');}
function shfxPops(s){for(const f of s.fx)if(f.kind==='pop'){const k=f.t/f.dur;ctx.globalAlpha=1-k;text(f.txt,f.x,f.y-24*k,f.big?12:9,f.color||'#fff3b0','center');ctx.globalAlpha=1;}
 if(s.combo>1&&s.comboT>0){const k=Math.min(1,s.comboT);ctx.globalAlpha=k;text('COMBO ×'+s.combo,W-16,58,12,'#ffd36b','right');ctx.globalAlpha=1;}}
function shfxKill(s,x,y,color,pts,add=true){s.combo=(s.comboT>0?s.combo||0:0)+1;s.comboT=2.2;const bonus=s.combo>1?Math.min(5,s.combo)*10:0;run.score+=(add?pts:0)+bonus;
 s.fx.push({kind:'pop',x,y:y-10,t:0,dur:.8,txt:'+'+(pts+bonus),big:s.combo>2});
 burst(x,y,color,18);burst(x,y,'#ffffff',6);s.fx.push({kind:'shock',x,y,t:0,dur:.4});shake=Math.max(shake,4);}

/* the backdrop every shooter shares gets the drifting molecules */
shooterBackdrop=function(rgb){const g=ctx;   // brighter than before: the cell city stays visible behind the tunnel
 if(environment&&environment.width){const bgW=H*environment.width/environment.height;g.globalAlpha=.75;g.drawImage(environment,(W-bgW)/2+Math.sin(clock*.3)*6,0,bgW,H);g.globalAlpha=1;}
 const grd=g.createRadialGradient(320,SH_HOR,8,320,SH_HOR,460);grd.addColorStop(0,'rgba(255,240,200,.12)');grd.addColorStop(.5,'rgba(8,16,34,.25)');grd.addColorStop(1,'rgba(4,7,18,.7)');g.fillStyle=grd;g.fillRect(0,0,W,H);
 for(let i=0;i<9;i++){const z=1-((i/9+clock*.09)%1),q=shProj(0,z),rw=30+300*q.p+40,rh=(q.y-SH_HOR)+60*q.p+14;g.strokeStyle='rgba('+rgb+','+(.1+.35*q.p)+')';g.lineWidth=1+2.5*q.p;g.beginPath();g.ellipse(320,SH_HOR+(q.y-SH_HOR)*.35,rw,rh,0,0,7);g.stroke();}
 g.strokeStyle='rgba('+rgb+',.2)';g.lineWidth=1;for(let i=-6;i<=6;i++){g.beginPath();g.moveTo(320,SH_HOR);g.lineTo(320+i*120,H);g.stroke();}
 shfxDrift(rgb);};
/* bigger targets, so they read from further away */
shProj=function(lx,z){const p=clamp(1-z,0,1.2);return {x:320+lx*(30+300*p),y:SH_HOR+(SH_GROUND-SH_HOR)*p,s:.3+1.5*p*p,p};};
RIBO_WAVES[0].count=10;RIBO_WAVES[0].every=1.1;RIBO_WAVES[1].count=14;RIBO_WAVES[1].every=.8;

/* ---------- Ribosome ---------- */
(function(){const R=SHOOTERS.ribosome,plainPress=R.press;
 /* in the story: translate the missile once, at the start; stages 2 and 3 go straight to the shooting */
 const plainIntro=R.stageIntro,plainBegin=R.begin,story=()=>typeof EMBED!=='undefined'&&!!EMBED;
 R.stageIntro=function(s,i){plainIntro.call(this,s,i);if(story()&&i>0)s.card[1]='Your interferon is loaded, and the ribosome keeps making more. Fire at will!';};
 R.begin=function(s){if(story()&&s.stage>0){s.phase='fight';s.ammo=Math.max(s.ammo,12);this.spawnWave(s);updateHUD();return;}plainBegin.call(this,s);};
 const VKIND=[['virion'],['virion','virion','capsid'],['virion','capsid','carrier','virion']];
 R.spawnOne=function(s,w,extra){const pool=VKIND[s.stage]||VKIND[0],kind=extra?.kind||pool[(Math.random()*pool.length)|0];
  s.targets.push(Object.assign({lx:(Math.random()*2-1)*.85,z:1,ph:Math.random()*6,zig:w.zig,speed:w.speed*(.85+Math.random()*.3),kind,hp:kind==='capsid'||kind==='carrier'?2:1,hit:0,size:kind==='carrier'?1.4:kind==='mini'?.6:1},extra||{}));};
 const plainSpawnWave=R.spawnWave;
 R.spawnWave=function(s){plainSpawnWave.call(this,s);s.targets.forEach((t,i)=>{t.kind=s.stage<2?'virion':i%7===3?'carrier':i%4===1?'capsid':'virion';t.hp=t.kind==='virion'?1:2;t.hit=0;t.size=t.kind==='carrier'?1.4:1;});};
 R.press=function(s,byPointer){const before=s.ammo;plainPress.call(this,s,byPointer);if(s.phase==='fight'&&s.ammo<before){s.recoil=.18;s.muzzle=.12;const sh=s.shots[s.shots.length-1];if(sh){sh.y0=H-60;sh.dur=.3;}}};
 R.update=function(s,dt){
  if(s.phase==='build'){const b=s.build;b.shake=Math.max(0,b.shake-dt);if(s.pointer){const g=wheelGroupAt(s.aim.x,s.aim.y);if(g>=0)b.sel=g;}
   if(b.done){b.done+=dt;if(b.done>1.3){s.ammo+=12;s.phase='fight';toast('Fire interferon at the virions! (aim and click, or arrows + Z)',3);updateHUD();}}return;}
  if(s.phase!=='fight')return;const w=RIBO_WAVES[s.stage];
  s.recoil=Math.max(0,(s.recoil||0)-dt);s.muzzle=Math.max(0,(s.muzzle||0)-dt);s.comboT=Math.max(0,(s.comboT||0)-dt);if(!s.comboT)s.combo=0;
  if(s.toSpawn>0){s.spawnT-=dt;if(s.spawnT<=0){s.spawnT=w.every;s.toSpawn--;this.spawnOne(s,w);}}
  for(const t of s.targets){if(t.hp<=0)continue;t.z-=t.speed*dt;t.ph+=dt;t.hit=Math.max(0,t.hit-dt);t.lx=clamp(t.lx+Math.sin(t.ph*2)*t.zig*dt,-1,1);
   if(t.z<=0){t.hp=0;for(const o of s.targets)o.z=Math.min(1.1,o.z+.25);shooterBreach(s,'virions reached the cell. Hit them while they are far away.');return;}}
  for(const sh of s.shots){sh.t+=dt;if(sh.t<sh.dur&&Math.random()<.9){const k=sh.t/sh.dur,x=lerpN(sh.x0,sh.x1,k),y=lerpN(sh.y0,sh.y1,k)-Math.sin(k*Math.PI)*30;particles.push({x,y,vx:(Math.random()-.5)*30,vy:(Math.random()-.5)*30+20,life:.3,max:.3,color:Math.random()<.5?'#ff3b3b':'#ff8a8a'});}
   if(sh.t>=sh.dur&&!sh.boom){sh.boom=true;s.fx.push({kind:'boom',x:sh.x1,y:sh.y1,t:0,dur:.35});shake=3;tone(90,.15,'square',.03);let hitAny=false;
    for(const t of [...s.targets]){if(t.hp<=0)continue;const q=shProj(t.lx,t.z),cy=q.y-26*q.s*t.size;if(Math.hypot(q.x-sh.x1,cy-sh.y1)<40+22*q.s*t.size){hitAny=true;t.hp--;t.hit=.25;
      if(t.hp>0){burst(q.x,cy,'#9fe8ff',10);tone(700,.06,'square',.02);s.fx.push({kind:'pop',x:q.x,y:cy-20*q.s,t:0,dur:.6,txt:'CRACK!',color:'#9fe8ff'});continue;}
      shfxKill(s,q.x,cy,t.kind==='carrier'?'#ff7ad9':'#ffd36b',t.kind==='carrier'?120:t.kind==='capsid'?80:50);
      if(t.kind==='carrier')for(let i=0;i<3;i++)this.spawnOne(s,w,{kind:'mini',lx:clamp(t.lx+(i-1)*.22,-1,1),z:Math.min(1,t.z+.08),speed:t.speed*1.35,hp:1,size:.6});}}
    if(!hitAny){s.combo=0;s.comboT=0;}}}
  s.shots=s.shots.filter(x=>x.t<x.dur+.05);
  const alive=s.targets.some(t=>t.hp>0);
  if(!alive&&s.toSpawn<=0){shooterStageClear(s);return;}
  if(s.ammo<=0&&!s.shots.length&&alive){if(typeof EMBED!=='undefined'&&EMBED){s.ammo+=12;toast('The ribosome keeps reading that mRNA: 12 more interferon!',2.5);updateHUD();}else{this.newBuild(s);toast('Out of interferon: translate another missile. The virions hold back while you work.',4);}}};
 function drawVirion(t){const q=shProj(t.lx,t.z),sz=q.s*t.size,art=atlases.miniphage?.[Math.floor(t.ph*4)%2],cy=q.y-26*sz,g=ctx;
  g.globalAlpha=Math.min(1,(1-t.z)*2.4+.45);
  // a soft glow under each virion so it reads against the tunnel
  const glow=g.createRadialGradient(q.x,cy,2,q.x,cy,46*sz);glow.addColorStop(0,t.kind==='carrier'?'rgba(255,90,200,.45)':t.kind==='capsid'?'rgba(120,220,255,.4)':'rgba(190,120,255,.35)');glow.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=glow;g.beginPath();g.arc(q.x,cy,46*sz,0,7);g.fill();
  const bob=Math.sin(t.ph*5)*3*sz;
  if(art&&art.width!==undefined){g.save();g.imageSmoothingEnabled=false;g.drawImage(art,q.x-64*sz,q.y-102*sz+bob,128*sz,112*sz);g.restore();}else{g.fillStyle='#c58cff';g.beginPath();g.arc(q.x,cy,20*sz,0,7);g.fill();}
  if(t.kind==='capsid'||t.kind==='carrier'){const col=t.kind==='carrier'?'255,122,217':'159,232,255';  // a ring of protein subunits (capsomeres) around the shell
   for(let i=0;i<10;i++){const a=i/10*Math.PI*2+t.ph*.8,r=30*sz;g.fillStyle='rgba('+col+','+(t.hp>1?.9:.35)+')';g.beginPath();g.arc(q.x+Math.cos(a)*r,cy+bob+Math.sin(a)*r*.9,Math.max(1.5,3.2*sz),0,7);g.fill();}
   if(t.hp===1){g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=Math.max(1,1.6*sz);g.beginPath();g.moveTo(q.x-14*sz,cy-20*sz);g.lineTo(q.x-3*sz,cy-5*sz);g.lineTo(q.x-9*sz,cy+6*sz);g.lineTo(q.x+5*sz,cy+18*sz);g.stroke();}}
  if(t.hit>0){g.globalAlpha=t.hit/.25*.7;g.fillStyle='#ffffff';g.beginPath();g.arc(q.x,cy+bob,34*sz,0,7);g.fill();}
  g.globalAlpha=1;}
 function drawMissile(sh){const k=Math.min(1,sh.t/sh.dur),x=lerpN(sh.x0,sh.x1,k),y=lerpN(sh.y0,sh.y1,k)-Math.sin(k*Math.PI)*30,s=1.5-k*.9,g=ctx;
  const dx=sh.x1-sh.x0,dy=(sh.y1-sh.y0),L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,cols=['#ff2d3d','#ff5a5a','#d9142a','#ff8080'];
  for(let i=3;i>=0;i--){const bx=x-ux*i*7*s,by=y-uy*i*7*s;g.fillStyle=cols[i];g.beginPath();g.arc(bx,by,4.2*s,0,7);g.fill();g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.arc(bx-1.2*s,by-1.2*s,1.4*s,0,7);g.fill();}
  const gl=g.createRadialGradient(x,y,1,x,y,16*s);gl.addColorStop(0,'rgba(255,70,70,.75)');gl.addColorStop(1,'rgba(255,70,70,0)');g.fillStyle=gl;g.beginPath();g.arc(x,y,16*s,0,7);g.fill();}
 function drawCannon(s){const g=ctx,r=(s.recoil||0)/.18,cx=320,base=H-2+r*8;
  // mRNA ribbon threading through the ribosome, scrolling as it is read
  const off=(clock*40)%16,cols=['#ff6b6b','#ffd36b','#6bd3ff','#9dff7a'];
  for(let i=-1;i<19;i++){const x=cx-150+i*16+off,y=base-30+Math.sin((x+clock*60)/40)*3;g.fillStyle=cols[(i+100)%4];g.fillRect(x-5,y-4,10,8);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x-5,y+2,10,2);}
  g.fillStyle='#3b2a55';g.fillRect(cx-155,base-27,310,3);
  // large subunit
  g.fillStyle='#5a1d0c';g.beginPath();g.ellipse(cx,base,98,48,0,Math.PI,0);g.fill();
  g.fillStyle='#ff8a5c';g.beginPath();g.ellipse(cx,base+2,94,44,0,Math.PI,0);g.fill();
  g.fillStyle='#ffb38a';g.beginPath();g.ellipse(cx-26,base-14,40,16,-.2,Math.PI,0);g.fill();
  g.fillStyle='rgba(90,29,12,.45)';for(let i=0;i<7;i++){g.beginPath();g.arc(cx-70+i*23,base-8-(i%2)*7,4,0,7);g.fill();}
  // small subunit on top, with the exit tunnel as the barrel
  g.fillStyle='#5a1d0c';g.beginPath();g.ellipse(cx,base-40,58,26,0,Math.PI,0);g.fill();
  g.fillStyle='#ffc9a3';g.beginPath();g.ellipse(cx,base-39,54,23,0,Math.PI,0);g.fill();
  g.fillStyle='#ffe1c9';g.beginPath();g.ellipse(cx-14,base-50,22,8,-.2,Math.PI,0);g.fill();
  g.fillStyle='#2a0f05';g.beginPath();g.ellipse(cx,base-60,13,6,0,0,7);g.fill();
  if(s.muzzle>0){const k=s.muzzle/.12,gl=g.createRadialGradient(cx,base-64,2,cx,base-64,40*k+10);gl.addColorStop(0,'rgba(255,255,220,.95)');gl.addColorStop(1,'rgba(255,200,80,0)');g.fillStyle=gl;g.beginPath();g.arc(cx,base-64,40*k+10,0,7);g.fill();}
  // interferon left, as beads on the cannon's rim
  for(let i=0;i<Math.min(12,s.ammo);i++){g.fillStyle='#ff3b3b';g.beginPath();g.arc(cx-66+i*12,base-20,4,0,7);g.fill();g.strokeStyle='#7a4a00';g.lineWidth=1;g.stroke();}
  text('INTERFERON ×'+s.ammo,cx,base-76,9,'#ffe1a8','center');}
 R.draw=function(s){shooterBackdrop('255,154,74');
  const order=s.targets.filter(t=>t.hp>0).sort((a,b)=>b.z-a.z);for(const t of order)drawVirion(t);
  for(const sh of s.shots)if(sh.t<sh.dur)drawMissile(sh);
  for(const f of s.fx){const k=f.t/f.dur;
   if(f.kind==='boom'){ctx.fillStyle='rgba(255,59,59,'+(1-k)+')';ctx.beginPath();ctx.arc(f.x,f.y,10+50*k,0,7);ctx.fill();ctx.strokeStyle='rgba(255,255,255,'+(1-k)+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(f.x,f.y,14+60*k,0,7);ctx.stroke();text('IFN',f.x,f.y+4,9,'#ffffff','center');}
   if(f.kind==='shock'){ctx.strokeStyle='rgba(255,122,217,'+(1-k)+')';ctx.lineWidth=4*(1-k)+1;ctx.beginPath();ctx.arc(f.x,f.y,8+90*k,0,7);ctx.stroke();
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2,r=10+70*k;rect('rgba(220,200,255,'+(1-k)+')',f.x+Math.cos(a)*r-3,f.y+Math.sin(a)*r-3,6,6);}}}
  if(s.phase==='fight')shfxDanger(s);
  drawCannon(s);
  if(s.phase==='fight'||s.phase==='station')shooterCrosshair(s,'#ffd36b');
  shfxPops(s);
  if(s.phase==='build')this.drawWheel(s);
  if(s.phase==='card')shooterCard(s.card[0],'#ffd36b',96),text(s.card[1],W/2,H-128,9,'#e8f6ff','center'),text('Fire, tap or press Z to start',W/2,H-110,9,'#ffd36b','center');};
})();
