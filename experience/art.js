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
export function createArt(THREE, scene, theme='A', low=false) {
  const P = PALETTES[theme] || PALETTES.A;
  const random = seeded(298371), gauss = () => (random()+random()+random()+random()-2);
  const root = new THREE.Group(), foliage = new THREE.Group();
  scene.add(root); root.add(foliage);
  const u = { rotation:{value:0}, t:{value:0}, morph:{value:0}, dim:{value:0}, screen:{value:650} };
  const points = {position:[], destination:[], tint:[], starSize:[], phase:[], kind:[]};
  const strokes = {position:[],tint:[]};
  const nodes = [];
  function galaxy() {
    const arm = Math.floor(random()*3);
    const r = .08 + Math.pow(random(),.78)*4.75;
    const a = arm*TAU/3 + r*.96 + gauss()*(.18+.032*r);
    const x = Math.cos(a)*r, z = Math.sin(a)*r*.74;
    return [x, z*.65 + x*.22 + gauss()*(.10+.032*r), z];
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
  const whorls = 31;
  for(let w=0;w<whorls;w++) {
    const h=(w+.3)/whorls, y=-2.67+h*5.27;
    const crown=(1-h)**.77;
    const branches=Math.round(6+15*crown);
    const az=w*2.39996+random()*.43;
    for(let b=0;b<branches;b++) {
      const a=az+TAU*(b+(random()-.5)*.30)/branches;
      const len=.07+1.74*crown*(.83+random()*.19+.08*Math.cos(w*1.52));
      const sweep=gauss()*.18, sag=.08+.30*crown;
      function stem(s) {
        const angle=a+sweep*s+.032*Math.sin(s*3.8);
        return [Math.cos(angle)*len*s, y-sag*Math.sin(s*Math.PI*.81)+.075*s**3, Math.sin(angle)*len*s];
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
          if(random()<.35) spark(q,blendColor(tip,P.gold,random()*.32),.011+random()*.014);
          if(j===pairs-2 && side===1) nodes.push({q,a,h});
        }
      }
    }
  }
  // Illuminated double braid: a continuous fine metal wire and individually set lamps.
  let last;
  for(let i=0;i<840;i++) {
    const h=.035+.91*i/839, a=h*TAU*4.72-.8;
    const rad=.11+1.76*(1-h)**.77 + .045*Math.sin(a*3.0);
    const q=[Math.cos(a)*rad,-2.69+5.40*h-.095*Math.sin(a+.8),Math.sin(a)*rad];
    if(last) segment(last,q,times(P.gold,.68));
    for(let j=0;j<(low?3:6);j++){
      const angle=a+gauss()*.023, r=rad+gauss()*.038;
      const stripe=.074*Math.sin(a*2.7)+gauss()*.056;
      spark([Math.cos(angle)*r,q[1]+stripe,Math.sin(angle)*r],blendColor(P.gold,P.bright,random()**2),.006+.017*random()**2,3);
    }
    if(i%3===0) spark(q,blendColor(P.gold,P.bright,random()),i%12===0?.040:.019,1);
    last=q;
  }
  for(let i=0;i<(low?1080:1920);i++) {
    const n=nodes[Math.floor(random()*nodes.length)].q;
    const q=[n[0]+gauss()*.055,n[1]+gauss()*.07,n[2]+gauss()*.055];
    spark(q,blendColor(P.gold,P.bright,random()*.77),.011+random()**3*.046,random()<.088?2:1);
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
        c=tint*mix(.49,1.22,smoothstep(-1.35,1.35,depth));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:'varying vec3 c; uniform float morph,dim; void main(){gl_FragColor=vec4(c,(1.-smoothstep(.02,.62,morph))*(1.-.7*dim));}'});
  const lines=new THREE.LineSegments(geom(strokes,{position:3,tint:3}),strokeMat);
  foliage.add(lines);
  const dustMat=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      attribute vec3 destination,tint; attribute float starSize,phase,kind;
      uniform float t,morph,screen,rotation; varying vec3 c; varying float k,beat;
      void main(){
        vec3 tree=position;
        tree.xz=mat2(cos(rotation),-sin(rotation),sin(rotation),cos(rotation))*tree.xz;
        vec3 p=mix(tree,destination,morph);
        float flight=sin(morph*3.14159);
        float a=.38*flight*(.42+phase*.091)+(.14*rotation+.045*sin(t*.1+length(destination)*.6))*morph;
        p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
        p.y+=flight*(.3+.16*sin(phase));
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        k=kind; c=mix(tint,mix(tint,vec3(.36,.69,1.),.36+.34*sin(phase)),morph);
        beat=.71+.29*sin(t*2.2+phase)+.54*pow(.5+.5*sin(t*3.4+phase),12.);
        float size=starSize*(kind>2.5?4.25:kind>1.5?7.4:kind>.5?4.6:2.1);
        gl_PointSize=clamp(screen*projectionMatrix[1][1]*size*.5/max(.2,-mv.z),1.,55.);
      }`,
    fragmentShader:`
      varying vec3 c; varying float k,beat; uniform float dim;
      void main(){
        vec2 d=gl_PointCoord*2.-1.; float r=length(d); if(r>1.)discard;
        float a=exp(-15.*r*r)+.15*exp(-4.*r*r);
        if(k<.5)a=exp(-3.8*r*r);
        if(k>2.5){a*=.52;}else if(k>1.5){a=exp(-60.*r*r)+.18*exp(-7.*r*r);a+=.75*(exp(-42.*abs(d.x))*exp(-2.*abs(d.y))+exp(-42.*abs(d.y))*exp(-2.*abs(d.x)));}
        gl_FragColor=vec4(c,min(a,1.)*beat*(1.-.67*dim));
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
      float wave=sin(p.y*55.+t*2.1);
      p.y=-5.78-p.y*.89+.04*wave;
      vec4 v=modelViewMatrix*vec4(p,1.);
      v.x+=.056*wave+.035*sin(phase+t);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp(screen*starSize*12./(-v.z),2.,60.);
      light=tint*step(.5,kind)*(1.-morph)*(1.-dim)*(.18+.11*wave)*smoothstep(-4.6,-2.85,p.y);
    }`,
    fragmentShader:`varying vec3 light;void main(){vec2 d=gl_PointCoord*2.-1.;gl_FragColor=vec4(light,exp(-4.*d.x*d.x-140.*d.y*d.y));}`});
  const mirror=new THREE.Points(dust.geometry,mirrorMat);
  mirror.frustumCulled=false;root.add(mirror);
  // Reflective enamel beads share one draw call. Analytic studio lights avoid external HDR assets.
  const spheres=new THREE.SphereGeometry(1,12,9);
  const anchors=[],ballTints=[],radii=[];
  for(let i=0;i<(low?62:97);i++) {
    const node=nodes[Math.floor((i+.5)*nodes.length/(low?62:97))];
    anchors.push(node.q[0],node.q[1]-.035,node.q[2]);
    ballTints.push(...P.baubles[i%P.baubles.length]); radii.push(.032+random()**1.4*.079);
  }
  const beads=new THREE.InstancedBufferGeometry();
  beads.index=spheres.index;
  for(const name of ['position','normal']) beads.setAttribute(name,spheres.getAttribute(name));
  for(const [name,arr,width] of [['anchor',anchors,3],['enamel',ballTints,3],['radius',radii,1]]) beads.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(arr),width));
  beads.instanceCount=radii.length;
  const beadMat=new THREE.ShaderMaterial({uniforms:u,
    vertexShader:'attribute vec3 anchor,enamel; attribute float radius; uniform float morph; varying vec3 n,c,v; void main(){n=normalMatrix*normal;c=enamel;vec4 p=modelViewMatrix*vec4(anchor+position*radius*(1.-smoothstep(0.,.58,morph)),1.);v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:`
      varying vec3 n,c,v; uniform float dim;
      void main(){
        vec3 N=normalize(n),V=normalize(v),R=reflect(-V,N);
        float softbox=exp(-9.*pow(R.x+.40,2.)-3.*pow(R.y-.66,2.))*smoothstep(-.15,.40,R.z);
        float edgebox=exp(-14.*pow(R.x-.88,2.)-2.4*pow(R.y+.05,2.));
        float horizon=smoothstep(-.32,.51,R.y);
        float edge=pow(1.-max(dot(N,V),0.),2.75);
        vec3 reflected=c*(.13+.44*horizon+.52*softbox+.27*edgebox+.35*edge);
        reflected+=vec3(1.,.96,.85)*pow(softbox,3.)*.57;
        gl_FragColor=vec4(reflected*(1.-.6*dim),1.);
      }`});
  const ornaments=new THREE.Mesh(beads,beadMat);
  ornaments.frustumCulled=false; foliage.add(ornaments);
  const star=new THREE.Group();
  star.position.y=2.81; root.add(star);
  const face=[],tints=[];
  for(const side of [1,-1]) for(let i=0;i<10;i++) {
    const edge=k=>{const a=Math.PI/2+k*Math.PI/5,r=k%2?.118:.296;return [r*Math.cos(a),r*Math.sin(a),0];};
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
  const resources=[mirrorMat,texture,halo.material,lines.geometry,strokeMat,dust.geometry,dustMat,beads,spheres,beadMat,star.children[0].geometry,starMat];
  return {
    update(t,blend,rotation=0,dim=0) {
      u.t.value=t;u.morph.value=blend;u.dim.value=dim;
      // Keep the spiral inclined to the viewer, including after full turns.
      u.rotation.value=rotation;
      root.rotation.y=rotation;
      dust.rotation.y=-rotation;
      dust.rotation.z=blend*(.12*Math.sin(rotation)+.06*Math.sin(.2*t));
      dust.scale.setScalar(1+.055*blend);
      halo.material.opacity=(1-blend)*(1-dim)*(.94+.06*Math.sin(t*1.7));
      star.rotation.y=-rotation+.22*Math.sin(t*.32);
      star.scale.setScalar(Math.max(.001,1-Math.min(1,blend*1.85)));
      mirror.visible=blend<.99;foliage.visible=blend<.999;star.visible=blend<.54;
    },
    dispose(){scene.remove(root);for(const resource of resources)resource.dispose();}
  };
}
