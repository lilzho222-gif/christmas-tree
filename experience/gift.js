import {names,portrait,phrase,compress} from './companions.js';
import {studio,defaults,card} from './studio.js';
import {profile} from './art.js';
const endpoint='https://lilzho-wish-stars.determinedborage256.chatgpt.site/stars';
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
const read=k=>{try{return localStorage.getItem('lilzho:'+k)}catch{return null}};
function save(k,v){try{localStorage.setItem('lilzho:'+k,v);return true}catch{return false}}
export function mountGift(T,scene,camera,say,home,chime,motion,{apply,photos,sync,galaxy}){
 const button=document.createElement('nav'),panel=document.createElement('dialog');
 button.className='wishbar';
 button.innerHTML='<button>装扮圣诞树</button><button>送颗星星</button><button>星光来信</button>';
 const [dress,send,letters]=button.children;
 const link=document.createElement('button');link.className='shareTree';link.textContent='分享';
 document.querySelector('.mast').append(link);
 const advanced=document.createElement('button');advanced.className='setting-row';advanced.textContent='身份恢复与礼物管理';
 document.querySelector('#settings').append(advanced);
 advanced.onclick=()=>{document.querySelector('[data-action=settings]').click();manage()};
 let localLook=null,timer,playing=false;
 dress.onclick=editTree;send.onclick=write;letters.onclick=inbox;link.onclick=share;
 panel.className='letter';
 document.querySelector('.cover').append(button);document.body.append(panel);
 panel.innerHTML=`<button class="close" aria-label="关闭">×</button><small></small><h2></h2><section></section><output role="status"></output>`;
 const $=q=>panel.querySelector(q),area=$('section'),note=$('output');
 $('.close').onclick=()=>panel.close();
 const invite=new URLSearchParams(location.hash.slice(1)).get('tree');
 let tree=invite||(new URLSearchParams(location.search).has('public')?null:read('last')),key=tree&&read(tree),stars=[],owner=false,busy=false,loaded=false,draft,creation,token=0;
 const group=new T.Group(),nodes=new Map();scene.add(group);
 const loading=new Set();
 let design={...defaults},opening=0,lifted=null,finishFlight=null;
 panel.addEventListener('close',()=>{
   clearTimeout(timer);playing=false;panel.classList.remove('reading');document.body.classList.remove('readingMail');opening++;if(lifted&&!motion&&nodes.has(lifted)){
     const [x,y]=screen(nodes.get(lifted)),spark=document.createElement('i');
     spark.className='returning';spark.textContent='✦';document.body.append(spark);
     spark.animate([{transform:'scale(3)'},{transform:'translate('+(x-innerWidth/2)+'px,'+(y-innerHeight/2)+'px)'}],{duration:430,easing:'ease-in-out'}).finished.then(()=>spark.remove());
   }
   lifted=null;panel.classList.remove('opening');
   if(panel.classList.contains('studio')){panel.classList.remove('studio');document.body.classList.remove('designing');apply(localLook||design)}
   area.replaceChildren();
 });
 const colors=['#ffcf78','#ffcf78','#ffcf78'];
 const label=()=>{const count=owner?stars.filter(s=>!s.seen).length:0;letters.textContent='星光来信'+(count?' · '+count:'')};
 label();
 async function api(data){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
   try{
     const res=await fetch(endpoint,{method:'POST',credentials:'omit',body:JSON.stringify({...data,v:2}),signal:controller.signal,referrerPolicy:'no-referrer'});
     const r=await res.json();
     if(!res.ok||r.error)return {error:r.error||'服务暂不可用'};
     if(!r.deleted&&!r.gift&&(!Array.isArray(r.stars)||r.tree!==data.tree))throw Error();
     return r;
   }catch{return {error:'未收到服务器确认。请检查网络后重试。'}}finally{clearTimeout(timer)}
 }
 function adopt(r){
   const published=r.design||defaults;if(JSON.stringify(published)!==JSON.stringify(design)||panel.classList.contains('studio')){design=published;apply(localLook||design)}
   stars=r.stars;owner=r.owner;loaded=true;label();
   if(owner)void updateCollection();
   const title=document.querySelector('.edition');
   title.textContent=design.name;title.classList.toggle('named',!!r.design);
   const keep=new Set(stars.map(s=>s.id));
   for(const [id,node] of nodes)if(!keep.has(id)){node.free();nodes.delete(id)}
   stars.forEach(s=>{if(!nodes.has(s.id))nodes.set(s.id,make(s));nodes.get(s.id).data=s});
 }
 async function refresh(){
   if(!tree||busy||document.hidden||panel.open)return;
   const version=token,r=await api({tree,key,op:key?'owner':'view'});
   if(version!==token||busy||panel.open)return;
   if(r.error){if(!loaded)say(r.error);return}
   if(loaded&&r.stars.length>stars.length){say('树梢亮起了新的祝福');chime()}
   adopt(r);
 }
 const poll=setInterval(refresh,45000);refresh();
 function frame(title,html){
   panel.classList.remove('opening','studio');document.body.classList.remove('designing');
   area.inert=false;panel.scrollTop=0;
   panel.querySelector('small').textContent=owner?'树主人':tree?'好友来信':'我的圣诞树';
   $('h2').textContent=title;area.innerHTML=html;note.textContent='';
   if(!panel.open)panel.showModal();
 }
 function add(text,fn,cls=''){
   const b=document.createElement('button');b.textContent=text;b.className=cls;
   b.onclick=async()=>{if(busy)return;busy=true;token++;b.disabled=true;note.textContent='';
     try{await fn()}catch{note.textContent='操作未完成，请重试'}finally{busy=false;b.disabled=false}};
   area.append(b);
 }
 async function copy(v,msg){
   try{await navigator.clipboard.writeText(v);note.textContent=msg}
   catch{const input=document.createElement('textarea');input.readOnly=true;input.value=v;area.append(input);input.select();note.textContent='请手动复制已选中的内容'}
 }
 async function connect(data,secret){
   note.textContent='正在连接…';
   const r=await api(data);
   if(r.error||secret&&!r.owner){note.textContent=r.error||'恢复码无效';return}
   tree=data.tree;key=secret;localLook=null;draft=null;adopt(r);
   if(owner){
     history.replaceState(null,'',location.pathname);
     const stored=save(tree,key)&&save('last',tree);manage();
     if(!stored)note.textContent='本机无法保存，请立即复制主人恢复码';
   }else write();
 }
 function restore(){
   frame('找回我的树','<input autocomplete="off" type="password" placeholder="粘贴主人恢复码" aria-label="主人恢复码">');
   add('打开我的树',()=>{const v=$('input').value.trim();if(!/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(v)){note.textContent='请检查恢复码';return}
     const [tree,key]=v.split('.');return connect({op:'owner',tree,key},key)},'primary');
 }
 const url=()=> 'https://lilzho222-gif.github.io/christmas-tree/#tree='+tree;
 async function ensureTree(){
   if(tree)return true;
   creation??={tree:random(16),key:random(32),op:'create'};
   const c=await api(creation);
   if(!c.owner){note.textContent=c.error||'未能创建，请稍后再试';return false}
   tree=c.tree;key=creation.key;owner=loaded=true;
   save(tree,key);save('last',tree);history.replaceState(null,'',location.pathname);
   label();return true;
 }
 function editTree(){
   const guest=!!tree&&!key;
   studio({design:localLook||design,guest,frame,add,area,panel,preview:apply,publish:async d=>{
     if(guest){
       localLook={...d,name:design.name};apply(localLook);panel.close();say('装扮仅在本页生效');return;
     }
     if(!await ensureTree())return;
     const r=await api({op:'publish',tree,key,design:d});
     if(!r.design){note.textContent=r.error||'保存失败，草稿仍在';return}
     adopt(r);panel.close();say('主题已发布 · 点分享邀请好友');
   }});
   if(guest)add('查看主人原版',()=>{localLook=null;panel.close()});
 }
 async function share(){
   if(!tree){
     frame('邀请朋友','<p>创建专属树后，朋友打开链接就能送星。</p>');
     add('创建并复制链接',async()=>{if(await ensureTree())await share()},'primary');return;
   }
   const link=url();
   try{await navigator.clipboard.writeText(link);if(panel.open)panel.close();say('邀请链接已复制，直接发给朋友即可')}
   catch{frame('分享这棵树','<textarea readonly aria-label="邀请链接"></textarea>');$('textarea').value=link;$('textarea').select()}
 }
 function manage(){
   frame('高级设置','<p>恢复码仅供主人换设备使用，请勿分享。</p>');
   if(!owner){add('已有恢复码',restore);return}
   add('复制主人恢复码',()=>copy(tree+'.'+key,'恢复码已复制，请勿转发'));
   add('恢复其他树',restore);
   add('生成分享卡',async()=>{
     note.textContent='正在绘制…';const image=await card(T,design,url());
     frame('邀请朋友点亮星光','<img alt="邀请卡"><a download="LILZHO.png">下载分享卡</a>');
     $('img').src=$('a').href=image;add('返回',manage);
   });
   if(stars.length)add('删除指定礼物',()=>{
     frame('选择要删除的信件','<p>序号与星光来信一致。删除后云端收藏也会移除。</p>');
     stars.forEach((s,i)=>add('第 '+(i+1)+' 封',async()=>{
       if(!confirm('永久删除第 '+(i+1)+' 封信和关联的云端收藏？'))return;
       const r=await api({tree,key,id:s.id,op:'remove'});if(r.error){note.textContent=r.error;return}
       adopt(r);manage();
     }));
   });
   add('删除整棵树',async()=>{if(!confirm('永久删除整棵树、所有礼物和云端收藏？'))return;
     const r=await api({op:'destroy',tree,key});if(!r.deleted){note.textContent=r.error;return}
     save(tree,'');if(read('last')===tree)save('last','');location.replace(location.pathname+'?deleted=1')});
 }
 async function inbox(){
   if(!tree||!key){
     frame('星光来信',tree?'<p>这棵树的来信只对主人开放。你可以给它添一颗星。</p>':'<p>还没有来信。分享你的树，或者寄给自己第一颗星。</p>');
     add('送颗星星',write,'primary');if(!tree)add('分享我的树',share);return;
   }
   frame('星光来信','<p>正在收信…</p>');
   const version=++token,r=await api({op:'owner',tree,key});
   if(version!==token||!panel.open)return;
   if(r.error){frame('暂时无法收信','');note.textContent=r.error;add('重试',inbox);return}
   adopt(r);
   const latest=[...stars].reverse().find(s=>!s.seen)||stars.at(-1);
   if(latest)return unbox(latest.id);
   frame('星光来信','<p>第一封信还在路上。把这棵树分享给朋友吧。</p>');add('复制邀请链接',share,'primary');
 }
 function move(step){
   if(busy||area.inert||!panel.open||!lifted||stars.length<2)return;
   const i=stars.findIndex(s=>s.id===lifted);
   return unbox(stars[(i+step+stars.length)%stars.length].id);
 }
 function schedule(){
   clearTimeout(timer);
   if(playing)timer=setTimeout(()=>{if(document.hidden||busy)schedule();else move(1)},5200);
 }
 document.addEventListener('keydown',e=>{
   if(!panel.open||!panel.classList.contains('reading'))return;
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
 });
 let start;
 panel.addEventListener('touchstart',e=>{start=e.touches[0];clearTimeout(timer)},{passive:true});
 panel.addEventListener('touchend',e=>{
   if(!start||!panel.classList.contains('reading'))return;
   const x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY;
   if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.3)move(x<0?1:-1);else schedule();start=null;
 },{passive:true});


 function contents(g){
   const box=document.createElement('div');box.className='parcel';box.innerHTML=portrait(g.face);
   if(g.photo){const im=new Image();im.alt='礼物照片';im.src='data:image/jpeg;base64,'+g.photo;box.append(im)}
   if(g.message){const p=document.createElement('p');p.textContent=g.message;box.append(p)}
   area.append(box);return box;
 }
 async function forget(id){
   if(!confirm('取消云端收藏并从星河移除？原礼物仍会保留。'))return;
   const r=await api({tree,key,id,op:'collect',value:false});if(r.error){say(r.error);return}
   adopt(r);say('已取消收藏，原礼物仍在');
 }
 async function loadCollected(id,photo){
   if(photos.giftIndex(id)>=0||loading.has(id))return;
   loading.add(id);
   try{
     if(photos.demoOnly)photos.clear();
     if(photos.count>=9)return;
     const ref=tree;
     if(!photo)photo=(await api({op:'open',tree,key,id})).gift?.photo;
     if(!photo||tree!==ref||!stars.some(s=>s.id===id&&s.saved))return;
     const bytes=Uint8Array.from(atob(photo),c=>c.charCodeAt(0));
     const file=new File([bytes],'star.jpg',{type:'image/jpeg'});file.giftId=id;
     await photos.add([file]);sync();
   }finally{loading.delete(id)}
 }
 async function loadAfterSave(result,id,photo){
   stars=result.stars;await loadCollected(id,photo);adopt(result);
 }
 async function updateCollection(){
   const ids=stars.filter(s=>s.saved).map(s=>s.id);
   for(const id of photos.giftIds)if(!ids.includes(id))photos.remove(photos.giftIndex(id));
   sync();
   for(const id of ids)if(photos.count<9)await loadCollected(id);
 }
 async function unbox(id){
   clearTimeout(timer);const switching=!!lifted;token++;const mark=++opening,n=nodes.get(id);if(!n)return;
   const [x,y]=screen(n);
   if(switching)area.inert=true;
   if(!switching){frame('星光正在展开','<div class="unfold">✦</div>');panel.classList.add('opening');
   panel.style.setProperty('--fromX',(x-innerWidth/2)+'px');panel.style.setProperty('--fromY',(y-innerHeight/2)+'px');}
   lifted=id;
   const [r]=await Promise.all([api({op:'open',tree,key,id}),new Promise(ok=>setTimeout(ok,motion||switching?0:470))]);
   if(!panel.open||opening!==mark)return;
   if(!r.gift){playing=false;frame('没有打开这颗星','');note.textContent=r.error;add('重试',()=>unbox(id));return}
   const g=r.gift;
   frame(g.sender,'');panel.classList.add('reading');document.body.classList.add('readingMail');$('small').textContent='星光礼物 · '+(stars.findIndex(s=>s.id===id)+1)+' / '+stars.length;
   const box=contents(g);
   if(g.photo)try{await box.querySelector('img').decode()}catch{note.textContent='照片尚未加载，请重新打开';return}
   if(!panel.open||opening!==mark)return;
   if(g.photo)add(g.saved?'取消收藏':'收藏至回忆星河',async()=>{
     if(g.saved){await forget(id);if(panel.open)await unbox(id);return}
     if(photos.count>=9&&!photos.demoOnly){note.textContent='星河已满，请先移除一张照片';return}
     const result=await api({tree,key,id,op:'collect',value:true});
     if(result.error){note.textContent=result.error;return}
     await loadAfterSave(result,id,g.photo);panel.close();galaxy();say('已收藏云端赠照，仅自己可见');
   },'primary');
   if(stars.length>1){
     const controls=document.createElement('div');controls.className='mailNav';
     controls.innerHTML='<button>上一封</button><button></button><button>下一封</button>';
     const [prev,play,next]=controls.children;prev.onclick=()=>move(-1);next.onclick=()=>move(1);
     const update=()=>{play.textContent=playing?'暂停轮播':'自动轮播';schedule()};
     play.onclick=()=>{playing=!playing;update()};update();area.append(controls);
   }
   if(!g.seen)requestAnimationFrame(()=>requestAnimationFrame(async()=>{
     if(!panel.open||!box.isConnected||opening!==mark||document.hidden)return;
     const result=await api({tree,key,id,op:'read'});
     if(result.error){if(box.isConnected)note.textContent='已读未同步，请重开';return}
     const star=stars.find(s=>s.id===id);if(star)star.seen=1;label();
   }));
 }
 function write(){
   draft??={tree,id:random(16),op:'send',face:null,message:'',sender:'',photo:null,shape:0};
   frame('送颗星星',`<div class="pals"></div>
   <div class="prompt"><select aria-label="表达方向"><option>朋友</option><option>温暖</option><option>浪漫</option><option>搞笑</option></select><button class="again">换一句</button></div>
   <button class="hint"></button>
   <textarea rows="2" maxlength="180" placeholder="写一句祝福，也可以只送角色或照片" aria-label="祝福"></textarea>
   <div class="pair"><input maxlength="24" placeholder="匿名好友" aria-label="昵称"><label class="attach">附一张照片<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label></div>
   <p class="fine">${!tree?'首次送出会创建你的云端树，寄给自己。':key?'寄给自己，保存在这棵树上。':'送给这棵树的主人，只有主人能打开。'}仅上传随信选中的照片。</p>`);
   const text=$('textarea'),nick=$('input'),file=$('[type=file]'),attach=$('.attach');
   let turn=0,processing=false;
   const suggest=()=>$('.hint').textContent=phrase(draft.face,$('select').selectedIndex,turn);
   const changed=()=>{draft.id=random(16)};
   names.forEach((name,i)=>{
     const b=document.createElement('button');b.innerHTML=portrait(i)+name.split(' · ')[1];b.ariaLabel=name;
     b.setAttribute('aria-pressed',draft.face===i);
     b.onclick=()=>{draft.face=draft.face===i?null:i;changed();[...$('.pals').children].forEach((e,j)=>e.setAttribute('aria-pressed',draft.face===j));suggest()};
     $('.pals').append(b);
   });
   text.value=draft.message;nick.value=draft.sender;
   text.oninput=()=>{draft.message=text.value;changed()};nick.oninput=()=>{draft.sender=nick.value;changed()};
   $('select').onchange=suggest;$('.again').onclick=()=>{turn++;suggest()};suggest();
   $('.hint').onclick=()=>{if(text.value.trim()){note.textContent='已保留你的文字，清空后可选推荐';return}text.value=$('.hint').textContent;text.oninput()};
   const image=document.createElement('img');image.className='attached';image.alt='已选照片';attach.before(image);
   const attachment=()=>{image.hidden=!draft.photo;if(draft.photo)image.src='data:image/jpeg;base64,'+draft.photo;else image.removeAttribute('src');attach.firstChild.nodeValue=draft.photo?'移除照片':'附一张照片'};
   attachment();attach.onclick=e=>{if(draft.photo){e.preventDefault();draft.photo=null;changed();attachment()}};
   file.onchange=async()=>{if(!file.files[0])return;processing=true;note.textContent='正在处理照片…';
     try{draft.photo=await compress(file.files[0]);changed();attachment();note.textContent='照片已就绪'}catch(e){note.textContent=e.message}
     finally{processing=false;file.value=''}};
   add('送出星星',async()=>{
     if(processing)return;
     if(draft.face==null&&!draft.message.trim()&&!draft.photo){note.textContent='请选择角色、填写祝福或添加照片';return}
     const data={...draft,sender:draft.sender.trim()||'匿名好友',message:draft.message.trim(),shape:(draft.face??0)%3};
     const fields=[...area.querySelectorAll('input,button,select,textarea')];fields.forEach(f=>f.disabled=true);$('.close').disabled=true;panel.oncancel=e=>e.preventDefault();
     note.textContent='正在送达…';
     try{
       if(!await ensureTree())return;
       const r=await api({...data,tree,key});
       if(r.error||r.receipt!==data.id){note.textContent=r.error||'尚未确认送达，请重试';return}
       panel.close();home();adopt(r);fly(nodes.get(data.id),data.message||names[data.face]||'一张回忆',data.shape);draft=null;
     }finally{$('.close').disabled=false;panel.oncancel=null;fields.forEach(f=>f.disabled=false)}
   },'primary');
 }

 function make(s){
   const f=parseInt(s.id.slice(0,6),16)/16777216,g=parseInt(s.id.slice(6,12),16)/16777216;
   const level=.16+.77*f,angle=6.283*g;
   const pts=[];
   for(let i=0;i<=64;i++){
     const v=i/64,a=angle-2.6*(1-v),radius=(.25+1.94*level)*(.16+.84*Math.sin(v*1.57));
     pts.push(new T.Vector3(radius*Math.sin(a),2.67-5.58*level-.96*(1-v)+.29*Math.sin(v*6.28),radius*Math.cos(a)));
   }
   const line=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:colors[s.shape],transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
   const tile=document.createElement('canvas');tile.width=tile.height=128;const ctx=tile.getContext('2d');
   ctx.fillStyle=ctx.shadowColor=colors[s.shape];ctx.shadowBlur=15;ctx.font='84px serif';ctx.textAlign='center';ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?15:49;ctx.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}ctx.closePath();ctx.fill();ctx.strokeStyle='#fff7cf';ctx.lineWidth=3;ctx.stroke();
   const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;
   const star=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,depthTest:false,transparent:true}));star.renderOrder=71;
   group.add(line,star);
   return {id:s.id,line,star,pts,g,born:performance.now(),free(){group.remove(line,star);map.dispose();line.geometry.dispose();line.material.dispose();star.material.dispose()}};
 }
 function screen(n){const p=n.star.getWorldPosition(new T.Vector3()).project(camera);return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]}
 function fly(n,msg,shape){
   if(!n||motion){chime();say('祝福已送达');return}
   n.highlight=performance.now()+3500;
   const sheet=document.createElement('canvas');sheet.width=innerWidth;sheet.height=innerHeight;sheet.className='wishflight';document.body.append(sheet);
   const c=sheet.getContext('2d'),x=innerWidth/2,y=innerHeight*.51;
   c.font='26px serif';c.textAlign='center';c.fillText(Array.from(msg).slice(0,16).join(''),x,y,innerWidth*.8);
   const a=c.getImageData(0,0,innerWidth,innerHeight).data,dots=[];
   for(let j=Math.floor(y)-32;j<y+10;j+=2)for(let i=0;i<innerWidth;i+=2)if(a[(j*innerWidth+i)*4+3]>80)dots.push([i,j,Math.random()]);
   finishFlight?.();
   const skip=document.createElement('button');skip.className='skip';skip.textContent='跳过';document.body.append(skip);
   let done=false;const end=()=>{if(done)return;done=true;n.born=performance.now()-1100;sheet.remove();skip.remove();chime();say('已送达，树上多了一颗星');finishFlight=null};
   skip.onclick=finishFlight=end;
   const start=performance.now();n.born=start+1340;
   function tick(t){if(done)return;
     const [tx,ty]=screen(n);c.clearRect(0,0,sheet.width,sheet.height);c.fillStyle=colors[shape];
     for(const [i,j,r] of dots){
       let p=Math.min(1,Math.max(0,(t-start-475-r*340)/1250));p=p*p*(3-2*p);
       const arc=Math.sin(p*Math.PI);c.fillRect(i+(tx-i)*p+arc*75*Math.sin(r*4+p*5),j+(ty-j)*p-arc*(100+70*r),2,2);
     }
     if(t-start<2100)requestAnimationFrame(tick);else end()
   }requestAnimationFrame(tick);
 }
 addEventListener('hashchange',()=>location.reload());
 return {forget,get open(){return panel.open},draw(t,rotation,blend,dim){
   group.rotation.y=rotation;group.updateMatrixWorld();
   const visibility=(1-blend)*(1-dim);
   group.visible=visibility>.005;if(!group.visible)return;const occupied=[];
   for(const n of nodes.values()){
     const k=motion?64:Math.min(64,Math.max(0,Math.floor((performance.now()-n.born)/15)));
     const factor=profile(document.body.dataset.structure*1,n.pts[64].y);
     n.line.scale.set(factor,1,factor);n.star.position.copy(n.pts[k]).multiply(n.line.scale);n.line.geometry.setDrawRange(0,k+1);
     n.line.material.opacity=.54*visibility/Math.max(1,stars.length/36);
     const point=n.star.position.clone().applyMatrix4(group.matrixWorld);
     const front=point.z>-.08||n.highlight>performance.now();point.project(camera);
     const x=(1+point.x)*innerWidth/2,y=(1-point.y)*innerHeight/2;
     const near=occupied.some(p=>(x-p[0])**2+(y-p[1])**2<22**2);
     n.canPick=front&&!near&&k>0&&visibility>.8&&n.id!==lifted;
     if(n.canPick)occupied.push([x,y]);
     const seen=n.data.seen;
     n.star.visible=front&&!near&&k>0; n.line.visible=stars.length<50||n.canPick;
     n.star.material.opacity=n.id===lifted?0:visibility*(k?1:0)*(front?(near?.25:1):.13)*(seen?.72:.83+.16*Math.sin(t*2+n.g*19));
     n.star.scale.setScalar((seen?.38:.55)/Math.max(1,Math.sqrt(stars.length/45)));
   }
 },pick(x,y){if(!owner||busy||!group.visible)return false;let closest=innerWidth<700?26:19,hit=null;for(const [id,n] of nodes){if(!n.canPick)continue;const [u,v]=screen(n),d=Math.hypot(u-x,v-y);if(d<closest){hit=id;closest=d}}if(hit)unbox(hit);return !!hit},
 dispose(){clearInterval(poll);nodes.forEach(n=>n.free());scene.remove(group)}};
}
