/* ---------- Arcade missions (Organelle Rangers story, 1.1) ----------
   Fast arcade versions of the errand-style missions, used when a mission is played from the story
   (embedded mode). Built on the shooter framework: stage cards, three stages, the station bio-scan.
   Shared pieces:
     · a VIRUS METER that climbs with every mistake and slowly drains; full = the stage rewinds
     · two fast stages, then a MINI-BOSS as stage 3
     · combos and score pop-ups (shfxKill / shfxPops), and a star rating for the whole mission
   ARCADE['<ranger>:<zone>'] = a mission definition (same shape as SHOOTERS entries). */
const ARCADE={};
function arcadeKey(){return ranger.id+':'+zone;}
function arcadeOops(s,amt,why,x,y){s.virus=Math.min(1,(s.virus||0)+amt);s.mistakes=(s.mistakes||0)+1;s.combo=0;s.comboT=0;shake=Math.max(shake,6);
 s.fx.push({kind:'flash',t:0,dur:.3,color:'#ff2d55'});tone(120,.22,'sawtooth',.03);if(x!==undefined)s.fx.push({kind:'pop',x,y,t:0,dur:1,txt:'✗',color:'#ff8fa6',big:true});if(why)toast(why,2.6);
 if(s.virus>=1){run.retries++;s.rewinds=(s.rewinds||0)+1;s.virus=0;world.rewind=1.4;s.def.rewind(s);toast('◀◀ REWIND · The virus meter filled up. Try that stage again!',4);}}
function arcadeGood(s,x,y,color,pts){shfxKill(s,x,y,color,pts);s.virus=Math.max(0,(s.virus||0)-.03);}
function arcadeMeter(s,x=W-180,y=36){const v=s.virus||0,hot=v>.7&&Math.sin(clock*12)>0;rect('#06101ecc',x,y,170,20);text('VIRUS',x+8,y+14,8,hot?'#ffffff':'#ff9aa8');rect('#26364f',x+52,y+6,110,8);rect(hot?'#ff2d55':'#ff5d78',x+52,y+6,110*v,8);}
function arcadeBossBar(name,hp,max){rect('#06101ecc',W/2-130,36,260,22);text(name,W/2,48,8,'#c6ffb0','center');rect('#26364f',W/2-110,51,220,4);rect('#7cff6b',W/2-110,51,220*Math.max(0,hp)/max,4);}
function arcadeStars(s){const m=(s?.mistakes||0)+run.answers.filter(a=>!a.correct).length,r=run.retries||0;return m<=2&&r===0?3:m<=6&&r<=1?2:1;}

/* ---------- Nucleus · PORE PATROL ----------
   Three nuclear pores, three lanes of cargo heading for them. You stand guard at the pores.
   USE exports finished mRNA (it has a 5' cap and a poly-A tail), ATTACK smashes viral RNA,
   BLASTER sends unfinished pre-mRNA (introns still in) and DNA back into the nucleus. DNA never leaves.
   One wave (stages:1), no mini-boss: mRNA and viral RNA first, then pre-mRNA and DNA join in. */
const PORE_LANES=[118,206,294],PORE_X=150,GUARD_X=184;
const PORE_STAGES=[
 {goal:16,every:[2.2,1.3],speed:[40,54],mix:{mrna:.6,viral:.4},mix2:{mrna:.36,viral:.26,pre:.22,dna:.16},mixAt:.3,
  guide:['PORE PATROL · 16 CARGO','Finished mRNA (gold 5′ cap + poly-A tail) → USE sends it out to the ribosomes.','Viral RNA (green, no cap) → ATTACK smashes it.','Unfinished pre-mRNA (grey intron loops) or DNA → BLASTER sends it back.']}];
ARCADE['nucleus:2']={
 noBreach:true,stages:1,
 controls:'Arcade mode! Up and down move you between the three pores (or tap a lane). USE sends finished mRNA out, ATTACK smashes viral RNA, and BLASTER sends unfinished RNA and DNA back.',
 line:'The virus is trying to sneak its RNA out through the nuclear pores. I am the pore patrol: only finished mRNA leaves this nucleus.',
 hud:s=>'Sorted '+(s.done||0)+'/'+PORE_STAGES[0].goal,
 stageIntro(s){s.phase='card';},
 begin(s){s.phase='fight';this.setup(s);},
 rewind(s){this.setup(s);},
 setup(s){const st=PORE_STAGES[0];s.told2=false;s.spawned=0;s.lane=1;s.ly=PORE_LANES[1];s.act=0;s.actKind='';s.cargo=[];s.done=0;s.spawnT=.6;s.t0=s.t;s.virus=s.virus||0;s.lastLane=-1;
  s.boss=st.boss?{hp:14,max:14,lane:0,x:W+60,state:'wait',t:1.5,hurt:0}:null;},
 control(s,dt){const up=taps.has('ArrowUp'),dn=taps.has('ArrowDown');
  if(up)s.lane=Math.max(0,s.lane-1);if(dn)s.lane=Math.min(2,s.lane+1);
  if(s.held&&s.pointer){let best=0;PORE_LANES.forEach((y,i)=>{if(Math.abs(s.aim.y-(y-14))<Math.abs(s.aim.y-(PORE_LANES[best]-14)))best=i;});s.lane=best;}
  s.ly+=(PORE_LANES[s.lane]-s.ly)*Math.min(1,dt*18);
  if(taps.has('KeyE'))this.act(s,'use');if(taps.has('KeyZ'))this.act(s,'attack');if(taps.has('KeyX'))this.act(s,'blast');},
 press(){},
 pick(s){const st=PORE_STAGES[0],late=s.done>=st.goal*st.mixAt,r=Math.random();let a=0;
  if(late&&!s.told2){s.told2=true;toast('New cargo! Pre-mRNA (grey intron loops) and DNA → BLASTER sends them back into the nucleus.',4);}
  for(const [k,v] of Object.entries(late?st.mix2:st.mix)){a+=v;if(r<a)return k;}return 'mrna';},
 front(s){return s.cargo.filter(c=>c.lane===s.lane&&!c.gone&&c.x<GUARD_X+92).sort((a,b)=>a.x-b.x)[0];},
 act(s,kind){if(s.phase!=='fight')return;s.act=.22;s.actKind=kind;
  const y=PORE_LANES[s.lane];
  if(kind==='attack'&&s.boss&&s.boss.state==='charge'&&s.boss.lane===s.lane&&s.boss.x<GUARD_X+150){const b=s.boss;b.hp--;b.hurt=.18;b.x=Math.min(W+40,b.x+26);shake=5;burst(b.x,y-14,'#7cff6b',10);tone(240,.07,'square',.03);
   if(b.hp<=0){b.state='dead';shfxKill(s,b.x,y-14,'#7cff6b',400);s.fx.push({kind:'pop',x:W/2,y:120,t:0,dur:1.6,txt:'THE VIRAL MESSAGE IS DESTROYED!',color:'#c6ffb0',big:true});setTimeout(()=>{if(world.shooter===s&&s.phase==='fight')shooterStageClear(s);},900);}return;}
  const c=this.front(s);if(!c){tone(300,.04,'triangle',.015);return;}
  const right={use:'mrna',attack:'viral',blast:['pre','dna']}[kind];const ok=Array.isArray(right)?right.includes(c.kind):right===c.kind;
  if(ok){c.gone=kind;c.t=0;arcadeGood(s,c.x,y-30,{mrna:'#ffd36b',viral:'#7cff6b',pre:'#cfd8e8',dna:'#8fb8ff'}[c.kind],c.kind==='viral'?60:40);s.done++;
   if(kind==='use')tone(760,.08,'triangle');else if(kind==='blast')tone(520,.08,'square',.02);
   if(s.done>=PORE_STAGES[0].goal)setTimeout(()=>{if(world.shooter===s&&s.phase==='fight')shooterStageClear(s);},500);}
  else{c.gone='bad';c.t=0;arcadeOops(s,.1,{use:{viral:'You exported viral RNA! Green, no cap = virus. ATTACK it.',pre:'Not finished: it still has introns. BLASTER sends it back to be spliced.',dna:'DNA never leaves the nucleus! BLASTER it back.'},attack:{mrna:'That was the cell’s own message! Finished mRNA (cap + tail) → USE.',pre:'Don’t smash the cell’s own RNA. Unfinished → BLASTER.',dna:'Don’t smash the genome! DNA → BLASTER.'},blast:{mrna:'That mRNA was finished (cap + tail). USE to export it.',viral:'Bounced viral RNA comes right back. ATTACK it!'}}[kind][c.kind],c.x,y-30);}},
 update(s,dt){if(s.phase!=='fight')return;const st=PORE_STAGES[0],k=st.goal?Math.min(1,s.done/st.goal):Math.min(1,(s.t-s.t0)/60);
  s.act=Math.max(0,s.act-dt);s.comboT=Math.max(0,(s.comboT||0)-dt);if(!s.comboT)s.combo=0;s.virus=Math.max(0,(s.virus||0)-dt*.03);
  s.spawnT-=dt;if(s.spawnT<=0&&(!st.goal||s.done+s.cargo.filter(c=>!c.gone).length<st.goal+2)){s.spawnT=lerpN(st.every[0],st.every[1],k)*(.8+Math.random()*.4);
   const free=[0,1,2].filter(l=>!s.cargo.some(c=>c.lane===l&&!c.gone&&c.x>W-110));if(!free.length){s.spawnT=.25;}else{let lane=free[(Math.random()*free.length)|0];if(lane===s.lastLane&&free.length>1&&Math.random()<.6)lane=free.find(l=>l!==s.lastLane);s.lastLane=lane;
   s.spawned=(s.spawned||0)+1;s.cargo.push({kind:this.pick(s),lane,x:s.spawned<=2?W-200+s.spawned*60:W+30,v:lerpN(st.speed[0],st.speed[1],k)*(.9+Math.random()*.2),ph:Math.random()*6,gone:'',t:0});}}
  for(const c of s.cargo){c.ph+=dt;if(c.gone){c.t+=dt;if(c.gone==='use')c.x-=260*dt;if(c.gone==='blast')c.x+=320*dt;continue;}
   c.x-=c.v*dt;if(c.x<=PORE_X+6){const y=PORE_LANES[c.lane];
    if(c.kind==='mrna'){c.gone='use';c.t=0;s.combo=0;s.virus=Math.min(1,s.virus+.02);s.fx.push({kind:'pop',x:PORE_X+20,y:y-34,t:0,dur:.8,txt:'unchecked',color:'#ffd9a0'});}
    else{c.gone='leak';c.t=0;arcadeOops(s,c.kind==='viral'?.12:.1,c.kind==='viral'?'Viral RNA slipped out through the pore!':c.kind==='dna'?'DNA leaked out of the nucleus!':'Unfinished RNA slipped out!',PORE_X,y-30);}}}
  s.cargo=s.cargo.filter(c=>!c.gone||c.t<.6);
  const b=s.boss;if(b&&b.state!=='dead'){b.hurt=Math.max(0,b.hurt-dt);
   if(b.state==='wait'){b.t-=dt;if(b.t<=0){b.state='warn';b.t=1.1;b.lane=(Math.random()*3)|0;b.x=W+60;}}
   else if(b.state==='warn'){b.t-=dt;if(b.t<=0){b.state='charge';}}
   else if(b.state==='charge'){b.x-=(35+(1-b.hp/b.max)*20)*dt;if(b.x<=PORE_X+30){arcadeOops(s,.15,'The viral message rammed the pore! Stand in its lane and ATTACK.',PORE_X+30,PORE_LANES[b.lane]-30);b.state='wait';b.t=1.2;b.x=W+60;}}}},
 // the cargo, drawn as the molecules really look: RNA is ONE strand (a backbone with bases on one side),
 // DNA is the double helix. Bases: A green, U red, G blue, C yellow (T purple on DNA).
 drawCargo(c,y){const g=ctx,x=c.x,al=c.gone?Math.max(0,1-c.t/.6):1,yc=y-14+Math.sin(c.ph*6)*1.5,L=104;g.globalAlpha=al;
  c.seq=c.seq||Array.from({length:20},()=>(Math.random()*4)|0);
  const BASE=['#4fd16b','#ff5d5d','#4f8dff','#ffd84a'],bb=(i)=>yc+Math.sin(i*.5+c.ph*4)*2.2;
  const strand=(x0,x1,dark,light)=>{g.lineCap='round';for(const [col,wd] of [[dark,6],[light,3]]){g.strokeStyle=col;g.lineWidth=wd;g.beginPath();for(let xx=x0;xx<=x1;xx+=3){const yy=bb((xx-x)/6);xx===x0?g.moveTo(xx,yy):g.lineTo(xx,yy);}g.stroke();}};
  const peg=(xx,col,len=8)=>{const yy=bb((xx-x)/6);g.strokeStyle='#120a1e';g.lineWidth=4.5;g.beginPath();g.moveTo(xx,yy+2);g.lineTo(xx,yy+len+1);g.stroke();g.strokeStyle=col;g.lineWidth=2.6;g.beginPath();g.moveTo(xx,yy+2);g.lineTo(xx,yy+len);g.stroke();};
  if(c.kind==='dna'){ // the double helix: two backbones winding round each other, base-pair rungs between
   for(let i=0;i<16;i++){const xx=x+6+i*6.2,a=i*.55+c.ph*3,y1=yc+Math.sin(a)*9,y2=yc-Math.sin(a)*9,k=c.seq[i]%4;
    g.strokeStyle=['#4fd16b','#b07cff','#4f8dff','#ffd84a'][k];g.lineWidth=2.6;g.beginPath();g.moveTo(xx,y1);g.lineTo(xx,(y1+y2)/2);g.stroke();g.strokeStyle=['#b07cff','#4fd16b','#ffd84a','#4f8dff'][k];g.beginPath();g.moveTo(xx,(y1+y2)/2);g.lineTo(xx,y2);g.stroke();}
   for(const [ph,dark,light] of [[0,'#1b2a66','#6f9bff'],[Math.PI,'#3b1966','#d0a8ff']])for(const [col,wd] of [[dark,6],[light,3]]){g.strokeStyle=col;g.lineWidth=wd;g.beginPath();for(let i=0;i<=31;i++){const xx=x+6+i*3.1,yy=yc+Math.sin(i*.275+c.ph*3+ph)*9;i?g.lineTo(xx,yy):g.moveTo(xx,yy);}g.stroke();}
   text('DNA',x+56,yc-17,7,'#c9d8ff','center');g.globalAlpha=1;return;}
  if(c.kind==='viral'){ // viral RNA: a green strand with no cap, led by a spiky viral blob
   strand(x+8,x+L,'#123d18','#7dff6a');for(let i=0;i<14;i++)peg(x+14+i*6.4,['#9dff7a','#3ddc84','#c6ff5a','#5aff9e'][c.seq[i]%4]);
   const gl=g.createRadialGradient(x+50,yc,2,x+50,yc,58);gl.addColorStop(0,'rgba(124,255,107,.28)');gl.addColorStop(1,'rgba(124,255,107,0)');g.fillStyle=gl;g.beginPath();g.arc(x+50,yc,58,0,7);g.fill();
   for(let i=0;i<8;i++){const a=i*.785+c.ph*2;g.strokeStyle='#123d18';g.lineWidth=4;g.beginPath();g.moveTo(x+Math.cos(a)*8,yc+Math.sin(a)*8);g.lineTo(x+Math.cos(a)*14,yc+Math.sin(a)*14);g.stroke();g.strokeStyle='#c6ffb0';g.lineWidth=2;g.stroke();g.fillStyle='#e8ffd8';g.beginPath();g.arc(x+Math.cos(a)*14,yc+Math.sin(a)*14,1.8,0,7);g.fill();}
   g.fillStyle='#1f6b33';g.strokeStyle='#0b2410';g.lineWidth=2;g.beginPath();g.arc(x,yc,8.5,0,7);g.fill();g.stroke();g.fillStyle='#3ddc84';g.beginPath();g.arc(x-2,yc-2,3.5,0,7);g.fill();
   rect('#ff2d55',x-4,yc-2,2.5,2.5);rect('#ff2d55',x+1.5,yc-2,2.5,2.5);g.globalAlpha=1;return;}
  // mRNA and pre-mRNA: the 5' cap, the coding strand, then the poly-A tail (finished) or intron loops (unfinished)
  const pre=c.kind==='pre',tail=pre?L:L-30;
  strand(x+6,x+L-(pre?0:2),'#3a2410','#f6e6b8');
  if(pre){ // two introns looped out above the strand: grey bases that still have to be spliced out
   for(const [x0,x1] of [[x+24,x+46],[x+62,x+84]]){const mx=(x0+x1)/2,r=(x1-x0)/2;for(const [col,wd] of [['#2a2f3a',6],['#aab4c6',3]]){g.strokeStyle=col;g.lineWidth=wd;g.beginPath();g.arc(mx,bb((mx-x)/6)-1,r,Math.PI,0);g.stroke();}
    for(let k=1;k<6;k++){const a=Math.PI+k/6*Math.PI,px=mx+Math.cos(a)*r,py=bb((mx-x)/6)-1+Math.sin(a)*r,qx=mx+Math.cos(a)*(r-6),qy=bb((mx-x)/6)-1+Math.sin(a)*(r-6);g.strokeStyle='#c8d0dc';g.lineWidth=2.4;g.beginPath();g.moveTo(px,py);g.lineTo(qx,qy);g.stroke();}}
   for(const xx of [x+14,x+20,x+52,x+58,x+92,x+98])peg(xx,BASE[c.seq[(xx|0)%20]%4]);
   text('introns',x+54,yc-28,6,'#c8d0dc','center');}
  else{for(let i=0;i<11;i++)peg(x+14+i*6.4,BASE[c.seq[i]%4]);
   for(let i=0;i<5;i++)peg(x+tail+4+i*5.5,'#4fd16b',6);   // poly-A tail: a run of identical A's
   text('AAAA',x+tail+15,yc-9,6,'#d9ffe0','center');}
  // the 5' cap: a methylated G, drawn as a gold cap on the front end
  g.fillStyle='#ffd36b';g.strokeStyle='#5a3600';g.lineWidth=2;g.beginPath();g.arc(x+2,yc,7,0,7);g.fill();g.stroke();g.fillStyle='#fff2c4';g.beginPath();g.arc(x,yc-2.5,2.4,0,7);g.fill();
  text("5′",x+2,yc-10,6,'#ffe6a0','center');
  g.globalAlpha=1;},
 draw(s){const g=ctx,st=PORE_STAGES[0];s.cargo=s.cargo||[];s.ly=s.ly??PORE_LANES[1];s.lane=s.lane??1;s.act=s.act||0;
  // nucleoplasm: the painted city dimmed purple, chromatin fibres (DNA wound on nucleosomes) drifting behind, the nucleolus glowing
  if(environment&&environment.width){const bgW=H*environment.width/environment.height;g.globalAlpha=.5;g.drawImage(environment,(W-bgW)/2,0,bgW,H);g.globalAlpha=1;}
  const gr=g.createLinearGradient(0,0,W,0);gr.addColorStop(0,'rgba(18,30,36,.92)');gr.addColorStop(.25,'rgba(24,10,44,.62)');gr.addColorStop(1,'rgba(36,14,60,.55)');g.fillStyle=gr;g.fillRect(0,0,W,H);
  const nl=g.createRadialGradient(W-70,52,6,W-70,52,110);nl.addColorStop(0,'rgba(255,170,90,.32)');nl.addColorStop(.5,'rgba(200,90,160,.14)');nl.addColorStop(1,'rgba(200,90,160,0)');g.fillStyle=nl;g.beginPath();g.arc(W-70,52,110,0,7);g.fill();
  for(let f=0;f<5;f++){const y0=74+f*58,drift=Math.sin(clock*.3+f)*10;g.strokeStyle='rgba(190,134,255,.16)';g.lineWidth=2;g.beginPath();
   for(let xx=PORE_X+20;xx<W+10;xx+=6){const yy=y0+Math.sin(xx*.03+f*2+clock*.4)*10+drift;xx===PORE_X+20?g.moveTo(xx,yy):g.lineTo(xx,yy);}g.stroke();
   for(let xx=PORE_X+40+f*17;xx<W;xx+=44){const yy=y0+Math.sin(xx*.03+f*2+clock*.4)*10+drift;g.fillStyle='rgba(190,134,255,.22)';g.beginPath();g.arc(xx,yy,5,0,7);g.fill();g.strokeStyle='rgba(225,200,255,.22)';g.lineWidth=1;g.beginPath();g.ellipse(xx,yy,6.5,3,.4,0,7);g.stroke();}}
  // the cytoplasm side: a strip of rough ER and ribosomes (big + small subunit) waiting for mRNA
  g.fillStyle='rgba(255,140,90,.10)';g.fillRect(0,0,PORE_X-34,H);
  g.strokeStyle='rgba(255,150,110,.35)';g.lineWidth=5;g.beginPath();for(let yy=0;yy<=H;yy+=6){const xx=14+Math.sin(yy*.05+clock*.5)*5;yy?g.lineTo(xx,yy):g.moveTo(xx,yy);}g.stroke();
  for(let i=0;i<7;i++){const x0=62+(i%2)*28,y0=34+i*48+Math.sin(clock*1.2+i)*3;g.fillStyle='#c9663e';g.strokeStyle='#3a1508';g.lineWidth=1.5;g.beginPath();g.ellipse(x0,y0,11,8,0,0,7);g.fill();g.stroke();g.fillStyle='#f3a77a';g.beginPath();g.ellipse(x0+1,y0-8,8,4.5,0,0,7);g.fill();g.stroke();g.fillStyle='#ffd2b0';g.beginPath();g.arc(x0-3,y0-2,2.4,0,7);g.fill();}
  // cargo lanes: guided tracks with chevrons flowing toward the pores
  PORE_LANES.forEach((y,i)=>{const on=i===s.lane,lg=g.createLinearGradient(PORE_X,0,W,0);lg.addColorStop(0,on?'rgba(124,247,223,.22)':'rgba(190,134,255,.10)');lg.addColorStop(1,on?'rgba(124,247,223,.04)':'rgba(190,134,255,.02)');g.fillStyle=lg;g.fillRect(PORE_X,y-36,W-PORE_X,44);
   g.strokeStyle=on?'rgba(124,247,223,.55)':'rgba(190,134,255,.25)';g.lineWidth=1;for(const yy of [y-36,y+8]){g.beginPath();g.moveTo(PORE_X,yy);g.lineTo(W,yy);g.stroke();}
   for(let k=0;k<9;k++){const xx=W-((clock*40+k*64)%(W-PORE_X))-10,yy=y-14;g.strokeStyle=on?'rgba(124,247,223,.28)':'rgba(190,134,255,.14)';g.lineWidth=2;g.beginPath();g.moveTo(xx+6,yy-6);g.lineTo(xx,yy);g.lineTo(xx+6,yy+6);g.stroke();}
   if(s.boss&&s.boss.state==='warn'&&s.boss.lane===i&&Math.sin(clock*16)>0){g.fillStyle='rgba(255,45,85,.25)';g.fillRect(PORE_X,y-36,W-PORE_X,44);text('⚠',W-24,y-8,14,'#ff8fa6','center');}});
  // the nuclear envelope: TWO lipid bilayers (heads out, tails in) with the space between them, fused round each pore
  const OUT=PORE_X-30,INN=PORE_X-10,gap=(yy)=>PORE_LANES.some(y=>yy>y-38&&yy<y+10);
  g.fillStyle='rgba(120,70,190,.28)';g.fillRect(OUT,0,INN-OUT,H);
  for(const xm of [OUT,INN])for(let yy=2;yy<H;yy+=5){if(gap(yy))continue;const wob=Math.sin(yy*.08+clock)*0.8;
   g.strokeStyle='#7d58b8';g.lineWidth=1;g.beginPath();g.moveTo(xm-4+wob,yy);g.lineTo(xm-1+wob,yy+1);g.moveTo(xm+4+wob,yy);g.lineTo(xm+1+wob,yy+1);g.stroke();
   g.fillStyle='#e2c8ff';g.beginPath();g.arc(xm-5+wob,yy,1.9,0,7);g.arc(xm+5+wob,yy,1.9,0,7);g.fill();}
  // pore complexes: scaffold rings top and bottom, FG-repeat filaments filling the channel, cytoplasmic filaments, the nuclear basket
  PORE_LANES.forEach((y,i)=>{const cy=y-14,on=i===s.lane,cx=(OUT+INN)/2;
   if(on){const pg=g.createRadialGradient(cx,cy,2,cx,cy,34);pg.addColorStop(0,'rgba(124,247,223,.45)');pg.addColorStop(1,'rgba(124,247,223,0)');g.fillStyle=pg;g.beginPath();g.arc(cx,cy,34,0,7);g.fill();}
   g.fillStyle='rgba(6,4,14,.85)';g.fillRect(OUT-6,cy-17,INN-OUT+12,34);
   for(let k=0;k<5;k++){const yy=cy-14+k*7;g.strokeStyle='rgba(255,226,150,.55)';g.lineWidth=1.2;g.beginPath();for(let xx=OUT-4;xx<=INN+4;xx+=2){const w2=Math.sin(xx*.6+clock*6+k)*2;xx===OUT-4?g.moveTo(xx,yy+w2):g.lineTo(xx,yy+w2);}g.stroke();}
   for(const sy of [-1,1]){const by=cy+sy*22;g.fillStyle='#6a4aa8';g.strokeStyle='#1d0f3a';g.lineWidth=1.5;g.beginPath();g.ellipse(cx,by,17,7,0,0,7);g.fill();g.stroke();
    for(let k=0;k<4;k++){g.fillStyle=k%2?'#b99bff':'#d9c4ff';g.beginPath();g.arc(cx-12+k*8,by-1,3.2,0,7);g.fill();}
    g.strokeStyle='rgba(217,196,255,.7)';g.lineWidth=1.5;for(let k=0;k<2;k++){g.beginPath();g.moveTo(OUT-6,by+k*3-1);g.quadraticCurveTo(OUT-16,by+sy*6+Math.sin(clock*2+k)*3,OUT-24,by+sy*10+k*3);g.stroke();}
    g.strokeStyle='rgba(217,196,255,.55)';g.lineWidth=1.3;for(let k=0;k<2;k++){g.beginPath();g.moveTo(INN+6,by-sy*k*3);g.quadraticCurveTo(INN+18,by-sy*4,INN+24,cy+sy*(4+k*3));g.stroke();}}
   g.strokeStyle='rgba(217,196,255,.7)';g.lineWidth=1.5;g.beginPath();g.ellipse(INN+25,cy,3,8,0,0,7);g.stroke();});
  for(const c of s.cargo)this.drawCargo(c,PORE_LANES[c.lane]);
  // the boss: a giant viral RNA strand with a crown of spikes
  const b=s.boss;if(b&&b.state!=='dead'&&b.state!=='wait'&&b.state!=='warn'){const y=PORE_LANES[b.lane];g.globalAlpha=b.hurt>0?.6:1;
   for(let i=0;i<22;i++){const xx=b.x+16+i*9,yy=y-16+Math.sin(i*.6+clock*7)*6;g.fillStyle=i%3?'#3ddc84':'#b6ff9a';g.beginPath();g.arc(xx,yy,6-i*.12,0,7);g.fill();}
   g.fillStyle='#1f6b33';g.beginPath();g.arc(b.x,y-16,15,0,7);g.fill();for(let i=0;i<10;i++){const a=i*.63+clock*3;g.strokeStyle='#c6ffb0';g.lineWidth=3;g.beginPath();g.moveTo(b.x+Math.cos(a)*15,y-16+Math.sin(a)*15);g.lineTo(b.x+Math.cos(a)*23,y-16+Math.sin(a)*23);g.stroke();}
   rect('#ff2d55',b.x-6,y-22,4,4);rect('#ff2d55',b.x+3,y-22,4,4);g.globalAlpha=1;}
  // the Ranger on guard
  const fr=s.act>0?(s.actKind==='attack'?(s.act>.12?4:6):s.actKind==='blast'?6:4):(Math.abs(s.ly-PORE_LANES[s.lane])>3?2:0);
  tdRanger(GUARD_X,s.ly+6,1,fr,.64);
  if(s.act>0){const y=s.ly-16,k=s.act/.22;if(s.actKind==='use'){g.strokeStyle='rgba(255,211,107,'+k+')';g.lineWidth=3;g.beginPath();g.moveTo(GUARD_X-10,y);g.lineTo(PORE_X-20,y);g.stroke();}
   if(s.actKind==='blast'){g.strokeStyle='rgba(143,184,255,'+k+')';g.lineWidth=4;g.beginPath();g.moveTo(GUARD_X+14,y);g.lineTo(GUARD_X+110,y);g.stroke();}
   if(s.actKind==='attack'){g.strokeStyle='rgba(255,255,255,'+k+')';g.lineWidth=3;g.beginPath();g.arc(GUARD_X+20,y,24,-1,1);g.stroke();}}
  for(const f of s.fx)if(f.kind==='shock'){const k=f.t/f.dur;g.strokeStyle='rgba(255,211,107,'+(1-k)+')';g.lineWidth=4*(1-k)+1;g.beginPath();g.arc(f.x,f.y,8+60*k,0,7);g.stroke();}
  arcadeMeter(s);if(b&&b.state!=='dead'&&s.phase==='fight')arcadeBossBar('THE VIRAL MESSAGE',b.hp,b.max);
  if(s.phase==='fight'){rect('#06101ecc',W-180,58,170,18);text(this.hud(s),W-95,71,8,'#e8f6ff','center');}
  // a legend, so nobody has to memorize the colors
  if(s.phase==='fight'){rect('#06101ebb',PORE_X+4,H-26,W-PORE_X-200,20);text('USE: cap + tail · ATTACK: green viral · BLASTER: introns / DNA',PORE_X+12,H-12,7,'#cfe4f0');}
  shfxPops(s);
  if(s.phase==='card')shooterCard(st.guide,'#be86ff',96),text('Tap or press B to start',W/2,H-40,9,'#be86ff','center');}
};

/* ---------- hooking arcade missions into the zone builder (story missions only) ---------- */
function arcadeSetup(w,def){w.arenas=[];w.platforms=[];w.gaps=[];w.spawns=[];w.rooms=[];w.style='combat';w.items=[];
 while(w.cells.length<3)w.cells.push(cell(0,0,true));
 w.shooter={def,kind:ranger.id,stage:0,phase:'intro',aim:{x:320,y:190},targets:[],shots:[],fx:[],breaches:0,ammo:0,t:0,mistakes:0,hold:{},beam:null,virus:0};
 w.mode={line:def.line,hud:()=>shooterHUD()};shooterPointer();def.stageIntro(w.shooter,0);return w;}
