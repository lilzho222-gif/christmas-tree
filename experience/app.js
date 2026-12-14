import {mountGift} from './gift.js';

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
  const shapes=['tree','santa','deer','box','flake','galaxy'];
  const modes=$('.modes'),album=modes.lastElementChild;
  ['圣诞老人','驯鹿','礼盒','雪花'].forEach((title,i)=>{
    const b=document.createElement('button');b.dataset.action=shapes[i+1];b.textContent=title;modes.insertBefore(b,album);
  });
  $('.play-label').textContent='播放演示';
  $('.brand span').textContent='LILZHO';
  $('.mast').append($('.play-demo'));
  const photos=createPhotos(THREE,scene,camera,{low,motion,variant});
  let form='tree',blend=0,transition=null,rotation=.35,targetRotation=.35,dim=0;
  let elapsed=0,previous=performance.now(),frame=0,demo=false;
  let pointer=null,moved=false;
  body.dataset.edition='solstice';
  const gift=mountGift(THREE,scene,camera,say,()=>{cancelDemo();setForm('tree');},()=>score.cue('star'),motion,{photos,sync,galaxy:()=>setForm('galaxy'),apply:d=>{
    style={...d};art.dispose();art=createArt(THREE,scene,theme,low,style);
    body.dataset.structure=d.body;
  }});
  const gesture=createGesture((state,msg)=>{pressed('gesture',state!=='off');say(msg);},(pose,hand)=>{if(gift.open)return;
    cancelDemo();
    if(pose==='focus'){
      if(photos.selected>=0)photos.next(1);
      else if(form==='tree'&&!transition&&gift.pick((1-hand[8].x)*innerWidth,hand[8].y*innerHeight))return;
      else if(photos.count){if(form!=='galaxy')setForm('galaxy');photos.focus(photos.active)}
    }else setForm(pose==='galaxy'&&!photos.count?'santa':pose);
    sync();
  },delta=>{if(gift.open)return;cancelDemo();targetRotation+=delta;});
  function sync(){
    if(form==='galaxy'&&!photos.count){setForm('tree');return}
    const mode=photos.selected>=0?'focus':form;
    body.dataset.mode=mode;body.classList.toggle('sculpting',mode!=='tree');
    const tag=document.querySelector('#originLabel')||document.body.appendChild(document.createElement('small'));
    tag.id='originLabel';tag.textContent=photos.currentGift?'云端赠照':'本机照片';
    $('.upload').lastChild.textContent=photos.count&&!photos.demoOnly?'添加照片 · '+photos.count+'/9':'添加照片';
    shapes.forEach(name=>pressed(name,mode===name));pressed('quality',low);
    $('.play-label').textContent=demo?'停止演示':'播放演示';
  }
  function layout(){
    const w=innerWidth,h=innerHeight,portrait=w<=700 && h>w;
    camera.aspect=w/h;
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.max(4.45,(portrait?2.34:2.8)*h/w)/9));
    const studio=body.classList.contains('designing');
    camera.setViewOffset(w,h,studio&&!portrait?-w*.17:0,h*(studio&&portrait?.22:(portrait?.046:.039)*(1-blend)),w,h);
    camera.updateProjectionMatrix();
  }
  let resolution=1,seconds=0,frames=0;
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1.25:1.7)*resolution);
    renderer.setSize(innerWidth,innerHeight,false);layout();
  }
  function setForm(next,duration=1.2){
    photos.back();form=next;
    const to=next==='tree'?0:1;
    if(Math.abs(blend-to)<.00001){transition=null;blend=to;body.classList.remove('travelling');sync();return;}
    transition={from:blend,to,start:elapsed,duration:motion?.22:duration};
    score.cue(next,duration);body.classList.add('travelling');
    sync();
  }
  let beats=[],lastPhoto=-1,paused=false,capture=null;
  const film=document.createElement('nav');film.className='film';film.hidden=true;
  film.innerHTML='<button>暂停</button><button>跳至终幕</button><button>重播</button><button>返回圣诞树</button>';
  body.append(film);
  const [hold,skip,replay,exit]=film.children;
  function pause(){paused=!paused;hold.textContent=paused?'继续':'暂停'}
  function cancelDemo(){
    demo=paused=false;beats=[];capture=null;body.classList.remove('show');film.hidden=true;
    hold.textContent='暂停';pressed('demo',false);$('.play-label').textContent='播放演示';
    if(form==='finale')setForm('tree')
  }
  function finale(){
    paused=false;hold.textContent='暂停';beats=[];capture=null;
    photos.space.setup();setForm('finale',1.22);skip.hidden=true;
  }
  hold.onclick=pause;skip.onclick=finale;replay.onclick=startDemo;exit.onclick=()=>{cancelDemo();setForm('tree')};
  function startDemo(){
    cancelDemo();demo=true;settings.hidden=true;film.hidden=skip.hidden=false;
    pressed('settings',false);pressed('demo',true);body.classList.add('show');
    const at=(s,fn)=>beats.push({time:elapsed+s,fn});
    const initial=form==='tree'&&!transition;
    setForm('tree');const delay=initial?.63:1.48;
    at(delay-.15,()=>capture='tree');
    ['santa','deer','box','flake'].forEach((name,i)=>{
       at(delay+3.93*i,()=>setForm(name));
       at(delay+3.93*i+2.21,()=>capture=name);
    });
    at(delay+15.72,()=>setForm(photos.count?'galaxy':'tree'));
    at(delay+19.7,finale);
  }
  async function act(name){
    if(name!=='demo'&&name!=='music')cancelDemo();
    switch(name){
      case 'tree':case 'santa':case 'deer':case 'box':case 'flake':case 'galaxy':
        if(name==='galaxy'&&!photos.count){$('#files').click();break}
        setForm(name);break;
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
    try{const result=await photos.add(files);if(result.added){photos.shift(result.startCount-photos.active);setForm('galaxy')}say('已添加 '+result.added+' 张照片'+(result.added?' · 轻点聚焦，左右滑动切换':'')+(result.overflow?'，最多 9 张':'')+(result.failed?'，'+result.failed+' 张无法读取':''));}catch{say('部分照片无法读取，请选择常见图片格式');}sync();stage.focus({preventScroll:true});
  });
  stage.addEventListener('pointerdown',e=>{if(demo&&form!=='finale'){pause();return}pointer={id:e.pointerId,start:e.clientX,x:e.clientX,y:e.clientY};moved=false;stage.setPointerCapture(e.pointerId);});
  stage.addEventListener('pointermove',e=>{
    if(form==='finale'){if(pointer)photos.space.move(e.clientX-pointer.x);stage.style.cursor=photos.space.hover({x:e.clientX/innerWidth*2-1,y:1-2*e.clientY/innerHeight})?'pointer':'grab';if(pointer){moved ||= Math.abs(e.clientX-pointer.start)>5;pointer.x=e.clientX}return}
    if(pointer)photos.stir({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2});
    if(!pointer){stage.style.cursor=photos.hover({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2})?'pointer':'grab';return;}
    if(pointer.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(!moved && Math.hypot(dx,dy)<4)return;
    moved=true;targetRotation+=dx*.007;pointer.x=e.clientX;pointer.y=e.clientY;
  });
  stage.addEventListener('pointerleave',()=>{photos.hover(null);stage.style.cursor='grab';});
  stage.addEventListener('wheel',event=>{
    event.preventDefault();
    if(form==='finale'){photos.space.move(event.deltaY);return}cancelDemo();
    targetRotation+=Math.sign(event.deltaY)*.15;
  },{passive:false});
  stage.addEventListener('pointercancel',()=>pointer=null);
  stage.addEventListener('lostpointercapture',()=>pointer=null);
  stage.addEventListener('pointerup',e=>{
    if(pointer?.id!==e.pointerId)return;const swipe=pointer.start-e.clientX;pointer=null;
    if(form==='finale'){if(!moved)photos.space.pick({x:e.clientX/innerWidth*2-1,y:1-2*e.clientY/innerHeight});return}
    if(moved&&Math.abs(swipe)>48&&photos.count){if(photos.selected>=0)photos.next(Math.sign(swipe));else if(form==='galaxy')photos.shift(Math.sign(swipe));sync();}
    if(!moved){
      if(photos.selected>=0)photos.back();
      else if(form==='tree'&&!transition&&gift.pick(e.clientX,e.clientY))return;
      else if(!photos.pick({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2}) ) {if(body.classList.contains('immersive'))act('immerse');else if(form==='tree'&&!transition&&!motion){art.toss(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,camera);score.cue('fire');}}
      sync();
    }
  });
  document.addEventListener('keydown',e=>{
    if(gift.open)return;
    if(e.key==='Escape'&&demo){cancelDemo();return;}
    if(e.key==='Escape'){if(body.classList.contains('immersive'))act('immerse');else if(!settings.hidden)act('settings');else act('back');return;}
    if(e.target.matches('input,a')||e.repeat)return;
    if(demo&&[' ','Enter'].includes(e.key)&&!film.contains(e.target)){e.preventDefault();pause();return;}
    if(e.target.matches('button') && ['Enter',' '].includes(e.key))return;
    if(e.key==='Enter' && photos.count){e.preventDefault();cancelDemo();if(photos.selected>=0)photos.back();else {if(form!=='galaxy')setForm('galaxy');photos.focus(photos.active)}sync();}
    if(e.key===' '){e.preventDefault();act(form==='tree'?(photos.count?'galaxy':'santa'):'tree');}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){cancelDemo();const d=e.key==='ArrowRight'?1:-1;if(photos.selected>=0)act(d>0?'next':'prev');else if(form==='galaxy'&&photos.count)photos.shift(d);else targetRotation+=.3*d;}
    if(e.key.toLowerCase()==='i')act('immerse');
  });
  function loop(now){
    const dt=Math.max(0,Math.min(.1,(now-previous)/1000));previous=now;if(paused){frame=requestAnimationFrame(loop);return}elapsed+=dt;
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

    const glide=motion?0:Math.sin(Math.PI*blend);
    const dolly=(body.classList.contains('designing')&&innerWidth<701?14:9.55)+(motion?0:.72*glide+.41*blend-.48*dim+.52*Math.exp(-elapsed*1.25));
    camera.position.z+=(dolly-camera.position.z)*(1-Math.exp(-dt*3.4));
    camera.position.x=motion?0:(1-blend)*(.64*Math.sin(elapsed*.18)+.45*Math.sin(rotation));
    camera.position.y=motion?0:(1-blend)*(.51+.26*Math.cos(elapsed*.31));
    camera.lookAt(0,0,0);
    layout();
    if(!motion && !selected && !pointer && !gift.open)targetRotation+=dt*(demo?.13:.048);
    rotation+=(targetRotation-rotation)*gain;
    const time=motion?0:elapsed;

    art.update(time,blend,rotation,dim,photos.count>0);
    photos.update(time,blend,rotation,dt,form,resolution);

    gift.draw(time,rotation,blend,dim);renderer.render(scene,camera);if(capture){photos.space.snapshot(capture,stage);capture=null}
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
