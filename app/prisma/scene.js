import {journey} from './flight.js';
import {makeMesh} from './mesh.js';
import {surfaceVS,surfaceFS,orbitVS,orbitFS} from './shaders.js';

function program(gl,vert,frag) {
  const p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
    const s=gl.createShader(type);
    gl.shaderSource(s,src);
    gl.compileShader(s);
    gl.attachShader(p,s);
    gl.deleteShader(s);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
    const msg=gl.getAttachedShaders(p).map(s=>gl.getShaderInfoLog(s)).join(' ');
    gl.deleteProgram(p);
    throw new Error(msg);
  }
  const u={};
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
    const name=gl.getActiveUniform(p,i).name;
    u[name]=gl.getUniformLocation(p,name);
  }
  return {p,u};
}

function orbitData(){
  let state=37865;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const pts=[];
  for(let i=0;i<13;i++){
    for(let n=0;n<=256;n++) pts.push(Math.PI*2*n/256,i%4===0?.8:.08,.4,-2.65+i*.106);
  }
  for(let i=0;i<7400;i++) pts.push(rand()*2*Math.PI,(rand()-.5)*1.5,rand(),rand());
  return new Float32Array(pts);
}

export const palette=[[.74,.99,.23],[.41,.84,1],[.89,.57,1],[1,.64,.31],[.73,1,.33],[.68,.94,.46],[.61,.98,.46],[.50,1,.7]];

const tracks=[[0,0,0],[.88,.5,.5],[-.82,1.,2.],[-.35,-.3,1.],[.12,.8,1.],[-.76,-.8,1.],[.44,-.92,.1],[1.28,.6,1.8]];
export function createScene(canvas,sequence=false,samples=128) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
  if(!gl) return null;
  const surface=program(gl,surfaceVS,surfaceFS);
  const orbit=program(gl,orbitVS,orbitFS);
  const meshes=[],buffers=[];
  const morphInputs=['nextPos','nextNormal'].map((name,i)=>[gl.getAttribLocation(surface.p,name),i*12]);
  function geometry(program,data,attributes,stride) {
    const vao=gl.createVertexArray(),buffer=gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    let offset=0;
    for(const [attr,width] of attributes){
      const loc=gl.getAttribLocation(program.p,attr);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,width,gl.FLOAT,false,stride*4,offset*4);
      offset+=width;
    }
    gl.bindVertexArray(null);
    buffers.push({vao,buffer});
    return {vao,buffer,count:data.length/stride};
  }
  const field=geometry(orbit,orbitData(),[['seed',4]],4);
  const prepare=(i)=>meshes[i]??=geometry(surface,makeMesh(i,sequence,samples),[['pos',3],['normal',3],['material',1]],7);
  const flight=sequence===true?journey(gl,program,geometry,palette):null;
  let warmup=null,drawn=false;
  return {
    prepare,
    preload(step,index){
      flight?.prepare(step);prepare(index);
      if(flight&&!drawn&&step>=0)warmup=step;
    },
    render({id=0,t=0,index=0,next=index,morph=0,x=0,y=0,size=270,dpr=1,time=0,amp=0,opening=0,turn=[.31,.55,-.22],scroll=0,pointer=[0,0,0],burst=0,quality=1}={}){
      const {width:w,height:h}=canvas;
      const model=prepare(index),target=morph===0?model:prepare(next);
      const mixTable=table=>table[index].map((v,i)=>v+(table[next][i]-v)*morph);
      const color=mixTable(palette);
      if(model.next!==target){
        gl.bindVertexArray(model.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER,target.buffer);
        for(const [location,offset] of morphInputs){
          gl.enableVertexAttribArray(location);
          gl.vertexAttribPointer(location,3,gl.FLOAT,false,28,offset);
        }
        model.next=target;
      }
      function bind(program,mesh) {
        const {p,u}=program;
        gl.useProgram(p);
        gl.bindVertexArray(mesh.vao);
        gl.uniform3fv(u.turn,turn);
        gl.uniform3f(u.view,size*dpr,2/w,2/h);
        gl.uniform2f(u.center,2*x*dpr/w-1,1-2*y*dpr/h);
        gl.uniform3fv(u.tint,color);
        if(u.morph)gl.uniform1f(u.morph,morph);
        if(u.trails)gl.uniform3fv(u.trails,sequence?mixTable(tracks):[0,0,0]);
        for(const [key,value] of Object.entries({time,amp,opening,scroll})) if(u[key]) gl.uniform1f(u[key],value);
      }
      gl.viewport(0,0,w,h);
      // WebKit can defer compilation of a draw pipeline until its first
      // use. Prime it in a single pixel before clearing a resting frame.
      if(flight&&!drawn&&warmup!==null&&t===0){
        gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,1,1);
        flight.draw({id:warmup,t:.4,x,y,dpr,index,next});
        gl.disable(gl.SCISSOR_TEST);
        drawn=true;
      }
      if(t>.09&&t<.76)drawn=true;
      gl.clearColor(0,0,0,0);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      const pass={id,t,x,y,dpr,index,next};
      const inside=flight&&t>=.365;
      if(inside){
        flight.draw(pass);
        if(t<=.54)return;
        gl.clear(gl.DEPTH_BUFFER_BIT);
      }
      bind(surface,model);
      const settled=morph===0||index===next;
      const count=sequence&&settled ? model.count*[1,3,1,1,2,2,3,2][index]/3 : model.count;
      gl.drawArrays(gl.TRIANGLES,0,count);
      bind(orbit,field);
      gl.uniform1f(orbit.u.pointScale,dpr*Math.min(1.35,Math.max(.83,size/290)));
      // Fade the points in with the emerging surface instead of drawing
      // thousands of full-size particles at a single pixel on entry.
      gl.uniform1f(orbit.u.visibility,inside?Math.min(1,(t-.54)/.15):1);
      gl.uniform1f(orbit.u.burst,burst);
      gl.uniform3fv(orbit.u.pointer,pointer);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1i(orbit.u.lines,1);
      for(let i=0;i<13;i++)gl.drawArrays(gl.LINE_STRIP,257*i,257);
      gl.uniform1i(orbit.u.lines,0);
      gl.drawArrays(gl.POINTS,257*13,Math.floor(7400*quality));
      gl.depthMask(true);
      if(!inside)flight?.draw(pass);
    },
    destroy(){
      for(const {vao,buffer} of buffers){gl.deleteBuffer(buffer);gl.deleteVertexArray(vao)}
      flight?.destroy();
      gl.deleteProgram(surface.p);
      gl.deleteProgram(orbit.p);
    }
  };
}
