/* Лобби: общение игроков по разделам (набор, поиск команды, праки) */
import {useState,useEffect,useRef} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {useAuth} from '../lib/auth.js';

const ROOMS=[['chat','💬','Общий чат','Обсуждаем всё про CS2'],['lfp','📣','Ищу игроков','Наберите людей в команду'],['lft','🙋','Ищу команду','Расскажите о себе'],['scrim','⚔️','Прак-матчи','Найдите соперника'],['help','🛟','Помощь','Вопросы по сайту и турнирам']];
const FIELDS={lfp:[['role','Кого ищете'],['level','Мин. уровень / ELO'],['time','Когда играете'],['contact','Контакт']],lft:[['role','Ваша роль'],['level','Уровень / ELO'],['time','Когда онлайн'],['contact','Контакт']],scrim:[['time','Дата и время'],['level','Уровень команды'],['maps','Карты'],['contact','Контакт']]};
const BADGE={admin:'Админ',org:'Организатор',cap:'Капитан',player:'Игрок'};
const DEMO=[{id:1,room:'chat',nick:'CSTT',badge:'admin',body:'Демо: после подключения базы здесь можно писать.',meta:{},hub_likes:[],created_at:new Date().toISOString()},{id:2,room:'lfp',nick:'Mirage',badge:'cap',tag:'Ветеран',body:'Ищем AWPer в основу.',meta:{role:'AWPer',level:'2000+'},hub_likes:[],created_at:new Date().toISOString()}];
const hue=s=>[...(s||'?')].reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7);
const when=s=>new Date(s).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});

export const Hub=({id})=>{
  const au=useAuth(),room=ROOMS.some(r=>r[0]===id)?id:'chat',[list,sl]=useState(null),[text,st]=useState(''),[meta,sm]=useState({}),[reply,sr]=useState(null),[ed,se]=useState(null),[del,sd]=useState(null),[err,sx]=useState(''),[q,sq]=useState(''),[bz,sb_]=useState(false),box=useRef(),stick=useRef(true),cur=useRef(room);
  cur.current=room;const uid=au.user&&au.user.id,adm=au.admin,R=ROOMS.find(r=>r[0]===room);
  const load=async()=>{if(!sb)return sl(DEMO.filter(m=>m.room===room));const r=await sb.from('hub_msgs').select('*,hub_likes(uid)').eq('room',room).order('id',{ascending:false}).limit(150);
    if(cur.current!==room)return;if(r.error){sx('Лобби ещё не подключено: выполните обновлённый supabase/schema.sql');return sl([])}sl(r.data.reverse())};
  useEffect(()=>{sl(null);sr(null);se(null);sx('');st('');sm({});stick.current=true;load();const i=setInterval(()=>{if(!document.hidden)load()},5000);return()=>clearInterval(i)},[room]);
  useEffect(()=>{const b=box.current;if(b&&stick.current)b.scrollTop=b.scrollHeight},[list]);
  const act=async p=>{sx('');const r=await p;if(r.error){sx(r.error.message);return false}await load();return true};
  const send=async()=>{const body=text.trim();if(!body||bz)return;sb_(true);stick.current=true;if(await act(sb.from('hub_msgs').insert({room,body,meta,reply:reply&&reply.id}))){st('');sm({});sr(null)}sb_(false)};
  const save=async()=>{if(await act(sb.from('hub_msgs').update({body:ed.body.trim()}).eq('id',ed.id)))se(null)};
  const like=m=>act(m.hub_likes.some(x=>x.uid===uid)?sb.from('hub_likes').delete().eq('msg',m.id).eq('uid',uid):sb.from('hub_likes').insert({msg:m.id}));
  const title=m=>{const v=prompt('Приписка рядом с ником «'+m.nick+'» (пусто — убрать)',m.tag||'');if(v!==null)act(sb.rpc('hub_set_title',{p_uid:m.uid,p_title:v}))};
  const shown=(list||[]).filter(m=>!q||(m.nick+' '+m.body+' '+Object.values(m.meta||{}).join(' ')).toLowerCase().includes(q.toLowerCase())),pins=shown.filter(m=>m.pinned);
  const Btn=(l,fn,on)=>html`<button type="button" class=${on?'on':''} onClick=${fn}>${l}</button>`;
  return html`<div class="hub"><nav class="hub-rooms" aria-label="Разделы">${ROOMS.map(([k,i,n,d])=>html`<a key=${k} href=${'#/hub/'+k} class=${k===room?'on':''}><i>${i}</i><span><b>${n}</b><small>${d}</small></span></a>`)}</nav>
<section class="hub-main"><header><h1>${R[1]} ${R[2]}</h1><input type="search" placeholder="Поиск: ник, роль, текст" value=${q} onInput=${e=>sq(e.target.value)}/></header>
${pins.length>0&&html`<div class="hub-pins">${pins.map(m=>html`<div key=${m.id}>📌 <b>${m.nick}</b>: ${m.body.slice(0,140)}</div>`)}</div>`}
<div class="hub-list" ref=${box} onScroll=${e=>{const b=e.target;stick.current=b.scrollHeight-b.scrollTop-b.clientHeight<80}}>
${list===null?html`<p class="mu">Загрузка…</p>`:!shown.length?html`<p class="mu">Пока пусто. Напишите первым.</p>`:shown.map(m=>{const mine=uid&&m.uid===uid,rp=m.reply&&list.find(x=>x.id===m.reply);return html`<article key=${m.id} class=${'hub-m '+(mine?'mine ':'')+(m.badge||'')}>
<span class="hub-av" style=${{'--h':hue(m.nick)}}>${m.avatar?html`<img src=${m.avatar} alt=""/>`:(m.nick||'?').slice(0,2).toUpperCase()}</span>
<div class="hub-b"><div class="hub-h"><b style=${{color:'hsl('+hue(m.nick)+' 75% 72%)'}}>${m.nick}</b>${BADGE[m.badge]&&html`<em class=${'bd '+m.badge}>${BADGE[m.badge]}</em>`}${m.tag&&html`<em class="bd tag">${m.tag}</em>`}<time>${when(m.created_at)}${m.edited?' · изменено':''}</time></div>
${rp&&html`<blockquote>${rp.nick}: ${rp.body.slice(0,90)}</blockquote>`}
${Object.values(m.meta||{}).some(Boolean)&&html`<div class="hub-chips">${(FIELDS[m.room]||[]).map(([k,l])=>m.meta[k]&&html`<span key=${k}><small>${l}</small>${m.meta[k]}</span>`)}</div>`}
${ed&&ed.id===m.id?html`<div class="hub-ed"><textarea maxLength="1000" value=${ed.body} onInput=${e=>se({...ed,body:e.target.value})}></textarea>${Btn('Сохранить',save,true)}${Btn('Отмена',()=>se(null))}</div>`:html`<p>${m.body}</p>`}
${uid&&sb&&html`<div class="hub-a">${Btn('❤ '+(m.hub_likes.length||''),()=>like(m),m.hub_likes.some(x=>x.uid===uid))}${Btn('Ответить',()=>sr(m))}${mine&&Btn('Изменить',()=>se({id:m.id,body:m.body}))}${(mine||adm)&&Btn(del===m.id?'Точно удалить?':'Удалить',()=>del===m.id?act(sb.from('hub_msgs').delete().eq('id',m.id)):sd(m.id))}${adm&&Btn(m.pinned?'Открепить':'Закрепить',()=>act(sb.from('hub_msgs').update({pinned:!m.pinned}).eq('id',m.id)))}${adm&&Btn('Приписка',()=>title(m))}</div>`}</div></article>`})}</div>
${err&&html`<p class="hub-err" role="alert">${err}</p>`}
${uid&&sb?html`<div class="hub-send">${reply&&html`<div class="hub-rp">Ответ для <b>${reply.nick}</b> ${Btn('×',()=>sr(null))}</div>`}
${FIELDS[room]&&html`<details class="hub-det" open=${innerWidth>760}><summary>Подробности объявления</summary><div class="hub-f">${FIELDS[room].map(([k,l])=>html`<input key=${k} placeholder=${l} maxLength="60" value=${meta[k]||''} onInput=${e=>sm({...meta,[k]:e.target.value})}/>`)}</div></details>`}
<div class="hub-in"><textarea aria-label="Сообщение" placeholder="Сообщение… (Enter — отправить)" maxLength="1000" value=${text} onInput=${e=>st(e.target.value)} onKeyDown=${e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&innerWidth>700){e.preventDefault();send()}}}></textarea><button type="button" class="btn" disabled=${bz||!text.trim()} onClick=${send}>Отправить</button></div></div>`
:html`<div class="hub-send"><a class="btn" href="#/login">Войдите, чтобы писать</a></div>`}</section></div>`};
