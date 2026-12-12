/* Админка: составы команд — основной состав и запасные игроки. Запасных можно добавить новым игроком или взять из свободных агентов. */
import {useState} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {uploadImage} from '../lib/auth.js';
import {ROLES} from '../lib/validate.js';
import {Flag} from '../components/common.js';

const EMPTY={nick:'',role:'',cc:'',name:'',photo:''};

export const RosterEd=({D,reload,note})=>{
  const teams=D.teams||[],[tid,st]=useState(teams.length?String(teams[teams.length-1].id):''),[bz,sbz]=useState(false),[nw,sn]=useState(EMPTY),[fa,sfa]=useState(''),[ub,sub]=useState(false);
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
  const Row=(p,isSub)=>html`<tr key=${p.id}><td class="ro-ph">${p.photo?html`<img src=${p.photo} alt=""/>`:html`<span>${(p.nick||'?').slice(0,2).toUpperCase()}</span>`}</td><td><b>${p.nick}</b>${p.name&&html` <small class="hint">${p.name}</small>`}</td><td>${p.role||'—'}</td><td>${p.cc?html`<${Flag} cc=${p.cc}/>`:null} ${p.cc||''}</td>
<td class="act">${isSub?html`<button class="b" disabled=${bz} onClick=${()=>upd(p,{sub:0},p.nick+' переведён в основной состав')}>↑ В основу</button>`:html`<button class="b g" disabled=${bz} onClick=${()=>upd(p,{sub:1},p.nick+' переведён в запас')}>↓ В запас</button>`}<button class="b d" disabled=${bz} onClick=${()=>rm(p)}>Убрать</button></td></tr>`;
  const Tbl=(rows,isSub)=>rows.length?html`<table class="ro-t"><thead><tr><th></th><th>Игрок</th><th>Роль</th><th>Страна</th><th></th></tr></thead><tbody>${rows.map(p=>Row(p,isSub))}</tbody></table>`:html`<p class="hint">${isSub?'Запасных пока нет.':'Игроков основного состава нет.'}</p>`;
  return html`<div><h1>Составы команд</h1><p class="hint">Основной состав и запасные игроки команды. Запасные показываются в профиле команды отдельной полосой, а на странице матча любого игрока основы можно заменить запасным (админка → Матчи → «Составы на матч: замены игроков»). По умолчанию в матче стоит основной состав.</p>
<div class="tools"><select value=${tid} onChange=${e=>st(e.target.value)}>${teams.map(x=>html`<option key=${x.id} value=${x.id}>${x.name}</option>`)}</select>${T&&html`<span class="hint">Основа: <b>${mains.length}</b> · запас: <b>${subs.length}</b></span>`}</div>
${!T?html`<p class="hint">Сначала добавьте команду.</p>`:html`<h3 class="ad-h">Основной состав</h3>${Tbl(mains,false)}<h3 class="ad-h">Запасные игроки</h3>${Tbl(subs,true)}
<div class="ro-add"><h4>Добавить запасного</h4>
<div class="ro-new"><label class="ro-pic">${nw.photo?html`<img src=${nw.photo} alt=""/>`:html`<span>${ub?'…':'Фото'}</span>`}<input type="file" accept="image/*" hidden disabled=${ub} onChange=${e=>{photo(e.target.files[0]);e.target.value=''}}/></label>
<input placeholder="Никнейм *" maxLength="20" value=${nw.nick} onInput=${e=>sn({...nw,nick:e.target.value.replace(/[^A-Za-z0-9_]/g,'')})}/>
<select value=${nw.role} onChange=${e=>sn({...nw,role:e.target.value})}><option value="">Роль…</option>${ROLES.map(r=>html`<option key=${r}>${r}</option>`)}</select>
<input class="sm" placeholder="Страна RU" maxLength="2" value=${nw.cc} onInput=${e=>sn({...nw,cc:e.target.value.replace(/[^A-Za-z]/g,'').toUpperCase()})}/>
<input placeholder="Имя (необязательно)" value=${nw.name} onInput=${e=>sn({...nw,name:e.target.value})}/>
<button class="b" disabled=${bz||ub} onClick=${add}>+ Добавить в запас</button></div>
${free.length>0&&html`<div class="ro-fa"><span class="hint">Или возьмите игрока без команды:</span><select value=${fa} onChange=${e=>sfa(e.target.value)}><option value="">— выберите —</option>${free.map(p=>html`<option key=${p.id} value=${p.id}>${p.nick}</option>`)}</select><button class="b g" disabled=${bz||!fa} onClick=${take}>В запас</button></div>`}</div>`}</div>`};
