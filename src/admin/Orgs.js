/* Админка: заявки организаторов, новости организаторов, список организаторов и журнал их действий.
   Все решения принимает администратор; сервер (SQL v11) сам создаёт турнир и выдаёт права только на него. */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {Status} from '../pages/TeamApply.js';
import {S,orgFields} from './schema.js';
import {Fld} from './Admin.js';
import {MdEd} from './editors.js';

const fmt=d=>d?String(d).replace('T',' ').slice(0,16):'—';
const FL=[['all','Все'],['pending','На рассмотрении'],['approved','Одобрены'],['rejected','Отклонены']];
const who=(prof,uid)=>{const p=prof[uid];return p?(p.nick||'—')+(p.pid?' · ID '+p.pid:''):'—'};
const useRows=table=>{
  const [s,ss]=useState({rows:null,prof:{},err:''}),load=async()=>{
    const [a,p]=await Promise.all([sb.from(table).select('*').order('id',{ascending:false}),sb.from('profiles').select('*')]);
    if(a.error)return ss({rows:[],prof:{},err:a.error.message+(/relation|does not exist|schema/i.test(a.error.message)?' — выполните supabase/schema.sql в Supabase → SQL Editor':'')});
    const prof={};(p.data||[]).forEach(x=>{prof[x.id]=x});ss({rows:a.data,prof,err:''})};
  useEffect(()=>{load()},[]);return [s,load]};
const Filter=({cur,on,rows})=>html`<div class="apf">${FL.map(([k,l])=>html`<button type="button" key=${k} class=${'apf-b'+(cur===k?' on':'')} onClick=${()=>on(k)}>${l} <em>${k==='all'?rows.length:rows.filter(r=>r.status===k).length}</em></button>`)}</div>`;

/* ---------- заявки организаторов ---------- */
export const OrgApps=({D,reload,note})=>{
  const [s,load]=useRows('org_apps'),[f,sf]=useState('pending'),[open,so]=useState(null);
  if(s.rows===null)return html`<div><h1>Заявки организаторов</h1><p class="hint">Загрузка…</p></div>`;
  if(s.err)return html`<div><h1>Заявки организаторов</h1><div class="warn">${s.err}</div></div>`;
  const cur=open!=null?s.rows.find(r=>r.id===open):null;
  if(cur)return html`<${OrgAppView} key=${cur.id} a=${cur} prof=${s.prof} D=${D} back=${()=>{so(null);load()}} reload=${reload} note=${note}/>`;
  const list=s.rows.filter(r=>f==='all'||r.status===f);
  return html`<div><h1>Заявки организаторов</h1><p class="hint">Люди, которые хотят проводить турнир на сайте. Откройте заявку, поправьте данные и одобрите: сайт создаст турнир и выдаст человеку права только на него.</p>
<${Filter} cur=${f} on=${sf} rows=${s.rows}/><div class="tools"><button class="b g" onClick=${load}>Обновить</button></div>
<div class="apl-w2"><table class="apl"><thead><tr><th>№</th><th>Дата</th><th>Турнир</th><th>Формат</th><th>Заявитель</th><th>Статус</th><th></th></tr></thead><tbody>${list.map(r=>html`<tr key=${r.id} class=${'apl-r '+r.status} onDoubleClick=${()=>so(r.id)}><td>${r.id}</td><td>${fmt(r.created_at)}</td><td><b>${r.data.n||'—'}</b><small class="apl-ab">${r.data.d||''}</small></td><td>${r.data.mode||'5x5'}</td><td>${who(s.prof,r.uid)}</td><td><${Status} s=${r.status}/>${r.reason&&html`<small class="apl-ab">${r.reason}</small>`}</td><td class="act"><button class="b" onClick=${()=>so(r.id)}>Открыть</button></td></tr>`)}</tbody></table></div>${!list.length&&html`<p class="hint">Заявок по этому фильтру нет.</p>`}</div>`};

const OrgAppView=({a,prof,D,back,reload,note})=>{
  const [x,sx]=useState({...a.data}),[bz,sb2]=useState(false),[why,sw]=useState(''),pend=a.status==='pending',set=(k,v)=>sx(o=>({...o,[k]:v}));
  const fields=orgFields(),c=a.contact||{};
  const dup=D.tournaments.some(t=>String(t.n||'').trim().toLowerCase()===String(x.n||'').trim().toLowerCase());
  const act=async()=>{sb2(true);const r=await sb.rpc('approve_org_app',{p_id:a.id,p_data:x});sb2(false);if(r.error)return note('Ошибка: '+r.error.message,1);await reload();note('Заявка одобрена: турнир создан, организатор получил права на него');back()};
  const no=async()=>{if(why.trim().length<3)return note('Укажите причину отклонения',1);sb2(true);const r=await sb.rpc('reject_org_app',{p_id:a.id,p_reason:why});sb2(false);if(r.error)return note('Ошибка: '+r.error.message,1);note('Заявка отклонена');back()};
  return html`<div><div class="tools"><button class="b g" onClick=${back}>← К списку</button><${Status} s=${a.status}/></div>
<h1>Заявка организатора №${a.id}</h1>
<div class="warn" style=${{background:'#1d2430',borderColor:'#35445c',color:'#cfd8e6'}}><b>Заявитель:</b> ${who(prof,a.uid)} · ${fmt(a.created_at)}<br/><b>Discord:</b> ${c.discord||'—'} · <b>Telegram:</b> ${c.tg||'—'}<br/><b>Опыт:</b> ${c.about||'—'}</div>
${dup&&html`<div class="warn">Турнир с таким названием уже есть на сайте.</div>`}
${!pend&&a.tour_id&&html`<p class="hint">Создан турнир №${a.tour_id}.</p>`}
<div class="fm">${fields.map((f,i)=>html`<${Fld} key=${f[0]+i} f=${f} row=${x} set=${set} D=${D}/>`)}</div>
${pend&&html`<div class="sv"><button class="b" disabled=${bz} onClick=${act}>${bz?'…':'Одобрить и создать турнир'}</button><input placeholder="Причина отклонения" value=${why} onInput=${e=>sw(e.target.value)} style=${{minWidth:260}}/><button class="b d" disabled=${bz} onClick=${no}>Отклонить</button></div>`}</div>`};

/* ---------- новости организаторов ---------- */
export const NewsSubs=({D,reload,note})=>{
  const [s,load]=useRows('news_subs'),[f,sf]=useState('pending'),[open,so]=useState(null);
  if(s.rows===null)return html`<div><h1>Новости организаторов</h1><p class="hint">Загрузка…</p></div>`;
  if(s.err)return html`<div><h1>Новости организаторов</h1><div class="warn">${s.err}</div></div>`;
  const cur=open!=null?s.rows.find(r=>r.id===open):null;
  if(cur)return html`<${NewsView} key=${cur.id} a=${cur} prof=${s.prof} D=${D} back=${()=>{so(null);load()}} reload=${reload} note=${note}/>`;
  const list=s.rows.filter(r=>f==='all'||r.status===f),T=id=>(D.tournaments.find(t=>t.id===id)||{}).n||'#'+id;
  return html`<div><h1>Новости организаторов</h1><p class="hint">Черновики, которые организаторы отправили со своей страницы. На сайте они появляются только после вашего одобрения. Опубликованную новость дальше можно править в разделе «Новости».</p>
<${Filter} cur=${f} on=${sf} rows=${s.rows}/><div class="tools"><button class="b g" onClick=${load}>Обновить</button></div>
<div class="apl-w2"><table class="apl"><thead><tr><th>№</th><th>Дата</th><th>Заголовок</th><th>Турнир</th><th>Автор</th><th>Статус</th><th></th></tr></thead><tbody>${list.map(r=>html`<tr key=${r.id} class=${'apl-r '+r.status} onDoubleClick=${()=>so(r.id)}><td>${r.id}</td><td>${fmt(r.created_at)}</td><td><b>${r.title_ru}</b></td><td>${T(r.tour)}</td><td>${who(s.prof,r.uid)}</td><td><${Status} s=${r.status}/>${r.reason&&html`<small class="apl-ab">${r.reason}</small>`}</td><td class="act"><button class="b" onClick=${()=>so(r.id)}>Открыть</button></td></tr>`)}</tbody></table></div>${!list.length&&html`<p class="hint">Новостей по этому фильтру нет.</p>`}</div>`};

const NF=[['title_ru','Заголовок (русский)'],['title_en','Заголовок (English)'],['tag','Метка (до 16 символов)'],['img','Картинка в списке (превью)','img'],['sub_ru','Вступление (русский)','area'],['sub_en','Вступление (English)','area'],['body_ru','Основной текст (русский)','md'],['body_en','Основной текст (English)','md']];
const NewsView=({a,prof,D,back,reload,note})=>{
  const [x,sx]=useState({...a}),[bz,sb2]=useState(false),[why,sw]=useState(''),pend=a.status==='pending',set=(k,v)=>sx(o=>({...o,[k]:v}));
  const act=async()=>{sb2(true);const d={};NF.forEach(([k])=>{d[k]=x[k]||''});const r=await sb.rpc('approve_news_sub',{p_id:a.id,p_data:d});sb2(false);if(r.error)return note('Ошибка: '+r.error.message,1);await reload();note('Новость опубликована');back()};
  const no=async()=>{if(why.trim().length<3)return note('Укажите причину отклонения',1);sb2(true);const r=await sb.rpc('reject_news_sub',{p_id:a.id,p_reason:why});sb2(false);if(r.error)return note('Ошибка: '+r.error.message,1);note('Новость отклонена');back()};
  const t=(D.tournaments.find(o=>o.id===a.tour)||{}).n||'#'+a.tour;
  return html`<div><div class="tools"><button class="b g" onClick=${back}>← К списку</button><${Status} s=${a.status}/></div><h1>Новость организатора №${a.id}</h1>
<p class="hint">Турнир: <b>${t}</b> · Автор: ${who(prof,a.uid)} · ${fmt(a.created_at)}${a.news_id?' · опубликована как новость №'+a.news_id:''}</p>
<div class="fm">${NF.map(([k,l,ty],i)=>html`<${Fld} key=${k} f=${[k,l,ty]} row=${x} set=${set} D=${D}/>`)}</div>
${pend&&html`<div class="sv"><button class="b" disabled=${bz} onClick=${act}>${bz?'…':'Опубликовать'}</button><input placeholder="Причина отклонения" value=${why} onInput=${e=>sw(e.target.value)} style=${{minWidth:260}}/><button class="b d" disabled=${bz} onClick=${no}>Отклонить</button></div>`}</div>`};

/* ---------- организаторы: отзыв прав и журнал действий ---------- */
export const OrgMembers=({D,reload,note})=>{
  const [s,load]=useRows('org_members'),[lg,sl]=useState(null),[tr,st]=useState('');
  const T=id=>(D.tournaments.find(t=>t.id===id)||{}).n||'#'+id;
  const loadLog=async()=>{let q=sb.from('org_log').select('*').order('id',{ascending:false}).limit(150);if(tr)q=q.eq('tour',+tr);const r=await q;sl(r.error?{err:r.error.message}:{rows:r.data})};
  useEffect(()=>{loadLog()},[tr]);
  if(s.rows===null)return html`<div><h1>Организаторы</h1><p class="hint">Загрузка…</p></div>`;
  if(s.err)return html`<div><h1>Организаторы</h1><div class="warn">${s.err}</div></div>`;
  const tog=async(m,on)=>{if(!on&&!confirm('Отозвать права организатора? Турнир останется на сайте, но человек больше не сможет его менять.'))return;const r=await sb.rpc('set_org_status',{p_member:m.id,p_active:on});if(r.error)return note('Ошибка: '+r.error.message,1);note(on?'Права возвращены':'Права отозваны');load()};
  const TAB={tournaments:'Турнир',matches:'Матч',tteams:'Участник',pstats:'Статистика',pmaps:'Статистика карты'},OP={INSERT:'добавил',UPDATE:'изменил',DELETE:'удалил'};
  return html`<div><h1>Организаторы и журнал</h1><p class="hint">Один человек может вести не больше 2 активных (незавершённых) турниров. «Отозвать» закрывает доступ мгновенно, прямо на сервере.</p>
<div class="apl-w2"><table class="apl"><thead><tr><th>Организатор</th><th>Турнир</th><th>С</th><th>Права</th><th></th></tr></thead><tbody>${s.rows.map(m=>html`<tr key=${m.id} class=${'apl-r '+(m.status==='active'?'approved':'rejected')}><td>${who(s.prof,m.uid)}</td><td><b>${T(m.tour)}</b></td><td>${fmt(m.created_at)}</td><td>${m.status==='active'?'Активны':'Отозваны '+fmt(m.revoked_at)}</td><td class="act">${m.status==='active'?html`<button class="b d" onClick=${()=>tog(m,false)}>Отозвать</button>`:html`<button class="b g" onClick=${()=>tog(m,true)}>Вернуть</button>`}</td></tr>`)}</tbody></table></div>${!s.rows.length&&html`<p class="hint">Организаторов пока нет.</p>`}
<h2 style=${{marginTop:24}}>Журнал действий организаторов</h2><div class="tools"><select value=${tr} onChange=${e=>st(e.target.value)}><option value="">Все турниры</option>${D.tournaments.map(o=>html`<option key=${o.id} value=${o.id}>${o.n}</option>`)}</select><button class="b g" onClick=${loadLog}>Обновить</button></div>
${lg&&lg.err?html`<div class="warn">${lg.err}</div>`:html`<table class="apl"><thead><tr><th>Время</th><th>Кто</th><th>Турнир</th><th>Что</th></tr></thead><tbody>${((lg&&lg.rows)||[]).map(r=>html`<tr key=${r.id}><td>${fmt(r.at)}</td><td>${who(s.prof,r.uid)}</td><td>${r.tour?T(r.tour):'—'}</td><td>${OP[r.op]||r.op}: ${TAB[r.tab]||r.tab} №${r.row_id||''} <span class="hint">${r.info||''}</span></td></tr>`)}</tbody></table>`}</div>`};
