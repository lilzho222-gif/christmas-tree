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

async function decodePhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally { URL.revokeObjectURL(url); }
}

export function createPhotos(THREE, scene, camera) {
  const entries = [];
  const layer = new THREE.Group();
  scene.add(layer);
  const ray = new THREE.Raycaster();
  const tree = new THREE.Vector3(), orbit = new THREE.Vector3(), target = new THREE.Vector3();
  const cameraPos = new THREE.Vector3(), cameraDir = new THREE.Vector3(), cameraQuat = new THREE.Quaternion();
  const orientation = new THREE.Quaternion(), tilt = new THREE.Euler();
  const plane = new THREE.Plane(), at = new THREE.Vector3(), ndc = new THREE.Vector2();
  const surfaces = [];
  let selected = -1, generation = 0, dead = false, focusStrength = 0;

  function texture(source, limit) {
    const width = source.naturalWidth || source.width, height = source.naturalHeight || source.height;
    const scale = Math.min(1, limit / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const map = new THREE.CanvasTexture(canvas);
    if ('colorSpace' in map) map.colorSpace = THREE.SRGBColorSpace;
    else map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 2;
    return map;
  }
  function addPrint(source, file) {
    const aspect = (source.naturalWidth || source.width) / (source.naturalHeight || source.height);
    const w = Math.min(1, aspect), h = Math.min(1, 1 / aspect);
    const root = new THREE.Group();
    const thumb = texture(source, 384);
    const pictureMat = new THREE.MeshBasicMaterial({map: thumb, toneMapped:false});
    const ink = new THREE.MeshBasicMaterial({color:0x594638});
    const warm = new THREE.MeshBasicMaterial({color:0xcfac72});
    const glint = new THREE.MeshBasicMaterial({color:0xf0d7a7});
    const picture = new THREE.Mesh(new THREE.PlaneGeometry(w,h),pictureMat);
    function mesh(geom, mat, x, y, z) {
      const m = new THREE.Mesh(geom,mat); m.position.set(x,y,z);root.add(m);return m;
    }
    const frame = [
      [.064,mesh(new THREE.BoxGeometry(w+.064,h+.064,.041),ink,0,0,-.024)],
      [.052,mesh(new THREE.BoxGeometry(w+.052,h+.052,.018),warm,0,0,-.002)],
      [.023,mesh(new THREE.BoxGeometry(w+.023,h+.023,.012),glint,0,0,.010)]
    ];
    picture.position.z=.019;root.add(picture);
    const loop=mesh(new THREE.TorusGeometry(.032,.005,6,24),warm,0,h/2+.061,0);
    const cord=mesh(new THREE.CylinderGeometry(.003,.003,.14,4),glint,0,h/2+.16,0);
    root.visible=false;layer.add(root);surfaces.push(picture);
    entries.push({root,picture,pictureMat,thumb,high:null,file,source:file?null:source,
      frame,loop,cord,w,h,amount:0,pending:false,alive:true});
  }
  async function add(files) {
    const epoch=generation, startCount=entries.length;
    let failed=0,added=0;
    for(const file of Array.from(files)) {
      if(epoch!==generation||dead) break;
      try {
        const src=await decodePhoto(file);
        if(epoch!==generation||dead) break;
        addPrint(src,file);added++;
      } catch { failed++; }
    }
    return {added,failed,startCount};
  }
  async function addDemo() {
    if(dead || entries.length) return;
    const epoch=generation;
    const pictures=await Promise.all(['./alpine.jpg','../images/sample-1.jpg','../images/sample-3.jpg'].map(async (path,i)=>{
      const image=new Image();image.src=new URL(path,import.meta.url);
      try{await image.decode();return image;}catch{return winterPrint(i);}
    }));
    if(!dead && !entries.length && generation===epoch) pictures.forEach(source=>addPrint(source,null));
  }
  async function highResolution(item) {
    if(item.high||item.pending) return;
    item.pending=true;
    try {
      const img=item.source || await decodePhoto(item.file);
      if(!item.alive || entries[selected]!==item) return;
      item.high=texture(img,2048);item.pictureMat.map=item.high;item.pictureMat.needsUpdate=true;
    } catch { /* Keep the decoded thumbnail available. */ }
    finally { item.pending=false; }
  }
  function focus(index) {
    if(!Number.isInteger(index)||!entries[index])return false;
    selected=index;void highResolution(entries[index]);return true;
  }
  function back() {selected=-1;}
  function next(delta=1) {
    const n=entries.length;
    return n ? focus(((selected<0?(delta<0?0:-1):selected)+delta+n)%n) : false;
  }
  function onPlane(x,y,depth,out) {
    plane.setFromNormalAndCoplanarPoint(cameraDir,at.copy(cameraPos).addScaledVector(cameraDir,depth));
    ray.setFromCamera(ndc.set(x,y),camera);
    ray.ray.intersectPlane(plane,out);
    return out;
  }
  function update(t, blend, rotation, dt) {
    if(!entries.length)return;
    camera.updateMatrixWorld();camera.getWorldPosition(cameraPos);camera.getWorldDirection(cameraDir);
    camera.getWorldQuaternion(cameraQuat);
    const response=1-Math.exp(-Math.min(.12,Math.max(.001,dt || 1/60))*5.5);
    focusStrength+=(Number(selected!==-1)-focusStrength)*response;
    const count=entries.length;
    entries.forEach((item,i)=>{
      const tier=[.56,.29,.74,.45,.64,.34,.79,.51,.69][i%9];
      const azimuth=rotation+i*2.399963+.25;
      const radius=.19+1.93*tier;
      tree.set(Math.sin(azimuth)*radius,2.67-5.7*tier,Math.cos(azimuth)*radius);
      // A tilted elliptical orbit stays inside the viewport even on narrow screens.
      const a=i*6.283185/count+rotation*.42+t*.034+.024*Math.sin(t*.19+i);
      const ox=count===1?Math.sin(a)*.32:Math.sin(a)*.69;
      const oy=count===1?.04:Math.cos(a)*.49+.035*Math.sin(2*a);
      const depth=Math.max(3,cameraPos.length()-Math.cos(a+.76)*1.4);
      onPlane(ox,oy,depth,orbit);
      item.amount+=(Number(i===selected)-item.amount)*response;
      const f=item.amount;
      target.copy(tree).lerp(orbit,blend);
      target.y+=Math.sin(blend*Math.PI)*(.45+i%3*.11);
      const focusDepth=Math.min(4.5,Math.max(2.4,cameraPos.length()*.49));
      onPlane(0,.025,focusDepth,at);
      item.root.position.copy(target).lerp(at,f);
      orientation.setFromEuler(tilt.set(.025*Math.sin(a),Math.sin(azimuth)*.35,(.035+.02*blend)*Math.sin(a+i)));
      item.root.quaternion.copy(cameraQuat).multiply(orientation).slerp(cameraQuat,f);
      const heightAt=d=>2*d*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))/camera.zoom;
      const avail=heightAt(depth);
      const treeSize=.43+(.025*(i%3));
      const dense=count>5;
      const orbitSize=Math.min(avail*(dense?.115:.19)/item.h,avail*camera.aspect*(dense?.163:.25)/item.w,1.64);
      const heroH=heightAt(focusDepth);
      const heroSize=Math.min(heroH*.67/item.h,heroH*camera.aspect*.79/item.w);
      const restSize=treeSize+(orbitSize-treeSize)*blend;
      item.root.scale.setScalar(restSize+(heroSize-restSize)*f);
      const edge=1-.74*f;
      for(const [margin,m] of item.frame){
        m.scale.set((item.w+margin*edge)/(item.w+margin),(item.h+margin*edge)/(item.h+margin),1);
      }
      const ringScale=(1-.28*blend)*(1-f);
      item.loop.scale.setScalar(ringScale);
      item.loop.position.y=item.h/2+.029*edge+.032*ringScale;
      item.cord.scale.setScalar(ringScale);
      item.cord.position.y=item.h/2+.029*edge+.134*ringScale;
      item.pictureMat.color.setScalar(1-.73*Math.max(0,focusStrength-f));
      // Let surrounding pendants recede as the selected print comes forward.
      const recession=Math.max(0,focusStrength-f);
      item.root.scale.multiplyScalar(1-.98*recession);
      item.root.visible=recession<.985;
      if(f<.005 && item.high && i!==selected) {
        item.pictureMat.map=item.thumb;item.pictureMat.needsUpdate=true;
        item.high.dispose();item.high=null;
      }
    });
  }
  function pick(point) {
    camera.updateMatrixWorld();layer.updateMatrixWorld(true);ray.setFromCamera(point,camera);
    const hit=ray.intersectObjects(surfaces,false).find(hit=>hit.object.parent.visible);
    if(!hit)return false;
    const index=surfaces.indexOf(hit.object);
    if(!entries[index].root.visible)return false;
    return focus(index);
  }
  function destroy(item) {
    item.alive=false;layer.remove(item.root);
    const materials=new Set();
    item.root.traverse(m=>{if(m.isMesh){m.geometry.dispose();materials.add(m.material);}});
    materials.forEach(m=>m.dispose());
    item.thumb.dispose();item.high?.dispose();
    item.source=null;item.file=null;
  }
  function remove(index=selected) {
    if(!Number.isInteger(index)||index<0||index>=entries.length)return false;
    const [item]=entries.splice(index,1);surfaces.splice(index,1);destroy(item);
    if(index===selected)selected=-1;else if(index<selected)selected--;
    return true;
  }
  function clear() {
    generation++;selected=-1;entries.forEach(destroy);entries.length=0;surfaces.length=0;
  }
  function dispose() {dead=true;clear();scene.remove(layer);}
  return {add,addDemo,update,pick,focus,back,next,remove,clear,dispose,
    get demoOnly(){return entries.length>0 && entries.every(item=>!item.file);},
    get count(){return entries.length;},get selected(){return selected;}};
}
