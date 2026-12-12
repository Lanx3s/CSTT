/* Ближайшие матчи на главной со звёздами важности (1–5). Звёзды ставит администратор: прямо здесь кликом или в админке у матча */
import {useState} from 'react';
import {html} from '../lib/html.js';
import {team,tour} from '../lib/data.js';
import {sb} from '../lib/supabase.js';
import {useAuth} from '../lib/auth.js';
import {lang} from '../lib/i18n.js';
import {Box,TeamLogo} from './common.js';

export const Stars=({n})=>html`<span class="stars" title=${n+' / 5'}>${[1,2,3,4,5].map(k=>html`<i key=${k} class=${k<=n?'on':''}>★</i>`)}</span>`;

const Row=({m,edit,onSet})=>{
  const A=team(m.a),B=team(m.b),o=tour(m.tour),ru=lang==='ru',hot=m.stars>=4;
  return html`<div class=${'um'+(hot?' hot':'')+(m.stars>0?' rated':'')}>
<a class="um-l" href=${'#/match/'+m.id}>
<span class="um-top">${o?o.n:''}${m.bo?html` <em>BO${m.bo}</em>`:null}</span>
<span class="um-t"><${TeamLogo} x=${A} s=${20}/><b>${A.name}</b></span>
<span class="um-t"><${TeamLogo} x=${B} s=${20}/><b>${B.name}</b></span></a>
<div class="um-r"><a href=${'#/match/'+m.id}><b>${m.tm||'—'}</b><small>${m.d||''}</small></a>
${edit?html`<span class="um-ed" title=${ru?'Отметить важность матча (клик по текущей оценке снимает её)':'Set importance'}>${[1,2,3,4,5].map(k=>html`<button type="button" key=${k} class=${k<=m.stars?'on':''} onClick=${()=>onSet(m,k===m.stars?0:k)}>★</button>`)}</span>`:m.stars>0?html`<${Stars} n=${m.stars}/>`:null}</div></div>`};

export const UpcomingBox=({list})=>{
  const ru=lang==='ru',au=useAuth(),[f,sf]=useState('all'),[,tick]=useState(0),[err,se]=useState('');
  const edit=!!(sb&&au.admin),hasStars=list.some(m=>m.stars>0);
  const set=async(m,v)=>{se('');const r=await sb.from('matches').update({stars:v}).eq('id',m.id);
    if(r.error)return se(r.error.message+(/column|schema/i.test(r.error.message)?' — выполните обновлённый supabase/schema.sql':''));m.stars=v;tick(x=>x+1)};
  const rows=(f==='imp'?list.filter(m=>m.stars>=3):list).slice(0,7);
  const right=hasStars?html`<span class="um-f"><button type="button" class=${f==='all'?'on':''} onClick=${()=>sf('all')}>${ru?'Все':'All'}</button><button type="button" class=${f==='imp'?'on':''} onClick=${()=>sf('imp')}>★3+</button></span>`:null;
  return html`<${Box} h=${ru?'Ближайшие матчи':'Upcoming matches'} href="#/matches" right=${right}><div class="ums">${rows.map(m=>html`<${Row} key=${m.id} m=${m} edit=${edit} onSet=${set}/>`)}</div>
${!rows.length&&html`<div class="um-e">${f==='imp'?(ru?'Матчей с важностью ★3+ пока нет':'No ★3+ matches yet'):(ru?'Ближайших матчей нет':'No upcoming matches')}</div>`}
${err&&html`<div class="um-err">${err}</div>`}
${edit&&html`<div class="um-hint">${ru?'Администратор: нажмите на звезду, чтобы отметить важность матча':'Admin: click a star to set match importance'}</div>`}<//>`};
