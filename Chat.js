/* Общие элементы чата поддержки: список сообщений и поле ввода (для игрока и для админки) */
import {useState,useEffect,useRef} from 'react';
import {html} from '../lib/html.js';
import {fmtTime,fmtDay} from '../lib/support.js';

/* meRole: 'user' | 'admin' — чьи сообщения показываются справа. name(uid) -> имя автора */
export const MsgList=({msgs,meRole,name,empty})=>{
  const ref=useRef(),stick=useRef(true),prev=useRef(0);
  const onScroll=()=>{const e=ref.current;if(e)stick.current=e.scrollHeight-e.scrollTop-e.clientHeight<90};
  useEffect(()=>{const e=ref.current;if(!e)return;if(stick.current||prev.current===0)e.scrollTop=e.scrollHeight;prev.current=msgs.length},[msgs.length]);
  useEffect(()=>{prev.current=0;stick.current=true},[msgs.length===0]);
  if(!msgs.length)return html`<div class="sup-ms" ref=${ref}><div class="sup-empty">${empty||'Сообщений пока нет'}</div></div>`;
  let day='';
  return html`<div class="sup-ms" ref=${ref} onScroll=${onScroll} role="log" aria-live="polite">${msgs.map(m=>{
    const d=new Date(m.created_at).toDateString(),sep=d!==day;day=d;const mine=m.role===meRole,adm=m.role==='admin';
    return html`<${Fragment} key=${m.id}>${sep&&html`<div class="sup-day"><span>${fmtDay(m.created_at)}</span></div>`}
<div class=${'sup-m '+(mine?'me':'ot')+(m.internal?' int':'')+(adm?' byadm':'')}><div class="sup-b">
<div class="sup-au">${m.internal?html`<em>Заметка для админов</em>`:null}<b>${name(m.uid,m.role)}</b>${adm&&!m.internal&&meRole==='user'?html`<small>Поддержка</small>`:null}</div>
<div class="sup-tx">${m.body}</div><div class="sup-tm">${fmtTime(m.created_at)}</div></div></div><//>`})}</div>`};
import {Fragment} from 'react';

/* поле ввода: Enter — отправить, Shift+Enter — новая строка; для админа — заметка только для своих и шаблоны ответов */
export const Composer=({onSend,disabled,placeholder,canInternal,templates,onTplSave,onTplDel,max=2000,focusKey})=>{
  const [v,sv]=useState(''),[bz,sb]=useState(false),[it,si]=useState(false),[err,se]=useState(''),[tp,stp]=useState(''),ta=useRef(),lock=useRef(false);
  useEffect(()=>{ta.current&&ta.current.focus()},[focusKey]);
  const fit=()=>{const e=ta.current;if(e){e.style.height='auto';e.style.height=Math.min(180,e.scrollHeight)+'px'}};
  useEffect(fit,[v]);
  const send=async()=>{
    const b=v.trim();if(!b||lock.current||disabled)return;
    lock.current=true;sb(true);se('');
    const r=await onSend(b,it);lock.current=false;sb(false);
    if(r&&r.error){se(r.error);return}
    sv('');si(false);stp('');setTimeout(()=>ta.current&&ta.current.focus(),0)};
  const key=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}};
  const pick=e=>{const id=e.target.value;stp(id);const t=(templates||[]).find(x=>String(x.id)===id);if(t){sv(v?v+(v.endsWith('\n')?'':'\n')+t.body:t.body)}};
  const saveTpl=async()=>{const b=v.trim();if(!b)return;const title=prompt('Название шаблона ответа:',b.slice(0,40));if(title&&title.trim())await onTplSave(title.trim().slice(0,60),b)};
  const cur=(templates||[]).find(x=>String(x.id)===tp);
  return html`<div class=${'sup-cp'+(it?' int':'')}>
${canInternal&&html`<div class="sup-tb"><label class="sup-int"><input type="checkbox" checked=${it} onChange=${e=>si(e.target.checked)}/> Только для админов (заметка)</label>
<span class="sup-tp"><select value=${tp} onChange=${pick} aria-label="Шаблон ответа"><option value="">Шаблон ответа…</option>${(templates||[]).map(t=>html`<option key=${t.id} value=${t.id}>${t.title}</option>`)}</select>
${cur&&html`<button type="button" class="sup-lk d" onClick=${async()=>{if(confirm('Удалить шаблон «'+cur.title+'»?')){await onTplDel(cur.id);stp('')}}}>удалить</button>`}
<button type="button" class="sup-lk" disabled=${!v.trim()} onClick=${saveTpl}>сохранить как шаблон</button></span></div>`}
<div class="sup-row"><textarea ref=${ta} rows="1" maxLength=${max} value=${v} disabled=${disabled} placeholder=${it?'Заметка видна только администраторам…':(placeholder||'Напишите сообщение…')} onInput=${e=>sv(e.target.value)} onKeyDown=${key} aria-label="Сообщение"></textarea>
<button type="button" class="sup-send" disabled=${bz||disabled||!v.trim()} onClick=${send} aria-label="Отправить"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 11.5 21 3l-7.5 18-2.5-7.5z" fill="currentColor"/></svg></button></div>
<div class="sup-ft"><span>${err?html`<b class="sup-er" role="alert">${err}</b>`:'Enter — отправить, Shift+Enter — новая строка'}</span><span>${v.length} / ${max}</span></div></div>`};
