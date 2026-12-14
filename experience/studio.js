import {createArt} from './art.js';
export const defaults={name:'我的圣诞树',palette:0,body:0,top:0,sky:0,light:0,tint:'#e2af76',custom:false};
const options={body:['树形','雪松','圆冠','细杉'],palette:['色调','松金','莓果','月银'],top:['树顶','晨星','雪晶','北极星'],light:['光感','晶莹','柔雾','闪耀'],sky:['天幕','冰湖','暮雪','极夜']};
const combinations=[[0,0,0,0,0],[1,1,1,1,1],[2,2,2,2,2],[0,1,2,0,1],[1,0,1,2,0],[0,2,1,1,2]];
const moods=[[1,3],[4,1],[3,0],[5,4],[2,5]];
export const tone=d=>['none','grayscale(.84) sepia(.62) hue-rotate(301deg) saturate(1.7)','hue-rotate(34deg) brightness(.68)'][d.sky];
export function studio({design,guest,frame,add,area,panel,preview,publish}){
 let d={...design},history=[],locks=new Set(),last=-1;
 frame('装扮圣诞树',`<input maxlength="24" aria-label="公开树名" placeholder="公开树名"><div class="choices"></div>
 <details><summary>自由创作 · 勾选锁定</summary><div class="fields"></div></details>
 <div class="moods"><select aria-label="氛围"><option>浪漫</option><option>可爱</option><option>温暖</option><option>梦幻</option><option>神秘</option></select></div>
 <p>${guest?'仅本页预览，不会修改主人的设计。':'点击保存后，好友才能看到新主题和树名。'}</p>`);
 panel.classList.add('studio');document.body.classList.add('designing');
 const q=s=>area.querySelector(s);
 q('input').hidden=guest;if(guest)q('input').style.display='none';q('input').value=d.name;q('input').oninput=e=>d.name=e.target.value;
 const action=(el,text,fn)=>{const b=document.createElement('button');b.textContent=text;b.onclick=fn;el.append(b)};
 function paint(){
   for(const k in options)q('[data-option='+k+']').selectedIndex=d[k];
   q('[type=color]').value=d.tint;q('input').value=d.name;preview(d);
 }
 function change(fn){history.push({...d});fn();paint()}
 function preset(i,respect=false){change(()=>{
   Object.keys(options).forEach((k,n)=>{if(!respect||!locks.has(k)){d[k]=combinations[i][n];if(k==='palette')d.custom=false}});
 })}
 ;['冰湖夜曲','莓果暖冬','月下银杉'].forEach((s,i)=>action(q('.choices'),s,()=>preset(i)));
 for(const [k,[label,...list]] of Object.entries(options)){
   const row=document.createElement('label');row.innerHTML=label+'<select data-option="'+k+'" aria-label="'+label+'">'+list.map(s=>'<option>'+s+'</option>').join('')+'</select><input aria-label="锁定'+label+'" type="checkbox">';
   row.querySelector('select').onchange=e=>change(()=>{d[k]=e.target.selectedIndex;if(k==='palette')d.custom=false});
   row.querySelector('input').onchange=e=>e.target.checked?locks.add(k):locks.delete(k);
   q('.fields').append(row);
 }
 const color=document.createElement('input');color.type='color';color.ariaLabel='自定义主色';
 color.onchange=()=>change(()=>{d.tint=color.value;d.custom=true;
   const [r,g,b]=[1,3,5].map(i=>parseInt(d.tint.slice(i,i+2),16));
   if(!locks.has('sky'))d.sky=r>b?1:b>g+60?2:0;if(!locks.has('light'))d.light=r+g+b>540?1:0;
 });
 q('.fields').append('自定义主色 ',color);
 action(q('.moods'),'智能搭配',()=>{const pool=moods[q('.moods select').selectedIndex].filter(n=>n!==last);last=pool[Math.floor(Math.random()*pool.length)];preset(last,true)});
 add('撤销',()=>{if(history.length){d=history.pop();paint()}});
 add('恢复默认',()=>change(()=>{d={...defaults,name:d.name}}));
 add(guest?'应用到本页':'保存并发布',()=>publish({...d,name:d.name.trim()||defaults.name}),'primary');paint();
}
export async function card(T,d,url){
 const {default:QR}=await import('./qr.js');
 const c=document.createElement('canvas');c.width=1080;c.height=1540;const ctx=c.getContext('2d');
 const img=new Image();img.src=new URL('./alpine.jpg',import.meta.url).href;await img.decode();
 ctx.fillStyle='#061025';ctx.fillRect(0,0,1080,1540);
 const w=img.width*1200/img.height;ctx.filter=tone(d);ctx.drawImage(img,(1080-w)/2,0,w,1200);ctx.filter='none';
 const sc=new T.Scene(),camera=new T.PerspectiveCamera(46,.9,.1,100);camera.position.z=9;
 const gl=new T.WebGLRenderer({alpha:true,antialias:true});gl.setSize(1080,1200);
 const art=createArt(T,sc,'A',false,d);
 try{art.update(2,0,.45,0,false);gl.render(sc,camera);ctx.drawImage(gl.domElement,0,0)}finally{art.dispose();gl.dispose();gl.forceContextLoss()}
 const fade=ctx.createLinearGradient(0,980,0,1200);fade.addColorStop(0,'#06102500');fade.addColorStop(1,'#061025');ctx.fillStyle=fade;ctx.fillRect(0,980,1080,220);
 ctx.fillStyle='#ffe3b0';ctx.font='36px Georgia';ctx.fillText('L I L Z H O',64,90);ctx.font='52px serif';ctx.fillText(d.name,64,1266,676);
 ctx.fillStyle='white';ctx.font='35px sans-serif';ctx.fillText('今年的圣诞树还缺一颗星星，',64,1360);ctx.fillText('你愿意帮我点亮它吗？',64,1420);
 const qr=new QR(0,0);qr.addData(url);qr.make();const n=qr.getModuleCount(),s=Math.floor(258/(n+8)),size=s*(n+8);
 ctx.fillRect(770,1215,size,size);ctx.fillStyle='#061025';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))ctx.fillRect(770+(x+4)*s,1215+(y+4)*s,s,s);
 return c.toDataURL('image/png');
}
