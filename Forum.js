/* Админ: лента всех сообщений форума (темы и ответы) с автором, поиск по автору/тексту, удаление */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {withProfiles,userHref} from '../lib/users.js';
import {MS,NEWS,team} from '../lib/data.js';

/* где оставлен комментарий: матч / новость */
const where=c=>{
  if(c.kind==='match'){const m=MS.find(x=>x.id==c.ref);const nm=m?[m.a,m.b].map(k=>{const t=k!=null?team(k):null;return t&&(t.tag||t.name)||'TBD'}).join(' — '):'';return {href:'#/match/'+c.ref,title:'Матч #'+c.ref+(nm?' · '+nm:'')}}
  if(c.kind==='news'){const n=NEWS.find(x=>x.id==c.ref),ti=n&&(typeof n.ti==='string'?n.ti:n.ti&&(n.ti.ru||n.ti.en));return {href:'#/news/'+c.ref,title:'Новость #'+c.ref+(ti?' · '+ti:'')}}
  return {href:'#/',title:c.kind+' #'+c.ref}};
const fmt=s=>{try{return new Date(s).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}};

export const ForumAdmin=({note})=>{
  const [T,sT]=useState(null),[P,sP]=useState(null),[C,sC]=useState(null),[err,se]=useState(''),[q,sq]=useState(''),[kind,sk]=useState('all'),[lim,sl]=useState(50),[open,so]=useState({}),[bz,sb2]=useState(false);
  const load=async()=>{
    const [a,b,c]=await Promise.all([sb.from('forum_topics').select('*').order('created_at',{ascending:false}).limit(1000),sb.from('forum_posts').select('*').order('created_at',{ascending:false}).limit(3000),sb.from('comments').select('*').order('created_at',{ascending:false}).limit(3000)]);
    const e=a.error||b.error||c.error;if(e){se(e.message);sT([]);sP([]);sC([]);return}
    se('');sT(await withProfiles(a.data||[]));sP(await withProfiles(b.data||[]));sC(await withProfiles(c.data||[]))};
  useEffect(()=>{load()},[]);
  if(err)return html`<div><h1>Форум</h1><p class="hint">${/relation|forum_/i.test(err)?'Таблиц форума нет — выполните supabase/schema.sql в Supabase → SQL Editor.':'Ошибка: '+err}</p><button class="b" onClick=${load}>Повторить</button></div>`;
  if(T==null||P==null||C==null)return html`<div><h1>Форум</h1><p class="hint">Загрузка…</p></div>`;
  const tt=new Map(T.map(x=>[x.id,x]));
  const feed=[...T.map(x=>({k:'t',id:x.id,topic:x.id,title:x.title,body:x.body,uid:x.uid,nick:x.nick,pid:x.pid,at:x.created_at,cat:x.cat,ed:x.edited_at})),
    ...P.map(x=>({k:'p',id:x.id,topic:x.topic,title:(tt.get(x.topic)||{}).title||'(тема удалена)',body:x.body,uid:x.uid,nick:x.nick,pid:x.pid,at:x.created_at,ed:x.edited_at})),
    ...C.map(x=>{const w=where(x);return {k:'c',id:x.id,href:w.href,title:w.title,body:x.body,uid:x.uid,nick:x.nick,pid:x.pid,at:x.created_at,ed:x.edited_at}})]
    .sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  const s=q.trim().toLowerCase(),
    hit=x=>!s||[x.nick,x.pid,x.uid,x.title,x.body].some(v=>String(v==null?'':v).toLowerCase().includes(s)),
    list=feed.filter(x=>(kind==='all'||x.k===kind)&&hit(x)),shown=list.slice(0,lim);
  const del=async x=>{
    const n=x.k==='t'?P.filter(p=>p.topic===x.id).length:0;
    if(!confirm(x.k==='t'?'Удалить тему «'+x.title+'»'+(n?' и все её ответы ('+n+')':'')+'? Это нельзя отменить.':'Удалить это сообщение? Это нельзя отменить.'))return;
    sb2(true);const {error}=await sb.from(x.k==='t'?'forum_topics':x.k==='p'?'forum_posts':'comments').delete().eq('id',x.id);sb2(false);
    if(error)return note('Ошибка: '+error.message,1);await load();note('Удалено')};
  return html`<div><h1>Форум</h1><p class="hint">Все сообщения сайта по времени: темы и ответы форума, комментарии под матчами и новостями (личные обращения в поддержку — во вкладке «Поддержка»). У каждого сообщения видны ник, публичный ID и ссылка на профиль автора. Нажмите на ник автора — в поиск подставится его ID, и останутся только его сообщения.</p>
<div class="tools"><input class="srch" placeholder="Поиск: ник, ID, текст, тема…" value=${q} onChange=${e=>{sq(e.target.value);sl(50)}}/>
<select value=${kind} onChange=${e=>{sk(e.target.value);sl(50)}}><option value="all">Темы и ответы</option><option value="t">Только темы</option><option value="p">Только ответы</option><option value="c">Только комментарии (матчи, новости)</option></select>
<button class="b g" onClick=${load}>Обновить</button><span class="hint">Найдено: ${list.length} · тем: ${T.length} · ответов: ${P.length} · комментариев: ${C.length}</span></div>
<table class="fa-t"><thead><tr><th>Тип</th><th>Автор</th><th>Сообщение</th><th>Дата</th><th></th></tr></thead><tbody>${shown.map(x=>{const h=userHref(x),long=(x.body||'').length>220,ex=!!open[x.k+x.id];
  return html`<tr key=${x.k+x.id}><td><span class=${'fa-k '+x.k}>${x.k==='t'?'Тема':x.k==='p'?'Ответ':'Комментарий'}</span></td>
<td class="fa-au"><button type="button" class="lnk" title="Показать все сообщения этого автора" onClick=${()=>{sq(String(x.pid||x.nick||''));sl(50)}}><b>${x.nick||'—'}</b></button><small>ID ${x.pid||'—'}</small>${h&&html`<a href=${h} target="_blank" rel="noopener">профиль ↗</a>`}${!h&&x.uid&&html`<small title=${x.uid}>${String(x.uid).slice(0,8)}…</small>`}</td>
<td class="fa-m"><a class="fa-th" href=${x.href||('#/forum/'+x.topic)} target="_blank" rel="noopener">${x.title}</a><div class=${'fa-b'+(ex?' ex':'')}>${x.body}</div>${long&&html`<button type="button" class="lnk" onClick=${()=>so(o=>({...o,[x.k+x.id]:!ex}))}>${ex?'Свернуть':'Показать полностью'}</button>`}</td>
<td class="fa-d">${fmt(x.at)}${x.ed&&html`<small title=${fmt(x.ed)}>изменено</small>`}</td><td class="act"><button class="b d" disabled=${bz} onClick=${()=>del(x)}>Удалить</button></td></tr>`})}</tbody></table>
${!list.length&&html`<p class="hint">Ничего не найдено.</p>`}${list.length>lim&&html`<div class="tools"><button class="b g" onClick=${()=>sl(lim+50)}>Показать ещё 50</button></div>`}</div>`};
