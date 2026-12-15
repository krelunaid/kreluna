import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('Transactions on the secondary site stay on the original commercial host',async()=>{
 const {default:worker}=await import('../dist/server/index.js');
 for(const path of ['/en/citybeam/prenota','/citybeam/pratica?lang=es','/citybeam/gestione','/risonix/account','/risonix/acquista','/risonix/conferma']){
   const response=await worker.fetch(new Request('https://kreluna-prisma.krelunaid.chatgpt.site'+path),{},{});
   assert.equal(response.status,302);
   assert.equal(response.headers.get('Location'),'https://www.kreluna.it'+path);
   assert.equal(response.headers.get('Referrer-Policy'),'no-referrer');
 }
 const config=JSON.parse(await readFile('.openai/hosting.json','utf8'));
 assert.equal(config.project_id,'appgprj_6b217913b6248191a9d6412d033e3ad2');
});
