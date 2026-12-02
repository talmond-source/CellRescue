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
   BLASTER sends unfinished pre-mRNA (introns still in) and DNA back into the nucleus. DNA never leaves. */
const PORE_LANES=[118,206,294],PORE_X=150,GUARD_X=184;
const PORE_STAGES=[
 {goal:8,every:[3,2],speed:[23,31],mix:{mrna:.6,viral:.4},guide:['STAGE 1 · EXPORT CONTROL','Finished mRNA (gold cap + tail) → USE to send it out to the ribosomes.','Viral RNA (green, no cap) → ATTACK to smash it.']},
 {goal:10,every:[2.2,1.4],speed:[27,38],mix:{mrna:.38,viral:.28,pre:.2,dna:.14},guide:['STAGE 2 · UNFINISHED BUSINESS','Pre-mRNA still has its introns (grey loops) → BLASTER sends it back to be spliced.','DNA never leaves the nucleus → BLASTER sends it back too.']},
 {goal:0,every:[3.8,2.8],speed:[30,40],mix:{mrna:.55,viral:.25,pre:.1,dna:.1},boss:true,guide:['STAGE 3 · MINI-BOSS: THE VIRAL MESSAGE','A giant strand of viral RNA is ramming the pores.','Get in its lane and ATTACK it again and again. Keep sorting cargo too!']}];
ARCADE['nucleus:2']={
 noBreach:true,
 controls:'Arcade mode! Up and down move you between the three pores (or tap a lane). USE sends finished mRNA out, ATTACK smashes viral RNA, and BLASTER sends unfinished RNA and DNA back.',
 line:'The virus is trying to sneak its RNA out through the nuclear pores. I am the pore patrol: only finished mRNA leaves this nucleus.',
 hud:s=>s.stage<2?'Sorted '+(s.done||0)+'/'+PORE_STAGES[Math.min(2,s.stage)].goal:'Boss',
 stageIntro(s){s.phase='card';},
 begin(s){s.phase='fight';this.setup(s);},
 rewind(s){this.setup(s);},
 setup(s){const st=PORE_STAGES[s.stage];s.lane=1;s.ly=PORE_LANES[1];s.act=0;s.actKind='';s.cargo=[];s.done=0;s.spawnT=.6;s.t0=s.t;s.virus=s.virus||0;s.lastLane=-1;
  s.boss=st.boss?{hp:14,max:14,lane:0,x:W+60,state:'wait',t:1.5,hurt:0}:null;},
 control(s,dt){const up=taps.has('ArrowUp'),dn=taps.has('ArrowDown');
  if(up)s.lane=Math.max(0,s.lane-1);if(dn)s.lane=Math.min(2,s.lane+1);
  if(s.held&&s.pointer){let best=0;PORE_LANES.forEach((y,i)=>{if(Math.abs(s.aim.y-(y-14))<Math.abs(s.aim.y-(PORE_LANES[best]-14)))best=i;});s.lane=best;}
  s.ly+=(PORE_LANES[s.lane]-s.ly)*Math.min(1,dt*18);
  if(taps.has('KeyE'))this.act(s,'use');if(taps.has('KeyZ'))this.act(s,'attack');if(taps.has('KeyX'))this.act(s,'blast');},
 press(){},
 pick(s){const st=PORE_STAGES[s.stage],r=Math.random();let a=0;for(const [k,v] of Object.entries(st.mix)){a+=v;if(r<a)return k;}return 'mrna';},
 front(s){return s.cargo.filter(c=>c.lane===s.lane&&!c.gone&&c.x<GUARD_X+92).sort((a,b)=>a.x-b.x)[0];},
 act(s,kind){if(s.phase!=='fight')return;s.act=.22;s.actKind=kind;
  const y=PORE_LANES[s.lane];
  if(kind==='attack'&&s.boss&&s.boss.state==='charge'&&s.boss.lane===s.lane&&s.boss.x<GUARD_X+150){const b=s.boss;b.hp--;b.hurt=.18;b.x=Math.min(W+40,b.x+26);shake=5;burst(b.x,y-14,'#7cff6b',10);tone(240,.07,'square',.03);
   if(b.hp<=0){b.state='dead';shfxKill(s,b.x,y-14,'#7cff6b',400);s.fx.push({kind:'pop',x:W/2,y:120,t:0,dur:1.6,txt:'THE VIRAL MESSAGE IS DESTROYED!',color:'#c6ffb0',big:true});setTimeout(()=>{if(world.shooter===s&&s.phase==='fight')shooterStageClear(s);},900);}return;}
  const c=this.front(s);if(!c){tone(300,.04,'triangle',.015);return;}
  const right={use:'mrna',attack:'viral',blast:['pre','dna']}[kind];const ok=Array.isArray(right)?right.includes(c.kind):right===c.kind;
  if(ok){c.gone=kind;c.t=0;arcadeGood(s,c.x,y-30,{mrna:'#ffd36b',viral:'#7cff6b',pre:'#cfd8e8',dna:'#8fb8ff'}[c.kind],c.kind==='viral'?60:40);s.done++;
   if(kind==='use')tone(760,.08,'triangle');else if(kind==='blast')tone(520,.08,'square',.02);
   if(PORE_STAGES[s.stage].goal&&s.done>=PORE_STAGES[s.stage].goal)setTimeout(()=>{if(world.shooter===s&&s.phase==='fight')shooterStageClear(s);},500);}
  else{c.gone='bad';c.t=0;arcadeOops(s,.1,{use:{viral:'You exported viral RNA! Green, no cap = virus. ATTACK it.',pre:'Not finished: it still has introns. BLASTER sends it back to be spliced.',dna:'DNA never leaves the nucleus! BLASTER it back.'},attack:{mrna:'That was the cell’s own message! Finished mRNA (cap + tail) → USE.',pre:'Don’t smash the cell’s own RNA. Unfinished → BLASTER.',dna:'Don’t smash the genome! DNA → BLASTER.'},blast:{mrna:'That mRNA was finished (cap + tail). USE to export it.',viral:'Bounced viral RNA comes right back. ATTACK it!'}}[kind][c.kind],c.x,y-30);}},
 update(s,dt){if(s.phase!=='fight')return;const st=PORE_STAGES[s.stage],k=st.goal?Math.min(1,s.done/st.goal):Math.min(1,(s.t-s.t0)/60);
  s.act=Math.max(0,s.act-dt);s.comboT=Math.max(0,(s.comboT||0)-dt);if(!s.comboT)s.combo=0;s.virus=Math.max(0,(s.virus||0)-dt*.03);
  s.spawnT-=dt;if(s.spawnT<=0&&(!st.goal||s.done+s.cargo.filter(c=>!c.gone).length<st.goal+2)){s.spawnT=lerpN(st.every[0],st.every[1],k)*(.8+Math.random()*.4);
   const free=[0,1,2].filter(l=>!s.cargo.some(c=>c.lane===l&&!c.gone&&c.x>W-110));if(!free.length){s.spawnT=.25;}else{let lane=free[(Math.random()*free.length)|0];if(lane===s.lastLane&&free.length>1&&Math.random()<.6)lane=free.find(l=>l!==s.lastLane);s.lastLane=lane;
   s.cargo.push({kind:this.pick(s),lane,x:W+30,v:lerpN(st.speed[0],st.speed[1],k)*(.9+Math.random()*.2),ph:Math.random()*6,gone:'',t:0});}}
  for(const c of s.cargo){c.ph+=dt;if(c.gone){c.t+=dt;if(c.gone==='use')c.x-=260*dt;if(c.gone==='blast')c.x+=320*dt;continue;}
   c.x-=c.v*dt;if(c.x<=PORE_X+6){const y=PORE_LANES[c.lane];
    if(c.kind==='mrna'){c.gone='use';c.t=0;s.combo=0;s.virus=Math.min(1,s.virus+.02);s.fx.push({kind:'pop',x:PORE_X+20,y:y-34,t:0,dur:.8,txt:'unchecked',color:'#ffd9a0'});}
    else{c.gone='leak';c.t=0;arcadeOops(s,c.kind==='viral'?.12:.1,c.kind==='viral'?'Viral RNA slipped out through the pore!':c.kind==='dna'?'DNA leaked out of the nucleus!':'Unfinished RNA slipped out!',PORE_X,y-30);}}}
  s.cargo=s.cargo.filter(c=>!c.gone||c.t<.6);
  const b=s.boss;if(b&&b.state!=='dead'){b.hurt=Math.max(0,b.hurt-dt);
   if(b.state==='wait'){b.t-=dt;if(b.t<=0){b.state='warn';b.t=1.1;b.lane=(Math.random()*3)|0;b.x=W+60;}}
   else if(b.state==='warn'){b.t-=dt;if(b.t<=0){b.state='charge';}}
   else if(b.state==='charge'){b.x-=(35+(1-b.hp/b.max)*20)*dt;if(b.x<=PORE_X+30){arcadeOops(s,.15,'The viral message rammed the pore! Stand in its lane and ATTACK.',PORE_X+30,PORE_LANES[b.lane]-30);b.state='wait';b.t=1.2;b.x=W+60;}}}},
 drawCargo(c,y){const g=ctx,x=c.x,al=c.gone?Math.max(0,1-c.t/.6):1,w=Math.sin(c.ph*6)*2;g.globalAlpha=al;
  if(c.kind==='dna'){for(let i=0;i<9;i++){const xx=x+i*7,a=i*.8+c.ph*3;g.strokeStyle='#8fb8ff';g.lineWidth=2;g.beginPath();g.moveTo(xx,y-14+Math.sin(a)*8);g.lineTo(xx,y-14-Math.sin(a)*8);g.stroke();rect('#4a6fd6',xx-2,y-16+Math.sin(a)*8,4,4);rect('#c58cff',xx-2,y-16-Math.sin(a)*8,4,4);}}
  else{const cols=c.kind==='viral'?['#7cff6b','#3ddc84','#b6ff9a']:['#ff6b6b','#ffd36b','#6bd3ff','#9dff7a'];
   for(let i=0;i<8;i++){const xx=x+6+i*7,yy=y-14+Math.sin(i*.9+c.ph*5)*3+w;g.fillStyle=cols[i%cols.length];g.beginPath();g.arc(xx,yy,3.4,0,7);g.fill();}
   if(c.kind==='viral'){g.fillStyle='#2b8a3e';g.beginPath();g.arc(x+2,y-14+w,7,0,7);g.fill();for(let i=0;i<6;i++){const a=i*1.05+c.ph*2;g.strokeStyle='#b6ff9a';g.lineWidth=2;g.beginPath();g.moveTo(x+2+Math.cos(a)*7,y-14+w+Math.sin(a)*7);g.lineTo(x+2+Math.cos(a)*11,y-14+w+Math.sin(a)*11);g.stroke();}
    const gl=g.createRadialGradient(x+28,y-14,2,x+28,y-14,40);gl.addColorStop(0,'rgba(124,255,107,.35)');gl.addColorStop(1,'rgba(124,255,107,0)');g.fillStyle=gl;g.beginPath();g.arc(x+28,y-14,40,0,7);g.fill();}
   else{g.fillStyle='#ffd36b';g.strokeStyle='#7a4a00';g.lineWidth=1.5;g.beginPath();g.arc(x,y-14+w,6,0,7);g.fill();g.stroke();   // the 5' cap
    if(c.kind==='mrna'){for(let i=0;i<5;i++){g.fillStyle='#ffffff';g.beginPath();g.arc(x+64+i*5,y-14+Math.sin(i+c.ph*6)*2,2.2,0,7);g.fill();}text('AAAA',x+72,y-24,6,'#ffffffaa','center');}   // poly-A tail
    else{for(let i=0;i<2;i++){g.strokeStyle='#a9b6c8';g.lineWidth=3;g.beginPath();g.arc(x+20+i*24,y-22+w,8,Math.PI,0);g.stroke();}}}}   // pre-mRNA: intron loops
  g.globalAlpha=1;},
 draw(s){const g=ctx,st=PORE_STAGES[Math.min(2,s.stage)];s.cargo=s.cargo||[];s.ly=s.ly??PORE_LANES[1];s.lane=s.lane??1;s.act=s.act||0;
  // nucleoplasm and chromatin
  if(environment&&environment.width){const bgW=H*environment.width/environment.height;g.globalAlpha=.6;g.drawImage(environment,(W-bgW)/2,0,bgW,H);g.globalAlpha=1;}
  const gr=g.createLinearGradient(0,0,W,0);gr.addColorStop(0,'rgba(10,30,40,.95)');gr.addColorStop(.2,'rgba(20,10,40,.55)');gr.addColorStop(1,'rgba(30,12,50,.45)');g.fillStyle=gr;g.fillRect(0,0,W,H);
  // the cytoplasm side, with ribosomes waiting for mRNA
  for(let i=0;i<5;i++){const y=60+i*66+Math.sin(clock+i)*4;g.fillStyle='rgba(255,138,92,.55)';g.beginPath();g.ellipse(46,y,14,9,0,0,7);g.fill();g.fillStyle='rgba(255,201,163,.6)';g.beginPath();g.ellipse(46,y-9,9,6,0,0,7);g.fill();}
  // lanes
  PORE_LANES.forEach((y,i)=>{const on=i===s.lane;g.fillStyle=on?'rgba(124,247,223,.12)':'rgba(255,255,255,.04)';g.fillRect(PORE_X,y-34,W-PORE_X,40);g.strokeStyle=on?'rgba(124,247,223,.5)':'rgba(190,134,255,.25)';g.lineWidth=1;g.setLineDash([6,6]);g.beginPath();g.moveTo(PORE_X,y+6);g.lineTo(W,y+6);g.stroke();g.setLineDash([]);
   if(s.boss&&s.boss.state==='warn'&&s.boss.lane===i&&Math.sin(clock*16)>0){g.fillStyle='rgba(255,45,85,.25)';g.fillRect(PORE_X,y-34,W-PORE_X,40);text('⚠',W-24,y-8,14,'#ff8fa6','center');}});
  // the nuclear envelope: a double membrane with three pore complexes
  for(const xx of [PORE_X-26,PORE_X-12]){g.fillStyle='#be86ff55';g.fillRect(xx,0,8,H);g.fillStyle='#e2c8ff88';g.fillRect(xx,0,2,H);g.fillRect(xx+6,0,2,H);}
  PORE_LANES.forEach(y=>{g.fillStyle='#07060c';g.fillRect(PORE_X-28,y-30,26,32);for(let k=0;k<8;k++){const a=k/8*Math.PI*2+clock*.4;g.fillStyle='#d9b8ff';g.beginPath();g.arc(PORE_X-15+Math.cos(a)*5,y-14+Math.sin(a)*17,3.5,0,7);g.fill();}});
  for(const c of s.cargo){const y=PORE_LANES[c.lane];g.save();g.translate(c.x,y-14);g.scale(1.35,1.35);g.translate(-c.x,-(y-14));this.drawCargo(c,y);g.restore();}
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
  if(s.phase==='fight'&&s.stage<2){rect('#06101ecc',W-180,58,170,18);text(this.hud(s),W-95,71,8,'#e8f6ff','center');}
  // a legend, so nobody has to memorize the colors
  if(s.phase==='fight'){rect('#06101ebb',PORE_X+4,H-26,W-PORE_X-200,20);text('USE: cap+tail · ATTACK: green viral'+(s.stage>0?' · BLASTER: introns / DNA':''),PORE_X+12,H-12,7,'#cfe4f0');}
  shfxPops(s);
  if(s.phase==='card')shooterCard(st.guide,'#be86ff',96),text('Tap or press B to start',W/2,H-40,9,'#be86ff','center');}
};

/* ---------- hooking arcade missions into the zone builder (story missions only) ---------- */
function arcadeSetup(w,def){w.arenas=[];w.platforms=[];w.gaps=[];w.spawns=[];w.rooms=[];w.style='combat';w.items=[];
 while(w.cells.length<3)w.cells.push(cell(0,0,true));
 w.shooter={def,kind:ranger.id,stage:0,phase:'intro',aim:{x:320,y:190},targets:[],shots:[],fx:[],breaches:0,ammo:0,t:0,mistakes:0,hold:{},beam:null,virus:0};
 w.mode={line:def.line,hud:()=>shooterHUD()};shooterPointer();def.stageIntro(w.shooter,0);return w;}
