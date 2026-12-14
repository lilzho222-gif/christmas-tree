async function decodePhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally { URL.revokeObjectURL(url); }
}

function raster(source,limit) {
  const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height;
  const ratio=Math.min(1,limit/Math.max(w,h));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
  const context=canvas.getContext('2d');
  context.imageSmoothingQuality='high';
  context.drawImage(source,0,0,canvas.width,canvas.height);
  return canvas;
}

// Weighted surface samplers, in world units. Every target uses the same particle indices.
const tau=2*Math.PI,{cos,sin,sqrt}=Math;
function sculpt(name,n){
 let state=8162;const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const patches=[];let sum=0;
 const add=(w,col,fn)=>patches.push({end:sum+=w,col,fn});
 const white=[1,.91,.72],red=[1,.14,.085],gold=[1,.66,.19],chestnut=[.86,.43,.17],ink=[.045,.025,.04],skin=[1,.61,.4],blue=[.48,.83,1];
 function orb(c,x,y,z,w,h=w,d=w,angle=0,k=1){
   add((w*h+w*d+d*h)*k,c,()=>{
     const a=rand()*tau,v=rand()*2-1,r=sqrt(1-v*v),u=cos(a)*r*w,b=v*h;
     return [x+u*cos(angle)-b*sin(angle),y+b*cos(angle)+u*sin(angle),z+sin(a)*r*d,.49+.49*Math.max(0,sin(a)*r*.78+v*.54-.31*cos(a)*r)];
   })
 }
 function line(c,a,b,r,end=r,k=1){
   const [x,y,z]=b.map((v,i)=>v-a[i]),l=Math.hypot(x,y,z),q=Math.hypot(x,y)||.0001;
   add(l*(r+end)*k,c,()=>{
     const t=rand(),u=rand()*tau,s=r+(end-r)*t,v=s*cos(u),w=s*sin(u);
     return [a[0]+x*t-y/q*v-x*z/(l*q)*w,a[1]+y*t+x/q*v-y*z/(l*q)*w,a[2]+z*t+q/l*w,.7+.29*sin(u)];
   });
 }
 if(name==='santa'){
   for(const s of [-1,1]){
     orb(red,.46*s,-1.66,0,.39,.7,.42);
     orb(ink,.53*s,-2.21,.16,.51,.29,.54);
     orb(white,.48*s,-1.94,.04,.39,.115,.41);
     const hand=s===1?[1.66,.79,.15]:[-1.24,-.82,.46];
     const elbow=[1.34*s,-.1,.04];
     line(red,[s*.69,-.08,0],elbow,.39,.32);
     line(red,elbow,hand,.32,.25);
     orb(white,...hand,.33,.16,.34,-s*.32);
     orb(red,hand[0]+s*.09,hand[1]+s*.31,.18,.248,.32,.27,-.3);
     orb(red,hand[0]-.19*s,hand[1]+s*.23,.33,.124,.19,.14,.49*s);
   }
   orb(red,0,-.65,0,1.13,1.23,.89);
   orb(ink,0,-.88,.035,1.154,.24,.94);
   orb(white,0,-1.44,.04,.998,.235,.79);
   for(const s of [-1,1]){
     line(gold,[-.24,-.88+.16*s,1],[.24,-.88+.16*s,1],.039);
     line(gold,[s*.24,-1.04,1],[s*.24,-.72,1],.039);
   }
   orb(skin,0,.99,.02,.87,.88,.82);
   orb(white,0,.36,.58,.82,.79,.43);
   for(let i=-4;i<=4;i++)orb(white,i*.18,.02+.033*i*i,.79-.021*i*i,.226,.45,.24,-i*.105);
   for(const s of [-1,1]){
     orb(white,s*.76,.93,.39,.17,.44,.24);
     orb(ink,s*.306,1.11,.883,.106,.13,.092);
     orb(white,s*.31-.024,1.148,.974,.024);
     orb(white,s*.35,1.321,.77,.212,.066,.084,-s*.16);
     orb([1,.29,.22],s*.51,.857,.715,.149,.099,.096);
     orb(white,s*.26,.61,1.028,.35,.165,.194,-s*.29);
   }
   orb(ink,0,.364,1.04,.16,.107,.058);
   orb([1,.36,.22],0,.853,.98,.196,.145,.17);
   line(red,[0,1.48,0],[-.34,2.36,-.04],.84,.45);
   line(red,[-.34,2.36,-.04],[-1.15,1.62,.03],.44,.08);
   orb(red,-.34,2.34,-.04,.44,.38,.46);
   orb(white,-1.17,1.51,.12,.283);
   orb(white,0,1.566,.06,.969,.228,.873,-.028);
 }else if(name==='deer'){
   orb(chestnut,-.29,-.41,0,1.49,.67,.58,.09);
   orb(white,-1.67,-.047,0,.39,.154,.19,-.65);
   line(chestnut,[.61,-.48,0],[1.2,.97,0],.58,.289);
   orb(gold,1.33,.96,.03,.58,.402,.36,-.1);
   orb(white,1.79,.88,.06,.337,.214,.255);
   orb(red,2.089,.949,.12,.135);orb(ink,1.495,1.078,.365,.071);
   orb(chestnut,.9,1.22,.07,.367,.12,.136,-.55);
   line(red,[.76,.36,.05],[1.2,.18,.05],.274,.25);orb(gold,1.39,.045,.25,.13);
   for(let s of [-1,1]){
     const x=1.14+s*.12;
     const joint=[x-.36,1.83,s*.16];
     line(white,[x,1.24,s*.16],joint,.08,.055);
     line(white,joint,[x-.69+s*.37,2.52,s*.33],.06,.014);
     line(white,joint,[x+.18+s*.18,2.27,s*.22],.056,.014);
     line(white,[x-.17,1.57,s*.16],[x-.97,1.99+s*.24,s*.23],.051,.015);
     for(const side of [-1,1]){
       const hip=[-.27+side*.92,-.57,s*.24],knee=[hip[0]+.36*s+side*.21,-1.37+.33*s,s*.25],toe=[knee[0]-.23+side*.31,-2.25+.31*s,s*.29];
       line(chestnut,hip,knee,.251,.104);line(gold,knee,toe,.103,.042);orb(white,...toe,.123,.066,.09,.4);
     }
   }
 }else if(name==='box'){
   function box(c,w,h,d,y,k){
     for(let i=0;i<3;i++)for(let s of [-1,1])add([h*d,w*d,w*h][i]*k,c,()=>{
       const q=[rand()-.5,rand()-.5,rand()-.5];q[i]=s*.5;
       return [q[0]*w,q[1]*h+y,q[2]*d,[.6,1,.87][i]];
     })
   }
   box([.83,.07,.09],3,2.48,2.8,-.71,.73);box(red,3.24,.51,3,.68,.45);
   box(gold,.38,2.923,3.039,-.488,.19);box(gold,3.27,2.93,.38,-.483,.16);
   for(const s of [-1,1]){
     for(let j=0;j<29;j++){
       const p=i=>[s*(.68-.68*cos(i*tau/29)),1.02+.46*(1-cos(i*tau/29))+.386*sin(i*tau/29),.16*sin(i*tau/29)];
       line(white,p(j),p(j+1),.061);
     }
     for(let h of [-1.96,.43,.94])line(gold,[-1.6,h,1.51*s],[1.6,h,1.51*s],.019);
     line(gold,[s*1.51,-1.95,1.42],[s*1.51,.44,1.42],.018);
   }
   orb(white,0,1.09,.14,.26);
 }else if(name==='flake'){
   for(let i=0;i<6;i++){
     const a=tau*i/6,p=(r,w=0)=>[sin(a)*r+cos(a)*w,cos(a)*r-sin(a)*w,0];
     line(blue,p(0),p(2.62),.084,.04);orb(white,...p(2.62),.096);
     for(let s of [-1,1]){
       for(let r of [1.23,1.76,2.12])line(white,p(r),p(r+.415,s*(2.9-r)*.37),.067,.023);
       line(blue,p(1.17),p(.58,s*.336),.047);
       line(white,p(.37),p(.58,s*.336),.031);
     }
   }
 }else{
   add(1,gold,()=>{const h=Math.sqrt(rand()),a=tau*rand(),r=(.06+1.82*h**.78)*(.62+.38*rand());return [cos(a)*r,2.65-h*5.51,sin(a)*r,.4+rand()*.6]});
 }
 const pos=new Float32Array(n*3),rgb=new Float32Array(n*3);
 for(let i=0;i<n;i++){
   let lo=0,hi=patches.length-1,r=rand()*sum;
   while(lo<hi){const m=(lo+hi)>>1;if(patches[m].end<r)lo=m+1;else hi=m}
   const patch=patches[lo],p=patch.fn(),b=p[3]*(.79+.36*rand());
   for(let j=0;j<3;j++){pos[i*3+j]=p[j];rgb[i*3+j]=patch.col[j]*b}
 }
 return {pos,rgb};
}
export function createPhotos(T,scene,camera,{low=false,motion=false}={}){
 const entries=[],cache=new Map(),n=low?150000:440000;
 let active=0,selected=-1,epoch=0,dead=false,adding=0,from='tree',to='tree',phase=1,zoom=0;
 const u={},geo=new T.BufferGeometry();
 const seeds=new Float32Array(3*n);
 for(let i=0;i<n;i++){
   seeds[i*3]=(.5+i*.7548776662466927)%1;seeds[i*3+1]=(.5+i*.5698402909980532)%1;seeds[i*3+2]=Math.random();
 }
 geo.setAttribute('position',new T.BufferAttribute(seeds,3));
 for(const [k,v] of Object.entries({mapA:null,mapB:null,rectA:new T.Vector2(),rectB:new T.Vector2(),turn:new T.Vector2(),phase:1,clock:0,height:800,zoom:0,count:n,wind:new T.Vector3(90,90,0),density:1}))u[k]={value:v};
 const material=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:true,depthTest:true,
 vertexShader:`
   attribute vec3 startP,endP,startC,endC;
   uniform sampler2D mapA,mapB;
   uniform vec2 rectA,rectB,turn;
   uniform float phase,clock,height,zoom,count,density;
   uniform vec3 wind;
   varying vec4 tint;varying float shine;
   vec3 rotateY(vec3 p,float angle){p.xz=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p.xz;return p;}
   void main(){
     vec2 st=position.xy;
     float id=position.z;
     float lane=floor(st.x*7.)*.8976;
     float delay=.13*id+.12*st.y;
     float t=smoothstep(delay,.76+delay,phase),wave=sin(3.14159265*t);
     vec3 a=rotateY(startP,turn.x),b=rotateY(endP,turn.y);
     vec4 ca=vec4(startC,1.),cb=vec4(endC,1.);
     float pic=0.,pitch=0.;
     if(rectA.x>0.){a=vec3((st-.5)*rectA,0.);ca=texture2D(mapA,st);pic+=1.-t;pitch+=(1.-t)*sqrt(rectA.x*rectA.y/count);}
     if(rectB.x>0.){b=vec3((st-.5)*rectB,0.);cb=texture2D(mapB,st);pic+=t;pitch+=t*sqrt(rectB.x*rectB.y/count);}
     vec3 p=mix(a,b,t);
     float spin=t*5.4+lane+st.y*1.62+clock*.27;
     vec3 vortex=vec3(cos(spin)*(1.8+st.y*1.25),sin(spin*1.48+lane)*1.76+1.23*(st.y-.5),sin(spin)*2.);
     p=mix(p,vortex,wave*wave*(.74+.245*id));
     p+=wave*vec3(sin(spin+p.y*2.),cos(spin+p.z),sin(p.x*2.+spin))*.35;
     float drift=sin(clock*1.2+id*42.+p.y*2.);
     // Small independent streams peel away along the advancing wave, then rejoin the image.
     float ridge=st.x+.12*sin(st.y*5.+clock*.72)-.5-.56*sin(clock*.62);
     float free=pic*(1.-zoom)*smoothstep(.78,.995,id)*(.13+.87*exp(-18.*ridge*ridge));
     float path=st.y*6.28+clock*.84;
     p+=free*vec3(1.86*cos(path+st.x*2.),.68*sin(path*2.+st.x*4.),1.1*sin(path));
     float dust=smoothstep(.92+.064*zoom,1.,id);
     p+=vec3(cos(lane+clock),drift,sin(lane+clock))*(.004+.34*dust)*(1.-zoom*.8);
     p.z+=pic*(1.-zoom)*.022*drift;
     // Draw strands from the actual coloured samples, with a travelling front.
     float filament=pic*(1.-zoom)*smoothstep(.845,.994,id);
     float side=st.x<.5?-1.:1.;
     float age=filament*(.52+.48*sin(7.*st.y+clock*.94+lane));
     float angle=st.y*5.+lane*.26+.41*clock;
     vec3 tail=vec3(side*(2.8+age*2.28),1.22*sin(angle+age*3.4)+.51*side,.98*cos(angle+age*2.));
     p=mix(p,tail,age);
     vec2 diff=p.xy-wind.xy;
     p.xy+=wind.z*(1.-zoom*.86)*exp(-dot(diff,diff)*1.75)*(diff*.69+vec2(-diff.y,diff.x)*.81);
     vec4 v=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*v;
     // Reserve the near depth range for the photograph so foreground branches never crop it.
     gl_Position.z-=pic*gl_Position.w*.4;
     float px=height*.5*projectionMatrix[1][1]/max(.1,-v.z);
     float glitter=pow(.5+.5*drift,12.)*smoothstep(.81,.99,fract(id*87.));
     vec4 c=mix(ca,cb,t);
     c.rgb=mix(c.rgb,vec3(1.,.76,.37),wave*.72);
     float keep=1.-smoothstep(density*mix(97000.,count,pic),density*mix(104000.,count+1.,pic),float(gl_VertexID));
     float solid=pic*(1.-wave);
     float radius=mix(.014+.011*id+.023*glitter,pitch*(1.87+.5*zoom+.22*id),solid);
     gl_PointSize=clamp(px*radius,1.12,11.);
     float lit=1.13+.06*wave-.13*pic+(.14*drift+glitter*1.7)*(1.-solid*.95);
     tint=vec4(c.rgb*(lit+free*.48+age*1.7)+vec3(.22,.14,.06)*(dust+.47*free)+vec3(.15,.19,.23)*age,c.a*keep*(1.-dust*.52)*(1.-age*.27));
     shine=solid;
   }`,
 fragmentShader:`varying vec4 tint;varying float shine;
 void main(){vec2 d=2.*gl_PointCoord-1.;float r=dot(d,d);if(r>1.||tint.a<.01)discard;
 gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(mix(.15,.58,shine),1.,r)));}`});
 const cloud=new T.Points(geo,material);cloud.frustumCulled=false;cloud.renderOrder=7;scene.add(cloud);
 // A broad, low-energy scatter pass follows the same moving vertices.
 const auraMat=material.clone();auraMat.uniforms=u;auraMat.depthWrite=false;auraMat.blending=T.AdditiveBlending;
 auraMat.vertexShader=material.vertexShader.replace('gl_PointSize=clamp(px*radius,1.12,11.);','gl_PointSize=clamp(px*radius*7.,2.,36.);');
 auraMat.fragmentShader=`varying vec4 tint;varying float shine;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;gl_FragColor=vec4(tint.rgb,.043*exp(-5.*r)*tint.a*(1.-shine));}`;
 const aura=new T.Points(geo,auraMat);aura.renderOrder=8;aura.frustumCulled=false;scene.add(aura);
 const size=new T.Vector2();cloud.onBeforeRender=r=>u.height.value=r.getDrawingBufferSize(size).y;
 function shape(key){
   if(typeof key!=='string')key='tree';
   if(!cache.has(key))cache.set(key,sculpt(key,104001));
   return cache.get(key);
 }
 const buffers={};
 for(const attr of ['startP','endP','startC','endC']){
   buffers[attr]=new T.BufferAttribute(new Float32Array(n*3),3);geo.setAttribute(attr,buffers[attr]);
 }
 function setup(key,prefix){
   const data=shape(key);
   for(const [attr,values] of [['P',data.pos],['C',data.rgb]]){
     const b=buffers[prefix+attr];for(let i=0;i<n;i+=104001)b.array.set(values.subarray(0,(n-i)*3),i*3);b.needsUpdate=true;
   }
 }
 setup('tree','start');setup('tree','end');
 function addImage(source,file){
   const canvas=raster(source,low?960:1600),map=new T.CanvasTexture(canvas);
   map.generateMipmaps=false;map.minFilter=T.LinearFilter;
   entries.push({file,map,ratio:(source.naturalWidth||source.width)/(source.naturalHeight||source.height)});
 }
   async function add(files){
    const generation=epoch,startCount=entries.length;
    let added=0,failed=0,overflow=0;
    adding++;
    try{
      for(const file of Array.from(files)){
        if(dead||epoch!==generation)break;
        if(entries.length>=9){overflow++;continue;}
        if(file.size>40*1024*1024 || /svg/i.test(file.type)){failed++;continue;}
        try{
          const src=await decodePhoto(file);
          if(dead||epoch!==generation)break;
          if(entries.length>=9){overflow++;continue;}
          if(!src.naturalWidth||!src.naturalHeight||src.naturalWidth*src.naturalHeight>100e6){failed++;continue;}
          addImage(src,file);added++;
        }catch{failed++;}
      }
      return {startCount,added,failed,overflow};
    }finally{adding--;}
  }

 function focus(i){if(!entries[i])return false;selected=active=i;return true}
 function back(){selected=-1}
 function shift(d){if(entries.length)active=(active+d+entries.length)%entries.length}
 function next(d=1){if(!entries.length)return false;shift(d);return focus(active)}
 function remove(i=selected){
   if(!entries[i])return;
   const [e]=entries.splice(i,1);e.map.dispose();for(const map of [u.mapA,u.mapB])if(map.value===e.map)map.value=null;if(from===e||to===e){from=to='tree';phase=1;setup('tree','start');setup('tree','end')}
   if(i===selected)back();else if(i<selected)selected--;
   active=Math.min(active,Math.max(0,entries.length-1));
 }
 function clear(){epoch++;while(entries.length)remove(entries.length-1);active=0;back()}
 function dispose(){dead=true;clear();geo.dispose();material.dispose();scene.remove(cloud,aura);auraMat.dispose();cache.clear()}
 function setLow(v){low=v}
 function target(key,slot,rotation,t){
   const rect=u['rect'+slot].value;
   if(typeof key==='string'){rect.set(0,0);return key==='tree'?rotation:key==='box'?.41+.35*sin(t*.55)+rotation*.18:.15*sin(t*.64)+.29*sin(rotation)}
   const h=2*camera.position.z/camera.projectionMatrix.elements[5],w=h*camera.aspect;
   const scale=Math.min(h*(.59+.105*zoom),w*(.8+.1*zoom)/key.ratio);
   rect.set(scale*key.ratio,scale);u['map'+slot].value=key.map;
   return 0;
 }
 function update(t,blend,rotation,dt,mode){
   const desired=selected>=0?entries[selected]:mode==='galaxy'?entries[active]||'santa':mode;
   if(desired===from&&phase<1){
     [to,from]=[from,to];phase=1-phase;setup(from,'start');setup(to,'end');
   }
   if(desired!==to&&phase>=1){
     from=to;to=desired;phase=0;
     setup(from,'start');setup(to,'end');
   }
   phase=Math.min(1,phase+dt/(motion?.15:desired===to?1.83:.44));
   aura.visible=cloud.visible=!(to==='tree'&&phase===1);
   if(!cloud.visible){zoom=0;aura.visible=false;return;}
   zoom+=((selected>=0?1:0)-zoom)*(1-Math.exp(-dt*3.1));
   const photo=typeof to!=='string'||typeof from!=='string'&&phase<1;
   geo.setDrawRange(0,photo?n:104000);aura.visible=!photo;
   u.turn.value.set(target(from,'A',rotation,t),target(to,'B',rotation,t));
   u.phase.value=phase;u.clock.value=t;u.zoom.value=zoom;u.wind.value.z*=Math.exp(-dt*2.6);
   u.density.value=low&&n>150000&&!photo?.66:1;
   cloud.scale.setScalar(1);
   aura.scale.copy(cloud.scale);
 }
 function stir(p){
   if(!p||motion)return;
   const temp=new T.Vector3(p.x,p.y,.5).unproject(camera).sub(camera.position);
   temp.multiplyScalar(-camera.position.z/temp.z).add(camera.position);u.wind.value.set(temp.x,temp.y,1);
 }
 function hover(p){
   stir(p);if(!p||typeof to==='string')return false;
   const world=new T.Vector3(p.x,p.y,.5).unproject(camera).sub(camera.position);
   world.multiplyScalar(-camera.position.z/world.z).add(camera.position);
   return Math.abs(world.x)<u.rectB.value.x*.5&&Math.abs(world.y)<u.rectB.value.y*.5
 }
 function pick(p){if(hover(p))return focus(active);return false}
   return {stir,giftIndex:id=>entries.findIndex(e=>e.file?.giftId===id),get giftIds(){return entries.map(e=>e.file?.giftId).filter(Boolean)},get currentGift(){return entries[selected]?.file?.giftId},shift,get active(){return active;},add,update,pick,hover,focus,back,next,remove,clear,dispose,setLow,
    get demoOnly(){return entries.length>0&&entries.every(item=>!item.file);},
    get count(){return entries.length;},get selected(){return selected;}};
}
