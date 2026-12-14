// Snow clearing. Coordinates are shared with the mailbox and the particle atelier.
const tau=Math.PI*2,{sin,cos,pow}=Math;
export function profile(body,y){const p=Math.max(0,Math.min(1,(2.81-y)/5.8));return body===1?.76+.46*sin(Math.PI*p)+.07*sin(p*29):body===2?.62+.29*p+.05*cos(p*23):1}
export function createArt(T,scene,theme,low,d={}){
 let seed=5678;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const root=new T.Group(),tree=new T.Group(),base=new T.Group();root.add(tree,base);scene.add(root);
 const sky=d.sky||0,pal=d.palette||0,glow=[1,.72,1.34][d.light||0];
 const fog=['#546c94','#dc9899','#685c99'][sky],zenith=['#101931','#391e37','#0b0b24'][sky];
 scene.fog=new T.FogExp2(fog,.042);
 const skyColor=new T.Color(zenith),mist=new T.Color(fog),dark=new T.Color('#040817');
 const uniform={strike:{value:new T.Vector4(0,0,0,-50)},clock:{value:0},night:{value:0},mist:{value:mist},topColor:{value:skyColor}};
 const mesh=(group,g,m)=>{const obj=new T.Mesh(g,m);group.add(obj);return obj};
 const dome=mesh(base,new T.SphereGeometry(62,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:uniform,
 vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float clock,night;uniform vec3 topColor,mist;varying vec3 p;
 void main(){vec3 v=normalize(p);float a=clamp(v.y*2.2+.09,0.,1.);
 vec3 sky=mix(mist,topColor,smoothstep(0.,1.,a));
 float w=sin(v.x*6.+clock*.12)+.5*sin(v.x*14.-clock*.21);
 sky+=vec3(.04,.13,.14)*exp(-12.*abs(v.y-.32-.05*w))*(.4+.3*w);
 float moon=length(v-normalize(vec3(-.36,.29,-1.)));
 sky+=vec3(1.,.8,.51)*(.3*exp(-12.*moon)+1.-smoothstep(.035,.037,moon));
 gl_FragColor=vec4(mix(sky,vec3(.002,.005,.016),night*.92),1.);
 #include <colorspace_fragment>
 }`}));
 const amber=new T.Color('#ffb544'),ice=new T.Color('#e2f6ff'),rose=new T.Color('#ed2c36');
 const tone=d.custom?new T.Color(d.tint):new T.Color(['#104632','#a43243','#6293c5'][pal]);
 const accent=d.custom?tone.clone().lerp(amber,.22):pal===2?ice:pal===1?rose:amber;
 const lamps=[[],[]],sprigs=[[],[]],pigment=[[],[]];
 function lamp(g,x,y,z,r,c){lamps[g].push(x,y,z,r,c.r,c.g,c.b,rnd()*tau)}
 function triangle(g,a,b,c,color,k){
   sprigs[g].push(...a,...b,...c);
   for(const f of [.43,.78,1.24])pigment[g].push(color.r*k*f,color.g*k*f,color.b*k*f);
 }
 // Alternate sweeping boughs and upturned tips, with snow on their upper faces.
 function fir(x,y,z,height,g){
   const levels=g?22:14;
   for(let l=0;l<levels;l++){
     const v=(l+.35)/levels,h=y+height*(.06+.91*v),width=height*(.31*pow(1-v,.78)+.008)*(1+.097*sin(l*1.72));
     const count=Math.round((g?23:12)*(1.25-.62*v));
     for(let b=0;b<count;b++){
       const a=tau*(b+rnd()*.37)/count+l*2.4,rad=width*(.77+rnd()*.3)*(g?profile(d.body,h):1);
       const pt=(s,w,r)=>[x+rad*(s*cos(a)-w*sin(a)),h+height*r,z+rad*(s*sin(a)+w*cos(a))];
       const p=pt(.025,0,.027),tip=pt(1,0,-.043);
       const firColor=g?tone:new T.Color('#12304a');
       const light=(.5+.5*cos(a-2.4))*.62+.4;
       triangle(g,p,pt(.5,-.27,-.022),tip,firColor,light*.52);
       triangle(g,p,pt(.5,.27,-.022),tip,firColor,light*.65);
       const snow=rnd()<(g?.24:.86);
       const steps=g?(low?9:13):6;
       for(let j=0;j<steps;j++){
         const s=.22+.77*j/steps,off=.24*(1-s)+.043,r=-.052*sin(s*2.4)+.018*(1-s);
         for(const sign of [-1,1]){
           const end=pt(s+.09,sign*off,r+.012+rnd()*.024);
           const c=snow&&rnd()<.54&&s>.5?ice:firColor;
           triangle(g,pt(s-.12,0,r+.007),pt(s+.07,0,r-.012),end,c,light*(.45+rnd()*.69)*(c===ice?.28:.66));
           for(let j=0;j<(g?5:1);j++){
             const f=rnd(),u=sign*off*f;
             triangle(g,pt(s-.11+.18*f,u,r+.014*f),pt(s-.06+.18*f,u+(g?.014:.027),r+.016*f),pt(s+.085+.15*f,u+sign*rnd()*.085,r+.014*f+rnd()*.026),c,light*(.38+rnd()*.96)*(c===ice?.42:1));
           }
         }
       }
       if(!g&&rnd()<.34)lamp(0,...tip,.21+rnd()*.35,rnd()<.86?amber:ice);
     }
   }
 }
 for(let row=0;row<4;row++)for(let i=-6;i<=6;i++){
   const x=i*3.2+rnd()*1.7-1,z=-4-row*4-rnd()*2;
   if(row===0&&Math.abs(x)<3)continue;
   fir(x,-3.35,z,3.6+rnd()*4+row*.45+Math.min(1.6,Math.abs(x)*.21),0);
 }
 for(const sign of [-1,1]){fir(sign*6.6,-3.4,.5,8.3,0);fir(sign*5,-3.4,-1.1,5.3,0)}
 if(!d.body)fir(0,-3.04,0,5.85,1);
 for(let g=0;g<2;g++){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(sprigs[g],3));
   geo.setAttribute('color',new T.Float32BufferAttribute(pigment[g],3));
   mesh(g?tree:base,geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 }
 // Satin snow and pooled shadows
 const ground=new T.PlaneGeometry(95,75,165,140);ground.rotateX(-Math.PI/2);
 const attr=ground.attributes.position,colors=[];
 for(let i=0;i<attr.count;i++){
   const x=attr.getX(i),z=attr.getZ(i),r=Math.hypot(x,z);
   attr.setY(i,-3.10+Math.min(1,Math.max(0,r-2.8)*.6)*(.17*sin(x*.86+z*.6)+.21*cos(x*.45-z*.7)+.036*rnd()));
   const c=new T.Color('#b7ccea').multiplyScalar((.88+.12*sin(x+z*.75)+.09*rnd())*(1-.88*Math.exp(-r*r*.28)));
   c.lerp(amber,Math.exp(-((r-2)**2)*2)*.12);colors.push(c.r,c.g,c.b);
 }
 ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));mesh(base,ground,new T.MeshBasicMaterial({vertexColors:true}));
 const sun=new T.DirectionalLight(0xffedc5,3);sun.position.set(-3,7,5);root.add(sun,new T.HemisphereLight(0xfff7ea,0x657698,1.55));
 const cube=new T.BoxGeometry(),gold=new T.MeshStandardMaterial({color:0xffc65e,metalness:.28,roughness:.34});
 for(let i=0;i<12;i++){
   const box=new T.Group(),size=.29+.42*rnd(),k=.52+rnd()*.8;
   const x=(i%2?1:-1)*(.56+Math.floor(i/4)*.65+rnd()*.07),z=1.06+(i%4>1?.58:0)+.06*rnd();
   box.position.set(x,-3.092+size*k/2,z);box.rotation.y=rnd()*2;tree.add(box);
   mesh(box,cube,new T.MeshStandardMaterial({color:[0x9f1423,0xffedd1,0x144a40,0xce3831][i%4]})).scale.set(size,size*k,size);
   for(const s of [[1.01,k*1.01,.15],[.15,k*1.016,1.01],[1.018,.05,1.018]]){
     const band=mesh(box,cube,gold);band.scale.set(...s).multiplyScalar(size);if(s[1]===.05)band.position.y=size*k*.3;
   }
   const shade=mesh(tree,new T.PlaneGeometry(size*2.5,size*2.5),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.015,.03,.08,.67*(1.-smoothstep(.08,.49,length(v-.5))));}'}));
   shade.rotation.x=-Math.PI/2;shade.position.set(x,-3.06,z);
 }
 const ball=new T.SphereGeometry(1,18,14);
 const enamel=new T.ShaderMaterial({vertexShader:`varying vec3 n,c;void main(){n=normalMatrix*normal;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 n,c;void main(){vec3 N=normalize(n),r=reflect(vec3(0.,0.,-1.),N);
 float shine=exp(-22.*length(r.xy-vec2(-.4,.56)))+exp(-6.*length(r.xy-vec2(.72,.2)))*.45;
 vec3 col=c*(.17+.75*smoothstep(-.2,.7,r.y)+.55*pow(1.-abs(N.z),2.)) + vec3(1.,.88,.64)*(shine*3.+.32*exp(-20.*abs(r.y+.2)));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`});
 const balls=new T.InstancedMesh(ball,enamel,108);tree.add(balls);
 const point=(v,a,extra=0)=>{const y=2.62-5.39*v,r=(.055+1.81*pow(v,.79)+extra)*profile(d.body,y);return [r*cos(a),y,r*sin(a)]};
 for(let i=0;i<108;i++){
   const v=.09+.9*Math.sqrt((i+.5)/108),a=i*2.4+rnd()*.17,r=.04+.091*rnd()**1.6;
   balls.setMatrixAt(i,new T.Matrix4().makeScale(r,r,r).setPosition(...point(v,a,-.035)));
   balls.setColorAt(i,[accent,pal===2?ice:rose,amber,accent][i%4]);
 }
 const variant=d.body||0,spindle=new T.Group();tree.add(spindle);
 if(variant){
   balls.visible=false;
   const satin=d.custom?tone:variant===1?new T.Color('#c44554'):new T.Color('#66cce8');
   const rim=satin.clone().lerp(ice,.55);
   const vertices=[],shades=[],indices=[];
   function strip(fn,segments,steps,col){
     const first=vertices.length/3;
     for(let i=0;i<=segments;i++)for(let j=0;j<=steps;j++){
       const s=i/segments,f=j/steps,idx=vertices.length/3;
       vertices.push(...fn(s,f));const c=j===0||j===steps?(variant===1?amber:ice):col;
       const k=.66+.28*cos(f*tau)+.24*sin(s*31);
       shades.push(c.r*k,c.g*k,c.b*k);
       if(i&&j)indices.push(idx-steps-2,idx-1,idx,idx-steps-2,idx,idx-steps-1);
     }
   }
   if(variant===1){
     // Two folded satin ribbons with narrow braided edges.
     for(const side of [0,1]){
       const path=(v,f)=>{
         const a=side*Math.PI+v*17.6+.24*sin(v*14),w=(f-.5)*(.16+.77*v);
         const r=.048+1.85*v**.83+.16*sin(a*3)*v+w*cos(a*1.45)*.7+.075*sin(f*Math.PI);
         return [r*cos(a),2.62-5.26*v+w*(.86+.15*sin(a))+.115*sin(a*3)*v,r*sin(a)]
       };
       strip(path,420,14,side?satin:satin.clone().lerp(amber,.12));
       for(let i=0;i<=630;i++)lamp(1,...path(i/630,0),i%17===0?.26:.068,amber);
     }
   }else{
     // Six tiers of curved crystal fronds. Each blade has a folded spine.
     for(let l=0;l<7;l++)for(let j=0;j<9+l;j++){
       const v=(l+1)/7,a=tau*j/(9+l)+l*2.4;
       const path=(s,f)=>{
         const az=a+.56*s+.32*(f-.5)*sin(Math.PI*s),r=(.12+1.92*v)*s+.18*sin(s*Math.PI)*(1-Math.abs(f*2-1));
         return [r*cos(az),2.62-4.57*l/6-.82*s+.19*sin(s*5.5)+.15*sin(s*Math.PI)*Math.abs(f*2-1),r*sin(az)]
       };
       strip(path,34,6,j%3?satin:rim);
       for(let i=0;i<=30;i++)lamp(1,...path(i/30,.5),i===30?.27:.082,i===30?amber:rim);
     }
   }
   const silk=new T.BufferGeometry();silk.setAttribute('position',new T.Float32BufferAttribute(vertices,3));silk.setAttribute('color',new T.Float32BufferAttribute(shades,3));silk.setIndex(indices);silk.computeVertexNormals();
   mesh(spindle,silk,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:variant===1?.4:.21,metalness:.28}));
   for(let i=0;i<2900;i++){
     const v=rnd(),a=i*2.4,r=v**.78*rnd()*(variant===1?1.57:.93);
     lamp(1,r*cos(a),2.54-v*5.34,r*sin(a),.046+.138*rnd()**3,i%3?satin:ice)
   }
 }
 if(!variant)for(let i=0;i<720;i++){
   const t=i/720,a=t*32+.24*sin(17*t),v=.025+.93*t+.024*sin(2.8*a);
   lamp(1,...point(v,a,.032),i%6===0?.33:.089,i%6===0?accent:amber);
 }
 if(!variant)for(let i=0;i<1900;i++)lamp(1,...point(Math.sqrt(rnd()),rnd()*tau,.06-rnd()*.21),.057+rnd()**3*.275,rnd()<.22?ice:amber);
 const star=new T.Group();tree.add(star);star.position.y=2.84;
 const facets=[],rays=[5,6,8][d.top||0];
 for(let i=0;i<rays*2;i++){
   const p=j=>{const a=Math.PI/2+j*Math.PI/rays,r=j%2?.129:.356;return [cos(a)*r,sin(a)*r,0]};
   facets.push(0,0,.154,...p(i),...p(i+1));
 }
 const jewel=new T.BufferGeometry();jewel.setAttribute('position',new T.Float32BufferAttribute(facets,3));jewel.computeVertexNormals();
 mesh(star,jewel,new T.MeshStandardMaterial({side:T.DoubleSide,color:0xffdd83,emissive:0xaf551a,flatShading:true}));
 lamp(1,0,2.84,.22,1.93,amber);
 // Drooping strings of glass lights along the edge of the clearing.
 for(const s of [-1,1]){
   const path=[];
   for(let i=0;i<=60;i++){
     const t=i/60, x=s*(1.86+6.4*t),y=4.5-1.54*sin(t*Math.PI)-.78*t,z=1.35+.51*cos(t*4.);
     path.push(new T.Vector3(x,y,z));
     if(i%4===0){
       lamp(0,x,y-.076,z,.56,i%12===0?rose:amber);
       lamp(0,x,y-.076,z,.16,ice);
     }
   }
   base.add(new T.Line(new T.BufferGeometry().setFromPoints(path),new T.LineBasicMaterial({color:0x20233a})));
 }

 const viewport={value:800};
 for(let g=0;g<2;g++){
   const data=lamps[g];
   const b=new T.InterleavedBuffer(new Float32Array(data),8),geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.InterleavedBufferAttribute(b,3,0));geo.setAttribute('a',new T.InterleavedBufferAttribute(b,4,3));geo.setAttribute('id',new T.InterleavedBufferAttribute(b,1,7));
   const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...uniform,viewport,kind:{value:g},power:{value:g===1?glow:1}},
   vertexShader:`uniform vec4 strike;uniform float clock,viewport,kind,night,power;attribute float id;attribute vec4 a;varying vec4 light;
   void main(){
    vec3 p=position;float tw=.76+.24*sin(id*3.+clock*1.8);
    float delay=clock-strike.w-.11*distance((modelMatrix*vec4(p,1.)).xyz,strike.xyz);
    float pulse=exp(-12.*abs(delay-.14));
    tw+=pulse*1.9;
    vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
    float sz=(1.+1.27*pulse)*a.x*viewport*.5*projectionMatrix[1][1]/max(.1,-v.z);
    gl_PointSize=clamp(sz,1.,180.);
    light=vec4(pow(a.yzw,vec3(.46)),tw*power*(kind<.5?.78:kind<1.5?1.16:1.15)*(1.-.76*night));
   }`,
   fragmentShader:`varying vec4 light;uniform float kind;
    void main(){vec2 uv=gl_PointCoord*2.-1.;float r=dot(uv,uv);if(r>1.)discard;
    float z=kind>1.5?exp(-3.5*r):.27*exp(-4.*r)+.78*exp(-32.*r)+1.6*exp(-118.*r);
    gl_FragColor=vec4(light.rgb,light.a*z);}`});
   const cloud=new T.Points(geo,m);cloud.frustumCulled=false;cloud.renderOrder=3;
   const size=new T.Vector2();cloud.onBeforeRender=r=>viewport.value=r.getDrawingBufferSize(size).y;
   (g===1?(variant?spindle:tree):base).add(cloud);
 }
 const floor=base.children[2],surfaces=new Set();
 tree.traverse(o=>{if(o.material&&!o.material.transparent)surfaces.add(o.material)});
 for(const m of surfaces)m.transparent=true;
 // Reuse six wrapped gifts. Flight, bounce, radiance and sparks share a clock.
 const ripples=Array.from({length:6},(_,i)=>{
   const parcel=new T.Group();base.add(parcel);parcel.visible=false;
   mesh(parcel,cube,new T.MeshStandardMaterial({color:[0xe33635,0x168477,0x6f51a7][i%3]}));
   for(const dims of [[.19,1.03,1.03],[1.03,1.04,.19]])mesh(parcel,cube,gold).scale.set(...dims);
   for(const sign of [-1,1]){
     const bow=mesh(parcel,new T.TorusGeometry(.18,.04,5,18),gold);
     bow.position.set(.15*sign,.63,0);bow.rotation.z=sign*.52;bow.scale.y=.62;
   }
   const pos=new Float32Array(170*3);
   for(let j=0;j<170;j++){const a=j*2.4,r=.16+rnd()**2;pos.set([r*cos(a),r*sin(a),rnd()-.5],j*3)}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));
   const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{age:{value:0}},
    vertexShader:`uniform float age;varying float w;
    void main(){vec3 p=position*(1.-exp(-age*4.))*1.5;p.y-=age*age*.91;w=exp(-age*2.9)*(.7+position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=3.+7.*w;}`,
    fragmentShader:`varying float w;void main(){vec2 d=gl_PointCoord-.5;gl_FragColor=vec4(1.,.72,.32,exp(-18.*dot(d,d))*w);}`});
   const burst=new T.Points(geo,m);burst.renderOrder=6;burst.visible=false;base.add(burst);
   return {parcel,burst,born:-100}
 });
 const flash=new T.PointLight(0xffbd62,0,6);base.add(flash);
 let cursor=0;
 function toss(x,y,camera){
   const r=ripples[cursor++%ripples.length],v=new T.Vector3(x,y,.5).unproject(camera).sub(camera.position);
   v.multiplyScalar((1.9-camera.position.z)/v.z).add(camera.position);
   r.born=uniform.clock.value;r.burst.position.copy(v);r.parcel.visible=r.burst.visible=true;
   flash.position.copy(v);uniform.strike.value.set(v.x,v.y,v.z,r.born);
 }
 function animatePresents(t,blend){
   flash.intensity=0;
   for(const r of ripples){
     const age=t-r.born;if(age>4.5||blend>.04){r.parcel.visible=r.burst.visible=false;continue}
     const p=r.burst.position,a=Math.min(1,age/1.05),scale=.405*(1-T.MathUtils.smoothstep(age,3.52,4.42));
     r.burst.material.uniforms.age.value=age;r.burst.visible=age<1.42;
     const b=Math.max(0,age-1.05);
     r.parcel.position.set(p.x*(1-.18*a)+sin(a*3.14)*.36,p.y+1.83*a-(p.y+4.7)*a*a+.42*Math.abs(sin(b*12))*Math.exp(-b*4),1.9+.43*a);
     r.parcel.rotation.set(.56*sin(tau*a),1.81*a+.33,.63*sin(tau*a));r.parcel.scale.setScalar(scale*Math.min(1,age*8));
     flash.intensity+=10*Math.exp(-age*3);
   }
 }
 return {toss,update(t,blend,rotation){
   animatePresents(t,blend);
   if(variant===1)spindle.rotation.y=t*.19;
   if(variant===2){spindle.rotation.y=-t*.093;spindle.scale.x=spindle.scale.z=1+.035*sin(2.1*t)}
   uniform.clock.value=t;uniform.night.value=blend;
   scene.fog.color.copy(mist).lerp(dark,blend);scene.fog.density=.042+.132*blend;
   base.children[1].material.color.setScalar(.67-.63*blend);
   floor.material.color.setScalar(1-.996*blend);
   tree.rotation.y=rotation;star.rotation.y=-rotation+.31*sin(t);
   const k=1-T.MathUtils.smoothstep(blend,.05,.56);
   tree.visible=k>.001;tree.scale.setScalar(.94+.06*k);tree.rotation.y+=.5*(1-k);
   for(const mat of surfaces)mat.opacity=k;
 },dispose(){
   scene.remove(root);const seen=new Set();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();for(const r of [o.geometry,o.material])if(r&&!seen.has(r)){r.dispose();seen.add(r)}});
 }};
}
