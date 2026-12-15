// Low-resolution semi-Lagrangian dye. The pointer deposits both velocity
// and pigment. Buoyancy and the curl of a stream function fold the wake.
export function plume(canvas) {
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx) return null;
  let w,h,front,back,image,scale,age=10,elapsed=0;
  let px=0,py=0;
  function reset(){
    scale=Math.min(.32,355/innerWidth,272/innerHeight);
    w=canvas.width=Math.ceil(innerWidth*scale); h=canvas.height=Math.ceil(innerHeight*scale);
    front=new Float32Array(w*h*3);back=new Float32Array(front.length);
    image=ctx.createImageData(w,h);
    age=10;
  }
  reset();
  return {
    reset,
    feed(x,y){
      x*=scale;y*=scale;
      const dx=x-px,dy=y-py,dist=Math.hypot(dx,dy);
      px=x;py=y;
      if(age>.33||dist>55||dist<.25) {age=0;return}
      age=0;
      const n=Math.max(1,Math.ceil(dist/2));
      for(let j=0;j<n;j++){
        const a=x-dx*j/n,b=y-dy*j/n;
        for(let v=Math.max(1,Math.floor(b-6));v<=Math.min(h-2,b+6);v++){
          for(let u=Math.max(1,Math.floor(a-6));u<=Math.min(w-2,a+6);u++){
            const i=(u+v*w)*3, f=Math.exp(-((u-a)**2+(v-b)**2)/9);
            const q=f/(dist+1);
            front[i]+=q*(dx*.85+(v-b)*.85);
            front[i+1]+=q*(dy*.85-(u-a)*.85);
            front[i+2]=Math.min(1.4,front[i+2]+f*.39);
          }
        }
      }
    },
    advance(dt,time,rgb) {
      if(age>2.25) return;
      age+=dt; elapsed+=dt;
      if(elapsed<1/38) return;
      if(age>2.25){ctx.clearRect(0,0,w,h);front.fill(0);return}
      const step=Math.min(1.6,elapsed*30);
      elapsed=0;
      const bytes=image.data,decay=Math.pow(.934,step);
      for(let y=1;y<h-1;y++){
        const sy=Math.sin(y*.19-time),cy=Math.cos(y*.19-time);
        for(let x=1;x<w-1;x++){
          const idx=y*w+x,i=idx*3,k=idx*4;
          const d=front[i+2];
          if(d<.003 && front[i+3]+front[i-3]+front[i+3*w]+front[i-3*w]<.005) {
            back[i]=back[i+1]=back[i+2]=bytes[k+3]=0;continue;
          }
          const tx=x*.19+time*.87;
          const u=Math.min(w-1.01,Math.max(0,x-(front[i]+.67*Math.sin(tx)*cy)*step));
          const v=Math.min(h-1.01,Math.max(0,y-(front[i+1]-.67*Math.cos(tx)*sy-.36)*step));
          const ix=u|0,iy=v|0,fx=u-ix,fy=v-iy;
          for(let c=0;c<3;c++){
            const a=(iy*w+ix)*3+c,b=a+3*w;
            const sample=(front[a]*(1-fx)+front[a+3]*fx)*(1-fy)+(front[b]*(1-fx)+front[b+3]*fx)*fy;
            back[i+c]=c===2 ? sample*decay : sample*.87;
          }
          bytes[k]=rgb[0]*220;bytes[k+1]=rgb[1]*224;bytes[k+2]=rgb[2]*180+56;
          bytes[k+3]=Math.min(50,back[i+2]*62);
        }
      }
      [front,back]=[back,front];ctx.putImageData(image,0,0);
    }
  };
}
