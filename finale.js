// A shaped firework shell. Curves use the same head proportions as the playable
// character. They supply launch velocities, never a bitmap or a visible stroke.
(() => {
  'use strict';
  const tau=Math.PI*2, rand=(a,b)=>a+Math.random()*(b-a);
  const clamp=v=>Math.max(0,Math.min(1,v));
  const honey='#ffac38', copper='#ff6d26', cream='#ffe49a', rose='#ff6378', glass='#80e6ff';
  let design;

  function buildShell(){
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
    function feature(path,color,width=10,spacing=5.3,delay=.025){
      trace(path,3.18,spacing,(x,y,i)=>{
        const v=y-56;
        points.push({dx:(x+.052*v)*3.18,dy:(v-.052*x)*3.18,
          ink:i%11?color:cream,width,delay,group:0});
      });
    }
    // The parted fringe and the upturned locks at the sides.
    feature('M-44 76 Q-57 66 -51 47 Q-55 51 -58 45 Q-52 41 -48 27 Q-54 31 -57 27 Q-49 26 -40 17 Q-18 -3 8 10 Q15 -2 37 9 L28 11 Q49 15 51 35 L57 32 Q57 51 43 56 Q49 62 42 64 Q21 47 18 28 Q13 46 -9 49 L-4 43 Q-13 49 -24 50 L-20 44 Q-30 47 -33 68 L-36 62 L-44 76',honey,11.2,4.7,0);
    feature('M-48 41 Q-28 7 -4 17 M-43 54 Q-38 38 -12 30 M-23 43 Q-4 39 9 20 M21 16 Q39 20 44 37 M26 29 Q41 43 41 50 M8 10 Q1 0 -9 5',copper,8.3,6.3);
    feature('M-34 63 C-53 59 -52 88 -34 86 C-30 100 -13 109 7 109 C29 109 49 96 46 76 L45 63 M-43 73 Q-40 69 -36 77',cream,10.5,4.85,.04);
    // Brows, round frames, bridge, eye highlights, blush and open smile.
    feature('M-20 55 Q-12 50 -4 54 M20 54 Q27 49 34 54',honey,9,4.5,.085);
    feature('M-36 64 L-27 67 M-27 65 Q-27 58 -10 58 Q6 57 6 65 Q7 85 -9 85 Q-25 87 -27 65 Z M6 66 Q10 63 13 66 M13 64 Q13 58 26 58 Q41 58 40 66 Q40 84 26 84 Q13 84 13 64 Z M40 65 L45 64',glass,10,4.4,.105);
    feature('M-23 67 L-19 62 M16 67 L20 62',cream,7.6,3.5,.19);
    feature('M-17 73 Q-11 62 -5 72 M20 71 Q26 62 32 72',cream,11,3.9,.12);
    feature('M9 78 L11 80 L9 81',honey,8,4,.15);
    feature('M-23 86 L-25 90 M-18 87 L-20 91 M-13 88 L-15 92 M28 87 L26 91 M33 86 L31 90 M38 85 L36 89',rose,9.6,4.2,.18);
    feature('M-2 91 Q9 94 21 90 Q17 101 10 101 Q2 101 -2 91 Z',honey,9.3,4.1,.165);
    feature('M4 97 Q10 95 16 97',rose,8,4,.18);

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
  window.PortraitFirework=class PortraitFirework{
    static prepare(){if(!design)design=buildShell()}
    constructor(x,y,t,paint,water){
      PortraitFirework.prepare();
      this.x=x;this.y=y;this.age=t;
      this.gold=paint(honey);this.white=paint(cream);this.reflection=water(this.gold);
      this.stars=design.map(p=>{
        const launch=p.group?320:790,phase=rand(0,tau);
        return {...p,dot:paint(p.ink).dot,ox:p.group?884+132*(p.group-1):x,oy:p.group?252:y,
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
