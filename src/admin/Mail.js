/* Админка: отправка сообщений и файлов капитанам */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {uploadImage} from '../lib/auth.js';
import {File} from '../pages/Inbox.js';

export const MailAdmin=({D,note})=>{
  const [team,st]=useState(''),[title,sn]=useState(''),[body,sbd]=useState(''),[files,sf]=useState([]),[list,sl]=useState([]),[busy,sbz]=useState(false),[err,se]=useState('');
  const teams=(D&&D.teams)||[],name=id=>id==null?'Все капитаны':(teams.find(t=>t.id===id)||{}).name||('#'+id);
  const load=async()=>{const {data,error}=await sb.from('team_mail').select('*,team_mail_reads(uid)').order('id',{ascending:false});if(error)se(error.message);else sl(data)};
  useEffect(()=>{sb&&load()},[]);
  if(!sb)return html`<p>Нужен Supabase.</p>`;
  const pick=async e=>{const inp=e.target;sbz(true);se('');try{for(const f of inp.files){const url=await uploadImage(f);sf(a=>[...a,{url,name:f.name}])}}catch(x){se(x.message)}inp.value='';sbz(false)};
  const send=async()=>{if(!title.trim())return se('Напишите заголовок');sbz(true);
    const {error}=await sb.from('team_mail').insert({team:team?+team:null,title,body,files});sbz(false);
    if(error)return se(error.message);sn('');sbd('');sf([]);se('');note&&note('Отправлено');load()};
  const del=async id=>{await sb.from('team_mail').delete().eq('id',id);load()};
  return html`<div><div class="mform">
<select value=${team} onChange=${e=>st(e.target.value)}><option value="">Все капитаны</option>${teams.map(t=>html`<option key=${t.id} value=${t.id}>${t.name}</option>`)}</select>
<input placeholder="Заголовок" value=${title} onInput=${e=>sn(e.target.value)}/>
<textarea rows="5" placeholder="Текст" value=${body} onInput=${e=>sbd(e.target.value)}></textarea>
<label>Картинки, аватарки, файлы <input type="file" multiple onChange=${pick}/></label>
<div>${files.map(f=>html`<button type="button" key=${f.url} onClick=${()=>sf(a=>a.filter(x=>x!==f))}>✕ ${f.name}</button>`)}</div>
${err&&html`<p style=${{color:'var(--rd)'}}>${err}</p>`}
<button type="button" disabled=${busy} onClick=${send}>${busy?'Подождите…':'Отправить'}</button></div>
${list.map(x=>html`<div class="mail" key=${x.id}><b>${x.title}</b> · ${name(x.team)} · прочитали: ${x.team_mail_reads.length}<p>${x.body}</p><div class="fs">${(x.files||[]).map(f=>html`<${File} key=${f.url} f=${f}/>`)}</div><button type="button" onClick=${()=>del(x.id)}>Удалить</button></div>`)}</div>`};
