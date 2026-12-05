/* Админка: статистика игроков по картам. Итог матча, страница матча и профили игроков считаются из неё автоматически. */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {MS,PL,PM,team,tour} from '../lib/data.js';
import {mapRating,roundsOf} from '../lib/agg.js';

const FIELDS=[['k','K'],['d','D'],['a','A'],['adr','ADR'],['kast','KAST %'],['hs','HS %']];
const num=v=>v===''||v==null||isNaN(+v)?null:+v;
const label=m=>{const R=tour(m.tour);return team(m.a).tag+' vs '+team(m.b).tag+' · '+(m.d||'—')+(R?' · '+R.n:'')};
export const PMapsEd=({reload,note})=>{
  const [mid,sm]=useState(null),[mi,smi]=useState(1),[q,sq]=useState(''),[rows,sr]=useState({}),[bz,sb2]=useState(false),[paste,sp]=useState(''),[ver,sv]=useState(0);
  const list=MS.filter(m=>m.a!=null&&m.b!=null&&m.st!=='up').slice().sort((a,b)=>b.ts-a.ts||b.id-a.id).filter(m=>!q||label(m).toLowerCase().includes(q.toLowerCase()));
  const m=MS.find(x=>x.id===mid);
  const pmOf=(id,i)=>PM.filter(x=>x.match===id&&x.map===i);
  const nMaps=m?Math.min(9,Math.max(m.maps.length,m.bo||1,...PM.filter(x=>x.match===m.id).map(x=>x.map),1)):0;
  const roster=m?[...PL.filter(p=>p.team===m.a||p.team===m.b),...PM.filter(x=>x.match===m.id).map(x=>PL.find(p=>p.id===x.player)).filter(Boolean)].filter((p,i,a)=>a.findIndex(z=>z.id===p.id)===i):[];
  roster.sort((a,b)=>(a.team===m.a?0:1)-(b.team===m.a?0:1)||a.sub-b.sub||b.rt-a.rt);
  useEffect(()=>{if(!m)return;const o={};pmOf(m.id,mi).forEach(x=>{o[x.player]={k:String(x.k),d:String(x.d),a:String(x.a),adr:String(x.adr),kast:String(x.kast),hs:String(x.hs),rt:x.rt>0?String(x.rt):''}});sr(o);sp('')},[mid,mi,ver]);
  const rn=m?roundsOf(m,mi):0,mp=m&&m.maps[mi-1];
  const set=(pid,f,v)=>sr(o=>({...o,[pid]:{k:'',d:'',a:'',adr:'',kast:'',hs:'',rt:'',...(o[pid]||{}),[f]:v.replace(',','.')}}));
  const filled=r=>r&&['k','d','a','adr','kast','hs'].some(f=>r[f]!==''&&r[f]!=null);
  const calc=r=>{if(!r)return null;if(num(r.rt)>0)return +r.rt;if(!(rn>0)||!filled(r))return null;return mapRating(num(r.k)||0,num(r.d)||0,num(r.a)||0,num(r.adr)||0,num(r.kast)||0,rn)};
  const doPaste=()=>{
    const bad=[];const o={...rows};
    paste.split(/\n+/).map(l=>l.trim()).filter(Boolean).forEach(l=>{const t=l.split(/[\s,;\t]+/).filter(Boolean),nick=t[0],nums=t.slice(1).map(x=>x.replace('%','').replace(',','.'));
      const p=roster.find(x=>x.nick.toLowerCase()===String(nick).toLowerCase());if(!p||nums.length<3||nums.some(x=>isNaN(+x))){bad.push(nick);return}
      o[p.id]={k:nums[0]||'',d:nums[1]||'',a:nums[2]||'',adr:nums[3]||'',kast:nums[4]||'',hs:nums[5]||'',rt:nums[6]||''}});
    sr(o);if(bad.length)note('Не распознаны строки: '+bad.join(', '),1);else{note('Вставлено');sp('')}};
  const save=async()=>{
    for(const p of roster){const r=rows[p.id];if(!filled(r))continue;
      for(const [f,l] of FIELDS){const v=r[f];if(v!==''&&(isNaN(+v)||+v<0)){return note(p.nick+': поле «'+l+'» — число от 0',1)}}
      if(+r.kast>100||+r.hs>100)return note(p.nick+': KAST и HS — проценты от 0 до 100',1);if(+r.adr>300)return note(p.nick+': ADR не может быть больше 300',1);
      if(r.rt!==''&&(isNaN(+r.rt)||+r.rt<0||+r.rt>5))return note(p.nick+': рейтинг от 0 до 5',1)}
    sb2(true);
    try{
      const up=[],del=[];
      roster.forEach(p=>{const r=rows[p.id],had=pmOf(m.id,mi).some(x=>x.player===p.id);
        if(filled(r))up.push({match:m.id,map:mi,player:p.id,k:num(r.k)||0,d:num(r.d)||0,a:num(r.a)||0,adr:num(r.adr)||0,kast:num(r.kast)||0,hs:num(r.hs)||0,rt:num(r.rt)>0?+r.rt:null});
        else if(had)del.push(p.id)});
      if(up.length){const r=await sb.from('pmaps').upsert(up,{onConflict:'match,map,player'});if(r.error)throw r.error}
      for(const id of del){const r=await sb.from('pmaps').delete().eq('match',m.id).eq('map',mi).eq('player',id);if(r.error)throw r.error}
      await reload();sv(v=>v+1);note('Статистика карты сохранена. Итог матча и профили игроков пересчитаны автоматически.')
    }catch(e){note('Ошибка: '+e.message+(/relation|does not exist/i.test(e.message)?' — выполните обновлённый supabase/schema.sql':''),1)}
    sb2(false)};
  const tot=tid=>{const ps=roster.filter(p=>p.team===tid);let k=0,d=0,a=0;ps.forEach(p=>{const r=rows[p.id];if(filled(r)){k+=num(r.k)||0;d+=num(r.d)||0;a+=num(r.a)||0}});return [k,d,a]};
  const teamRows=tid=>roster.filter(p=>p.team===tid||(tid===m.a?false:false));
  const T=tid=>html`<div class="pm-tb"><h3>${team(tid).name}</h3><table><thead><tr><th>Игрок</th>${FIELDS.map(([f,l])=>html`<th key=${f}>${l}</th>`)}<th>Rating</th></tr></thead><tbody>${roster.filter(p=>p.team===tid).map(p=>{const r=rows[p.id]||{},c=calc(rows[p.id]);return html`<tr key=${p.id} class=${filled(r)?'on':''}><td><b>${p.nick}</b>${p.sub?html` <small>(запас)</small>`:''}</td>${FIELDS.map(([f])=>html`<td key=${f}><input class="sm" inputMode="decimal" value=${r[f]==null?'':r[f]} onInput=${e=>set(p.id,f,e.target.value)}/></td>`)}<td><input class="sm" inputMode="decimal" value=${r.rt||''} placeholder=${c?c.toFixed(2):'авто'} onInput=${e=>set(p.id,'rt',e.target.value)}/></td></tr>`})}<tr class="tot"><td>Сумма</td><td>${tot(tid)[0]}</td><td>${tot(tid)[1]}</td><td>${tot(tid)[2]}</td><td colspan="4"></td></tr></tbody></table></div>`;
  return html`<div class="pm-ed"><h1>Статистика по картам</h1>
<p class="hint">Внесите статистику игроков по каждой карте матча. Итоговая статистика матча на его странице и статистика в профилях игроков (рейтинг, K/D, ADR, KAST, HS, KPR, DPR, число карт) считаются из этих данных автоматически. Рейтинг карты можно не вводить: он считается по K/D/A, ADR, KAST и числу раундов карты. Если по матчу введена статистика по картам, она заменяет общие цифры из вкладки «Статистика матчей».</p>
<div class="tools"><input class="srch" placeholder="Найти матч: команда, турнир, дата…" value=${q} onInput=${e=>sq(e.target.value)}/><select value=${mid||''} onChange=${e=>{sm(e.target.value?+e.target.value:null);smi(1)}}><option value="">— выберите матч (${list.length}) —</option>${list.slice(0,300).map(x=>html`<option key=${x.id} value=${x.id}>${label(x)}</option>`)}</select></div>
${m?html`<div class="pm-hd"><b>${team(m.a).name} ${m.s1}:${m.s2} ${team(m.b).name}</b><a class="ap-lk" href=${'#/match/'+m.id} target="_blank" rel="noopener noreferrer">страница матча</a></div>
<div class="tabs ad-tabs">${Array.from({length:nMaps},(_,i)=>i+1).map(i=>{const mm=m.maps[i-1],has=pmOf(m.id,i).length;return html`<button key=${i} class=${mi===i?'on':''} onClick=${()=>smi(i)}>Карта ${i}${mm?' · '+mm.m+(mm.a!=null?' '+mm.a+':'+mm.b:''):''}<em>${has?'✓ '+has:'—'}</em></button>`})}</div>
${rn>0?'':html`<div class="warn">У этой карты нет счёта в матче — рейтинг автоматически не посчитается, и при сводке карты будут учтены с равным весом. Внесите счёт карты в матче (вкладка «Матчи», поле «Карты»), либо введите рейтинг вручную.</div>`}
<div class="pm-two">${T(m.a)}${T(m.b)}</div>
<details class="pm-paste"><summary>Быстрая вставка таблицы</summary><p class="hint">Строка на игрока: ник K D A ADR KAST HS [Rating]. Например: <code>s1mple 22 14 3 85.2 78 45</code></p><textarea rows="6" value=${paste} onInput=${e=>sp(e.target.value)} placeholder="s1mple 22 14 3 85.2 78 45"></textarea><button class="b g" onClick=${doPaste} disabled=${!paste.trim()}>Заполнить таблицу</button></details>
<div class="sv"><button class="b" disabled=${bz} onClick=${save}>${bz?'Сохранение…':'Сохранить карту '+mi}</button></div>`:html`<p class="hint">Выберите матч, чтобы внести статистику по его картам.</p>`}</div>`};
