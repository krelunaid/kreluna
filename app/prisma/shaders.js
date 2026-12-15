const camera=`
precision highp float;
uniform vec3 turn;
uniform vec3 view; // nominal size and pixels-to-clip factors
uniform vec2 center;
uniform float time,amp,opening,scroll;
uniform vec3 tint;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 spin(vec3 p){
  p.yz=rot(turn.x)*p.yz;
  p.xz=rot(turn.y)*p.xz;
  p.xy=rot(turn.z)*p.xy;
  return p;
}
vec4 project(vec3 p){
  float w=1.-p.z*.157;
  return vec4(p.xy*view.yz*view.x+center*w, -p.z*.19, w);
}
`;
export const surfaceVS=`#version 300 es
${camera}
in vec3 pos,normal,nextPos,nextNormal;
uniform float morph;
in float material;
out vec3 localPos,vp,N;
flat out float finish;
void main(){
  float pulse=4.*morph*(1.-morph);
  float blend=clamp(morph+.071*pulse*(pos.y+nextPos.y),0.,1.);
  vec3 p=mix(pos,nextPos,blend);
  localPos=p;
  float twist=pulse*(.39*p.y+.19);
  p.xz=rot(twist)*p.xz;
  p.z*=1.+.38*amp+opening*1.6;
  vp=spin(p);
  vec3 n=mix(normal,nextNormal,blend);
  n.xz=rot(twist)*n.xz;
  N=spin(n);
  finish=material;
  gl_Position=project(vp);
}`;

export const surfaceFS=`#version 300 es
${camera}
in vec3 localPos,vp,N;
flat in float finish;
out vec4 color;
float noise21(vec2 p){
  vec3 p3=fract(p.xyx*.1031); p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float band(float x,float w,float feather){
  return 1.-smoothstep(w,w+feather,abs(x));
}
// Studio reflections in display-referred colour. A long softbox, two flags,
// an edge strip, the tinted floor and a light rotating around the assembly.
vec3 studio(vec3 r,float blur){
  float h=r.y-.36*r.x;
  vec3 light=vec3(.055,.062,.07);
  light+=vec3(.61,.65,.69)*band(h-.55,.075,.36+blur);
  light+=vec3(.63,.67,.68)*band(h-.39,.012,.018+blur);
  light+=vec3(.49,.5,.51)*band(h+.82,.03,.19+blur);
  light*=1.-.86*band(r.x-.44,.065,.016+blur);
  light+=vec3(.61,.63,.66)*band(r.x+.78,.04,.05+blur);
  light+=tint*(.48*band(r.z-.36,.09,.38)+.46*band(h+.55,.026,.13+blur));
  light+=vec3(1.05)*band(r.x+.25*r.z-.11,.016,.028+blur);
  light+=tint*.34*band(h-.09-.56*sin(time*.45),.013,.11+blur);
  return light;
}
void main(){
  vec3 p=localPos;
  vec3 v=normalize(vec3(0.,0.,6.37)-vp);
  float grain=noise21(gl_FragCoord.xy)-.5;
  float brush=noise21(floor(vec2(p.x*32.,p.y*1050.+p.x*95.)))-.5;
  vec3 n=normalize(N);
  vec3 r=reflect(-v,n);
  float rim=pow(1.-abs(dot(n,v)),3.);
  vec3 col;
  if(finish>2.5) {
    float h=.85*p.x+.58*p.y+.3*(r.x-.55)+.35*(r.y-.25)+.12*sin(time*.51);
    // Satin face with a travelling brushed reflection and fine laid grain.
    col=vec3(.037,.045,.055)+vec3(.27,.29,.30)*band(h-.34,.06,.49)
       +vec3(.53,.54,.54)*band(h-.54,.0,.31)+tint*.18*band(h+.82,.02,.36);
    col+=.14*studio(normalize(r+vp*.55),.18)+(.049*grain+.053*brush);
    col+=.14*rim+vec3(.14)*band(h+.48,.002,.21)+tint*.075*band(h+.17,.0,.24);
  } else if(finish>1.5) {
    col=studio(r,.055)*.14+vec3(.018)+.09*rim;
  } else if(finish>.5) {
    float g=sin(p.z*212.+p.y*4.);
    col=tint*(.88+.12*g+.13*amp)+vec3(.47,.52,.33)*pow(abs(g),14.)+.22*studio(r,.082);
  } else {
    vec3 env=studio(normalize(r+.28*vp),.008);
    float edge=abs(p.z);
    col=env*(.77+.22*rim)+.026+grain*.04+brush*.014;
    col+=tint*(.48+.38*amp)*exp(-25.*abs(edge-.065));
    col+=.11*rim;
    if(edge>.113 && edge<.2) col*=.74+.12*sin(1100.*edge);
    if(edge>.226) col+=.10;
  }
  color=vec4(col,1.);
}`;

export const orbitVS=`#version 300 es
${camera}
uniform float pointScale, burst, visibility;
uniform vec3 trails;
uniform vec3 pointer;
in vec4 seed;
out vec4 ink;
void main() {
  float a=seed.x,b=seed.y,c=seed.z;
  bool wire=seed.w<0.;
  float t=time*(.077+.057*c)+scroll*.72;
  float f=a+t+burst*.62;
  float s=sin(f),q=cos(f);
  float lane=wire?seed.w+2.:b;
  float trail=sin(f*3.+t*4.+lane*.88);
  float width=wire?.0:pow(c,3.);
  float d=1.44+lane*.18+.10*trail+width*(b-.45)*1.32;
  vec3 p=vec3(q*d, .23*s*d+.15*trail+.21*lane+width*.52*sin(53.*a+32.*c), -s*d);
  p.y+=trails.y*.31*sin(f*2.+time*.27+lane*.42);
  p.z+=trails.z*.14*cos(f*3.+t);
  p.xy=rot(trails.x+.36+.13*sin(time*.16)+turn.z*.12)*p.xy;
  p.yz=rot(.05+.095*sin(time*.3)+.2*turn.x)*p.yz;
  p*=1.+.16*amp+.45*opening+.08*burst;
  if(!wire) {
    vec2 gap=p.xy-pointer.xy*(1.-p.z*.157);
    float wave=sin(5.*f+time*.63+c*15.);
    p.xy+=gap*(pointer.z*exp(-dot(gap,gap)*5.)*1.75);
    p+=vec3(wave,.55*wave,cos(f+time*.92))*width*(.12+burst*.65+.12*amp);
  }
  gl_Position=project(p);
  float sparkle=pow(max(0.,sin(time*1.26+234.*a)),5.);
  float size=(wire?1.:.63+pow(seed.w,10.)*2.7+sparkle*.6)*pointScale;
  gl_PointSize=max(1.,size/gl_Position.w);
  float alpha=wire?.16+b*.20:(.56+.44*seed.w)*(.52+.48*sparkle)*(.90-width*.36);
  alpha*=.47+.53*smoothstep(-1.3,1.1,p.z);
  ink=vec4(mix(tint,vec3(1.),.44*c+sparkle*.26),alpha*visibility*(1.+amp*.4));
}`;
export const orbitFS=`#version 300 es
precision highp float;
uniform bool lines;
in vec4 ink;
out vec4 color;
void main(){
  float alpha=lines ? 1. : 1.-smoothstep(.2,.52,length(gl_PointCoord-.5));
  color=vec4(ink.rgb,ink.a*alpha);
}`;
