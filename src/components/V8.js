/* v7.3: плашка вступительного взноса, серверы турнира, срок регистрации, блок FASTCUP на странице матча */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {useAuth} from '../lib/auth.js';
import {regOpen,fetchAll,load} from '../lib/data.js';
import {lang} from '../lib/i18n.js';
import {Box,Flag} from './common.js';

/* перерисовка по таймеру: кнопка регистрации исчезает сама, когда срок вышел, даже если страница открыта */
export const useNow=(ms=15000)=>{const [n,sn]=useState(Date.now());useEffect(()=>{const i=setInterval(()=>sn(Date.now()),ms);return()=>clearInterval(i)},[ms]);return n};

const fmtDt=ts=>{try{return new Date(ts).toLocaleString(lang==='ru'?'ru-RU':'en-GB',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'})}catch(e){return ''}};
const left=ms=>{const m=Math.max(0,Math.floor(ms/6e4)),d=Math.floor(m/1440),h=Math.floor(m%1440/60),mi=m%60,ru=lang==='ru';
  return d>0?d+(ru?' д ':'d ')+h+(ru?' ч':'h'):h>0?h+(ru?' ч ':'h ')+mi+(ru?' мин':'m'):mi+(ru?' мин':' min')};

/* кнопка «Регистрация команды» — только пока приём заявок открыт */
export const RegButton=({o,cls='btn th-reg'})=>{
  const now=useNow();
  return regOpen(o,now)?html`<a class=${cls} href=${'#/tourreg/'+o.id}>${lang==='ru'?'Регистрация команды':'Register team'}</a>`:null};

/* строка под шапкой турнира: взнос и срок приёма заявок */
export const FeeBar=({o})=>{
  const now=useNow(),open=regOpen(o,now),ru=lang==='ru',hasDl=o.regUntil>0&&o.s!=='fin',expired=hasDl&&now>=o.regUntil;
  if(!o.fee.on&&!(hasDl&&(open||expired)))return null;
  return html`<div class="feebar">
${o.fee.on&&html`<div class="fb-i fb-fee"><span class="fb-l">${ru?'Вступительный взнос':'Entry fee'}</span><b>${o.fee.amount}</b>${o.fee.note&&html`<small>${o.fee.note}</small>`}</div>`}
${hasDl&&html`<div class=${'fb-i fb-dl'+(expired?' off':'')}><span class="fb-l">${expired?(ru?'Приём заявок':'Registration'):(ru?'Приём заявок до':'Registration until')}</span><b>${expired?(ru?'завершён':'closed'):fmtDt(o.regUntil)}</b>${open&&html`<small>${ru?'осталось ':'left: '}${left(o.regUntil-now)}</small>`}</div>`}
</div>`};

/* серверы турнира: спокойные мелкие плашки «флаг + название», пометка — приглушённым текстом */
export const Servers=({o})=>{
  if(!o.servers.length)return null;
  return html`<div class="th-srv"><span class="th-srv-l">${lang==='ru'?(o.servers.length>1?'Серверы':'Сервер'):(o.servers.length>1?'Servers':'Server')}</span>${o.servers.map((s,i)=>html`<span class="srv" key=${i} title=${s.note||s.n}>${s.cc&&html`<${Flag} cc=${s.cc}/>`}<span>${s.n}</span>${s.note&&html`<i>${s.note}</i>`}</span>`)}</div>`};

/* блок FASTCUP на странице матча: ссылка на матч + индикатор автоматического подтягивания статистики.
   Админ видит поле для ссылки прямо здесь. */
const okUrl=u=>{try{const x=new URL(u);return x.protocol==='https:'||x.protocol==='http:'}catch(e){return false}};
export const FastCup=({m})=>{
  const au=useAuth(),ru=lang==='ru',[cur,sc]=useState({url:m.fcUrl,sync:m.fcSync}),[ed,se]=useState(false),[url,su]=useState(m.fcUrl),[sync,ss]=useState(m.fcSync),[bz,sz]=useState(false),[err,ser]=useState('');
  useEffect(()=>{sc({url:m.fcUrl,sync:m.fcSync});su(m.fcUrl);ss(m.fcSync)},[m.id,m.fcUrl,m.fcSync]);
  const adm=au.admin&&sb;
  if(!cur.url&&!adm)return null;
  const save=async()=>{
    const u=url.trim();if(u&&!okUrl(u))return ser(ru?'Нужна ссылка вида https://…':'Enter a link like https://…');
    sz(true);ser('');
    const {error}=await sb.from('matches').update({fc_url:u||null,fc_sync:u&&sync?1:0}).eq('id',m.id);
    sz(false);if(error)return ser(/column|schema/i.test(error.message)?(ru?'Выполните обновлённый supabase/schema.sql (блок v7.3)':'Run the updated supabase/schema.sql (v7.3 block)'):error.message);
    sc({url:u,sync:!!(u&&sync)});se(false);fetchAll().then(load).catch(()=>{})};
  const live=m.st!=='fin';
  return html`<${Box} h="FASTCUP" cls="fcbox" right=${adm&&html`<button class="lnk" onClick=${()=>se(!ed)}>${ed?(ru?'Отмена':'Cancel'):(ru?'Изменить':'Edit')}</button>`}>
<div class="fc-in">
${cur.url&&!ed&&html`<a class="fc-link" href=${cur.url} target="_blank" rel="noopener noreferrer"><span class="fc-mark">FC</span><span class="fc-tx"><b>${ru?'Матч на FASTCUP':'Match on FASTCUP'}</b><small>${ru?'Открыть страницу матча':'Open match page'}</small></span><i>↗</i></a>`}
${cur.url&&!ed&&cur.sync&&html`<div class=${'fc-st'+(live?' on':'')}><span class="fc-dot"></span><span>${live?(ru?'Статистика подтягивается автоматически':'Stats are synced automatically'):(ru?'Статистика получена с FASTCUP':'Stats imported from FASTCUP')}${m.fcAt?html`<small> · ${ru?'обновлено':'updated'} ${new Date(m.fcAt).toLocaleTimeString(ru?'ru-RU':'en-GB',{hour:'2-digit',minute:'2-digit'})}</small>`:''}</span></div>`}
${!cur.url&&!ed&&html`<div class="fc-empty">${ru?'Ссылка на матч FASTCUP не закреплена.':'No FASTCUP link pinned.'} <button class="lnk" onClick=${()=>se(true)}>${ru?'Закрепить':'Pin a link'}</button></div>`}
${ed&&html`<div class="fc-ed"><input placeholder="https://…" value=${url} onInput=${e=>su(e.target.value)}/><label class="fc-cb"><input type="checkbox" checked=${sync} onChange=${e=>ss(e.target.checked)}/> ${ru?'ИИ следит за матчем и переносит статистику сюда':'AI tracks the match and copies stats here'}</label><div class="fc-act"><button class="on" disabled=${bz} onClick=${save}>${bz?'…':(ru?'Сохранить':'Save')}</button>${cur.url&&html`<button onClick=${()=>{su('');ss(false)}}>${ru?'Убрать ссылку':'Remove link'}</button>`}</div>${err&&html`<div class="fmsg">${err}</div>`}</div>`}
</div><//>`};
