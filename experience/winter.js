export function winter(stage,reduced){
  let last=-1;
  const cover=document.querySelector('.cover');
  cover.querySelector('.edition').textContent='冰 湖 夜 曲';
  cover.querySelector('h1').innerHTML='<span>Christmas</span> <em>Memories</em>';
  const sky=document.createElement('canvas');
  sky.className='weather';sky.setAttribute('aria-hidden','true');stage.before(sky);
  const ctx=sky.getContext('2d');
  const flurries=Array.from({length:270},()=>[Math.random(),Math.random(),Math.random()**2]);
  const shows=[];
  function fire(x,y,t,scale=1){
    if(reduced)return;
    shows.push({x,y,t,stars:Array.from({length:100},(_,j)=>{
      const a=j*2.39996,r=scale*(.32+.68*Math.random()**.55)*Math.min(innerHeight*.2,innerWidth*.32);
      return [Math.sin(a)*r,Math.cos(a)*r,Math.random()];
    })});
    if(shows.length>5)shows.shift();
  }
  function draw(t,blend,dim,rotation,low){
    const w=innerWidth,h=innerHeight;
    if(sky.width!==w||sky.height!==h){sky.width=w;sky.height=h}
    ctx.clearRect(0,0,w,h);
    if(reduced)t=0;
    const lift=(1-blend)*(1-dim);
    // Independent veils of moonlight reflect the motion of the upper sky.
    if(lift>.004){
      const mist=ctx.createLinearGradient(0,h*.50,0,h*.89);
      mist.addColorStop(0,'#669fd000');mist.addColorStop(.78,'#8bbde624');mist.addColorStop(1,'#8bbde600');
      ctx.fillStyle=mist;ctx.globalAlpha=lift;ctx.fillRect(0,h*.50,w,h*.39);
      const wave=ctx.createLinearGradient(0,0,0,h*.5);
      wave.addColorStop(0,'#6699ff00');wave.addColorStop(.42,'#7be6df');wave.addColorStop(1,'#4570bf00');
      ctx.fillStyle=wave;
      for(let i=0;i<12;i++){
        ctx.globalAlpha=lift*(.008-i*.00045);ctx.beginPath();ctx.moveTo(0,0);
        for(let x=0;x<=w+18;x+=18){
          const a=x/w*5.5+t*.105+.1*rotation+i*.095;
          ctx.lineTo(x,h*(.24+.085*Math.sin(a)+.033*Math.cos(a*2.4)+.006*i));
        }
        ctx.lineTo(w,0);ctx.fill();
      }
    }
    const fade=Math.round((1-.965*blend)*(1-.94*dim)*200)/200;
    if(fade!==last){document.body.style.setProperty('--lake',fade);last=fade;}
    if(!reduced)sky.style.setProperty('--drift',(Math.sin(rotation*.72)*.47).toFixed(2)+'%');
    ctx.fillStyle='#eff9ff';
    for(let index=0;index<(low?100:185);index++){
      const [x,y,z]=flurries[index];
      ctx.globalAlpha=lift*(.16+.46*z)*(.78+.22*Math.sin(x*80+t));
      ctx.beginPath();ctx.arc((x*w+t*(4+z*6)+Math.sin(t*.7+12*y)*14)%(w+30)-15,(y*h+t*(9+z*38))%(h+10)-5,.45+z**4*2,0,Math.PI*2);ctx.fill();
    }
    ctx.globalCompositeOperation='lighter';
    for(let i=shows.length-1;i>=0;i--){
      const {x,y,t:start,stars}=shows[i],age=t-start;
      if(age>2.55||lift<.84){shows.splice(i,1);continue}
      if(age<0)continue;
      const size=1-Math.exp(-age*2.4),tail=1-Math.exp(-Math.max(0,age-.14)*2.4);
      for(const [dx,dy,k] of stars){
        const fade=Math.max(0,1-age/(1.35+1.2*k));
        ctx.globalAlpha=fade*lift;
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
