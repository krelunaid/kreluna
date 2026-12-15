// Planar, counter-clockwise profiles. Each [x, y, radius] corner is rounded
// before offsetting the edge loops to form the milled lips and centre inlay.
function mark() {
  const shape = [];
  for (let k=0;k<6;k++) {
    const a=k*Math.PI/3, c=Math.cos(a), s=Math.sin(a);
    for(const [x,y,r] of [[.205,.99,.065],[-.205,.99,.065],[-.205,.355,.072]])
      shape.push([x*c-y*s,x*s+y*c,r]);
  }
  return shape;
}

function silhouette(index) {
  if(index===1) return [-1,0,1].map((k)=>{
    const x=k*.55,h=k===0 ? 1 : k<0 ? .49 : .69;
    return [[x-.22,-.82,.07],[x+.22,-.82,.07],[x+.22,h,.075],[x-.22,h-.14,.065]];
  });
  if(index===2) {
    const shape=[];
    for(let i=0;i<4;i++) {
      const c=Math.cos(i*Math.PI/2),s=Math.sin(i*Math.PI/2);
      for(const [x,y,r] of [[0,1.08,.085],[-.19,.54,.11],[-.34,.34,.09],[-.54,.19,.11]])
        shape.push([x*c-y*s,x*s+y*c,r]);
    }
    return [shape];
  }
  if(index===3) return [[[-.96,.79,.09],[-.42,.79,.075],[0,-.165,.095],[.42,.79,.075],[.96,.79,.09],[.185,-.9,.09],[-.185,-.9,.09]].reverse()];
  // Folded letter, open book, offset layers and paired code brackets.
  if(index===4) return [
    [[-.93,.65,.07],[0,-.08,.055],[.93,.65,.07]],
    [[-.96,-.63,.085],[.96,-.63,.085],[.96,.49,.055],[0,-.26,.055],[-.96,.49,.055]]
  ];
  if(index===5) return [-1,1].map(s=>{
    const v=[[.04,-.78,.06],[.88,-.54,.065],[.88,.84,.065],[.04,.6,.06]];
    return s===1?v:v.map(([x,y,r])=>[-x,y,r]).reverse();
  });
  if(index===6) return [
    [[-1,.46,.085],[0,.015,.075],[1,.46,.085],[0,.91,.075]],
    ...[.28,-.18].map(y=>[[-1,y-.32,.045],[0,y-.77,.055],[1,y-.32,.045],[1,y,.05],[0,y-.45,.05],[-1,y,.05]])
  ];
  if(index===7) return [-1,1].map(s=>{
    const v=[[.14,-.58,.04],[.45,-.79,.05],[1,0,.048],[.45,.79,.05],[.14,.58,.04],[.56,0,.049]];
    return s===1?v:v.map(([x,y,r])=>[-x,y,r]).reverse();
  });
  return [mark()];
}

function rounded(shape) {
  const points=[];
  shape.forEach(([x,y,d],i)=>{
    const side=(offset)=>{
      const [u,v]=shape[(i+shape.length+offset)%shape.length];
      const q=d/Math.hypot(u-x,v-y);
      return [(u-x)*q,(v-y)*q];
    };
    const [u,v]=side(-1), [w,z]=side(1);
    for(let j=0;j<=12;j++){
      const t=j/12, a=1-t, dx=w*t-u*a, dy=z*t-v*a, L=Math.hypot(dx,dy);
      points.push([x+u*a*a+w*t*t,y+v*a*a+z*t*t,dy/L,-dx/L]);
    }
  });
  return points;
}

// The same cross-section is used on both sides, so the object can be
// spun through 360°. Layer zero is metal, one is optical resin, two is graphite.
// A common contour length and seam give successive silhouettes a one-to-one
// vertex correspondence. Arc length includes curvature to preserve bevels.
function resample(points,count=128){
  const length=[0];
  let seam=0;
  for(let i=0;i<points.length;i++){
    const [x,y,n,m]=points[i], [u,v,r,s]=points[(i+1)%points.length];
    length.push(length[i]+Math.hypot(u-x,v-y)+.045*Math.hypot(r-n,s-m));
    if(y+.06*x<points[seam][1]+.06*points[seam][0])seam=i;
  }
  const total=length.at(-1),result=[];
  let i=0;
  for(let k=0;k<count;k++){
    const t=(length[seam]+k*total/count)%total;
    if(t<length[i])i=0;
    while(i+1<points.length&&length[i+1]<t)i++;
    const a=points[i],b=points[(i+1)%points.length];
    const m=(t-length[i])/(length[i+1]-length[i]||1);
    result.push(a.map((v,j)=>v+(b[j]-v)*m));
  }
  return result;
}

export function makeMesh(index,matched=false,samples=128) {
  const shapes=silhouette(index);
  const parts=matched?3:shapes.length;
  const contours=shapes.map(shape=>matched?resample(rounded(shape),samples):rounded(shape));
  // Two sides, 20 quads and one face triangle per sample, seven floats per vertex.
  const stride=2*(20*6+3)*7;
  const count=matched?parts*contours[0].length:contours.reduce((n,loop)=>n+loop.length,0);
  const data=new Float32Array(count*stride);
  let cursor=0;
  function vertex(v,mat){
    for(let i=0;i<6;i++)data[cursor++]=v[i];
    data[cursor++]=mat;
  }
  for(let slot=0;slot<parts;slot++){
    const part=Math.min(slot,shapes.length-1);
    const shape=shapes[part];
    const loop=contours[part];
    if(slot!==part){
      // Reuse the last contour for equal-length morph buffers without rebuilding it.
      const size=loop.length*stride;
      data.copyWithin(cursor,cursor-size,cursor);
      cursor+=size;
      continue;
    }
    for(const sign of [-1,1]) {
      const layers=[
        [0,.025,1,0,1],[.055,.025,1,0,1],[.061,.022,.7,.7,1],
        [.061,.014,.1,1,2],[.071,.009,1,0,2],
        [.073,.006,.9,.4,0],[.077,0,1,0,0],[.094,0,1,0,0],
        [.098,.005,.75,.66,0],[.102,.008,1,0,2],[.108,.008,1,0,2],
        [.112,.002,1,0,0],[.201,.002,1,0,0],
        [.208,.003,.98,.15,0],[.216,.006,.85,.53,0],[.224,.013,.58,.82,0],
        [.228,.021,.22,.98,0],[.229,.028,.05,1,0],
        [.229,.037,0,1,0],[.228,.039,.2,1,2],[.229,.041,0,1,0]
      ];
      const ring=layers.map(([z,d,n,a])=>loop.map(([x,y,nx,ny])=>[x-d*nx,y-d*ny,z*sign,n*nx,n*ny,a*sign]));
      for(let j=1;j<ring.length;j++){
        for(let i=0;i<loop.length;i++){
          const k=(i+1)%loop.length, mat=layers[j][4];
          const A=ring[j-1][i],B=ring[j-1][k],C=ring[j][i],D=ring[j][k];
          vertex(A,mat);vertex(B,mat);vertex(C,mat);
          vertex(C,mat);vertex(B,mat);vertex(D,mat);
        }
      }
      const face=ring.at(-1),cx=index===1 ? (shape[0][0]+shape[1][0])/2 : 0;
      const focus={
        4:[[0,.39],[0,-.48]],
        5:[[-.46,0],[.46,0]],
        6:[[0,.46],[0,-.33],[0,-.79]],
        7:[[-.78,0],[.78,0]]
      };
      const center=[...(focus[index]?.[part]||[cx,index===3 ? -.61 : 0]),.229*sign,0,0,sign];
      face.forEach((v,i)=>{vertex(center,3);vertex(v,3);vertex(face[(i+1)%face.length],3)});
    }
  }
  return data;
}
