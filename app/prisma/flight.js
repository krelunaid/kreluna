// The same camera can be scrubbed in either direction. Positions are in world
// units with +z along the track. Each set has a different silhouette and
// camera path, and shares the hero's depth buffer and colour palette.
const TAU=Math.PI*2;
const mix=(x,y,t)=>x+(y-x)*t;
const ramp=(a,b,t)=>{const s=Math.max(0,Math.min(1,(t-a)/(b-a)));return s*s*(3-2*s)};

export function buildSet(id){
 let seed=19571+id;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const vertices=[];
 // A tower, its LED panels and edge lights rise as one assembly.
 let onTower=false;
 // Materials: sky, polished steel, light strips, office glass, wet ground,
 // display, brushed plate, pin lights, print, electronic panel, LED signage.
 function quad(a,b,c,d,material,shade=1,tone=.5,w=1,h=1){
  for(const [p,u,v] of [[a,0,0],[b,w,0],[c,w,h],[a,0,0],[c,w,h],[d,0,h]]){
   vertices.push(...p,u,v,material+(onTower?20:0),shade,tone);
  }
 }
 function wall(x,y,z,w,h,m,l,t){
  quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],m,l,t,w,h);
 }
 function side(x,y,z,d,h,m,l,t){
  quad([x,y-h/2,z-d/2],[x,y-h/2,z+d/2],[x,y+h/2,z+d/2],[x,y+h/2,z-d/2],m,l,t,d,h);
 }
 function floor(x,y,z,w,d,m,l,t){
  quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],m,l,t,w,d);
 }
 function rib(points,z,width,depth,brightness,tint,twist=0){
  const at=(p,scale,d)=>{
   const a=twist*d,c=Math.cos(a),s=Math.sin(a);
   return [(p[0]*c-p[1]*s)*scale,(p[1]*c+p[0]*s)*scale,z+d];
  };
  points.forEach((p,k)=>{
   const q=points[(k+1)%points.length];
   const r=(a,b,u,v,m,l)=>quad(at(p,a,u),at(q,a,u),at(q,b,v),at(p,b,v),m,l,tint);
   r(1,1,0,depth,1,.6);
   r(1+width,1+width,0,depth,1,.46);
   r(1,1+width,0,0,1,.74);
   r(.997,1+width*.11,-.006,-.006,2,brightness);
   r(1+width*.86,1+width,-.004,-.004,2,brightness*.62);
  });
 }
 function billboard(x,y,z,w,h,t,sign=false){
  wall(x,y,z+.04,w+.27,h+.27,1,.8,t);
  wall(x,y,z+.02,w+.07,h+.07,2,1.3,t);
  wall(x,y,z,w,h,sign?11:5,1,t);
 }
 // The far plane is larger than the maximum camera frustum.
 wall(0,0,82,900,900,0,1,0);
 if(id<2){
  // A street grows out of the three vertical elements of the CityBeam mark.
  floor(0,-2.62,19,100,84,4,.9,.7);
  for(const s of [-1,1]){
   for(let j=0;j<19;j++){
    const x=s*(3.25+random()*2),z=(id===0?8:1)+j*2.7;
    const h=7+random()*18,t=random(),w=2+random()*3;
    onTower=true;
    wall(x+s*w/2,h/2-2.6,z,w,h,3,1,t);
    side(x,h/2-2.6,z+1.31,2.62,h,3,.78,t);
    side(x-.02*s,1.5,z+.02,.035,8.2,2,.8,t);
    wall(x+s*w/2,h-2.58,z-.015,w,.065,2,1.4,t);
    if(j%3!==0){
     side(x-.05*s,1.23,z+1.28,2.44,4.7,2,1.22,t);
     const panel=[10,11,5,10,5,11][(j+(s===1?3:0))%6];
     side(x-.06*s,1.23,z+1.28,2.37,4.6,panel,1.05,t);
    }
    const offset=s*(7+random()*9);
    wall(offset,4,z-3,3+random()*5,10+random()*24,3,.78,t);
    onTower=false;
    for(let k=0;k<4;k++){
     const lane=s*(1.9+k*.19);
     floor(lane,-2.57+k*.06,z+1,.014+random()*.035,4.9,2,1.1,t);
    }
   }
   for(let j=0;j<13;j++)floor(s*1.04,-2.6,j*4, .037,2.3,2,.86,.75);
  }
  billboard(0,0,28,8.9,5.6,1);
  if(id===0){
   const outline=[];
   for(let k=0;k<6;k++){
    const a=TAU*k/6,c=Math.cos(a),s=Math.sin(a);
    for(const [x,y] of [[.62,2.97],[-.62,2.97],[-.62,1.074]])outline.push([x*c-y*s,x*s+y*c]);
   }
   for(let j=0;j<8;j++)rib(outline,.5+j*1.2,.22,.69,1.36,j/8,.075);
  }else{
   // Staggered giant LED screens open a corridor towards Cosmora.
   for(let j=0;j<5;j++){
    const s=j%2?1:-1,z=j*4.4+3,x=s*(4.4-j*.31);
    billboard(x,.68-j*.17,z,3.8,5.35,j/5,j%2===0);
    floor(0,4.55,z,12,.16,2,1.2,j/5);
   }
  }
 }else if(id===2){
  // Four concave arms soften into elliptical golden light fittings.
  for(let j=0;j<17;j++){
   const k=ramp(1,12,j),shape=[];
   for(let i=0;i<64;i++){
    const a=TAU*i/64,c=Math.cos(a),s=Math.sin(a);
    const r=mix(3.75/(1+1.3*Math.abs(2*c*s)),2.55,k),b=a+.11*j*(1-k);
    shape.push([r*Math.cos(b)*(1+k*.34),r*Math.sin(b)]);
   }
   rib(shape,.8+j*1.52,.092,.35,1.28,j/16,.045);
  }
  for(const s of [-1,1])for(let i=0;i<72;i++){
   const x=s*(1.8+random()*2),z=12+random()*15,h=.45+1.75*random();
   wall(x,-2.8+h/2,z,.034,h,1,1,1);
   wall(x,-2.8+h,z,.15,.37,7,2,1);
  }
  billboard(0,0,28,8.9,5.6,1);
 }else if(id===3){
  // A V splits along the aisle. Reflections give way to a circuit board.
  floor(0,-2.12,15,64,78,4,1,.34);
  for(let j=0;j<17;j++){
   const k=j/16,z=1.6*j+1;
   for(const s of [-1,1]){
    const hinge=s*(.38+1.44*k),top=s*(5.2-k*3);
    const rail=(d,w,m,b)=>quad([hinge+s*d,-2.1,z],[hinge+s*(d+w),-2.1,z],[top+s*(d+w),4.3,z],[top+s*d,4.3,z],m,b,k);
    rail(0,.39,1,.82);rail(-.038,.036,2,1.55);rail(.32,.021,2,.95);
    side(s*3.35,.8,z,1.49,5.78,9,.89,k);
    side(s*3.33,-1.96,z,1.6,.035,2,1.3,k);
   }
  }
 }else if(id===4){
  // Live traces on a pair of opposed printed circuit boards.
  for(let j=0;j<18;j++){
   const z=j*1.6+.5,k=j/17;
   for(const s of [-1,1]){
    floor(0,s*2.08,z,9,1.56,9,.83,k);
    for(let i=0;i<6;i++){
     const x=s*(1.76+random()*1.8),y=.71*i-1.79;
     floor(x+s*1.6,y,z,3.15,1.36,6,.68,k);
     side(x,y-.1,z,1.36,.2,1,.74,k);
     side(x-s*.006,y-.1,z,1.32,.028,2,1.72,k);
     wall(x+s*1.6,y-.1,z-.68,3.2,.2,6,.77,k);
    }
    for(let i=0;i<6;i++)floor(s*(.29+i*.26),s*2.04,z,.011,1.6,2,.87,k);
   }
  }
 }else if(id===5){
  // Flat modules unfold around a common spine into facing printed pages.
  for(let j=0;j<31;j++){
   const z=j*.9+.4,k=j/30;
   for(const s of [-1,1]){
    const a=.12+1.5*ramp(0,22,j)+.22*Math.sin(j*.47);
    const v=(u,d)=>[s*(u*Math.cos(a)+1.41),u*Math.sin(a)-1.9,z+d];
    quad(v(0,-.54),v(4.7,-.54),v(4.7,.28),v(0,.28),8,.88,k,4.7,.82);
    quad(v(0,-.55),v(4.7,-.55),v(4.7,-.57),v(0,-.57),2,1.3,k);
    wall(s*1.4,-1.87,z,.037,.13,2,1,k);
   }
   floor(0,-1.94,z,2.65,.85,6,.59,k);
  }
 }else{
  // Closed edges of the pages turn into the two folds of a letter.
  for(let j=0;j<16;j++){
   const k=j/15,z=1.7*j+.8;
   rib([[-3,2.2],[0,2.2-1.16*k],[3,2.2],[3,-1.76],[-3,-1.76]],z,.085,.38,1.3,k);
   for(const s of [-1,1]){
    for(let i=0;i<4;i++){
     const x=s*(1.76+random()*1.98),y=random()*3.05-1.58;
     const a=[x,y,z-1.7],b=[x+.64*s,y-.24,z],c=[x,y+.11,z],d=[x-.45*s,y+.43,z];
     quad(a,b,c,a,8,.95,k);quad(a,c,d,a,6,1,k);
    }
   }
  }
 }
 // Stretched pinpoints give a local velocity reference even in the dark.
 for(let k=0;k<840;k++){
  const a=random()*TAU,r=.68+random()*5.28,x=r*Math.cos(a),y=r*Math.sin(a),z=random()*29;
  const w=.004+.016*random(),l=.12+random()*.86;
  quad([x-w,y,z],[x+w,y,z],[x+w*.1,y+.001,z+l],[x-w*.1,y+.001,z+l],7,1.65,random());
 }
 return new Float32Array(vertices);
}

const vertex=`#version 300 es
precision highp float;
in vec3 world,params;
in vec2 uv;
uniform vec4 lens; // camera x,y,z and bank
uniform vec2 scale;
uniform float construction;
out vec3 point;
out vec2 tex;
flat out vec3 mat;
out float depth;
void main(){
 point=world;
 // The street rises as the camera enters the city.
 mat=params;
 if(params.x>=20.){
  point.y=-2.62+(point.y+2.62)*construction;
  mat.x-=20.;
 }
 vec3 p=point-lens.xyz;
 float c=cos(lens.w),s=sin(lens.w);
 vec2 film=mat2(c,s,-s,c)*p.xy;
 depth=p.z;
 gl_Position=vec4(film*scale,p.z*1.001-.16,p.z);
 tex=uv;
}`;

const fragment=`#version 300 es
precision highp float;
uniform vec3 source,destination;
uniform vec4 iris;
uniform vec2 size;
uniform sampler2D photo,signage;
uniform float progress,fade,ready;
uniform int chapter;
flat in vec3 mat;
in vec3 point;
in vec2 tex;
in float depth;
out vec4 color;
float noise(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float band(float x,float w){return 1.-smoothstep(.0,w,abs(x));}
vec3 neon(float x,vec3 ink){
 return ink*(.24*band(x,.21)+.99*band(x,.027))+vec3(.8*band(x,.009));
}
void main(){
 vec2 screen=(gl_FragCoord.xy-.5*size)/size.y;
 vec2 p=(gl_FragCoord.xy-iris.xy)/size.y;
 float rim=0.;
 if(iris.w<1.){
  vec2 q=abs(p);
  float mask=length(q);
  if(chapter==0){
   vec2 r=abs(vec2(.5*q.x-.866025*q.y,.866025*q.x+.5*q.y));
   mask=min(max(q.x*2.52,q.y),max(r.x*2.52,r.y));
  }else if(chapter==1)mask=max(1.63*q.x,q.y);
  else if(chapter==2)mask=pow(sqrt(q.x)+sqrt(q.y),2.);
  else if(chapter==3)mask=max(.92*q.x-.41*p.y,q.y*.86);
  else if(chapter==4)mask=q.x+1.18*q.y;
  else if(chapter==5)mask=.68*q.x+1.45*q.y;
  else mask=max(q.x,q.y*.92);
  float dist=iris.z-mix(mask,length(p),smoothstep(.41,1.,iris.w));
  if(dist<0.)discard;
  rim=band(dist,.009)+.45*band(dist,.068);
 }
 float t=mat.z,lit=mat.y;
 int mode=int(mat.x+.1);
 vec3 ink=mix(source,destination,t);
 vec3 glow=mix(source,destination,smoothstep(.22,.68,progress));
 vec3 base=vec3(.013,.019,.024);
 vec3 c=base;
 float dust=noise(gl_FragCoord.xy)-.5;
 float haze=.7*exp(-length(screen)*4.);
 vec2 uv=tex;
 if(mode==0){
  float r=length(screen);
  c=base+glow*(.025+haze*.93+.3*band(screen.y,.044)*exp(-r*3.));
  c+=mix(vec3(.13,.15,.45),destination,.25)*band(screen.y-.12,.53)*.39;
  c+=vec3(.87,.96,1.)*band(r,.064);
 }else if(mode==1 || mode==6){
  vec3 n=normalize(cross(dFdx(point),dFdy(point)));
  vec3 v=normalize(vec3(screen,-.63));
  vec3 f=reflect(v,n);
  float b=sin((f.y*.84+f.x+point.y*.18+point.z*.12)*6.+progress*2.);
  float light=band(b-.54,.32)+.34*band(b+.5,.61);
  c+=mix(vec3(.62,.67,.73),ink,.44)*(.12+light*.62);
  c+=vec3(.74,.82,.95)*band(b-.52,.044)+.48*ink*band(b+.69,.21);
  c+=ink*.53*band(min(uv.y,1.-uv.y),.14)+dust*.056;
  if(mode==6)c*=.6;
 }else if(mode==2){
  c=ink*1.14+.26;
 }else if(mode==3){
  vec2 cells=uv*vec2(4.4,3.8);
  vec2 ij=floor(cells),q=abs(fract(cells)-.5);
  float k=noise(ij+t);
  vec3 room=mix(vec3(.91,.67,.36),vec3(.52,.81,1.),step(.33,noise(ij+2.)));
  float win=(1.-smoothstep(.31,.36,q.x))*(1.-smoothstep(.26,.32,q.y));
  float far=1.-smoothstep(6.,36.,depth);
  c+=vec3(.048,.059,.089)+ink*.22*band(fract(uv.x*2.)-.5,.08);
  c+=win*room*step(.58,k)*(.33+.47*noise(ij*.88))*far;
  c+=neon(fract(uv.y*.37)-.02,ink)*.34;
 }else if(mode==4){
  float x=point.x+.049*dust+.039*sin(point.z*39.);
  float z=point.z;
  c+=glow*(.26*band(x,1.9)+.065*(dust+.4));
  if(chapter<2){
   vec2 reflectUV=vec2(.55+.105*x,.82+.27*sin(z*.23)+dust*.11);
   c+=texture(photo,reflectUV).rgb*(.29+dust*.2)*ready*band(x,3.);
  }
  c+=ink*band(abs(x)-2.34,.83)*(.52+dust*.41);
  c+=vec3(.24,.25,.32)*band(abs(x)-1.04,.21);
  c+=vec3(.78,.89,1.)*band(x,.41)*(.27+.6*dust);
  c+=neon(fract(z*.24)-.012,ink)*.16;
 }else if(mode==5){
  vec2 coord=uv;
  if(abs(dFdx(point.x))+abs(dFdy(point.x))<.0001)
   coord=uv/vec2(2.37,4.6);
  else coord=uv/(abs(point.z-28.)<.001?vec2(8.9,5.6):vec2(3.8,5.35));
  vec2 st=(coord-.5)*vec2(abs(point.z-28.)<.001?1.:.53,1.)+vec2(.55,.5);
  vec3 picture=texture(photo,vec2(st.x,1.-st.y)).rgb;
  c=mix(ink*(.38+.37*sin(uv.y*4.+uv.x)),picture,ready);
  float panel=abs(point.z-28.)<.001?1.:.75;
  c=c*(1.14+.069*sin(uv.y*240.))*panel+ink*.055;
 }else if(mode==7){
  float d=length((uv-.5)*2.);
  if(d>.88)discard;
  c=mix(glow*.4,(.48+ink)*band(d,1.),.78);
 }else if(mode==8){
  float print=band(fract(uv.x*8.)-.5,.17)*smoothstep(.03,.13,uv.y)*smoothstep(.0,.11,.82-uv.y);
  c+=mix(vec3(.3,.34,.36),ink,.3)*(.64+.33*sin(point.z*.79+progress*4.)+.06*dust);
  c*=1.-.72*print;
  c+=neon(uv.x-.08,ink);
 }else if(mode==9){
  vec2 grid=uv*vec2(1.6,1.);
  vec2 q=abs(fract(grid)-.5);
  float r=max(q.x,q.y);
  c+=ink*(.06+.19*band(r-.32,.045)+.21*band(r-.43,.016));
  c+=vec3(.12,.17,.17)*band(r,.44);
  c+=neon(q.x-.24,ink)*step(.38,q.y)*.7;
  c+=neon(q.y-.065,ink)*step(.27,q.x)*.46;
  c+=ink*step(.83,noise(floor(grid)))*band(r,.17);
 }else if(mode==11){
  bool side=abs(dFdx(point.x))+abs(dFdy(point.x))<.0001;
  vec2 st=uv/(side?vec2(2.37,4.6):vec2(3.8,5.35));
  if(side&&point.x>0.)st.x=1.-st.x;
  vec3 led=texture(signage,vec2(st.x,1.-st.y)).rgb;
  c=led*(.92+.08*sin(uv.y*210.));
 }else{
  c+=mix(vec3(.65,.12,.34),ink,t)*(.55+.31*sin(uv.x*6.+uv.y*2.));
  c+=neon(fract(uv.y*.7+uv.x*.44)-.5,ink);
 }
 c*=lit;
 if(mode!=0){
  c=mix(c,glow*.52,smoothstep(12.,57.,depth)*.89);
  c+=haze*glow*.22;
 }
 c+=.029*dust+rim*(source+.56);
 c*=1.-.67*smoothstep(.25,.54,abs(screen.y));
 color=vec4(c,fade);
}`;

export function journey(gl,program,geometry,palette){
 const shader=program(gl,vertex,fragment),{p,u}=shader,sets=[],images=[];
 const signs=[];
 const small=matchMedia('(max-width:760px),(max-aspect-ratio:4/5)').matches;
 const paths=small?['/citybeam-hero-640.webp','/cosmora-hero-mobile.jpg','/velvet-table/night-640.webp']:
   ['/citybeam-hero-1200.webp','/cosmora-hero.jpg','/velvet-table/night-1200.webp'];
 let disposed=false;
 const blank=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,blank);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 function load(i){
  if(images[i]||!paths[i])return;
  const img=new Image();
  images[i]=img;
  img.decoding='async';
  img.onload=()=>{
   if(disposed||gl.isContextLost())return;
   const texture=gl.createTexture();
   gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.generateMipmap(gl.TEXTURE_2D);
   img.texture=texture;
  };
  img.src=paths[i];
 }
 function marquee(id){
  // Text is rasterised once per sign. The LED screen itself is a plane in
  // world space, seen from both sides of the street with perspective.
  const board=document.createElement('canvas');
  board.width=512;board.height=896;
  const ctx=board.getContext('2d');
  if(!ctx)return blank;
  const light=ctx.createLinearGradient(0,0,450,860);
  light.addColorStop(0,id?'#29103d':'#081543');
  light.addColorStop(.63,id?'#7b29c8':'#175bee');
  light.addColorStop(1,id?'#ee84fa':'#48d6ff');
  ctx.fillStyle=light;ctx.fillRect(0,0,512,896);
  ctx.strokeStyle='#fcffff';
  ctx.save();
  ctx.translate(256,409);
  for(let k=0;k<11;k++){
   ctx.save();ctx.globalAlpha=1-k*.084;ctx.scale(1+k*.072,1+k*.072);
   ctx.rotate(k*.09);
   ctx.lineWidth=k?1.6:10;ctx.beginPath();
   if(id){
    for(let i=0;i<4;i++){ctx.moveTo(0,-201);ctx.bezierCurveTo(28,-66,66,-28,201,0);ctx.rotate(Math.PI/2)}
   }else{
    for(let i=-1;i<=1;i++)ctx.rect(88*i-31,-155+68*Math.abs(i),62,295-68*Math.abs(i));
   }
   ctx.stroke();ctx.restore();
  }
  ctx.restore();ctx.textAlign='center';ctx.fillStyle='#fff';
  ctx.font='bold 72px Arial,sans-serif';ctx.fillText(id?'COSMORA':'CITYBEAM',256,118);
  ctx.font='bold 28px monospace';ctx.fillText(id?'✦    K R E L U N A    ✦':'N Y C    /    1 5 3 0',256,826);
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,board);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
 }
 function prepare(i){
  if(i<0||i>6)return;
  load(i);
  if(i<2&&!signs[i])signs[i]=marquee(i);
  if(!sets[i])sets[i]=geometry(shader,buildSet(i),[['world',3],['uv',2],['params',3]],8);
 }
 function draw({id,t,x,y,dpr,index,next}){
  if(t<=.09||t>=(id<3?.769:.822))return;
  prepare(id);
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,aspect=w/h;
  const f=Math.min(1.42,1.81*Math.sqrt(aspect)),q=ramp(.09,.365,t);
  const r=(t-.09)/.735;
  const stability=small?.66:1;
  const bank=stability*[-.19,.28,-.72,.12,.42,-.49,.18][id]*Math.sin(r*TAU)*Math.sin(r*Math.PI);
  const swing=stability*Math.sin(r*Math.PI)**2;
  const cx=[.34,.85,.29,.45,.27,.39,.33][id]*Math.sin(r*TAU+.3)*swing;
  const cy=([.66,.25,.21,.56,.58,.21,.42][id]*Math.cos(r*TAU+.4)-.08)*swing;
  const z=mix(-3.7,30.1,r);
  const alpha=1-ramp(.645,id<3?.769:.822,t);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(p);
  gl.bindVertexArray(sets[id].vao);
  gl.activeTexture(gl.TEXTURE0);
  const texture=images[id]?.texture;
  gl.bindTexture(gl.TEXTURE_2D,texture||blank);
  gl.uniform1i(u.photo,0);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,signs[id]||blank);
  gl.uniform1i(u.signage,1);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1f(u.ready,texture?1:0);
  gl.uniform1i(u.chapter,id);
  gl.uniform2f(u.scale,f/aspect,f);
  gl.uniform4f(u.lens,cx,cy,z,bank);
  gl.uniform4f(u.iris,x*dpr,h-y*dpr,(.5*Math.hypot(w,h)/h+.1)*q*q+.078*q,q);
  gl.uniform3fv(u.source,palette[index]);
  gl.uniform3fv(u.destination,palette[next]);
  gl.uniform2f(u.size,w,h);
  gl.uniform1f(u.construction,id===0?.16+.84*ramp(.24,.48,t):1);
  gl.uniform1f(u.progress,t);
  gl.uniform1f(u.fade,alpha);
  if(alpha<1){
   gl.enable(gl.BLEND);
   gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  }else gl.disable(gl.BLEND);
  gl.drawArrays(gl.TRIANGLES,0,sets[id].count);
  gl.disable(gl.BLEND);
 }
 return {draw,prepare,destroy(){
  disposed=true;
  for(const sign of signs)if(sign&&sign!==blank)gl.deleteTexture(sign);
  gl.deleteTexture(blank);
  for(const entry of images)if(entry?.texture)gl.deleteTexture(entry.texture);
  gl.deleteProgram(p);
 }};
}
