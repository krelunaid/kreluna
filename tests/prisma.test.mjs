import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { makeMesh } from '../app/prisma/mesh.js';

test('Each mark has finite, double-sided geometry and a static alternative',async()=>{
  for(let i=0;i<8;i++){
    const data=makeMesh(i);
    assert.ok(data.length>10000);
    assert.equal(data.length%21,0);
    assert.ok(data.every(Number.isFinite));
    const layers=new Set(),sides=new Set();
    for(let n=0;n<data.length;n+=7){layers.add(data[n+6]);sides.add(Math.sign(data[n+2]))}
    assert.deepEqual(layers,new Set([0,1,2,3]));
    assert.deepEqual(sides,new Set([-1,0,1]));
    const poster=await readFile('public/prisma/mark-'+i+'.webp');
    assert.equal(poster.toString('ascii',8,12),'WEBP');
  }
});
test('Five server-rendered, silent homepages, with project links even without WebGL',async()=>{
  for(const lang of ['it','en','de','es','fr']){
    const prefix=lang==='it'?'':'/'+lang;
    const html=await readFile('dist/client/'+(prefix.slice(1)||'index')+'.html','utf8');
    assert.ok(html.includes('id="prisma-styles"'));
    const body=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
    assert.ok(body.includes('class="pr-audio" aria-pressed="false"'));
    assert.ok(body.includes('class="pr-pause"'));
    assert.ok(body.includes('id="in-primo-piano"'));
    assert.ok(body.includes('id="products"'));
    assert.ok(body.includes('/prisma/mark-0.webp'));
    for(const slug of ['/cosmora','/citybeam','/velvet-table',prefix?'/projects':'/progetti']){
      assert.ok(body.includes('href="'+prefix+slug+'"'),prefix+slug);
    }
    assert.equal((body.match(/<h1\b/g)||[]).length,1);
  }
});

test('All standalone HTML files include one copy of the visual engine and preserve canonical URLs',async()=>{
  const {readdir}=await import('node:fs/promises');
  const pages=(await readdir('public',{recursive:true})).filter(p=>p.endsWith('.html'));
  assert.ok(pages.length>=79);
  for(const path of pages){
    const source=await readFile('public/'+path,'utf8');
    const page=await readFile('dist/client/'+path,'utf8');
    const link='<link rel="stylesheet" href="/prisma/inner-v1.css"><link rel="stylesheet" href="/prisma/chapters.css"><script defer src="/prisma/inner-v1.js"></script>';
    assert.ok(page.includes(link),path);
    assert.ok(page.replace(link,'')===source,path);
  }
  for(const path of ['cosmora.html','cosmora/lucca-comics-2026.html','fr/cosmora.html']){
    const page=await readFile('dist/client/'+path,'utf8');
    assert.ok(page.includes('/prisma/inner-v1.css'));
    assert.ok(!page.includes('/prisma/inner-v1.js'));
  }
});

test('The chapter illustrations and motion controls are present across languages and page types',async()=>{
  for(const locale of ['index','en','es','de','fr']){
    const html=await readFile('dist/client/'+locale+'.html','utf8');
    assert.match(html,/href="\/prisma\/chapters.css"/);
    assert.match(html,/class="pr-section-pause"/);
  }
  for(const page of ['contatti','citybeam','cosmora','risorse']){
    const html=await readFile('dist/client/'+page+'.html','utf8');
    assert.match(html,/href="\/prisma\/chapters.css"/);
  }
  const styles=await readFile('dist/client/prisma/chapters.css','utf8');
  assert.match(styles,/prefers-reduced-motion:reduce/);
  const staticModule=await readFile('dist/client/prisma/inner-v1.js','utf8');
  assert.ok(staticModule.includes('drawElementsInstanced'));
  for(let i=0;i<10;i++){
    const image=await readFile('dist/client/prisma/form-'+i+'.webp');
    assert.equal(image.toString('ascii',8,12),'WEBP');
    assert.ok(image.length>3000);
  }
});

test('All eight marks have matching vertices and materials during a transition',()=>{
  const base=makeMesh(0,true);
  for(let i=1;i<8;i++){
    const data=makeMesh(i,true);
    assert.equal(base.length,data.length);
    assert.ok(data.every(Number.isFinite));
    for(let j=6;j<base.length;j+=7)assert.equal(data[j],base[j]);
  }
});

test('Seven deterministic sets use finite triangles and a common vertex layout',async()=>{
  const {buildSet}=await import('../app/prisma/flight.js');
  const scenes=new Set();
  for(let i=0;i<7;i++){
    const data=buildSet(i);
    assert.equal(data.length%24,0);
    assert.ok(data.every(Number.isFinite));
    assert.deepEqual(data,buildSet(i));
    assert.ok(data.length>24000);
    scenes.add(data.slice(-96).join(','));
  }
  assert.equal(scenes.size,7);
});

test('Story anchors and long-form reading mode are available in all locales',async()=>{
  for(const lang of ['index','en','fr','de','es']){
    const html=(await readFile('dist/client/'+lang+'.html','utf8')).split('<div class="pr-sequence">')[1];
    const track=html.split('<a class="pr-return"')[0];
    assert.match(track,/class="pr-overview"/);
    assert.equal((track.match(/id="scena-[1-8]"/g)||[]).length,8);
    assert.equal((track.match(/class="pr-space"/g)||[]).length,1);
    assert.match(html,/class="pr-return" href="#scena-1"/);
  }
});

test('Matched geometry retains complete contours and repeats the last part only for padding',()=>{
  let size;
  for(let id=0;id<8;id++){
    const buf=makeMesh(id,true);
    size??=buf.length;
    assert.equal(buf.length,size);
    assert.ok(buf.every(Number.isFinite));
    const stride=size/3;
    const matches=(a,b)=>buf.subarray(a*stride,(a+1)*stride).every((v,k)=>v===buf[b*stride+k]);
    const parts=[1,3,1,1,2,2,3,2][id];
    assert.equal(matches(0,1),parts===1);
    assert.equal(matches(1,2),parts<3);
  }
});
