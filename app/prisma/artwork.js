import {sculptor} from './sculptures.js';
import {linework} from './horizon.js';

const clamp=(v,a=-1,b=1)=>Math.min(b,Math.max(a,v));
const colors={
  lime:[.73,.99,.22],ice:[.46,.82,1],rose:[.91,.54,1],honey:[1,.62,.27],mint:[.41,1,.72]
};

// Bind to the structure, not the translated text. Graphics never replace
// links or form controls. A section owns the space occupied by its drawing.
export function artwork(root,home,id,sample){
 const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
 const entries=[],active=new Set(),pool=[];
 const tone=['lime','ice','rose','honey','lime','lime','lime','mint'][id]||'lime';
 function add(parent,index,role='',color=tone,before=false){
  if(!parent)return;
  const el=document.createElement('div');
  el.setAttribute('aria-hidden','true');
  el.className='kr-art ka-'+role+' ka-'+color;
  el.dataset.piece=String(index);
  const isLine=typeof index==='string';
  if(isLine)el.classList.add('ka-line');
  if(before)parent.prepend(el);else parent.append(el);
  entries.push({el,index,line:isLine?linework(el,index):null,color:colors[color],progress:.5,px:0,py:0});
 }
 if(home&&$('.pr-catalogue .projects-page-grid')){
  all('.projects-page-card').forEach((s,i)=>add(s,'silk','glint',['rose','ice','honey'][i%3]));
  add($('footer'),'silk','foot');
 }else if(home){
  add($('.citybeam-home'),'sky','manhattan','ice');
  add($('.statement'),0,'vision');
  add($('.software-bridge-services'),2,'stack','lime',true);
  add($('.upcoming-projects>header'),'silk','comet','rose');
  all('.editorial-home-card').forEach((el,i)=>add(el,[8,1,3][i%3],'business',['lime','mint','lime'][i%3],true));
  add($('.editorial-method .section-heading'),5,'shutter');
  all('.principle').forEach((el,i)=>add(el,['focus','identity','expand'][i],'diagram'));
  if($('.home-faq'))add($('.home-faq'),9,'shield','mint',true);
  else add($('.editorial-trust'),9,'vision','mint');
  add($('.resources-home'),6,'guide');
  add($('.principles .section-heading'),4,'signature');
  add($('.closing'),'silk','curtain');
  add($('.closing'),7,'end');
  add($('footer'),'silk','foot');
 }else{
  // Cards in the first service grid tell the story independently, also
  // on a narrow phone where a three-column grid becomes a long column.
  const order=[8,1,3,9,5,4,2,6,7,0];
  const art=i=>order[(i+id)%order.length];
  const sections=all('#main>.section');
  sections.forEach((section,i)=>{
    if(section.previousElementSibling?.classList.contains('kr-passage'))return;
    const cards=[...section.querySelectorAll(':scope>.grid>.card,:scope>.resource-grid>.resource-card')];
    const split=section.querySelector(':scope>.split>div:first-child');
    if(i===0&&cards.length){
      cards.forEach((card,j)=>add(card,art(j),'feature',tone,true));
    }else if(split){
      add(split,art(i+3),'split');
    }else if(section.querySelector('.editorial-wide')||i%4===3){
      add(section,'silk','stream');
    }else if(cards.length){
      add(section,art(i+3),'float',tone,true);
    }else{
      if(i%2===0)add(section,art(i+2),'aside',tone,true);
      else add(section,'silk','divider');
    }
  });
  const prose=all('#main .article-section,.cosmora-guide>article>section,#main>.languages~section:not(.hero,.section),.founding-terms-main>section');
  prose.forEach((s,i)=>{
    if(s.previousElementSibling?.classList.contains('kr-passage'))return;
    if(i%3===0)add(s,art(i+1),'aside',tone,true);
    else if(i%3===1)add(s,'silk','divider');
  });
  all('.citybeam-section-heading').forEach((s,i)=>{
   if(s.closest('.citybeam-photo-intro')){
    if(!i)add(s.closest('.citybeam-section'),'sky','city');
    else add(s.closest('.citybeam-section'),'silk','stream');
   }else if(s.parentElement.querySelector('.home-faq,.citybeam-request-panel'))add(s,i%2?0:9,'split');
   else add(s,i%2?2:5,'headline');
  });
  all('.velvet-section-heading,.restaurant-section-intro').forEach((s,i)=>{
   if(s.classList.contains('restaurant-section-intro'))add(s,'silk','stream');
   else add(s,[6,7,1,5,0][i%5],'headline');
  });
  add($('.restaurant-signup-copy,.velvet-waitlist-copy'),4,'split');
  add($('.velvet-definition'),'silk','stream');
  if(!$('.kr-passage + .cosmora-details'))add($('.cosmora-functions')?.parentElement,4,'cosmos',tone,true);
  all('.cosmora-functions article').forEach((el,i)=>add(el,[1,7,9][i%3],'feature',tone,true));

  if(!$('.kr-passage + .rx-features'))add($('.rx-features>div:first-child'),3,'split','mint');
  add($('.cbb-request-grid'),'sky','city');
  add($('.rx-legal-card,.rx-purchase-copy,.rx-control'),'silk','stream','mint');
  all('.founding-terms-list section:nth-child(4n) > div').forEach(el=>add(el,'silk','divider'));
  add($('footer'),'silk','foot');
 }
 const control=new AbortController();
 const on=(el,evt,fn)=>el.addEventListener(evt,fn,{passive:true,signal:control.signal});
 let running=false,dirty=true,raf=0,t=1.3,last=0,frameCount=0,late=0,blocked=false;
 let mx=0,my=0,aim=false,amp=0,next=0;
 let light=navigator.hardwareConcurrency<5||!!navigator.connection?.saveData;
 // A shared pool keeps context count and memory independent of page length.
 // Detached contexts are reused as the next chapters enter the viewport.
 function release(a){
  if(!a.slot)return;
  a.slot.node.remove();a.slot.busy=false;a.slot=null;a.el.classList.remove('ka-live');
 }
 function connect(a){
  if(a.slot||blocked)return;
  let slot=pool.find(v=>!v.busy);
  if(!slot&&pool.length<4){
    const node=document.createElement('canvas');
    let gl;
    try{gl=sculptor(node)}catch{gl=null}
    if(!gl){blocked=true;return}
    slot={node,gl};pool.push(slot);
    on(node,'webglcontextlost',()=>{
      blocked=true;
      for(const row of entries)release(row);
    });
  }
  if(slot){slot.busy=true;a.slot=slot;a.el.append(slot.node);a.changed=true}
 }
 function measure(a){
  const r=a.el.getBoundingClientRect();
  a.rect=r;
  a.progress=running?clamp((innerHeight-r.top)/(r.height+innerHeight),0,1):.5;
  if(r.width<2||r.height<2)return;
  const ratio=Math.min(devicePixelRatio||1,light?1.06:1.75,Math.sqrt((light?195000:590000)/(r.width*r.height)));
  const w=Math.round(r.width*ratio),h=Math.round(r.height*ratio);
  if(!a.changed&&w===a.w&&h===a.h)return;
  a.changed=false;a.w=w;a.h=h;
  if(a.line)a.line.resize(r.width,r.height,ratio);
  if(a.slot){
    a.slot.node.width=w;a.slot.node.height=h;
  }
 }
 function paint(a){
  const r=a.rect;if(!r||!r.height||!r.width)return;
  const x=aim?clamp((mx-r.left-r.width/2)/Math.max(1,r.width*.52)):0;
  const y=aim?clamp((r.top+r.height/2-my)/Math.max(1,r.height*.52)):0;
  a.px+=(x-a.px)*.092;a.py+=(y-a.py)*.092;
  if(a.line){
    a.line.draw(t,a.progress,a.px,a.py,amp);return;
  }
  if(!a.slot)return;
  a.slot.gl.paint(a.index,t,a.progress,a.px,a.py,amp,a.color);
  if(!a.el.classList.contains('ka-live'))a.el.classList.add('ka-live');
 }
 function queue(){if(!raf&&active.size&&!document.hidden)raf=requestAnimationFrame(frame)}
 function frame(now){
  raf=0;if(!active.size||document.hidden)return;
  if(!dirty&&light&&now<next){queue();return}
  const dt=last?Math.min(now-last,50):16;
  last=now;next=now+28;
  if(!light&&running){
    if(dt>25)late++;
    if(++frameCount===85){if(late>30){light=true;dirty=true}frameCount=0;late=0}
  }
  if(running){t+=dt*.001;amp+=((sample?.()||0)-amp)*.18}
  if(dirty){
    for(const a of active){
      if(running&&!a.line)connect(a);
      measure(a);
    }
    dirty=false;
  }
  for(const a of active)paint(a);
  if(running)queue();
 }
 const mapping=new Map(entries.map(a=>[a.el,a]));
 const observer=new IntersectionObserver(events=>{
  for(const e of events){
   const a=mapping.get(e.target);
   if(e.isIntersecting)active.add(a);
   else{active.delete(a);release(a)}
  }
  if(!active.size)last=0;
  dirty=true;queue();
 });
 const resize=new ResizeObserver(()=>{dirty=true;queue()});
 // Lazy static renders cover devices without WebGL, pauses and context swaps.
 const posters=new IntersectionObserver(events=>{
  for(const e of events)if(e.isIntersecting){
    const a=mapping.get(e.target);
    if(!a.line)a.el.style.setProperty('--still','url(/prisma/form-'+a.index+'.webp)');
    posters.unobserve(e.target);
  }
 },{rootMargin:'280px'});
 for(const a of entries){observer.observe(a.el);resize.observe(a.el);if(!a.line)posters.observe(a.el)}
 on(window,'pointermove',e=>{mx=e.clientX;my=e.clientY;aim=true});
 on(window,'pointerup',e=>{if(e.pointerType!=='mouse')aim=false});
 on(window,'pointercancel',()=>{aim=false});
 on(document.documentElement,'pointerleave',()=>{aim=false});
 on(document,'visibilitychange',()=>{last=0;dirty=true;queue()});
 on(window,'scroll',()=>{if(running){dirty=true;queue()}});
 on(window,'resize',()=>{dirty=true;queue()});
 return {
  play(value){
    running=value;dirty=true;last=0;
    if(!value){for(const a of active){release(a);a.px=a.py=0}aim=false;amp=0}
    queue();
  },
  dispose(){
    control.abort();observer.disconnect();resize.disconnect();posters.disconnect();cancelAnimationFrame(raf);
    for(const a of entries)a.el.remove();
    for(const s of pool)s.gl.dispose();
    active.clear();
  }
 };
}
