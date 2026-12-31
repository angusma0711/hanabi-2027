// The original golden portrait and four 2027 shells share one timeline.
(() => {
  'use strict';
  const tau=Math.PI*2, rand=(a,b)=>a+Math.random()*(b-a);
  const clamp=v=>Math.max(0,Math.min(1,v));
  const honey='#ffac38', copper='#ff6d26', cream='#ffe49a';
  let design;

  function digitTargets(){
    const points=[];
    function trace(path,scale,step,add){
      // Flatten each curve once, then space the sparks by arc length. Repeated
      // SVG getPointAtLength calls would rescan the whole path on the first beat.
      const tokens=path.match(/[MLQCZ]|-?\d+(?:\.\d+)?/g);
      let i=0,x=0,y=0,x0=0,y0=0,next=0,count=0;
      const number=()=>Number(tokens[i++]);
      function line(u,v){
        const dx=u-x,dy=v-y,len=Math.hypot(dx,dy)*scale;
        while(next<len){
          add(x+dx*next/len,y+dy*next/len,count++);
          next+=step;
        }
        next-=len;x=u;y=v;
      }
      while(i<tokens.length){
        const cmd=tokens[i++];
        if(cmd==='M'){x0=x=number();y0=y=number();next=0}
        else if(cmd==='Z')line(x0,y0);
        else if(cmd==='L')line(number(),number());
        else{
          const ax=x,ay=y,bx=number(),by=number(),cx=number(),cy=number();
          const cubic=cmd==='C',dx=cubic?number():0,dy=cubic?number():0;
          for(let k=1;k<=24;k++){
            const p=k/24,q=1-p;
            const at=(a,b,c,d)=>cubic?q*q*q*a+3*q*q*p*b+3*q*p*p*c+p*p*p*d:q*q*a+2*q*p*b+p*p*c;
            line(at(ax,bx,cx,dx),at(ay,by,cy,dy));
          }
        }
      }
    }
    // Each digit is a separate shell with its own ignition centre.
    const digits={
      2:'M-48 -40 C-42 -88 47 -92 47 -35 C47 -3 -2 11 -50 72 L49 72',
      0:'M0 -74 C-65 -74 -65 74 0 74 C65 74 65 -74 0 -74 Z',
      7:'M-47 -71 L50 -71 Q-11 6 -20 74'
    };
    [...'2027'].forEach((digit,i)=>{
      trace(digits[digit],1,3.8,(dx,dy,j)=>{
        points.push({dx,dy,group:i+1,ink:j%3?honey:cream,width:12,delay:.57+i*.088});
      });
    });
    return points;
  }

  function glow(g,sprite,x,y,r,alpha){
    if(alpha<.012)return;
    g.globalAlpha=Math.min(1,alpha);
    g.drawImage(sprite,x-r,y-r,r*2,r*2);
  }
  function glint(g,x,y,s,alpha){
    g.globalAlpha=alpha;g.fillStyle='#ffefd5';
    g.fillRect(x-.75,y-s,1.5,s*2);
    g.fillRect(x-s*.7,y-.75,s*1.4,1.5);
  }
  // A separate light buffer keeps thousands of tiny embers sharp on small screens.
  // Each moving point deposits a subpixel footprint into an empty field every frame.
  const side=448, half=side/2;
  const kernels=Array.from({length:8},(_,i)=>{
    const row=Array.from({length:5},(_,k)=>Math.exp(-.5*((k-2-(i+.5)/8)/.79)**2));
    const sum=row.reduce((a,b)=>a+b,0);
    return row.map(w=>w/sum);
  });
  function portraitTargets(){
    const bytes=atob(window.portraitSparks), stars=[];
    for(let i=0;i<bytes.length;i+=4){
      const bits=bytes.charCodeAt(i)|bytes.charCodeAt(i+1)<<8|
        bytes.charCodeAt(i+2)<<16|bytes.charCodeAt(i+3)<<24;
      const x=(bits&1023)*.5-163, y=(bits>>>10&1023)*.5-165;
      stars.push({dx:x*1.065,dy:y*1.065,power:(bits>>>20&255)/.72,fine:!!(bits>>>28)});
    }
    return stars;
  }
  class PortraitShell{
    constructor(points){
      this.canvas=document.createElement('canvas');
      this.canvas.width=this.canvas.height=side;
      this.ctx=this.canvas.getContext('2d');
      this.pixels=this.ctx.createImageData(side,side);
      this.light=new Float32Array(side*side);
      this.points=points.map(p=>({
        dx:p.dx+(p.fine?rand(-.18,.18):rand(-.62,.62)),
        dy:p.dy+(p.fine?rand(-.18,.18):rand(-.62,.62)),power:p.power*(p.fine?1.21:4.24),
        phase:rand(0,tau),delay:rand(0,.13),drag:rand(4.4,6),
        vx:rand(-740,740),vy:rand(-740,740)
      }));
    }
    draw(g,x,y,t,amp,reduced,gold){
      const field=this.light, pixels=this.pixels.data;
      field.fill(0);
      for(const p of this.points){
        const a=t-p.delay;
        if(a<0)continue;
        const f=a>2?1:1-Math.exp(-p.drag*a), kick=a>2?0:a*Math.exp(-5.3*a);
        const sx=p.dx*f+p.vx*kick, sy=p.dy*f+p.vy*kick;
        const u=sx+half,v=sy+half;
        const ix=Math.floor(u),iy=Math.floor(v);
        if(ix<2||iy<2||ix>=side-2||iy>=side-2)continue;
        const kx=kernels[(u-ix)*8|0],ky=kernels[(v-iy)*8|0];
        const twinkle=.92+.18*Math.sin(6*a+p.phase)+.13*Math.cos(18*a+p.phase);
        const power=p.power*twinkle*(.12+.88*f*f);
        let offset=(iy-2)*side+ix-2;
        for(let j=0;j<5;j++,offset+=side){
          const energy=power*ky[j];
          field[offset]+=energy*kx[0];
          field[offset+1]+=energy*kx[1];
          field[offset+2]+=energy*kx[2];
          field[offset+3]+=energy*kx[3];
          field[offset+4]+=energy*kx[4];
        }
        if(reduced||p.power<285||p.phase>.088)continue;
        if(a<.68&&a>.04){
          const before=a-.034,k=1-Math.exp(-p.drag*before),s=before*Math.exp(-5.3*before);
          g.globalAlpha=amp*(.68-a)*.74;g.strokeStyle='#ffb752';g.lineWidth=1.25;
          g.beginPath();g.moveTo(x+p.dx*k+p.vx*s,y+p.dy*k+p.vy*s);g.lineTo(x+sx,y+sy);g.stroke();
        }
        const drop=a-1.45-p.phase*26;
        if(drop>0&&drop<1.9){
          const h=1-Math.exp(-1.4*drop);
          glow(g,gold.dot,x+sx+17*h*Math.sin(p.phase*5),y+sy+90*(drop-h/1.4),5,amp*twinkle*(1-drop/1.9)*.64);
        }
      }
      for(let i=0,k=0;i<field.length;i++,k+=4){
        const e=field[i];
        pixels[k+3]=e;
        if(e<.5)continue;
        pixels[k]=255;
        pixels[k+1]=79+e*.466;
        pixels[k+2]=9+e*.312;
      }
      this.ctx.putImageData(this.pixels,0,0);
      g.globalAlpha=amp;
      g.drawImage(this.canvas,x-half,y-half);
      // A little reflected gold around the hottest sparks, without blurring the features.
      if(t>.48){
        g.save();
        g.globalAlpha=amp*.16*clamp((t-.48)*2);
        g.filter='blur(3px)';
        g.drawImage(this.canvas,x-half,y-half);
        g.restore();
      }
    }
  }

  window.PortraitFirework=class PortraitFirework{
    static prepare(){if(!design)design={face:portraitTargets(),digits:digitTargets()}}
    constructor(x,y,t,paint,water){
      PortraitFirework.prepare();
      this.x=x;this.y=y;this.age=t;
      this.gold=paint(honey);this.white=paint(cream);this.reflection=water(this.gold);
      this.face=new PortraitShell(design.face);
      this.stars=design.digits.map(p=>{
        const launch=320,phase=rand(0,tau);
        return {...p,dot:paint(p.ink).dot,ox:884+132*(p.group-1),oy:252,
          dx:p.dx+rand(-.85,.85),dy:p.dy+rand(-.85,.85),phase,drag:rand(3.85,5.8),
          vx:rand(-launch,launch),vy:rand(-launch,launch),delay:p.delay+rand(0,.06),
          shine:Math.random()<.105,drop:Math.random()<.25?rand(1.45,3.75):0};
      });
      this.comets=Array.from({length:102},(_,i)=>{
        const a=(i+Math.random()*.8)*tau/102,dist=rand(222,311);
        return {dx:Math.cos(a)*dist,dy:Math.sin(a)*dist*.82-42,fall:rand(44,83),
          drag:rand(1.8,3.15),life:rand(1.76,3.1),start:rand(0,.09),phase:rand(0,tau),
          dot:paint(i%5?i%2?honey:copper:cream).dot};
      });
    }
    draw(g,amp,reduced){
      const t=reduced?2.2:this.age, x=this.x,y=this.y;
      const gold=this.gold,white=this.white;
      const flash=Math.exp(-8.2*t);
      glow(g,gold.halo,x,y,266+66*flash,amp*(.12+.85*flash));
      glow(g,white.dot,x,y,121,amp*flash);
      if(!reduced){
        // The outside stars coast past the portrait and fall into golden rain.
        for(const p of this.comets){
          const age=t-p.start;
          if(age<0||age>p.life)continue;
          const fade=1-age/p.life;
          // Trace the recent ballistic arc. Separate fading flecks break up the tail.
          g.beginPath();
          for(let j=0;j<=5;j++){
            const v=Math.max(0,age-j*.049),f=1-Math.exp(-p.drag*v);
            const sx=x+p.dx*f, sy=y+p.dy*f+p.fall*(v-f/p.drag);
            if(!j)g.moveTo(sx,sy);else g.lineTo(sx,sy);
          }
          g.globalAlpha=amp*fade*.65;g.strokeStyle='#ffaf52';g.lineWidth=1.4;g.stroke();
          for(let j=0;j<11;j++){
            const v=age-j*.041;
            if(v<0)break;
            const f=1-Math.exp(-p.drag*v);
            const sx=x+p.dx*f,sy=y+p.dy*f+p.fall*(v-f/p.drag);
            const a=amp*fade*(1-j/11)*(.77+.23*Math.sin(v*57+p.phase));
            glow(g,p.dot,sx,sy,j?5:12,a);
          }
        }
        for(let j=0;j<5;j++){
          g.globalAlpha=amp*(.31+.065*Math.cos(t*5+j));
          g.drawImage(this.reflection,0,36*j,180,36,x-138+Math.sin(t*6+j)*6,610+32*j,276,32);
          g.globalAlpha*=clamp((t-.6)*2);
          g.drawImage(this.reflection,0,36*j,180,36,860+Math.cos(t*5+j)*7,610+32*j,430,32);
        }
      }
      this.face.draw(g,x,y,t,amp,reduced,gold);
      for(let j=0;j<4;j++){
        const a=t-.57-j*.088,px=884+j*132;
        if(a<0){
          const f=clamp(1+a/.52);
          for(let j=0;j<12&&f>j*.016;j++){
            glow(g,j?gold.dot:white.dot,px,252+340*(1-f+j*.016)**1.6,j?6:16,amp*f*(1-j/12));
          }
        }else glow(g,gold.halo,px,252,164,amp*(.124+.55*Math.exp(-10*a)));
      }
      // Radial velocity decays under drag. The extra impulse scatters each spark
      // before it settles; a second, shorter-lived ember peels off under gravity.
      for(const p of this.stars){
        const a=t-p.delay;if(a<0)continue;
        const f=1-Math.exp(-p.drag*a), kick=a*Math.exp(-5*a);
        const sx=p.ox+p.dx*f+p.vx*kick,sy=p.oy+p.dy*f+p.vy*kick;
        const phase=a*7+p.phase;
        const twinkle=.78+.15*Math.sin(phase)+.07*Math.cos(a*24+p.phase);
        const alpha=amp*twinkle*(.84+.16*Math.min(1,a*2));
        if(a<.74&&a>.028&&!reduced){
          const before=a-.028,k=1-Math.exp(-p.drag*before),s=before*Math.exp(-5*before);
          g.globalAlpha=alpha*(.74-a)*.79;g.strokeStyle=p.ink;g.lineWidth=1.2;
          g.beginPath();g.moveTo(p.ox+p.dx*k+p.vx*s,p.oy+p.dy*k+p.vy*s);g.lineTo(sx,sy);g.stroke();
        }
        glow(g,p.dot,sx,sy,p.width*twinkle,alpha);
        if(!reduced&&p.shine&&twinkle>.87)glint(g,sx,sy,8*twinkle,(twinkle-.87)*5.7*amp);
        const u=a-p.drop;
        if(!reduced&&p.drop&&u>0&&u<1.8){
          const f=1-Math.exp(-1.45*u);
          glow(g,p.dot,sx+17*f*Math.sin(p.phase),sy+92*(u-f/1.45),6.2,alpha*(1-u/1.8));
        }
      }
      if(t>.76){
        g.save();g.globalAlpha=amp*clamp((t-.76)*2.35);
        g.font='43px Georgia, serif';g.textAlign='center';g.fillStyle='#ffe7a5';
        g.shadowBlur=11;g.shadowColor='#ff9b36';
        const title='HAPPY NEW YEAR';
        if('letterSpacing' in g)g.letterSpacing='10px';
        g.fillText(title,1086,133);
        g.restore();
      }
    }
  };
})();
