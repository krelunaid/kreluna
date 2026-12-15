import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

test('Each localized project collection uses the cinematic stage and keeps a complete link list',async()=>{
  const {default:worker}=await import(pathToFileURL('dist/server/index.js').href);
  for(const prefix of ['', '/fr', '/en', '/es', '/de']){
    const path=prefix?prefix+'/projects':'/progetti';
    const result=await worker.fetch(new Request('https://www.kreluna.it'+path,{headers:{accept:'text/html'}}),{ASSETS:{fetch:async()=>new Response('',{status:404})}},{waitUntil(){}});
    assert.equal(result.status,200);
    const body=(await result.text()).replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
    assert.match(body,/class="prisma pr-catalogue"/);
    assert.equal((body.match(/<h1\b/g)||[]).length,1);
    assert.equal((body.match(/class="pr-space"/g)||[]).length,1);
    assert.equal((body.match(/id="scena-\d"/g)||[]).length,3);
    const overview=body.split('id="elenco"')[1].split('</main>')[0];
    for(const [stop,product] of ['cosmora','citybeam','velvet-table'].entries()){
      assert.ok(overview.includes('href="'+prefix+'/'+product+'"'));
      assert.ok(body.includes('data-stop="'+stop+'"'));
    }
    assert.ok(body.includes('href="#elenco"'));
    assert.ok(body.includes('aria-pressed="false"'));
  }
});

test('Static reading pages include the same scroll-driven camera and fallback layers',async()=>{
  const scripts=await readFile('dist/client/prisma/inner-v1.js','utf8');
  const css=await readFile('dist/client/prisma/inner-v1.css','utf8');
  for(const cls of ['kr-portal','kr-playing','kr-passage']){
    assert.ok(scripts.includes(cls));
    assert.ok(css.includes('.'+cls));
  }
  assert.ok(css.includes('prefers-reduced-motion:reduce'));
  assert.ok(css.includes('var(--arrival)'));
});
