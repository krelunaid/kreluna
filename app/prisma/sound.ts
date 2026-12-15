// An explicit audio action is the only code path that constructs a context.
export function makeSound() {
  const context = new AudioContext();
  const master=context.createGain(), analyser=context.createAnalyser();
  analyser.fftSize=512;
  analyser.smoothingTimeConstant=.65;
  const bins=new Uint8Array(analyser.frequencyBinCount);
  master.gain.value=0;
  master.connect(analyser).connect(context.destination);
  let on=false, base=146.83, last=-1, suspendTimer=0;
  const pad=[1,1.501,2.003].map((multiple,i)=>{
    const tone=context.createOscillator(),level=context.createGain();
    tone.frequency.value=base*multiple;
    const breath=context.createOscillator(),depth=context.createGain();
    breath.frequency.value=.126+i*.066;
    level.gain.value=.025/(1+i);depth.gain.value=.016/(1+i);
    breath.connect(depth).connect(level.gain);breath.start();
    tone.connect(level).connect(master);tone.start();
    return tone;
  });
  const bell=(multiple:number,gain:number,length:number,delay=0)=>{
    if(!on||document.hidden)return;
    const note=context.createOscillator(),env=context.createGain(),t=context.currentTime+delay;
    note.frequency.setValueAtTime(base*multiple*1.012,t);
    note.frequency.exponentialRampToValueAtTime(base*multiple,t+.055);
    env.gain.setValueAtTime(.0001,t);
    env.gain.exponentialRampToValueAtTime(gain,t+.022);
    env.gain.exponentialRampToValueAtTime(.0001,t+length);
    note.connect(env).connect(master);note.start(t);note.stop(t+length+.025);
    note.onended=()=>{note.disconnect();env.disconnect()};
  };
  function theme(index:number) {
    base=[146.83,164.81,196,130.81,174.61,220,196,146.83][index]??146.83;
    pad.forEach((v,i)=>v.frequency.setTargetAtTime(base*[1,1.501,2.003][i],context.currentTime,.18));
    bell(2,.082,1.65);bell(3,.051,1.46,.103);bell(5,.033,1.34,.225);
  }
  function focus(){
    clearTimeout(suspendTimer);
    const active=on&&!document.hidden;
    master.gain.setTargetAtTime(active?.63:0,context.currentTime,.034);
    if(active) return context.resume();
    suspendTimer=window.setTimeout(()=>void context.suspend(),210);
  }
  document.addEventListener('visibilitychange',focus);
  return {
    async set(value:boolean,index:number){on=value;await focus();if(on)theme(index)},
    theme,
    hover(){if(context.currentTime-last>.28){bell(4,.016,.185);last=context.currentTime}},
    click(){bell(2.5,.047,.38);bell(3.75,.024,.4,.042)},
    shift(){bell(1.5,.045,1.26);bell(3,.02,1.05,.14)},
    sample(){
      if(!on)return 0;
      analyser.getByteFrequencyData(bins);
      return Math.min(1,(bins[1]+bins[2]+bins[3]+bins[5]+bins[8])/680);
    },
    close(){clearTimeout(suspendTimer);document.removeEventListener('visibilitychange',focus);void context.close()}
  };
}
