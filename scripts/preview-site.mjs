// Local, read-only rendering of the production artifact. Like the hosting
// asset handler, resolve extensionless editorial routes before the Worker.
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
// Leave Cloudflare bindings empty in the offline preview. Commercial
// pages render their built-in unavailable state. No API is exposed here.
registerHooks({resolve(specifier,context,nextResolve){
  if(specifier==='cloudflare:workers')return {url:'data:text/javascript,export%20const%20env%3D%7B%7D',shortCircuit:true};
  return nextResolve(specifier,context);
}});
const root=fileURLToPath(new URL('../dist/client/',import.meta.url));
const serverFile=fileURLToPath(new URL('../dist/server/index.js',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.jpeg':'image/jpeg','.jpg':'image/jpeg','.png':'image/png','.avif':'image/avif','.svg':'image/svg+xml','.woff2':'font/woff2','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain','.mp4':'video/mp4'};
const port=Number(process.env.PORT||4378);
const base='http://127.0.0.1:'+port;
let worker,stamp=0;
createServer(async(req,res)=>{
  const finish=(status,body,type='text/plain; charset=utf-8',headers={})=>{
    res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow',...headers});
    res.end(req.method==='HEAD'?undefined:body);
  };
  try{
    if(!['GET','HEAD'].includes(req.method))return finish(405,'Anteprima locale. Invio disattivato.');
    const {pathname,search}=new URL(req.url,base);
    const path=decodeURIComponent(pathname);
    if(path.startsWith('/api/'))return finish(503,JSON.stringify({error:'Servizio non disponibile in anteprima.'}),'application/json');
    if(path.split('/').some(s=>s.startsWith('.')))return finish(404,'');
    const key=path.replace(/\/$/,'');
    for(const name of [key,key+'.html',key+'/index.html']){
      const file=resolve(root,'.'+name);
      if(!file.startsWith(root)||!types[extname(file)]||!(await stat(file).catch(()=>null))?.isFile())continue;
      const body=await readFile(file);
      return finish(200,body,types[extname(file)]);
    }
    const current=(await stat(serverFile)).mtimeMs;
    if(stamp!==current){worker=(await import(pathToFileURL(serverFile).href+'?v='+current)).default;stamp=current}
    const request=new Request(base+pathname+search,{headers:{accept:'text/html'}});
    const result=await worker.fetch(request,{ASSETS:{fetch:async()=>new Response('',{status:404})}},{waitUntil(){},passThroughOnException(){}});
    const location=result.headers.get('location');
    return finish(result.status,await result.text(),result.headers.get('content-type')||'text/html',location?{location}:{});
  }catch(error){console.error(error.message);finish(500,'Pagina non disponibile') }
}).listen(port,'127.0.0.1',()=>console.log('Kreluna: '+base+'/'));
