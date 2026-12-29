/* Распаковывает flags-pack.json в public/flags/<код>.svg перед dev и build */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const root=new URL('../',import.meta.url),out=new URL('public/flags/',root);
const flags=Object.entries(JSON.parse(readFileSync(new URL('flags-pack.json',root),'utf8')));
mkdirSync(out,{recursive:true});
for(const [code,svg] of flags)writeFileSync(new URL(code+'.svg',out),svg);
console.log('Флаги распакованы: '+flags.length);
