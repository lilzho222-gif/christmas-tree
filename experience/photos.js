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
 function dispose(){space.dispose();dead=true;clear();geo.dispose();material.dispose();scene.remove(cloud,aura);auraMat.dispose();cache.clear()}
 function setLow(v){low=v}
 function target(key,slot,rotation,t){
   const rect=u['rect'+slot].value;
   if(typeof key==='string'){rect.set(0,0);return key==='tree'?rotation:key==='box'?.41+.35*sin(t*.55)+rotation*.18:.15*sin(t*.64)+.29*sin(rotation)}
   const h=2*camera.position.z/camera.projectionMatrix.elements[5],w=h*camera.aspect;
   const scale=Math.min(h*(.59+.105*zoom),w*(.8+.1*zoom)/key.ratio);
   rect.set(scale*key.ratio,scale);u['map'+slot].value=key.map;
   return 0;
 }
 const space=afterglow(T,scene,camera,low,entries);
 function update(t,blend,rotation,dt,mode,quality=1){
   space.update(t,dt,mode,blend,zoom,rotation,quality);
   if(mode==='finale')mode='tree';
   const desired=selected>=0?entries[selected]:mode==='galaxy'?entries[active]||'santa':mode;
   if(desired===from&&phase<1){
     [to,from]=[from,to];phase=1-phase;setup(from,'start');setup(to,'end');
   }
   if(desired!==to&&phase>=1){
     from=to;to=desired;phase=0;
     setup(from,'start');setup(to,'end');
   }
   phase=Math.min(1,phase+dt/(motion?.15:desired===to?1.18:.38));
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
   return {space,stir,giftIndex:id=>entries.findIndex(e=>e.file?.giftId===id),get giftIds(){return entries.map(e=>e.file?.giftId).filter(Boolean)},get currentGift(){return entries[selected]?.file?.giftId},shift,get active(){return active;},add,update,pick,hover,focus,back,next,remove,clear,dispose,setLow,
    get demoOnly(){return entries.length>0&&entries.every(item=>!item.file);},
    get count(){return entries.length;},get selected(){return selected;}};
}

// A single field shared by the four sculptures and the open-ended finale.
function afterglow(T,scene,camera,low,entries){
 const group=new T.Group();scene.add(group);
 const N=low?14500:36000,stars=new Float32Array(N*3);
 for(let i=0;i<N*3;i++)stars[i]=Math.random();
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(stars,3));
 const u={t:{value:0},weight:{value:0},aspect:{value:1},hue:{value:new T.Color()},shade:{value:new T.Color()},key:{value:0},push:{value:new T.Vector2()}};
 const field=new T.Points(geom,new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float t,weight,aspect,key;uniform vec3 hue,shade;uniform vec2 push;varying vec4 ink;
 void main(){
   float a=position.x,b=position.y,c=position.z;
   float lane=floor(b*6.)/6.,s=a*2.-1.,f=s*3.6+t*.58+lane*5.;
   float r=fract(b*6.)-.5,depth=12.+4.*sin(f*.72);
   vec2 p;
   float size=2.1+pow(c,7.)*3.4,alpha=.92;
   if(c<.39){
     p=vec2(s*1.2,2.28*b-1.14)+.038*vec2(sin(t*.43+70.*c),cos(t*.6+a*7.));
     depth=14.+c*28.;size=1.+4.*pow(fract(c*120.),8.);alpha=.34+.29*sin(t*2.+b*300.);
   }else{
     float arc=sin(f*.75+key*.9);
     vec2 comet=vec2(1.22*s,.38*arc+.35*s+.32*(lane-.5)+.066*sin(2.*f));
     vec2 orbit=vec2((.53+.55*lane)*cos(f),(.57+.25*lane)*sin(f)+.16*cos(f*3.+t*.5));
     float spiral=.5+.5*cos(key*2.48);
     p=mix(comet,orbit,spiral*.89);
     if(c>.84){
       p=vec2(s*1.22,.74*sin(f*.47+key*.61)+.27*cos(f*.81));
       depth=5.+1.8*sin(f);size=1.6+pow(fract(c*45.),10.)*6.;alpha=.39;
     }
     p+=vec2(sin(f+r*5.),cos(f*.81+r*2.))*(r*r*r*2.1+.009*sin(c*81.+t));
     alpha*=.54+.45*sin(6.*a+lane*62.+t*.95);
     alpha*=.25+.75*smoothstep(.14,.61,length(p*vec2(1.24,1.)));
   }
   p+=push*1.4/depth;
   vec2 lens=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
   gl_Position=projectionMatrix*vec4(p*depth/lens,-depth,1.);
   gl_PointSize=size;
   ink=vec4(mix(hue,shade,.5+.5*sin(a*5.+lane*3.+t*.38)),alpha*weight);
 }`,fragmentShader:`varying vec4 ink;void main(){vec2 p=gl_PointCoord*2.-1.;gl_FragColor=vec4(ink.rgb,ink.a*exp(-3.2*dot(p,p)));}`}));
 field.frustumCulled=false;field.renderOrder=5;group.add(field);
 const veil=new T.Points(geom,new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:field.material.vertexShader.replace('gl_PointSize=size;','gl_PointSize=min(32.,size*7.);'),
   fragmentShader:field.material.fragmentShader.replace('ink.a*exp','.023*ink.a*exp')}));
 veil.frustumCulled=false;veil.renderOrder=4;group.add(veil);
 const palette={santa:[0xff7349,0xffde95,0],deer:[0x4ccef7,0xffce65,1],box:[0xff6297,0xffb952,2],flake:[0x78ceff,0xc297fc,3],galaxy:[0x6689ff,0xffc579,4],finale:[0x65ceff,0xf090dd,5]};
 const stills=new Map(),tiles=[],labels=[];
 const tmp=new T.Color(),cursor=new T.Vector2();
 let open=0,chosen=null,over=null,scroll=0;
 const pool=new T.BufferGeometry(),data=new Float32Array((low?72000:165000)*3);
 for(let i=0;i<data.length/3;i++){data[3*i]=(.5+i*.754877666)%1;data[3*i+1]=(.5+i*.569840291)%1;data[3*i+2]=Math.random()}
 pool.setAttribute('position',new T.BufferAttribute(data,3));
 function snapshot(name,source){
   if(stills.has(name)||name==='galaxy')return;
   const map=new T.CanvasTexture(raster(source,850));map.generateMipmaps=false;map.minFilter=T.LinearFilter;
   stills.set(name,{map,scene:!name.startsWith("print"),ratio:source.width/source.height});
 }
 function setup(){
   for(const item of tiles){group.remove(item);item.material.dispose()}tiles.length=0;
   if(entries.length<8){
     for(let i=0;i<3;i++)if(!stills.has('print'+i))snapshot('print'+i,i===2?crystalPrint():winterPrint(i));
   }
   const list=[...entries,...stills.values()].slice(0,Math.max(8,entries.length));
   for(const entry of list){
     const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{scenePrint:{value:entry.scene?1:0},pic:{value:entry.map},time:{value:0},span:{value:new T.Vector2()},size:{value:1},amount:{value:0},light:{value:1},limit:{value:0}},
     vertexShader:`uniform float scenePrint;uniform sampler2D pic;uniform vec2 span;uniform float time,size,amount,light,limit;varying vec4 tint;
     void main(){
       vec2 st=position.xy;float seed=position.z;
       float k=smoothstep(0.,.83,amount-.16*seed);
       vec3 p=vec3((st-.5)*span,0.);
       float a=6.28*seed+time*.4;
       float wind=(1.-k)*2.+smoothstep(.961,1.,seed)*.18*(.6+.4*sin(a+st.y*7.));
       p+=vec3(cos(a),sin(a),cos(a*3.))*wind;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       gl_PointSize=size*(.9+.2*seed);
       tint=texture2D(pic,st);tint.rgb*=light+.055*sin(a*8.);
       if(scenePrint>.5){
         float l=max(tint.r,max(tint.g,tint.b));
         tint.a*=smoothstep(.25,.56,l)*(1.-smoothstep(.32,.49,length(st-.5)));
       }
       tint.a*=k*step(float(gl_VertexID),limit);
     }`,
     fragmentShader:`varying vec4 tint;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.||tint.a<.01)discard;gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.41,1.,r)));}`});
     const dots=new T.Points(pool,mat);dots.userData={entry,f:0};dots.frustumCulled=false;dots.renderOrder=11;
     dots.onBeforeRender=r=>{const v=mat.uniforms;pool.setDrawRange(0,v.limit.value);v.size.value*=r.getPixelRatio()};
     tiles.push(dots);group.add(dots);
   }
   chosen=over=null;
 }
 for(const line of ['愿你岁岁平安','今夜，星光为你停留','愿每次想念都有回音','圣诞快乐']){
   const label=document.createElement('span');label.textContent=line;label.hidden=true;
   label.style.cssText='position:fixed;top:0;left:0;color:#ffebbf;pointer-events:none;font:clamp(13px,1.32vw,23px) SimSun,serif;text-shadow:0 1px 5px #000,0 1px 8px #000;letter-spacing:.12em;white-space:nowrap';
   document.body.append(label);labels.push(label);
 }
 const wide=[[0,.015,.36,.43],[-.66,.41,.254,.285],[.64,-.37,.28,.31],[-.62,-.44,.245,.29],[.62,.49,.23,.26],[-.22,.685,.17,.15],[.22,-.67,.18,.16],[-.845,-.015,.085,.126],[.838,.095,.085,.13]];
 const tall=[[0,.04,.82,.28],[-.46,.56,.39,.173],[.47,-.49,.39,.18],[-.47,-.49,.38,.18],[.46,.56,.37,.173],[-.77,.875,.135,.06],[.77,-.787,.135,.055],[.77,.875,.135,.06],[-.77,-.787,.135,.055]];
 function update(time,dt,mode,blend,dim,rotation,quality){
   const mix=1-Math.exp(-dt*3.9),final=mode==='finale',arr=palette[mode]||palette.santa;
   u.t.value=time;u.key.value+=(arr[2]-u.key.value)*mix;u.push.value.lerp(cursor,mix);
   for(const [i,key] of ['hue','shade'].entries())u[key].value.lerp(tmp.set(arr[i]).convertLinearToSRGB(),mix);
   u.weight.value=blend*(1-.8*dim)*(final?1.19:1);
   veil.visible=field.visible=blend>.002;geom.setDrawRange(0,Math.floor(N*quality));
   open=Math.max(0,Math.min(1,open+dt*(final?.78:-1.9)));
   const portrait=camera.aspect<.89,slots=portrait?tall:wide;
   const lens=camera.projectionMatrix.elements,screen=(z)=>2*(camera.position.z-z)/lens[5];
   for(const [i,dots] of tiles.entries()){
     const d=dots.userData,m=dots.material.uniforms,hero=chosen===dots;
     dots.visible=open>0;if(!dots.visible)continue;
     d.f+=((hero?1:0)-d.f)*mix;
     const f=d.f,[xx,yy,w,h]=slots[i],p=time*(.142+i*.013)+i*2.4+scroll;
     const z=(i===0?1:-.65-i*.44)+.58*cos(p)+4*f;
     const x=(xx+.032*sin(p)+cursor.x*(.016+i*.002))*(1-f),y=(yy+.039*cos(p*1.31)+cursor.y*.023)*(1-f);
     const ratio=d.entry.ratio,scale=(d.entry.scene&&!hero?1.17:1)*Math.min((w+(.86-w)*f)*camera.aspect/ratio,h+(.69-h)*f)*(over===dots&&!chosen?1.045:1);
     const sy=screen(z);dots.position.set(x*sy*camera.aspect*.5,y*sy*.5,z);
     d.bounds=[x,y,scale*ratio/camera.aspect,scale];
     m.span.value.set(sy*scale*ratio,sy*scale);
     const pixels=scale*innerHeight,cap=low?72000:165000;
     const count=Math.max(1300,Math.min(cap,Math.round(pixels*pixels*ratio*.72*quality)));
     m.limit.value=count;m.size.value=Math.max(1.48,2.05*pixels*Math.sqrt(ratio/count));
     m.time.value=time+i;m.amount.value=open;
     m.light.value=chosen&&!hero?.17:i&&!hero?.86:1.04;
     dots.renderOrder=hero?22:i?11:13;
   }
   labels.forEach((sprite,i)=>{
     sprite.hidden=!open||!!chosen||(portrait&&i>=2);
     if(sprite.hidden)return;
     const [x,y]=(portrait?[[0,.827],[0,-.748]]:[[-.585,-.025],[.58,.056],[-.31,-.66],[.32,.74]])[i];
     sprite.style.transform='translate('+((1+x+.024*sin(time*.32+i))*50)+'vw,'+((1-y+.018*cos(time*.4+i))*50)+'vh) translate(-50%,-50%)';
     sprite.style.opacity=open*(.84+.15*sin(time*.81+i));
   })
 }
 function hit(p){return tiles.find(o=>{if(!o.userData.bounds)return false;const [x,y,w,h]=o.userData.bounds;return Math.abs(p.x-x)<w&&Math.abs(p.y-y)<h})}
 return {setup,snapshot,update,hover(p){if(p)cursor.set(p.x,p.y);over=p&&hit(p);return !!over},pick(p){chosen=chosen?null:hit(p)},move(dx){scroll+=dx*.007},dispose(){
   scene.remove(group);pool.dispose();veil.material.dispose();field.material.dispose();geom.dispose();tiles.forEach(o=>o.material.dispose());labels.forEach(o=>o.remove());stills.forEach(s=>s.map.dispose());
 }};
}
/* Original winter prints used by the unattended exhibition. No network requests. */
function winterPrint(index) {
  const formats = [[900, 620], [620, 850], [760, 760]];
  const [w, h] = formats[index];
  const palettes = [
    ['#1b343c', '#e2bfa2', '#e6dcca', '#768e89', '#344f50', '#182f35'],
    ['#172534', '#ddaf86', '#eac9a0', '#8b8e84', '#505d5d', '#273c40'],
    ['#3b5355', '#e3cea8', '#f2dfb1', '#8eaaaa', '#516d6d', '#273f43']
  ];
  const [sky, horizon, moon, far, mid, near] = palettes[index];
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  let seed = (index + 1) * 12439;
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  const gradient = ctx.createLinearGradient(0, 0, 0, h * .79);
  gradient.addColorStop(0, sky); gradient.addColorStop(1, horizon);
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = moon;
  ctx.beginPath(); ctx.arc(w * [.71,.31,.61][index], h * [.31,.27,.3][index], w * .055, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 55; i++) {
    ctx.globalAlpha = rand() * .55; ctx.fillRect(rand() * w, rand() * h * .4, 1.7, 1.7);
  }
  ctx.globalAlpha = 1;
  function ridge(base, amplitude, color, snow) {
    const peaks = [];
    for (let j = -1; j < 9; j++) peaks.push([j * w / 7, (base - rand() * amplitude) * h]);
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-w, h);
    peaks.forEach(p => ctx.lineTo(...p)); ctx.lineTo(w * 1.2, h); ctx.closePath(); ctx.fill();
    if (snow) for (let j = 1; j < peaks.length - 1; j++) {
      const [x, y] = peaks[j], [lx, ly] = peaks[j-1], [rx, ry] = peaks[j+1];
      if (y >= ly || y >= ry) continue;
      ctx.fillStyle = moon; ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + (rx-x)*.52, y+(ry-y)*.52);
      ctx.lineTo(x + w*.012, y + h*.025);
      ctx.lineTo(x - w*.012, y + h*.048);
      ctx.lineTo(x+(lx-x)*.43, y+(ly-y)*.43); ctx.closePath(); ctx.fill();
    }
  }
  ridge(.66,.28,far,true); ridge(.78,.16,mid,false);
  const lake = ctx.createLinearGradient(0, h*.69, 0, h);
  lake.addColorStop(0, horizon); lake.addColorStop(1, far);
  ctx.fillStyle = lake; ctx.fillRect(0,h*.765,w,h*.235);
  for (let i=0;i<170;i++) {
    ctx.fillStyle = rand()>.4 ? moon : mid; ctx.globalAlpha=.12+rand()*.22;
    ctx.fillRect(rand()*w,(.77+rand()*.23)*h,w*(.004+rand()*.07),1.4);
  }
  ctx.globalAlpha=1;
  function pine(x, y, length) {
    ctx.fillStyle=near; ctx.beginPath(); ctx.moveTo(x,y-length);
    for(let j=1;j<=8;j++) {
      const f=j/8;
      ctx.lineTo(x+length*(.02+.155*f),y-length+length*f);
      ctx.lineTo(x+length*.062*f,y-length+length*f*.96);
    }
    ctx.lineTo(x-length*.15,y);
    for(let j=8;j>=1;j--){
      const f=j/8;
      ctx.lineTo(x-length*(.02+.155*f),y-length+length*f);
      ctx.lineTo(x-length*.052*f,y-length+length*(f-.1));
    }
    ctx.closePath();ctx.fill();
  }
  const opposite = index===1;
  for(let i=0;i<70;i++) {
    let f=rand(); const y=(.8+.21*f)*h;
    const x=(opposite ? 1-f*.48 : f*.48)*w;
    pine(x,y,(.03+.27*(1-f)*rand())*h);
  }
  for(let i=0;i<12000;i++){
    ctx.fillStyle=i%2?'#fff':'#182027';ctx.globalAlpha=.035;ctx.fillRect(rand()*w,rand()*h,1.5,1.5);
  }
  ctx.globalAlpha=1;
  return canvas;
}

// An original macro study, drawn once for the unattended exhibition.
function crystalPrint(){
  const card=document.createElement('canvas');card.width=card.height=1024;
  const ctx=card.getContext('2d');
  let n=782;const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  const glow=(x,y,r,c)=>{
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  };
  ctx.fillStyle='#120e15';ctx.fillRect(0,0,1024,1024);
  glow(190,50,990,'#a44d19cb');glow(930,950,670,'#3d728d85');
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<126;i++){
    const x=rand()*1024,y=rand()*1024,r=rand()**3*65+3;
    if(Math.hypot(x-512,y-512)<346)continue;
    glow(x,y,r*2.3,'#ee7d203b');
    ctx.fillStyle=i%5?'#ffc65c39':'#faecac59';
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  ctx.translate(512,524);
  const cut=(x,y,len,angle,width)=>{
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    for(const sign of [-1,1]){
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(sign*width,-len*.37);ctx.lineTo(0,-len);ctx.closePath();
      ctx.fillStyle=sign===1?'#ffedbbac':'#ffc86648';ctx.fill();
      ctx.strokeStyle='#fff4d3';ctx.lineWidth=1.8;ctx.stroke();
    }
    ctx.restore();
  };
  ctx.fillStyle='#ffecc9';ctx.fillRect(-1,-524,2,135);
  for(let i=0;i<6;i++){
    cut(0,0,396,0,21);cut(0,0,192,Math.PI/6,28);
    for(const side of [-1,1])for(let j=0;j<4;j++)
      cut(0,-84-j*62,182-28*j,side*.81,12-j);
    for(let j=0;j<34;j++)glow(rand()*20-10,-rand()*385,rand()*11+2,'#fffbd0bc');
    glow(0,-396,57,'#ffe7aebf');ctx.rotate(Math.PI/3);
  }
  glow(0,0,160,'#ffcf83bf');return card;
}
