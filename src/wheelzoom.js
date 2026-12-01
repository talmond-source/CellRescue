/* ---------- The codon wheel, one letter at a time (1.1) ----------
   Reading a codon is three choices, so the wheel asks for them one at a time and zooms in as you go:
     step 0  the whole wheel: pick the 1st letter (a quarter of the inner ring)
     step 1  zoomed into that quarter: pick the 2nd letter (the middle ring)
     step 2  zoomed into that sixteenth: the four codons with their 3rd letters; pick the amino acid on the rim
   A wrong letter explains itself and the wheel stays put. Each right letter zooms in; the amino acid zooms back out
   for the next codon. Keys / D-pad: ← → move, Z (or A) confirms, ↑ goes back a step. Touch: tap the piece you want;
   tap the BACK button to zoom out. */
(function(){const R=SHOOTERS.ribosome;if(!R)return;
 const BASE_COL={U:'#c58cff',C:'#4aa3ff',A:'#ff5c6c',G:'#3ddc84'},CLIPW=346;
 const plainNew=R.newBuild,plainPress=R.press,plainUpdate=R.update;
 R.newBuild=function(s){plainNew.call(this,s);Object.assign(s.build,{step:0,q:0,k:0,view:{z:1,rot:0,fx:WH.x,fy:WH.y,cy:WH.y}});};
 const want=b=>b.seq[b.pos]||'AUG';
 // the view each step zooms to: z = zoom, rot = turn so the chosen piece points up, (fx,fy) = the point that ends up in the middle
 function target(b){if(b.step===0)return {z:1,rot:0,fx:WH.x,fy:WH.y,cy:WH.y};
  const a=b.step===1?whAng(b.q*16+8):whAng(b.q*16+b.k*4+2),rf=b.step===1?86:108,z=b.step===1?1.85:4;
  return {z,rot:-Math.PI/2-a,fx:WH.x+Math.cos(a)*rf,fy:WH.y+Math.sin(a)*rf,cy:b.step===1?212:200};}
 function toWheel(b,x,y){const v=b.view,dx=(x-WH.x)/v.z,dy=(y-v.cy)/v.z,c=Math.cos(-v.rot),sn=Math.sin(-v.rot);return [v.fx+dx*c-dy*sn,v.fy+dx*sn+dy*c];}
 function codonAt(b,x,y){const [wx,wy]=toWheel(b,x,y),dx=wx-WH.x,dy=wy-WH.y;let a=Math.atan2(dy,dx)+Math.PI/2;if(a<0)a+=Math.PI*2;return {i:Math.floor(a/(Math.PI*2/64))%64,d:Math.hypot(dx,dy)};}
 const BACK={x:8,y:326,w:58,h:26};   // H is 360 (engine.js loads after this file)
 // the choices available at this step, as codon-index ranges
 function choices(b){if(b.step===0)return [0,1,2,3].map(q=>({lo:q*16,hi:q*16+15,val:q}));if(b.step===1)return [0,1,2,3].map(k=>({lo:b.q*16+k*4,hi:b.q*16+k*4+3,val:k}));
  const lo=b.q*16+b.k*4;return WHEEL.groups.map((g,n)=>({g,n})).filter(({g})=>g.start>=lo&&g.end<=lo+3).map(({g,n})=>({lo:g.start,hi:g.end,val:n}));}
 function cur(b){return b.step===0?b.q:b.step===1?b.k:b.sel;}
 function setCur(b,v){if(b.step===0)b.q=v;else if(b.step===1)b.k=v;else b.sel=v;}
 function pick(s,b,val){const c=want(b);setCur(b,val);
  if(b.step<2){const letter=BASES[val],need=c[b.step];
   if(letter!==need){b.wrong++;b.shake=.3;s.mistakes++;tone(110,.15,'sawtooth',.03);toast('The '+['1st','2nd'][b.step]+' letter of '+c+' is '+need+', not '+letter+'. '+(b.step===0?'Find '+need+' in the inner ring.':'Find '+need+' in the middle ring.'),3.5);return;}
   b.step++;b.wrong=0;tone(520+b.step*120,.07,'triangle');if(b.step===2){const ch=choices(b);b.sel=ch[0].val;}return;}
  const got=WHEEL.groups[val].aa,need=WHEEL.aaOf(c);
  if(got===need){b.chain.push(need);b.pos++;b.wrong=0;b.step=0;tone(560+b.pos*60,.08,'triangle');
   if(need==='*'){b.done=.01;tone(880,.3,'triangle');toast('STOP codon: the ribosome releases the finished interferon. Missile loaded!',3);}else toast(c+' → '+AA_NAMES[need],1.6);}
  else{b.wrong++;b.shake=.3;s.mistakes++;tone(110,.15,'sawtooth',.03);toast('Look at the 3rd letter, '+c[2]+': '+c+' codes for '+AA_NAMES[need]+'.',3.5);}}
 R.keysPick=function(s,dt){const b=s.build;if(b.done)return;const ch=choices(b),i=Math.max(0,ch.findIndex(c=>c.val===cur(b)));
  for(const [k,d] of [['ArrowRight',1],['ArrowLeft',-1]])if(taps.has(k)){setCur(b,ch[(i+d+ch.length)%ch.length].val);s.pointer=false;tone(500,.03,'square',.01);}
  if(taps.has('ArrowUp')&&b.step>0){b.step--;s.pointer=false;tone(380,.05,'triangle');}};
 R.press=function(s,byPointer){if(s.phase!=='build')return plainPress.call(this,s,byPointer);const b=s.build;if(b.done)return;
  if(byPointer||s.pointer){const {x,y}=s.aim;
   if(b.step>0&&x>=BACK.x&&x<=BACK.x+BACK.w&&y>=BACK.y&&y<=BACK.y+BACK.h){b.step--;tone(380,.05,'triangle');return;}
   if(x>CLIPW)return;const {i,d}=codonAt(b,x,y);if(b.step===0&&(d<4||d>WH.r[4]+8))return;const c=choices(b).find(c=>i>=c.lo&&i<=c.hi);
   if(!c){if(b.step>0){b.step--;tone(380,.05,'triangle');}return;}   // a tap outside the zoomed piece steps back out
   return pick(s,b,c.val);}
  pick(s,b,cur(b));};
 R.update=function(s,dt){if(s.phase==='build'){const b=s.build;b.shake=Math.max(0,b.shake-dt);
   if(s.pointer&&!b.done){const {x,y}=s.aim;if(x<=CLIPW){const {i}=codonAt(b,x,y),c=choices(b).find(c=>i>=c.lo&&i<=c.hi);if(c)setCur(b,c.val);}}
   const t=target(b),v=b.view,k=Math.min(1,dt*7);let dr=t.rot-v.rot;while(dr>Math.PI)dr-=Math.PI*2;while(dr<-Math.PI)dr+=Math.PI*2;
   v.z+=(t.z-v.z)*k;v.rot+=dr*k;v.fx+=(t.fx-v.fx)*k;v.fy+=(t.fy-v.fy)*k;v.cy+=(t.cy-v.cy)*k;
   if(b.done){b.done+=dt;if(b.done>1.3){s.ammo+=12;s.phase='fight';toast('Fire interferon at the virions! (aim and click, or arrows + Z)',3);updateHUD();}}return;}
  return plainUpdate.call(this,s,dt);};
 R.drawWheel=function(s){const b=s.build,g=ctx,v=b.view,sh=b.shake?Math.sin(clock*80)*3:0,c=want(b),r=WH.r,x=WH.x,y=WH.y;
  rect('#050c1aee',0,0,W,H);
  const ch=choices(b),on=ch.find(q=>q.val===cur(b))||ch[0],inStep=i=>b.step===0||(b.step===1?i>>4===b.q:i>>2===b.q*4+b.k);
  g.save();g.beginPath();g.rect(0,0,CLIPW,H);g.clip();g.translate(x+sh,v.cy);g.scale(v.z,v.z);g.rotate(v.rot);g.translate(-v.fx,-v.fy);
  const ring=(r0,r1,from,to,fill)=>{g.beginPath();g.arc(x,y,r1,whAng(from),whAng(to+1));g.arc(x,y,r0,whAng(to+1),whAng(from),true);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle='#06101e';g.lineWidth=1/v.z;g.stroke();};
  const label=(str,a,rr,size,col,radial)=>{g.save();g.translate(x+Math.cos(a)*rr,y+Math.sin(a)*rr);const sa=a+v.rot;let rot=radial?sa+(Math.sin(sa)>0?-Math.PI/2:Math.PI/2):0;g.rotate(rot-v.rot);text(str,0,size*.4,size,col,'center');g.restore();};
  const dim=i=>inStep(i)?1:.25;
  // ring 1: the 1st letter
  for(let q=0;q<4;q++){const hl=b.step===0?q===on.val:q===b.q;g.globalAlpha=b.step===0||q===b.q?1:.25;ring(r[0]+6,r[1],q*16,q*16+15,hl?BASE_COL[BASES[q]]:BASE_COL[BASES[q]]+'66');label(BASES[q],whAng(q*16+8),15,11,'#ffffff');}
  // ring 2: the 2nd letter
  for(let k=0;k<16;k++){const q=k>>2,hl=(b.step===1&&q===b.q&&(k&3)===on.val)||(b.step===2&&k===b.q*4+b.k);g.globalAlpha=(b.step===0||q===b.q)&&(b.step<2||k===b.q*4+b.k)?1:.25;
   ring(r[1],r[2],k*4,k*4+3,hl?BASE_COL[BASES[k&3]]:BASE_COL[BASES[k&3]]+(b.step>=1&&q===b.q?'99':'55'));label(BASES[k&3],whAng(k*4+2),38,9,'#ffffff');}
  // ring 3: the 3rd letter (64 of them)
  for(let i=0;i<64;i++){const hl=b.step===2&&i>=on.lo&&i<=on.hi;g.globalAlpha=dim(i);ring(r[2],r[3],i,i,hl?BASE_COL[BASES[i&3]]:BASE_COL[BASES[i&3]]+(b.step===2&&inStep(i)?'99':'44'));
   label(BASES[i&3],whAng(i+.5),hl?102:99,hl?12:10,'#ffffff',true);
   }
  // the rim: amino acids
  WHEEL.groups.forEach((gr,n)=>{const hl=b.step===2&&n===on.val,vis=b.step===2?inStep(gr.start):b.step===1?gr.start>>4===b.q:true;g.globalAlpha=vis?1:.25;
   ring(r[3],r[4],gr.start,gr.end,hl?'#ffd36b':gr.aa==='*'?'#5a1424':'#14243a');label(AA_NAMES[gr.aa],whAng((gr.start+gr.end+1)/2),140,gr.end>gr.start?10:8,hl?'#1a1000':gr.aa==='*'?'#ffb0c0':'#e8f6ff',true);});
  g.globalAlpha=1;g.fillStyle='#050c1a';g.beginPath();g.arc(x,y,6,0,7);g.fill();g.restore();
  // the step strip over the wheel: 1st ✓ → 2nd → amino acid
  const done=[b.step>0?c[0]:'?',b.step>1?c[1]:'?'];rect('#06101ee8',72,H-36,214,30);
  ['1st','2nd','3rd + rim'].forEach((t,i)=>{const act=i===b.step,ok=i<b.step,xx=80+i*64;text(t,xx,H-24,7,act?'#ffd36b':ok?'#9effc4':'#6c88a0');text(i<2?(ok?done[i]+' ✓':act?'?':'·'):(act?'on the rim':'·'),xx,H-11,i<2?11:7,act?'#ffffff':ok?'#9effc4':'#6c88a0');});
  if(b.step>0){rect('#14243a',BACK.x,BACK.y,BACK.w,BACK.h);rect('#4aa3ff',BACK.x,BACK.y,3,BACK.h);text('◀ BACK',BACK.x+33,BACK.y+15,8,'#cfe4f0','center');}
  // the right panel
  const px=354,Y=58;text('BUILD THE INTERFERON MISSILE',px,Y+40,11,'#ffd36b');text('Stage '+(s.stage+1)+' of 3 · real interferon-β starts M-T-N-K-C-L-L-Q',px,Y+54,8,'#a9c7d8');
  text('mRNA',px,Y+78,9,'#e8f6ff');const cs=Math.min(31,(W-px-52)/b.seq.length);b.seq.forEach((cd,i)=>{const cx=px+44+i*cs,cu=i===b.pos;rect(cu?'#ffd36b':i<b.pos?'#26364f':'#14243a',cx-1,Y+66,cs-2,16);text(cd,cx+cs/2-1.5,Y+78,cs<29?8:9,cu?'#1a1000':i<b.pos?'#6c88a0':'#e8f6ff','center');});
  if(b.pos<b.seq.length)text('▲',px+44+b.pos*cs+cs/2-2,Y+93,9,'#ffd36b','center');
  text('PROTEIN',px,Y+114,9,'#e8f6ff');const ps=Math.min(30,(W-px-84)/b.seq.length);b.chain.forEach((a,i)=>{const cx=px+70+i*ps;ctx.fillStyle=a==='*'?'#ff5c6c':['#3ddc84','#4aa3ff','#ff9f43','#c58cff'][i%4];ctx.beginPath();ctx.arc(cx,Y+110,Math.min(12,ps/2-1),0,7);ctx.fill();text(a==='*'?'■':AA_NAMES[a],cx,Y+113,ps<28?6:7,'#06101e','center');if(i)rect('#e8f6ff',cx-ps/2-1,Y+109,3,2);});
  // what to do right now, in big letters: the codon with the letter we are on lit up
  text('READ THE CODON',px,Y+148,9,'#a9c7d8');[0,1,2].forEach(i=>{const act=i===b.step||(b.step===2&&i===2),ok=i<b.step;rect(act?'#ffd36b':ok?'#1d4a3a':'#14243a',px+i*34,Y+156,30,30);text(c[i],px+15+i*34,Y+178,16,act?'#1a1000':ok?'#9effc4':'#e8f6ff','center');});
  const step=['Find '+c[0]+' in the INNER ring (the 1st letter).','Now find '+c[1]+' in the MIDDLE ring (the 2nd letter).','Find '+c[2]+' in the OUTER ring, then pick the amino acid on the rim beside it.'][b.step];
  const words=step.split(' ');let line='',ly=Y+204;for(const w of words){if((line+w).length>36){text(line,px,ly,9,'#e8f6ff');ly+=13;line='';}line+=w+' ';}text(line,px,ly,9,'#e8f6ff');
  text(touchUI.on?'Tap the piece you want · BACK zooms out':'← → move · Z confirms · ↑ goes back a step',px,Y+250,8,'#a9c7d8');
  if(b.done){ctx.globalAlpha=Math.min(1,b.done*2);shooterCard(['MISSILE LOADED','Interferon: Met-'+b.chain.filter(a=>a!=='*'&&a!=='M').map(a=>AA_NAMES[a]).join('-')+' (the real protein is 187 amino acids long)'],'#9effc4',150);ctx.globalAlpha=1;}};
})();
