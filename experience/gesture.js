const asset = path => new URL('../vendor/' + path, import.meta.url).href;

function classify(hand) {
  const distance = (a,b) => Math.hypot(hand[a].x-hand[b].x, hand[a].y-hand[b].y);
  const palm = Math.max(.001, distance(0,9));
  const extended = [[8,6],[12,10],[16,14],[20,18]].filter(([a,b])=>distance(a,0)>distance(b,0)*1.2).length;
  if (extended === 0 && distance(4,9)<palm*.85) return 'tree';
  if (distance(4,8)<palm*.3) return 'focus';
  if (extended===4) return 'galaxy';
  return '';
}

export function createGesture(onState,onPose,onTurn) {
  let active=null;
  function close(session) {
    if(!session || session.closed) return;
    session.closed=true;
    clearTimeout(session.timer);
    cancelAnimationFrame(session.frame);
    session.stream?.getTracks().forEach(track=>track.stop());
    session.video.pause();
    session.video.srcObject=null;
    session.model?.close();
    if(active===session) active=null;
  }
  function stop() { close(active); onState('off','手势已关闭'); }
  async function toggle() {
    if(active) {stop(); return;}
    const s={video:document.createElement('video')};
    active=s;
    s.video.muted=true; s.video.playsInline=true;
    onState('pending','正等待摄像头权限，可再次点击取消');
    const fail = message => {if(active===s){close(s);onState('off',message);}};
    s.timer=setTimeout(()=>fail('摄像头响应超时，可点击或拖动体验'),12000);
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:480},height:{ideal:360}}});
      if(s.closed){stream.getTracks().forEach(t=>t.stop());return;}
      s.stream=stream;
      stream.getVideoTracks()[0].addEventListener('ended',()=>fail('摄像头已断开，可重新开启'),{once:true});
      s.video.srcObject=stream;
      await s.video.play(); if(s.closed)return;
      clearTimeout(s.timer);s.timer=setTimeout(()=>fail('手势模型加载超时，点击仍可使用'),25000);
      const {FilesetResolver,HandLandmarker}=await import(asset('mediapipe/vision_bundle.mjs'));
      const files=await FilesetResolver.forVisionTasks(asset('mediapipe/wasm'));
      if(s.closed)return;
      const model=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:asset('hand_landmarker.task'),delegate:'CPU'},runningMode:'VIDEO',numHands:1});
      if(s.closed){model.close();return;}
      clearTimeout(s.timer);s.model=model;
      let lastTime=-1,lastFrame=0,candidate=null,since=0,latched='',lastX=null;
      onState('on','手势已开启 · 握拳收拢，张掌展开，捏合聚焦');
      function tick(now){
        if(s.closed)return;
        if(now-lastFrame>65 && s.video.readyState>=2 && lastTime!==s.video.currentTime){
          lastFrame=now;lastTime=s.video.currentTime;
          try{
            const hand=model.detectForVideo(s.video,now).landmarks[0];
            const pose=hand?classify(hand):'';
            if(pose!==candidate){candidate=pose;since=now;}
            if(now-since>260 && latched!==pose){latched=pose;if(pose)onPose(pose,hand);}
            if(hand){const x=hand[9].x;if(lastX!==null && Math.abs(lastX-x)>.008)onTurn((lastX-x)*1.25);lastX=lastX===null?x:lastX*.6+x*.4;}else lastX=null;
          }catch{fail('手势识别中断，可点击重新开启');return;}
        }
        s.frame=requestAnimationFrame(tick);
      }
      s.frame=requestAnimationFrame(tick);
    }catch(e){fail(e.name==='NotAllowedError'?'摄像头权限被拒绝，仍可拖动和点击':s.stream?'模型未能启动，仍可拖动和点击':'未找到可用摄像头，仍可拖动和点击');}
  }
  return {toggle,stop};
}
