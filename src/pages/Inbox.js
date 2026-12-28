/* Сообщения от администрации капитанам */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {useAuth,downloadUrl} from '../lib/auth.js';
import {usePoll,fmtTime} from '../lib/support.js';

const useMail=au=>{const [m,sm]=useState([]);const uid=au.user&&au.user.id;
  usePoll(async()=>{if(!sb||!uid)return sm([]);const {data}=await sb.rpc('my_team_mail');sm(data||[])},15000,[uid],false);
  return [m,sm]};

export const MailBell=({au})=>{const [m]=useMail(au);const n=m.filter(x=>!x.seen).length;
  if(!m.length)return null;
  return html`<a class="mail-ic" href="#/inbox" title="Сообщения от администрации">✉${n>0&&html`<b>${n}</b>`}</a>${n>0&&location.hash!=='#/inbox'&&html`<a class="mail-toast" href="#/inbox">✉ Новое от администрации: ${n}</a>`}`};

export const File=({f})=>html`<div>${/\.(png|jpe?g|gif|webp)$/i.test(f.url)&&html`<img src=${f.url} alt=${f.name}/>`}<button type="button" onClick=${()=>downloadUrl(f.url,f.name)}>Скачать ${f.name}</button></div>`;

export const Inbox=()=>{const au=useAuth(),[m]=useMail(au);
  useEffect(()=>{m.filter(x=>!x.seen).forEach(x=>sb.rpc('read_team_mail',{p_id:x.id}).then(()=>{}))},[m]);
  if(!au.user)return html`<div class="bx in">Войдите в аккаунт капитана.</div>`;
  return html`<div><h2>Сообщения от администрации</h2>${!m.length&&html`<p class="mu">Пока ничего нет.</p>`}${m.map(x=>html`<div class="mail" key=${x.id}><b>${x.title}</b> <span class="mu">${fmtTime(x.created_at)}</span><p>${x.body}</p><div class="fs">${(x.files||[]).map(f=>html`<${File} key=${f.url} f=${f}/>`)}</div></div>`)}</div>`};
