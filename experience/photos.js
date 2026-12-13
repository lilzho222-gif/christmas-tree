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

async function decodePhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally { URL.revokeObjectURL(url); }
}

// A moving tide shared by the grain and the continuous photographic core.
const field = `
  uniform float focus, time;
  float edge(vec2 p){return max(abs(p.x),abs(p.y));}`;
const planeVertex = `
  varying vec2 p;
  void main(){ p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const photoFragment = field+`
  varying vec2 p;
  uniform sampler2D original, preview; uniform float detail;
  uniform float strength;
  void main(){
    vec4 c=mix(texture2D(preview,p*.5+.5),texture2D(original,p*.5+.5),detail);
    gl_FragColor=vec4(c.rgb,c.a*strength);
  }`;
const particleVertex = field+`
  attribute vec4 sampleColor;
  attribute vec3 seed;
  uniform float velocity,opened, strength, pitch, canvasHeight, hover, calm;
  varying vec4 tint;
  void main(){
    vec2 q=uv*2.-1.;
    float rank=edge(q);
    float ripple=.5+.5*sin(seed.z*68.+time*1.8);
    float fringe=smoothstep(.62,1.,rank);
    float release=1.-smoothstep(.02,.95,focus);
    float freeDust=release*fringe;
    float tension=1.-smoothstep(.02,.81,opened);
    float scattered=calm*(tension+freeDust);
    float lane=floor(seed.x*7.)/7.;
    float tide=.5+.5*sin(time*.93+lane*6.28+seed.y*2.);
    float wind=sign(q.x+.14*sin(q.y*5.))*scattered*(.06+seed.y*seed.y*(.48+.42*tide));
    vec3 pos=position;
    pos.x+=wind-.26*velocity*freeDust;
    float stream=.145*sin(4.*pos.x+time*.67+lane+velocity*.45)+.35*pos.x*(lane-.28)+.09*sin(7.*lane+time*.46);
    pos.y=mix(pos.y,stream,smoothstep(.015,.24,abs(wind))*.987)+scattered*(seed.z-.5)*.026;
    pos.z+=scattered*(seed.z-.5)*.21;
    vec4 view=modelViewMatrix*vec4(pos,1.);
    gl_Position=projectionMatrix*view;
    float scale=length(modelViewMatrix[0].xyz);
    float pixelsPerUnit=scale*.5*canvasHeight*projectionMatrix[1][1]/max(.1,-view.z);
    float size=pitch*pixelsPerUnit;
    float grain=(.83+.36*seed.z);
    gl_PointSize=clamp(size*grain*(1.46-.87*freeDust),1.05,15.);
    float light=dot(sampleColor.rgb,vec3(.213,.715,.072));
    float spark=clamp(scattered*1.3,0.,1.)*smoothstep(.6,.99,seed.x)*(.5+.5*ripple);
    vec3 glow=mix(vec3(.64,.82,1.),vec3(1.,.86,.59),seed.y);
    vec3 color=sampleColor.rgb*(1.+.17*(1.-focus)+.12*hover)+(.042+.023*ripple)*(1.-focus);
    color=mix(color,glow,spark);

    float alpha=sampleColor.a*strength*fringe*release*(.18+.72*seed.x)*smoothstep(.04,.19,abs(wind));
    tint=vec4(color,alpha*mix(.48+.52*light,1.,smoothstep(.1,.83,opened)));
  }`;
const particleFragment=`
  varying vec4 tint;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float d=dot(p,p);
    if(d>1.)discard;
    gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.34,1.,d)));
  }`;
// Eight-point caustic and a thin perforated orbit distinguish selectable lights
// from the smaller, decorative lights already on the tree.
const starFragment=`
  varying vec2 p;
  uniform float time, hover, power;
  void main(){
    float r=length(p), pulse=.85+.15*sin(time*2.4);
    float a=atan(p.y,p.x);
    float halo=exp(-6.*r);
    float rays=exp(-abs(p.x*p.y)*177.)*exp(-3.4*r);
    float diagonal=exp(-abs(p.x*p.x-p.y*p.y)*75.)*exp(-6.*r);
    float arc=.68*(1.-smoothstep(.004,.034,abs(r-.46-.04*hover)))*(.72+.28*cos(a*8.+time));
    float points=pow(max(0.,cos(a*8.+time)),18.)*exp(-55.*abs(r-.46));
    float value=(halo*2.3+3.3*rays+1.2*diagonal+arc+points)*pulse;
    vec3 c=mix(vec3(1.,.71,.29),vec3(1.,.98,.87),smoothstep(.45,1.8,value));
    gl_FragColor=vec4(c,power*clamp(value*(1.+hover*.6),0.,1.)*(1.-smoothstep(.7,1.,r)));
  }`;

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

// Each grain uses a stable, jittered location in its source texel.
function sample(THREE,source,w,h,limit) {
  const c=raster(source,limit),nx=c.width,ny=c.height,n=nx*ny;
  const rgba=c.getContext('2d').getImageData(0,0,nx,ny).data;
  const xyz=new Float32Array(n*3),uv=new Float32Array(n*2),color=new Uint8Array(n*4),seed=new Float32Array(n*3);
  let index=0,state=15489;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
      const src=4*(y*nx+x),j=index*3;
      const u=(x+.5+.96*(rand()-.5))/nx,v=1-(y+.5+.96*(rand()-.5))/ny;
      uv[index*2]=u;uv[index*2+1]=v;
      xyz[j]=(u-.5)*w;xyz[j+1]=(v-.5)*h;
      color.set(rgba.subarray(src,src+4),index*4);
      seed[j]=rand();seed[j+1]=rand();seed[j+2]=rand();
      index++;

  }
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.BufferAttribute(xyz,3));
  geom.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  geom.setAttribute('seed',new THREE.BufferAttribute(seed,3));
  geom.setAttribute('sampleColor',new THREE.BufferAttribute(color,4,true));
  return {geom,step:1/Math.max(nx,ny)};
}

export function createPhotos(THREE,scene,camera,{low=false,motion=false,variant='B'}={}) {
  const entries=[],layer=new THREE.Group();
  scene.add(layer);
  const ray=new THREE.Raycaster(),plane=new THREE.Plane(),ndc=new THREE.Vector2();
  const cam=new THREE.Vector3(),direction=new THREE.Vector3(),quat=new THREE.Quaternion();
  const tree=new THREE.Vector3(),orbit=new THREE.Vector3(),hero=new THREE.Vector3();
  const temp=new THREE.Vector3(),buf=new THREE.Vector2(),tilt=new THREE.Euler();
  const {smoothstep,clamp}=THREE.MathUtils;
  let active=0,selected=-1,hovered=-1,epoch=0,dead=false,adding=0;
  const texture=(source,size)=>{
    // Both shaders emit encoded sRGB values directly to the display buffer.
    const map=new THREE.CanvasTexture(raster(source,size));
    map.generateMipmaps=false;map.minFilter=THREE.LinearFilter;
    return map;
  };
  function addImage(source,file){
    const ratio=(source.naturalWidth||source.width)/(source.naturalHeight||source.height);
    const w=Math.min(1,ratio),h=Math.min(1,1/ratio),root=new THREE.Group();
    const thumb=texture(source,low?640:960);
    const data=sample(THREE,thumb.image,w,h,low?110:166);
    const uniforms={};
    for(const [name,value] of Object.entries({
      velocity:0,time:0,focus:0,opened:0,strength:0,pitch:0,canvasHeight:0,hover:0,calm:motion?0:1,
      variant:variant==='A'?0:1,preview:thumb,detail:0,original:thumb,power:0
    })) uniforms[name]={value};
    function material(vertexShader,fragmentShader){
      return new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,
        transparent:true,depthTest:false,depthWrite:false,toneMapped:false});
    }
    const cloud=new THREE.Points(data.geom,material(particleVertex,particleFragment));
    const print=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material(planeVertex,photoFragment));
    const star=new THREE.Mesh(new THREE.PlaneGeometry(1,1),material(planeVertex,starFragment));
    cloud.onBeforeRender=renderer=>{uniforms.canvasHeight.value=renderer.getDrawingBufferSize(buf).y;};
    root.visible=false;root.add(cloud,print,star);layer.add(root);
    entries.push({root,cloud,print,star,uniforms,data,w,h,thumb,file,source:file?null:source,
      high:null,pending:false,alive:true,phase:0,brightness:0,angle:0,age:0});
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
  async function addDemo(){
    if(dead||adding||entries.length)return;
    const generation=epoch;
    const image=new Image();image.src=new URL('./alpine.jpg',import.meta.url).href;
    let first=image;
    try{await image.decode();}catch{first=winterPrint(0);}
    if(dead||generation!==epoch||entries.length||adding)return;
    for(const source of [first,winterPrint(1),crystalPrint()])addImage(source,null);
  }
  async function highResolution(item){
    if(item.high||item.pending)return;
    item.pending=true;
    try{
      const img=item.source||await decodePhoto(item.file);
      if(!item.alive||entries[selected]!==item)return;
      item.high=texture(img,low?1536:2560);
      item.uniforms.original.value=item.high;
    }catch{ /* Decoding can fail under memory pressure; retain the 448px preview. */ }
    finally{item.pending=false;}
  }
  function focus(index){
    if(!Number.isInteger(index)||!entries[index])return false;
    active=index;hovered=-1;selected=index;void highResolution(entries[index]);return true;
  }
  function shift(d){if(entries.length)active=(active+d+entries.length)%entries.length;}
  function back(){selected=-1;}
  function next(delta=1){
    const n=entries.length;
    return n?focus(((selected<0?(delta<0?0:-1):selected)+delta+n)%n):false;
  }
  function onPlane(x,y,d,out){
    plane.setFromNormalAndCoplanarPoint(direction,temp.copy(cam).addScaledVector(direction,d));
    ray.setFromCamera(ndc.set(x,y),camera);ray.ray.intersectPlane(plane,out);
  }
  function update(t,blend,rotation,dt,hide=false){
    const count=entries.length;if(!count)return;
    camera.updateMatrixWorld();camera.getWorldPosition(cam);camera.getWorldDirection(direction);camera.getWorldQuaternion(quat);
    const step=clamp(dt??1/60,0,.15),heightAt=d=>2*d/camera.projectionMatrix.elements[5];
    const depth0=Math.max(3,cam.length()),focusDepth=depth0*.52;
    const portrait=camera.aspect<.86;
    onPlane(0,.025,focusDepth,hero);
    entries.forEach((item,i)=>{
      const {w,h,root,cloud,print,star,uniforms:u,data}=item;
      const chosen=i===selected;
      const fade=motion?1:1-Math.exp(-step*5);
      item.age+=step;
      item.brightness+=((!hide&&(selected<0||chosen)?1:0)-item.brightness)*fade;
      item.phase=clamp(item.phase+(chosen?1:-1)*step/(motion?.16:chosen?2.04:1.46),0,1);
      const f=item.phase,travel=smoothstep(f,0,.98);
      const open=1-(1-blend)*(1-smoothstep(f,0,.57));
      u.hover.value+=((hovered===i?1:0)-u.hover.value)*fade;
      const tier=[.52,.28,.76,.40,.65,.21,.85,.59,.46][i];
      const az=rotation+i*2.399963+.25;
      tree.set(Math.sin(az)*(.11+1.79*tier),2.64-5.62*tier,Math.cos(az)*(.11+1.79*tier));
      const delta=(i-active+count)%count;
      const side=delta===0?0:delta===1?1:delta===count-1?-1:2;
      const a=motion?0:t*.23+i;
      item.distance??=1;item.distance+=((side?.98:.78)-item.distance)*fade;
      const depth=depth0*item.distance;
      const laneIndex=Math.floor((delta-2)/2),laneSign=delta%2?1:-1;
      const ox=side===2?(portrait?laneSign*(.76-.06*laneIndex):-.4+.4*laneIndex):side*(portrait?.31:.754)+.025*Math.sin(a);
      const oy=side===2?(portrait?-.28+.28*laneIndex:laneSign*.62):side*(portrait?-.53:.16)+.028*Math.cos(a);
      item.weight??=side===2?0:side?.48:1;
      item.weight+=((side===2?0:side?.48:1)-item.weight)*fade;
      if(item.ox===undefined){item.ox=ox;item.oy=oy;}
      u.velocity.value=clamp(ox-item.ox,-1,1);item.ox+=(ox-item.ox)*fade;item.oy+=(oy-item.oy)*fade;
      onPlane(item.ox,item.oy,depth,orbit);
      root.position.copy(tree).lerp(orbit,blend);
      root.position.y+=motion?0:Math.sin(blend*Math.PI)*(.22+i%3*.09);
      root.position.lerp(hero,travel);
      root.quaternion.copy(quat);
      const avail=heightAt(depth),heroH=heightAt(focusDepth);
      const size=Math.min(avail*(side===2?.041:side?(portrait?.146:.209):portrait?.322:.51)/h,avail*camera.aspect*(side===2?.052:side?(portrait?.30:.188):portrait?.85:.49)/w);
      item.size??=size;item.size+=(size-item.size)*fade;
      const orbitSize=item.size;
      const heroSize=Math.min(heroH*.68/h,heroH*camera.aspect*(portrait?.88:.79)/w);
      const treeSize=heightAt(depth0)*.075;
      const rest=treeSize+(orbitSize-treeSize)*blend;
      root.scale.setScalar((rest+(heroSize-rest)*travel)*(1+.025*u.hover.value*(1-travel)));
      // Photo depth changes only as a rigid plane. No guessed facial depth maps.
      const lean=(motion?0:1)*blend*(1-travel);
      root.rotation.setFromQuaternion(quat);
      root.rotateY(Math.sin(a)*(side?.105:.023)*lean);
      root.rotateZ(.009*Math.sin(a+i)*lean);
      const m=smoothstep(open,.16,.89),s=item.brightness;
      u.time.value=motion?0:t+i*2.67;u.focus.value=f;u.opened.value=open;
      u.power.value=(1-m+m*(1.-smoothstep(item.weight,0,.34))*.56)*s;u.strength.value=s*m*item.weight;
      star.visible=u.power.value>.001;star.renderOrder=80;
      star.scale.setScalar(1+.13*u.hover.value);
      u.pitch.value=data.step;
      u.detail.value+=((item.high&&chosen?1:0)-u.detail.value)*fade;
      print.visible=cloud.visible=u.strength.value>.001;
      cloud.renderOrder=77;print.renderOrder=chosen?91:side?82:85;
      root.visible=s>.004;
      if(!chosen&&f===0&&item.high&&u.detail.value<.01){
        u.detail.value=0;u.original.value=item.thumb;item.high.dispose();item.high=null;
      }
    });
  }
  function hit(point){
    if(!point||selected>=0)return -1;
    camera.updateMatrixWorld();layer.updateMatrixWorld(true);
    ray.setFromCamera(point,camera);
    let nearest=Infinity,index=-1;
    entries.forEach(({root,star,print},i)=>{
      if(!root.visible)return;
      const p=temp.copy(root.position).project(camera);
      if(p.z<0||p.z>1)return;
      const d=Math.hypot((point.x-p.x)*innerWidth*.5,(point.y-p.y)*innerHeight*.5);
      if(d<nearest&&(d<22||(!star.visible&&ray.intersectObject(print,false).length))){
        nearest=d;index=i;
      }
    });
    return index;
  }
  function hover(point){hovered=hit(point);return hovered>=0;}
  function pick(point){return focus(hit(point));}
  function destroy(item){
    item.alive=false;layer.remove(item.root);
    for(const obj of item.root.children){obj.geometry.dispose();obj.material.dispose();}
    item.thumb.dispose();item.high?.dispose();item.source=null;item.file=null;
  }
  function remove(index=selected){
    if(!Number.isInteger(index)||!entries[index])return false;
    const [item]=entries.splice(index,1);destroy(item);active=Math.min(active,Math.max(0,entries.length-1));hovered=-1;
    if(index===selected)selected=-1;else if(index<selected)selected--;
    return true;
  }
  function clear(){
    epoch++;active=0;selected=hovered=-1;entries.forEach(destroy);entries.length=0;
  }
  function dispose(){dead=true;clear();scene.remove(layer);}
  function setLow(value){low=!!value;}
  return {giftIndex:id=>entries.findIndex(e=>e.file?.giftId===id),get giftIds(){return entries.map(e=>e.file?.giftId).filter(Boolean)},get currentGift(){return entries[selected]?.file?.giftId},shift,get active(){return active;},add,addDemo,update,pick,hover,focus,back,next,remove,clear,dispose,setLow,
    get demoOnly(){return entries.length>0&&entries.every(item=>!item.file);},
    get count(){return entries.length;},get selected(){return selected;}};
}
