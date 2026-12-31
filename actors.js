/* Original chibi runners. Dimensions are in 240-unit character space.
 * A full stride is 2π radians. Positive x is the right-facing direction. */
(() => {
  'use strict';
  const {sin, cos, PI, hypot, atan2, sqrt} = Math, tau = 2 * PI;
  const cache = new Map();
  function shape(d) {
    let p = cache.get(d);
    if (!p) cache.set(d, p = new Path2D(d));
    return p;
  }

  // The shoes roll over the toes, fold back and swing forward before landing again.
  const steps = [[24,226,-.14],[7,226,0],[-11,226,0],[-29,219,.38],
                 [-45,198,1.06],[-31,193,.97],[-3,205,.68],[20,218,.08]];
  function foot(a,k) {
    const u = ((a / tau) % 1 + 1) % 1 * steps.length;
    const i = Math.floor(u), f = u-i;
    const p=steps[(i+7)%8][k], q=steps[i%8][k], r=steps[(i+1)%8][k], s=steps[(i+2)%8][k];
    return q + f*.5*((r-p)+f*(2*p-5*q+4*r-s+f*(3*q-3*r+s-p)));
  }

  window.drawActor = function(c, who, x, feetY, height, facing=1, action='idle', t=0, phase=0) {
    if (!(height>0)) return;
    const girl=who==='girl', run=action==='run', cast=action==='cast',
          cheer=action==='cheer', portrait=action==='portrait';
    const breath=sin(t*3.45), air=sin(t*5.3), b=sin(phase*2), step=cos(phase);
    const ink='#271932', hair='#241931', lining=girl?'#742f50':'#161730';
    const hot='#fff1ae', skin='#ffcfab';
    const top=girl?'#ffb39e':'#52608c', mid=girl?'#dd6c81':'#2e3966', low=girl?'#a43964':'#1b2144';
    const warm=girl?'#fff9e7':'#ffdf76', wool=girl?'#ffdfbd':'#ffac31', shade=girl?'#d18e86':'#c65824';
    const place=(x,y,r=0,sx=1,sy=sx)=>{c.save();c.translate(x,y);if(r)c.rotate(r);if(sx!==1||sy!==1)c.scale(sx,sy)};
    const end=()=>c.restore();
    const stroke=(p,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.stroke(p)};
    const P=(d,col,outline=null,w=2.7)=>{
      const p=shape(d);
      if(col){c.fillStyle=col;c.fill(p)}
      if(outline)stroke(p,outline,w);
    };
    const L=(d,col,w=1.6)=>stroke(shape(d),col,w);
    const O=(x,y,rx,ry,col,line=null,w=2)=>{
      c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
      if(col){c.fillStyle=col;c.fill()}
      if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
    };
    const G=(x1,y1,x2,y2,...colors)=>{
      const g=c.createLinearGradient(x1,y1,x2,y2);
      colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
      return g;
    };

    const lift=cheer?4+5*Math.sin(6*t):0;
    const hip=run?173-4*cos(phase*2+1):cast?176:174-lift;
    const pitch=run?.168+.014*b:cast?-.042:cheer?sin(5*t)*.036:breath*.013;
    const headTilt=cast?-.29:cheer?-.08+.058*air:run?-.105-b*.032:portrait?-.067:.02*breath;
    const bob=run?b*1.35:cast?1:cheer?-1:breath*1.05;
    c.save();
    c.lineJoin='round'; c.lineCap='round';
    c.translate(x,feetY); c.scale((facing<0?-1:1)*height/240,height/240); c.translate(0,-240);

    function leg(far){
      const side=far?1:-1, a=phase+(far?PI:0);
      const hx=side*(run?7:12);
      const fx=run?foot(a,0)+side*3:side*(cast?22:cheer?21:16);
      const fy=run?foot(a,1):226-lift;
      const dx=fx-hx, dy=fy-hip, d=hypot(dx,dy);
      const bend=run?sqrt(Math.max(0,31.7*31.7-d*d*.25)):3;
      const kx=(hx+fx)*.5+dy*bend/d, ky=(hip+fy)*.5-dx*bend/d;
      c.beginPath();c.moveTo(hx,hip);c.lineTo(kx,ky);c.lineTo(fx,fy+1);
      c.strokeStyle=ink;c.lineWidth=girl?19:24;c.stroke();
      c.strokeStyle=far?'#25203c':girl?'#49334d':'#333150';c.lineWidth=girl?14:19;c.stroke();
      const len=hypot(fx-kx,fy-ky);
      place(kx,ky,atan2(kx-fx,fy-ky),1,Math.max(.6,len/30));
      if(!far){
        P('M5 -6Q10 -3 8 10L6 27L3 26L5 5L-3 1L4 1Z',girl?'#8f5664':'#484773');
        L('M6 -4L7 4L6 20','#ffd484',1.55);
        if(!girl)L('M-9 19L-5 17M-9 2L0 5','#211e37');
      }
      end();
      place(fx,fy,run?foot(a,2):0,!run&&!far?-.95:1,1);
      if(girl){
        P('M-10 -13L8 -13L9 -1C20 -1 22 5 19 10Q6 14 -11 10Z',far?'#a86b68':'#f2ba83',ink,2.5);
        P('M-11 -17Q-5 -14 10 -16L10 -9Q0 -6 -11 -9Z',far?'#d59984':'#fff1ce',ink,1.9);
        P('M-10 -8L-4 -8L-5 4Q5 7 12 4L18 7L-9 9Z','#b27469');
        L('M5 -7L10 -6M5 -3L11 -2','#fff1d6',2);
        L('M-10 10L19 10','#56334b',5);
        L('M-9 9L17 9','#ffc98b',2);
      }else{
        P('M-10 -7Q-2 -4 6 -8L12 -1Q24 0 23 8Q17 14 -11 11Z',far?'#9e8b95':'#fff3dc',ink,2.7);
        P('M-10 -6L-2 -5L3 1L12 1L7 6L-10 6Z','#3d4262');
        L('M-8 2L-3 3L2 0','#f8b957',2.5);
        L('M-9 7Q8 9 21 6','#614356',1.6);
        L('M5 -5L9 -5M7 -2L12 -2','#d98858',2);
      }
      if(!far) L('M11 0Q17 0 19 4',hot,1.7);
      end();
    }

    function sleeve(ax,ay,bx,by,far,tip){
      const len=hypot(bx-ax,by-ay);
      place(ax,ay,atan2(ax-bx,by-ay),girl?.89:1,len/28);
      P('M-12 0Q-11 -11 0 -11Q13 -11 13 1L11 26Q9 35 0 35Q-12 35 -12 27Z',
        far?low:G(-12,2,13,0,low,mid,top),ink,2.4);
      if(tip){
        P('M-11 20Q0 24 11 20L11 27Q0 31 -11 28Z',far?lining:low,ink,1.6);
        L('M-7 23L-6 27M-2 24L-1 28M3 24L4 28M8 23L9 27',mid,1.28);
      }
      if(!girl)L('M-11 10Q-2 14 11 9',lining,1.5);
      if(!far)L('M-5 -8Q11 -12 12 0L11 8',hot,1.7);
      end();
    }
    function arm(far){
      let sx=far?23:-23, sy=132+bob, ex,ey,wx,wy;
      let angle=0;
      if(run){
        const u=(far?step:-step);
        const swing=1.12*u-.12;
        ex=sx+Math.sin(swing)*29;
        ey=sy+Math.cos(swing)*29;
        angle=swing+1.05;
        wx=ex+Math.sin(angle)*27;
        wy=ey+Math.cos(angle)*27;
      }else if(cheer || cast&&far){
        const z=far?1:-1;
        ex=sx+z*31;ey=sy-11;
        wx=ex+z*(cast?20:14+air*5);wy=ey-(cast?24:30);
        angle=z*2.7;
      }else if(cast){
        ex=sx-24;ey=sy+18;wx=ex-16;wy=ey+18;angle=-.45;
      }else{
        ex=sx+(far?9:-9);ey=sy+24;
        wx=ex+(far?1.5:-1.5)*breath;wy=ey+20;angle=far?.1:-.1;
      }
      sleeve(sx,sy,ex,ey,far,false);
      sleeve(ex,ey,wx,wy,far,true);
      place(wx,wy,-angle);
      const glove=girl?'#b64868':'#ed8535';
      P('M-8 0Q-12 13 -6 16Q1 21 9 15Q13 11 9 4L7 0Z',glove,ink,2.3);
      P('M-7 1Q-6 11 -12 8Q-16 4 -11 1L-7 0',glove,ink,1.8);
      L('M6 4Q12 13 2 15','#ffc98c',1.9);
      end();
    }

    function trailingScarf(){
      place(-19,115,run?sin(phase*2)*.06:cast?.12:cheer?-.56+.15*air:-.97+.06*air);
      P('M9 -6Q-8 -12 -25 -2C-41 7 -53 -5 -71 2L-68 20Q-52 14 -40 20Q-20 28 9 8Z',
        G(-12,1,-71,2,shade,wool,warm),ink,2.4);
      L('M-31 10Q-46 6 -67 10M-34 14Q-47 10 -66 14',shade,1.2);
      L('M-2 -5C-23 -11 -24 5 -48 2L-67 3',hot,2);
      for(let n=0;n<5;n++){
        place(-69,3+n*3.8);
        L('M0 0L-7 1',ink,3.3);L('M0 0L-7 1',wool,1.9);end();
      }
      end();
    }

    function coat(){
      if(girl){
        P('M-16 115Q-39 117 -31 146L-37 167L-46 193Q-18 206 41 196L34 165L28 142Q39 118 13 114Z',
          G(-42,152,38,152,low,mid,'#f38691',top),ink);
        P('M-26 148L-16 154L-34 195L-42 192Z M-6 161L-8 198L-17 197Z M24 170L31 195L26 195Z',low);
        L('M13 134L15 158L21 197M-41 188Q-9 202 38 190',lining,1.8);
        P('M-31 147Q-7 152 30 147L32 155Q-3 160 -33 155Z',mid,lining,2);
        P('M-28 150Q-42 139 -45 148Q-47 160 -31 154Q-27 161 -20 154Q-13 144 -28 150ZM-34 154L-43 176L-35 174L-29 157L-23 174L-18 170L-25 155Z',top,lining,2);
        O(-30,153,4,4,mid,lining,1.7);
        for(let n=0;n<3;n++)O(10+2*n,140+n*17,2.75,2.75,'#ffebad',lining,1.3);
        L('M34 168L39 193L27 196M-36 174L-44 192',hot,2.4);
      }else{
        P('M-28 184Q0 193 34 184L32 171H-29Z',low,ink);
        P('M-25 119Q0 106 28 119Q38 126 34 145Q38 154 35 165Q38 173 35 181Q1 190 -34 182Q-39 176 -35 166Q-38 153 -34 145Q-39 128 -25 119Z',
          G(-36,150,35,150,low,mid,'#414d79',top),ink);
        P('M-34 162Q-11 168 34 162L35 166Q-5 174 -35 166Z M-34 141L21 144L33 141L34 145Q-10 152 -33 145Z',low);
        L('M-34 145Q8 151 34 144M-35 166Q-8 172 34 165M-33 181Q-5 189 35 180',lining,2);
        L('M9 125L13 183',lining,4);
        L('M9 126L13 182','#b6b7d6',1.5);
        L('M-14 155L-20 169M26 154L31 165',lining,4.5);
        P('M-20 133L-12 133L-11 142L-20 142Z','#eee0c6',lining,1.1);
        L('M-16 135V140M-18 137H-14','#cc7546',1.5);
        L('M27 120Q38 126 34 144M34 149L35 160M35 171L35 179L22 182',hot,2.2);
      }
    }
    function collar(){
      place(0,bob);
      P('M-34 106Q-32 96 -12 98L21 102Q37 102 36 114Q42 122 33 129Q9 138 -25 128Q-41 125 -35 116Q-39 111 -34 106Z',
        G(-14,105,1,133,shade,wool,warm),ink,2.9);
      P('M-35 113Q-8 122 17 111Q25 108 34 109Q29 111 19 115Q-9 129 -35 117Z',shade);
      L('M-31 118Q-12 128 11 122Q29 117 35 119',warm,2.3);
      L('M-28 105Q-10 111 20 104Q35 102 35 112M36 119Q39 125 26 129',hot,2.6);
      end();
    }

    function ponytail(){
      place(-43,39,run?.97+.093*b:cheer?.44+air*.175:cast?.43:.18+.054*air);
      P('M5 1C-19 -11 -33 2 -28 28C-24 47 -30 54 -36 70Q-40 89 -23 96L-23 87Q-6 87 -5 62L-2 68C7 58 4 42 -4 31Q-13 12 7 18Z',
        G(-35,44,-5,41,'#9c4d3e','#532638',hair),ink,3.4);
      P('M-8 2Q-26 -2 -26 21L-23 18L-22 26L-16 20L-14 25Q-16 5 -8 2M-23 43C-22 59 -42 71 -30 86Q-33 73 -20 65L-22 65L-16 55Z','#844046');
      L('M-4 -2Q-31 -2 -27 27M-35 68Q-42 86 -25 94',hot,2.4);
      L('M-11 18C-12 40 -2 57 -19 76M-17 32Q-14 37 -18 49','#be6354',1.6);
      end();
    }
    function flower(){
      place(-43,37,.25);
      L('M-2 3Q-5 13 -1 20M1 5Q5 14 9 16','#f7b866',2.4);
      O(-1,20,2.5,3,'#ffcad3');O(9,16,2.5,3,'#ffcad3');
      for(let i=0;i<5;i++){
        c.rotate(tau/5);
        P('M0 1C-13 -5 -6 -17 0 -12C6 -17 13 -5 0 1Z',
          i===0||i===2?'#ffe9df':'#fda9b1','#af4962',1.5);
        L('M0 0V-7','#e8758c',1.2);
      }
      O(0,0,4.6,4.6,'#ffcb57','#ba6742',1.6);
      O(-1,-1,1.7,1.7,'#fffbe5');
      end();
    }
    function eye(cx,cy,far,blink){
      place(cx,cy,0,far?.84:1,girl?1:.88);
      if(blink || cheer){
        L('M-9 0Q-1 -9 8 -1',ink,3.6);
        end();return;
      }
      P('M-10 -3Q-5 -14 5 -10Q11 -6 10 3Q4 13 -6 9Q-11 6 -10 -3Z','#fffdf9');
      O(1.1,-.25,7.9,10.8,G(0,-8,0,11,'#190e27','#58243d','#c46438','#fcbb59'),ink,1.5);
      O(1.2,-2,4.1,7,'#251125');
      L('M-10 2C-11 -12 6 -16 10 -6',ink,girl?3.7:3.1);
      if(girl)P('M-7 -5L-15 -10L-9 -1L-6 0L-1 -6Z',ink);
      O(-2,-6,3.35,3.35,'#fff');
      O(5,4,1.9,1.9,'#fff4db');
      O(-2,7,1.1,1.05,'#ffe3a8');
      end();
    }
    function hairFront(){
      if(girl){
        P('M-46 75C-67 34 -39 4 -5 5C33 2 55 24 50 63Q29 49 30 31Q28 43 37 55Q23 53 15 36Q14 45 19 53Q5 53 -3 33Q-7 43 -2 54Q-13 51 -16 42Q-24 51 -25 67L-31 58L-28 87L-35 80Q-36 69 -46 75Z',
          G(-9,3,0,65,'#8a4443','#53233a','#34172d',hair),ink,2.8);
        P('M-44 21Q-21 1 8 12L-5 15L5 17L-19 20L-14 16L-35 26L-32 20L-40 27Z M16 14Q34 17 42 35L32 26L36 33L26 28Z','#ad5b54');
        L('M-35 35Q-29 17 -9 13M-24 54Q-28 40 -16 31M-8 27Q-8 43 -1 48M7 21Q7 35 16 45M24 23Q24 30 29 41','#914149',1.5);
        L('M-45 26C-31 1 8 1 28 13Q43 20 49 42',hot,2.2);
        L('M-7 9Q-1 8 12 11M32 20Q39 24 41 29','#fff5d0',1.55);
        P('M-30 47Q-35 73 -25 97Q-23 89 -25 79Q-28 73 -26 61Z','#422036',hair,1.7);
        flower();
      }else{
        P('M-44 78Q-56 69 -51 48Q-56 52 -58 46Q-52 40 -48 27Q-54 31 -57 27Q-49 26 -40 17Q-18 -3 8 10Q15 -2 37 9L28 11Q49 15 51 35L57 32Q57 51 43 56Q49 62 42 66Q21 49 18 29Q13 49 -9 53L-4 46Q-13 53 -24 54L-20 47Q-30 50 -33 71L-36 63Z',
          G(-4,9,2,73,'#75413e','#402039','#2e1c31','#211629'),ink,3);
        P('M-36 17Q-14 4 3 18Q-17 13 -30 25L-28 20L-45 34L-40 25L-49 30Z M16 16C29 12 47 24 48 41L41 32L42 40L34 30L36 38Q30 22 16 16Z','#925044');
        P('M-35 27L-31 24L-33 32L-25 26L-28 33L-21 30L-28 38L-31 35L-39 41Z M-15 22L-5 22L-16 25Z M21 26L31 34L27 34L33 44Q22 37 21 26Z','#6c3941');
        L('M-51 43Q-53 36 -36 20Q-23 5 -3 12M12 10Q27 4 35 9M33 14Q49 19 50 36M56 34Q54 46 44 49',hot,2.25);
        L('M-17 15Q-8 13 -2 17M18 17Q31 19 35 24','#e4935d',1.7);
        L('M-43 53C-29 52 -28 37 -11 35M-34 47Q-24 46 -13 37M-12 47Q10 36 13 22M27 20Q48 30 41 49M-39 57L-38 67','#9a534b',1.42);
        L('M-19 51Q-28 53 -30 60M44 50Q48 61 40 67',hair,1.8);
        L('M8 11Q2 0 -9 5',ink,2.85);
        L('M8 11Q2 1 -9 5','#ffc774',1.35);
      }
    }

    function head(){
      place(portrait?-2:0,108+bob,headTilt);
      c.translate(0,-108);
      if(girl)ponytail();
      P('M-43 87Q-59 69 -51 41Q-46 11 -8 9Q45 4 48 62L46 74L44 84L39 80Q22 111 -17 105L-23 100L-30 103L-29 96L-40 93L-38 87L-47 93Z',
        G(-50,65,9,54,'#75413f',hair,ink),ink,3);
      L('M-45 85Q-55 70 -51 51','#ffbe78',2);
      P('M-35 64C-36 29 -4 18 28 32Q47 41 46 68L47 76C51 96 29 109 8 109C-12 110 -31 99 -34 86C-51 88 -54 64 -35 64Z',
        G(-34,61,36,87,'#e88e79','#ffba94',skin,'#ffdfbc'),ink,2.8);
      P('M-30 63Q-26 81 -18 89Q-20 79 -18 56Q7 54 13 42Q27 59 44 64L35 29L-26 31Z','#ee947955');
      P('M-26 93Q2 113 35 99Q13 116 -13 103Z','#f5987a77');
      L('M-43 74Q-39 68 -34 76Q-37 76 -38 80','#bc5861',2);
      L('M46 66L47 81Q45 99 19 106',hot,2);
      place(portrait?-3:run?4:0,0);
      O(-16,87,9.2,4.2,'#f777737f');O(36,85,6.45,3.55,'#f777737f');
      L('M-20 86L-22 89M-15 86L-17 89M-10 86L-12 89M37 84L35 87','#ec7979',1.4);
      const blink=!portrait&&((t+(girl?1.4:.3))%3.65)<.108;
      const left=girl?-8:-7, right=girl?29:28;
      L('M-17 57Q-11 51 -2 55M23 54Q29 50 35 55','#522035',girl?2.2:3.1);
      eye(left,72,false,blink);eye(right,71,true,blink);
      if(!girl){
        const rim='#4b2930';
        const frames='M-24 65Q-24 58 -7 58Q9 57 9 65Q10 85 -6 85Q-22 87 -24 65ZM16 64Q16 58 29 58Q43 58 42 66Q42 84 29 84Q16 84 16 64Z';
        L('M-39 64L-24 67M8 66Q12 63 17 66',rim,3.9);
        P(frames,'#d6f8ff14',rim,3.8);
        L(frames,'#f8c979',1.42);
        L('M-23 64Q-22 58 -11 59M19 60Q25 57 35 59M-36 64L-25 66','#ffeac3',1.65);
        L('M-20 69L-17 64M19 69L22 63','#ffffffbc',1.6);
      }
      L('M13 82L15 84L13 85','#cd736a',1.45);
      if(cast||cheer||run||portrait){
        P('M3 91Q12 94 23 90Q20 103 12 101Q5 100 3 91Z','#97334a','#682334',1.7);
        P('M7 97Q14 94 19 97Q13 104 7 97Z','#ff9290');
        P('M5 92Q12 94 21 91L19 94Q12 96 7 94Z','#fff9e6');
      }else L('M5 92Q13 99 22 91','#82354b',2.3);
      end();
      hairFront();
      end();
    }
    leg(true);leg(false);
    c.translate(0,hip);c.rotate(pitch);c.translate(0,-174);
    trailingScarf();
    arm(true);
    coat();
    if(!cheer)arm(false);
    collar();
    head();
    if(cheer)arm(false);
    c.restore();
  };
})();
