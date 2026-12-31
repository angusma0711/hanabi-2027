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
const seconds=45, speed=515;
// One continuous run. Each shot adds one stroke group to the final portrait.
// Preferred x, y, movement amplitude. Shots 7–9 share the sky in numerical order.
const course=[
 [1160,263], [440,208], [900,330],
 [1260,212,96], [580,301,112], [1040,246,124],
 [360,264], [1060,201], [600,321],
 [1180,272], [540,218], [1080,300]
];
const goal=course.length;
const ringTime=i=>3.6-2.1*i/(goal-1);
const rules='跑進光圈，看到剔號就發射。每命中一顆，光圈就收得更快，從 3.6 秒縮至 1.5 秒。';
const key='hanabi2027.state.1';
let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
const mixVal=(v,d)=>Number.isFinite(v)?limit(v,0,1):d;
const prefs={actor:saved.actor==='girl'?'girl':'boy',volume:mixVal(saved.volume,.70),effects:mixVal(saved.effects,.58),auto:saved.auto!==false,muted:!!saved.muted,
 bestStars:limit(saved.bestStars|0,0,3),record:limit(saved.record|0,0,9999),unlocked:!!saved.unlocked};
let storage=true;
function save(){try{localStorage.setItem(key,JSON.stringify({...saved,...prefs}))}catch{storage=false}}
const sound=new Soundtrack(prefs,soundIcons);
// Suno hosts the two one-minute performances. Only load its player on request.
const songs={A:'1c79e23d-5a8c-4b82-b51b-62bde56a6524',B:'94e77909-dd84-41c5-893f-afc7a907eddd'};
const player=$('sunoPlayer'),slot=$('sunoFrame');
let streaming=false,version='B',previousTrack=null;
function useVersion(v){
 version=v;
 for(const other of Object.keys(songs))$('suno'+other).setAttribute('aria-pressed',String(v===other));
 const frame=document.createElement('iframe');
 frame.title='Midnight Star Dash · '+v+' 版 · Suno';
 frame.allow='autoplay; encrypted-media; fullscreen';
 frame.referrerPolicy='no-referrer-when-downgrade';
 slot.setAttribute('aria-busy','true');
 $('sunoGo').disabled=true;
 frame.onload=()=>{
  if(slot.firstChild!==frame)return;
  slot.removeAttribute('aria-busy');
  $('sunoGo').disabled=false;
 };
 frame.src='https://suno.com/embed/'+songs[v];
 $('sunoLink').href='https://suno.com/song/'+songs[v];
 slot.replaceChildren(frame);
}
function stopStream(){
 streaming=false;
 slot.removeAttribute('aria-busy');
 slot.replaceChildren();
 soundIcons();
}
function streamOption(){
 const row=document.createElement('button');
 row.id='sunoOpen';row.setAttribute('aria-haspopup','dialog');
 row.innerHTML=icon('note')+'Suno<span>Midnight Star Dash</span>'+icon('right');
 row.setAttribute('aria-pressed',String(streaming));
 if(!navigator.onLine){row.disabled=true;row.querySelector('span').textContent='連線後可播放'}
 row.onclick=()=>{
  previousTrack=sound.active?sound.index:null;
  sound.stop();
  $('sunoGo').textContent=page==='setup'?$('start').textContent:state==='play'?'繼續遊玩':'繼續';
  player.showModal();player.scrollTop=0;
  if(!slot.firstChild)useVersion(version);
 };
 return row;
}
for(const event of ['offline','online'])window.addEventListener(event,()=>{
 const row=$('sunoOpen');
 if(row)row.replaceWith(streamOption());
});
for(const v of Object.keys(songs))$('suno'+v).onclick=()=>{if(version!==v)useVersion(v)};
$('sunoBack').onclick=()=>{
 player.close();
 const restore=previousTrack??(streaming&&state!=='home'?defaultTrack():null);
 stopStream();
 if(restore!==null)sound.play(restore);
};
player.oncancel=e=>{e.preventDefault();$('sunoBack').click()};
$('sunoGo').onclick=()=>{
 // Keep the official iframe mounted during play. Its play button is user-controlled.
 player.close();streaming=true;
 prefs.muted=false;sound.unlock();soundIcons();
 if(page==='setup')start();
 else dismiss();
};
function defaultTrack(){return state==='play'&&mode==='challenge'?1:0}
function toggleMute(){
 if(streaming){stopStream();sound.index=defaultTrack()}
 sound.setMuted();
}
function soundIcons(){
  $('mute').innerHTML=icon(prefs.muted?'mute':'audio');
  $('mute').title=prefs.muted?'取消靜音':'靜音';$('mute').setAttribute('aria-label',$('mute').title);
  $('listen').innerHTML=icon(sound.active||streaming?'pause':'note')+'<span>'+(streaming?'Suno · '+version+' 版':sound.error?'重新播放':sound.active?sound.names[sound.index]:'試聽配樂')+'</span>';
  $('listen').setAttribute('aria-label',streaming?'停止 Suno 配樂':sound.active?'暫停音樂':'試聽配樂');
  if($('sunoOpen'))$('sunoOpen').setAttribute('aria-pressed',String(streaming));
  if($('volume'))$('volume').disabled=streaming;
  if($('musicChoice'))[0,1].forEach(i=>$('music'+i).setAttribute('aria-pressed',String(sound.active&&i===sound.index)));
  save();
}
soundIcons();
const fx=new Fireworks();
let state='home',mode='free',who=prefs.actor,page='',round=null,nextHome=3;
let time=0,sim=0,noticeUntil=0,prev=0,sequence=null,held=new Set(),tasks=[];
const pointer={left:new Set(),right:new Set()};
function later(seconds,fn){tasks.push({at:sim+seconds,fn})}
function resetWorld(){clearInput();fx.clear();tasks=[];noticeUntil=0;$('flash').hidden=true}
function display(s){
 state=s;root.dataset.state=s;
 $('intro').hidden=$('listen').hidden=s!=='home';
 $('hud').hidden=$('hold').hidden=$('deck').hidden=s!=='play';
 $('number').hidden=s!=='count';$('ending').hidden=s!=='final';
 $('settings').hidden=s==='count';if(s!=='play')$('special').hidden=true;
 $('midnight').setAttribute('aria-hidden',String(s!=='final'));
 $('world').style.opacity=s==='play'?'0':'1';
}
function home(){
 dismiss();resetWorld();display('home');round=null;sequence=null;nextHome=sim+2.8;
 if(streaming)stopStream();
 if(sound.active&&sound.index!==0)sound.play(0);
 if(!motion.matches){fx.burst(335,231,colors[2],.86,'peony');fx.burst(1265,245,colors[1],.88,'peony')}
}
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
function prepare(m){
 mode=m;who=prefs.actor;
 setup();
}
function setup(){
 const challenge=mode==='challenge';
 showDialog('setup',challenge?'花火挑戰':'自由花火',
 '<div class="pickers" aria-label="選擇角色">'+['boy','girl'].map((a,i)=>'<button class="actor" data-who="'+a+'" aria-pressed="'+(a===who)+'"><canvas width="300" height="230"></canvas>'+(i?'女角色':'男角色')+'</button>').join('')+'</div>'+
 (challenge?'<p id="task"><b>'+seconds+' 秒內點亮 '+goal+' 顆星'+(prefs.bestStars?'　最佳 '+'★'.repeat(prefs.bestStars):'')+'</b>'+rules+'</p>':
 '<p>'+(prefs.auto?'跑動後停步或轉身就會放煙花。':'按發射或空白鍵放煙花。')+'<br>連續接住 10 顆金星，就能看人像煙花。</p>')+
 '<div class="controls"><button id="home" class="glass">'+icon('back')+'返回</button><button id="start" class="gold">'+icon('play')+(challenge?'開始挑戰':'開始遊玩')+'</button></div>','start','選擇角色');
 for(const b of panel.querySelectorAll('.actor')){
   const a=b.dataset.who;
   drawActor(b.querySelector('canvas').getContext('2d'),a,150,223,209,a==='boy'?1:-1,'portrait',0,0);
   b.onclick=()=>{who=a;panel.querySelectorAll('.actor').forEach(v=>v.setAttribute('aria-pressed',String(v===b)))};
 }
 panel.querySelector('.controls').before(streamOption());
 $('home').onclick=home;$('start').onclick=start;
}
function settings(){
 const last=page;
 showDialog('settings','音樂及設定',
  '<div class="steps" id="musicChoice"><button id="music0">Snowlight</button><button id="music1">Skyward</button></div>'+
  '<label class="setting">內置配樂音量<input type="range" min="0" max="1" step=".01" id="volume" value="'+prefs.volume+'"></label>'+
  '<label class="setting">煙花音效<input type="range" min="0" max="1" step=".01" id="effects" value="'+prefs.effects+'"></label>'+
  '<label class="setting">自由花火停步自動發射<input type="checkbox" id="auto" '+(prefs.auto?'checked':'')+'></label>'+
  '<p>方向鍵或 A、D 移動，空白鍵發射。<br>觸控可按住方向鈕，或輕觸步道走到指定位置。</p>'+
  '<div class="controls"><button id="quiet" class="glass"></button><button class="gold" id="close">完成</button></div>','close');
 $('musicChoice').after(streamOption());
 function labels(){soundIcons();$('quiet').textContent=prefs.muted?'取消靜音':'全部靜音'}
 labels();
 for(const i of [0,1])$('music'+i).onclick=()=>{if(streaming)stopStream();prefs.muted=false;sound.play(i);labels()};
 for(const a of ['volume','effects'])$(a).oninput=()=>{
  prefs[a]=Number($(a).value);prefs.muted=false;
  if(a==='volume'&&!sound.active)sound.play();else sound.unlock();labels();
 };
 $('effects').onchange=()=>sound.sound('boom');
 $('quiet').onclick=()=>{toggleMute();labels()};
 $('auto').onchange=()=>{prefs.auto=$('auto').checked;save();updateHud()};
 $('close').onclick=()=>last==='pause'?pause():dismiss();
}
function pause(){
 if(state!=='play'||round.ending)return;
 showDialog('pause','暫停中','<p>'+(mode==='free'?'接住落下的金星，讓連擊繼續。':rules)+'</p>'+
  '<div class="controls"><button class="glass" id="home">'+icon('home')+'主頁</button><button class="glass" id="reset">重新開始</button><button id="resume" class="gold">'+icon('play')+'繼續</button></div>'+
  '<button class="close" id="change">'+icon('settings')+'音樂及設定</button>', 'resume');
 $('home').onclick=home;$('resume').onclick=dismiss;$('reset').onclick=start;$('change').onclick=settings;
}
function result(won){
 const r=round;
 const rating=won?(r.remaining>=seconds*.4&&!r.misses?3:r.remaining>=seconds*.2?2:1):0;
 if(won){prefs.bestStars=Math.max(prefs.bestStars,rating);prefs.unlocked=true;save()}
 showDialog('score',won?'午夜到了':'時間到了',
 '<div class="rating" aria-label="'+rating+' 星">'+'★'.repeat(rating)+'<i>'+'★'.repeat(3-rating)+'</i></div>'+
 '<p>點亮 '+r.hits+' / '+goal+' 顆星　·　剩餘 '+fmt(Math.ceil(r.remaining))+'<br>'+
 (won?'已解鎖自由模式的人像煙花。':'光圈會逐漸縮小。看到剔號就可以發射！')+
 (!storage?'<br>此瀏覽器只保留今次遊玩進度。':'')+'</p>'+
 '<div class="controls"><button id="home" class="glass">'+icon('home')+'主頁</button><button id="retry" class="'+(won?'glass':'gold')+'">再試一次</button>'+
 (won?'<button id="next" class="gold">跨年倒數'+icon('right')+'</button>':'')+'</div>',won?'next':'retry','花火挑戰');
 $('home').onclick=home;$('retry').onclick=start;
 if(won)$('next').onclick=()=>celebrate(false);
}
panel.addEventListener('cancel',e=>{
 e.preventDefault();if(page==='score')home();else if(page==='settings')$('close').click();else dismiss();
});
$('free').onclick=()=>prepare('free');$('challenge').onclick=()=>prepare('challenge');
$('hold').onclick=pause;$('mute').onclick=toggleMute;$('settings').onclick=settings;
$('listen').onclick=()=>{if(streaming)stopStream();else if(sound.active)sound.stop();else{prefs.muted=false;sound.play(0)}};
$('large').hidden=!document.fullscreenEnabled;
$('large').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('large').hidden=true}};
document.addEventListener('fullscreenchange',()=>{
 const title=document.fullscreenElement?'離開全螢幕':'全螢幕';$('large').title=title;$('large').setAttribute('aria-label',title);
});
function start(){
 if(streaming&&page!=='setup')stopStream();
 prefs.actor=who;save();dismiss();resetWorld();display('play');
 if(!streaming)sound.play(defaultTrack());
 round={x:800,facing:1,phase:0,travel:0,dir:0,walk:null,cast:0,cheer:0,age:0,
  last:-1,remaining:seconds,hits:0,misses:0,combo:0,targets:[],fall:null,spawn:.8,
  pending:false,ending:false,shots:0,secret:false,flash:0};
 $('chapter').textContent=mode==='challenge'?'花火挑戰':'自由花火';
 $('timerBox').hidden=mode!=='challenge';
 $('special').hidden=mode!=='free'||!prefs.unlocked;
 if(mode==='challenge')newTargets();
 updateHud();
}
function updateHud(){
 const r=round;if(!r||state!=='play')return;
 const challenge=mode==='challenge';
 $('points').textContent=challenge?r.hits+' / '+goal:'連擊 × '+r.combo;
 $('timer').textContent=fmt(Math.ceil(r.remaining));$('timerBox').classList.toggle('low',r.remaining<=10);
 let tip='';
 if(challenge){
  const t=r.targets[0];
  if(r.hits>=goal)tip='全部命中！';
  else if(t?.num)tip='按順序發射，瞄準 '+t.num+' 號星';
  else if(t?.drift)tip='追上移動光圈，看到剔號就發射';
  else if(r.hits>=9)tip='最後衝刺！這次只有 '+t.ttl.toFixed(1)+' 秒';
  else tip='看到剔號就發射，錯過光圈會換位';
 } else if(r.combo)tip='接住金星　·　最高連擊 '+prefs.record;
 else tip=prefs.auto?'停步或轉身放煙花，跑得越遠煙花越大':'按發射放煙花，接住金星可累積連擊';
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
 const stop=k>=6&&k<9?9:k+1;
 for(let i=k+r.targets.length;i<stop;i++){
   const [x,y,drift=0]=course[i],num=i>=6&&i<9?i-5:0;
   const color=num?colors[num-1]:drift?colors[2]:colors[0];
   r.targets.push({base:x,x,y,ttl:ringTime(i),drift,num,color,age:0,active:false});
 }
 r.targets[0].active=true;
 placeTarget(r.targets[0]);
}
function fraction(t){return limit(1-t.age/t.ttl,0,1)}
// The lit floor ellipse and the hit test always have exactly the same radius.
function radius(t){return 114*Math.sqrt(fraction(t))}
function aligned(t){return t.age<t.ttl&&Math.abs(round.x-t.x)<=radius(t)}
function advanceTarget(dt){
 const r=round,t=r.targets[0];
 if(!t||r.pending)return;
 t.age+=dt;
 if(t.age>=t.ttl-1e-8){
   placeTarget(t,true);r.combo=0;r.misses++;
   notice('光圈換位了！',.86);
 }else if(t.drift)t.x=t.base+t.drift*Math.sin(t.age*1.78);
}
function shoot(freeAuto=false){
 const r=round;
 if(state!=='play'||panel.open||r.ending||r.pending||sim-r.last<.28)return;
 r.cast=.30;r.last=sim;r.shots++;
 const x=r.x,y=feet-142;
 sound.sound('launch');
 if(mode==='free'){
   const charge=limit(r.travel/600,0,1);r.travel=0;
   const endY=rand(300,370)-charge*132;
   const style=charge>.95?'rainbow':choose(styles.slice(0,6));
   const color=colors[(r.shots-1)%colors.length];
   const scale=(freeAuto?.64:.88)+charge*.61;
   fx.launch(x+r.facing*57,y,limit(x,175,1420),endY,color,scale,style,.52);
   later(.52,()=>sound.sound('boom',scale));return;
 }
 const target=r.targets[0],hit=aligned(target);
 const color=hit?target.color:colors[5];
 fx.launch(x+r.facing*55,y,hit?target.x:x,hit?target.y:rand(300,385),color,
   hit?(r.hits>=9?.72:1.02):.47,hit?styles[r.hits%7]:'ring',.44);
 if(!hit){
   // A mistimed shot must not pause or renew the closing circle.
   r.misses++;r.combo=0;
   notice(target.x>r.x?'再往右走 →':'← 再往左走',.66);
   later(.44,()=>sound.sound('boom',.5));
   return;
 }
 // Judge at launch, so a valid last-instant shot still counts during flight.
 r.pending=true;
 later(.44,()=>{
   sound.sound('boom',1);r.pending=false;r.hits++;r.combo++;r.targets.shift();
   if(r.hits===goal){
     r.ending=true;r.cheer=2;clearInput();r.dir=0;$('flash').hidden=true;
     fx.burst(410,246,colors[1],1.03,'heart');fx.burst(1190,255,colors[2],1.1,'double');
     later(2.55,()=>result(true));
   }else{
     newTargets();
     if(r.combo%3===0)notice('連擊 × '+r.combo,.78);
   }
   updateHud();
 });
}
function falling(dt){
 const r=round;
 if(!r.fall && r.age>=r.spawn){
   const x=r.x>1030?rand(310,810):r.x<565?rand(840,1340):rand(0,1)>.5?rand(1100,1370):rand(262,535);
   r.fall={x,y:136,age:0,duration:Math.max(2.35,3.8-.12*r.combo)};
 }
 const f=r.fall;if(!f)return;
 f.age+=dt;f.y=136+719*(f.age/f.duration);
 if(f.y>=feet-218&&Math.abs(r.x-f.x)<97){
   r.fall=null;r.spawn=r.age+.5;r.combo++;r.cheer=.5;
   const big=r.combo%5===0;
   fx.launch(f.x,f.y,f.x,240,choose(colors),big?1.38:1.09,big?'rainbow':'star',.41);
   sound.sound('spark');later(.41,()=>sound.sound('boom',1));
   if(r.combo%3===0)fx.launch(f.x,755,1600-f.x,231,colors[2],1.1,'double',.56);
   if(r.combo%8===0)fx.launch(f.x,755,801,213,colors[1],1.21,'heart',.57);
   if(r.combo%15===0)for(let k=0;k<5;k++)later(.18*k,()=>fx.launch(800,700,250+274*k,rand(190,314),colors[k],1.05,'willow'));
   if(r.combo>prefs.record){prefs.record=r.combo;save()}
   if(r.combo===10&&!r.secret){
    r.secret=true;notice(prefs.unlocked?'十連擊！人像煙花即將綻放':'已解鎖人像煙花',1.6);prefs.unlocked=true;save();
    $('special').hidden=false;later(1.8,()=>celebrate(true));
   }else notice('連擊 × '+r.combo,.93);
   updateHud();
 }else if(f.age>=f.duration){r.fall=null;r.spawn=r.age+.41;r.combo=0;updateHud()}
}
function runGame(dt){
 const r=round;if(!r||r.ending)return;
 r.age+=dt;r.cast=Math.max(0,r.cast-dt);r.cheer=Math.max(0,r.cheer-dt);
 let dir=Number(isDown('right'))-Number(isDown('left'));
 if(dir)r.walk=null;
 if(r.walk!=null){
  const diff=r.walk-r.x;
  if(Math.abs(diff)<=dt*speed){r.x=r.walk;r.walk=null;dir=0}
  else dir=Math.sign(diff);
 }
 if((r.x<=121&&dir<0)||(r.x>=1479&&dir>0))dir=0;
 if(r.dir&&dir!==r.dir&&mode==='free'&&prefs.auto&&r.travel>=42)shoot(true);
 r.dir=dir;
 if(dir){
   r.facing=dir;const old=r.x;r.x=limit(old+dir*speed*dt,121,1479);
   r.travel+=Math.abs(r.x-old);r.phase+=dt*16.6;
 }
 if(mode==='free'){falling(dt);return}
 const n=Math.ceil(r.remaining);r.remaining=Math.max(0,r.remaining-dt);
 if(Math.ceil(r.remaining)!==n)updateHud();
 if(r.pending)return;
 if(!r.remaining){r.ending=true;r.dir=0;clearInput();result(false);return}
 advanceTarget(dt);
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
const special=document.createElement('button');special.id='special';special.hidden=true;special.title='人像煙花';special.className='round';special.setAttribute('aria-label','人像煙花');special.innerHTML=icon('star');
$('mute').before(special);special.onclick=()=>celebrate(true);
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
window.addEventListener('blur',()=>{clearInput();if(state==='play'&&!panel.open&&!round.ending)pause()});
let resumeWhenSeen=false;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){resumeWhenSeen=sound.active;if(sound.active)sound.stop();if(state==='play'&&!panel.open&&!round.ending)pause()}
 else if(resumeWhenSeen){resumeWhenSeen=false;sound.play()}
});
$('stage').addEventListener('pointerdown',e=>{
 if(e.target.closest('button')||panel.open||e.button!==0)return;
 const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height;
 if(y<0||y>H)return;
 if(state==='play'){
   if(round.ending)return;
   if(mode==='free'&&y<505){
     if(sim-round.last<.24)return;
     sound.unlock();sound.sound('launch');round.cast=.3;round.shots++;round.last=sim;
     fx.launch(round.x,feet-145,x,limit(y,135,410),choose(colors),1,choose(styles),.56);later(.56,()=>sound.sound('boom'));return;
   }
   round.walk=limit(x,121,1479);
 }else if(state==='final'||state==='home'){
  sound.unlock();sound.sound('launch');
  fx.launch(limit(x,285,1410),615,limit(x,100,1500),limit(y,97,420),choose(colors),.9,choose(styles),.62);
  later(.62,()=>sound.sound('boom'));
 }
});
function celebrate(free){
 dismiss();resetWorld();display('count');special.hidden=true;
 if(!streaming&&(!sound.active||sound.index!==0))sound.play(0);
 sequence={free,started:sim,step:-1,launched:false};
 $('endHome').textContent=free?'繼續遊玩':'返回主頁';
 runCountdown();
}
function runCountdown(){
 const elapsed=sim-sequence.started;
 if(elapsed>=3){
   display('final');sound.sound('boom',1.3);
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
$('again').onclick=()=>celebrate(sequence.free);
$('endHome').onclick=()=>{
 if(!sequence.free){home();return}
 resetWorld();display('play');round.spawn=round.age+.6;round.fall=null;round.travel=0;round.last=-10;special.hidden=false;sequence=null;updateHud();
};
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
function star(x,y,r,tint,active=true,no=0,fraction=0){
 c.save();c.translate(x,y);
 const glow=c.createRadialGradient(0,0,6,0,0,r*2);
 glow.addColorStop(0,tint+'aa');glow.addColorStop(1,tint+'00');
 oval(0,0,r*2,r*2,glow);
 if(!active)c.globalAlpha=.62;
 if(active){
  c.strokeStyle=tint;c.lineWidth=fraction>0?6:2;
  c.beginPath();c.arc(0,0,r*1.23,-Math.PI/2,(fraction>0?fraction:1)*pi2-Math.PI/2);c.stroke();
 }
 c.lineJoin='round';
 c.beginPath();
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5-Math.PI/2,b=i%2?.52*r:r;
  const dx=Math.cos(a)*b,dy=Math.sin(a)*b;
  if(!i)c.moveTo(dx,dy);else c.lineTo(dx,dy);
 }
 c.closePath();c.shadowBlur=active?14:0;c.shadowColor=tint;c.fillStyle=tint;c.fill();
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
function mark(t,hit,free=false){
 const x=t.x,y=t.y,wide=free?91:radius(t);
 const urgent=!free&&t.ttl-t.age<=1;
 const color=urgent?'#ff7061':free||hit?'#ffe296':t.color;
 const h=free?16:18*Math.sqrt(wide/114);
 c.save();
 const glow=c.createLinearGradient(0,feet-120,0,feet+13);
 glow.addColorStop(0,color+'00');glow.addColorStop(1,color+(hit?'94':'66'));
 c.fillStyle=glow;c.fillRect(x-wide,feet-120,2*wide,136);
 oval(x,feet+2,wide,h,'#12204099','#221737',10);
 c.shadowBlur=12;c.shadowColor=color;
 oval(x,feet+2,wide,h,color+(hit?'e6':'8e'),hit?'#fffff6':color,5);
 c.shadowBlur=0;
 if(!free){
   // Inward-pointing ticks make the narrowing target legible even over bright water.
   for(const d of [-1,1]){
     const edge=x+d*(wide+9);
     strokePath([[edge+d*12,feet-8],[edge,feet+2],[edge+d*12,feet+12]],'#121a38',10);
     strokePath([[edge+d*12,feet-8],[edge,feet+2],[edge+d*12,feet+12]],color,5);
   }
   c.lineDashOffset=motion.matches?0:-sim*40;
   strokePath([[x,y+58],[x,feet-23]],hit?'#ffde83e6':'#f6efcf70',hit?4:2,[6,12]);
 }
 c.restore();
}
function drawExpiry(t){
 const secondsLeft=Math.ceil((t.ttl-t.age)*10)/10;
 const x=t.x+86,y=t.y-55;
 c.save();
 oval(x,y,42,31,'#091934',secondsLeft<=1?'#ff8874':'#ffe2a9',3);
 c.fillStyle=secondsLeft<=1?'#ff9d88':'#fff2d0';
 c.font='bold 31px system-ui';c.textBaseline='middle';c.textAlign='center';
 c.fillText(secondsLeft.toFixed(1),x,y);
 c.restore();
}
function drawMap(n){
 const golden='#ffce7b';
 c.save();c.strokeStyle=golden;c.shadowColor='#ffb152';c.shadowBlur=7;c.lineWidth=3;c.setLineDash([2,6]);c.lineCap='round';
 const draw=shape=>{c.beginPath();shape();c.stroke()};
 if(n>=1)draw(()=>{c.moveTo(595,224);c.bezierCurveTo(585,137,692,99,757,146)});
 if(n>=2)draw(()=>{c.moveTo(609,230);c.bezierCurveTo(647,192,665,200,739,180);c.lineTo(760,132)});
 if(n>=3)draw(()=>{c.moveTo(607,170);c.quadraticCurveTo(650,99,762,130)});
 if(n>=4)draw(()=>{c.moveTo(615,234);c.bezierCurveTo(643,144,728,185,765,129)});
 if(n>=5)draw(()=>{c.moveTo(766,130);c.bezierCurveTo(838,92,948,121,971,179)});
 if(n>=6)draw(()=>{c.moveTo(783,132);c.bezierCurveTo(819,200,886,153,953,220);c.moveTo(785,132);c.quadraticCurveTo(808,184,839,195)});
 if(n>=7)draw(()=>{c.moveTo(787,128);c.bezierCurveTo(946,125,1018,152,997,245)});
 if(n>=8){oval(703,256,71,44,null,golden,3);strokePath([[772,249],[814,249]],golden,4);draw(()=>{c.moveTo(668,259);c.quadraticCurveTo(702,235,738,257)})}
 if(n>=9){oval(878,256,67,44,null,golden,3);draw(()=>{c.moveTo(845,258);c.quadraticCurveTo(873,234,906,258);c.moveTo(791,257);c.lineTo(778,295);c.lineTo(802,299)})}
 if(n>=10)draw(()=>{c.moveTo(617,218);c.bezierCurveTo(608,316,736,390,792,392)});
 if(n>=11)draw(()=>{c.moveTo(972,218);c.bezierCurveTo(980,318,875,394,792,392)});
 if(n>=12)draw(()=>{c.moveTo(734,322);c.quadraticCurveTo(796,368,867,319)});
 c.restore();
}
function drawPlay(){
 const r=round;
 if(mode==='challenge'){
   drawMap(r.hits);
   for(const t of r.targets){
    if(t.active&&!r.pending)mark(t,aligned(t));
    const size=t.active?49:39;
    const urgent=t.active&&t.ttl-t.age<=1;
    star(t.x,t.y,size+(motion.matches?0:Math.cos(sim*4)*2),urgent?'#ff8171':t.color,t.active,t.num,t.active?fraction(t):0);
    if(t.active&&!r.pending)drawExpiry(t);
   }
 }else if(r.fall){
  const f=r.fall;
  mark(f,false,true);star(f.x,f.y,41,colors[0]);
 }
 if(!panel.open && r.dir && !motion.matches && sim-r.flash>.046){
   fx.glitter(r.x-41*r.dir,feet-6,colors[0],4);r.flash=sim;
 }
 oval(r.x,feet,77,12,'#11112b66');
 const action=r.cheer?'cheer':r.cast?'cast':r.dir?'run':'idle';
 drawActor(c,who,r.x,feet,210,r.facing,action,time,r.phase);
 if(mode==='challenge' && !r.ending && !r.pending){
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
home();requestAnimationFrame(frame);
})();
