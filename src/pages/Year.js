/* Новогоднее: украшения, плашка и страница «Итоги года», редактор в админке */
import {useState,useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {SITE,TEAMS,PL,MS,TR,team,player,match,tour} from '../lib/data.js';
import {TeamLogo} from '../components/common.js';
import {snow,fireworks,trophy} from '../lib/nyfx.js';
import {decor3d} from '../lib/decor3d.js';
import LOGO from '../assets/logo.png';
import '../styles/year.css';

const CARDS=[['teams','Команд на платформе'],['players','Игроков'],['matches','Матчей сыграно'],['tours','Турниров проведено'],['maps','Карт сыграно'],['prize','Разыграно призовых'],['champ','Чемпион года'],['mvp','MVP года'],['sniper','Лучший снайпер'],['rookie','Открытие года'],['team','Команда года'],['match','Матч года'],['map','Самая популярная карта'],['clutch','Клатч года'],['rating','Лучший рейтинг'],['growth','Прорыв года'],['views','Зрителей на трансляциях'],['community','Участников сообщества'],['new','Что нового на платформе'],['moment','Момент года'],['org','Организатор года'],['thanks','Благодарности'],['plans','Планы на следующий год']];
export const season=()=>{let s={};try{s=JSON.parse(SITE.season||'{}')||{}}catch(e){}return {decor:s.decor!==false,year:s.year!==false,y:{title:'Итоги года 2026',intro:'',vals:{},notes:{},extra:[],...s.y}}};
const demoVals=()=>sb?{}:{teams:String(TEAMS.length),players:String(PL.length),matches:String(MS.filter(m=>m.st==='fin').length),tours:String(TR.length)};
const items=y=>{const v={...demoVals(),...y.vals};return [...CARDS.filter(c=>String(v[c[0]]||'').trim()).map(([k,l])=>({k,l,v:v[k],note:(y.notes||{})[k]})),...y.extra.filter(x=>x.l&&String(x.v||'').trim()).map((x,n)=>({k:'x'+n,l:x.l,v:x.v}))]};
const off=()=>{try{return localStorage.getItem('cstt-ny')==='off'}catch(e){return false}};

/* атмосферный снег и кнопка «выключить» для посетителя */
const Fx=({run,cls})=>{const r=useRef();useEffect(()=>run(r.current),[]);return html`<canvas ref=${r} class=${cls} aria-hidden="true"></canvas>`};
const Scene3d=()=>{const r=useRef();useEffect(()=>decor3d(r.current),[]);return html`<div class="ny-3d" ref=${r} aria-hidden="true"></div>`};
export const Decor=()=>{const [no,sn]=useState(off),s=season(),on=s.decor&&!no;
  useEffect(()=>{document.documentElement.classList.toggle('ny',on)},[on]);
  if(!s.decor)return null;
  const flip=()=>{try{localStorage.setItem('cstt-ny',no?'on':'off')}catch(e){}sn(!no)};
  return html`<div>${on&&html`<div class="ny-bokeh" aria-hidden="true">${Array.from({length:22},(_,i)=>html`<i key=${i} style=${{left:i*47%100+'%',bottom:i*29%38-6+'%','--s':24+i*17%60+'px','--d':-i*.7+'s'}}></i>`)}</div><${Scene3d}/><${Fx} run=${snow} cls="ny-snow"/>`}<button type="button" class="ny-btn" aria-pressed=${on} onClick=${flip}>${on?'Выключить декор':'Включить декор'}</button></div>`};

export const YearBanner=()=>{const s=season(),n=items(s.y).length;if(!s.year||!n)return null;
  return html`<a class="yr-ban" href="#/year"><span><b>${s.y.title}</b><small>Цифры и события CSTT — смотреть</small></span><em>→</em></a>`};

const ref=v=>{const m=String(v).match(/^@([ptm]):(\d+)$/);if(!m)return null;const o={p:player,t:team,m:match}[m[1]](+m[2]);return o&&!o.tbd?{type:m[1],o}:{type:'gone'}};
const Count=({v})=>{const [x,sx]=useState(0);useEffect(()=>{let f;const t0=performance.now(),run=t=>{const k=Math.max(0,Math.min(1,(t-t0-300)/1600));sx(Math.round(v*(1-Math.pow(1-k,4))));if(k<1)f=requestAnimationFrame(run)};f=requestAnimationFrame(run);return()=>cancelAnimationFrame(f)},[v]);return x};
const Cup=()=>{const r=useRef();useEffect(()=>trophy(r.current),[]);return html`<div class="sh-cup" ref=${r} aria-hidden="true"></div>`};
const short=c=>{const r=c.r,o=r&&r.o;return !r?c.v:r.type==='p'?o.nick:r.type==='t'?o.name:`${team(o.a).name} ${o.s1}:${o.s2} ${team(o.b).name}`};
const DESC={champ:'Команда, забравшая главный трофей сезона.',mvp:'Игрок, который решал исход самых важных раундов.',sniper:'Холодная голова и точный прицел: лучший с AWP.',rookie:'Новое имя, о котором заговорили уже в первый сезон.',team:'Состав, который весь год играл как единое целое.',match:'Встреча, которую пересматривали и обсуждали дольше всех.',map:'Здесь в этом году кипели главные сражения.',clutch:'Один против всех, и всё равно победа.',rating:'Самая стабильная игра на дистанции.',growth:'Самый заметный шаг вперёд за год.'};
const FX={champ:'cup',team:'ring',mvp:'ring',rating:'ring',sniper:'scope',clutch:'bomb',rookie:'rise',growth:'rise',map:'radar'};
const Facts=({a})=>html`<dl>${a.filter(f=>f[1]).map(([k,v],n)=>html`<div key=${k} style=${{'--d':1.5+n*.15+'s'}}><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`;
const Art=({fx,r,v})=>{const o=r&&r.o;return html`<div class=${'nm-art '+fx}><div class="nm-fx" aria-hidden="true">${[0,1,2,3,4,5].map(n=>html`<i key=${n} style=${{'--n':n}}></i>`)}</div>
${r&&r.type==='t'?html`<${TeamLogo} x=${o} s=${220} cls="nm-img"/>`:r&&o.photo?html`<img class="nm-img" src=${o.photo} alt=""/>`:html`<b class="nm-img">${String(r?o.nick:v).slice(0,2)}</b>`}</div>`};
const Nom=({c})=>{const r=c.r,o=r&&r.o,desc=c.note||DESC[c.k]||'';
  if(r&&r.type==='m'){const side=id=>{const T=team(id);return html`<div class="nm-side"><${TeamLogo} x=${T} s=${150}/><b>${T.name}</b></div>`};
    return html`<div class="nm match"><small>${c.l}</small><div class="nm-vs">${side(o.a)}<a href=${'#/match/'+o.id}><strong>${o.s1}:${o.s2}</strong><span>${(tour(o.tour)||{}).n||'Открыть матч'}</span></a>${side(o.b)}</div>
<${Facts} a=${(o.maps||[]).filter(m=>m.a!=null&&m.a!=='').map(m=>[m.m,m.a+':'+m.b])}/><p>${desc}</p></div>`}
  const facts=!r?[]:r.type==='p'?[['Команда',o.team!=null&&team(o.team).name],['Роль',o.role],['Рейтинг',+o.rt>0&&(+o.rt).toFixed(2)]]:[['Состав',PL.filter(p=>p.team===o.id).slice(0,5).map(p=>p.nick).join(', ')],['Матчей выиграно',String(MS.filter(m=>m.st==='fin'&&((m.a===o.id&&m.s1>m.s2)||(m.b===o.id&&m.s2>m.s1))).length)]];
  return html`<div class="nm"><${Art} fx=${FX[c.k]||'ring'} r=${r} v=${c.v}/><div class="nm-info"><small>${c.l}</small><h2 style=${{'--l':Math.max(8,String(short(c)).length)}}>${r?html`<a href=${'#/'+(r.type==='p'?'player/':'team/')+o.id}>${short(c)}</a>`:c.v}</h2><p>${desc}</p><${Facts} a=${facts}/></div></div>`};

const Show=({title,intro,list})=>{const nums=list.filter(c=>!c.r&&/^\d{1,9}$/.test(String(c.v).trim())),noms=list.filter(c=>!nums.includes(c));
  const scenes=[{t:'intro'},...(nums.length?[{t:'num'}]:[]),...noms.map(c=>({t:'nom',c})),{t:'end'}],N=scenes.length;
  const [i,si]=useState(0),[stop,ss]=useState(()=>matchMedia('(prefers-reduced-motion:reduce)').matches),cv=useRef(),fw=useRef(),sc=scenes[Math.min(i,N-1)];
  const go=d=>si(x=>Math.max(0,Math.min(N-1,x+d))),dur=sc.t==='nom'?8:6,auto=!stop&&i>0&&i<N-1;
  useEffect(()=>{fw.current=fireworks(cv.current);document.documentElement.style.overflow='hidden';const k=e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1);if(e.key==='Escape')location.hash='#/'};addEventListener('keydown',k);return()=>{fw.current.stop();document.documentElement.style.overflow='';removeEventListener('keydown',k)}},[]);
  useEffect(()=>{if(sc.t!=='end'&&!(sc.c&&sc.c.k==='champ'))return;const t=setTimeout(()=>fw.current.boom(),1200);return()=>clearTimeout(t)},[i]);
  const tap=e=>{if(!e.target.closest('a,button'))go(e.clientX<innerWidth*.3?-1:1)};
  return createPortal(html`<div class="sh" role="dialog" aria-label=${title} onClick=${tap}>
<header><img src=${LOGO} alt=""/><b>CSTT</b><button type="button" onClick=${()=>ss(!stop)}>${stop?'Продолжить':'Пауза'}</button><a href="#/">Закрыть</a></header>
<div class="sh-bar">${scenes.map((x,n)=>html`<i key=${n+'-'+(n===i)} class=${n<i?'done':n===i?(auto?'run':'done'):''} style=${{'--t':dur+'s'}} onAnimationEnd=${()=>go(1)}><u></u></i>`)}</div>
<div class="sh-scene" key=${i}><div class="sh-wipe" aria-hidden="true"></div>
${sc.t==='intro'&&html`<div class="sh-intro"><${Cup}/><h1>${title}</h1>${intro&&html`<p>${intro}</p>`}<button type="button" class="btn" onClick=${()=>go(1)}>Смотреть итоги</button></div>`}
${sc.t==='num'&&html`<div class="sh-nums"><h1>Год в цифрах</h1><div class="sh-grid">${nums.map((c,n)=>html`<div key=${c.k} style=${{'--d':.3+n*.12+'s'}}><strong><${Count} v=${+c.v}/></strong><span>${c.l}</span></div>`)}</div></div>`}
${sc.t==='nom'&&html`<${Nom} c=${sc.c}/>`}
${sc.t==='end'&&html`<div class="sh-nums"><h1>${title}</h1><div class="sh-grid">${[...noms,...nums].map((c,n)=>html`<div key=${c.k} style=${{'--d':.2+n*.08+'s'}}><b>${short(c)}</b><span>${c.l}</span></div>`)}</div><button type="button" class="btn" onClick=${()=>si(0)}>Посмотреть ещё раз</button></div>`}
</div><canvas class="sh-fw" ref=${cv} aria-hidden="true"></canvas></div>`,document.body)};

export const Year=()=>{const s=season(),list=items(s.y).map(c=>({...c,r:ref(c.v)})).filter(c=>!c.r||c.r.type!=='gone');
  if(!s.year||!list.length)return html`<p class="mu">${s.year?'Итоги скоро появятся.':'Итоги года сейчас выключены.'}</p>`;
  return html`<${Show} title=${s.y.title} intro=${s.y.intro} list=${list}/>`};

const Pick=({v,set})=>{const isRef=String(v).startsWith('@');return html`<span class="yr-pick"><select value=${isRef?v:''} onChange=${e=>set(e.target.value)}><option value="">Свой текст или число</option>
<optgroup label="Команды">${TEAMS.map(t=>html`<option key=${t.id} value=${'@t:'+t.id}>${t.name}</option>`)}</optgroup><optgroup label="Игроки">${PL.map(p=>html`<option key=${p.id} value=${'@p:'+p.id}>${p.nick}</option>`)}</optgroup>
<optgroup label="Матчи">${MS.filter(m=>m.st==='fin').map(m=>html`<option key=${m.id} value=${'@m:'+m.id}>${team(m.a).name} ${m.s1}:${m.s2} ${team(m.b).name}</option>`)}</optgroup></select>
${!isRef&&html`<input maxLength="200" value=${v} onInput=${e=>set(e.target.value)}/>`}</span>`};

export const SeasonAdmin=({reload,note})=>{const [d,sd]=useState(season),[bz,sb_]=useState(false),y=d.y;
  const setY=p=>sd({...d,y:{...y,...p}}),setX=(i,p)=>setY({extra:y.extra.map((x,j)=>j===i?{...x,...p}:x)});
  const fill=()=>setY({vals:{...y.vals,teams:String(TEAMS.length),players:String(PL.length),matches:String(MS.filter(m=>m.st==='fin').length),tours:String(TR.length),maps:String(MS.reduce((a,m)=>a+(m.maps||[]).length,0))}});
  const save=async()=>{sb_(true);const r=await sb.from('site').upsert({id:1,season:JSON.stringify(d)});sb_(false);if(r.error)return note('Не сохранилось: '+r.error.message+' — выполните обновлённый schema.sql',1);await reload();note('Сохранено')};
  return html`<div class="yr-adm"><h1>Новый год и итоги</h1>
<label class="chk"><input type="checkbox" checked=${d.decor} onChange=${e=>sd({...d,decor:e.target.checked})}/> Новогодние украшения на сайте</label>
<label class="chk"><input type="checkbox" checked=${d.year} onChange=${e=>sd({...d,year:e.target.checked})}/> Плашка и страница «Итоги года»</label>
<label>Заголовок<input value=${y.title} onInput=${e=>setY({title:e.target.value})}/></label><label>Вступление<textarea rows="3" value=${y.intro} onInput=${e=>setY({intro:e.target.value})}></textarea></label>
<p class="hint">Пустые пункты на сайте не показываются.</p><button type="button" class="b g" onClick=${fill}>Заполнить цифры из сайта</button>
<div class="yr-fields">${CARDS.map(([k,l])=>html`<div key=${k}><b>${l}</b><${Pick} v=${y.vals[k]||''} set=${v=>setY({vals:{...y.vals,[k]:v}})}/><input placeholder="Подпись: за что награда" maxLength="200" value=${(y.notes||{})[k]||''} onInput=${e=>setY({notes:{...y.notes,[k]:e.target.value}})}/></div>`)}</div>
<h3>Свои пункты</h3>${y.extra.map((x,i)=>html`<div class="yr-x" key=${i}><input placeholder="Название" value=${x.l} onInput=${e=>setX(i,{l:e.target.value})}/><${Pick} v=${x.v} set=${v=>setX(i,{v})}/><button type="button" class="b d" onClick=${()=>setY({extra:y.extra.filter((_,j)=>j!==i)})}>×</button></div>`)}
<button type="button" class="b g" onClick=${()=>setY({extra:[...y.extra,{l:'',v:''}]})}>+ Добавить пункт</button>
<div><button type="button" class="b" disabled=${bz} onClick=${save}>${bz?'Сохранение…':'Сохранить'}</button></div></div>`};
