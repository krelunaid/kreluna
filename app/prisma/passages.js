import {sets} from './itinerary.js';
import {createScene} from './scene.js';
import {createPlayhead} from './playhead.js';

const clamp=n=>Math.min(1,Math.max(0,n));
const ease=t=>t*t*(3-2*t);
const ramp=(a,b,t)=>ease(clamp((t-a)/(b-a)));

// IDs correspond to the same destinations and sets used in the home story.
const stops=[
  [7,6,4],[1,6,4],[2,5,4],[3,5,4],
  [4,6,5],[5,7,4],[6,7,4],[7,6,4]
];
export function departingMark(id){
  return id===0?5:0;
}

// Choose breaks in the published structure. Do not wrap existing elements,
// move headings or split forms. Reserve shorter breaks on utility pages.
function breaks(main){
  const one=selector=>main.querySelector(selector);
  const chapters=[...main.querySelectorAll(':scope>section:not(.hero),:scope>.article>.article-section,:scope>article>section')];
  if(one('.cbb-request-grid'))return [one('footer')];
  if(one('.rx-legal-card'))return [one('.rx-legal-card h2')];
  if(one('.founding-terms-list'))return [one('.founding-terms-list')];
  if(one('.rx-hero'))return [one('.rx-features')];
  if(one('.citybeam-hero'))return [one('.citybeam-formats'),chapters.at(-2)];
  if(one('.cosmora-intro'))return [one('.cosmora-details')];
  if(one('.velvet-page-hero,.restaurant-hero')){
    return [one('.velvet-atmospheres,.restaurant-process'),one('.velvet-faq')];
  }
  if(chapters.length<2)return [chapters[0]];
  return chapters.filter((_,i)=>i===1||i===5||i===9).slice(0,3);
}

export function passages(main,identity,sample){
  if(!main)return null;
  const compact=main.matches('.rx-account-page,.cb-booking,.founding-terms-main')||main.querySelectorAll('section').length<2;
  const places=[...new Set(breaks(main).filter(Boolean))];
  if(!places.length)places.push(null);
  const entries=places.map((before,i)=>{
    const from=i?stops[identity][i-1]:departingMark(identity);
    const to=stops[identity][i];
    const section=document.createElement('div'),frame=document.createElement('div');
    section.className='kr-passage'+(compact?' kr-compact':'');
    section.setAttribute('aria-hidden','true');
    frame.className='kr-portal';
    frame.style.setProperty('--arrival','url(/prisma/mark-'+to+'.webp)');
    section.append(frame);
    if(before)before.before(section);else main.append(section);
    return {section,frame,from,to,id:sets[to],playhead:createPlayhead(1)};
  });

  // One WebGL surface is shared between the chapter breaks, including on
  // long articles. Only the passage closest to the reading position is live.
  const canvas=document.createElement('canvas');
  const touch=matchMedia('(pointer:coarse)').matches;
  const light=navigator.hardwareConcurrency<5||navigator.connection?.saveData;
  const events=new AbortController();
  const on=(el,key,fn)=>el.addEventListener(key,fn,{passive:true,signal:events.signal});
  let scene,current,paused=true,failed=false,frame=0,last=0,dirty=true,time=0;
  let dpr=1,width=0,height=0,goal=0;
  const quality=light?.48:touch?.7:.88;
  const near=new Set();
  function queue(){
    if(!paused&&!failed&&!document.hidden&&!frame&&near.size)frame=requestAnimationFrame(tick);
  }
  function invalidate(){dirty=true;queue()}
  function detach(){
    current?.frame.classList.remove('kr-playing');
    canvas.remove();current=null;last=0;
  }
  function place(){
    dirty=false;
    const h=innerHeight;
    let choice=null,distance=Infinity,top=0,size=0;
    for(const entry of near){
      const r=entry.section.getBoundingClientRect();
      if(r.bottom<0||r.top>h||r.height<1)continue;
      const d=Math.abs(r.top+(r.height-h)/2);
      if(d<distance){distance=d;choice=entry;top=r.top;size=r.height}
    }
    if(!choice){detach();return}
    const r=choice.frame.getBoundingClientRect();
    // The full journey is traversed while the frame is in view. The center
    // of the set stays with the reader briefly, then leaves with the text.
    const span=h+size-r.height*.88;
    goal=clamp((h-top-r.height*.44)/Math.max(span,1));
    if(current!==choice){
      detach();
      current=choice;
      current.frame.append(canvas);
      current.playhead.reset(goal);
      try{scene??=createScene(canvas,true,touch?80:112)}catch{failed=true}
      if(!scene){failed=true;detach();return}
      scene.prepare(current.from);
      scene.preload(current.id,current.to);
    }
    width=r.width;height=r.height;
    dpr=Math.min(devicePixelRatio||1,light?1.12:touch?1.5:1.75,Math.sqrt((touch?540000:1150000)/Math.max(1,width*height)));
    const w=Math.max(1,Math.round(width*dpr)),v=Math.max(1,Math.round(height*dpr));
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==v)canvas.height=v;
  }
  function tick(now){
    frame=0;
    if(paused||failed||document.hidden)return;
    if(dirty)place();
    if(!current||!scene)return;
    const dt=last?Math.min(1/30,(now-last)*.001):1/60;
    last=now;time+=dt;
    const {id,from,to,playhead}=current;
    const t=playhead.advance(goal,dt),phase=ease(t),arc=Math.sin(Math.PI*phase);
    const travel=t<.54?1+1.55*ramp(.04,.375,t):ramp(.54,.91,t);
    const radius=Math.min(height*.393,width*.325);
    const amp=sample?.()||0;
    scene.render({
      index:from,next:to,id,t,morph:phase,time,amp,quality,dpr,
      x:width*.5+radius*.12*Math.sin(phase*Math.PI*2),y:height*.5,
      size:radius*travel*(1+amp*.045),scroll:phase*.55,opening:arc*.22,burst:arc*.77,
      turn:[.29+.09*Math.sin(time*.7)+arc*.21,.43+.11*Math.sin(time*.61)+phase*.12-arc*.77,-.14+.09*Math.cos(time*.5)-arc*.19]
    });
    if(!current.frame.classList.contains('kr-playing'))current.frame.classList.add('kr-playing');
    queue();
  }
  const visible=new IntersectionObserver(changes=>{
    for(const e of changes){
      const entry=entries.find(x=>x.section===e.target);
      if(e.isIntersecting)near.add(entry);else near.delete(entry);
    }
    if(!near.size)detach();
    invalidate();
  });
  const sizes=new ResizeObserver(invalidate);
  for(const entry of entries){visible.observe(entry.section);sizes.observe(entry.frame)}
  on(window,'scroll',invalidate);on(window,'resize',invalidate);
  on(document,'visibilitychange',()=>{last=0;invalidate()});
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();failed=true;scene=null;detach();
  },{signal:events.signal});
  on(canvas,'webglcontextrestored',()=>{failed=false;invalidate()});
  return {
    play(enabled){
      paused=!enabled;
      if(paused){cancelAnimationFrame(frame);frame=0;detach()}
      else invalidate();
    },
    dispose(){
      events.abort();cancelAnimationFrame(frame);visible.disconnect();sizes.disconnect();
      scene?.destroy();
      for(const entry of entries)entry.section.remove();
    }
  };
}
