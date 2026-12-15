import {sequence} from './sequence.js';
import {route as homeRoute,catalogue} from './story-copy';
import {artwork} from './artwork.js';
import {ribbon} from './ribbon.js';
import {createScene,palette} from './scene.js';
import {plume} from './smoke.js';

const clamp=(t,min=0,max=1)=>Math.max(min,Math.min(max,t));
const ease=t=>t*t*(3-2*t);
const ramp=(a,b,t)=>ease(clamp((t-a)/(b-a)));
export function mount(root,shared,reader){
  const $=s=>root.querySelector(s);
  const itinerary=reader??(root.classList.contains('pr-catalogue')?catalogue:null);
  const route=itinerary?.marks??homeRoute;
  const flightId=i=>itinerary?(itinerary.flights[i]??-1):i;
  // Long-form pages already own the pointer, sound and chapter effects.
  const edges=reader?null:ribbon(root,true);
  const hero=$('.pr-stage'),area=$('.pr-object'),canvas=$('.pr-space'),cursor=$('.pr-cursor');
  const stop=new AbortController(),on=(el,event,cb,options={})=>el.addEventListener(event,cb,{signal:stop.signal,...options});
  const system=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
  const touch=matchMedia('(pointer:coarse)').matches;
  const lite=navigator.connection?.saveData || navigator.hardwareConcurrency<5;
  let fx,smoke,frame=0,last=0,clock=1.27,visible=true,bad=0,samples=0;
  let quality=lite?.52:touch?.78:1,layout,paused=system.matches,failed=false,ready=false;
  let drag=null,dx=0,dy=0,rx=0,ry=0,x=0,y=0,tx=0,ty=0,cx=0,cy=0,active=0,hover=null;
  let position=shared.index,subject=shared.index,burst=0,opening=0,pitch=0,yaw=0,energy=0;
  const chapters=reader?null:artwork(root,true,0,()=>shared.sound?.sample());
  chapters?.play(!paused);
  let scrollFrame=0,warm=0;
  const watched=[...root.querySelectorAll('.citybeam-home, .citybeam-home-photo, .statement, .upcoming-projects, .cosmora-feature, .upcoming-image, .editorial-method, .home-steps li, .closing')];
  const still=()=>paused||system.matches;
  const book=sequence(root,shared,on,still,sizeCanvas,reader?.start);
  function showPoster(){
    root.classList.remove('pr-live','pr-wait');
    root.classList.add('pr-static');
    if(cursor)cursor.style.opacity=0;
    smoke?.reset();book.update(true);
  }
  function size(){
    if(still()||failed||!book.enabled)return;
    const a=canvas.getBoundingClientRect(),b=area.getBoundingClientRect();
    const low=quality<.55;
    const pixelBudget=touch?(low?480000:760000):(low?1090000:2400000);
    const dpr=Math.min(devicePixelRatio||1,low?1.15:touch?1.5:1.8,Math.sqrt(pixelBudget/Math.max(1,a.width*a.height)));
    layout={dpr,x:b.left+b.width/2-a.left,y:b.top+b.height/2-a.top,size:b.width/2,top:a.top,left:a.left};
    const width=Math.max(1,Math.round(a.width*dpr)), height=Math.max(1,Math.round(a.height*dpr));
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    smoke?.reset();
  }
  function paintScroll(){
    scrollFrame=0;
    book.update();
    edges?.draw(scrollY,!still()&&!book.enabled);
    root.classList.toggle('pr-down',!book.enabled||root.classList.contains('pr-at-end'));
    root.classList.toggle('pr-chapters',!book.enabled||root.classList.contains('pr-at-end'));
    if(book.enabled)return;
    for(const node of watched){
      const r=node.getBoundingClientRect();
      if(r.bottom<0 || r.top>innerHeight) continue;
      const t=still()?.5:clamp((innerHeight-r.top)/(innerHeight+r.height));
      node.style.setProperty('--progress',t.toFixed(4));
      if(node.matches('.home-steps li'))node.style.setProperty('--step-near',(still()?1:1-clamp(Math.abs(t-.45)*3.65)).toFixed(3));
    }
  }
  function scrollUpdate(){if(!scrollFrame)scrollFrame=requestAnimationFrame(paintScroll)}
  function queue(){
    if(!frame && !document.hidden && !still() && (visible && fx || smokeTime>0 || Math.abs(tx-cx)+Math.abs(ty-cy)>.6 && active))
      frame=requestAnimationFrame(tick);
  }
  let smokeTime=0;
  function tick(now){
    frame=0;
    if(document.hidden||still())return;
    if(scrollFrame){cancelAnimationFrame(scrollFrame);paintScroll()}
    const gap=now-last,dt=last?Math.min(1/30,gap/1000):.017;
    last=now;
    const chase=1-Math.exp(-dt*7),follow=1-Math.exp(-dt*15);
    cx+=(tx-cx)*follow;cy+=(ty-cy)*follow;
    if(active>0&&cursor){
      const wide=clamp(Math.abs(cx-tx)/130),high=clamp(Math.abs(cy-ty)/130);
      cursor.style.transform='translate3d('+cx+'px,'+cy+'px,0) translate(-50%,-50%) scale('+(1+wide*.4)+','+(1+high*.4)+')';
    }
    if(smoke && smokeTime>0){smoke.advance(dt,clock+now*.00016,palette[route[shared.index]]);smokeTime-=dt}
    if(visible && fx && layout){
      clock+=dt;
      x+=(tx-x)*chase;y+=(ty-y)*chase;
      rx+=(dx-rx)*follow;ry+=(dy-ry)*follow;
      const {dpr,size,x:ox,y:oy,top,left}=layout;
      const u=(x-ox-left)/size,v=(oy+top-y)/size;
      pitch+=(clamp(v,-1,1)*.19*active-pitch)*chase;
      yaw+=(clamp(u,-1,1)*.31*active-yaw)*chase;
      energy+=((shared.sound?.sample()||0)-energy)*follow;
      opening*=Math.exp(-dt*9);
      burst*=Math.exp(-dt*2.7);
      position=book.advance(dt);
      if(subject!==shared.index){subject=shared.index;dx=0;dy=0}
      const base=Math.floor(position),a=route[base],b=route[Math.min(base+1,route.length-1)];
      const t=position-base;
      const phase=ease(t),swoop=Math.sin(Math.PI*phase);
      const center=ramp(0,.274,t)*(1-ramp(.66,1,t));
      const travel=t<.54 ? 1+(touch?1.85:2.65)*ramp(.04,.383,t) : ramp(.54,.93,t)*(1+.1*Math.sin((t-.54)*Math.PI/.46));
      const px=ox+size*yaw*.095,py=oy+size*.026*Math.cos(clock*.82);
      const midX=canvas.width/(2*dpr),midY=canvas.height/(2*dpr);
      const turn=[
        .29+.079*Math.sin(clock*.49)+pitch+ry+.31*swoop,
        .45+.122*Math.sin(clock*.43)+yaw+rx+.36*Math.sin(phase*Math.PI*2)-opening*.81,
        -.19+.112*Math.sin(clock*.36-1.22)-.20*swoop+.32*opening
      ];
      fx.render({
        id:flightId(base),t,index:a,next:b,morph:phase,x:px+(midX-px)*center,y:py+(midY-py)*center,
        time:clock,amp:energy,opening:opening+swoop*.24+burst*.49,dpr,quality,turn,
        size:size*travel*(1-opening*.21+energy*.044),scroll:position*.4,
        pointer:[u,v,active],burst:burst+swoop*.85
      });
      if(!ready){
        ready=true;
        root.classList.remove('pr-wait','pr-static');
        root.classList.add('pr-live');
        book.update();
      }
      if(warm>0&&t!==0){clearTimeout(warm);warm=0}
      if(warm===0 && t===0){
        warm=setTimeout(()=>{
          if(!fx||still()||!book.enabled){warm=0;return}
          if(base<route.length-1)fx.preload(flightId(base),route[base+1]);
          if(base>0)fx.preload(flightId(base-1),route[base-1]);
          warm=-1;
        },140);
      }
      if(warm===-1&&t>0)warm=0;
      if(gap>25 && gap<240)bad++;
      if(++samples===40){
        if(bad>13 && quality>.55){
          quality=.52; sizeCanvas();
          smoke?.reset();smoke=null;
        }
        bad=0;samples=0;
      }
    }
    queue();
  }
  function sizeCanvas(){size();scrollUpdate()}
  function init(){
    if(still()||failed){showPoster();return}
    try{fx=fx||createScene(canvas,true,touch?96:128)}catch{fx=null}
    if(!fx){failed=true;showPoster();return}
    if(!reader && !lite && fine.matches && quality>.55)smoke=smoke||plume($('.pr-mist'));
    sizeCanvas();ready=false;
    queue();
  }
  function resetHover(){if(hover){hover.style.translate='';hover=null}}
  function move(e){
    if(still()||failed||reader&&!root.contains(e.target)&&!drag)return;
    const mouse=e.pointerType==='mouse'&&fine.matches;
    // Leave vertical swipes entirely to Safari. Only an intentional
    // horizontal drag on the object should rotate it or emit particles.
    if(e.pointerType==='touch'){
      if(!drag||drag.id!==e.pointerId)return;
      if(drag.pending){
        const horizontal=Math.abs(e.clientX-drag.px),vertical=Math.abs(e.clientY-drag.py);
        if(Math.max(horizontal,vertical)<7)return;
        if(vertical>=horizontal){drag=null;return}
        drag.pending=false;
        root.classList.add('pr-hold');burst=.51;
      }
    }
    if(!active){cx=x=e.clientX;cy=y=e.clientY}
    tx=e.clientX;ty=e.clientY;active=1;
    if(drag && drag.id===e.pointerId){
      dx=drag.x+(tx-drag.px)*.011;
      dy=clamp(drag.y+(ty-drag.py)*.008,-1.25,1.25);
    }
    if(mouse&&cursor){
      const item=e.target.closest('a,button,summary,input,select');
      const inside=e.target===area;
      cursor.style.opacity=inside||item?'1':'.65';
      cursor.dataset.mode=inside?'spin':item?'aim':'free';
      if(hover!==item)resetHover();
      if(item?.matches('.pr-magnet,.button')){
        hover=item;
        const r=item.getBoundingClientRect();
        item.style.translate=((tx-r.left-r.width/2)*.072)+'px '+((ty-r.top-r.height/2)*.14)+'px';
      }
      if(smoke){smoke.feed(tx,ty);smokeTime=2.4}
    }
    queue();
  }
  function leave(){active=0;if(cursor)cursor.style.opacity='0';resetHover()}
  on(area,'pointerdown',e=>{
    if(still()||failed||!e.isPrimary||e.button!==0)return;
    drag={id:e.pointerId,x:dx,y:dy,px:e.clientX,py:e.clientY,pending:e.pointerType==='touch'};
    if(drag.pending)return;
    area.setPointerCapture(e.pointerId);
    root.classList.add('pr-hold');burst=.51;move(e);
  });
  const release=e=>{
    if(e.pointerType!=='mouse')leave();
    if(!drag||drag.id!==e.pointerId)return;
    drag=null;root.classList.remove('pr-hold');
  };
  on(window,'pointerup',release);on(window,'pointercancel',release);
  on(window,'pointermove',move,{passive:true});on(document.documentElement,'pointerleave',leave);
  on(window,'blur',leave);
  on(area,'keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home'].includes(e.key)||still())return;
    e.preventDefault();
    if(e.key==='Home')dx=dy=0;
    else dx+=e.key==='ArrowLeft'?-.42:.42;
    burst=.6;
  });
  on(area,'click',e=>{
    if(!e.detail){dx+=Math.PI*2;burst=1}
    shared.sound?.click();
  });
  if(!reader)on(root,'pointerover',e=>{
    const item=e.target.closest('a,button,summary');
    if(item&&!item.contains(e.relatedTarget)&&e.pointerType==='mouse')shared.sound?.hover();
  });
  if(!reader)on(root,'click',e=>{
    if(e.target.closest('a,summary,.pr-menu-button'))shared.sound?.click();
  });
  on(window,'scroll',scrollUpdate,{passive:true});
  on(window,'resize',sizeCanvas);
  on(document,'visibilitychange',()=>{last=0;leave();if(!document.hidden){sizeCanvas();queue()}});
  on(window,'pageshow',()=>{last=0;sizeCanvas();queue()});
  on(canvas,'webglcontextlost',e=>{e.preventDefault();fx=null;root.classList.add('pr-lost');showPoster()});
  on(canvas,'webglcontextrestored',()=>{failed=false;root.classList.remove('pr-lost');init()});
  const sizes=new ResizeObserver(sizeCanvas);sizes.observe(hero);sizes.observe(area);
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.target===hero){visible=entry.isIntersecting;last=0;if(visible)queue()}
      else if(entry.isIntersecting&&!entry.target.classList.contains('visible')){
        entry.target.classList.add('visible');
        if(watched.includes(entry.target))shared.sound?.shift();
      }
    }
  },{threshold:0});
  observer.observe(hero);
  root.querySelectorAll('.reveal,.citybeam-home,.upcoming-projects,.statement,.editorial-method,.closing').forEach(node=>observer.observe(node));
  paintScroll();
  try{
    if(!sessionStorage.getItem('kreluna-intro')&&!still()&&!scrollY)opening=1;
    sessionStorage.setItem('kreluna-intro','seen');
  }catch{ /* Session storage may be disabled. */ }
  init();
  shared.engine={
    jump:book.go,stepBy:book.stepBy,
    pause(value){
      paused=value;chapters?.play(!still());leave();last=0;root.classList.toggle('pr-paused',value);
      if(still()){book.interrupt();showPoster();cancelAnimationFrame(frame);frame=0}
      else {subject=shared.index;position=book.progress;init()}
      book.update(true);paintScroll();
    }
  };
  return ()=>{
    stop.abort();observer.disconnect();sizes.disconnect();resetHover();
    cancelAnimationFrame(frame);cancelAnimationFrame(scrollFrame);
    if(warm>0)clearTimeout(warm);
    fx?.destroy();edges?.remove();chapters?.dispose();book.destroy();shared.engine=null;
  };
}
