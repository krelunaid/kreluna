// Orthographic night skyline, split into independent planes for parallax.
function skyline(canvas,scale,plane){
 const ctx=canvas.getContext('2d');
 const w=canvas.width/scale,h=canvas.height/scale;
 ctx.setTransform(scale,0,0,scale,0,0);
 let seed=781+plane*700;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const alpha=plane?.89:.39;
 for(let x=0;x<w;){
  const width=10+Math.floor(random()*h*.21);
  const a=Math.sin(16*(x/w)+.8);
  const tower=random()>.79;
  const height=Math.round(h*((.16+.42*random()+a*.115+(tower?.27:0))*(plane?.68:1)));
  const y=h-height;
  ctx.lineWidth=.85;
  ctx.fillStyle=plane?'#06131e':'#07131d';
  ctx.strokeStyle='rgba(114,199,255,'+alpha*.84+')';
  ctx.beginPath();ctx.rect(x,y,width,height);ctx.fill();ctx.stroke();
  if(tower){
    const t=Math.min(h*.10,y*.82);
    ctx.beginPath();
    for(let n=0;n<3;n++)ctx.rect(x+width*(.12+n*.11),y-(n+1)*t*.19,width*(.76-n*.22),t*.19);
    ctx.fill();ctx.stroke();ctx.beginPath();
    ctx.moveTo(x+width/2,y-.57*t);ctx.lineTo(x+width/2,y-t);ctx.stroke();
    ctx.fillStyle='#cef8ff';ctx.fillRect(x+width/2-1,y-t-1,2,2);
  }
  ctx.fillStyle='rgba(76,166,224,'+alpha*.22+')';ctx.fillRect(x+1,y+1,width*.25,height);
  const windows=2+Math.floor(random()*4);
  const dx=width/(windows+1),dy=Math.max(4.4,h*.036);
  for(let col=0;col<windows;col++){
   for(let row=1;row*dy<height;row++){
    const light=random();
    ctx.fillStyle=light>.85?'rgba(206,246,255,'+alpha+')':'rgba(72,178,255,'+light*alpha*.73+')';
    ctx.fillRect(x+dx*(.55+col),y+row*dy,dx*.57,dy*.54);
   }
  }
  x+=width+1+Math.floor(random()*2);
 }
}
export function linework(host,kind){
 const city=kind==='sky';
 const count=city?3:1;
 const layers=Array.from({length:count},()=>{
   const c=document.createElement('canvas');host.append(c);return c;
 });
 const ctx=layers.at(-1).getContext('2d');
 let w,h,rgb;
 function resize(width,height,dpr){
  w=width;h=height;
  rgb=getComputedStyle(host).getPropertyValue('--rays').trim()||'186 244 73';
  layers.forEach((canvas,i)=>{
   const skylineLayer=city&&i<2;
   canvas.width=Math.max(1,Math.floor(w*dpr*(skylineLayer?1.18:1)));
   canvas.height=Math.max(1,Math.floor(h*dpr));
   if(skylineLayer)skyline(canvas,dpr,i);
  });
  ctx.setTransform(dpr,0,0,dpr,0,0);
 }
 function draw(time,p,px,py,amp){
  const t=time*.52+(p-.5)*4.2;
  if(city){
    layers[0].style.translate=(-8+(p-.5)*9+px*1.6)+'% 0';
    layers[1].style.translate=(-8-(p-.5)*14-px*1.8)+'% 0';
  }
  ctx.clearRect(0,0,w,h);
  if(kind!=='silk'&&!city){
   // Three ruled figures for the three principles. The drawing is made of
   // tangent ellipses, fine concentric cuts or rotating rhombi.
   ctx.strokeStyle='rgb('+rgb+' / .81)';ctx.lineWidth=.85;
   const size=Math.min(w*.245,h*.395);
   ctx.save();ctx.translate(w*.5,h*.5);
   for(let i=0;i<15;i++){
     const a=i/14,j=a-.5,theta=t*.57+px*.5;
     ctx.beginPath();ctx.globalAlpha=.38+.61*a;
     if(kind==='focus'){
      ctx.ellipse(size*.86*j,0,size*.73,size*.69,theta+j*.83,0,Math.PI*2);
      ctx.rotate(.04*Math.sin(theta));
     }else if(kind==='identity'){
      ctx.ellipse(0,0,size,size*(.21+.18*Math.cos(theta)),a*Math.PI+theta,0,Math.PI*2);
     }else{
      const k=size*(.35+.64*a);
      ctx.moveTo(-k,0);ctx.lineTo(0,-k);ctx.lineTo(k,0);ctx.lineTo(0,k);ctx.closePath();
      ctx.rotate(.115*Math.cos(theta));
     }
     ctx.stroke();
   }
   ctx.restore();return;
  }
  const n=city?17:w<520?27:42;
  const sections=Math.max(80,Math.round(w/8));
  ctx.globalCompositeOperation='lighter';
  const g=ctx.createLinearGradient(0,0,w,0);
  for(let k=0;k<=8;k++){
    const q=.55+.45*Math.sin(k*1.44+t);
    g.addColorStop(k/8,'rgb('+rgb+' / '+(.14+.65*q*q)+')');
  }
  ctx.strokeStyle=g;
  ctx.fillStyle='rgb('+rgb+')';
  for(let i=0;i<n;i++){
   const q=i/n,step=1/sections;
   const wave=(x)=>{
    if(city)return h*(.846+.06*Math.sin(10*x+q*1.55+t)+.148*(q-.5)*Math.cos(6.7*x-.51*t)+.028*py);
    const bend=.16*Math.sin(5.2*x+1.6*q+.66*t)+.082*Math.cos(10*x+q*3.-.51*t);
    const fold=.256*Math.sin(q*2.88+8.44*x+1.4*px+.37*t);
    return h*(.50+(.82+amp*.13)*(bend+fold)+py*.06);
   };
   ctx.lineWidth=i%8===0?1.21:.66;
   ctx.globalAlpha=i%8===0?.97:.27+.22*q;
   ctx.beginPath();
   for(let k=0;k<=sections;k++){
    const x=k*step;
    ctx.lineTo(x*w,wave(x));
   }
   ctx.stroke();
   ctx.globalAlpha=.88;
   const speed=city?.33:.079;
   for(let b=0;b<(city?4:9);b++){
    const x=((q*3.47+speed*t*(1+.43*Math.cos(i*13.5))+b*.2768+9)%1);
    const y=wave(x)+(b%2?Math.sin(b*4.+q*23.+x*14.)*h*.086:0);
    const size=b===0?2:1;
    ctx.fillRect(x*w,y,size,size);
   }
  }
 }
 return {resize,draw};
}
