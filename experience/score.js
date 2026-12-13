// Original 6/8 miniature for felt piano, bowed glass and strings.
// Each bar has a bass, a string voicing and six eighth-note piano slots.
const bars = [
  [38, [57,62,66], [69,0,76, 74,0,0]],
  [43, [55,59,66], [0,71,0, 69,66,0]],
  [35, [54,62,69], [64,0,66, 69,0,74]],
  [40, [55,62,67], [71,0,0, 0,0,0]],
  [43, [59,62,69], [74,0,78, 76,0,71]],
  [42, [57,62,66], [69,0,0, 66,0,64]],
  [40, [55,59,66], [0,62,0, 64,66,0]],
  [33, [57,62,64], [64,0,0, 0,0,0]],
  [38, [54,57,64], [66,0,69, 76,0,0]],
  [43, [55,59,62], [74,0,71, 69,0,0]],
  [35, [54,62,69], [0,66,0, 69,71,74]],
  [45, [57,61,64], [76,0,0, 0,0,0]],
  [43, [59,62,66], [78,0,0, 74,0,71]],
  [42, [57,62,64], [69,0,66, 64,0,0]],
  [40, [55,59,62], [62,0,64, 71,0,69]],
  [33, [57,62,64], [64,0,0, 0,0,0]]
];
const eighth = .438;
const hz = midi => 440 * 2 ** ((midi-69)/12);
const interval = {tree:1.85, galaxy:1.6, star:1.9, focus:.88, fire:.58};

function ensemble(ac) {
  const master=ac.createGain(), room=ac.createConvolver(), wet=ac.createGain();
  const mix=ac.createGain(), limiter=ac.createDynamicsCompressor();
  limiter.threshold.value=-12; limiter.knee.value=8; limiter.ratio.value=4;
  master.gain.value=0;
  mix.connect(limiter); limiter.connect(master); master.connect(ac.destination);
  mix.connect(room); room.connect(wet); wet.gain.value=.28; wet.connect(limiter);

  // Slowly decaying, decorrelated reflections. Reuse a short noise bed for wind.
  function noise(seconds,decay) {
    const buffer=ac.createBuffer(2,Math.ceil(ac.sampleRate*seconds),ac.sampleRate);
    for(let i=0;i<2;i++){
      const channel=buffer.getChannelData(i);
      for(let j=0;j<channel.length;j++){
        const age=j/ac.sampleRate;
        channel[j]=(Math.random()*2-1)*(decay?Math.min(age*40,1)*Math.exp(-3.5*age):1);
      }
    }
    return buffer;
  }
  room.buffer=noise(1.9,true);
  const air=noise(3,false);
  const strings=ac.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.29,.15,.06,.027]));
  function voice(src,at,attack,life,amplitude,pan,filter) {
    const env=ac.createGain(), panner=ac.createStereoPanner();
    const gain=env.gain;
    gain.setValueAtTime(0,at);
    gain.linearRampToValueAtTime(amplitude,at+attack);
    gain.exponentialRampToValueAtTime(.00001,at+life);
    gain.linearRampToValueAtTime(0,at+life+.03);
    if(filter){src.connect(filter);filter.connect(env);}else src.connect(env);
    panner.pan.value=pan;
    env.connect(panner);panner.connect(mix);
    src.onended=()=>{src.disconnect();filter?.disconnect();env.disconnect();panner.disconnect();};
    src.start(at);src.stop(at+life+.04);
    return panner.pan;
  }
  function tone(at,freq,amp,attack,life,pan,bowed=false) {
    const osc=ac.createOscillator();
    if(bowed)osc.setPeriodicWave(strings);
    osc.frequency.value=freq;
    voice(osc,at,attack,life,amp,pan);
  }
  function key(at,midi,amp,pan=0,bell=false) {
    const f=hz(midi), life=bell?5.5:4.7;
    tone(at,f,amp,bell?.018:.012,life,pan);
    tone(at,f*(bell?2.012:2.001),amp*.32,.008,life*.54,pan);
    tone(at,f*(bell?2.996:3.007),amp*.12,.007,life*.31,pan);
    tone(at+.007,f*1.0017,amp*.24,.032,life*.87,-pan);
  }
  function swell(at,from,to,attack,life,amp,pan) {
    const src=ac.createBufferSource(), band=ac.createBiquadFilter();
    src.buffer=air;src.loop=true;
    band.type='bandpass';band.Q.value=.86;
    band.frequency.setValueAtTime(from,at);
    band.frequency.exponentialRampToValueAtTime(to,at+attack);
    const move=voice(src,at,attack,life,amp,pan,band);
    move.setValueAtTime(pan,at);move.linearRampToValueAtTime(-pan,at+attack);
  }
  function play(step,at) {
    const index=Math.floor(step/6)%bars.length, slot=step%6;
    const [bass,chord,notes]=bars[index];
    if(!slot){
      key(at,bass,.079,-.16);
      chord.forEach((m,i)=>{
        const pan=(i-1)*.4;
        tone(at,hz(m),.031,1.36,6.1,pan,true);
        tone(at,hz(m)*1.003,.018,1.45,5.8,-pan,true);
      });
      swell(at,270,410+index*17,1.91,6,.025,.2);
    }
    if(notes[slot])key(at+(slot%3)*.012,notes[slot],slot%3?.066:.09,.18);
  }
  function accent(name,at,duration){
    if(name==='galaxy')swell(at,1100,280,.42,2.65,.089,.5);
    if(name==='tree'){
      const span=Number.isFinite(duration)?Math.min(3.5,Math.max(.25,duration)):1.7;
      swell(at,150,1250,.75*span,span+.72,.128,-.54);
    }
    if(name==='focus'){
      swell(at,240,820,.67,2.1,.076,-.25);
      tone(at,hz(74),.035,.48,3.1,.18,true);
    }
    if(name==='star'){
      key(at,81,.059,.15,true);
      key(at+.19,86,.033,-.19,true);
    }
    if(name==='fire'){
      const delay=.24+Math.random()*.19;
      swell(at+delay,175,85,.056,1.92,.34,Math.random()-.5);
      swell(at+delay+.08,900,310,.16,1.28,.059,-.25);
    }
  }
  return {master,play,accent};
}

export function createScore(){
  let ac,group,timer,closing,step=0,next=0,on=false,disposed=false;
  let last=-Infinity;
  const heard=new Map();
  function schedule(){
    if(!on||ac.state!=='running')return;
    const now=ac.currentTime;
    if(next<now)next=now+.03;
    while(next<now+.36){group.play(step++,next);next+=eighth;}
  }
  function cue(name,duration){
    if(!on||ac.state!=='running'||!Object.hasOwn(interval,name))return;
    const now=ac.currentTime;
    if(now-last<.13||now-(heard.get(name)??-Infinity)<interval[name])return;
    last=now;heard.set(name,now);
    group.accent(name,now+.012,duration);
  }
  function release(){
    clearTimeout(closing);
    if(ac&&ac.state!=='closed')ac.close().catch(()=>{});
    ac=group=null;
  }
  function stop(){
    if(!on)return;
    on=false;clearInterval(timer);
    group.master.gain.setTargetAtTime(0,ac.currentTime,.046);
    closing=setTimeout(release,340);
  }
  function toggle(){
    if(on){stop();return false;}
    if(disposed)return false;
    clearTimeout(closing);
    try{
      if(!ac||ac.state==='closed'){
        ac=new (window.AudioContext||window.webkitAudioContext)();
        group=ensemble(ac);
        last=-Infinity;heard.clear();
        next=ac.currentTime+.03;step=0;
      }
      const current=ac;
      if(ac.state!=='running')ac.resume().catch(()=>{if(ac===current)stop();});
      group.master.gain.setTargetAtTime(.78,ac.currentTime,.09);
      on=true;timer=setInterval(schedule,110);schedule();
      return true;
    }catch{on=false;clearInterval(timer);release();return false;}
  }
  return {toggle,get active(){return on;},cue,stop,dispose(){disposed=true;stop();}};
}
