import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {identity,readingRoute} from '../app/prisma/itinerary.js';

test('Each public page family has a complete sequence of distinct shapes and valid flights',()=>{
  const families=['/azienda','/en/citybeam/prenota','/fr/cosmora','/es/velvet-table','/de/kontakt',
    '/it/guide/come-scegliere-software-gestionale-piccola-impresa','/automazione-processi-aziendali','/risonix'];
  for(const [id,path] of families.entries()){
    assert.equal(identity(path),id);
    for(const count of [2,3,4]){
      const {marks,flights}=readingRoute(id,count);
      assert.equal(marks[0],id);
      assert.equal(marks.length,count);
      assert.equal(new Set(marks).size,count);
      assert.equal(flights.length,count-1);
      assert.ok(flights.every(i=>Number.isInteger(i)&&i>=0&&i<7));
    }
  }
});

test('Static documents retain a single native title and load the full reader exactly once',async()=>{
  const pages=(await readdir('public',{recursive:true})).filter(file=>file.endsWith('.html'));
  assert.ok(pages.length);
  for(const path of pages){
    const html=await readFile('dist/client/'+path,'utf8');
    assert.equal((html.match(/<h1\b/gi)||[]).length,1,path);
    for(const asset of ['inner-v1.js','inner-v1.css','chapters.css']){
      assert.equal(html.split('"/prisma/'+asset+'"').length,2,path+' '+asset);
    }
  }
  const bundle=await readFile('dist/client/prisma/inner-v1.js','utf8');
  for(const part of ['pr-reader','pr-sequence','pr-document','pr-space','pr-overview','pr-scenes','pr-object']){
    assert.ok(bundle.includes(part),part);
  }
});
