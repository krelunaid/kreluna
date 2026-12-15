import {build} from 'vite';
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';

// Enhance the generated HTML copies only. Never replace the framework
// scripts on hydrated routes or add a runtime to an API endpoint.
const root=resolve('dist/client');
const files=(await readdir('public',{recursive:true})).filter(s=>s.endsWith('.html'));
const result=await build({configFile:false,publicDir:false,logLevel:'error',build:{
  lib:{entry:'app/prisma/static.js',name:'KrelunaPrisma',formats:['iife']},
  target:'es2022',write:false,minify:true
}});
const entry=(Array.isArray(result)?result[0]:result).output.find(v=>v.type==='chunk'&&v.isEntry);
if(!entry)throw new Error('Empty visual module');
await writeFile(join(root,'prisma','inner-v1.js'),entry.code);
const tags='<link rel="stylesheet" href="/prisma/inner-v1.css"><link rel="stylesheet" href="/prisma/chapters.css"><script defer src="/prisma/inner-v1.js"></script>';
for(const rel of files){
  const file=join(root,rel);
  const original=await readFile(file,'utf8');
  if(!original.includes('</head>'))throw Error('Missing head in '+rel);
  if(!original.includes('/prisma/inner-v1.js'))await writeFile(file,original.replace('</head>',tags+'</head>'));
}
console.log('Kreluna • '+files.length+' static pages, one shared visual module');
