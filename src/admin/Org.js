/* Кабинет организатора (#/org): урезанная админка только для своего турнира.
   Интерфейс лишь скрывает лишнее; настоящие ограничения (какие строки можно менять) проверяет база данных — см. supabase/schema.sql (блок v11 в конце). */
import {useState,useEffect,useRef} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {useAuth} from '../lib/auth.js';
import {fetchAll,load} from '../lib/data.js';
import {S,ctx,ORG_HIDE} from './schema.js';
import {Crud,Fld,BracketEd,PartEd} from './Admin.js';
import {TourRegs} from './Apps.js';
import {PMapsEd} from './PMaps.js';
import {Status} from '../pages/TeamApply.js';

const TABS=[['home','Обзор'],['tour','Настройки турнира'],['regs','Заявки команд'],['part','Участники'],['bracket','Сетка'],['matches','Матчи и результаты'],['pstats','Статистика матчей'],['pmaps','Статистика по картам'],['news','Новости']];
const NF=[['title_ru','Заголовок (русский)'],['title_en','Заголовок (English, необязательно)'],['tag','Метка (до 16 символов, например ТУРНИР)'],['img','Картинка в списке (превью)','img'],['sub_ru','Вступление (русский)','area'],['sub_en','Вступление (English)','area'],['body_ru','Основной текст (русский)','md'],['body_en','Основной текст (English)','md']];
const fmt=d=>d?String(d).replace('T',' ').slice(0,16):'—';

export const OrgCabinet=()=>{
  const au=useAuth(),full=useRef(null),[D0,sD]=useState(null),[err,se]=useState(''),[tid,st]=useState(null),[tab,sb2]=useState('home'),[msg,sg]=useState(null);
  const note=(m,bad)=>{sg([m,bad]);setTimeout(()=>sg(null),4500)};
  useEffect(()=>()=>{if(full.current)load(full.current)},[]);/* при выходе из кабинета на сайт возвращаем полные данные */
  const pull=()=>fetchAll().then(d=>{full.current=d;sD(d);se('')}).catch(e=>se(e.message));
  useEffect(()=>{if(au.org&&au.org.length)pull()},[au.org&&au.org.join()]);
  const box=c=>html`<div class="adm"><div class="lg">${c}</div></div>`;
  if(!sb)return box(html`<p>Кабинет работает после подключения Supabase.</p><a class="b g" href="#/">На сайт</a>`);
  if(!au.ready)return box('Загрузка…');
  if(!au.user)return box(html`<p>Войдите на сайте под аккаунтом организатора.</p><a class="b" href="#/login">Войти</a>`);
  if(!au.org||!au.org.length)return box(html`<p>У этого аккаунта нет прав организатора (или они отозваны). Чтобы проводить турнир, подайте заявку.</p><a class="b" href="#/organizer">Заявка организатора</a> <a class="b g" href="#/">На сайт</a>`);
  if(err)return box(html`<p>Ошибка загрузки данных: ${err}</p><button class="b" onClick=${pull}>Повторить</button>`);
  if(!D0)return box('Загрузка…');
  const mine=D0.tournaments.filter(o=>au.org.includes(o.id));
  if(!mine.length)return box(html`<p>Турнир не найден. Обновите страницу.</p>`);
  const id=tid&&mine.some(o=>o.id===tid)?tid:mine[mine.length-1].id,o=mine.find(x=>x.id===id),mode=o.mode||'5x5';
  /* данные только этого турнира: все редакторы работают с урезанным набором, чужие строки в них просто не видны */
  const mids=new Set(D0.matches.filter(m=>m.tour===id).map(m=>m.id)),
    D={...D0,tournaments:[o],matches:D0.matches.filter(m=>m.tour===id),tteams:D0.tteams.filter(x=>x.tour===id),pstats:D0.pstats.filter(x=>mids.has(x.match)),pmaps:(D0.pmaps||[]).filter(x=>mids.has(x.match)),teams:D0.teams.filter(t=>(t.mode||'5x5')===mode)};
  ctx.D=D;load(D);
  const reload=()=>fetchAll().then(d=>{full.current=d;sD(d);se('')}).catch(e=>se(e.message));
  const lim=extra=>({hide:ORG_HIDE,...extra});
  const body=tab==='home'?html`<${Home} o=${o} D=${D} go=${sb2}/>`
   :tab==='tour'?html`<${Crud} key=${'t'+id} c="tournaments" D=${D} reload=${reload} note=${note} init=${o} lim=${lim({noadd:true,nodel:true})}/>`
   :tab==='regs'?html`<${TourRegs} key=${id} D=${D} reload=${reload} note=${note} org=${true}/>`
   :tab==='part'?html`<${PartEd} key=${id} D=${D} reload=${reload} note=${note}/>`
   :tab==='bracket'?html`<${BracketEd} key=${id} D=${D} reload=${reload} note=${note} open=${m=>{sb2('matches')}}/>`
   :tab==='matches'?html`<${Crud} key=${'m'+id} c="matches" D=${D} reload=${reload} note=${note} lim=${lim({def:{tour:id}})}/>`
   :tab==='pstats'?html`<${Crud} key=${'p'+id} c="pstats" D=${D} reload=${reload} note=${note}/>`
   :tab==='pmaps'?html`<${PMapsEd} key=${id} reload=${reload} note=${note}/>`
   :html`<${NewsForm} key=${id} o=${o} D=${D} note=${note}/>`;
  return html`<div class="adm"><div class="app"><div class="sb"><h2>Кабинет организатора</h2>
${mine.length>1&&html`<select value=${id} onChange=${e=>st(+e.target.value)} style=${{width:'100%',marginBottom:10}}>${mine.map(x=>html`<option key=${x.id} value=${x.id}>${x.n}</option>`)}</select>`}
${TABS.map(([k,l])=>html`<button key=${k} class=${tab===k?'on':''} onClick=${()=>sb2(k)}>${l}</button>`)}<a href=${'#/tournament/'+id}>→ Страница турнира</a><a href="#/">← На сайт</a></div>
<div class="mn">${msg&&html`<div class="msg" style=${msg[1]?{background:'#c62828'}:{}}>${msg[0]}</div>`}${body}</div></div></div>`};

const Home=({o,D,go})=>{
  const [news,sn]=useState(null);
  useEffect(()=>{sb.from('news_subs').select('id,title_ru,status,reason,created_at').eq('tour',o.id).order('id',{ascending:false}).limit(5).then(r=>sn(r.error?[]:r.data))},[o.id]);
  const live=D.matches.filter(m=>m.st==='live').length,up=D.matches.filter(m=>m.st==='up').length,fin=D.matches.filter(m=>m.st==='fin').length;
  return html`<div><h1>${o.n}</h1><p class="hint">Формат: <b>${o.mode||'5x5'}</b> · Статус: <b>${{up:'Скоро',live:'Идёт',fin:'Завершён'}[o.s]||o.s}</b> · Команд в турнире: <b>${D.tteams.length}</b>${o.tn?' из '+o.tn:''} · Матчей: ${up} предстоит, ${live} идёт, ${fin} сыграно</p>
<div class="cards"><button class="card" onClick=${()=>go('regs')}><b>Заявки команд</b><span>одобрить или отклонить регистрации</span></button><button class="card" onClick=${()=>go('part')}><b>Участники</b><span>посев, группы</span></button><button class="card" onClick=${()=>go('bracket')}><b>Сетка</b><span>создать и вести стадии</span></button><button class="card" onClick=${()=>go('matches')}><b>Матчи</b><span>время, счёт, карты</span></button><button class="card" onClick=${()=>go('pstats')}><b>Статистика</b><span>игроки и карты</span></button><button class="card" onClick=${()=>go('news')}><b>Новости</b><span>предложить пост (проверяет администратор)</span></button></div>
<h2 style=${{marginTop:20}}>Мои новости</h2>${news===null?html`<p class="hint">Загрузка…</p>`:news.length?html`<table class="apl"><tbody>${news.map(n=>html`<tr key=${n.id}><td>${fmt(n.created_at)}</td><td><b>${n.title_ru}</b></td><td><${Status} s=${n.status}/>${n.reason&&html`<small class="apl-ab">${n.reason}</small>`}</td></tr>`)}</tbody></table>`:html`<p class="hint">Вы ещё не предлагали новостей.</p>`}
<div class="warn" style=${{background:'#232324',borderColor:'#424243',color:'#cfd8e6',marginTop:18}}>Вы управляете только этим турниром. Изменения сразу видны на сайте, все ваши действия записываются в журнал. Если нужно изменить то, чего здесь нет (уровень турнира, команды, игроки), напишите администратору.</div></div>`};

const NewsForm=({o,D,note})=>{
  const [x,sx]=useState({tag:'ТУРНИР'}),[bz,sb2]=useState(false),[list,sl]=useState(null),set=(k,v)=>sx(a=>({...a,[k]:v}));
  const load2=()=>sb.from('news_subs').select('*').eq('tour',o.id).order('id',{ascending:false}).then(r=>sl(r.error?[]:r.data));
  useEffect(()=>{load2()},[o.id]);
  const send=async()=>{
    if((x.title_ru||'').trim().length<5)return note('Заголовок — от 5 символов',1);
    if((x.body_ru||'').trim().length<30)return note('Текст новости слишком короткий (минимум 30 символов)',1);
    sb2(true);const r=await sb.rpc('submit_news_sub',{p:{...x,tour:o.id}});sb2(false);
    if(r.error)return note('Ошибка: '+r.error.message,1);
    sx({tag:'ТУРНИР'});note('Новость отправлена на проверку администратору');load2()};
  const del=async n=>{if(!confirm('Отозвать новость?'))return;const r=await sb.from('news_subs').delete().eq('id',n.id);if(r.error)return note('Ошибка: '+r.error.message,1);load2()};
  return html`<div><h1>Предложить новость</h1><p class="hint">Новость попадёт к администратору. На сайте она появится только после одобрения, администратор может отредактировать текст. После публикации изменить её сами вы не сможете — отправьте новую версию. Не более 3 новостей на проверке одновременно.</p>
<div class="fm">${NF.map(f=>html`<${Fld} key=${f[0]} f=${f} row=${x} set=${set} D=${D}/>`)}</div>
<div class="sv"><button class="b" disabled=${bz} onClick=${send}>${bz?'…':'Отправить на проверку'}</button></div>
<h2 style=${{marginTop:22}}>Отправленные</h2>${list===null?html`<p class="hint">Загрузка…</p>`:list.length?html`<table class="apl"><tbody>${list.map(n=>html`<tr key=${n.id}><td>${fmt(n.created_at)}</td><td><b>${n.title_ru}</b></td><td><${Status} s=${n.status}/>${n.reason&&html`<small class="apl-ab">${n.reason}</small>`}</td><td class="act">${n.status==='pending'&&html`<button class="b g" onClick=${()=>del(n)}>Отозвать</button>`}</td></tr>`)}</tbody></table>`:html`<p class="hint">Пока ничего.</p>`}</div>`};
