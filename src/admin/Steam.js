/* Админка: Steam ID игроков (для трансляций и контроля честной игры). Эти данные не публикуются на сайте. */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {PL,team} from '../lib/data.js';
import {toSteam64} from '../lib/validate.js';

export const SteamAdmin=({note})=>{
  const [rows,sr]=useState(null),[q,sq]=useState(''),[only,so]=useState('all'),[err,se]=useState(''),[bz,sb2]=useState(0);
  const load=async()=>{const r=await sb.from('player_steam').select('player,steam');if(r.error){se(r.error.message+(/relation|does not exist/i.test(r.error.message)?' — выполните обновлённый supabase/schema.sql':''));sr({});return}se('');const o={};(r.data||[]).forEach(x=>o[x.player]=x.steam);sr(o)};
  useEffect(()=>{load()},[]);
  if(rows===null)return html`<div><h1>Steam ID игроков</h1><p class="hint">Загрузка…</p></div>`;
  const save=async(p,v)=>{
    v=String(v||'').trim();const cur=rows[p.id]||'';
    if(!v){if(!cur)return;sb2(p.id);const r=await sb.from('player_steam').delete().eq('player',p.id);sb2(0);if(r.error)return note('Ошибка: '+r.error.message,1);note('Steam ID удалён');return load()}
    const id=toSteam64(v);if(!id)return note('Неверный формат Steam ID: нужен SteamID64 (17 цифр), STEAM_0:… или ссылка на профиль',1);
    if(id===cur)return;sb2(p.id);const r=await sb.from('player_steam').upsert({player:p.id,steam:id,updated_at:new Date().toISOString()},{onConflict:'player'});sb2(0);
    if(r.error)return note(/duplicate|unique/i.test(r.error.message)?'Этот Steam ID уже привязан к другому игроку':'Ошибка: '+r.error.message,1);note('Steam ID сохранён');load()};
  const list=PL.filter(p=>(only==='all'||(only==='no'?!rows[p.id]:!!rows[p.id]))&&(!q||(p.nick+' '+team(p.team).name).toLowerCase().includes(q.toLowerCase()))).sort((a,b)=>a.nick.localeCompare(b.nick));
  const have=PL.filter(p=>rows[p.id]).length;
  return html`<div><h1>Steam ID игроков</h1><p class="hint">Нужен для игровых трансляций и безопасности честной игры. На сайте не показывается — видят только администраторы. Заполнено: ${have} из ${PL.length}. Формат: SteamID64 (17 цифр), STEAM_0:1:… или ссылка steamcommunity.com/profiles/…</p>
${err&&html`<div class="warn">${err}</div>`}
<div class="tools"><input class="srch" placeholder="Поиск: ник или команда…" value=${q} onInput=${e=>sq(e.target.value)}/><select value=${only} onChange=${e=>so(e.target.value)}><option value="all">Все</option><option value="no">Без Steam ID</option><option value="yes">С Steam ID</option></select></div>
<table><thead><tr><th>Игрок</th><th>Команда</th><th>Steam ID</th><th></th></tr></thead><tbody>${list.map(p=>html`<tr key=${p.id}><td><b>${p.nick}</b></td><td>${team(p.team).name}</td><td><input defaultValue=${rows[p.id]||''} key=${p.id+':'+(rows[p.id]||'')} disabled=${bz===p.id} onBlur=${e=>save(p,e.target.value)} onKeyDown=${e=>{if(e.key==='Enter')e.target.blur()}} placeholder="не указан"/></td><td>${rows[p.id]&&html`<a class="ap-lk" href=${'https://steamcommunity.com/profiles/'+rows[p.id]} target="_blank" rel="noopener noreferrer">профиль Steam</a>`}</td></tr>`)}</tbody></table>${!list.length&&html`<p class="hint">Никого не найдено.</p>`}</div>`};
