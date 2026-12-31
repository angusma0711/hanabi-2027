// The menu loops. The challenge uses one complete, non-looping recording as its clock.
class Soundtrack {
  constructor(options,change){
    this.opt=options;this.change=change;this.tracks=[document.getElementById('track0'),document.getElementById('track1')];
    this.names=['Snowlight','Lantern Rush'];this.index=0;this.active=false;this.lastBurst=-1;this.context=null;this.request=0;
    this.tracks.forEach((a,i)=>a.addEventListener('error',()=>{if(this.index===i && this.active)this.error=true}));
    this.mix();
  }
  unlock(){
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(!this.context && AudioCtx){
      try{
        const ac=this.context=new AudioCtx();
        this.fx=ac.createGain();this.fx.connect(ac.destination);
        this.noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
        const data=this.noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
        if(location.protocol!=='file:'||this.tracks[0].src.startsWith('data:')){
          this.gains=this.tracks.map(a=>{
            const g=ac.createGain();ac.createMediaElementSource(a).connect(g);g.connect(ac.destination);g.gain.value=0;a.volume=1;return g;
          });
        }
      }catch(e){this.gains=null}
    }
    if(this.context && this.context.state!=='running')this.context.resume().catch(()=>{});
    this.mix();
  }
  mix(){
    const {muted,volume,effects}=this.opt;
    const v=muted?0:volume;
    this.tracks.forEach((a,i)=>{
      const target=v*(i===this.index?1:0);
      a.muted=muted||volume===0;
      if(this.gains)this.gains[i].gain.setTargetAtTime(target,this.context.currentTime,.045);
      else a.volume=target;
    });
    if(this.fx)this.fx.gain.setTargetAtTime(muted?0:effects,this.context.currentTime,.025);
  }
  async play(i=this.index,restart=false,gesture=true){
    const request=++this.request,a=this.tracks[i];
    this.tracks[1-i].pause();
    this.index=i;this.active=true;this.error=false;
    // A natural click or keypress unlocks the effects and any blocked menu audio.
    if(gesture)this.unlock();else this.mix();
    if(restart)a.currentTime=0;
    this.change();
    try{await a.play()}catch(e){
      if(request!==this.request)return;
      this.error=true;this.active=false;this.change();
    }
  }
  stop(){
    this.request++;this.active=false;this.tracks.forEach(a=>a.pause());this.change();
  }
  setMuted(){
    this.opt.muted=!this.opt.muted;
    this.mix();
    this.change();
  }
  spray(time,duration,peak,from,to,q=1.1,kind='bandpass'){
    const a=this.context,f=a.createBiquadFilter(),v=a.createGain(),buf=a.createBufferSource();
    buf.buffer=this.noise;
    f.type=kind;f.frequency.setValueAtTime(from,time);f.frequency.exponentialRampToValueAtTime(to,time+duration);f.Q.value=q;
    v.gain.setValueAtTime(.0001,time);v.gain.exponentialRampToValueAtTime(peak,time+.015);
    v.gain.exponentialRampToValueAtTime(.0001,time+duration);
    buf.connect(f).connect(v).connect(this.fx);
    buf.start(time,Math.random()*.36,duration);
  }
  sound(name,scale=1){
    const ac=this.context;
    if(!ac||!this.noise||this.opt.muted||!this.opt.effects||ac.state!=='running')return;
    const t=ac.currentTime;
    if(name==='launch'){this.spray(t,.45,.12,650,2250,4);return}
    if(name==='spark'){this.spray(t,.24,.085,5000,7700,4);return}
    if(t-this.lastBurst<.065)return;
    this.lastBurst=t;
    const s=Math.min(1.35,scale);
    this.spray(t,1.02,.94*s,230,64,.82,'lowpass');
    this.spray(t+.007,.33,.24*s,1250,430,.85);
    for(let i=0;i<14*s;i++)this.spray(t+.06+.52*Math.random(),.05+Math.random()*.14,Math.random()*.057,2000+Math.random()*5800,1250,1.9);
  }
}
