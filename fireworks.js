/* Spark trails and river reflections for the 1600 × 900 game stage. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const rand = (a,b) => a + (b-a) * Math.random();
  const clamp = (n,a=0,b=1) => Math.max(a,Math.min(n,b));
  const gold = '#ffbb48', ivory = '#ffe8a0', blue = '#53dfff';
  const spectrum = ['#ff426d','#ff5760','#ff9148','#ffcb43','#fef265','#93ff68','#3bfab1','#20edef','#41adff','#787cff','#b756ff','#ff45e3'];
  const cache = new Map();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const styles = new Set(['heart','peony','ring','willow','star','double','rainbow']);
  function surface(w,h) {
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    return canvas;
  }
  function light(size,stops) {
    const c=surface(size,size), g=c.getContext('2d'), r=size/2;
    const fade=g.createRadialGradient(r,r,0,r,r,r);
    for (const [p,tint] of stops) fade.addColorStop(p,tint);
    g.fillStyle=fade; g.fillRect(0,0,size,size);
    return c;
  }
  // Keeping bloom sprites local to each colour avoids shadowBlur on every star.
  function paint(color) {
    if (cache.has(color)) return cache.get(color);
    if (cache.size>=48) cache.delete(cache.keys().next().value);
    const c = /^#[0-9a-f]{6}$/i.test(color) ? color : gold;
    const p={
      color:c,
      dot: light(48,[[0,'#ffffff'],[.105,'#fff9e0'],[.20,c+'ee'],[.35,c+'79'],[.57,c+'34'],[1,c+'00']]),
      halo: light(128,[[0,c+'e0'],[.18,c+'a1'],[.48,c+'44'],[.74,c+'14'],[1,c+'00']]),
      reflection:null
    };
    cache.set(color,p);
    return p;
  }
  function water(tint) {
    if(tint.reflection) return tint.reflection;
    const c=surface(180,180), g=c.getContext('2d');
    g.fillStyle=tint.color;
    for(let i=0;i<142;i++){
      const y=rand(0,180), spread=14+y*.30;
      const x=90+rand(-spread,spread)*rand(.55,1.3);
      const w=rand(4,23)*(1+y/190);
      const a=rand(.31,.87)*(1-y/203);
      g.globalAlpha=a*.25; g.fillRect(x-w*.78,y-1,w*1.56,4.4);
      g.globalAlpha=a; g.fillRect(x-w*.5,y,w,rand(.9,2.3));
    }
    tint.reflection=c;
    return c;
  }
  function glow(g,src,x,y,r,alpha) {
    if(alpha<.012 || r<.5) return;
    g.globalAlpha=Math.min(1,alpha);
    g.drawImage(src,x-r,y-r,2*r,2*r);
  }
  function glint(g,x,y,arm,alpha) {
    if(alpha<.05 || arm<2) return;
    g.globalAlpha=Math.min(1,alpha);
    g.fillStyle='#fff5cf';
    g.fillRect(x-.8,y-arm,1.6,arm*2);
    g.fillRect(x-.72*arm,y-.8,1.44*arm,1.6);
  }
  function makeBloom(x,y,color,scale,style,t) {
    const rays=[], tint=paint(color), size=scale*155;
    const shape=style==='heart'||style==='star', willow=style==='willow';
    const clean=shape||style==='ring', rainbow=style==='rainbow';
    const cool=paint(ivory), hot=paint(gold), contrast=paint(color===blue?'#ff7088':blue);
    const root = rand(0,TAU);
    const slow=!!reduce?.matches;
    let lifetime=0;
    function ray(dx,dy,c,start,life,thickness,trail,drag,gravity,shine) {
      lifetime=Math.max(lifetime,start+life);
      rays.push({dx:dx*size,dy:dy*size,c,start,life,thickness:thickness*scale,
        trail,drag,gravity,shine,phase:rand(0,TAU)});
    }
    const count = Math.round((slow ? .58 : 1)*(shape?106:style==='ring'?76:willow?62:72));
    for(let i=0;i<count;i++){
      const p=i/count, theta=p*TAU;
      let a=theta+root+rand(-.023,.023);
      let r=clean ? rand(.987,1.02) : rand(.88,1.10);
      let dx=r*Math.cos(a), dy=r*Math.sin(a);
      let c = i%8===1 ? cool : tint;
      if(style==='heart'){
        dx=Math.sin(theta)**3*r;
        dy=-(13*Math.cos(theta)-5*Math.cos(2*theta)-2*Math.cos(3*theta)-Math.cos(4*theta)+2.1)/16*r;
      } else if(style==='star') {
        const e=p*10, j=Math.floor(e), f=e-j, angle=j*TAU/10-Math.PI/2;
        const outer=j%2 ? .47 : 1.08, inner=j%2 ? 1.08 : .47;
        dx=r*((1-f)*outer*Math.cos(angle)+f*inner*Math.cos(angle+TAU/10));
        dy=r*((1-f)*outer*Math.sin(angle)+f*inner*Math.sin(angle+TAU/10));
      } else if(willow) {
        dx*=1.08;
        dy=dy*.82-.47;
        c=i%6===1?tint:i%3===0?cool:hot;
      } else if(rainbow) {
        c=paint(spectrum[Math.floor(p*spectrum.length)]);
      }
      ray(dx,dy,c,clean?0:rand(0,.04),willow?rand(1.68,2.56):rand(1.17,1.62),
        clean?rand(8.4,11.8):rand(7.2,13.1),
        clean ? .056 : willow ? rand(.51,.72) : rand(.27,.365),
        clean?4.35:willow?2.51:rand(2.6,3.7),
        clean?17:willow?rand(119,166):rand(64,114),
        i%9===0);
    }
    // A smaller, slightly later charge adds depth without filling in silhouettes.
    const n=slow?0:clean?15:style==='double'?56:40;
    for(let i=0;i<n;i++){
      const a=i/n*TAU+root+.12;
      const r=clean?rand(.08,.19):style==='double'?rand(.54,.57):rand(.27,.76);
      const c=style==='double'?contrast:i%3?cool:tint;
      const start = style==='double' ? .235 : (clean || willow) ? rand(0,.065) : rand(.035,.18);
      ray(r*Math.cos(a),r*Math.sin(a),c,start,
          clean?rand(.35,.64):rand(.84,1.35),rand(5.2,10),clean ? .1 : .20,3.6,clean?22:58,i%10===0);
    }
    if(style==='double'&&!slow) {
      for(let i=0;i<28;i++) {
        const a=i/28*TAU+root;
        ray(.28*Math.cos(a),.28*Math.sin(a),cool,.4,1.02,8,.13,4.1,53,i%5===0);
      }
    }
    return {x,y,t,tint,rays,scale,willow,clean,lifetime,slow};
  }
  // The flight is ballistic, with a fixed arrival time for the gameplay hit test.
  function drawLaunch(g,s,amp) {
    const t=s.age, end=Math.min(t,s.duration);
    if (reduce?.matches) return;
    const hue=paint(gold), warm=paint(ivory);
    const xAt=u=>s.x+(s.tx-s.x)*u+s.wind*4*u*(1-u);
    const yAt=u=>s.y+(s.ty-s.y)*u-s.rise*4*u*(1-u);
    const u=end/s.duration, hx=xAt(u),hy=yAt(u);
    for(let i=0;i<20;i++) {
      const k=u-i*.007/s.duration;
      if(k<0) break;
      const a=clamp(1-(t-end+i*.007)/.14)*amp;
      glow(g,warm.dot,xAt(k),yAt(k),12-i*.35,a*a);
    }
    for(const m of s.motes) {
      const age=t-m.birth;
      if(age<0||age>m.life)continue;
      const k=m.birth/s.duration;
      const a=amp*(1-age/m.life);
      glow(g,hue.dot,xAt(k)+m.v*age,yAt(k)+82*age*age,m.r,a*(.83+.17*Math.cos(age*43+m.v)));
    }
    if(t<=s.duration){
      glow(g,hue.halo,hx,hy,45*s.scale,.55*amp);
      glow(g,warm.dot,hx,hy,22*s.scale,amp);
      glint(g,hx,hy,10*s.scale,.75*amp);
    }
  }
  function drawBloom(g,b,amp,quality) {
    const t=b.t, sc=b.scale;
    const eased=b.slow||reduce?.matches;
    const fade=clamp(1-t/b.lifetime);
    const mood=eased?clamp(t*7)*.78:1;
    const lightLevel=amp*fade*mood;
    const flash=eased?0:Math.exp(-10.5*t);
    const x=b.x,y=b.y;
    glow(g,b.tint.halo,x,y,sc*(159+108*Math.min(t,1)),(.13+.45*flash)*lightLevel);
    if(!eased){
      glow(g,paint(ivory).dot,x,y,77*sc,flash*amp);
      glint(g,x,y,35*sc*flash,amp*flash);
      if(y<570&&sc>.42&&lightLevel>.06){
        const w=214*sc;
        g.globalAlpha=.57*lightLevel;
        const map=water(b.tint);
        for(let j=0;j<5;j++){
          g.drawImage(map,0,j*36,180,36,x-w*.5+Math.sin(t*6+j*1.8)*4,611+33*j,w,33);
        }
      }
    }
    const rays=b.rays;
    for(let i=0;i<rays.length;i++){
      if(quality===0&&i%3===2) continue;
      const r=rays[i], age=t-r.start;
      if(age<0||age>r.life) continue;
      const u=age/r.life,twinkle=.80+.20*Math.cos(r.phase+age*25);
      const alpha=clamp((1-u)*2.2)*amp*twinkle*mood;
      const ttl=eased ? .79 : age;
      const k=1-Math.exp(-r.drag*ttl);
      // Closed-form solution of dv/dt = gravity - drag * v.
      const fall=r.gravity*(ttl-k/r.drag);
      const px=x+r.dx*k,py=y+r.dy*k+fall;
      if(!eased && quality>0 && !b.clean && age>.04) {
        const start=Math.max(0,age-r.trail), k0=1-Math.exp(-r.drag*start);
        const x0=x+r.dx*k0,y0=y+r.dy*k0+r.gravity*(start-k0/r.drag);
        g.globalAlpha=alpha*.53;g.strokeStyle=r.c.color;
        g.lineWidth=clamp(r.thickness*.19*(1-u*.6),.65,3.6);
        g.beginPath(); g.moveTo(x0,y0);
        if(b.willow){
          const middle=(start+age)*.5, km=1-Math.exp(-r.drag*middle);
          g.quadraticCurveTo(2*(x+r.dx*km)-(x0+px)*.5,
            2*(y+r.dy*km+r.gravity*(middle-km/r.drag))-(y0+py)*.5,px,py);
        } else g.lineTo(px,py);
        g.stroke();
      }
      if(!eased && quality>0){
        // Sample earlier positions at fixed intervals so flecks stay behind the star.
        const spacing=b.willow ? .105 : .081;
        const first=age%spacing+r.phase*.007;
        const n=b.clean?1:b.willow?(quality>1?7:4):quality>1?4:2;
        for(let j=0;j<n;j++){
          const d=j*spacing+first,z=age-d;
          if(z<.025)break;
          const q=1-Math.exp(-r.drag*z);
          const shimmer=.7+.3*Math.cos(34*d+r.phase+j);
          glow(g,r.c.dot,x+r.dx*q+Math.sin(r.phase+z*68)*2,
               y+r.dy*q+r.gravity*(z-q/r.drag)+18*d*d,
               r.thickness*(.63-.24*j/n),alpha*shimmer*(1-j/n)*.85);
        }
      }
      glow(g,r.c.dot,px,py,r.thickness*(1-.3*u),alpha);
      if(r.shine&&!eased) glint(g,px,py,r.thickness*(1-u)*twinkle,alpha*.84);
    }
  }
  window.Fireworks = class Fireworks {
    constructor(){
      this.rockets=[];
      this.blooms=[];
      this.dust=[];
    }
    launch(x,y,targetX,targetY,color,scale=1,style='peony',duration=.58){
      scale=clamp(scale,.18,2.6);
      if(duration<=0){this.burst(targetX,targetY,color,scale,style);return}
      if(this.rockets.length>=16) this.rockets.shift();
      const motes=[];
      const count=clamp(Math.round(duration*123),12,105);
      for(let i=0;i<count;i++)motes.push({birth:rand(0,duration),v:rand(-49,49),life:rand(.11,.41),r:rand(3.4,8.6)*scale});
      const rise=Math.min(191*duration*duration,Math.max(6,(y-targetY)*.204));
      this.rockets.push({x,y,tx:targetX,ty:targetY,color,scale,style,duration,rise,motes,
        wind:rand(-17,17),age:0,hit:false});
    }
    burst(x,y,color,scale=1,style='peony'){
      this._open(x,y,color,scale,style,0);
    }
    _open(x,y,color,scale,style,t){
      if(this.blooms.length>=8)this.blooms.shift();
      const b=makeBloom(x,y,color,clamp(scale,.18,2.6),styles.has(style)?style:'peony',Math.max(0,t));
      if(b.t<b.lifetime)this.blooms.push(b);
    }
    glitter(x,y,color,n=4){
      const tint=paint(color),limit=Math.min(n,reduce?.matches?2:48);
      for(let i=0;i<limit;i++){
        this.dust.push({x:x+rand(-5,5),y:y+rand(-4,4),vx:rand(-77,77),vy:rand(-112,8),
          tint:i%5===1?paint(ivory):tint,life:rand(.21,.57),age:0,r:rand(6,13),spark:i%4===0});
      }
      if(this.dust.length>180)this.dust.splice(0,this.dust.length-180);
    }
    update(dt){
      if(!(dt>0))return;
      for(let i=this.blooms.length-1;i>=0;i--){
        const b=this.blooms[i];
        b.t+=dt;
        if(b.t>=b.lifetime)this.blooms.splice(i,1);
      }
      for(let i=this.rockets.length-1;i>=0;i--){
        const s=this.rockets[i];
        s.age+=dt;
        if(!s.hit&&s.age>=s.duration-1e-9){
          s.hit=true;
          this._open(s.tx,s.ty,s.color,s.scale,s.style,s.age-s.duration);
        }
        if(s.age>=s.duration+.42)this.rockets.splice(i,1);
      }
      for(let i=this.dust.length-1;i>=0;i--){
        const p=this.dust[i];
        p.age+=dt;
        if(p.age>=p.life)this.dust.splice(i,1);
      }
    }
    draw(ctx){
      if(!(this.rockets.length||this.blooms.length||this.dust.length))return;
      ctx.save();
      const amp=ctx.globalAlpha;
      ctx.globalCompositeOperation='lighter';
      ctx.lineCap='round';
      for(let i=0;i<this.blooms.length;i++){
        const quality=this.blooms.length<=3 ? 2 : i<this.blooms.length-4 ? 0 : 1;
        drawBloom(ctx,this.blooms[i],amp,quality);
      }
      for(const s of this.rockets)drawLaunch(ctx,s,amp);
      for(const p of this.dust){
        const t=reduce?.matches?0:p.age;
        const alpha=amp*(1-p.age/p.life);
        const x=p.x+p.vx*t,y=p.y+p.vy*t+154*t*t;
        glow(ctx,p.tint.dot,x,y,p.r,alpha);
        if(p.spark)glint(ctx,x,y,p.r*.72,alpha);
      }
      ctx.restore();
    }
    clear(){
      this.rockets.length=this.blooms.length=this.dust.length=0;
    }
  };
})();
