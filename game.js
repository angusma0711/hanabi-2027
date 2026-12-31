(() => {
'use strict';
const $=id=>document.getElementById(id);
const root=$('game'), panel=$('panel'), canvas=$('art'), c=canvas.getContext('2d');
const pi2=2*Math.PI, W=1600, H=900, feet=842, limit=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const rand=(a,b)=>a+Math.random()*(b-a), choose=arr=>arr[Math.floor(Math.random()*arr.length)];
const icon=s=>'<svg aria-hidden="true"><use href="#i-'+s+'"/></svg>';
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const colors=['#ffd061','#fe7391','#61eaff','#c795ff','#87ffba','#ff9f64'];
const styles=['peony','star','ring','heart','willow','double','rainbow'];
const speed=515;
const seconds=60, countdownAt=seconds-3;
const music=$('track1');
// Skyward is 120 BPM. Each row is a beat, x, y, and optional horizontal swing.
// Give slower runs their remaining chances instead of skipping notes on a miss.
const course=[
 [0,1160,266],[6,440,235],[12,900,329],[18,1340,252],[24,580,301],[30,1080,238],
 [36,380,277,82],[41,980,214,108],[46,510,316,95],[51,1130,260,88],[56,620,229,100],[61,1040,314,94],
 [66,420,260],[70,1100,223],[74,650,336],[78,1230,308],[82,590,221],[86,980,272],
 [90,410,231],[94,990,326],[98,530,262],[102,1010,228],[105,560,308],[108,1090,263]
].map(([beat,x,y,drift=0],i)=>({at:beat*.5,x,y,drift,count:i<12?2:3,
 ttl:3.6-2.1*i/23,num:i>=12&&i<18?1+i%3:0}));
const goal=course.reduce((n,w)=>n+w.count,0);
const rules='跑進光圈，看到剔號就發射，一次點亮 2 至 3 顆星。光圈會愈收愈快，錯過就要換位追。';
const key='hanabi2027.state.1';
let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
const mixVal=(v,d)=>Number.isFinite(v)?limit(v,0,1):d;
const prefs={actor:saved.actor==='girl'?'girl':'boy',volume:mixVal(saved.volume,.70),effects:mixVal(saved.effects,.58),muted:!!saved.muted,
 best:limit(saved.minuteBest|0,0,goal)};
function save(){try{localStorage.setItem(key,JSON.stringify({...saved,...prefs,minuteBest:prefs.best}))}catch{}}
const sound=new Soundtrack(prefs,soundIcons);
function soundIcons(){
 const mute=$('mute');
 mute.innerHTML=icon(prefs.muted?'mute':'audio');
 mute.title=prefs.muted?'取消靜音':'靜音';mute.setAttribute('aria-label',mute.title);
 if($('quiet'))$('quiet').textContent=prefs.muted?'取消靜音':'全部靜音';
}
soundIcons();
const fx=new Fireworks();
let state='home',who=prefs.actor,page='',round=null,nextHome=3;
let time=0,sim=0,noticeUntil=0,prev=0,sequence=null,held=new Set(),tasks=[];
const pointer={left:new Set(),right:new Set()};
function later(delay,fn){tasks.push({at:sim+delay,fn})}
function resetWorld(){clearInput();fx.clear();tasks=[];noticeUntil=0;$('flash').hidden=true}
function display(s){
 state=s;root.dataset.state=s;
 $('intro').hidden=s!=='home';
 $('hud').hidden=$('hold').hidden=$('deck').hidden=s!=='play';
 $('number').hidden=s!=='count';$('ending').hidden=s!=='final';
 $('settings').hidden=s==='count';
 $('midnight').setAttribute('aria-hidden',String(s!=='final'));
 $('world').style.opacity=s==='play'?'0':'1';
}
function home(initial=false){
 dismiss();resetWorld();display('home');round=null;sequence=null;nextHome=sim+2.8;
 if(!sound.active||sound.index!==0)sound.play(0,false,!initial);
 if(!motion.matches){fx.burst(335,231,colors[2],.86,'peony');fx.burst(1265,245,colors[1],.88,'peony')}
}
// Try menu playback on page load. If blocked, use the first normal interaction.
function enableMenu(){
 if(state!=='home'||document.hidden)return;
 if(!sound.active||$('track0').paused)sound.play(0);
 else sound.unlock();
}
document.addEventListener('click',enableMenu,{capture:true});
document.addEventListener('keydown',enableMenu,{capture:true});
function notice(msg,seconds=1.8){
 $('flash').textContent=msg;$('flash').hidden=false;noticeUntil=sim+seconds;
}
function fmt(n){return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')}
function showDialog(view,head,body,focus,eyebrow=''){
 page=view;clearInput();
 panel.innerHTML=(eyebrow?'<div class="eyebrow">'+eyebrow+'</div>':'')+'<h2 id="panelTitle">'+head+'</h2>'+body;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
 if(focus)$(focus)?.focus({preventScroll:true});
}
function dismiss(){if(panel.open)panel.close();page='';clearInput()}
function setup(){
 who=prefs.actor;
 showDialog('setup','選擇角色',
 '<div class="pickers" aria-label="選擇角色">'+['boy','girl'].map((a,i)=>'<button class="actor" data-who="'+a+'" aria-pressed="'+(a===who)+'"><canvas width="300" height="230"></canvas>'+(i?'女角色':'男角色')+'</button>').join('')+'</div>'+
 '<p id="task"><b>'+seconds+' 秒內點亮 '+goal+' 顆星</b>'+rules+'</p>'+
 (prefs.best?'<div class="best">最佳紀錄　'+prefs.best+' / '+goal+'</div>':'')+
 '<div class="controls"><button id="home" class="glass">'+icon('back')+'返回</button><button id="start" class="gold">'+icon('play')+'開始挑戰</button></div>','start','花火挑戰');
 for(const b of panel.querySelectorAll('.actor')){
   const a=b.dataset.who;
   drawActor(b.querySelector('canvas').getContext('2d'),a,150,223,209,a==='boy'?1:-1,'portrait',0,0);
   b.onclick=()=>{who=a;panel.querySelectorAll('.actor').forEach(v=>v.setAttribute('aria-pressed',String(v===b)))};
 }
 $('home').onclick=()=>home();$('start').onclick=start;
}
function resume(){
 dismiss();
 if(state==='play'&&!round.silent){round.stalled=0;sound.play(1)}
}
function toggleMute(){sound.setMuted();save()}
function settings(){
 const last=page;
 if(state==='play')sound.stop();
 showDialog('settings','音樂及設定',
  '<div class="tracks">'+icon('note')+(state==='home'?'首頁　Snowlight':'花火挑戰　Skyward')+'</div>'+
  '<label class="setting">音樂音量<input type="range" min="0" max="1" step=".01" id="volume" value="'+prefs.volume+'"></label>'+
  '<label class="setting">煙花音效<input type="range" min="0" max="1" step=".01" id="effects" value="'+prefs.effects+'"></label>'+
  '<p>方向鍵或 A、D 移動，空白鍵發射。<br>手機可按住方向鈕，或輕觸步道走到指定位置。</p>'+
  '<div class="controls"><button id="quiet" class="glass"></button><button class="gold" id="close">完成</button></div>','close');
 soundIcons();
 for(const a of ['volume','effects'])$(a).oninput=()=>{
   prefs[a]=Number($(a).value);prefs.muted=false;sound.unlock();soundIcons();save();
 };
 $('effects').onchange=()=>sound.sound('boom');
 $('quiet').onclick=toggleMute;
 $('close').onclick=()=>last==='pause'?pause():resume();
}
function pause(){
 if(state!=='play'||round.ending)return;
 sound.stop();
 showDialog('pause','暫停中','<p>'+rules+'</p>'+
  '<div class="controls"><button class="glass" id="home">'+icon('home')+'主頁</button><button class="glass" id="reset">重新開始</button><button id="resume" class="gold">'+icon('play')+'繼續</button></div>'+
  '<button class="close" id="change">'+icon('settings')+'音樂及設定</button>', 'resume');
 $('home').onclick=()=>home();$('resume').onclick=resume;$('reset').onclick=start;$('change').onclick=settings;
}
function finishScore(){
 prefs.best=Math.max(prefs.best,round.stars);save();
}
function timeout(){
 round.ending=true;sound.stop();finishScore();$('number').hidden=true;$('flash').hidden=true;
 showDialog('score','時間到了',
 '<div id="score">'+round.stars+' <small>/ '+goal+'</small></div>'+
 '<p>還差 '+(goal-round.stars)+' 顆星。看到剔號就可以發射，<br>不用等煙花升到最高點。</p>'+
 '<div class="controls"><button id="home" class="glass">'+icon('home')+'主頁</button><button id="retry" class="gold">再試一次</button></div>','retry','花火挑戰');
 $('home').onclick=()=>home();$('retry').onclick=start;
}
panel.addEventListener('cancel',e=>{
 e.preventDefault();
 if(page==='score')home();else if(page==='settings')$('close').click();else resume();
});
$('challenge').onclick=setup;
$('hold').onclick=pause;$('mute').onclick=toggleMute;$('settings').onclick=settings;
$('large').hidden=!document.fullscreenEnabled;
$('large').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('large').hidden=true}};
document.addEventListener('fullscreenchange',()=>{
 const title=document.fullscreenElement?'離開全螢幕':'全螢幕';$('large').title=title;$('large').setAttribute('aria-label',title);
});
function start(){
 prefs.actor=who;save();dismiss();resetWorld();display('play');sequence=null;
 round={x:800,facing:1,phase:0,dir:0,walk:null,cast:0,cheer:0,age:0,stalled:0,silent:false,
  last:-1,hits:0,stars:0,misses:0,combo:0,targets:[],next:0,ending:false,flash:0};
 $('chapter').textContent='花火挑戰';
 $('shoot').classList.remove('ready');
 sound.play(1,true);
 newTargets();updateHud();
}
function updateHud(){
 const r=round,t=r.targets[0],left=Math.max(0,Math.ceil(seconds-r.age));
 $('points').textContent=r.stars+' / '+goal;
 $('timer').textContent=fmt(left);$('timerBox').classList.toggle('low',left<=10);
 let tip='跑進光圈，看到剔號就發射';
 if(r.stars===goal)tip='全部點亮！一起迎接 2027';
 else if(t?.num)tip='按數字順序發射，瞄準第 '+t.num+' 組';
 else if(t?.drift)tip='追上移動光圈，看到剔號就發射';
 else if(r.hits>=18)tip='最後衝刺！光圈只維持 '+course[r.hits].ttl.toFixed(1)+' 秒';
 else if(r.hits>0)tip='光圈愈來愈快，看到剔號就發射';
 $('tip').textContent=tip;
}
const lanes=Array.from({length:63},(_,i)=>180+i*20);
const nearest=(xs,aim)=>xs.reduce((a,b)=>Math.abs(a-aim)<=Math.abs(b-aim)?a:b);
function placeTarget(t,expired=false){
 // Reserve 0.7 s to react and fire, even at the farthest point of a moving star.
 const player=round.x,reach=(t.ttl-.7)*speed-t.drift;
 const valid=lanes.filter(x=>x>=180+t.drift&&x<=1420-t.drift&&
  Math.abs(x-player)>=(expired?180:280)+t.drift&&Math.abs(x-player)<=reach);
 const others=round.targets.slice(1);
 let options=valid;
 if(expired){
  // At a boundary there may only be room on one side of the player.
  const far=valid.filter(x=>Math.abs(x-t.x)>=190);
  options=far.length?far:valid.filter(x=>Math.abs(x-t.x)>=100);
 }
 const clear=options.filter(x=>others.every(o=>Math.abs(o.x-x)>=200));
 if(clear.length)options=clear;
 t.base=t.x=expired?choose(options):nearest(options,t.base);
 t.age=0;
 // Preserve preview positions unless the new active star would cover one.
 for(const o of others){
  if(Math.abs(o.x-t.x)<200)o.base=o.x=nearest(lanes.filter(x=>
   round.targets.every(a=>a===o||Math.abs(a.x-x)>=200)),o.x);
 }
}
function newTargets(){
 const r=round,k=r.hits;
 const stop=course[k].num?k+4-course[k].num:k+1;
 for(let i=k+r.targets.length;i<stop;i++){
  const w=course[i],color=w.num?colors[w.num-1]:w.drift?colors[2]:colors[0];
  r.targets.push({...w,base:w.x,color,age:0,active:false});
 }
 r.targets[0].active=true;placeTarget(r.targets[0]);
 updateHud();
}
function fraction(t){return limit(1-t.age/t.ttl,0,1)}
function radius(t){return 114*Math.sqrt(fraction(t))}
function aligned(t){return t.age<t.ttl&&Math.abs(round.x-t.x)<=radius(t)}
function advanceTarget(dt){
 const r=round,t=r.targets[0];
 if(!t?.active){
   if(r.age+1e-7>=r.next)newTargets();
   return;
 }
 t.age+=dt;
 if(t.age>=t.ttl-1e-8){
   placeTarget(t,true);r.combo=0;r.misses++;
   notice('光圈換位了！',.8);
 }else if(t.drift)t.x=t.base+t.drift*Math.sin(t.age*1.78);
}
function shoot(){
 const r=round;
 if(state!=='play'||panel.open||r.ending||sim-r.last<.26)return;
 const t=r.targets[0];
 if(!t?.active||r.age>=seconds||music.ended&&!r.silent)return;
 r.cast=.30;r.last=sim;
 const x=r.x+r.facing*55,y=feet-142;
 sound.sound('launch');
 if(!aligned(t)){
   fx.launch(x,y,r.x,rand(300,385),colors[5],.47,'ring',.38);
   r.misses++;r.combo=0;
   notice(t.x>r.x?'再往右走 →':'← 再往左走',.66);
   later(.38,()=>sound.sound('boom',.5));return;
 }
 // A single launch splits into separate shells, one per visible star.
 const flight=.36;
 for(let i=0;i<t.count;i++){
   const side=i===0?0:i===1?-1:1;
   fx.launch(x,y,t.x+side*100,t.y+Math.abs(side)*54,side?colors[(r.hits+i)%colors.length]:t.color,
      side?.48:.94,side?'ring':styles[r.hits%styles.length],flight+Math.abs(side)*.07);
 }
 later(flight,()=>sound.sound('boom',1));
 // Score at launch. A shot in the last fraction of a second still counts.
 r.targets.shift();r.hits++;r.stars+=t.count;r.combo++;
 $('shoot').classList.remove('ready');
 if(r.stars===goal){
   r.ending=true;r.cheer=3;clearInput();finishScore();
   notice('60 顆星全部點亮！',1.45);
   for(const side of [-1,1])later(.52,()=>fx.launch(800,733,800+side*423,244,side===1?colors[1]:colors[2],1.18,'heart',.54));
   later(1.06,()=>sound.sound('boom'));
 }else{
   // Anchor each cue to a beat. If a circle was missed the next group can follow immediately.
   r.next=Math.max(course[r.hits].at,r.age+flight);
   notice('+'+t.count+' 顆星'+(r.combo>=3?'　連擊 × '+r.combo:''),Math.min(1.3,r.next-r.age+.1));
 }
 updateHud();
}
function runGame(dt){
 const r=round;
 if(Math.ceil(seconds-r.age+dt)!==Math.ceil(seconds-r.age))updateHud();
 if(r.age>=countdownAt&&r.stars===goal){celebrate();return}
 if(r.age>=seconds){timeout();return}
 // Players still chasing a group can shoot through the countdown, right to the last beat.
 if(r.age>=countdownAt){
   $('number').hidden=false;$('flash').hidden=true;
   $('number').textContent=String(Math.ceil(seconds-r.age));
 }
 if(r.ending)return;
 r.cast=Math.max(0,r.cast-dt);
 let dir=Number(isDown('right'))-Number(isDown('left'));
 if(dir)r.walk=null;
 if(r.walk!=null){
  const diff=r.walk-r.x;
  if(Math.abs(diff)<=dt*speed){r.x=r.walk;r.walk=null;dir=0}
  else dir=Math.sign(diff);
 }
 if((r.x<=121&&dir<0)||(r.x>=1479&&dir>0))dir=0;
 r.dir=dir;
 if(dir){
   r.facing=dir;r.x=limit(r.x+dir*speed*dt,121,1479);
   r.phase+=dt*16.6;
 }
 advanceTarget(dt);
 const t=r.targets[0];
 $('shoot').classList.toggle('ready',!!t?.active&&aligned(t));
}
// Playback position, including pause, is authoritative. Keep the challenge playable
// on a silent clock if a device cannot decode or start the supplied MP3.
function songStep(dt){
 const r=round;
 if(!r.silent){
   const at=music.ended?seconds:Math.min(seconds,music.currentTime);
   const delta=Math.max(0,at-r.age);
   r.stalled=delta>0?0:r.stalled+dt;
   if(!sound.error&&r.stalled<3){r.age+=delta;return delta}
   sound.stop();r.silent=true;notice('未能播放配樂，挑戰繼續',1.7);
 }
 r.age=Math.min(seconds,r.age+dt);return dt;
}
function clearInput(){
 held.clear();pointer.left.clear();pointer.right.clear();
 $('left').classList.remove('pressed');$('right').classList.remove('pressed');
 if(round){round.dir=0;round.walk=null}
}
function isDown(k){return pointer[k].size>0||held.has(k==='left'?'KeyA':'KeyD')||held.has(k==='left'?'ArrowLeft':'ArrowRight')}
for(const dir of ['left','right']){
 const button=$(dir);
 button.onpointerdown=e=>{
  e.preventDefault();if(e.button!==0||panel.open)return;
  button.setPointerCapture(e.pointerId);pointer[dir].add(e.pointerId);button.classList.add('pressed');
 };
 const up=e=>{pointer[dir].delete(e.pointerId);if(!pointer[dir].size)button.classList.remove('pressed')};
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=up;
 button.onclick=e=>{if(!e.detail&&round)round.walk=limit(round.x+(dir==='left'?-100:100),121,1479)};
}
$('shoot').onclick=()=>shoot();
document.addEventListener('keydown',e=>{
 if(panel.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(state==='play'){
   if(['ArrowLeft','KeyA','ArrowRight','KeyD'].includes(e.code)){
    e.preventDefault();held.add(e.code);
    if(isDown('left'))$('left').classList.add('pressed');if(isDown('right'))$('right').classList.add('pressed');
   }
   if(e.code==='Space'){e.preventDefault();if(!e.repeat)shoot()}
   if(['Escape','KeyP'].includes(e.code)&&!e.repeat){e.preventDefault();pause()}
 }else if(state==='final'&&e.code==='Escape')$('endHome').click();
});
document.addEventListener('keyup',e=>{
 held.delete(e.code);
 for(const k of ['left','right'])if(!isDown(k))$(k).classList.remove('pressed');
});
window.addEventListener('blur',()=>{
 clearInput();
 if(state==='play'&&!panel.open&&!round.ending)pause();
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  if(state==='play'&&!panel.open&&!round.ending)pause();
  else sound.stop();
 }else if(state==='home')sound.play(0,false,false);
 else if(!panel.open&&(state==='count'||state==='play')&&!round.silent)sound.play(1);
});
$('stage').addEventListener('pointerdown',e=>{
 if(e.target.closest('button')||panel.open||e.button!==0||state!=='play'||round.ending)return;
 const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height;
 if(y>=0&&y<=H)round.walk=limit(x,121,1479);
});
function celebrate(){
 clearInput();$('flash').hidden=true;display('count');
 sequence={step:-1,launched:false};
 runCountdown();
}
function runCountdown(){
 const elapsed=round.age-countdownAt;
 if(elapsed>=3){
   $('record').innerHTML=icon('star')+goal+' / '+goal+(round.misses===0?'　全中！':'');
   fx.clear();display('final');sound.sound('boom',1.3);
   fx.burst(184,161,colors[2],.79,'peony');fx.burst(1468,155,colors[2],.73,'peony');
   later(.42,()=>{fx.burst(243,299,colors[1],.57,'peony');fx.burst(1427,313,colors[1],.67,'peony');sound.sound('boom')});
   return;
 }
 const n=Math.floor(elapsed);
 if(sequence.step!==n){
  sequence.step=n;$('number').textContent=String(3-n);
  $('number').classList.remove('pop');void $('number').offsetWidth;$('number').classList.add('pop');
  if(!motion.matches){fx.launch(344,605,363,218,colors[n],.75,'ring',.39);fx.launch(1250,605,1240,218,colors[n],.75,'ring',.39)}
  later(.39,()=>sound.sound('boom',.49));
 }
 if(elapsed>=2.3&&!sequence.launched){
   sound.sound('launch');sequence.launched=true;
   fx.launch(560,610,521,205,colors[0],1.35,'willow',.7);
   fx.launch(1040,610,1115,260,colors[0],1.15,'double',.7);
 }
}
$('again').onclick=start;
$('endHome').onclick=()=>home();
const snow=Array.from({length:91},()=>({x:rand(0,W),y:rand(0,H),s:rand(8,35),size:rand(.55,2.4),a:rand(0,pi2)}));
function resize(){
 const scale=limit(canvas.getBoundingClientRect().width*(devicePixelRatio||1)/W,.45,1.6);
 canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
}
new ResizeObserver(resize).observe(canvas);resize();
function strokePath(pts,color,width,dash=[]){
 c.lineWidth=width;c.strokeStyle=color;c.setLineDash(dash);c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([]);
}
function oval(x,y,w,h,fill,stroke,line=1){
 c.beginPath();c.ellipse(x,y,w,h,0,0,pi2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
}
function star(x,y,r,tint,no=0){
 c.save();c.translate(x,y);
 const glow=c.createRadialGradient(0,0,6,0,0,r*2);
 glow.addColorStop(0,tint+'aa');glow.addColorStop(1,tint+'00');
 oval(0,0,r*2,r*2,glow);
 c.lineJoin='round';
 c.beginPath();
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5-Math.PI/2,b=i%2?.52*r:r;
  const dx=Math.cos(a)*b,dy=Math.sin(a)*b;
  if(!i)c.moveTo(dx,dy);else c.lineTo(dx,dy);
 }
 c.closePath();c.shadowBlur=12;c.shadowColor=tint;c.fillStyle=tint;c.fill();
 c.shadowBlur=0;c.lineWidth=3;c.strokeStyle='#fff6db';c.stroke();
 if(!no){
  for(let i=0;i<5;i++){
   c.rotate(pi2/5);c.fillStyle='#ffffff6a';c.beginPath();c.moveTo(0,0);c.lineTo(0,-r*.95);c.lineTo(.29*r,-.39*r);c.fill();
  }
  oval(0,0,6,6,'#fff7d7');
 }else{
   c.font='bold '+Math.round(.81*r)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#122048';c.fillText(no,0,1);
 }
 c.restore();
}
function mark(t,hit){
 const x=t.x,y=t.y,wide=radius(t);
 const urgent=t.ttl-t.age<=1;
 const color=urgent?'#ff7061':hit?'#ffe296':t.color;
 const h=18*Math.sqrt(wide/114);
 c.save();
 const glow=c.createLinearGradient(0,feet-120,0,feet+13);
 glow.addColorStop(0,color+'00');glow.addColorStop(1,color+(hit?'94':'66'));
 c.fillStyle=glow;c.fillRect(x-wide,feet-120,2*wide,136);
 oval(x,feet+2,wide,h,'#12204099','#221737',10);
 c.shadowBlur=12;c.shadowColor=color;
 oval(x,feet+2,wide,h,color+(hit?'e6':'8e'),hit?'#fffff6':color,5);
 c.shadowBlur=0;
 {
   // Inward-pointing ticks make the narrowing target legible even over bright water.
   for(const d of [-1,1]){
     const edge=x+d*(wide+9);
     strokePath([[edge+d*12,feet-8],[edge,feet+2],[edge+d*12,feet+12]],'#121a38',10);
     strokePath([[edge+d*12,feet-8],[edge,feet+2],[edge+d*12,feet+12]],color,5);
   }
   c.lineDashOffset=motion.matches?0:-sim*40;
   strokePath([[x,y+88],[x,feet-23]],hit?'#ffde83e6':'#f6efcf70',hit?4:2,[6,12]);
 }
 c.restore();
}
function drawExpiry(t){
 const secondsLeft=Math.ceil((t.ttl-t.age)*10)/10;
 const x=t.x+99,y=t.y-73;
 c.save();
 oval(x,y,42,31,'#091934',secondsLeft<=1?'#ff8874':'#ffe2a9',3);
 c.fillStyle=secondsLeft<=1?'#ff9d88':'#fff2d0';
 c.font='bold 31px system-ui';c.textBaseline='middle';c.textAlign='center';
 c.fillText(secondsLeft.toFixed(1),x,y);
 c.restore();
}
function drawGroup(t){
 const active=t.active,urgent=active&&t.ttl-t.age<=1;
 const tint=urgent?'#ff8171':t.color,amp=motion.matches?0:Math.cos(round.age*pi2*2)*1.5;
 const {x,y}=t;
 if(active)mark(t,aligned(t));
 c.save();
 if(!active)c.globalAlpha=.52;
 oval(x,y,83,83,'#07183568',tint+'60',3);
 if(active){
   c.beginPath();c.arc(x,y,83,-Math.PI/2,fraction(t)*pi2-Math.PI/2);
   c.strokeStyle=tint;c.lineWidth=6;c.lineCap='round';c.stroke();
 }
 if(t.count===2){
   star(x-34,y-11,35+amp,tint);star(x+34,y+11,35-amp,tint);
 }else{
   star(x,y-30,39+amp,tint,t.num);
   star(x-38,y+32,28-amp,tint);star(x+38,y+32,28-amp,tint);
 }
 c.restore();
 if(active)drawExpiry(t);
}
function drawPlay(){
 const r=round;
 for(const t of r.targets)drawGroup(t);
 if(!r.ending&&!r.targets[0]?.active&&r.next>r.age&&!motion.matches){
   const next=course[r.hits];
   const pulse=1-limit((r.next-r.age)/1.45,0,1);
   const x=r.x+(next.x>r.x?1:-1)*Math.min(440,Math.abs(next.x-r.x));
   for(let i=0;i<6;i++)oval(x,490-48*i,3,3,i<=pulse*6?'#fff0bd':'#fbdf8c4a');
 }
 if(!panel.open && r.dir && !motion.matches && sim-r.flash>.046){
   fx.glitter(r.x-41*r.dir,feet-6,colors[0],4);r.flash=sim;
 }
 oval(r.x,feet,77,12,'#11112b66');
 const action=r.cheer?'cheer':r.cast?'cast':r.dir?'run':'idle';
 drawActor(c,who,r.x,feet,210,r.facing,action,time,r.phase);
 if(!r.ending){
  const aim=r.targets.find(t=>t.active);
  if(aim&&aligned(aim)){
   const x=r.x,y=feet-254;
   c.save();c.lineCap='round';strokePath([[x-13,y],[x-3,y+11],[x+15,y-11]],'#14264a',12);
   strokePath([[x-13,y],[x-3,y+11],[x+15,y-11]],'#fff3b4',6);c.restore();
  }
 }
}
function frame(now){
 let dt=prev?limit((now-prev)/1000,0,.10):0;prev=now;
 if(panel.open||document.hidden){requestAnimationFrame(frame);return}
 if(state==='play'||state==='count')dt=songStep(dt);
 time+=dt;sim+=dt;
 if(noticeUntil&&noticeUntil<sim){$('flash').hidden=true;noticeUntil=0}
 const todo=tasks.filter(v=>v.at<=sim);tasks=tasks.filter(v=>v.at>sim);
 for(const task of todo)task.fn();
 if(state==='play')runGame(dt);
 else if(state==='count')runCountdown();
 else if(state==='home'&&sim>=nextHome&&!motion.matches){
   nextHome=sim+rand(2.2,3.8);
   const x=Math.random()<.5?rand(216,372):rand(1232,1384);
   fx.launch(x,580,x,rand(175,295),choose(colors),.76,choose(['ring','peony','willow','heart']),.85);
 }
 c.clearRect(0,0,W,H);
 if(!motion.matches){
  c.fillStyle='#fff9f3';
  for(const p of snow){
   p.y=(p.y+p.s*dt)%H;p.x=(p.x+Math.cos(time+p.a)*dt*9+W)%W;
   c.globalAlpha=.46+.2*Math.sin(time+p.a);
   c.beginPath();c.arc(p.x,p.y,p.size,0,pi2);c.fill();
  }
  c.globalAlpha=1;
 }
 fx.update(dt);
 // Keep reflections behind the two people in the opening and finale artwork.
 if(state!=='play'){
  c.save();c.beginPath();c.rect(0,0,W,608);c.rect(566,608,W-566,H-608);c.clip();fx.draw(c);c.restore();
 }else fx.draw(c);
 if(state==='play')drawPlay();
 requestAnimationFrame(frame);
}
home(true);requestAnimationFrame(frame);
})();
