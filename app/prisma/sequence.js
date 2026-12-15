import {route} from './story-copy';

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const max=route.length-1;

// Native document scrolling tracks the finger. Nothing here owns touchmove,
// navigation history or links to the original long-form content.
export function sequence(root,shared,on,still,resize){
 const hero=root.querySelector('.pr-stage'),track=root.querySelector('.pr-sequence');
 const dialog=root.querySelector('.pr-dialog');
 const main=root.querySelector('main');
 const frames=[...root.querySelectorAll('.pr-frame')];
 const footer=root.querySelector('footer');
 const copy=hero.querySelector('.pr-copy'),up=hero.querySelector('.pr-up');
 const segments=[...hero.querySelectorAll('.pr-scenes button')];
 let height=0,viewport=0,story=false,disposed=false,syncFrame=0,position=0;
 let lastStep=-1000,keyTarget=0,initial=true,travelFrame=0;
 let previous=-1,previousTone=-1;
 let settleTimer=0,touching=false,direction=0,previousY=scrollY,manual=false;
 function measure(){
   viewport=hero.offsetHeight;
   height=(track.offsetHeight-viewport)/max;
   const banner=document.querySelector('.cookie-banner:not([hidden])');
   const gap=banner?Math.max(0,innerHeight-banner.getBoundingClientRect().top):0;
   hero.style.setProperty('--consent-space',Math.round(gap)+'px');
   hero.toggleAttribute('data-banner',gap>0);
 }
 function offset(){
   if(!story||!height)return 0;
   const cursor=clamp(scrollY/height,0,max);
   // Keep the text readable for a short interval on either side of each stop.
   const scene=Math.floor(cursor),start=scene===0?0:.09;
   const t=clamp((cursor-scene-start)/(.91-start),0,1);
   return scene+t*(.74+.26*t*(3-2*t));
 }
 function interrupt(){
   clearTimeout(settleTimer);
   manual=false;
   cancelAnimationFrame(travelFrame);
   travelFrame=0;
 }
 function go(i,instant=false){
   interrupt();
   if(!story||height<=0)return;
   keyTarget=clamp(i,0,max+1);
   const y=keyTarget===max+1?footer.offsetTop:Math.round(height*keyTarget);
   const from=scrollY,dy=y-from;
   const move=top=>window.scrollTo({top,behavior:'instant'});
   if(instant||still()||Math.abs(dy)<2){move(y);return}
   const duration=clamp(680*Math.abs(dy/height),165,1020);
   const start=performance.now();
   function advance(now){
    const t=clamp((now-start)/duration,0,1);
    move(from+dy*t*(.64+.36*t*(3-2*t)));
    travelFrame=t<1?requestAnimationFrame(advance):0;
   }
   travelFrame=requestAnimationFrame(advance);
 }
 function choose(i){
   if(i===shared.index)return;
   shared.index=i;shared.show(i);
   if(!initial&&previousTone!==i)shared.sound?.theme(i);
   previousTone=i;
 }
 function sync(){
   interrupt();
   const hash=location.hash.slice(1);
   const anchor=document.getElementById(hash);
   const step=hash.match(/^scena-([1-8])$/);
   const detail=anchor&&main.contains(anchor)&&!track.contains(anchor)&&main!==anchor;
   story=!detail;
   root.classList.toggle('pr-story',story);
   root.classList.toggle('pr-detail',!story);
   root.classList.remove('pr-at-end');
   measure();
   cancelAnimationFrame(syncFrame);
   const start=initial;
   syncFrame=requestAnimationFrame(()=>{
    if(disposed)return;
    measure();
    if(story){
     if(step)go(Number(step[1])-1,true);
     else if(hash==='top'||hash==='main-content'||!start)go(0,true);
    }else{
     anchor.scrollIntoView({block:'start',behavior:'instant'});
    }
    position=offset();previous=-1;
    update();resize();
    initial=false;
   });
 }
 function update(force=false){
   if(!story||height<=0)return;
   position=offset();
   const end=scrollY>height*max+viewport*.21;
   root.classList.toggle('pr-at-end',end);
   if(!force&&Math.abs(position-previous)<.00001)return;
   previous=position;
   const page=Math.round(position);
   const dy=still()||root.classList.contains('pr-static')?0:position-page;
   const delta=clamp((Math.abs(dy)-.032)/.205,0,1);
   const fade=1-delta*delta*(3-2*delta);
   hero.toggleAttribute('data-flying',fade<.08);
   copy.inert=fade<.08;
   hero.toggleAttribute('data-start',position<=.001);
   up.disabled=position<=.001;
   segments.forEach((button,k)=>{
    const part=still()?Number(page>=k):clamp(position+1-k,0,1);
    button.style.setProperty('--played',(part*100).toFixed(2)+'%');
   });
   hero.style.setProperty('--travel',String(dy));
   hero.style.setProperty('--fade',String(fade));
   hero.style.setProperty('--pulse',String(Math.abs(dy)*2));
   frames.forEach((frame,k)=>{
    const delta=position-k-1;
    const visibility=Math.max(0,1-Math.abs(delta)*1.16);
    if(visibility>0)frame.dataset.loaded='';
    frame.style.opacity=String(still()?Number(k+1===page):visibility);
    frame.style.transform=still()?'none':'scale('+(1.015+Math.abs(delta)*.74)+')';
   });
   choose(page);
 }
 function stepBy(dir){
   const current=height?clamp(scrollY/height,0,max+1):0;
   const origin=travelFrame?keyTarget:
     dir>0?Math.floor(current+.127):Math.ceil(current-.127);
   lastStep=performance.now();go(origin+dir);
 }
 function editing(target){
   return !!dialog?.open||!!target.closest('input,textarea,select,dialog,[contenteditable=true],.cookie-banner,.pr-header details[open] div');
 }
 // Wheel and touch stay native. A new gesture takes over immediately from
 // a keyboard/button move, even in the middle of a passage.
 function gesture(dir=0){
   if(!manual)previousY=scrollY;
   interrupt();manual=true;direction=dir;
 }
 function settle(){
   clearTimeout(settleTimer);
   if(!manual||!story||touching||still()||!height||travelFrame)return;
   // Finish a short swipe only after native inertia has stopped. A new
   // gesture can interrupt this last part of the flight at any time.
   settleTimer=setTimeout(()=>{
     manual=false;
     const cursor=scrollY/height;
     if(!story||touching||still()||!height||cursor<=0||cursor>=max)return;
     const part=cursor-Math.floor(cursor);
     const target=part<.145||part>.855?Math.round(cursor):
       direction>0?Math.ceil(cursor):Math.floor(cursor);
     go(target);
   },135);
 }
 on(window,'wheel',e=>{
   if(!e.ctrlKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){
     gesture(Math.sign(e.deltaY));settle();
   }
 },{passive:true});
 on(window,'pointerdown',e=>{if(!e.target.closest('.pr-bar'))interrupt()},{passive:true});
 // The original touch target can be detached as a scene changes.
 // Listen on it directly so that releasing over a new title still settles.
 let contact;
 function endTouch(e){
   if(e?.touches.length)return;
   contact?.abort();touching=false;
   if(direction)settle();else manual=false;
 }
 on(window,'touchstart',e=>{
   if(e.target.closest('.pr-bar'))return;
   contact?.abort();
   contact=new AbortController();
   touching=true;gesture();
   for(const event of ['touchend','touchcancel']){
     e.target.addEventListener(event,endTouch,{passive:true,signal:contact.signal});
   }
 },{passive:true});
 on(document,'scrollend',()=>{if(touching&&manual)endTouch()},{passive:true});
 on(window,'scroll',()=>{
   if(!manual)return;
   if(scrollY!==previousY)direction=Math.sign(scrollY-previousY);
   previousY=scrollY;settle();
 },{passive:true});
 on(window,'keydown',e=>{
   if(!story||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||editing(e.target))return;
   if(e.key===' '&&e.target.closest('button,a,summary'))return;
   if(!['ArrowDown','ArrowUp','PageDown','PageUp',' ','Home','End'].includes(e.key))return;
   const dir=['ArrowUp','PageUp'].includes(e.key)||(e.key===' '&&e.shiftKey)?-1:1;
   if(scrollY>height*max+viewport*.6&&!['Home','End'].includes(e.key)&&(dir>0||scrollY>footer.offsetTop+8))return;
   e.preventDefault();
   if(e.repeat&&performance.now()-lastStep<345)return;
   if(e.key==='Home'||e.key==='End')go(e.key==='Home'?0:max+1);
   else stepBy(dir);
 });
 on(window,'hashchange',sync);
 on(window,'resize',measure);
 on(window,'kreluna-consent-change',measure);
 const observer=new ResizeObserver(measure);
 observer.observe(track);
 let bar;
 function consent(){
   const current=document.querySelector('.cookie-banner');
   if(current!==bar){
    if(bar)observer.unobserve(bar);
    bar=current;if(bar)observer.observe(bar);
    measure();
   }
 }
 const mutation=new MutationObserver(consent);
 mutation.observe(document.body,{childList:true});
 on(document,'click',e=>{
   const a=e.target.closest('a[href^="#"]');
   if(a&&a.hash===location.hash&&a.hash)sync();
   if(e.target.closest('.cookie-banner,.cookie-settings-trigger'))requestAnimationFrame(consent);
 });
 consent();sync();
 return {
  update,go,measure,stepBy,interrupt,
  get enabled(){return story},
  get progress(){return position},
  destroy(){disposed=true;contact?.abort();interrupt();mutation.disconnect();observer.disconnect();cancelAnimationFrame(syncFrame);root.classList.remove('pr-story','pr-detail','pr-at-end')}
 };
}
