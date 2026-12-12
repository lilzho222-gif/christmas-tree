export function winter(stage,reduced){
  const cover=document.querySelector('.cover');
  cover.querySelector('.edition').textContent='DECEMBER  ·  25';
  cover.querySelector('h1').innerHTML=`<svg aria-label="Merry" viewBox="0 0 271 100" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.7">
  <path d="M8 59C-4 21 82 -2 63 27C48 52 11 84 16 68S54 40 90 13C76 39 50 70 56 70C63 71 105 17 129 7C107 31 65 93 97 68L118 50M110 57C126 56 135 37 123 42C109 48 98 76 124 62L148 39C133 61 128 75 140 56Q157 34 158 44Q158 51 174 39C163 55 153 75 168 54Q182 35 184 42Q185 52 202 39C179 72 199 67 220 41C204 71 184 99 172 94C152 84 233 58 263 31"/>
  <path stroke-width="1.1" d="M3 81Q54 67 154 75M14 80Q77 70 160 76M61 28L20 68M89 16L55 67M126 10Q91 52 88 68"/></svg><span>Christmas</span>`;
  cover.querySelector('.tree-copy').textContent='轻触夜空放烟花，拖动旋转圣诞树';
  if(reduced)cover.querySelector('.tree-copy').textContent='拖动旋转圣诞树，添加属于你的照片';
  const sky=document.createElement('canvas');
  sky.className='weather';sky.setAttribute('aria-hidden','true');stage.before(sky);
  const ctx=sky.getContext('2d');
  const flurries=Array.from({length:270},()=>[Math.random(),Math.random(),Math.random()**2]);
  const shows=[];
  function fire(x,y,t){
    if(reduced)return;
    shows.push({x,y,t,stars:Array.from({length:100},(_,j)=>{
      const a=j*2.39996,r=(.32+.68*Math.random()**.55)*Math.min(innerHeight*.2,innerWidth*.32);
      return [Math.sin(a)*r,Math.cos(a)*r,Math.random()];
    })});
    if(shows.length>5)shows.shift();
  }
  function draw(t,blend,dim){
    const w=innerWidth,h=innerHeight;
    if(sky.width!==w||sky.height!==h){sky.width=w;sky.height=h}
    ctx.clearRect(0,0,w,h);
    if(reduced)t=0;
    ctx.fillStyle='#eff9ff';
    for(const [x,y,z] of flurries){
      ctx.globalAlpha=(1-dim)*(.18+.58*z)*(.78+.22*Math.sin(x*80+t));
      ctx.beginPath();ctx.arc((x*w+t*(4+z*6)+Math.sin(t*.7+12*y)*14)%(w+30)-15,(y*h+t*(9+z*38))%(h+10)-5,.45+z**4*2,0,Math.PI*2);ctx.fill();
    }
    ctx.globalCompositeOperation='lighter';
    for(let i=shows.length-1;i>=0;i--){
      const {x,y,t:start,stars}=shows[i],age=t-start;
      if(age>2.55){shows.splice(i,1);continue}
      if(age<0)continue;
      const size=1-Math.exp(-age*2.4),tail=1-Math.exp(-Math.max(0,age-.14)*2.4);
      for(const [dx,dy,k] of stars){
        const fade=Math.max(0,1-age/(1.35+1.2*k));
        ctx.globalAlpha=fade*(1-dim);
        ctx.strokeStyle=k>.48?'#ffd37e':'#ccedff';
        ctx.lineWidth=1.5*k+.5;
        ctx.beginPath();ctx.moveTo(x+dx*tail,y+dy*tail+19*(age-.14)**2);ctx.lineTo(x+dx*size,y+dy*size+19*age*age);ctx.stroke();
        ctx.fillRect(x+dx*size,y+dy*size+19*age*age,2,2);
      }
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  return {draw,fire};
}
