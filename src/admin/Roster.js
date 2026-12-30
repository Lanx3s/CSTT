/* Админка: составы команд — основной состав и запасные игроки. Запасных можно добавить новым игроком или взять из свободных агентов. */
import {useState} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {uploadImage} from '../lib/auth.js';
import {ROLES} from '../lib/validate.js';
import {Flag} from '../components/common.js';

const EMPTY={nick:'',role:'',cc:'',name:'',photo:''};

export const RosterEd=({D,reload,note})=>{
  const teams=D.teams||[],[tid,st]=useState(teams.length?String(teams[teams.length-1].id):''),[bz,sbz]=useState(false),[nw,sn]=useState(EMPTY),[fa,sfa]=useState(''),[ub,sub]=useState(false),[q,sq]=useState(''),[drag,sdr]=useState(null);
  const T=teams.find(x=>x.id==tid),all=D.players||[],list=all.filter(p=>p.team==tid),mains=list.filter(p=>!+p.sub),subs=list.filter(p=>+p.sub),free=all.filter(p=>p.team==null||p.team==='');
  const run=async(fn,ok)=>{sbz(true);try{await fn();await reload();ok&&note(ok)}catch(e){note('Ошибка: '+e.message+(/column|schema/i.test(e.message)?' — выполните обновлённый supabase/schema.sql':''),1)}sbz(false)};
  const upd=(p,patch,ok)=>run(async()=>{const r=await sb.from('players').update(patch).eq('id',p.id);if(r.error)throw r.error},ok);
  const add=()=>{
    const nick=nw.nick.trim();
    if(!/^[A-Za-z0-9_]{2,20}$/.test(nick))return note('Ник: 2–20 символов, латиница, цифры и _',1);
    if(all.some(p=>(p.nick||'').toLowerCase()===nick.toLowerCase()))return note('Игрок с таким ником уже есть на сайте — возьмите его из списка свободных игроков ниже',1);
    run(async()=>{const r=await sb.from('players').insert({nick,name:nw.name.trim()||null,role:nw.role||null,cc:(nw.cc||'').toUpperCase()||null,photo:nw.photo||null,team:+tid,sub:1,rt:0,kd:0,adr:0,kast:0,hs:0,maps:0});if(r.error)throw r.error;sn(EMPTY)},'Запасной игрок добавлен');};
  const take=()=>{const p=free.find(x=>x.id==fa);if(!p)return note('Выберите игрока',1);upd(p,{team:+tid,sub:1},p.nick+' добавлен в запас');sfa('')};
  const rm=p=>{if(!confirm('Убрать «'+p.nick+'» из команды? Игрок останется на сайте как игрок без команды.'))return;upd(p,{team:null,sub:0},'Игрок убран из команды')};
  const photo=async f=>{if(!f)return;if(!f.type.startsWith('image/')||f.size>5e6)return note('Нужна картинка до 5 МБ',1);sub(true);try{sn(x=>({...x,photo:''}));const u=await uploadImage(f);sn(x=>({...x,photo:u}))}catch(e){note('Ошибка загрузки: '+e.message,1)}sub(false)};
  const put=(p,to)=>{if(!p)return;if(to==='free'){if(p.team!=null&&p.team!=='')rm(p)}else upd(p,{team:+tid,sub:to==='sub'?1:0},p.nick+(to==='sub'?' — в запасе':' — в основе'))};
  const card=(p,w)=>html`<div class="ed-p" key=${p.id} draggable=${!bz} onDragStart=${e=>{e.dataTransfer.setData('text',String(p.id));sdr(p.id)}} onDragEnd=${()=>sdr(null)}><div class="ed-h">${p.photo?html`<img src=${p.photo} alt=""/>`:html`<i>${(p.nick||'?').slice(0,2).toUpperCase()}</i>`}<span><b>${p.nick} <${Flag} x=${p}/></b><small>${p.name||p.role||'—'}</small></span></div>
<div class="ed-a">${w!=='free'&&html`<select aria-label="Роль" value=${p.role||''} onChange=${e=>upd(p,{role:e.target.value||null},'Роль сохранена')}><option value="">Роль…</option>${[...new Set([...ROLES,p.role].filter(Boolean))].map(r=>html`<option key=${r}>${r}</option>`)}</select>`}
${w!=='main'&&html`<button class="b" disabled=${bz} onClick=${()=>put(p,'main')}>В основу</button>`}${w!=='sub'&&html`<button class="b g" disabled=${bz} onClick=${()=>put(p,'sub')}>В запас</button>`}${w!=='free'&&html`<button class="b d" disabled=${bz} onClick=${()=>put(p,'free')}>Убрать</button>`}</div></div>`;
  const col=(title,w,rows)=>html`<div class=${'ed-col'+(drag?' drop':'')} onDragOver=${e=>e.preventDefault()} onDrop=${e=>{e.preventDefault();put(all.find(p=>String(p.id)===e.dataTransfer.getData('text')),w);sdr(null)}}><h4>${title} <em>${rows.length}</em></h4>
${w==='free'&&html`<input placeholder="Поиск по нику" value=${q} onInput=${e=>sq(e.target.value)}/>`}${rows.slice(0,w==='free'?20:99).map(p=>card(p,w))}${!rows.length&&html`<p class="hint">Пусто. Перетащите игрока сюда.</p>`}</div>`;
  return html`<div><h1>Составы команд</h1><p class="hint">Перетаскивайте игроков между колонками или пользуйтесь кнопками. Убранные из команды остаются на сайте свободными.</p>
<div class="tools"><select value=${tid} onChange=${e=>st(e.target.value)}>${teams.map(x=>html`<option key=${x.id} value=${x.id}>${x.name}</option>`)}</select></div>
${!T?html`<p class="hint">Сначала добавьте команду.</p>`:html`<div class="ed-cols three">${col('Основной состав','main',mains)}${col('Запасные','sub',subs)}${col('Свободные игроки','free',free.filter(p=>(p.nick||'').toLowerCase().includes(q.toLowerCase())))}</div>
<div class="ro-add"><h4>Добавить запасного</h4>
<div class="ro-new"><label class="ro-pic">${nw.photo?html`<img src=${nw.photo} alt=""/>`:html`<span>${ub?'…':'Фото'}</span>`}<input type="file" accept="image/*" hidden disabled=${ub} onChange=${e=>{photo(e.target.files[0]);e.target.value=''}}/></label>
<input placeholder="Никнейм *" maxLength="20" value=${nw.nick} onInput=${e=>sn({...nw,nick:e.target.value.replace(/[^A-Za-z0-9_]/g,'')})}/>
<select value=${nw.role} onChange=${e=>sn({...nw,role:e.target.value})}><option value="">Роль…</option>${ROLES.map(r=>html`<option key=${r}>${r}</option>`)}</select>
<input class="sm" placeholder="Страна RU" maxLength="2" value=${nw.cc} onInput=${e=>sn({...nw,cc:e.target.value.replace(/[^A-Za-z]/g,'').toUpperCase()})}/>
<input placeholder="Имя (необязательно)" value=${nw.name} onInput=${e=>sn({...nw,name:e.target.value})}/>
<button class="b" disabled=${bz||ub} onClick=${add}>+ Добавить в запас</button></div>
</div>`}</div>`};
