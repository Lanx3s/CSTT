/* Админка: все сообщения форума и кто их написал.
   Ник/ID/почта/даты берутся через серверную функцию admin_user_cards (она проверяет, что вызывающий — администратор). */
import {useState,useEffect,useCallback,useMemo} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';

const fmt=s=>{try{return new Date(s).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}};
const STEP=300;

export const ForumAdmin=({note})=>{
  const [lim,sl]=useState(STEP),[items,si]=useState(null),[cards,sc]=useState({}),[err,se]=useState(''),[warn,sw]=useState(''),[q,sq]=useState(''),[kind,sk]=useState(''),[who,swho]=useState(null),[bz,sb2]=useState(false);

  const load=useCallback(async()=>{
    sb2(true);se('');sw('');
    const [t,p]=await Promise.all([
      sb.from('forum_topics').select('id,uid,nick,title,body,cat,created_at,pin,locked').order('id',{ascending:false}).limit(lim),
      sb.from('forum_posts').select('id,topic,uid,nick,body,created_at,parent').order('id',{ascending:false}).limit(lim)]);
    if(t.error||p.error){sb2(false);se((t.error||p.error).message);si([]);return}
    const tt=new Map((t.data||[]).map(x=>[x.id,x]));
    /* для ответов нужен заголовок темы, даже если сама тема старше выборки */
    const need=[...new Set((p.data||[]).map(x=>x.topic).filter(id=>!tt.has(id)))];
    if(need.length){const r=await sb.from('forum_topics').select('id,title').in('id',need.slice(0,200));(r.data||[]).forEach(x=>tt.set(x.id,x))}
    const list=[
      ...(t.data||[]).map(x=>({key:'t'+x.id,kind:'topic',id:x.id,topic:x.id,title:x.title,body:x.body,uid:x.uid,nick:x.nick,at:x.created_at,flags:[x.pin?'закреплена':'',x.locked?'закрыта':''].filter(Boolean)})),
      ...(p.data||[]).map(x=>({key:'p'+x.id,kind:'post',id:x.id,topic:x.topic,title:(tt.get(x.topic)||{}).title||'(тема удалена)',body:x.body,uid:x.uid,nick:x.nick,at:x.created_at,flags:[x.parent?'ответ на сообщение':'']  .filter(Boolean)}))
    ].sort((a,b)=>new Date(b.at)-new Date(a.at));
    si(list);
    const uids=[...new Set(list.map(x=>x.uid).filter(Boolean))],out={};
    for(let i=0;i<uids.length;i+=150){
      const r=await sb.rpc('admin_user_cards',{p_uids:uids.slice(i,i+150)});
      if(r.error){sw(/function|admin_user_cards|schema/i.test(r.error.message)?'Нет функции admin_user_cards: выполните обновлённый supabase/schema.sql (блок v7.3) — тогда будут видны почта и ID авторов.':r.error.message);break}
      (r.data||[]).forEach(c=>{out[c.user_id]=c})}
    sc(out);sb2(false)},[lim]);
  useEffect(()=>{load()},[load]);

  const shown=useMemo(()=>{
    const s=q.trim().toLowerCase();
    return (items||[]).filter(x=>{
      if(kind&&x.kind!==kind)return false;
      if(who&&x.uid!==who)return false;
      if(!s)return true;
      const c=cards[x.uid]||{};
      return [x.body,x.title,x.nick,c.nick,c.email,c.pid&&String(c.pid)].some(v=>v&&String(v).toLowerCase().includes(s))})},[items,cards,q,kind,who]);

  const del=async x=>{
    if(!confirm(x.kind==='topic'?'Удалить тему целиком вместе со всеми ответами?':'Удалить это сообщение?'))return;
    const r=x.kind==='topic'?await sb.from('forum_topics').delete().eq('id',x.id):await sb.from('forum_posts').delete().eq('id',x.id);
    if(r.error)return note('Ошибка: '+r.error.message,1);note('Удалено');load()};

  const wc=who&&cards[who];
  const Who=({x})=>{const c=cards[x.uid];
    if(!x.uid)return html`<div class="fm-who"><b>${x.nick||'—'}</b><small>аккаунт удалён</small></div>`;
    return html`<div class="fm-who"><b title="Показать только сообщения этого автора" onClick=${()=>swho(x.uid)}>${(c&&c.nick)||x.nick||'—'}</b>
${c?html`<small>ID ${c.pid||'—'} · ${c.email||'почта скрыта'}</small>`:html`<small>${warn?'данные автора недоступны':'загрузка…'}</small>`}
${c&&x.nick&&c.nick&&x.nick!==c.nick&&html`<small>писал(а) под ником «${x.nick}»</small>`}</div>`};

  return html`<div class="fmod"><h1>Форум: все сообщения и авторы</h1>
<p class="hint">Здесь видны все темы и ответы с реальным автором: актуальный ник, публичный ID и почта аккаунта. Клик по нику — только сообщения этого человека. Почту видят только администраторы.</p>
${warn&&html`<div class="warn">${warn}</div>`}${err&&html`<div class="warn">Ошибка: ${err}</div>`}
<div class="tools"><input class="srch" placeholder="Поиск: текст, ник, ID, почта…" value=${q} onInput=${e=>sq(e.target.value)}/>
<select value=${kind} onChange=${e=>sk(e.target.value)}><option value="">Темы и ответы</option><option value="topic">Только темы</option><option value="post">Только ответы</option></select>
<button class="b g" disabled=${bz} onClick=${load}>${bz?'Обновление…':'Обновить'}</button><span class="hint">Показано: ${shown.length}${items?' из '+items.length:''}</span></div>
${who&&html`<div class="uc"><h3>${wc?(wc.nick||'без ника'):'Автор'}</h3>${wc?html`<dl><dt>Публичный ID</dt><dd>${wc.pid||'—'}</dd><dt>Почта</dt><dd>${wc.email||'—'}</dd><dt>Системный ID</dt><dd>${who}</dd><dt>Регистрация</dt><dd>${fmt(wc.created_at)}</dd><dt>Последний вход</dt><dd>${wc.last_sign_in_at?fmt(wc.last_sign_in_at):'—'}</dd><dt>Тем / ответов</dt><dd>${wc.topics} / ${wc.posts}</dd></dl>`:html`<p class="hint">Данные недоступны.</p>`}
<div class="tools" style=${{marginTop:10,marginBottom:0}}>${wc&&wc.pid&&html`<a class="b g" href=${'#/user/'+wc.pid} target="_blank" rel="noopener noreferrer">Профиль на сайте</a>`}<button class="b g" onClick=${()=>swho(null)}>Показать всех</button></div></div>`}
${items==null?html`<p class="hint">Загрузка…</p>`:html`<div class="fm-list">${shown.map(x=>html`<div class=${'fm-it'+(x.kind==='topic'?' tp':'')} key=${x.key}><${Who} x=${x}/>
<div><div class="fm-meta"><span class=${'fm-tag'+(x.kind==='topic'?' t':'')}>${x.kind==='topic'?'тема':'ответ'}</span><span>${fmt(x.at)}</span><a href=${'#/forum/'+x.topic} target="_blank" rel="noopener noreferrer">${x.kind==='topic'?'открыть':'«'+(x.title||'').slice(0,60)+'»'}</a>${x.flags.map(f=>html`<span class="fm-tag" key=${f}>${f}</span>`)}</div>${x.kind==='topic'&&html`<div><b>${x.title}</b></div>`}<div class="fm-tx">${x.body}</div></div>
<button class="b d" onClick=${()=>del(x)}>Удалить</button></div>`)}${!shown.length&&html`<p class="hint">Ничего не найдено.</p>`}</div>
${items.length>=lim&&html`<div class="tools" style=${{marginTop:12}}><button class="b g" onClick=${()=>sl(lim+STEP)}>Загрузить ещё</button></div>`}`}</div>`};
