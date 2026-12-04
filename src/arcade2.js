/* ---------- Arcade missions, part 2: Rough ER, Golgi, Cytoplasm, DNA ----------
   Same recipe as Pore Patrol: two quick stages that teach the organelle's real job, then a mini-boss.
   Mistakes cost a little on the virus meter and always explain the biology; it drains quickly,
   so a rewind only happens after a long run of mistakes. Educational first, challenging second. */
function arcadeBase(o){return Object.assign({noBreach:true,stageIntro(s){s.phase='card';},begin(s){s.phase='fight';this.setup(s);},rewind(s){this.setup(s);},press(){}},o);}
function arcadeTick(s,dt){s.act=Math.max(0,(s.act||0)-dt);s.comboT=Math.max(0,(s.comboT||0)-dt);if(!s.comboT)s.combo=0;s.virus=Math.max(0,(s.virus||0)-dt*.03);}
function arcadeFrame(s,stages,color,count){const g=ctx;arcadeMeter(s);
 if(s.phase==='fight'&&count){rect('#06101ecc',W-180,58,170,18);text(count,W-95,71,8,'#e8f6ff','center');}
 for(const f of s.fx)if(f.kind==='shock'){const k=f.t/f.dur;g.strokeStyle='rgba(255,211,107,'+(1-k)+')';g.lineWidth=4*(1-k)+1;g.beginPath();g.arc(f.x,f.y,8+60*k,0,7);g.stroke();}
 shfxPops(s);if(s.phase==='card')shooterCard(stages[Math.min(stages.length-1,s.stage)].guide,color,96),text('Tap or press B to start',W/2,H-40,9,color,'center');}
/* one-round missions: the early mix teaches the basics, the second mix (from mixAt of the goal) adds the tricky cargo, with a heads-up */
function arcadePick(s,st,news){const late=st.mix2&&(s.done||0)>=st.goal*st.mixAt;if(late&&!s.toldMix){s.toldMix=true;toast(news,4);}const r=Math.random();let a=0;for(const [k,v] of Object.entries(late?st.mix2:st.mix)){a+=v;if(r<a)return k;}return null;}
function arcadeClear(s){setTimeout(()=>{if(world.shooter===s&&s.phase==='fight')shooterStageClear(s);},600);}
function arcadeMoveX(s,dt,speed,lo,hi){const p=s.p;let mx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
 if(!mx&&s.held&&s.pointer&&Math.abs(s.aim.x-p.x)>8)mx=Math.sign(s.aim.x-p.x);p.x=clamp(p.x+mx*speed*dt,lo,hi);if(mx){p.face=mx;p.walk+=dt*10;}return mx;}
function arcadeRanger(s,y,sc=.62){const p=s.p,fr=s.act>0?(s.act>.12?4:6):p.vy&&p.vy!==0&&!p.ground?3:(keys.has('ArrowLeft')||keys.has('ArrowRight')||(s.held&&Math.abs(s.aim.x-p.x)>8))?[1,2,3][Math.floor(p.walk)%3]:0;tdRanger(p.x,y,p.face,fr,sc);}
function arcadeSwing(s,x,y,face){if(s.act>0){const k=s.act/.22;ctx.strokeStyle='rgba(255,255,255,'+k+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x+face*16,y,24,face>0?-1:Math.PI-1,face>0?1:Math.PI+1);ctx.stroke();}}
function arcadeBackdrop(tint){const g=ctx;if(environment&&environment.width){const bgW=H*environment.width/environment.height;g.globalAlpha=.6;g.drawImage(environment,(W-bgW)/2,0,bgW,H);g.globalAlpha=1;}g.fillStyle=tint;g.fillRect(0,0,W,H);}

/* ---------- Rough ER · RIBOSOME RESCUE ----------
   The virus has knocked ribosomes off the rough ER. They drift down onto the membrane.
   Walk to one, USE to pick it up, walk to an open translocon channel, USE to dock it: it starts
   threading its new protein into the ER. Stage 2: only ribosomes whose new protein starts with a
   signal sequence (orange ▲) belong on the ER; the rest are free ribosomes → BLASTER them to the cytosol.
   Viral spike proteins → ATTACK. Mini-boss: the Ripper, a claw that pulls docked ribosomes off. */
const RER_FLOOR=250,RER_DOCKS=[110,220,330,440,550];
const RER_STAGES=[   // one longer round (stages:1): plain ribosomes first, then free ribosomes and viral spikes join in
 {goal:14,every:[2.5,1.6],mix:{rib:1},mix2:{rib:.5,free:.28,spike:.22},mixAt:.3,guide:['RIBOSOME RESCUE · DOCK 14','Walk to a fallen ribosome: USE picks it up, USE at an open channel docks it.','Only ribosomes with a signal sequence (orange ▲) dock. No ▲ = free ribosome: BLASTER.','Viral spike proteins: ATTACK.']}];
ARCADE['rougher:0']=arcadeBase({
 stages:1,
 controls:'Arcade mode! Left and right walk along the ER (or hold a finger where you want to go). USE picks up and docks ribosomes, BLASTER sends free ribosomes away, ATTACK smashes viral spikes.',
 line:'The virus is ripping my ribosomes off the membrane. Every one that belongs here goes back on, and its protein goes into the ER.',
 setup(s){const st=RER_STAGES[s.stage];s.p={x:320,face:1,walk:0,carry:null};s.items=[];s.docks=RER_DOCKS.map(x=>({x,rib:null,t:0}));s.done=0;s.spawnT=.5;s.t0=s.t;
  if(s.stage===2)s.docks.forEach((d,i)=>{if(i%2===0)d.rib={kind:'rib'};});
  s.boss=st.boss?{hp:10,max:10,x:330,y:-60,state:'up',t:2,dock:0,hurt:0}:null;},
 near(s){return s.items.filter(i=>i.state==='lying'&&Math.abs(i.x-s.p.x)<34).sort((a,b)=>Math.abs(a.x-s.p.x)-Math.abs(b.x-s.p.x))[0];},
 control(s,dt){arcadeMoveX(s,dt,190,30,W-30);const p=s.p;
  if(taps.has('KeyE')){s.act=.22;
   if(p.carry){const d=s.docks.filter(d=>!d.rib&&Math.abs(d.x-p.x)<40)[0];
    if(!d){toast('Find an open channel (a glowing ring on the membrane) to dock it.',2);return;}
    if(p.carry.kind==='free'){arcadeOops(s,.1,'No signal sequence (no ▲) = a free ribosome. Its protein stays in the cytosol: BLASTER it away.',d.x,RER_FLOOR-40);s.items.push({...p.carry,x:p.x,y:RER_FLOOR-6,state:'lying',t:0});p.carry=null;return;}
    d.rib=p.carry;d.t=0;p.carry=null;s.done++;arcadeGood(s,d.x,RER_FLOOR-40,'#ff9a4a',60);tone(700,.1,'triangle');
    if(RER_STAGES[s.stage].goal&&s.done>=RER_STAGES[s.stage].goal)arcadeClear(s);}
   else{const it=this.near(s);if(!it)return;
    if(it.kind==='spike'){arcadeOops(s,.1,'That’s a viral spike protein, not a ribosome! ATTACK it.',it.x,RER_FLOOR-40);return;}
    it.state='held';p.carry={kind:it.kind};s.items=s.items.filter(i=>i!==it);tone(520,.06,'triangle');}}
  if(taps.has('KeyZ')){s.act=.22;const b=s.boss;
   if(b&&(b.state==='down'||b.state==='pull')&&Math.abs(b.x-p.x)<60){b.hp--;b.hurt=.2;burst(b.x,b.y+20,'#7cff6b',10);tone(240,.07,'square',.03);shake=4;b.hits=(b.hits||0)+1;if(b.hits>=2){b.hits=0;b.state='up';b.t=1.8;}
    if(b.hp<=0){b.state='dead';shfxKill(s,b.x,b.y,'#7cff6b',400);s.fx.push({kind:'pop',x:W/2,y:120,t:0,dur:1.6,txt:'THE RIPPER IS DOWN!',color:'#c6ffb0',big:true});arcadeClear(s);}return;}
   const it=this.near(s);if(!it)return;
   if(it.kind==='spike'){s.items=s.items.filter(i=>i!==it);arcadeGood(s,it.x,RER_FLOOR-20,'#7cff6b',50);}
   else arcadeOops(s,.1,'Don’t smash the cell’s own ribosomes! '+(it.kind==='free'?'No ▲ → BLASTER sends it to the cytosol.':'It has a ▲ signal sequence → USE to dock it.'),it.x,RER_FLOOR-40);}
  if(taps.has('KeyX')){s.act=.22;const it=this.near(s)||(p.carry?{kind:p.carry.kind,x:p.x,carried:true}:null);if(!it)return;
   if(it.kind==='free'){if(it.carried)p.carry=null;else s.items=s.items.filter(i=>i!==it);s.fx.push({kind:'fly',x:it.x,y:RER_FLOOR-12,t:0,dur:.7});arcadeGood(s,it.x,RER_FLOOR-40,'#ffd36b',50);}
   else arcadeOops(s,.1,it.kind==='spike'?'Blasting a spike away just moves the problem. ATTACK it!':'This one has the ▲ signal sequence: it belongs on the ER. USE to dock it.',it.x,RER_FLOOR-40);}},
 pick(s){return arcadePick(s,RER_STAGES[0],'New: free ribosomes (no ▲) → BLASTER, and viral spikes → ATTACK.')||'rib';},
 update(s,dt){if(s.phase!=='fight')return;arcadeTick(s,dt);const st=RER_STAGES[s.stage],k=st.goal?Math.min(1,s.done/st.goal):.5;
  s.spawnT-=dt;if(s.spawnT<=0&&s.items.length<5){s.spawnT=lerpN(st.every[0],st.every[1],k);s.items.push({kind:this.pick(s),x:50+Math.random()*(W-100),y:-20,vy:34+Math.random()*16,ph:Math.random()*6,state:'fall',t:0});}
  for(const it of s.items){it.ph+=dt;if(it.state==='fall'){it.y+=it.vy*dt;it.x+=Math.sin(it.ph*2)*14*dt;if(it.y>=RER_FLOOR-17){it.y=RER_FLOOR-17;it.state='lying';it.t=0;}}
   else{it.t+=dt;if(it.t>9){it.state='gone';if(it.kind==='spike')arcadeOops(s,.08,'A viral spike sank into the ER membrane. ATTACK them sooner.',it.x,RER_FLOOR-40);else{s.virus=Math.min(1,s.virus+.02);s.fx.push({kind:'pop',x:it.x,y:RER_FLOOR-40,t:0,dur:.8,txt:'drifted off',color:'#ffd9a0'});}}}}
  s.items=s.items.filter(i=>i.state!=='gone');
  for(const d of s.docks)if(d.rib){d.t+=dt;if(d.t>6.5){s.fx.push({kind:'pop',x:d.x,y:RER_FLOOR+50,t:0,dur:1,txt:'protein made!',color:'#ffd36b'});run.score+=20;d.rib=null;d.t=0;}}   // a finished ribosome lets go, and the channel opens again
  const b=s.boss;if(b&&b.state!=='dead'){b.hurt=Math.max(0,b.hurt-dt);b.t-=dt;
   if(b.state==='up'){b.y+=(-60-b.y)*dt*3;if(b.t<=0){const full=s.docks.map((d,i)=>d.rib?i:-1).filter(i=>i>=0);b.dock=full.length?full[(Math.random()*full.length)|0]:(Math.random()*5)|0;b.x=RER_DOCKS[b.dock];b.state='down';b.t=1.4;}}
   else if(b.state==='down'){b.y+=(RER_FLOOR-110-b.y)*dt*4;if(b.t<=0){b.state='pull';b.t=1.6;}}
   else if(b.state==='pull'){if(b.t<=0){const d=s.docks[b.dock];if(d.rib){s.items.push({kind:d.rib.kind,x:d.x+(Math.random()<.5?-50:50),y:RER_FLOOR-120,vy:60,ph:0,state:'fall',t:0});d.rib=null;arcadeOops(s,.08,'The Ripper pulled a ribosome off! Re-dock it, and ATTACK the claw when it swoops down.',d.x,RER_FLOOR-60);}b.state='up';b.t=2.2;}}}},
 // a ribosome, ER-style: the small subunit on top, the large subunit underneath (the side that docks onto the ER channel),
 // the mRNA running through the groove between them, and the new protein leaving the large subunit. Ribosomes that belong
 // on the ER make a protein that STARTS with a signal sequence (orange beads, ▲); free ribosomes' proteins have none.
 drawRib(x,y,kind,ph,docked){const g=ctx,lump=(cx,cy,rx,ry,fill,edge)=>{g.fillStyle=edge;g.beginPath();g.ellipse(cx,cy,rx+1.4,ry+1.4,0,0,7);g.fill();g.fillStyle=fill;g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,7);g.fill();};
  // mRNA through the groove (behind the subunits), with a few bases ticking past
  g.strokeStyle='#b48cff';g.lineWidth=2.2;g.beginPath();for(let i=-26;i<=26;i+=2)i===-26?g.moveTo(x+i,y-7+Math.sin((i+ph*30)/6)*1.2):g.lineTo(x+i,y-7+Math.sin((i+ph*30)/6)*1.2);g.stroke();
  const BC=['#e8505b','#a86cff','#3fae7a','#3d7bf0'];for(let i=-24;i<=24;i+=6){const k=((i+((ph*12)|0)*6)%24+24)%24/6|0;g.fillStyle=BC[k];g.fillRect(x+i-1,y-11+Math.sin((i+ph*30)/6)*1.2,2,4);}
  // large subunit (bigger, below the groove) and small subunit (above)
  lump(x,y+3,15,9,'#d94a66','#3a0f1c');lump(x-9,y+5,6,6,'#d94a66','#3a0f1c');lump(x+9,y+5,6,6,'#d94a66','#3a0f1c');
  g.fillStyle='#d94a66';g.beginPath();g.ellipse(x,y+3,15,9,0,0,7);g.fill();g.fillStyle='#ff8fa3';g.beginPath();g.arc(x-6,y,2,0,7);g.arc(x+5,y+5,1.6,0,7);g.fill();
  lump(x-1,y-15,11,6,'#f07a92','#3a0f1c');g.fillStyle='#ffb3c2';g.beginPath();g.arc(x-5,y-17,1.6,0,7);g.fill();
  // the new protein chain: down into the ER when docked, otherwise trailing out to the side
  const n=docked?0:5;for(let i=0;i<n;i++){const sig=kind==='rib'&&i>=n-3,bx=x+17+i*5,by=y+6+Math.sin(ph*4+i)*1.5;g.fillStyle='#1a1030';g.beginPath();g.arc(bx,by,2.8,0,7);g.fill();
   g.fillStyle=sig?'#ff9a1f':['#ffd36b','#7cf7df','#9effc4','#8fb8ff'][i%4];g.beginPath();g.arc(bx,by,2.1,0,7);g.fill();}
  if(kind==='rib'&&!docked){const tx=x+17+(n-1)*5+7,ty=y-2;g.fillStyle='#ff9a1f';g.beginPath();g.moveTo(tx,ty-6);g.lineTo(tx-5,ty+2);g.lineTo(tx+5,ty+2);g.closePath();g.fill();}},
 drawSpike(x,y,ph){const g=ctx;const gl=g.createRadialGradient(x,y-8,2,x,y-8,26);gl.addColorStop(0,'rgba(124,255,107,.32)');gl.addColorStop(1,'rgba(124,255,107,0)');g.fillStyle=gl;g.beginPath();g.arc(x,y-8,26,0,7);g.fill();
  // a viral spike glycoprotein: a stalk with a three-lobed (trimer) head, sugar knobs on top
  g.strokeStyle='#14401f';g.lineWidth=6;g.beginPath();g.moveTo(x,y+9);g.lineTo(x,y-6);g.stroke();g.strokeStyle='#3ddc84';g.lineWidth=4;g.beginPath();g.moveTo(x,y+9);g.lineTo(x,y-6);g.stroke();
  for(let i=0;i<3;i++){const ax=x+(i-1)*6,ay=y-13-(i===1?3:0)+Math.sin(ph*5+i)*1;g.fillStyle='#14401f';g.beginPath();g.ellipse(ax,ay,5,7,(i-1)*.35,0,7);g.fill();g.fillStyle=['#3ddc84','#5ff09a','#2fbf6e'][i];g.beginPath();g.ellipse(ax,ay,4,6,(i-1)*.35,0,7);g.fill();}
  g.fillStyle='#d7ffd0';for(let i=0;i<3;i++){g.beginPath();g.arc(x+(i-1)*6,y-21-(i===1?3:0),1.5,0,7);g.fill();}},
 draw(s){const g=ctx;s.items=s.items||[];s.docks=s.docks||RER_DOCKS.map(x=>({x,rib:null,t:0}));s.p=s.p||{x:320,face:1,walk:0};arcadeBackdrop('rgba(40,14,20,.45)');
  // the ER membrane: ONE phospholipid bilayer (a row of heads on each face, tails meeting in the middle), cytosol above,
  // the ER lumen below; at each dock a translocon channel spans the bilayer
  const MT=RER_FLOOR,MB=RER_FLOOR+16;g.fillStyle='#4a2410';g.fillRect(0,MB,W,H-MB);const lg=g.createLinearGradient(0,MB,0,H);lg.addColorStop(0,'rgba(255,170,90,.32)');lg.addColorStop(1,'rgba(120,50,20,.2)');g.fillStyle=lg;g.fillRect(0,MB,W,H-MB);
  g.fillStyle='rgba(255,200,140,.5)';for(let i=0;i<14;i++){const lx=(i*53+clock*6)%W,ly=MB+28+((i*37)%(H-MB-60));g.beginPath();g.arc(lx,ly,1.4,0,7);g.fill();}
  g.strokeStyle='#e8b25a';g.lineWidth=1.2;for(let x=4;x<W;x+=6){const w=Math.sin(x*.3+clock*2)*.6;g.beginPath();g.moveTo(x-1,MT+3);g.lineTo(x-1+w,MT+8);g.moveTo(x+1,MT+3);g.lineTo(x+1+w,MT+8);g.moveTo(x-1,MB-3);g.lineTo(x-1-w,MB-8);g.moveTo(x+1,MB-3);g.lineTo(x+1-w,MB-8);g.stroke();}
  g.fillStyle='#ff7a9a';for(let x=4;x<W;x+=6){g.beginPath();g.arc(x,MT+1.5,2.6,0,7);g.arc(x,MB-1.5,2.6,0,7);g.fill();}
  g.fillStyle='#ffc2d0';for(let x=4;x<W;x+=6){g.fillRect(x-1,MT,1.5,1.2);g.fillRect(x-1,MB-3,1.5,1.2);}
  for(const d of s.docks){const open=!d.rib,glow=.55+.35*Math.sin(clock*5);
   // translocon: two protein halves spanning the bilayer, the pore between them
   for(const sd of [-1,1]){g.fillStyle='#16304f';g.beginPath();g.ellipse(d.x+sd*7,RER_FLOOR+8,6.5,12,0,0,7);g.fill();g.fillStyle=open?'#4f8fe0':'#3a6fc0';g.beginPath();g.ellipse(d.x+sd*7,RER_FLOOR+8,5,10.5,0,0,7);g.fill();}
   if(open){g.strokeStyle='rgba(124,247,223,'+glow+')';g.lineWidth=2;g.beginPath();g.ellipse(d.x,RER_FLOOR-4,13,4,0,0,7);g.stroke();}
   if(d.rib){this.drawRib(d.x,RER_FLOOR-14,'rib',clock,true);
    // the new protein threads through the channel into the lumen: signal sequence first, then the rest of the chain folding up
    const n=Math.min(16,2+Math.floor(d.t*2.4));for(let i=0;i<n;i++){const t=i/16,bx=d.x+Math.sin(i*.9+clock*1.4)*(3+t*10),by=RER_FLOOR+10+i*4.6-Math.max(0,i-9)*2.6;
     g.fillStyle='#1a1030';g.beginPath();g.arc(bx,by,2.8,0,7);g.fill();g.fillStyle=i>=n-3?'#ff9a1f':['#ffd36b','#7cf7df','#9effc4','#8fb8ff'][i%4];g.beginPath();g.arc(bx,by,2.1,0,7);g.fill();}}}
  text('CYTOSOL',W-60,RER_FLOOR-60,6,'rgba(220,240,255,.5)','center');text('ER LUMEN',W-60,MB+22,6,'rgba(255,220,180,.6)','center');
  for(const it of s.items){const y=it.y;if(it.kind==='spike')this.drawSpike(it.x,y,it.ph);else this.drawRib(it.x,y,it.kind,it.ph);
   if(it.state==='lying'&&it.t>6&&Math.sin(clock*12)>0){g.strokeStyle='#ff8fa6';g.lineWidth=2;g.beginPath();g.arc(it.x,y-4,22,0,7);g.stroke();}}
  const b=s.boss;if(b&&b.state!=='dead'){g.globalAlpha=b.hurt>0?.6:1;g.strokeStyle='#3ddc84';g.lineWidth=6;g.beginPath();g.moveTo(b.x,-10);g.lineTo(b.x,b.y);g.stroke();
   g.fillStyle='#1f6b33';g.beginPath();g.arc(b.x,b.y,18,0,7);g.fill();rect('#ff2d55',b.x-8,b.y-4,5,5);rect('#ff2d55',b.x+4,b.y-4,5,5);
   for(const sd of [-1,1]){g.strokeStyle='#b6ff9a';g.lineWidth=4;g.beginPath();g.moveTo(b.x+sd*10,b.y+10);g.quadraticCurveTo(b.x+sd*30,b.y+30,b.x+sd*14,b.y+(b.state==='pull'?44:52));g.stroke();}
   if(b.state==='down'||b.state==='pull'){g.strokeStyle='rgba(255,45,85,'+(.4+.4*Math.sin(clock*14))+')';g.lineWidth=2;g.beginPath();g.arc(b.x,b.y+10,40,0,7);g.stroke();}g.globalAlpha=1;}
  for(const f of s.fx)if(f.kind==='fly'){const k=f.t/f.dur;g.globalAlpha=1-k;this.drawRib(f.x-k*260,f.y-k*120,'free',clock);g.globalAlpha=1;}
  const p=s.p;arcadeRanger(s,RER_FLOOR+2);if(p.carry)this.drawRib(p.x,RER_FLOOR-80,p.carry.kind,clock);arcadeSwing(s,p.x,RER_FLOOR-30,p.face);
  if(s.phase==='fight'){rect('#06101ebb',84,H-26,W-300,20);text('USE: pick up / dock · BLASTER: no ▲ · ATTACK: spikes'+(s.boss?' · ATTACK the claw':''),92,H-12,7,'#cfe4f0');}
  if(b&&b.state!=='dead'&&s.phase==='fight')arcadeBossBar('THE RIPPER',b.hp,b.max);
  arcadeFrame(s,RER_STAGES,'#ff9a4a','Docked '+(s.done||0)+'/'+RER_STAGES[0].goal);},
 hud:s=>'Docked '+(s.done||0)+'/'+RER_STAGES[0].goal});

/* ---------- Golgi · SHIPPING RUSH ----------
   Vesicles ride a conveyor out of the Golgi. You work the switch: up and down point it at one of
   three destinations. Lysosome enzymes carry a mannose-6-phosphate tag (pink); membrane proteins sit
   in the vesicle's wall (blue channels); secreted proteins float inside it (gold hormone dots).
   Stage 2: viral vesicles (green spikes) → ATTACK them before they ship. Mini-boss: the Mega-Vesicle. */
const GOL_JX=300,GOL_Y=[112,200,288],GOL_NAMES=['LYSOSOME','CELL MEMBRANE','SECRETION'];
const GOL_STAGES=[   // one longer round (stages:1): real packages first, then viral vesicles join in
 {goal:22,every:[2.1,1.25],speed:[60,90],mix:{0:.34,1:.33,2:.33},mix2:{0:.27,1:.27,2:.26,v:.2},mixAt:.3,guide:['SHIPPING RUSH · 22 PACKAGES','Up and down point the switch; each vesicle follows it. Pink tag → lysosome,','blue channels → cell membrane, gold dots → out of the cell (secreted).','Viral vesicles (green spikes) mix in later: ATTACK them before they ship.']}];
ARCADE['golgi:1']=arcadeBase({
 stages:1,
 controls:'Arcade mode! Up and down point the shipping switch (or tap a destination). ATTACK pops viral vesicles before they ship.',
 line:'The virus has been forging my shipping labels. I’m running the switch myself: every vesicle goes where its tag says.',
 setup(s){s.sw=1;s.ves=[];s.done=0;s.spawnT=.4;s.p={x:GOL_JX-34,face:1,walk:0};s.boss=GOL_STAGES[s.stage].boss?{hp:12,max:12,y:20,state:'high',t:2.5,hurt:0,drop:1.5}:null;},
 pick(s){const k=arcadePick(s,GOL_STAGES[0],'Viral vesicles (green spikes) are mixed in now: ATTACK them before they reach the switch!');return k===null?0:k==='v'?'v':+k;},
 control(s,dt){if(taps.has('ArrowUp'))s.sw=Math.max(0,s.sw-1);if(taps.has('ArrowDown'))s.sw=Math.min(2,s.sw+1);
  if(s.held&&s.pointer&&s.aim.x>GOL_JX-40){let best=0;GOL_Y.forEach((y,i)=>{if(Math.abs(s.aim.y-y)<Math.abs(s.aim.y-GOL_Y[best]))best=i;});s.sw=best;}
  if(taps.has('KeyZ')){s.act=.22;const b=s.boss;
   if(b&&b.state==='low'){b.hp--;b.hurt=.2;burst(GOL_JX,b.y+30,'#7cff6b',12);tone(240,.07,'square',.03);shake=4;b.hits=(b.hits||0)+1;if(b.hits>=3){b.hits=0;b.state='high';b.t=2.6;}if(b.hp<=0){b.state='dead';shfxKill(s,GOL_JX,b.y+30,'#7cff6b',400);s.fx.push({kind:'pop',x:W/2,y:120,t:0,dur:1.6,txt:'THE MEGA-VESICLE POPPED!',color:'#c6ffb0',big:true});arcadeClear(s);}return;}
   const inRange=s.ves.filter(v=>!v.gone&&v.lane<0&&v.x<GOL_JX+10&&v.x>GOL_JX-170),v=inRange.filter(v=>v.kind==='v').sort((a,b)=>b.x-a.x)[0]||inRange.sort((a,b)=>b.x-a.x)[0];if(!v)return;   // a viral vesicle in reach is always the one you hit
   if(v.kind==='v'){v.gone='pop';v.t=0;arcadeGood(s,v.x,GOL_Y[1]-20,'#7cff6b',60);s.done++;if(GOL_STAGES[s.stage].goal&&s.done>=GOL_STAGES[s.stage].goal)arcadeClear(s);}
   else{v.gone='pop';v.t=0;arcadeOops(s,.1,'That was a real package! '+['Pink tag = lysosome enzymes.','Blue channels = membrane proteins.','Gold dots = a secreted protein.'][v.kind]+' Point the switch instead.',v.x,GOL_Y[1]-30);}}},
 update(s,dt){if(s.phase!=='fight')return;arcadeTick(s,dt);const st=GOL_STAGES[s.stage],k=st.goal?Math.min(1,s.done/st.goal):.5,sp=lerpN(st.speed[0],st.speed[1],k);
  s.spawnT-=dt;if(s.spawnT<=0&&(!s.ves.length||s.ves[s.ves.length-1].x>70)){s.spawnT=lerpN(st.every[0],st.every[1],k);s.ves.push({kind:this.pick(s),x:-24,y:GOL_Y[1],lane:-1,gone:'',t:0,ph:Math.random()*6});}
  for(const v of s.ves){v.ph+=dt;if(v.gone){v.t+=dt;continue;}
   if(v.lane<0){v.x+=sp*dt;if(v.x>=GOL_JX){v.lane=s.sw;}}
   else{v.x+=sp*1.25*dt;v.y+=(GOL_Y[v.lane]-v.y)*Math.min(1,dt*5);
    if(v.x>=W-40){v.gone='ship';v.t=0;
     if(v.kind==='v')arcadeOops(s,.12,'A viral vesicle shipped out! ATTACK the green ones before the switch.',W-60,v.y-20);
     else if(v.kind===v.lane){arcadeGood(s,W-60,v.y-20,['#ff7ad9','#6bd3ff','#ffd36b'][v.kind],50);s.done++;tone(700+v.kind*80,.08,'triangle');if(st.goal&&s.done>=st.goal)arcadeClear(s);}
     else arcadeOops(s,.1,'Wrong address! '+['Pink tag (mannose-6-phosphate) means lysosome.','Proteins in the vesicle wall go to the cell membrane.','Gold cargo inside is secreted out of the cell.'][v.kind],W-60,v.y-20);}}}
  s.ves=s.ves.filter(v=>!v.gone||v.t<.5);
  const b=s.boss;if(b&&b.state!=='dead'){b.hurt=Math.max(0,b.hurt-dt);b.t-=dt;b.drop-=dt;
   if(b.drop<=0){b.drop=2.6;s.ves.push({kind:'v',x:GOL_JX-120,y:GOL_Y[1],lane:-1,gone:'',t:0,ph:0});}
   if(b.state==='high'){b.y+=(10-b.y)*dt*3;if(b.t<=0){b.state='low';b.t=2.2;}}else if(b.state==='low'){b.y+=(70-b.y)*dt*4;if(b.t<=0){b.state='high';b.t=2.4;}}}},
 drawVes(v){const g=ctx,x=v.x,y=v.y-16,r=14;g.fillStyle='rgba(255,255,255,.12)';g.strokeStyle=v.kind==='v'?'#7cff6b':'#ffe9a8';g.lineWidth=2.5;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.stroke();
  if(v.kind===0){g.fillStyle='#ff7ad9';g.fillRect(x+r-4,y-r-2,10,7);g.fillStyle='#fff';g.fillRect(x+r-1,y-r,3,3);}
  if(v.kind===1)for(let i=0;i<4;i++){const a=i*1.57+.6;g.fillStyle='#6bd3ff';g.save();g.translate(x+Math.cos(a)*r,y+Math.sin(a)*r);g.rotate(a);g.fillRect(-4,-2.5,8,5);g.restore();}
  if(v.kind===2)for(let i=0;i<5;i++){g.fillStyle='#ffd36b';g.beginPath();g.arc(x+Math.cos(i*1.3+v.ph)*6,y+Math.sin(i*1.3+v.ph)*6,2.5,0,7);g.fill();}
  if(v.kind==='v'){for(let i=0;i<8;i++){const a=i*.79+v.ph;g.strokeStyle='#b6ff9a';g.lineWidth=2;g.beginPath();g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);g.lineTo(x+Math.cos(a)*(r+7),y+Math.sin(a)*(r+7));g.stroke();}g.fillStyle='#3ddc8488';g.beginPath();g.arc(x,y,r-3,0,7);g.fill();}},
 draw(s){const g=ctx;s.ves=s.ves||[];s.sw=s.sw??1;s.p=s.p||{x:GOL_JX-34,face:1,walk:0};arcadeBackdrop('rgba(40,32,10,.45)');
  // the Golgi stack on the left: curved, flattened sacs
  for(let i=0;i<5;i++){g.strokeStyle='rgba(255,216,135,'+(.5-i*.06)+')';g.lineWidth=9;g.beginPath();g.arc(-120+i*16,200,170,-.7,.7);g.stroke();}
  // conveyor and the three routes
  g.fillStyle='#3a2f1a';g.fillRect(0,GOL_Y[1]-2,GOL_JX,10);for(let x=(clock*60)%20;x<GOL_JX;x+=20){g.fillStyle='#806a3a';g.fillRect(x,GOL_Y[1],10,4);}
  GOL_Y.forEach((y,i)=>{const on=s.sw===i;g.strokeStyle=on?'#ffd887':'rgba(255,216,135,.3)';g.lineWidth=on?6:4;g.beginPath();g.moveTo(GOL_JX,GOL_Y[1]+3);g.quadraticCurveTo(GOL_JX+60,y+3,GOL_JX+120,y+3);g.lineTo(W-40,y+3);g.stroke();
   const cx=W-26;g.fillStyle=['#ff7ad955','#6bd3ff55','#ffd36b55'][i];g.fillRect(cx-24,y-34,48,44);g.strokeStyle=['#ff7ad9','#6bd3ff','#ffd36b'][i];g.lineWidth=2;g.strokeRect(cx-24,y-34,48,44);
   text(GOL_NAMES[i],W-54,y-40,7,['#ffb0e8','#a9e8ff','#ffe09a'][i],'right');
   if(i===0){g.fillStyle='#ff7ad9';g.fillRect(cx-6,y-18,12,8);}if(i===1)for(let k=0;k<3;k++){g.fillStyle='#6bd3ff';g.fillRect(cx-14+k*10,y-18,6,10);}if(i===2)for(let k=0;k<4;k++){g.fillStyle='#ffd36b';g.beginPath();g.arc(cx-9+k*6,y-12,2.5,0,7);g.fill();}});
  // the switch lever
  g.fillStyle='#ffd887';g.beginPath();g.arc(GOL_JX,GOL_Y[1]+3,9,0,7);g.fill();g.strokeStyle='#ffd887';g.lineWidth=5;g.beginPath();g.moveTo(GOL_JX,GOL_Y[1]+3);g.lineTo(GOL_JX+30,GOL_Y[1]+3+(GOL_Y[s.sw]-GOL_Y[1])*.25);g.stroke();
  for(const v of s.ves){g.globalAlpha=v.gone?Math.max(0,1-v.t/.5):1;this.drawVes(v);g.globalAlpha=1;}
  const b=s.boss;if(b&&b.state!=='dead'){const y=b.y;g.globalAlpha=b.hurt>0?.6:1;g.fillStyle='rgba(61,220,132,.25)';g.strokeStyle='#7cff6b';g.lineWidth=4;g.beginPath();g.arc(GOL_JX,y,34,0,7);g.fill();g.stroke();
   for(let i=0;i<12;i++){const a=i*.52+clock;g.strokeStyle='#b6ff9a';g.lineWidth=3;g.beginPath();g.moveTo(GOL_JX+Math.cos(a)*34,y+Math.sin(a)*34);g.lineTo(GOL_JX+Math.cos(a)*44,y+Math.sin(a)*44);g.stroke();}
   rect('#ff2d55',GOL_JX-10,y-6,6,6);rect('#ff2d55',GOL_JX+5,y-6,6,6);if(b.state==='low'){g.strokeStyle='rgba(255,45,85,'+(.4+.4*Math.sin(clock*14))+')';g.lineWidth=2;g.beginPath();g.arc(GOL_JX,y,54,0,7);g.stroke();}g.globalAlpha=1;}
  s.p.x=GOL_JX-34;tdRanger(s.p.x,GOL_Y[1]+46,1,s.act>0?(s.act>.12?4:6):0,.6);arcadeSwing(s,s.p.x,GOL_Y[1]+10,1);
  if(s.phase==='fight'){rect('#06101ebb',84,H-26,W-300,20);text('Up/down: point the switch · ATTACK: green viral vesicles',92,H-12,7,'#cfe4f0');}
  if(b&&b.state!=='dead'&&s.phase==='fight')arcadeBossBar('THE MEGA-VESICLE',b.hp,b.max);
  arcadeFrame(s,GOL_STAGES,'#ffd887','Shipped '+(s.done||0)+'/'+GOL_STAGES[0].goal);},
 hud:s=>'Shipped '+(s.done||0)+'/'+GOL_STAGES[0].goal});

/* ---------- Cytoplasm · GLYCOLYSIS RELAY ----------
   Glucose moves along an assembly line of four enzyme stations. Stand at a station and do its job:
   1 INVEST: USE twice to add two phosphates (spends 2 ATP)   2 SPLIT: ATTACK splits the 6-carbon sugar in two
   3 HARVEST: BLASTER loads NAD+ → NADH                       4 PAYOFF: JUMP to catch the 4 ATP it releases
   Out come two pyruvate for the mitochondria. Net: 2 ATP, 2 NADH, 2 pyruvate.
   One wave only (stages:1), no mini-boss: the Siphon code below stays but never spawns. */
const GLY_X=[120,250,380,510],GLY_Y=214,GLY_JOB=[['INVEST','KeyE','USE ×2','+2 P (−2 ATP)'],['SPLIT','KeyZ','ATTACK','6C → 3C + 3C'],['HARVEST','KeyX','BLASTER','2 NAD⁺ → 2 NADH'],['PAYOFF','Space','JUMP','+4 ATP']];
const GLY_STAGES=[
 {goal:4,every:[6.5,4.5],guide:['RUN THE LINE · 4 GLUCOSE','Glucose stops at each enzyme station. Stand there and do its job.','INVEST: USE twice · SPLIT: ATTACK · HARVEST: BLASTER · PAYOFF: JUMP']}];
ARCADE['cytoplasm:1']=arcadeBase({
 stages:1,
 controls:'Arcade mode! Left and right move between the enzyme stations (or tap one). Each station tells you its button: USE, ATTACK, BLASTER or JUMP.',
 line:'Glycolysis happens right here in the cytosol. I’m running the line myself: glucose in, pyruvate out, and nothing goes to the virus.',
 setup(s){s.p={x:GLY_X[0],face:1,walk:0,vy:0,y:0,ground:true};s.mol=[];s.done=0;s.spawnT=.5;s.tally={atp:0,nadh:0,pyr:0};s.boss=(GLY_STAGES[s.stage]||{}).boss?{hp:10,max:10,x:560,y:-40,state:'up',t:2.4,hurt:0}:null;},
 station(s){return GLY_X.findIndex(x=>Math.abs(x-s.p.x)<36);},
 control(s,dt){const p=s.p;let mx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));if(!mx&&s.held&&s.pointer&&Math.abs(s.aim.x-p.x)>10)mx=Math.sign(s.aim.x-p.x);
  p.x=clamp(p.x+mx*220*dt,40,W-40);if(mx){p.face=mx;p.walk+=dt*10;}else{const n=GLY_X.reduce((a,x)=>Math.abs(x-p.x)<Math.abs(a-p.x)?x:a,GLY_X[0]);if(Math.abs(n-p.x)<30)p.x+=(n-p.x)*Math.min(1,dt*10);}
  if(!p.ground){p.vy+=900*dt;p.y+=p.vy*dt;if(p.y>=0){p.y=0;p.vy=0;p.ground=true;}}
  for(const [code,kind] of [['KeyE','KeyE'],['KeyZ','KeyZ'],['KeyX','KeyX'],['Space','Space']])if(taps.has(code))this.act(s,kind);},
 act(s,code){const p=s.p;s.act=.22;if(code==='Space'&&p.ground){p.vy=-330;p.ground=false;}
  const b=s.boss;if(code==='KeyZ'&&b&&b.state==='down'&&Math.abs(b.x-p.x)<60){b.hp--;b.hurt=.2;burst(b.x,b.y+30,'#7cff6b',12);tone(240,.07,'square',.03);shake=4;b.state='up';b.t=1.6;
   if(b.hp<=0){b.state='dead';shfxKill(s,b.x,b.y,'#7cff6b',400);s.fx.push({kind:'pop',x:W/2,y:120,t:0,dur:1.6,txt:'THE SIPHON IS SEALED!',color:'#c6ffb0',big:true});arcadeClear(s);}return;}
  const st=this.station(s);if(st<0)return;const m=s.mol.find(m=>m.at===st&&m.wait);if(!m){if(code!=='Space')tone(300,.04,'triangle',.015);return;}
  const need=GLY_JOB[st][1];if(code!==need){arcadeOops(s,.08,'Station '+(st+1)+' is '+GLY_JOB[st][0]+': '+['add phosphates with USE (it spends ATP to energize the sugar).','split the 6-carbon sugar with ATTACK.','load NAD⁺ with BLASTER to capture high-energy electrons.','JUMP to catch the ATP it releases.'][st],GLY_X[st],GLY_Y-70);return;}
  if(st===0){m.p++;tone(600+m.p*80,.06,'triangle');s.tally.atp--;s.fx.push({kind:'pop',x:GLY_X[0],y:GLY_Y-60,t:0,dur:.7,txt:'+P  −ATP',color:'#ffd36b'});if(m.p<2)return;}
  if(st===2){s.tally.nadh+=2;s.fx.push({kind:'pop',x:GLY_X[2],y:GLY_Y-60,t:0,dur:.8,txt:'+2 NADH',color:'#9fe8ff'});}
  if(st===3){s.tally.atp+=4;s.fx.push({kind:'pop',x:GLY_X[3],y:GLY_Y-70,t:0,dur:.8,txt:'+4 ATP',color:'#ffd36b'});for(let i=0;i<6;i++)particles.push({x:GLY_X[3],y:GLY_Y-40,vx:(Math.random()-.5)*160,vy:-120-Math.random()*80,life:.6,max:.6,color:'#ffd36b'});}
  if(st===1)s.fx.push({kind:'pop',x:GLY_X[1],y:GLY_Y-60,t:0,dur:.8,txt:'6C → 3C + 3C',color:'#ffe0f0'});
  m.stage=st+1;m.wait=false;arcadeGood(s,GLY_X[st],GLY_Y-40,['#ffd36b','#ff9ad9','#9fe8ff','#ffd36b'][st],30);},
 update(s,dt){if(s.phase!=='fight'||!GLY_STAGES[s.stage])return;arcadeTick(s,dt);const st=GLY_STAGES[s.stage],k=st.goal?Math.min(1,s.done/st.goal):.5;const p=s.p;
  s.spawnT-=dt;if(s.spawnT<=0&&s.mol.filter(m=>m.stage===0).length<2){s.spawnT=lerpN(st.every[0],st.every[1],k);s.mol.push({x:-20,stage:0,at:-1,wait:false,p:0,ph:0,gone:false,t:0});}
  for(const m of s.mol){m.ph+=dt;if(m.gone){m.t+=dt;m.x+=120*dt;continue;}
   if(m.wait){m.t+=dt;if(m.t>12&&!m.warned){m.warned=true;s.virus=Math.min(1,s.virus+.05);toast('Glucose is piling up at station '+(m.at+1)+' ('+GLY_JOB[m.at][0]+'). Move there!',2.5);}continue;}
   const target=m.stage<4?GLY_X[m.stage]:W+40,ahead=s.mol.filter(o=>o!==m&&!o.gone&&o.x>m.x&&o.x-m.x<44).length;
   if(!ahead)m.x+=70*dt;if(m.stage<4&&m.x>=target){m.x=target;m.at=m.stage;m.wait=true;m.t=0;m.warned=false;}
   if(m.stage===4&&m.x>=W-30){m.gone=true;m.t=0;s.tally.pyr+=2;s.done++;s.fx.push({kind:'pop',x:W-60,y:GLY_Y-50,t:0,dur:.9,txt:'+2 PYRUVATE',color:'#c6ffb0'});tone(820,.1,'triangle');if(st.goal&&s.done>=st.goal)arcadeClear(s);}}
  s.mol=s.mol.filter(m=>!m.gone||m.t<.8);
  const b=s.boss;if(b&&b.state!=='dead'){b.hurt=Math.max(0,b.hurt-dt);b.t-=dt;
   if(b.state==='up'){b.y+=(-40-b.y)*dt*3;if(b.t<=0){const tg=s.mol.filter(m=>m.stage>=3&&!m.gone)[0];b.x=tg?clamp(tg.x,60,W-60):GLY_X[3];b.state='down';b.t=2;}}
   else if(b.state==='down'){b.y+=(GLY_Y-90-b.y)*dt*4;if(b.t<=0){const tg=s.mol.find(m=>!m.gone&&m.stage>=2&&Math.abs(m.x-b.x)<50);if(tg){tg.gone=true;tg.t=0;arcadeOops(s,.08,'The siphon stole sugar for the virus factory! ATTACK it when it reaches down.',b.x,GLY_Y-60);}b.state='up';b.t=2.4;}}}},
 drawMol(m){const g=ctx,x=m.x,y=GLY_Y-22+Math.sin(m.ph*4)*2;
  const hex=(cx,cy,r,col)=>{g.fillStyle=col;g.strokeStyle='#fff8';g.lineWidth=1.5;g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}g.closePath();g.fill();g.stroke();};
  const P=(cx,cy)=>{g.fillStyle='#ffd36b';g.beginPath();g.arc(cx,cy,4.5,0,7);g.fill();text('P',cx,cy+3,6,'#5a3a00','center');};
  if(m.stage<=1){hex(x,y,13,'#ff9ad9');if(m.p>0)P(x-15,y-10);if(m.p>1)P(x+15,y-10);if(m.stage===1){P(x-15,y-10);P(x+15,y-10);}}
  else{const tri=(cx,cy,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(cx,cy-10);g.lineTo(cx+10,cy+8);g.lineTo(cx-10,cy+8);g.closePath();g.fill();};
   const col=m.stage>=4?'#c6ffb0':m.stage===3?'#9fe8ff':'#ff9ad9';tri(x-12,y,col);tri(x+12,y,col);if(m.stage<4){P(x-12,y-14);P(x+12,y-14);}}},
 draw(s){const g=ctx;s.mol=s.mol||[];s.p=s.p||{x:GLY_X[0],face:1,walk:0,vy:0,y:0,ground:true};s.tally=s.tally||{atp:0,nadh:0,pyr:0};arcadeBackdrop('rgba(8,30,50,.5)');
  // the line
  g.fillStyle='#1d3b55';g.fillRect(0,GLY_Y-4,W,8);for(let x=(clock*40)%24;x<W;x+=24){g.fillStyle='#3b6a8f';g.fillRect(x,GLY_Y-2,12,4);}
  // a mitochondrion at the end, waiting for pyruvate
  g.fillStyle='rgba(255,160,90,.5)';g.beginPath();g.ellipse(W+10,GLY_Y-20,46,70,0,0,7);g.fill();g.strokeStyle='#ffd2a0';g.lineWidth=2;g.stroke();
  GLY_X.forEach((x,i)=>{const busy=s.mol.some(m=>m.at===i&&m.wait&&!m.gone),here=Math.abs(s.p.x-x)<36;
   g.fillStyle=busy?'rgba(255,211,107,.25)':'rgba(124,247,223,.08)';g.fillRect(x-40,GLY_Y-104,80,96);g.strokeStyle=here?'#7cf7df':'rgba(124,247,223,.35)';g.lineWidth=2;g.strokeRect(x-40,GLY_Y-104,80,96);
   text((i+1)+' '+GLY_JOB[i][0],x,GLY_Y-112,8,'#e8f6ff','center');text(GLY_JOB[i][2],x,GLY_Y-92,8,busy&&Math.sin(clock*8)>0?'#ffffff':'#ffd887','center');text(GLY_JOB[i][3],x,GLY_Y+22,7,'#9fc3d8','center');
   g.fillStyle='#4a7fa6';g.beginPath();g.arc(x,GLY_Y-70,12,Math.PI*.15,Math.PI*1.85);g.lineTo(x,GLY_Y-70);g.fill();});
  for(const m of s.mol){g.globalAlpha=m.gone?Math.max(0,1-m.t/.8):1;this.drawMol(m);g.globalAlpha=1;}
  const b=s.boss;if(b&&b.state!=='dead'){g.globalAlpha=b.hurt>0?.6:1;g.strokeStyle='#3ddc84';g.lineWidth=7;g.beginPath();g.moveTo(b.x,-10);g.quadraticCurveTo(b.x+20*Math.sin(clock*3),b.y/2,b.x,b.y);g.stroke();
   g.fillStyle='#1f6b33';g.beginPath();g.arc(b.x,b.y,15,0,7);g.fill();g.fillStyle='#07060c';g.beginPath();g.ellipse(b.x,b.y+12,9,5,0,0,7);g.fill();
   if(b.state==='down'){g.strokeStyle='rgba(255,45,85,'+(.4+.4*Math.sin(clock*14))+')';g.lineWidth=2;g.beginPath();g.arc(b.x,b.y+10,38,0,7);g.stroke();}g.globalAlpha=1;}
  const p=s.p;const fr=s.act>0?(s.act>.12?4:6):!p.ground?3:keys.has('ArrowLeft')||keys.has('ArrowRight')?[1,2,3][Math.floor(p.walk)%3]:0;tdRanger(p.x,GLY_Y+64+p.y,p.face,fr,.6);arcadeSwing(s,p.x,GLY_Y+30+p.y,p.face);
  rect('#06101ecc',10,58,190,20);text('ATP '+(s.tally.atp>=0?'+':'')+s.tally.atp+' · NADH +'+s.tally.nadh+' · PYRUVATE +'+s.tally.pyr,18,72,8,'#ffe9a8');
  if(b&&b.state!=='dead'&&s.phase==='fight')arcadeBossBar('THE SIPHON',b.hp,b.max);
  arcadeFrame(s,GLY_STAGES,'#7cc8ff',s.stage<1?'Glucose done '+(s.done||0)+'/'+GLY_STAGES[0].goal:'');},
 hud:s=>s.stage<1?'Glucose '+(s.done||0)+'/'+GLY_STAGES[0].goal:'Bio-scan'});

/* ---------- DNA · BASE-PAIR BEAT ----------
   The template strand scrolls in. When a base reaches the ring, press the button for its partner:
   A pairs with T, G pairs with C. The four action buttons are the four bases (shown on screen).
   Generous timing: it is about the pairing rule, not reflexes. Mini-boss: the Mutagen, a corrupted
   stretch that comes in fast bursts; every correct pair damages it. */
const DNA_HIT=150,DNA_Y=150,DNA_KEYS={KeyE:'C',KeyX:'G',KeyZ:'T',Space:'A'},DNA_PAIR={A:'T',T:'A',G:'C',C:'G'},DNA_COL={A:'#3ddc84',T:'#ff5d78',G:'#4aa8ff',C:'#ffc83d'};
/* One long wave (Tom: three waves was too long). The strand speeds up as you go: gap and speed ramp from the first value
   to the second as the pairs fill in. stages:1 hands over all three samples when it is cleared (shooterStageClear). */
const DNA_STAGES=[
 {goal:36,gap:[1.2,.78],speed:[95,138],guide:['MATCH THE PARTNER','When a base reaches the ring, press its partner. A ↔ T, G ↔ C.','The strand speeds up as you copy. Missed one? Keep pairing!']}];
function dnaRamp(s,key){const st=DNA_STAGES[0],k=Math.min(1,(s.done||0)/st.goal);return st[key][0]+(st[key][1]-st[key][0])*k;}
/* where the base diamond sits: bigger on touchscreens, where you tap it directly */
function dnaPad(){const t=document.body.classList.contains('touch');return t?{touch:true,hide:typeof matchMedia==='function'&&matchMedia('(orientation: portrait)').matches,cx:W-84,cy:H-92,sp:48,r:23,hit:30}:{touch:false,cx:W-90,cy:H-96,sp:34,r:16,hit:18};}
ARCADE['dna:0']=arcadeBase({
 stages:1,
 controls:'Arcade mode! When a base reaches the ring, press its partner: A pairs with T, G pairs with C. Each of the four action buttons is a base, shown in the diamond on screen. On a touchscreen, just tap the bases in the diamond.',
 line:'Mitosis is copying broken code. I fix the code first: every base gets its true partner.',
 setup(s){s.notes=[];s.done=0;s.next=.8;s.t0=s.t;s.boss=null;s.hits=[];},
 control(s){for(const [code,b] of Object.entries(DNA_KEYS))if(taps.has(code))this.hit(s,b);
  if(s.held&&s.pointer&&s.tapT!==s.t){/* tapping the on-screen diamond also works */const L=dnaPad(),d=L.hide?null:[['C',0,-1],['G',-1,0],['T',1,0],['A',0,1]].find(([,dx,dy])=>Math.hypot(s.aim.x-(L.cx+dx*L.sp),s.aim.y-(L.cy+dy*L.sp))<L.hit);if(d&&!s.tapLock){s.tapLock=true;this.hit(s,d[0]);}}if(!s.held)s.tapLock=false;},
 hit(s,base){s.act=.15;const n=s.notes.filter(n=>!n.done&&Math.abs(n.x-DNA_HIT)<46).sort((a,b)=>Math.abs(a.x-DNA_HIT)-Math.abs(b.x-DNA_HIT))[0];
  if(!n){tone(300,.04,'triangle',.015);return;}
  if(DNA_PAIR[n.b]===base){n.done='ok';n.got=base;s.done++;arcadeGood(s,DNA_HIT,DNA_Y-40,DNA_COL[base],30);tone({A:523,T:587,G:659,C:784}[base],.09,'triangle');
   const b=s.boss;if(b){b.hp--;b.hurt=.15;if(b.hp<=0){b.dead=true;s.fx.push({kind:'pop',x:W/2,y:110,t:0,dur:1.6,txt:'THE MUTAGEN IS REPAIRED!',color:'#c6ffb0',big:true});shfxKill(s,W/2,DNA_Y,'#7cff6b',400);arcadeClear(s);}}
   else if(s.done>=DNA_STAGES[0].goal)arcadeClear(s);}
  else{n.done='bad';n.got=base;arcadeOops(s,.07,null,DNA_HIT,DNA_Y-40);}}, // no pop-up hint: it covered the bases being read; the red base and ✗ show the miss
 update(s,dt){if(s.phase!=='fight')return;arcadeTick(s,dt);const st=DNA_STAGES[0];if(s.boss&&s.boss.dead)return;
  s.next-=dt;if(s.next<=0&&(!st.goal||s.done<st.goal)){const burstGap=s.boss&&(Math.floor(s.t)%6<2)?.55:1;s.next=dnaRamp(s,'gap')*burstGap;s.notes.push({b:'ATGC'[(Math.random()*4)|0],x:W+20,done:'',t:0});}
  const spd=dnaRamp(s,'speed');for(const n of s.notes){n.x-=spd*dt;if(n.done)n.t+=dt;if(!n.done&&n.x<DNA_HIT-48){n.done='miss';s.virus=Math.min(1,s.virus+.03);s.combo=0;s.fx.push({kind:'pop',x:DNA_HIT-30,y:DNA_Y+50,t:0,dur:.8,txt:n.b+' ↔ '+DNA_PAIR[n.b],color:'#ffd9a0'});}}
  s.notes=s.notes.filter(n=>n.x>-30);
  },
 draw(s){const g=ctx;s.notes=s.notes||[];arcadeBackdrop('rgba(20,16,4,.5)');const b=s.boss;
  if(b&&!b.dead){g.fillStyle='rgba(124,255,107,'+(.05+.05*Math.sin(clock*6))+')';g.fillRect(0,0,W,H);}
  // backbones: template on top, the new strand being built below
  g.strokeStyle='#c9a24a';g.lineWidth=5;g.beginPath();for(let x=0;x<=W;x+=8)g.lineTo(x,DNA_Y-28+Math.sin(x/40+clock)*3);g.stroke();
  g.strokeStyle='#7cf7df88';g.lineWidth=5;g.beginPath();for(let x=0;x<=DNA_HIT;x+=8)g.lineTo(x,DNA_Y+40+Math.sin(x/40+clock)*3);g.stroke();
  // the polymerase ring
  g.strokeStyle='rgba(124,247,223,'+(.6+.3*Math.sin(clock*8))+')';g.lineWidth=4;g.beginPath();g.ellipse(DNA_HIT,DNA_Y+6,34,54,0,0,7);g.stroke();text('POLYMERASE',DNA_HIT,DNA_Y+78,7,'#7cf7df','center');
  for(const n of s.notes){const x=n.x,glitch=b&&!b.dead&&Math.random()<.04?((Math.random()-.5)*6):0;g.globalAlpha=n.done==='miss'?.35:1;
   g.fillStyle=DNA_COL[n.b];g.fillRect(x-9+glitch,DNA_Y-26,18,30);text(n.b,x+glitch,DNA_Y-6,12,'#08101c','center');
   if(n.done==='ok'||n.done==='bad'){g.fillStyle=n.done==='ok'?DNA_COL[n.got]:'#ff2d55';g.fillRect(x-9,DNA_Y+8,18,30);text(n.got,x,DNA_Y+28,12,'#08101c','center');g.strokeStyle=n.done==='ok'?'#ffffff99':'#ff2d55';g.lineWidth=2;g.beginPath();g.moveTo(x,DNA_Y+4);g.lineTo(x,DNA_Y+8);g.stroke();}
   g.globalAlpha=1;}
  // the button diamond: which button is which base
  const L=dnaPad(),cx=L.cx,cy=L.cy;if(!L.hide){[['C',0,-1,'USE'],['G',-1,0,'BLASTER'],['T',1,0,'ATTACK'],['A',0,1,'JUMP']].forEach(([bs,dx,dy,lab])=>{const x=cx+dx*L.sp,y=cy+dy*L.sp;g.fillStyle=DNA_COL[bs];g.beginPath();g.arc(x,y,L.r,0,7);g.fill();if(L.touch){g.strokeStyle='#ffffffaa';g.lineWidth=2;g.stroke();}text(bs,x,y+(L.touch?7:5),L.touch?18:13,'#08101c','center');if(!L.touch)text(lab,x,y+(dy>0?28:dy<0?-20:28),6,'#cfe4f0','center');});
  text('A ↔ T   G ↔ C',L.touch?cx-L.sp*2-34:cx,L.touch?cy+4:cy+74,9,'#ffe9a8','center');}
  if(b&&!b.dead&&s.phase==='fight')arcadeBossBar('THE MUTAGEN',b.hp,b.max);
  arcadeFrame(s,[DNA_STAGES[0],DNA_STAGES[0],DNA_STAGES[0]],'#ffc83d',s.stage<1?'Pairs '+(s.done||0)+'/'+DNA_STAGES[0].goal:'');},
 hud:s=>s.stage<1?'Pairs '+(s.done||0)+'/'+DNA_STAGES[0].goal:''});
