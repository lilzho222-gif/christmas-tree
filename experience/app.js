import {winter} from './winter.js';
import * as THREE from '../vendor/three/core/three.module.js';
import {createArt} from './art.js';
import {createPhotos} from './photos.js';
import {toggleBox, isBoxOn, resume} from '../js/audio.js';
import {U} from '../js/core.js';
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
  let low=params.get('quality')==='low'||(innerWidth<700 && params.get('quality')!=='high');
  const theme=['A','B','C'].includes(params.get('theme'))?params.get('theme'):'A';
  body.dataset.theme=theme;
  const renderer=new THREE.WebGLRenderer({canvas:stage,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(53,1,.1,100);
  camera.position.z=9;camera.updateMatrixWorld();
  let art=createArt(THREE,scene,theme,low);
  const photos=createPhotos(THREE,scene,camera);

  const motion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const weather=winter(stage,motion);
  let form='tree',blend=0,transition=null,rotation=.35,targetRotation=.35,dim=0,pan=0;
  let elapsed=0,previous=performance.now(),frame=0,sequence=0,demo=false;
  let pointer=null,moved=false;
  const timers=new Set();
  const gesture=createGesture((state,msg)=>{pressed('gesture',state!=='off');say(msg);},(pose,hand)=>{
    cancelDemo();
    if(pose==='focus'){
      if(photos.selected>=0)photos.next(1);
      else if(!photos.pick({x:1-2*hand[8].x,y:1-2*hand[8].y}) && photos.count)photos.focus(0);
    }else setForm(pose);
    sync();
  },delta=>targetRotation+=delta);
  function sync(){
    const mode=photos.selected>=0?'focus':form;
    body.dataset.mode=mode;
    pressed('tree',mode==='tree');pressed('galaxy',mode==='galaxy');pressed('quality',low);
    $('.galaxy-copy').textContent=photos.count?'轻点一张照片，让回忆靠近。':'添加照片，在星河中浏览回忆。';
    $('.play-label').textContent=demo?'停止演示':'播放演示';
  }
  function layout(){
    const w=innerWidth,h=innerHeight,portrait=w<=700 && h>w;
    camera.aspect=w/h;
    camera.fov=portrait?THREE.MathUtils.radToDeg(2*Math.atan(Math.max(5.25,2.02*h/w)/9)):53;
    camera.setViewOffset(w,h,-w*(portrait?0:.155)*(1-pan),-h*(portrait?.046:-.017)*(1-pan),w,h);
    camera.updateProjectionMatrix();
  }
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1:1.7));
    renderer.setSize(innerWidth,innerHeight,false);layout();
  }
  function setForm(next){
    photos.back();form=next;
    const to=next==='tree'?0:1;
    transition={from:blend,to,start:elapsed,duration:motion?.22:1.65};
    sync();
  }
  function cancelDemo(){sequence++;demo=false;for(const t of timers)clearTimeout(t);timers.clear();pressed('demo',false);$('.play-label').textContent='播放演示';}
  function later(ms,fn){const t=setTimeout(()=>{timers.delete(t);fn();},ms);timers.add(t);}
  async function startDemo(){
    if(demo){cancelDemo();say('演示已停止');return;}
    cancelDemo();const token=sequence;demo=true;pressed('demo',true);settings.hidden=true;
    if(!photos.count)await photos.addDemo();
    if(sequence!==token)return;
    say('自动演示 · 星光聚合');photos.back();blend=1;setForm('tree');
    later(1900,()=>{weather.fire(innerWidth*.43,innerHeight*.24,elapsed);weather.fire(innerWidth*.84,innerHeight*.32,elapsed+.38);});
    later(4000,()=>{setForm('galaxy');});
    later(8100,()=>{if(photos.count)photos.focus(0);sync();});
    later(12300,()=>{photos.back();sync();});
    later(14000,()=>{setForm('tree');cancelDemo();});
  }
  async function act(name){
    if(!['demo','immerse','music','settings'].includes(name))cancelDemo();
    switch(name){
      case 'tree':case 'galaxy':setForm(name);break;
      case 'upload':$('#files').click();break;
      case 'music':
        U.musicBox=isBoxOn();
        pressed(name,toggleBox());
        if(isBoxOn() && resume()?.state==='suspended')say('请再次点击启用音频');
        break;
      case 'gesture':await gesture.toggle();break;
      case 'immerse':settings.hidden=true;pressed('settings',false);body.classList.toggle('immersive');pressed(name,body.classList.contains('immersive'));break;
      case 'settings':settings.hidden=!settings.hidden;pressed(name,!settings.hidden);break;
      case 'demo':await startDemo();break;
      case 'quality':low=!low;art.dispose();art=createArt(THREE,scene,theme,low);resize();say(low?'已切换到低画质':'已切换到标准画质');break;
      case 'back':photos.back();break;
      case 'next':photos.next(1);break;
      case 'prev':photos.next(-1);break;
      case 'remove':photos.remove();say('已移除当前照片');break;
      case 'clear':if(photos.count && confirm('清空本次体验中的所有照片？')){photos.clear();say('照片已清空');}break;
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
    if(photos.demoOnly)photos.clear();
    try{const result=await photos.add(files);say('已添加 '+result.added+' 张照片'+(result.failed?'，'+result.failed+' 张无法读取':''));}catch{say('部分照片无法读取，请选择常见图片格式');}sync();
  });
  stage.addEventListener('pointerdown',e=>{cancelDemo();pointer={id:e.pointerId,x:e.clientX,y:e.clientY};moved=false;stage.setPointerCapture(e.pointerId);});
  stage.addEventListener('pointermove',e=>{
    if(pointer?.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(!moved && Math.hypot(dx,dy)<4)return;
    moved=true;targetRotation+=dx*.007;pointer.x=e.clientX;pointer.y=e.clientY;
  });
  stage.addEventListener('wheel',event=>{
    event.preventDefault();
    cancelDemo();
    targetRotation+=Math.sign(event.deltaY)*.15;
  },{passive:false});
  stage.addEventListener('pointercancel',()=>pointer=null);
  stage.addEventListener('pointerup',e=>{
    if(pointer?.id!==e.pointerId)return;pointer=null;
    if(!moved){
      if(photos.selected>=0)photos.back();
      else if(!photos.pick({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2}) ) {if(body.classList.contains('immersive'))act('immerse');else weather.fire(e.clientX,e.clientY,elapsed);}
      sync();
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(body.classList.contains('immersive'))act('immerse');else if(!settings.hidden)act('settings');else act('back');return;}
    if(e.target.matches('input,a')||e.repeat)return;
    if(e.target.matches('button') && ['Enter',' '].includes(e.key))return;
    if(e.key==='Enter' && photos.count){e.preventDefault();act(photos.selected>=0?'back':'next');}
    if(e.key===' '){e.preventDefault();act(form==='tree'?'galaxy':'tree');}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const d=e.key==='ArrowRight'?1:-1;if(photos.selected>=0)act(d>0?'next':'prev');else targetRotation+=.3*d;}
    if(e.key.toLowerCase()==='i')act('immerse');
  });
  function loop(now){
    const dt=Math.max(0,Math.min(.1,(now-previous)/1000));previous=now;elapsed+=dt;
    if(transition){
      const v=Math.min(1,(elapsed-transition.start)/transition.duration);
      blend=THREE.MathUtils.lerp(transition.from,transition.to,v*v*(3-2*v));if(v>=1)transition=null;
    }
    const selected=photos.selected>=0;
    const gain=1-Math.exp(-dt*5.5);
    dim+=((selected?1:0)-dim)*gain;
    const dest=selected||body.classList.contains('immersive')?1:blend;
    if(Math.abs(pan-dest)>.0001){pan+=(dest-pan)*gain;layout();}
    if(!motion && !selected && !pointer)targetRotation+=dt*.058;
    rotation+=(targetRotation-rotation)*gain;
    art.update(elapsed,blend,rotation,dim);photos.update(elapsed,blend,rotation,dt);
    weather.draw(elapsed,blend,dim);renderer.render(scene,camera);frame=requestAnimationFrame(loop);
  }
  resize();sync();addEventListener('resize',resize);frame=requestAnimationFrame(loop);
  stage.addEventListener('webglcontextlost',e=>{e.preventDefault();say('图形上下文中断，恢复后将重新绘制');});
  addEventListener('pagehide',e=>{cancelDemo();gesture.stop();if(isBoxOn())toggleBox();pressed('music',false);if(!e.persisted){cancelAnimationFrame(frame);photos.dispose();art.dispose();renderer.dispose();}});
  if(params.has('demo'))startDemo();
}
try{run();}catch(error){status.textContent='3D 场景未能启动，请开启浏览器图形加速后重试。';console.error(error);}
