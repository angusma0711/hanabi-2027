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
const story=[
 ['初雪星光',5,60,'站在星星下方的光圈內，按發射點亮 5 顆星。'],
 ['河畔花火',8,60,'找出下一顆金星，連續點亮 8 顆。'],
 ['流星追逐',6,60,'跟着移動的光圈，瞄準後發射。'],
 ['虹色星序',8,75,'依次射中 1 至 4 號星星，完成兩輪。'],
 ['金色時刻',10,75,'金星會轉移位置，在外圈消失前擊中它。'],
 ['午夜的約定',12,90,'點亮 12 顆星，拼出神秘圖案，一起倒數。']
];
const route=[1160,450,900,1250,620,1030,350,1200,860,480,820,1140];
const map=[[596,226],[739,180],[605,171],[767,131],[965,174],[816,193],[1015,240],[696,272],[875,270],[728,350],[932,320],[804,389]];
const key='hanabi2027.state.1';
let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
const mixVal=(v,d)=>Number.isFinite(v)?limit(v,0,1):d;
const prefs={actor:saved.actor==='girl'?'girl':'boy',volume:mixVal(saved.volume,.70),effects:mixVal(saved.effects,.58),auto:saved.auto!==false,muted:!!saved.muted,
 best:story.map((_,i)=>limit((saved.best?.[i]|0),0,3)),record:limit(saved.record|0,0,9999),unlocked:!!saved.unlocked};
let storage=true;
function save(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{storage=false}}
function reached(){const first=prefs.best.findIndex(v=>!v);return first<0?5:first}
const sound=new Soundtrack(prefs,soundIcons);
function soundIcons(){
  $('mute').innerHTML=icon(prefs.muted?'mute':'audio');
  $('mute').title=prefs.muted?'取消靜音':'靜音';$('mute').setAttribute('aria-label',$('mute').title);
  $('listen').innerHTML=icon(sound.active?'pause':'note')+'<span>'+(sound.error?'重新播放':sound.active?sound.names[sound.index]:'試聽配樂')+'</span>';
  $('listen').setAttribute('aria-label',sound.active?'暫停音樂':'試聽配樂');
  if($('musicChoice'))[0,1].forEach(i=>$('music'+i).setAttribute('aria-pressed',String(sound.active&&i===sound.index)));
  save();
}
soundIcons();
const fx=new Fireworks();
let state='home',mode='free',who=prefs.actor,level=reached(),page='',round=null,nextHome=3;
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
 mode=m;level=reached();who=prefs.actor;
 if(m==='challenge'&&prefs.best.every(Boolean))level=0;
 setup();
}
function setup(){
 const challenge=mode==='challenge';
 showDialog('setup',challenge?'花火挑戰':'自由花火',
 '<div class="pickers" aria-label="選擇角色">'+['boy','girl'].map((a,i)=>'<button class="actor" data-who="'+a+'" aria-pressed="'+(a===who)+'"><canvas width="300" height="230"></canvas>'+(i?'女角色':'男角色')+'</button>').join('')+'</div>'+
 (challenge?'<div class="steps" aria-label="選擇關卡">'+story.map((s,i)=>'<button data-stage="'+i+'" '+(i>reached()?'disabled':'')+' aria-label="第 '+(i+1)+' 關 '+s[0]+'">'+(i+1)+'<small>'+(i>reached()?'未開':'★'.repeat(prefs.best[i])+'☆'.repeat(3-prefs.best[i]))+'</small></button>').join('')+'</div><p id="task"></p>':
 '<p>'+(prefs.auto?'跑動後停步或轉身就會放煙花。':'按發射或空白鍵放煙花。')+'<br>連續接住 10 顆金星，就能看人像煙花。</p>')+
 '<div class="controls"><button id="home" class="glass">'+icon('back')+'返回</button><button id="start" class="gold">'+icon('play')+(challenge?'開始挑戰':'開始遊玩')+'</button></div>','start','選擇角色');
 for(const b of panel.querySelectorAll('.actor')){
   const a=b.dataset.who;
   drawActor(b.querySelector('canvas').getContext('2d'),a,150,223,209,a==='boy'?1:-1,'portrait',0,0);
   b.onclick=()=>{who=a;panel.querySelectorAll('.actor').forEach(v=>v.setAttribute('aria-pressed',String(v===b)))};
 }
 if(challenge){
  function highlight(){
   const s=story[level];$('task').innerHTML='<b>'+s[0]+'　·　'+s[2]+' 秒</b>'+s[3];
   panel.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.stage)===level)));
  }
  panel.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{level=+b.dataset.stage;highlight()});highlight();
 }
 $('home').onclick=home;$('start').onclick=start;
}
function settings(){
 const last=page;
 showDialog('settings','音樂及設定',
  '<div class="steps" id="musicChoice"><button id="music0">Snowlight</button><button id="music1">Skyward</button></div>'+
  '<label class="setting">音樂音量<input type="range" min="0" max="1" step=".01" id="volume" value="'+prefs.volume+'"></label>'+
  '<label class="setting">煙花音效<input type="range" min="0" max="1" step=".01" id="effects" value="'+prefs.effects+'"></label>'+
  '<label class="setting">自由花火停步自動發射<input type="checkbox" id="auto" '+(prefs.auto?'checked':'')+'></label>'+
  '<p>方向鍵或 A、D 移動，空白鍵發射。<br>觸控可按住方向鈕，或輕觸步道走到指定位置。</p>'+
  '<div class="controls"><button id="quiet" class="glass"></button><button class="gold" id="close">完成</button></div>','close');
 function labels(){soundIcons();$('quiet').textContent=prefs.muted?'取消靜音':'全部靜音'}
 labels();
 for(const i of [0,1])$('music'+i).onclick=()=>{prefs.muted=false;sound.play(i);labels()};
 for(const a of ['volume','effects'])$(a).oninput=()=>{
  prefs[a]=Number($(a).value);prefs.muted=false;
  if(a==='volume'&&!sound.active)sound.play();else sound.unlock();labels();
 };
 $('effects').onchange=()=>sound.sound('boom');
 $('quiet').onclick=()=>{sound.setMuted();labels()};
 $('auto').onchange=()=>{prefs.auto=$('auto').checked;save();updateHud()};
 $('close').onclick=()=>last==='pause'?pause():dismiss();
}
function pause(){
 if(state!=='play'||round.ending)return;
 showDialog('pause','暫停中','<p>'+(mode==='free'?'接住落下的金星，讓連擊繼續。':story[level][3])+'</p>'+
  '<div class="controls"><button class="glass" id="home">'+icon('home')+'主頁</button><button class="glass" id="reset">重新開始</button><button id="resume" class="gold">'+icon('play')+'繼續</button></div>'+
  '<button class="close" id="change">'+icon('settings')+'音樂及設定</button>', 'resume');
 $('home').onclick=home;$('resume').onclick=dismiss;$('reset').onclick=start;$('change').onclick=settings;
}
function result(won){
 const r=round;
 const rating=won?(r.remaining>=story[level][2]*.4&&!r.misses?3:r.remaining>=story[level][2]*.2?2:1):0;
 if(won){prefs.best[level]=Math.max(prefs.best[level],rating);if(level===5)prefs.unlocked=true;save()}
 showDialog('score',won?(level===5?'午夜到了':'挑戰成功'):'時間到了',
 '<div class="rating" aria-label="'+rating+' 星">'+'★'.repeat(rating)+'<i>'+'★'.repeat(3-rating)+'</i></div>'+
 '<p>點亮 '+r.hits+' / '+story[level][1]+' 顆星　·　剩餘 '+fmt(Math.ceil(r.remaining))+'<br>'+
 (won?(level===5?'已解鎖自由模式的人像煙花。':rating<3?'剩餘四成時間並全中，可獲三星。':'每一發都命中！'): '瞄準時，光圈和星星之間會出現金色虛線。')+
 (!storage?'<br>此瀏覽器只保留今次遊玩進度。':'')+'</p>'+
 '<div class="controls"><button id="home" class="glass">'+icon('home')+'主頁</button><button id="retry" class="'+(won?'glass':'gold')+'">再試一次</button>'+
 (won?'<button id="next" class="gold">'+(level===5?'跨年倒數':'下一關')+icon('right')+'</button>':'')+'</div>',won?'next':'retry','第 '+(level+1)+' 關 · '+story[level][0]);
 $('home').onclick=home;$('retry').onclick=start;
 if(won)$('next').onclick=()=>{if(level===5)celebrate(false);else{level++;start()}};
}
panel.addEventListener('cancel',e=>{
 e.preventDefault();if(page==='score')home();else if(page==='settings')$('close').click();else dismiss();
});
$('free').onclick=()=>prepare('free');$('challenge').onclick=()=>prepare('challenge');
$('hold').onclick=pause;$('mute').onclick=()=>sound.setMuted();$('settings').onclick=settings;
$('listen').onclick=()=>{if(sound.active)sound.stop();else{prefs.muted=false;sound.play(0)}};
$('large').hidden=!document.fullscreenEnabled;
$('large').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('large').hidden=true}};
document.addEventListener('fullscreenchange',()=>{
 const title=document.fullscreenElement?'離開全螢幕':'全螢幕';$('large').title=title;$('large').setAttribute('aria-label',title);
});
function start(){
 prefs.actor=who;save();dismiss();resetWorld();display('play');sound.play(mode==='challenge'?1:0);
 round={x:800,facing:1,phase:0,travel:0,dir:0,walk:null,cast:0,cheer:0,age:0,
  last:-1,remaining:story[level][2],hits:0,misses:0,combo:0,targets:[],fall:null,spawn:.8,
  pending:false,ending:false,shots:0,secret:false,flash:0};
 $('chapter').textContent=mode==='challenge'?'第 '+(level+1)+' 關':'自由花火';
 $('timerBox').hidden=mode!=='challenge';
 $('special').hidden=mode!=='free'||!prefs.unlocked;
 if(mode==='challenge')newTargets();
 updateHud();
}
function updateHud(){
 const r=round;if(!r||state!=='play')return;
 const challenge=mode==='challenge',max=story[level][1];
 $('points').textContent=challenge?r.hits+' / '+max:'連擊 × '+r.combo;
 $('timer').textContent=fmt(Math.ceil(r.remaining));$('timerBox').classList.toggle('low',r.remaining<=10);
 let tip='';
 if(challenge){
  tip=['移入光圈，對準星星後按發射','連續點亮 8 顆金星','跟着移動的光圈，對準時發射','按次序發射，先瞄準 '+(r.hits%4+1)+' 號星','在星星的外圈消失前發射','點亮星星，拼出午夜的笑臉'][level];
  if(r.hits>=max)tip='全部命中！';
 } else if(r.combo)tip='接住金星　·　最高連擊 '+prefs.record;
 else tip=prefs.auto?'停步或轉身放煙花，跑得越遠煙花越大':'按發射放煙花，接住金星可累積連擊';
 $('tip').textContent=tip;
}
function newTargets(){
 const r=round,k=r.hits;
 if(k>=story[level][1])return;
 const target=(x,y,color=colors[0],num=0)=>({base:x,x,y,color,num,age:0,ttl:0,active:true});
 let a=[];
 if(level===3){
   const p=k<4?[1190,402,920,665]:[482,1260,770,1010];
   for(let i=k%4;i<4;i++){
    const z=target(p[i],k<4?[255,335,186,268][i]:[214,289,343,171][i],colors[i],i+1);
    z.active=i===k%4;a.push(z);
   }
 }else if(level===5){a=[target(...map[k])]}
 else{
   const x=level===2?[1070,532,895,422,1165,671][k]:route[k];
   a=[target(x,[263,194,348,245,292,165,250,185,322,210][k],level===2?colors[2]:colors[0])];
   if(level===4)a[0].ttl=3.35;
 }
 r.targets=a;
}
function tolerance(){return [90,80,88,78,83,70][level]}
function aligned(t){return Math.abs(round.x-t.x)<=tolerance()}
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
 const target=r.targets.find(t=>t.active),hit=target&&aligned(target);
 r.pending=true;
 const color=hit?target.color:colors[5];
 const finalX=hit?target.x:r.x;
 fx.launch(x+r.facing*55,y,finalX,hit?target.y:rand(300,385),color,hit?(level===5?.62:1.02):.47,hit?styles[r.hits%7]:'ring',.44);
 later(.44,()=>{
  sound.sound('boom',hit?1:.5);
  r.pending=false;
  if(hit){
    r.hits++;r.combo++;r.targets=[];
    if(r.hits===story[level][1]){
      r.ending=true;r.cheer=2;clearInput();r.dir=0;$('flash').hidden=true;
      fx.burst(410,246,colors[1],1.03,'heart');fx.burst(1190,255,colors[2],1.1,'double');
      later(level===5?2.55:1.22,()=>result(true));
    }else{newTargets();if(r.combo%3===0)notice('連擊 × '+r.combo,1)}
  }else{
    r.misses++;r.combo=0;
    notice(level===3?'請瞄準 '+(r.hits%4+1)+' 號星':target.x>r.x?'再往右走 →':'← 再往左走',.94);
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
  if(Math.abs(diff)<=dt*515){r.x=r.walk;r.walk=null;dir=0}
  else dir=Math.sign(diff);
 }
 if((r.x<=121&&dir<0)||(r.x>=1479&&dir>0))dir=0;
 if(r.dir&&dir!==r.dir&&mode==='free'&&prefs.auto&&r.travel>=42)shoot(true);
 r.dir=dir;
 if(dir){
   r.facing=dir;const old=r.x;r.x=limit(old+dir*515*dt,121,1479);
   r.travel+=Math.abs(r.x-old);r.phase+=dt*16.6;
 }
 if(mode==='free'){falling(dt);return}
 const n=Math.ceil(r.remaining);r.remaining=Math.max(0,r.remaining-dt);
 if(Math.ceil(r.remaining)!==n)updateHud();
 if(r.pending)return;
 if(!r.remaining){r.ending=true;r.dir=0;clearInput();result(false);return}
 const t=r.targets[0];if(!t)return;
 t.age+=dt;
 if(level===2)t.x=t.base+180*Math.sin(t.age*1.6);
 if(level===4&&t.age>=t.ttl){
  t.base=t.x=t.x>800?rand(250,660):rand(920,1340);t.age=0;
  r.combo=0;r.misses++;notice('金星移位了',.75);
 }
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
 if(!sound.active||sound.index!==0)sound.play(0);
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
 const x=t.x,y=t.y,wide=free?91:tolerance(),color=free||hit?'#ffe296':t.color;
 c.save();
 const glow=c.createLinearGradient(0,feet-120,0,feet+13);
 glow.addColorStop(0,color+'00');glow.addColorStop(1,color+(hit?'94':'66'));
 c.fillStyle=glow;c.fillRect(x-wide,feet-120,2*wide,136);
 oval(x,feet+2,wide,16,'#12204080','#27173d',10);
 c.shadowBlur=12;c.shadowColor=color;
 oval(x,feet+2,wide,16,color+(hit?'dd':'89'),hit?'#fffff6':color,5);
 c.shadowBlur=0;
 if(!free){
   c.lineDashOffset=-sim*40;
   strokePath([[x,y+58],[x,feet-23]],hit?'#ffde83e6':'#f6efcf70',hit?4:2,[6,12]);
 }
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
   if(level===5)drawMap(r.hits);
   for(const t of r.targets){
    if(t.active)mark(t,aligned(t));
    const size=t.active?49:39;
    star(t.x,t.y,size+(motion.matches?0:Math.cos(sim*4)*2),t.color,t.active,t.num,t.ttl?Math.max(.01,1-t.age/t.ttl):0);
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
