"use client";
import {useEffect, useRef, useState} from "react";
import {captions,route,catalogue} from "./story-copy";
import {makeSound} from "./sound";
import type {ProjectLocale} from "../upcoming-projects";

import {words,shapes} from "./words";
const names=['Kreluna','CityBeam','Cosmora','Velvet Table'];
const slugs=['','/citybeam','/cosmora','/velvet-table'];
const languages={it:'Italiano',en:'English',fr:'Français',de:'Deutsch',es:'Español'};
const mark=(i:number)=><svg viewBox="0 0 24 25" width="18" height="18" fill="currentColor" aria-hidden="true"><path d={shapes[i]}/></svg>;
export function Wordmark({href="#top"}:{href?:string}={}){
  return <a className="pr-brand" href={href} aria-label="Kreluna">{mark(0)}<span>KRELUNA</span></a>
}

type Shared={sound:ReturnType<typeof makeSound>|null,index:number,show?:(i:number)=>void,engine:{jump:(i:number)=>void,stepBy:(dir:number)=>void,pause:(value:boolean)=>void}|null};

type Collection={items:{name:string,status:string,category:string,tagline:string,href:string}[],discover:string};
export default function Intro({locale='it',children,collection}:{locale?:ProjectLocale,children:React.ReactNode,collection?:Collection}){
  const t=words[locale], prefix=locale==='it'?'':'/'+locale, projects=prefix?prefix+'/projects':'/progetti';
  const self=useRef<HTMLElement>(null),modal=useRef<HTMLDialogElement>(null);
  const state=useRef<Shared>({sound:null,index:0,engine:null});
  const [index,choose]=useState(0),[paused,pause]=useState(false),[audio,setAudio]=useState(false);
  const [unsupported,setUnsupported]=useState(false);
  const [unavailable,setUnavailable]=useState(false);
  const home=prefix||'/';
  const services=(collection?home:'')+(prefix?'#services':'#come-lavoriamo');
  const project=collection?.items[index];
  const shape=collection?catalogue.marks[index]:route[index];
  const item=index-1;
  const story=captions[locale],extra=story.extra[index-4];
  const scenes=collection?.items.map(p=>p.name)??[...names,...story.extra.map(v=>v[0])];
  const title=extra?extra.slice(1,3):index?t.titles[item]:t.lines;
  const lead=extra?extra[3]:index?t.text[item]:t.lead;
  const label=extra?extra[0]:index?t.tags[item]:t.label;
  const cta=extra?extra[4]:index?t.more+' '+names[index]:t.explore;
  const href=extra?extra[5]:index?prefix+slugs[index]:'#products';
  const step=(i:number)=>state.current.engine?.jump(i);
  const advance=(dir:number)=>state.current.engine?.stepBy(dir);

  useEffect(()=>{
    const root=self.current!.closest<HTMLElement>('.prisma')!,shared=state.current;
    shared.show=choose;
    const consent=()=>{delete document.documentElement.dataset.prConsent};
    window.addEventListener('kreluna-consent-change',consent);
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>{pause(reduce.matches);shared.engine?.pause(reduce.matches)};
    sync();reduce.addEventListener('change',sync);
    const close=(e:Event)=>{
      if(e instanceof KeyboardEvent && e.key!=='Escape')return;
      for(const menu of Array.from(root.querySelectorAll<HTMLDetailsElement>('.pr-header details[open]'))){
        if(!(e instanceof KeyboardEvent)&&menu.contains(e.target as Node))continue;
        menu.open=false;
        if(e instanceof KeyboardEvent)menu.querySelector('summary')?.focus();
      }
    };
    const menu=modal.current;
    const dismiss=(e:MouseEvent)=>{
      if(e.target instanceof Element && e.target.closest('a,button'))menu?.close();
    };
    menu?.addEventListener('click',dismiss);
    document.addEventListener('keydown',close);
    document.addEventListener('pointerdown',close);
    document.addEventListener('focusin',close);
    let disposed=false,dispose:(()=>void)|undefined;
    const fallback=()=>{
      root.classList.remove('pr-wait');root.classList.add('pr-static');
      root.querySelectorAll('.reveal').forEach(el=>el.classList.add('visible'));
    };
    let seen=false;
    try{seen=sessionStorage.getItem('kreluna-intro')==='seen'}catch{ /* Storage may be disabled. */ }
    if(!seen && !reduce.matches && !scrollY)root.classList.add('pr-wait');
    const timer=setTimeout(()=>root.classList.remove('pr-wait'),1600);
    import('./motion.js').then(({mount})=>{
      if(disposed)return;
      dispose=mount(root,shared);
      if(!reduce.matches && root.classList.contains('pr-static'))setUnsupported(true);
      if(root.classList.contains('pr-paused'))shared.engine?.pause(true);
    }).catch(()=>{if(!disposed){fallback();setUnsupported(true)}});
    return ()=>{
      clearTimeout(timer);disposed=true;dispose?.();
      window.removeEventListener('kreluna-consent-change',consent);consent();
      shared.sound?.close();shared.sound=null;
      menu?.removeEventListener('click',dismiss);
      document.removeEventListener('keydown',close);
      document.removeEventListener('pointerdown',close);
      document.removeEventListener('focusin',close);
      reduce.removeEventListener('change',sync);
    };
  },[]);
  const toggleMotion=()=>{
    self.current?.closest(".prisma")?.classList.toggle("pr-paused",!paused);
    state.current.engine?.pause(!paused);
    pause(!paused);
  };
  const toggle=async()=>{
    try{
      const current=state.current;
      current.sound??=makeSound();
      await current.sound.set(!audio,index);setAudio(!audio);
    }catch{setAudio(false);setUnavailable(true);state.current.sound?.close();state.current.sound=null}
  };
  const links=names.slice(1).map((s,i)=><a className={i===1?"nav-cosmora":undefined} key={s} href={prefix+slugs[i+1]}>{s}</a>);
  const software=<a href="https://software.kreluna.it/">Kreluna Software</a>;
  const languagePath=(lang:string)=>collection?(lang==='it'?'/progetti':'/'+lang+'/projects'):(lang==='it'?'/':'/'+lang);
  const langs=<nav className="pr-langs" aria-label={t.lang}>{Object.entries(languages).map(([lang,label])=><a href={languagePath(lang)} key={lang} lang={lang} hrefLang={lang} aria-label={label} aria-current={lang===locale?'page':undefined}>{lang.toUpperCase()}</a>)}</nav>;
  return <>
    <a className="skip-link" href="#main-content">{t.skip}</a>
    <header className="pr-header" ref={self}>
      <Wordmark href={collection?home:undefined}/>
      <nav className="desktop-nav" aria-label={t.menu}>
        <a href={services}>{t.services}</a>
        <details>
          <summary>{t.projects}<svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg></summary>
          <div><a href={collection?'#elenco':projects}>{t.all}</a>{links}</div>
        </details>
        {software}<a href={t.companyUrl}>{t.company}</a>
      <details className="pr-language"><summary aria-label={t.lang}>{locale.toUpperCase()}<svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg></summary><div>{langs}</div></details>
      </nav>
      <div className="pr-controls">
        <button className="pr-section-pause" aria-label={paused?t.resume:t.pause} title={paused?t.resume:t.pause} onClick={toggleMotion}>
          <svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d={paused?'M3 1v12l10-6Z':'M3 1h2.5v12H3zm5.5 0H11v12H8.5z'}/></svg>
        </button>
        <button className="pr-audio" onClick={toggle} disabled={unavailable} aria-pressed={audio} aria-label={t.sound}>
          <span aria-hidden="true">{[7,15,22,12,18,8].map((h,i)=><i key={i} style={{height:h,animationDelay:-i*.18+'s'}}/>)}</span>
          <span>{t.sound} <b>{unavailable?'—':audio?'On':'Off'}</b></span>
        </button>
        <a href={t.contact} className="pr-contact pr-magnet">{t.talk}</a>
        <button className="pr-menu-button" aria-label={t.menu} aria-haspopup="dialog" onClick={()=>modal.current?.showModal()}><i/><i/></button>
      </div>
    </header>
    <dialog className="pr-dialog" ref={modal} aria-label={t.menu}>
      <div><Wordmark href={collection?home:undefined}/><button aria-label={t.close}>×</button></div>
      <nav aria-label={t.menu}><a href={services}>{t.services}</a><a href={collection?'#elenco':projects}>{t.all}</a>{links}{software}<a href={t.companyUrl}>{t.company}</a><a href={t.contact}>{t.talk}</a></nav>
      {langs}
    </dialog>
    <canvas className="pr-mist" aria-hidden="true"/><div className="pr-cursor" aria-hidden="true"><i/></div>
    <main id="main-content" tabIndex={-1}>
    <div className="pr-sequence">
    <section className="pr-stage" data-scene={collection?shape:index} data-language={locale} aria-label="Kreluna">
      <div className="pr-backdrop" aria-hidden="true">
        {(collection?catalogue.marks:[1,2,3]).map((i,k)=><div key={i} className={'pr-frame frame-'+i} data-stop={collection?k:k+1} data-loaded={collection&&k===0?'':undefined}/>)}
        <div className="pr-lines"/>
      </div>
      <div className="pr-content">
        <div className="pr-copy" aria-live="polite" aria-atomic="true">
          <div className="pr-copy-in">
            {project&&collection?<>
              <div className="pr-label">{t.projects} · {project.category}</div>
              <h1><span className="pr-context">{t.projects} · </span>{project.name}<span aria-hidden="true">.</span></h1>
              <p>{project.tagline}</p>
              <div className="pr-actions">
                <a className="pr-main pr-magnet" href={project.href}>{collection.discover} <span aria-hidden="true">↗</span></a>
                <span className="pr-status">{project.status}</span>
              </div>
            </>:<>
            <div className="pr-label">{label}</div>
            <h1>{title.map((line,i,lines)=>i===lines.length-1?<em key={line}>{line}</em>:<span key={line}>{line}{' '}</span>)}</h1>
            <p>{lead}</p>
            <div className="pr-actions">
              <a className="pr-main pr-magnet" href={href} onClick={e=>{if(index===0&&state.current.engine&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();step(1)}}}>{cta}</a>
              <a className="pr-more" href={extra?services:index?projects:services}>{extra?t.services:index?t.all:t.services}</a>
            </div>
            </>}
          </div>
        </div>
        <div className="pr-visual">
          <div className="pr-aura"/>
          <div className="pr-poster" aria-hidden="true" style={{backgroundImage:'url(/prisma/mark-'+shape+'.webp)'}}/>
          <div className="pr-loading" aria-hidden="true">{mark(0)}KRELUNA</div>
          <button className="pr-object" aria-label={t.rotate} disabled={paused||unsupported} aria-keyshortcuts="ArrowLeft ArrowRight Home"/>
          <span className="pr-gesture" aria-hidden="true"><svg width="22" height="18" viewBox="0 0 22 18" fill="none" stroke="currentColor"><path d="M7 5C-3 6 0 13 10 13c12 0 15-7 5-8M8 10l3 3-3 3"/></svg>{t.spin}</span>
        </div>
      </div>
      <canvas className="pr-space" aria-hidden="true"/>
      <div className="pr-bar">
        <div className="pr-scenes" role="group" aria-label={t.projects}>
          {scenes.map((name,i)=><button type="button" key={name} onClick={()=>step(i)} aria-label={name} title={name} aria-pressed={index===i} data-past={i<index}/>)}
        </div>
        <span className="pr-count"><b>{String(index+1).padStart(2,'0')}</b> / {String(scenes.length).padStart(2,'0')}</span>
        <a href={collection?'#elenco':'#in-primo-piano'} className="pr-overview">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M1 3h14M1 8h14M1 13h14"/></svg>
          {collection?t.all:story.view}
        </a>
        {collection&&<nav className="pr-project-tabs" aria-label={t.projects}>{scenes.map((name,i)=>
          <button key={name} onClick={()=>step(i)} aria-pressed={i===index}>{mark(catalogue.marks[i])}{name}</button>
        )}</nav>}
        <button className="pr-scroll" onClick={()=>advance(1)}><i/>{story.scroll}</button>
        <button className="pr-arrow pr-up" aria-label={story.prev} onClick={()=>advance(-1)}>
          <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M10 17V3m-6 6 6-6 6 6"/></svg>
        </button>
        <button className="pr-arrow pr-next" aria-label={story.next} onClick={()=>advance(1)}>
          <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M10 3v14m-6-6 6 6 6-6"/></svg>
        </button>
        <button className="pr-pause" aria-label={paused?t.resume:t.pause} title={paused?t.resume:t.pause} onClick={toggleMotion} disabled={unsupported}>
          <svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d={paused?'M3 1v12l10-6Z':'M3 1h2.5v12H3zm5.5 0H11v12H8.5z'}/></svg>
        </button>
      </div>
    </section>
      <div className="pr-steps" aria-hidden="true">{scenes.map((name,i)=><div key={name} id={'scena-'+(i+1)}/>)}</div>
    </div>
      <a className="pr-return" href={'#scena-'+(index+1)}>{story.back} ↑</a>
      {children}
    </main>
  </>;
}
