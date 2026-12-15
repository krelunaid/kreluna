// One position for the WebGL scene, background, copy and progress controls.
// Integrate a critically damped spring with a bounded following distance.
// A native fling can cross several stops between two frames on mobile.
export function createPlayhead(last){
  let position=0,velocity=0;
  function reset(value){
    velocity=0;
    position=Math.max(0,Math.min(last,value));
    return position;
  }
  function advance(target,seconds){
    if(target===position&&velocity===0)return position;
    const omega=30;
    // Small steps keep the speed limit consistent at 30, 60 and 120 Hz.
    for(let remaining=Math.min(seconds,1/30);remaining>0;remaining-=1/120){
      const dt=Math.min(remaining,1/120);
      const gap=target-position;
      const speed=2.35+Math.min(3,Math.max(0,Math.abs(gap)-.45)*1.6);
      const limit=2*speed/omega;
      const offset=-Math.max(-limit,Math.min(limit,gap));
      const decay=Math.exp(-omega*dt);
      const impulse=(velocity+omega*offset)*dt;
      position+=(offset+impulse)*decay-offset;
      velocity=(velocity-omega*impulse)*decay;
      if(position<0||position>last)return reset(position);
      if(Math.abs(target-position)<.00045&&Math.abs(velocity)<.014)return reset(target);
    }
    return position;
  }
  return {advance,reset};
}

// Accelerate and brake without a velocity jump at either end of a button move.
export function travelCurve(t){
  const edge=.16;
  if(t<edge)return t*t/(2*edge*(1-edge));
  if(t>1-edge)return 1-(1-t)**2/(2*edge*(1-edge));
  return (t-edge/2)/(1-edge);
}
