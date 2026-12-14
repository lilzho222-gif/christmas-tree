// LILZHO Christmas Memories. All meshes and particle fields are generated locally.
const PALETTES = {
  A: { needles: [[.035,.095,.14],[.085,.23,.28],[.55,.72,.81]], gold: [1,.62,.21], bright: [1,.94,.76], baubles: [[.82,.59,.29],[.68,.83,.98],[.77,.66,.48]] },
  B: { needles: [[.058,.11,.21],[.16,.26,.38],[.34,.48,.61]], gold: [.66,.81,1], bright: [.91,.96,1], baubles: [[.58,.75,.9],[.53,.59,.77],[.75,.85,.91]] },
  C: { needles: [[.15,.052,.068],[.32,.104,.13],[.48,.23,.23]], gold: [1,.67,.36], bright: [1,.88,.63], baubles: [[.85,.57,.27],[.65,.18,.23],[.80,.67,.47]] },
};
const TAU = Math.PI * 2;
function seeded(s) {
  return () => { s = (Math.imul(1664525,s) + 1013904223) >>> 0; return s / 4294967296; };
}
const blendColor = (a,b,p) => a.map((n,i) => n*(1-p) + b[i]*p);
const times = (color,k) => color.map(n=>n*k);
export function createArt(THREE, scene, theme='A', low=false,design={}) {
  const alt=new URLSearchParams(location.search).get('variant')==='A';
  const P = {...(PALETTES[theme]||PALETTES.A), needles:alt?[[.025,.088,.14],[.09,.24,.37],[.44,.68,.84]]:[[.012,.052,.074],[.065,.244,.245],[.55,.82,.82]],gold:[1.,.74,.43],bright:[1.,.94,.8],baubles:[[.88,.36,.22],[.99,.84,.54],[.96,.64,.23]]};
  const random = seeded(298371), gauss = () => (random()+random()+random()+random()-2);
  const root = new THREE.Group(), foliage = new THREE.Group();
  scene.add(root); root.add(foliage);
  if(design.palette)Object.assign(P,PALETTES[design.palette===1?'C':'B']);
  if(design.palette===1)P.needles=[[.19,.053,.08],[.51,.19,.20],[1,.73,.61]];
  if(design.custom){
    const tone=[1,3,5].map(i=>parseInt(design.tint.slice(i,i+2),16)/255);
    const peak=Math.max(.08,...tone),lit=tone.map(n=>.12+.82*n/peak);
    P.needles=[times(lit,.17),times(lit,.5),blendColor(lit,[1,1,1],.38)];
    P.gold=blendColor(lit,[1,.87,.67],.45);P.baubles=[lit,P.gold,P.bright];
  }
  const u = {lift:{value:0},album:{value:0},style:{value:alt?0:1}, rotation:{value:0}, t:{value:0}, morph:{value:0}, dim:{value:0}, screen:{value:650} };
  const points = {position:[], destination:[], tint:[], starSize:[], phase:[], kind:[]};
  const strokes = {position:[],tint:[]};
  const nodes = [];
  function galaxy() {
    const z=4.1+random()*10;
    return [(random()-.5)*2.42,(random()-.5)*2.44,z];
  }
  function spark(pos,col,size,kind=0) {
    points.position.push(...pos); points.destination.push(...galaxy());
    points.tint.push(...col); points.starSize.push(size); points.phase.push(random()*TAU);
    points.kind.push(kind);
  }
  function segment(a,b,ca,cb=ca) {
    strokes.position.push(...a,...b); strokes.tint.push(...ca,...cb);
  }
  // Each whorl carries drooping radial stems with paired, upswept sprays of needles.
  const whorls = alt?29:26;
  for(let w=0;w<whorls;w++) {
    const h=(w+.3)/whorls, y=-2.67+h*5.27;
    const crown=(1-h)**.77;
    const branches=Math.round(6+15*crown);
    const az=w*2.39996+random()*.43;
    for(let b=0;b<branches;b++) {
      const a=az+TAU*(b+(random()-.5)*.30)/branches;
      const len=.07+1.79*crown*(.87+random()*.14+(alt?.05:.135)*Math.cos(w*1.45));
      const sweep=gauss()*.18, sag=.11+.36*crown;
      function stem(s) {
        const angle=a+sweep*s+.032*Math.sin(s*3.8);
        return [Math.cos(angle)*len*s, y-sag*Math.sin(s*Math.PI*.81)+.132*s**3, Math.sin(angle)*len*s];
      }
      const tracer=times(P.needles[1],.62+random()*.3);
      let prev=stem(.04);
      for(let j=1;j<=6;j++) { const next=stem(j/6); segment(prev,next,tracer); prev=next; }
      const pairs=Math.ceil((low?9:14)*(.44+.56*crown));
      for(let j=0;j<pairs;j++) {
        const s=.14+.8*(j+.2+random()*.6)/pairs;
        const p=stem(s), angle=a+sweep*s, sun=.52+.48*(.5+.5*Math.cos(angle+.9));
        for(const side of [-1,1]) {
          const width=(.115+.21*crown)*Math.sin(Math.PI*s)**.7*(.78+random()*.42);
          const yaw=angle+side*(.73+.14*random());
          const dx=Math.cos(yaw)*width, dz=Math.sin(yaw)*width;
          const rise=.02+width*(.23+random()*.33);
          const q=[p[0]+dx,p[1]+rise,p[2]+dz];
          const col=times(blendColor(P.needles[0],P.needles[1],random()),sun);
          const tip=times(blendColor(P.needles[1],P.needles[2],random()**3*.97),sun);
          segment(p,q,col,tip);
          const barbs=low?3:5;
          for(let k=0;k<barbs;k++) {
            const f=(k+1)/(barbs+1);
            const base=[p[0]+dx*f,p[1]+rise*f,p[2]+dz*f];
            const barbYaw=yaw+side*(k%2?-.68:.64);
            const l=(.032+.059*crown)*(1-f*.4);
            segment(base,[base[0]+Math.cos(barbYaw)*l,base[1]+l*.43,base[2]+Math.sin(barbYaw)*l],col,tip);
          }
          if(random()<.74) spark(q,blendColor(tip,[.78,.91,1],random()*.44),.006+random()*.018);
          if(j===pairs-2 && side===1) nodes.push({q,a,h});
        }
      }
    }
  }
  // Illuminated double braid: a continuous fine metal wire and individually set lamps.
  let last;
  for(let i=0;i<840;i++) {
    const h=.035+.91*i/839, a=h*TAU*(alt?5.5:3.74)-.8+.23*Math.sin(h*12.);
    const rad=.11+1.68*(1-h)**.77 + .045*Math.sin(a*3.0);
    const q=[Math.cos(a)*rad,-2.69+5.40*h-.128*Math.sin(a*2.8+.8),Math.sin(a)*rad];
    if(last) segment(last,q,times(P.gold,.68));
    for(let j=0;j<(low?3:6);j++){
      const angle=a+gauss()*.023, r=rad+gauss()*.038;
      const stripe=.074*Math.sin(a*2.7)+gauss()*.056;
      spark([Math.cos(angle)*r,q[1]+stripe,Math.sin(angle)*r],blendColor(P.gold,P.bright,random()**2),.006+.017*random()**2,3);
    }
    if(i%3===0) spark(q,blendColor(P.gold,P.bright,random()),i%12===0?.040:.019,1);
    last=q;
  }
  for(let i=0;i<(low?1100:1760);i++) {
    const n=nodes[Math.floor(random()*nodes.length)].q;
    const q=[n[0]+gauss()*.055,n[1]+gauss()*.07,n[2]+gauss()*.055];
    spark(q,blendColor(random()<.74?P.gold:P.needles[2],P.bright,random()*.74),.009+random()**3*.038,random()<.088?2:1);
  }
  for(let i=0;i<(low?2500:6700);i++){
    spark([0,0,0],[.63,.77,.93],.005+.023*random()**2,4);
    if(i%57===0){points.destination[points.destination.length-1]=2.45+random()*1.22;points.starSize[points.starSize.length-1]=.046;}
  }
  function geom(attrs,sizes) {
    const out=new THREE.BufferGeometry();
    for(const name of Object.keys(attrs)) out.setAttribute(name,new THREE.Float32BufferAttribute(attrs[name],sizes[name]||1));
    return out;
  }
  const strokeMat=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 tint; varying vec3 c;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        float depth=v.z-modelViewMatrix[3].z;
        c=tint*mix(.28,1.38,smoothstep(-1.35,1.35,depth));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:'varying vec3 c; uniform float morph,dim; void main(){gl_FragColor=vec4(c,(1.-smoothstep(.15,.55,morph))*(1.-.97*dim));}'});
  function sculpt(arr){
    if(!design.body)return;
    for(let i=0;i<arr.length;i+=3){
      const f=profile(design.body,arr[i+1]);arr[i]*=f;arr[i+2]*=f;
    }
  }
  // Seat each bauble below an actual branch, with a short gilded hanger.
  const anchors=[],ballTints=[],radii=[];
  const total=low?49:68,ornament=seeded(119);
  for(let i=0;i<total;i++){
    const node=nodes[Math.floor((i+.5)*nodes.length/total)];
    const [x,y,z]=node.q,r=.049+ornament()**1.4*(.076-.026*node.h);
    segment(node.q,[x,y-.07,z],P.gold,P.bright);
    anchors.push(x,y-.053-r,z);radii.push(r);
    ballTints.push(...P.baubles[i%P.baubles.length]);
  }
  sculpt(strokes.position);sculpt(points.position);
  const light=[1,.73,1.18][design.light||0];
  if(design.light)for(let i=0;i<points.starSize.length;i++)points.starSize[i]*=light;
  const lines=new THREE.LineSegments(geom(strokes,{position:3,tint:3}),strokeMat);
  foliage.add(lines);
  const dustMat=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec3 destination,tint;
attribute float starSize,phase,kind;
uniform float lift,t,morph,screen,rotation,style,dim,album;
varying vec3 c; varying float k,beat;
void main(){
  vec3 tree=position;
  tree.xz=mat2(cos(rotation),-sin(rotation),sin(rotation),cos(rotation))*tree.xz;
  float seed=phase/6.283185;
  float lag=.155*seed+.055*(tree.y+2.8)/5.6;
  float f=smoothstep(.055+lag,.76+lag*.85,morph);
  float swell=sin(f*3.1415926);
  vec4 origin=modelViewMatrix*vec4(tree,1.);
  vec2 lens=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
  float depth=destination.z;
  float q=destination.x;
  float strand=mod(floor(phase*1.75),5.)-2.;
  float sweep=rotation*.55+.062*t;
  // A scattered population surrounds five narrow, independently breathing streams.
  vec2 sky=destination.xy;
  bool river=kind>2.5&&kind<3.5;
  if(river){
    float v=q*3.45+sweep+strand*.45;
    float curl=.38*sin(v)+.19*sin(q*4.4-sweep*.7)+.17*q;
    sky.y=curl+strand*.11+destination.y*.043;
    depth+=1.5*cos(v);
  }
  sky+=vec2(sin(t*.21+phase*7.),cos(t*.15+phase))*.34/depth;
  vec3 farPoint=vec3(sky*depth/lens,-depth);
  vec3 v=mix(origin.xyz,farPoint,f);
  float bend=f*3.88+strand*1.28+rotation*.35;
  vec3 arc=vec3(cos(bend)*(2.2+.35*strand),1.35*sin(bend)+strand*.72,1.75*sin(bend));
  if(style>.5){
    // Sweep neighbouring beads along a shared curved path before the final fan-out.
    vec3 hub=vec3(sky.x*(2.6+f)+strand*.52,1.8*sin(q*3.1+strand*.62+f*3.8)+strand*.74,-8.+.88*cos(bend+q));
    v=mix(v,hub,swell*swell*(river?.965:.68));
    v+=arc*swell*.48;
  }else v+=arc*swell;
  gl_Position=projectionMatrix*vec4(v,1.);
  k=kind;
  vec3 silver=mix(vec3(.32,.60,1.),vec3(.91,.96,1.),.5+.5*cos(phase*3.));
  vec3 cloud=mod(floor(phase*1.75),5.)==2. ? vec3(1.,.76,.44):silver;
  c=mix(tint,cloud,f);
  if(river)c=mix(c,vec3(1.,.77,.39),(.28+.24*sin(tree.y*5.-t*1.7))*(1.-f));
  beat=.72+.22*sin(t*1.65+phase)+.42*pow(.5+.5*sin(t*2.9+phase),14.);
  float size=starSize*(kind>2.5?4.25:kind>1.5?7.4:kind>.5?4.6:2.1);
  float pulse=1.-smoothstep(.0,.21,morph);
  if(river){
    beat*=mix(.12+.88*pulse,1.,f)*(.71+.29*sin(phase+tree.y*4.-t*1.7));
    size*=mix(1.,1.64,f);
  }
  if(kind>3.5){
    beat*=smoothstep(.09,.65,f);
    size*=depth<4.?.95:.65;
    if(depth<4.)beat*=.36;
  }
  if(kind>1.5&&kind<2.5)beat*=mix(.4,1.,pulse);
  beat*=1.-.65*album*f;
  beat*=mix(1.,river?1.65:kind>3.5?.63:.29,f);
  beat*=mix(.21,1.,smoothstep(-1.3,.75,tree.z)+f*(1.-smoothstep(-1.3,.75,tree.z)));
  gl_PointSize=clamp(screen*lens.y*size*.5/max(.2,-v.z),1.3,64.);
}`,
    fragmentShader:`
      varying vec3 c; varying float k,beat; uniform float dim;
      void main(){
        vec2 d=gl_PointCoord*2.-1.; float r=length(d); if(r>1.)discard;
        float a=exp(-15.*r*r)+.15*exp(-4.*r*r);
        if(k<.5)a=exp(-3.8*r*r);
        if(k>3.5){a=exp(-6.*r*r)*.83;}else if(k>2.5){a*=.66;}else if(k>1.5){a=exp(-60.*r*r)+.18*exp(-7.*r*r);a+=.75*(exp(-42.*abs(d.x))*exp(-2.*abs(d.y))+exp(-42.*abs(d.y))*exp(-2.*abs(d.x)));}
        gl_FragColor=vec4(c,min(a,1.)*beat*(1.-.94*dim));
      }`});
  const dust=new THREE.Points(geom(points,{position:3,destination:3,tint:3}),dustMat);
  dust.frustumCulled=false;
  const drawSize=new THREE.Vector2();
  dust.onBeforeRender=renderer=>{renderer.getDrawingBufferSize(drawSize); u.screen.value=drawSize.y;};
  // Render lights after the transparent needles at every azimuth.
  lines.renderOrder=1;
  dust.renderOrder=2;
  root.add(dust);
  // Water glints track the actual lamps, including rotation and parallax.
  const mirrorMat=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec3 tint;attribute float phase,starSize,kind;uniform float screen,t,morph,dim;varying vec3 light;
    void main(){
      vec3 p=position;
      if(kind>3.5){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;light=vec3(0.);return;}float wave=sin(p.y*55.+t*2.1);
      p.y=-5.78-p.y*.89+.04*wave;
      vec4 v=modelViewMatrix*vec4(p,1.);
      v.x+=.056*wave+.035*sin(phase+t);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp(screen*starSize*12./(-v.z),2.,60.);
      light=tint*step(.5,kind)*(1.-smoothstep(.02,.38,morph))*(1.-dim)*(.32+.17*wave)*smoothstep(-4.6,-2.85,p.y);
    }`,
    fragmentShader:`varying vec3 light;void main(){vec2 d=gl_PointCoord*2.-1.;gl_FragColor=vec4(light,exp(-4.*d.x*d.x-140.*d.y*d.y));}`});
  mirrorMat.blending=THREE.CustomBlending;mirrorMat.blendSrc=THREE.SrcAlphaFactor;mirrorMat.blendDst=THREE.OneFactor;mirrorMat.blendSrcAlpha=THREE.ZeroFactor;mirrorMat.blendDstAlpha=THREE.OneFactor;
  const mirror=new THREE.Points(dust.geometry,mirrorMat);
  mirror.frustumCulled=false;root.add(mirror);
  // Reflective enamel beads share one draw call. Analytic studio lights avoid external HDR assets.
  const spheres=new THREE.SphereGeometry(1,18,12);
  sculpt(anchors);
  const beads=new THREE.InstancedBufferGeometry();
  if(spheres.index)beads.index=spheres.index;
  for(const name of ['position','normal']) beads.setAttribute(name,spheres.getAttribute(name));
  for(const [name,arr,width] of [['anchor',anchors,3],['enamel',ballTints,3],['radius',radii,1]]) beads.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(arr),width));
  beads.instanceCount=radii.length;
  const beadMat=new THREE.ShaderMaterial({uniforms:u,
    vertexShader:'attribute vec3 anchor,enamel; attribute float radius; uniform float morph; varying vec3 n,c,v; void main(){n=normalMatrix*normal;c=enamel;vec4 p=modelViewMatrix*vec4(anchor+position*radius*(1.-smoothstep(.05,.29,morph)),1.);v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:`
      varying vec3 n,c,v; uniform float dim;
      void main(){
        vec3 N=normalize(n),V=normalize(v),R=reflect(-V,N);
        float softbox=exp(-9.*pow(abs(R.x+.40),2.)-3.*pow(abs(R.y-.66),2.))*smoothstep(-.15,.40,R.z);
        float edgebox=exp(-14.*pow(abs(R.x-.88),2.)-2.4*pow(abs(R.y+.05),2.));
        float horizon=smoothstep(-.32,.51,R.y);
        float edge=pow(1.-max(dot(N,V),0.),2.75);
        vec3 reflected=c*(.19+.55*horizon+.73*softbox+.41*edgebox+.65*edge);
        reflected+=vec3(1.,.96,.85)*pow(softbox,3.)*.94+vec3(.38,.22,.08)*exp(-80.*abs(R.y+.27));
        gl_FragColor=vec4(reflected*(1.-.6*dim),1.);
      }`});
  const ornaments=new THREE.Mesh(beads,beadMat);
  ornaments.frustumCulled=false; foliage.add(ornaments);
  const star=new THREE.Group();
  star.position.y=2.81; root.add(star);
  const face=[],tints=[];
  for(const side of [1,-1]) for(let i=0;i<([10,16,8][design.top||0]);i++) {
    const edge=k=>{const a=Math.PI/2+k*Math.PI/[5,8,4][design.top||0],r=k%2?(design.top?.091:.126):design.top===1&&k%4?.227:.322;return [r*Math.cos(a),r*Math.sin(a),0];};
    const p=edge(i),q=edge(i+1);
    const col=blendColor(P.gold,P.bright,i%2?.93:.12);
    face.push(0,0,side*.105,...(side===1?p:q),...(side===1?q:p));
    tints.push(...times(col,i%2?.91:.78),...times(col,i%2?1:.69),...col);
  }
  const starMat=new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,
    vertexShader:'attribute vec3 tint;varying vec3 col;void main(){col=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 col;uniform float dim;void main(){gl_FragColor=vec4(col*(1.-dim*.6),1.);}'});
  star.add(new THREE.Mesh(geom({position:face,tint:tints},{position:3,tint:3}),starMat));
  const lightMap=document.createElement('canvas');
  lightMap.width=lightMap.height=128;
  const context=lightMap.getContext('2d');
  const glow=context.createRadialGradient(64,64,0,64,64,64);
  glow.addColorStop(0,'rgba(255,255,255,.78)');
  glow.addColorStop(.22,'rgba(255,255,255,.30)');
  glow.addColorStop(.55,'rgba(255,255,255,.07)');
  glow.addColorStop(1,'rgba(255,255,255,0)');
  context.fillStyle=glow;
  context.fillRect(0,0,128,128);
  const texture=new THREE.CanvasTexture(lightMap);
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({
    map:texture,color:new THREE.Color(...P.gold),depthWrite:false,
    blending:THREE.AdditiveBlending,transparent:true
  }));
  halo.scale.setScalar(2.25);
  halo.position.z=-.12;
  star.add(halo);
  // A travelling head and tapered tail for each bundle. Same phase as the particle river.
  const stream=[];
  for(let strand=-2;strand<=2;strand++)for(let j=0;j<(low?2:5);j++)
    for(let k=0;k<150;k++)stream.push(k/150,strand,j,(k+1)/150,strand,j);
  const silkGeo=geom({position:stream},{position:3});
  const silkMat=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
    uniform float t,morph,rotation;varying vec4 light;
    void main(){
      float s=position.x,branch=position.y,braid=position.z;
      float wave=sin(morph*3.14159);
      float f=clamp(morph*2.36-1.36*s+.029*branch,0.,1.);
      float a=1.256637*branch+f*2.74+.26*rotation+.029*braid;
      vec2 ray=vec2(cos(a),sin(a));
      vec2 lens=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      vec2 tip=vec2(.84*sin(2.*branch+rotation),branch*1.14);
      vec2 p=mix(tip,ray*vec2(1.38,1.31)*8.7/lens,f);
      p+=sin(f*3.14159)*vec2(.48*cos(a),.48*sin(a))*(braid*.42+1.);
      gl_Position=projectionMatrix*vec4(p,-8.7+sin(a)*1.8,1.);
      vec3 col=branch==0.||branch==2.?vec3(1.,.72,.36):vec3(.46,.77,1.);
      light=vec4(col,wave*wave*sin(s*3.14159)*sin(f*3.14159)*(.62-.095*braid));
    }`,
    fragmentShader:'varying vec4 light;uniform float dim;void main(){gl_FragColor=vec4(light.rgb,light.a*(1.-dim));}'});
  const silk=new THREE.LineSegments(silkGeo,silkMat);silk.frustumCulled=false;silk.renderOrder=3;scene.add(silk);
  const resources=[silkGeo,silkMat,mirrorMat,texture,halo.material,lines.geometry,strokeMat,dust.geometry,dustMat,beads,spheres,beadMat,star.children[0].geometry,starMat];
  return {
    update(t,blend,rotation=0,dim=0,album=false) {
      u.album.value=album?1:0;
      u.lift.value+=((blend>u.morph.value?1:0)-u.lift.value)*.12;
      u.t.value=t;u.morph.value=blend;u.dim.value=dim;
      // Keep the spiral inclined to the viewer, including after full turns.
      u.rotation.value=rotation;
      root.rotation.y=rotation;
      dust.rotation.y=-rotation;
      dust.rotation.z=0;

      halo.scale.setScalar(2.15+1.8*Math.sin(Math.min(1,blend*10)*Math.PI));
      halo.material.opacity=(1-blend)*(1-dim)*(.94+.06*Math.sin(t*1.7));
      star.rotation.y=-rotation+.22*Math.sin(t*.32);
      star.scale.setScalar(Math.max(.001,1-THREE.MathUtils.smoothstep(blend,.005,.105)));
      silk.visible=!alt&&blend>.02&&blend<.98;mirror.visible=blend<.38;foliage.visible=blend<.999;star.visible=blend<.105;
    },
    dispose(){scene.remove(root,silk);for(const resource of resources)resource.dispose();}
  };
}

export function profile(body,y){const p=Math.max(0,Math.min(1,(2.81-y)/5.8));return body===1?.76+.46*Math.sin(Math.PI*p)+.07*Math.sin(p*29):body===2?.62+.29*p+.05*Math.cos(p*23):1}
