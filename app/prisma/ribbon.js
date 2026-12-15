// The orbital paths continue at the edge of long pages. Only two narrow
// strips are painted, and only on scroll or resize. No independent clock.
export function ribbon(parent,home=false){
  const paths=[0,1].map(side=>{
    const el=document.createElement('canvas');
    el.setAttribute('aria-hidden','true');
    Object.assign(el.style,{
      position:'fixed',top:'0',height:'100%',zIndex:'19',pointerEvents:'none',
      [side?'right':'left']:'0',transform:side?'scaleX(-1)':'none',
      visibility:'hidden',
    });
    parent.append(el);
    return {el,ctx:el.getContext('2d')};
  });
  let cache='';
  function draw(scroll,on){
    const show=on&&(!home||scroll>innerHeight*.48);
    const key=[show?scroll:-1,innerWidth,innerHeight].join('/');
    if(key===cache)return;
    cache=key;
    const w=Math.min(Math.max(15,Math.round(innerWidth*.047)),96);
    const h=innerHeight,r=Math.min(devicePixelRatio||1,1.5);
    const rgb=getComputedStyle(parent).getPropertyValue('--kr-edge').trim()||'196 244 85';
    paths.forEach(({el,ctx},side)=>{
      if(!ctx)return;
      el.style.visibility=show?'visible':'hidden';
      if(!show)return;
      if(el.width!==Math.floor(w*r)||el.height!==Math.floor(h*r)){
        el.width=w*r;el.height=h*r;el.style.width=w+'px';
        ctx.setTransform(r,0,0,r,0,0);
      }
      ctx.clearRect(0,0,w,h);
      const alpha=home?Math.min(1,(scroll/innerHeight-.48)*2):1;
      const t=scroll*.0021+side*2.7;
      const fade=ctx.createLinearGradient(0,0,0,h);
      for(let j=0;j<=8;j++){
        const a=.5+.5*Math.sin(j*.92+t*.53);
        fade.addColorStop(j/8,'rgb('+rgb+' / '+alpha*(.07+.42*a*a)+')');
      }
      ctx.strokeStyle=fade;
      ctx.lineWidth=.67;
      const n=w>30?15:7;
      for(let k=0;k<n;k++){
        ctx.beginPath();
        for(let y=-6;y<=h+8;y+=7){
          const p=y/h,q=k/n;
          const x=w*(.12+q*.5+.29*Math.sin(t*.58+p*7.9+q*2.6)+.19*Math.sin(t*1.1+p*10-q));
          ctx.lineTo(x,y);
        }
        ctx.stroke();
      }
    });
  }
  return {draw,remove:()=>paths.forEach(({el})=>el.remove())};
}
