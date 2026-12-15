import {passages,departingMark} from './passages.js';
import {createPlayhead} from './playhead.js';
import {artwork} from './artwork.js';
import {ribbon} from './ribbon.js';
import {createScene,palette} from './scene.js';
import {plume} from './smoke.js';
import {makeSound} from './sound';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
const labels={
  it:['Audio','Ferma animazioni','Riprendi animazioni'],
  en:['Sound','Pause motion','Resume motion'],
  de:['Ton','Animation stoppen','Animation starten'],
  es:['Audio','Detener animación','Reanudar animación'],
  fr:['Son','Arrêter les animations','Reprendre les animations']
};

function identity(path) {
  if(path.includes('/citybeam'))return 1;
  if(path.includes('/cosmora'))return 2;
  if(path.includes('/velvet-table'))return 3;
  if(/\/(?:contatt|contact|kontakt)/.test(path))return 4;
  if(/guide|ratgeber|guias|resources|risorse|ressources|recursos/.test(path))return 5;
  if(/automat|process|prozesse|procesos/.test(path))return 6;
  if(/\/(ai-|ia-|ki-|intelligenza-|risonix)/.test(path))return 7;
  return 0;
}

// Shared by prerendered articles, static HTML and hydrated routes. All
// insertions are decorative siblings, independent of forms and media viewers.
export function interior(path=location.pathname) {
  const page=document.body;
  if(page.querySelector('.prisma,.kr-dock'))return;
  const $=s=>document.querySelector(s);
  const sceneId=identity(path);
  const language=document.documentElement.lang.slice(0,2);
  const copy=labels[language]||labels.it;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
  const touch=matchMedia('(pointer:coarse)').matches;
  const lite=navigator.connection?.saveData||navigator.hardwareConcurrency<=4;
  const stop=new AbortController();
  const on=(el,key,fn,opts={})=>el.addEventListener(key,fn,{signal:stop.signal,...opts});
  const newPart=(parent,type,cls,hidden=true)=>{
    const node=document.createElement(type);
    node.className=cls;
    if(hidden)node.setAttribute('aria-hidden','true');
    parent.append(node);return node;
  };
  const edges=ribbon(page);
  const meter=newPart(page,'div','kr-meter');
  const mist=newPart(page,'canvas','kr-smoke');
  const focus=newPart(page,'div','kr-pointer');
  const controls=newPart(page,'div','kr-dock',false);
  const audio=newPart(controls,'button','kr-sound',false);
  const pause=newPart(controls,'button','kr-toggle',false);
  audio.type=pause.type='button';
  audio.setAttribute('aria-label',copy[0]);
  audio.setAttribute('aria-pressed','false');
  audio.title=copy[0];
  audio.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 10v4m5-9v14m5-17v20m5-15v10m5-8v6"/></svg>';
  page.classList.add('kr-inner');
  page.dataset.kr=String(sceneId);
  const host=$('.projects-page-hero,.citybeam-copy,.cosmora-intro,.velvet-page-hero,.restaurant-hero,main#main .hero,.article-hero,.cosmora-guide>article,.cbb-heading,.founding-terms-main');
  const stage=host&&newPart(host,'div','kr-emblem');
  const canvas=stage&&newPart(stage,'canvas','kr-model');
  if(stage){
    if(host.matches('#main>.hero,.article-hero,.citybeam-copy,.cosmora-intro'))host.prepend(stage);
    stage.style.setProperty('--kr-fallback','url(/prisma/mark-'+sceneId+'.webp)');
  }
  let scene,sound,flow,paused=false,visible=false,raf=0,paint=0,last=0;
  const camera=createPlayhead(1);
  const journey=passages($('main'),sceneId,()=>sound?.sample());
  const chapters=artwork(page,false,sceneId,()=>sound?.sample());
  let clock=1.5,energy=0,ux=0,uy=0,px=0,py=0,tx=0,ty=0,cx=0,cy=0,active=false;
  let angle=0,scroll=0,rect,ratio=1,coast=0,drag=null,spin=0,frames=0,slow=0,poor=lite;
  let magnet,burst=0,target=0;
  const items=[...document.querySelectorAll('main section, main .card,main .resource-card,main .projects-page-card,main .article-cover,main .cosmora-art,main .citybeam-visual,main .velvet-app-hero,main .cosmora-guide h2')];
  const inView=new Set();
  const clearMagnet=()=>{if(magnet){magnet.style.removeProperty('translate');magnet=null}};
  const leave=()=>{active=false;focus.style.opacity=0;clearMagnet()};
  function update(){
    paint=0;
    const h=innerHeight;
    const track=clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-h));
    meter.style.transform='scaleX('+track+')';
    if(stage){
      rect=stage.getBoundingClientRect();
      // Preserve the initial identity until scrolling starts, then carry
      // the outgoing form into the first passage of the page.
      target=clamp(scrollY/Math.max(rect.top+scrollY+rect.height*.68,1));
    }
    const bar=$('.cookie-banner:not([hidden]),.cb-cookie:not([hidden])');
    const space=bar?Math.max(innerHeight-bar.getBoundingClientRect().top+12,18):18;
    controls.style.bottom=Math.min(innerHeight*.58,space)+'px';
    edges.draw(scrollY,!paused);
    if(paused)return;
    for(const node of inView){
      const box=node.getBoundingClientRect();
      const p=clamp((h-box.top)/(box.height+h));
      node.style.setProperty('--kr-progress',p.toFixed(4));
    }
  }
  function schedule(){if(!paint)paint=requestAnimationFrame(update)}
  function ensure(){
    if(!paused && !document.hidden && !raf && (visible&&scene || coast>0))raf=requestAnimationFrame(tick);
  }
  function resize(){
    update();
    flow?.reset();
    if(!stage||!scene||paused)return;
    ratio=Math.min(poor?1.12:touch?1.5:1.75,devicePixelRatio||1,Math.sqrt(1500000/Math.max(rect.width*rect.height,1)));
    const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    ensure();
  }
  function tick(now){
    raf=0;if(paused||document.hidden)return;
    const gap=now-last,dt=last?Math.min(1/30,gap*.001):.017;
    last=now;clock+=dt;
    const f=1-Math.exp(-dt*7.7);
    if(coast>0){
      cx+=(tx-cx)*f*1.6;cy+=(ty-cy)*f*1.6;
      focus.style.transform='translate3d('+cx+'px,'+cy+'px,0) translate(-50%,-50%)';
      flow?.advance(dt,clock,palette[sceneId]);coast-=dt;
    }
    if(visible&&scene&&rect?.width){
      ux+=(px-ux)*f;uy+=(py-uy)*f;angle+=(spin-angle)*f;
      energy+=((sound?.sample()||0)-energy)*f;
      burst*=Math.exp(-dt*2.7);
      scroll=camera.advance(target,dt);
      const morph=scroll*scroll*(3-2*scroll);
      const size=Math.min(rect.width*.338,rect.height*.414);
      scene.render({index:sceneId,next:departingMark(sceneId),morph,dpr:ratio,x:rect.width*.5,y:rect.height*(.5+.018*Math.sin(clock)),
        size:size*(1+.2*Math.sin(Math.PI*morph)+.042*energy),time:clock,scroll,amp:energy,burst,
        quality:poor?.48:.88,pointer:[ux,uy,active?1:0],
        turn:[.24+.085*Math.cos(clock*.45)+uy*.1,.38+.16*Math.sin(clock*.39)+ux*.15+scroll*.92+angle,
          -.11+.095*Math.cos(clock*.42)+scroll*.31]});
      if(!stage.classList.contains('kr-on'))stage.classList.add('kr-on');
      if(gap>25&&gap<120)slow++;
      if(++frames===100){if(slow>36&&!poor){poor=true;flow?.reset();flow=null;resize()}frames=slow=0}
    }
    ensure();
  }
  function create(){
    if(!canvas||paused||!visible||scene)return;
    try{scene=createScene(canvas,'morph',touch?80:112)}catch{scene=null}
    resize();
  }
  function setPaused(value){
    paused=value||reduce.matches;chapters.play(!paused);journey?.play(!paused);
    page.classList.toggle('kr-still',paused);
    pause.setAttribute('aria-label',copy[paused?2:1]);
    pause.title=copy[paused?2:1];
    pause.innerHTML=paused?'&#9654;':'<i aria-hidden="true"></i>';
    if(paused){
      cancelAnimationFrame(raf);raf=0;stage?.classList.remove('kr-on');
      leave();flow?.reset();
    }else{
      if(!lite&&fine.matches&&!flow)flow=plume(mist);
      create();resize();ensure();
    }
  }
  function move(e){
    if(paused)return;
    const overInput=e.target.closest('input,textarea,select,form,[contenteditable="true"],[role="dialog"],dialog,.kr-dock');
    if(overInput){leave();return}
    const mouse=e.pointerType==='mouse'&&fine.matches;
    if(e.pointerType==='touch'){
      if(!drag||drag.id!==e.pointerId)return;
      if(drag.pending){
        const dx=Math.abs(e.clientX-drag.x),dy=Math.abs(e.clientY-drag.y);
        if(Math.max(dx,dy)<7)return;
        if(dy>=dx){drag=null;return}
        drag.pending=false;burst=.65;sound?.click();
      }
    }
    if(!active){cx=e.clientX;cy=e.clientY}
    active=true;tx=e.clientX;ty=e.clientY;
    if(rect){
      px=clamp((tx-rect.x-rect.width*.5)/(rect.width*.32),-1.6,1.6);
      py=clamp((rect.y+rect.height*.5-ty)/(rect.height*.43),-1.6,1.6);
    }
    if(drag&&drag.id===e.pointerId)spin=drag.start+(tx-drag.x)*.012;
    if(mouse){
      const hit=e.target.closest('a,button,summary');
      if(magnet!==hit)clearMagnet();
      if(hit?.matches('.button,.btn')){
        magnet=hit;const b=hit.getBoundingClientRect();
        hit.style.translate=((tx-b.x-b.width/2)*.05)+'px '+((ty-b.y-b.height/2)*.11)+'px';
      }
      focus.classList.toggle('kr-target',!!hit);
      focus.style.opacity=hit?'.86':'.6';
      flow?.feed(tx,ty);coast=flow?2.45:.66;
    }
    ensure();
  }
  const obs=new IntersectionObserver(entries=>{
    for(const e of entries){
      if(e.target===stage){
        visible=e.isIntersecting;last=0;
        if(visible){create();ensure()}
      }else if(e.isIntersecting){
        inView.add(e.target);
        if(!e.target.classList.contains('kr-seen')){
          e.target.classList.add('kr-seen');
          if(e.target.matches('section')&&scrollY>100&&performance.now()-lastCue>1900){sound?.shift();lastCue=performance.now()}
        }
      }else{inView.delete(e.target)}
    }
    schedule();
  });
  let lastCue=0;
  items.forEach(el=>obs.observe(el));
  if(stage){
    obs.observe(stage);
    on(canvas,'webglcontextlost',e=>{e.preventDefault();scene=null;stage.classList.remove('kr-on')});
    on(canvas,'webglcontextrestored',create);
    on(stage,'pointerdown',e=>{
      if(paused||!e.isPrimary||e.button!==0)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:spin,pending:e.pointerType==='touch'};
      if(drag.pending)return;
      stage.setPointerCapture(e.pointerId);burst=.75;sound?.click();
    });
  }
  on(window,'pointermove',move,{passive:true});
  for(const name of ['pointerup','pointercancel'])on(window,name,e=>{drag=null;if(e.pointerType!=='mouse')leave()});
  on(window,'blur',leave);
  on(document.documentElement,'pointerleave',leave);
  on(document,'pointerover',e=>{
    if(e.pointerType==='mouse'&&e.target.closest('a,summary,button')&&!e.target.closest('form,.kr-dock'))sound?.hover()
  });
  on(document,'click',e=>{if(e.target.closest('a,summary')&&!e.target.closest('form'))sound?.click();schedule()});
  on(window,'scroll',schedule,{passive:true});
  on(window,'resize',resize);
  on(window,'pageshow',resize);
  on(reduce,'change',()=>setPaused(reduce.matches));
  on(document,'visibilitychange',()=>{last=0;leave();if(!document.hidden){resize();ensure()}});
  on(audio,'click',async()=>{
    try{
      sound??=makeSound();
      const enabled=audio.getAttribute('aria-pressed')!=='true';
      await sound.set(enabled,sceneId%4);
      audio.setAttribute('aria-pressed',String(enabled));
    }catch{audio.disabled=true;sound?.close();sound=null}
  });
  on(pause,'click',()=>setPaused(!paused));
  const sizeWatcher=new ResizeObserver(resize);
  if(stage)sizeWatcher.observe(stage);
  const consentObserver=new MutationObserver(schedule);
  consentObserver.observe(page,{childList:true});
  const banner=$('.cookie-banner');if(banner)consentObserver.observe(banner,{attributes:true,attributeFilter:['hidden']});
  setPaused(reduce.matches);update();
  return ()=>{
    stop.abort();consentObserver.disconnect();obs.disconnect();sizeWatcher.disconnect();
    cancelAnimationFrame(raf);cancelAnimationFrame(paint);clearMagnet();
    scene?.destroy();sound?.close();edges.remove();chapters.dispose();journey?.dispose();
    for(const el of [stage,controls,focus,mist,meter])el?.remove();
    page.classList.remove('kr-inner','kr-still');delete page.dataset.kr;
    items.forEach(n=>{n.classList.remove('kr-seen');n.style.removeProperty('--kr-progress')});
  };
}
