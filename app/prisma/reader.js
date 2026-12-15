import {readingRoute} from './itinerary.js';
import {mount} from './motion.js';
import {captions} from './story-copy';
import {words,shapes} from './words';

const actions={
  it:['Pagina completa','Vai alla sezione','Vai al modulo'],
  en:['Full page','Go to section','Go to form'],
  fr:['Page complète','Voir la rubrique','Voir le formulaire'],
  de:['Ganze Seite','Zum Abschnitt','Zum Formular'],
  es:['Página completa','Ver sección','Ir al formulario']
};
const brands=['','CityBeam','Cosmora','Velvet Table'];
const text=node=>(node?.innerText||node?.textContent||'').trim().replace(/\s+/g,' ');
const number=i=>String(i).padStart(2,'0');
function describe(node){
  const next=node?.nextElementSibling;
  const paragraph=next?.matches('p')?next:next?.querySelector('p');
  const lead=text(paragraph);
  if(!lead||lead.length<16||lead===text(node))return '';
  const sentence=lead.match(/^.{25,128}?[.!?](?=\s|$)/u)?.[0];
  return sentence||(lead.length<=126?lead:'');
}

// An editorial index built only from the public headings, never from form data.
// Keep the original headings, links, focus order and forms in their document.
function chapters(main,identity,locale,start){
  const heading=main.querySelector('h1');
  const title=text(heading);
  const brand=brands[identity]||'';
  const intro=main.querySelector('.rx-hero')?'Risonix':
    main.querySelector('.citybeam-hero,.cosmora-intro,.velvet-page-hero')?brand:'';
  const items=[{title:intro||title,lead:intro?title:describe(heading),target:start}];
  const topics=[...main.querySelectorAll('h2')].filter(el=>{
    if(el.closest('details,dialog,[hidden],[aria-hidden=true],form,.rx-hero'))return false;
    const label=text(el);
    return label&&label.length<=92;
  });
  const short=main.matches('.rx-account-page,.founding-terms-main')||/privacy|cookie|termini|terms|conditions|impressum|datenschutz|privacidad/.test(location.pathname);
  const count=Math.min(short?1:3,topics.length);
  for(let i=0;i<count;i++){
    const topic=topics[Math.floor(i*topics.length/count)];
    items.push({title:text(topic).replace(/^\d+\.\s+/,''),lead:describe(topic),target:topic});
  }
  const form=main.querySelector('.cbb-request-grid form,form.citybeam-enquiry,form.velvet-waitlist-form,.restaurant-signup form');
  if(items.length===1){
    const target=form||main.querySelector('a[href^="mailto:"]')||heading;
    const step=text(main.querySelector('.cbb-steps li')).replace(/^01\s*/,'');
    items.push({title:step||captions[locale].extra[3][0],lead:form?'':text(target),target});
  }
  const contact=identity===4&&main.querySelector('a[href^="mailto:"]');
  if(form||contact)items[0].target=form||contact;
  const tag=brand||intro||captions[locale].extra[7-identity]?.[0]||'Kreluna';
  return {items,form,contact,tag,intro};
}

export function readingStory(main,identity,language,getSound){
  if(!text(main?.querySelector('h1')))return;
  const locale=words[language]?language:'it';
  const t=words[locale],story=captions[locale],labels=actions[locale];
  const root=document.createElement('section'),start=document.createElement('div');
  start.id='pr-document';start.tabIndex=-1;
  const {items,form,contact,tag,intro}=chapters(main,identity,locale,start);
  const {marks,flights}=readingRoute(identity,items.length);
  const home=locale==='it'?'':'/'+locale;
  const ids=[];
  for(const [i,{target}] of items.entries()){
    if(!target.id){target.id='pr-section-'+i;ids.push(target)}
  }
  root.className='prisma pr-reader pr-story';
  root.setAttribute('aria-label',text(main.querySelector('h1')));
  root.style.setProperty('--steps',String(items.length-1));
  root.innerHTML=`
    <div class="pr-sequence">
      <div class="pr-stage">
        <div class="pr-header">
          <a class="pr-brand" href="${home||'/'}"><svg viewBox="0 0 24 25" fill="currentColor" aria-hidden="true"><path d="${shapes[0]}"/></svg>KRELUNA</a>
          <a class="pr-index" href="${home+(home?'/projects':'/progetti')}">${t.projects}</a>
          <a class="pr-contact" href="${t.contact}">${t.talk}</a>
        </div>
        <div class="pr-backdrop" aria-hidden="true">
          ${marks.map((m,i)=>brands[m]?'<div class="pr-frame frame-'+m+'" data-stop="'+i+'" data-loaded></div>':'').join('')}
          <div class="pr-lines"></div>
        </div>
        <div class="pr-content">
          <div class="pr-copy" aria-live="polite" aria-atomic="true">
            <div class="pr-copy-in">
              <div class="pr-label"></div>
              <div class="pr-title" role="heading" aria-level="2"></div>
              <p></p>
              <div class="pr-actions"><a class="pr-main"><span></span><span aria-hidden="true">↗</span></a></div>
            </div>
          </div>
          <div class="pr-visual">
            <div class="pr-aura"></div><div class="pr-poster" aria-hidden="true"></div>
            <button type="button" class="pr-object" aria-label="${t.rotate}" aria-keyshortcuts="ArrowLeft ArrowRight Home"></button>
            <span class="pr-gesture" aria-hidden="true">⟲ &nbsp;${t.spin}</span>
          </div>
        </div>
        <canvas class="pr-space" aria-hidden="true"></canvas>
        <div class="pr-bar">
          <div class="pr-scenes" role="group" aria-label="${story.view}"></div>
          <span class="pr-count"><b></b> / ${number(items.length)}</span>
          <a href="#pr-document" class="pr-overview"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M1 3h14M1 8h14M1 13h14"/></svg>${labels[0]}</a>
          <button type="button" class="pr-scroll">${story.scroll} ↓</button>
          <button type="button" class="pr-arrow pr-up" aria-label="${story.prev}">↑</button>
          <button type="button" class="pr-arrow pr-next" aria-label="${story.next}">↓</button>
        </div>
      </div>
    </div>`;
  const $=s=>root.querySelector(s);
  const hero=$('.pr-stage'),title=$('.pr-title'),cta=$('.pr-main');
  const shared={index:0,show,engine:null,get sound(){return getSound()}};
  const buttons=items.map((item,i)=>{
    const button=document.createElement('button');
    button.type='button';button.title=item.title;button.setAttribute('aria-label',item.title);
    button.onclick=()=>shared.engine?.jump(i);
    $('.pr-scenes').append(button);return button;
  });
  const next=()=>shared.index===items.length-1?$('.pr-overview').click():shared.engine?.stepBy(1);
  $('.pr-next').onclick=next;
  $('.pr-scroll').onclick=next;
  $('.pr-up').onclick=()=>shared.engine?.stepBy(-1);
  function show(i){
    const item=items[i],mark=marks[i];
    hero.dataset.scene=String(mark);
    $('.pr-label').textContent=(intro&&i===0?t.projects:tag)+' · '+number(i+1);
    title.dataset.size=item.title.length>55?'long':item.title.length>30?'medium':'short';
    title.dataset.brand=String(!!intro&&!i);
    const parts=item.title.split(' '),end=document.createElement('em');
    if(intro&&!i){
      end.textContent='.';title.replaceChildren(item.title,end);
    }else{
      const tail=parts.splice(parts.length>=5?-2:-1);
      end.textContent=tail.join(' ');
      title.replaceChildren(parts.length?parts.join(' ')+' ':'',end);
    }
    $('.pr-copy p').textContent=item.lead;
    cta.href='#'+item.target.id;
    $('.pr-main span').textContent=item.target===form?labels[2]:i?labels[1]:contact?t.talk:t.skip;
    $('.pr-count b').textContent=number(i+1);
    $('.pr-poster').style.backgroundImage='url(/prisma/mark-'+mark+'.webp)';
    buttons.forEach((b,k)=>{b.setAttribute('aria-pressed',String(i===k));b.dataset.past=String(i>k)});
    $('.pr-next').setAttribute('aria-label',i===items.length-1?labels[0]:story.next);
  }
  show(0);
  document.body.prepend(root,start);
  const detach=mount(root,shared,{marks,flights,start});
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('.pr-object').disabled=paused;
  return {
    start,
    pause(value){
      if(paused===value)return;
      paused=value;$('.pr-object').disabled=value;shared.engine?.pause(value);
    },
    dispose(){
      detach();root.remove();start.remove();
      for(const node of ids)node.removeAttribute('id');
    }
  };
}
