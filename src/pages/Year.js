/* Новогоднее: украшения, плашка и страница «Итоги года», редактор в админке */
import {useState,useEffect,useRef} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {SITE,TEAMS,PL,MS,TR} from '../lib/data.js';

const CARDS=[['teams','👥','Команд на платформе'],['players','🎮','Игроков'],['matches','⚔️','Матчей сыграно'],['tours','🏆','Турниров проведено'],['maps','🗺️','Карт сыграно'],['prize','💰','Разыграно призовых'],['champ','👑','Чемпион года'],['mvp','⭐','MVP года'],['sniper','🎯','Лучший снайпер'],['rookie','🌱','Открытие года'],['team','🛡️','Команда года'],['match','🔥','Матч года'],['map','📍','Самая популярная карта'],['clutch','🧊','Клатч года'],['rating','📈','Лучший рейтинг'],['growth','🚀','Прорыв года'],['views','👀','Зрителей на трансляциях'],['community','💬','Участников сообщества'],['new','🆕','Что нового на платформе'],['moment','🎬','Момент года'],['org','🤝','Организатор года'],['thanks','❤️','Благодарности'],['plans','🔮','Планы на следующий год']];
export const season=()=>{let s={};try{s=JSON.parse(SITE.season||'{}')||{}}catch(e){}return {decor:s.decor!==false,year:s.year!==false,y:{title:'Итоги года 2026',intro:'',vals:{},extra:[],...s.y}}};
const demoVals=()=>sb?{}:{teams:String(TEAMS.length),players:String(PL.length),matches:String(MS.filter(m=>m.st==='fin').length),tours:String(TR.length)};
const items=y=>{const v={...demoVals(),...y.vals};return [...CARDS.filter(c=>String(v[c[0]]||'').trim()).map(([k,i,l])=>({k,i,l,v:v[k]})),...y.extra.filter(x=>x.l&&String(x.v||'').trim()).map((x,n)=>({k:'x'+n,i:'✨',l:x.l,v:x.v}))]};
const off=()=>{try{return localStorage.getItem('cstt-ny')==='off'}catch(e){return false}};

/* гирлянда, снег и кнопка «выключить» для посетителя */
export const Decor=()=>{const [no,sn]=useState(off),s=season(),on=s.decor&&!no;
  useEffect(()=>{document.documentElement.classList.toggle('ny',on)},[on]);
  if(!s.decor)return null;
  const flip=()=>{try{localStorage.setItem('cstt-ny',no?'on':'off')}catch(e){}sn(!no)};
  return html`<div>${on&&html`<div class="ny-garland" aria-hidden="true">${Array.from({length:48},(_,i)=>html`<i key=${i} style=${{'--c':['#ff2d41','#ffd34d','#35d07f','#4da3ff'][i%4],'--d':(i%5)*.35+'s'}}></i>`)}</div>
<div class="ny-snow" aria-hidden="true">${Array.from({length:40},(_,i)=>html`<i key=${i} style=${{left:(i*37%100)+'%','--s':(2+i%4)+'px','--t':(9+i%7*2)+'s','--d':-(i*1.3)+'s'}}></i>`)}</div>`}
<button type="button" class="ny-btn" aria-pressed=${on} title=${on?'Выключить украшения':'Включить украшения'} onClick=${flip}>${on?'🎄':'❄'}</button></div>`};

export const YearBanner=()=>{const s=season(),n=items(s.y).length;if(!s.year||!n)return null;
  return html`<a class="yr-ban" href="#/year"><span class="yr-ball" aria-hidden="true">🎆</span><span><b>${s.y.title}</b><small>Цифры и события CSTT — смотреть</small></span><em>→</em></a>`};

const Val=({v})=>{const num=/^\d{1,9}$/.test(String(v).trim()),[x,sx]=useState(num?0:v),r=useRef();
  useEffect(()=>{if(!num)return sx(v);let f;const o=new IntersectionObserver(e=>{if(!e[0].isIntersecting)return;o.disconnect();const t0=performance.now();const run=t=>{const k=Math.max(0,Math.min(1,(t-t0)/1400));sx(Math.round(+v*(1-Math.pow(1-k,3))));if(k<1)f=requestAnimationFrame(run)};f=requestAnimationFrame(run)});o.observe(r.current);return()=>{o.disconnect();cancelAnimationFrame(f)}},[v]);
  return html`<strong ref=${r} class=${num?'num':''}>${x}</strong>`};

export const Year=()=>{const s=season(),list=items(s.y),[fw,sf]=useState(1);
  if(!s.year)return html`<p class="mu">Итоги года сейчас выключены.</p>`;
  return html`<div class="yr"><section class="yr-hero"><div class="yr-fw" key=${fw} aria-hidden="true">${[0,1,2].map(n=>html`<span key=${n} class=${'f'+n}>${Array.from({length:16},(_,i)=>html`<i key=${i} style=${{'--a':i*22.5+'deg'}}></i>`)}</span>`)}</div>
<h1>${s.y.title}</h1>${s.y.intro&&html`<p>${s.y.intro}</p>`}<button type="button" class="btn" onClick=${()=>sf(fw+1)}>🎉 Ещё салют</button></section>
${!list.length?html`<p class="mu">Итоги скоро появятся.</p>`:html`<div class="yr-grid">${list.map((c,n)=>html`<article key=${c.k} class=${String(c.v).length>24?'wide':''} style=${{'--d':(n%6)*.09+'s'}} onPointerMove=${e=>{const r=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty('--x',e.clientX-r.left+'px');e.currentTarget.style.setProperty('--y',e.clientY-r.top+'px')}}><i>${c.i}</i><${Val} v=${c.v}/><span>${c.l}</span></article>`)}</div>`}</div>`};

export const SeasonAdmin=({reload,note})=>{const [d,sd]=useState(season),[bz,sb_]=useState(false),y=d.y;
  const setY=p=>sd({...d,y:{...y,...p}}),setX=(i,p)=>setY({extra:y.extra.map((x,j)=>j===i?{...x,...p}:x)});
  const fill=()=>setY({vals:{...y.vals,teams:String(TEAMS.length),players:String(PL.length),matches:String(MS.filter(m=>m.st==='fin').length),tours:String(TR.length),maps:String(MS.reduce((a,m)=>a+(m.maps||[]).length,0))}});
  const save=async()=>{sb_(true);const r=await sb.from('site').upsert({id:1,season:JSON.stringify(d)});sb_(false);if(r.error)return note('Не сохранилось: '+r.error.message+' — выполните обновлённый schema.sql',1);await reload();note('Сохранено')};
  return html`<div class="yr-adm"><h1>Новый год и итоги</h1>
<label class="chk"><input type="checkbox" checked=${d.decor} onChange=${e=>sd({...d,decor:e.target.checked})}/> Новогодние украшения на сайте</label>
<label class="chk"><input type="checkbox" checked=${d.year} onChange=${e=>sd({...d,year:e.target.checked})}/> Плашка и страница «Итоги года»</label>
<label>Заголовок<input value=${y.title} onInput=${e=>setY({title:e.target.value})}/></label><label>Вступление<textarea rows="3" value=${y.intro} onInput=${e=>setY({intro:e.target.value})}></textarea></label>
<p class="hint">Пустые пункты на сайте не показываются.</p><button type="button" class="b g" onClick=${fill}>Заполнить цифры из сайта</button>
<div class="yr-fields">${CARDS.map(([k,i,l])=>html`<label key=${k}>${i} ${l}<input maxLength="200" value=${y.vals[k]||''} onInput=${e=>setY({vals:{...y.vals,[k]:e.target.value}})}/></label>`)}</div>
<h3>Свои пункты</h3>${y.extra.map((x,i)=>html`<div class="yr-x" key=${i}><input placeholder="Название" value=${x.l} onInput=${e=>setX(i,{l:e.target.value})}/><input placeholder="Значение" value=${x.v} onInput=${e=>setX(i,{v:e.target.value})}/><button type="button" class="b d" onClick=${()=>setY({extra:y.extra.filter((_,j)=>j!==i)})}>×</button></div>`)}
<button type="button" class="b g" onClick=${()=>setY({extra:[...y.extra,{l:'',v:''}]})}>+ Добавить пункт</button>
<div><button type="button" class="b" disabled=${bz} onClick=${save}>${bz?'Сохранение…':'Сохранить'}</button></div></div>`};
