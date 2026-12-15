// Parametric surfaces sampled on the GPU. Each drawing uses a single
// indexed grid, including the individual leaves of the shutter and the book.
const vertex=`#version 300 es
precision highp float;precision highp int;
uniform vec3 turn;
uniform vec2 scale;
uniform float time,energy,progress;
uniform int piece;
in vec2 uv;
out vec3 position,N;
out vec2 st;
flat out float layer;
const float tau=6.28318530718;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 spin(vec3 p){
  p.yz=rot(turn.x)*p.yz;
  p.xz=rot(turn.y)*p.xz;
  p.xy=rot(turn.z)*p.xy;
  return p;
}
vec3 path(float u){
  if(piece==0)return vec3(1.13*cos(u),.52*sin(2.*u),.39*sin(u));
  if(piece==4)return .41*vec3(sin(u)+2.*sin(2.*u),cos(u)-2.*cos(2.*u),-.94*sin(3.*u));
  return vec3(.82*cos(u),.82*sin(u),.22*sin(3.*u+.65*time));
}
float box(float x){return sign(x)*pow(abs(x),.31);}
vec3 surface(vec2 v,float i){
  float u=v.x*tau,w=v.y*tau;
  float t=time,s=progress-.5;
  float ca=cos(u),sa=sin(u),cb=cos(w),sb=sin(w);
  if(piece==0||piece==4||piece==7){
    vec3 center=path(u);
    vec3 z=normalize(path(u+.002)-path(u-.002));
    vec3 x=normalize(cross(z,vec3(0,0,1))), y=cross(z,x);
    float pitch=piece==0 ? u+.42*sin(t*.4)+s*1.6 : u*2.+t*.26+s*2.;
    vec2 q=rot(pitch)*(piece==4?vec2(.21*cb,.157*sb):vec2(.307*cb,.126*sb));
    if(piece==7)q=rot(pitch)*vec2(.33*cb,.124*sb);
    return center+(x*q.x+y*q.y)*(1.+energy*.08);
  }
  if(piece==1){
    // Gimbal rings on independently rotating axes.
    float R=1.-i*.157;
    if(i>3.5)return .317*vec3(ca*cb,sa*cb,sb);
    vec3 p=vec3((R+.064*cb)*ca,(R+.064*cb)*sa,sb*.085);
    p.xz=rot(sin(t*.45+i*1.31)+s*2.)*p.xz;
    p.yz=rot(i*.72+t*.24)*p.yz;
    return p;
  }
  if(piece==2){
    // A stack of milled, rounded square wafers. Fan out during the reading.
    float n=i-2.;
    vec3 p=vec3(box(ca)*(.66+.075*box(cb)),.041*box(sb),box(sa)*(.66+.075*box(cb)));
    p.xz=rot(.68+n*(.09+.085*sin(t*.78)+s*.54))*p.xz;
    p.y+=n*(.235+.052*cos(t*.62)+s*.25+energy*.04);
    return p;
  }
  if(piece==3){
    float a=i/25.,f=a-.5;
    float phase=2.*tau*a+time*.78+progress*4.;
    vec3 p=vec3(.024*box(sb),(.49+.049*box(cb))*ca,(.49+.049*box(cb))*sa);
    p.x+=f*2.35;
    p.y+=.31*sin(phase);p.z+=.26*cos(phase);
    p.yz=rot(.44*sin(phase))*p.yz;
    return p;
  }
  if(piece==5){
    // Iris made from a circle of thin polished fins.
    float a=i*tau/42.;
    vec3 p=vec3(.33*box(ca),.032*box(sa),.32*box(sb));
    p.xy*=.90+.10*box(cb);
    p.xz=rot(.36+.50*sin(t*.43+a*3.+s*4.))*p.xz;
    p.yz=rot(.33+.52*sin(t*.59+progress*2.7))*p.yz;
    p.x+=.738+.044*cos(a*3.+t);
    p.xy=rot(a)*p.xy;
    return p;
  }
  if(piece==6){
    float f=i/17.-.5;
    vec3 p=vec3(.44*box(ca),.024*box(sb),.64*box(sa));
    p.xz*=.95+.05*box(cb);
    p.x+=.546;
    p.xy=rot(1.57+f*(2.5+.32*sin(t*.56)+s*1.8))*p.xy;
    p.x-=f*.32;p.y-=.40;
    return p;
  }
  if(piece==8){
    float x=mod(i,4.)-1.5,y=mod(floor(i*.25),4.)-1.5,z=floor(i*.0625)-1.5;
    vec3 p=vec3(box(ca)*(.138+.026*box(cb)),.165*box(sb),box(sa)*(.138+.026*box(cb)));
    p+=vec3(x,y,z)*(.41+.06*sin(t*.61)+s*.16);
    p.xz=rot(y*(.22+.25*sin(t*.5)+s*.42))*p.xz;
    return p;
  }
  // Orbital shell split along its latitude lines.
  float a=(i/28.-.5)*2.84;
  vec3 p=vec3(ca*(.98+.041*cb),.025*sb,sa*(.98+.041*cb));
  p.xz*=cos(a);p.y+=.98*sin(a);
  p.yz=rot(.12*sin(t*.7+a*4.)+.4*s)*p.yz;
  return p;
}
void main(){
  float i=float(gl_InstanceID);
  st=uv;layer=i;
  vec3 v=surface(uv,i);
  vec2 e=vec2(.0002,0.);
  vec3 a=surface(uv+e,i)-surface(uv-e,i);
  vec3 b=surface(uv+e.yx,i)-surface(uv-e.yx,i);
  position=spin(v);
  N=normalize(spin(cross(a,b)));
  float w=1.-position.z*.136;
  gl_Position=vec4(position.xy*scale,-position.z*.30,w);
}`;
const fragment=`#version 300 es
precision highp float;precision highp int;
in vec3 position,N;
in vec2 st;
flat in float layer;
uniform vec3 tint;
uniform float time,energy,progress;
uniform int piece;
out vec4 color;
float noise(vec2 p){
 vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float band(float x,float width,float blur){return 1.-smoothstep(width,width+blur,abs(x));}
void main(){
 vec3 n=normalize(N),v=normalize(vec3(0,0,7.36)-position);
 if(dot(v,n)<0.)n=-n;
 vec3 r=reflect(-v,n);
 float h=.74*r.y-.37*r.x+.33*r.z+.16*sin(.54*time)+.22*position.y;
 float grain=noise(gl_FragCoord.xy)-.5;
 vec3 chrome=vec3(.029,.033,.036)
  +vec3(.34,.38,.42)*band(h-.41,.033,.37)
  +vec3(.81,.8,.76)*band(h-.53,.009,.08)
  +vec3(.68,.70,.73)*band(h+.62,.058,.18)
  +vec3(.62,.67,.72)*band(h+.2,.009,.029);
 chrome*=1.-.94*band(r.x-.42,.06,.085);
 chrome+=vec3(.94,.97,.99)*band(.68*r.x+r.z-.6,.03,.063);
 chrome+=tint*(.48*band(h+.37,.03,.14)+.41*band(r.x+.7,.03,.16));
 float rim=pow(1.-abs(dot(n,v)),2.42);
 float distanceLight=1.+.2*position.z;
 float b=abs(fract(st.y*2.+.28)-.5);
 float rib=abs(fract(st.y*44.)-.5);
 float line=band(b-.196,.005,.009);
 float lit=band(b,.05,.024)+line;
 float grainline=.22*band(rib-.49,.012,.09);
 float wire=band(abs(fract(st.x*154.)-.5),.016,.12);
 if(piece==0||piece==4||piece==7){
  chrome*=.99-grainline;
  chrome+=wire*.18*smoothstep(.22,.37,b);
  chrome*=1.-.84*band(b-.11,.015,.025);
  lit+=.45*band(b-.33,.003,.009);
 }else{
  float litLayer=0.;
  if(piece==1)litLayer=layer==4.?1.:.0;
  if(piece==2)litLayer=layer==2.?.88:0.;
  if(piece==3)litLayer=mod(layer,7.)==2.?.96:0.;
  if(piece==5)litLayer=mod(layer,7.)==0.?.87:0.;
  if(piece==6)litLayer=mod(layer,5.)==0.?.9:0.;
  if(piece==8)litLayer=mod(layer,7.)==1.?.91:0.;
  if(piece==9)litLayer=mod(layer,5.)==0.?.94:0.;
  lit=litLayer+(1.-litLayer)*band(b-.211,.012,.016)*.85;
  if(piece==2||piece==6||piece==8||piece==5)chrome+=vec3(.094,.10,.118)+position.z*.07;
 }
 float sweep=.5+.5*cos(st.x*12.566-time*1.54+progress*8.+layer*.41);
 vec3 resin=tint*(.73+.27*sweep+energy*.2)+vec3(.25)*rim+.34*chrome;
 vec3 rgb=mix(chrome*distanceLight,resin,clamp(lit,0.,1.));
 rgb+=rim*(vec3(.31)+tint*.24)+grain*.047;
 rgb*=.82+position.z*.17;
 color=vec4(rgb,1.);
}`;

// Mesh density is proportional to the curvature, not to the pixel size.
const spec=[
 [220,56,1,.26,-.32,-.17,.41], [88,24,5,.25,.52,.2,.448],
 [64,24,5,.50,.02,-.12,.375], [64,18,26,.1,.49,-.13,.387],
 [244,46,1,.26,.12,-.26,.308], [36,14,42,.35,.32,-.27,.368],
 [44,20,18,.53,.27,-.23,.459], [188,56,1,.47,.12,-.29,.384],
 [32,12,64,.53,.48,-.17,.321], [64,16,29,.38,.3,.28,.426]
];

export function sculptor(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
 if(!gl)return null;
 const program=gl.createProgram();
 for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
  const msg=gl.getProgramInfoLog(program)+gl.getAttachedShaders(program).map(s=>gl.getShaderInfoLog(s)).join(' ');
  gl.deleteProgram(program);throw new Error(msg);
 }
 const loc={};
 for(let j=0;j<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);j++){
  const name=gl.getActiveUniform(program,j).name;
  loc[name]=gl.getUniformLocation(program,name);
 }
 const uv=gl.getAttribLocation(program,'uv');
 const vertices=gl.createBuffer(),indices=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
 gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,0,0);
 gl.enable(gl.DEPTH_TEST);gl.useProgram(program);
 let last=-1;
 function grid(x,y){
  const pos=new Float32Array((x+1)*(y+1)*2),ix=new Uint16Array(x*y*6);
  for(let i=0,k=0,j=0;i<=x;i++)for(let n=0;n<=y;n++){
    pos[k++]=i/x;pos[k++]=n/y;
    if(n===y||i===x)continue;
    const a=i*(y+1)+n,b=a+y+1;
    ix[j++]=a;ix[j++]=b;ix[j++]=a+1;ix[j++]=a+1;ix[j++]=b;ix[j++]=b+1;
  }
  gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
 }
 return {
  paint(index,t=1.3,progress=.5,px=0,py=0,energy=0,tint=[.73,.99,.22]){
   const [nu,nv,count,x,y,z,k]=spec[index];
   const {width:w,height:h}=canvas;
   if(last!==index){grid(nu,nv);last=index}
   const scroll=progress-.5;
   const size=Math.min(w/(index===0||index===3||index===6?3.18:3.05),h*k)*(1.+energy*.04);
   gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform1i(loc.piece,index);gl.uniform3fv(loc.tint,tint);
   gl.uniform1f(loc.time,t);gl.uniform1f(loc.energy,energy);gl.uniform1f(loc.progress,progress);
   gl.uniform2f(loc.scale,2*size/w,2*size/h);
   gl.uniform3f(loc.turn,x+.115*Math.sin(t*.51)+.22*py+scroll*.5,
    y+.18*Math.cos(t*.43)+.28*px+scroll*(index===0?.73:1.28),
    z+(index===4||index===5?t*.14:.1*Math.sin(t*.67))+(index===0||index===3?.16:.38)*scroll);
   gl.drawElementsInstanced(gl.TRIANGLES,6*nu*nv,gl.UNSIGNED_SHORT,0,count);
  },
  dispose(){
    gl.deleteBuffer(vertices);gl.deleteBuffer(indices);gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
 };
}
