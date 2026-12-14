import {tone} from './studio.js';
import {mountGift} from './gift.js';
import {winter} from './winter.js';
import * as THREE from '../vendor/three/core/three.module.js';
import {createArt} from './art.js';
import {createPhotos} from './photos.js';
import {createScore} from './score.js';
import {createGesture} from './gesture.js';

const $=s=>document.querySelector(s);
const body=document.body,stage=$('#stage'),status=$('#status'),settings=$('#settings');
const params=new URLSearchParams(location.search);
let statusTimer;
function say(message){
  status.textContent=message;
  clearTimeout(statusTimer);
  statusTimer=setTimeout(()=>{status.textContent='';},4500);
}
function pressed(action,on){
  document.querySelectorAll('[data-action="'+action+'"]').forEach(el=>el.setAttribute('aria-pressed',String(on)));
}

function run(){
  stage.tabIndex=0;
  let low=params.get('quality')==='low'||((innerWidth<700||navigator.deviceMemory<=4) && params.get('quality')!=='high');
  const theme=['A','B','C'].includes(params.get('theme'))?params.get('theme'):'A';
  body.dataset.theme=theme;
  const renderer=new THREE.WebGLRenderer({canvas:stage,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(53,1,.1,100);
  camera.position.z=9;camera.updateMatrixWorld();
  let style={},art=createArt(THREE,scene,theme,low);
  const score=createScore(),variant=params.get('variant')==='A'?'A':'B';body.dataset.variant=variant;

  const motion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const weather=winter(stage,motion);
  const photos=createPhotos(THREE,scene,camera,{low,motion,variant});
  let form='tree',blend=0,transition=null,rotation=.35,targetRotation=.35,dim=0,pan=0;
  let elapsed=0,previous=performance.now(),frame=0,sequence=0,demo=false;
  let pointer=null,moved=false;
  body.dataset.edition='solstice';
  const gift=mountGift(THREE,scene,camera,say,()=>{cancelDemo();setForm('tree');},()=>score.cue('star'),motion,{photos,sync,galaxy:()=>setForm('galaxy'),apply:d=>{
    style={...d};art.dispose();art=createArt(THREE,scene,theme,low,style);
    body.dataset.structure=d.body;body.style.setProperty('--skyFilter',tone(d));
  }});
  const gesture=createGesture((state,msg)=>{pressed('gesture',state!=='off');say(msg);},(pose,hand)=>{if(gift.open)return;
    cancelDemo();
    if(pose==='focus'){
      if(photos.selected>=0)photos.next(1);
      else if(form==='tree'&&!transition&&gift.pick((1-hand[8].x)*innerWidth,hand[8].y*innerHeight))return;
      else if(!photos.pick({x:1-2*hand[8].x,y:1-2*hand[8].y}) && photos.count)photos.focus(photos.active);
    }else setForm(pose);
    sync();
  },delta=>{if(gift.open)return;cancelDemo();targetRotation+=delta;});
  function sync(){
    const mode=photos.selected>=0?'focus':form;
    body.dataset.mode=mode;
    const tag=document.querySelector('#originLabel')||document.body.appendChild(document.createElement('small'));
    tag.id='originLabel';tag.textContent=photos.currentGift?'云端赠照':photos.demoOnly?'演示照片':'本机照片';
    $('.tree-copy').textContent=photos.count?'光环看照片 · 星芒拆礼物':motion?'拖动旋转  ·  添加照片':'轻触夜空放烟花  ·  拖动旋转';
    $('.upload').lastChild.textContent=photos.count&&!photos.demoOnly?'添加照片 · '+photos.count+'/9':'添加照片';
    pressed('tree',mode==='tree');pressed('galaxy',mode==='galaxy');pressed('quality',low);
    $('.galaxy-copy').textContent=photos.count?'左右滑动切换 · 轻点看清回忆':'添加照片，在星河中浏览回忆。';
    $('.play-label').textContent=demo?'停止演示':'播放演示';
  }
  function layout(){
    const w=innerWidth,h=innerHeight,portrait=w<=700 && h>w;
    camera.aspect=w/h;
    camera.fov=portrait?THREE.MathUtils.radToDeg(2*Math.atan(Math.max(5.25,2.12*h/w)/9)):53;
    camera.setViewOffset(w,h,-w*(portrait?0:.155)*(1-pan),-h*(portrait?(body.classList.contains('designing')?-.22:.032):-.018)*(1-pan),w,h);
    camera.updateProjectionMatrix();
  }
  let resolution=1,seconds=0,frames=0;
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1.25:1.7)*resolution);
    renderer.setSize(innerWidth,innerHeight,false);layout();
  }
  function setForm(next,duration=1.92){
    photos.back();form=next;
    const to=next==='tree'?0:1;
    if(Math.abs(blend-to)<.00001){transition=null;blend=to;body.classList.remove('travelling');sync();return;}
    transition={from:blend,to,start:elapsed,duration:motion?.22:duration};
    score.cue(next,duration);body.classList.add('travelling');
    sync();
  }
  let beats=[], lastPhoto=-1,openingUntil=0;
  function cancelDemo(){
    sequence++;demo=false;beats=[];body.classList.remove('show');
    pressed('demo',false);$('.play-label').textContent='播放演示';
  }
  async function startDemo(){
    if(demo){cancelDemo();return;}
    cancelDemo();const token=sequence;demo=true;settings.hidden=true;
    pressed('settings',false);pressed('demo',true);sync();
    if(!photos.count)await photos.addDemo();
    if(sequence!==token)return;
    body.classList.add('show');openingUntil=elapsed+4.42;
    const at=(delay,fn)=>beats.push({time:elapsed+delay,fn});
    photos.back();photos.shift(-photos.active);setForm('galaxy',1.28);
    at(1.53,()=>setForm('tree',3.05));
    at(5.72,()=>setForm('galaxy',2.28));
    at(9.55,()=>{if(photos.count)photos.focus(0);sync();});
    at(13.12,()=>{photos.back();sync();});
    at(14.48,()=>setForm('tree',2.84));
    at(17.85,()=>{weather.fire(innerWidth*.23,innerHeight*.24,elapsed);score.cue('fire');});
    at(18.29,()=>weather.fire(innerWidth*.82,innerHeight*.35,elapsed,.65));
    at(19.97,()=>{cancelDemo();sync();});
  }
  async function act(name){
    if(name!=='demo'&&name!=='music')cancelDemo();
    switch(name){
      case 'tree':case 'galaxy':setForm(name);break;
      case 'upload':$('#files').click();break;
      case 'music':{
        const before=score.active;
        pressed(name,score.toggle());
        if(!before&&!score.active)say('音频不可用，可继续欣赏画面');
        break;
      }
      case 'gesture':await gesture.toggle();break;
      case 'immerse':settings.hidden=true;pressed('settings',false);body.classList.toggle('immersive');pressed(name,body.classList.contains('immersive'));break;
      case 'settings':settings.hidden=!settings.hidden;pressed(name,!settings.hidden);break;
      case 'demo':await startDemo();break;
      case 'quality':low=!low;photos.setLow(low);art.dispose();art=createArt(THREE,scene,theme,low,style);resize();say(low?'已切换到低画质':'已切换到标准画质');break;
      case 'back':photos.back();break;
      case 'next':photos.next(1);break;
      case 'prev':photos.next(-1);break;
      case 'remove':if(photos.currentGift){await gift.forget(photos.currentGift);break}photos.remove();say('已移除当前照片');break;
      case 'clear':if(photos.count && confirm('清空本次浏览的照片？云端收藏不删除，下次同步会恢复。')){photos.clear();say('照片已清空');}break;
    }
    sync();
  }
  document.addEventListener('click',e=>{
    const btn=e.target.closest('[data-action]');
    if(btn){act(btn.dataset.action).catch(()=>say('操作未完成，请重试'));return;}
    if(!settings.hidden&&!settings.contains(e.target)){settings.hidden=true;pressed('settings',false);}
  });
  $('#files').addEventListener('change',async e=>{
    const files=Array.from(e.target.files);e.target.value='';
    cancelDemo();if(photos.demoOnly)photos.clear();
    try{const result=await photos.add(files);say('已添加 '+result.added+' 张照片'+(result.overflow?'，最多 9 张':'')+(result.failed?'，'+result.failed+' 张无法读取':''));}catch{say('部分照片无法读取，请选择常见图片格式');}sync();stage.focus({preventScroll:true});
  });
  stage.addEventListener('pointerdown',e=>{if(demo){cancelDemo();return;}pointer={id:e.pointerId,start:e.clientX,x:e.clientX,y:e.clientY};moved=false;stage.setPointerCapture(e.pointerId);});
  stage.addEventListener('pointermove',e=>{
    if(!pointer){stage.style.cursor=photos.hover({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2})?'pointer':'grab';return;}
    if(pointer.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(!moved && Math.hypot(dx,dy)<4)return;
    moved=true;targetRotation+=dx*.007;pointer.x=e.clientX;pointer.y=e.clientY;
  });
  stage.addEventListener('pointerleave',()=>{photos.hover(null);stage.style.cursor='grab';});
  stage.addEventListener('wheel',event=>{
    event.preventDefault();
    cancelDemo();
    targetRotation+=Math.sign(event.deltaY)*.15;
  },{passive:false});
  stage.addEventListener('pointercancel',()=>pointer=null);
  stage.addEventListener('lostpointercapture',()=>pointer=null);
  stage.addEventListener('pointerup',e=>{
    if(pointer?.id!==e.pointerId)return;const swipe=pointer.start-e.clientX;pointer=null;
    if(moved&&Math.abs(swipe)>48&&photos.count){if(photos.selected>=0)photos.next(Math.sign(swipe));else if(form==='galaxy')photos.shift(Math.sign(swipe));sync();}
    if(!moved){
      if(photos.selected>=0)photos.back();
      else if(form==='tree'&&!transition&&gift.pick(e.clientX,e.clientY))return;
      else if(!photos.pick({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2}) ) {if(body.classList.contains('immersive'))act('immerse');else if(form==='tree'&&!transition&&!motion){weather.fire(e.clientX,e.clientY,elapsed);score.cue('fire');}}
      sync();
    }
  });
  document.addEventListener('keydown',e=>{
    if(gift.open)return;
    if(e.key==='Escape'&&demo){cancelDemo();return;}
    if(e.key==='Escape'){if(body.classList.contains('immersive'))act('immerse');else if(!settings.hidden)act('settings');else act('back');return;}
    if(e.target.matches('input,a')||e.repeat)return;
    if(demo&&[' ','Enter'].includes(e.key)){e.preventDefault();cancelDemo();return;}
    if(e.target.matches('button') && ['Enter',' '].includes(e.key))return;
    if(e.key==='Enter' && photos.count){e.preventDefault();cancelDemo();if(photos.selected>=0)photos.back();else photos.focus(photos.active);sync();}
    if(e.key===' '){e.preventDefault();act(form==='tree'?'galaxy':'tree');}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){cancelDemo();const d=e.key==='ArrowRight'?1:-1;if(photos.selected>=0)act(d>0?'next':'prev');else if(form==='galaxy'&&photos.count)photos.shift(d);else targetRotation+=.3*d;}
    if(e.key.toLowerCase()==='i')act('immerse');
  });
  function loop(now){
    const dt=Math.max(0,Math.min(.1,(now-previous)/1000));previous=now;elapsed+=dt;
    if(!document.hidden&&elapsed>2&&!params.has('quality')){
      seconds+=dt;frames++;
      if(seconds>=2.5){
        const fps=frames/seconds,goal=low?30:60;
        const next=fps<goal*.84?Math.max(.7,resolution-.1):fps>goal*.97?Math.min(1,resolution+.05):resolution;
        seconds=frames=0;
        if(next!==resolution){resolution=next;resize()}
      }
    }
    while(beats.length&&elapsed>=beats[0].time)beats.shift().fn();
    if(transition){
      const v=Math.min(1,(elapsed-transition.start)/transition.duration);
      blend=THREE.MathUtils.lerp(transition.from,transition.to,v*v*(3-2*v));
      if(!transition.to&&!transition.chime&&blend<.08){
        transition.chime=true;score.cue('star');
      }
      if(v>=1){transition=null;body.classList.remove('travelling');}
    }
    const selected=photos.selected>=0;
    if(lastPhoto!==photos.selected){if(selected)score.cue('focus');lastPhoto=photos.selected;}
    const gain=motion?1:1-Math.exp(-dt*5.5);
    dim+=((selected?1:0)-dim)*gain;
    const dest=selected||demo||body.classList.contains('immersive')?1:blend;
    pan+=(dest-pan)*gain;
    const glide=motion?0:Math.sin(Math.PI*blend);
    const dolly=(body.classList.contains('designing')&&innerWidth<701?14:9)+(motion?0:.72*glide+.41*blend-.48*dim+.52*Math.exp(-elapsed*1.25));
    camera.position.z+=(dolly-camera.position.z)*(1-Math.exp(-dt*3.4));
    layout();
    if(!motion && !selected && !pointer && !gift.open)targetRotation+=dt*(demo?.13:.048);
    rotation+=(targetRotation-rotation)*gain;
    const time=motion?0:elapsed;
    const prelude=demo&&elapsed<openingUntil;
    art.update(time,blend,rotation,dim,!prelude&&photos.count>0);
    photos.update(time,blend,rotation,dt,prelude);
    weather.draw(time,blend,dim,rotation,low);
    gift.draw(time,rotation,blend,dim);renderer.render(scene,camera);
    frame=requestAnimationFrame(loop);
  }
  let lost=false;
  function suspend(){
    cancelAnimationFrame(frame);frame=0;pointer=null;
    if(score.active){score.stop();pressed('music',false);}
    if($('[data-action=gesture]').getAttribute('aria-pressed')==='true')gesture.stop();
  }
  function wake(){
    if(lost||document.hidden||frame)return;
    previous=performance.now();resize();frame=requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange',()=>document.hidden?suspend():wake());
  stage.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;suspend();say('正在恢复画面');});
  stage.addEventListener('webglcontextrestored',()=>{lost=false;wake();say('画面已恢复');});
  addEventListener('pagehide',e=>{suspend();if(!e.persisted){cancelDemo();gift.dispose();photos.dispose();art.dispose();score.dispose();renderer.dispose();}});
  addEventListener('pageshow',wake);
  sync();addEventListener('resize',resize);wake();
  if(params.has('demo'))startDemo();
}
try{run();}catch(error){status.textContent='3D 场景未能启动，请开启浏览器图形加速后重试。';console.error(error);}
