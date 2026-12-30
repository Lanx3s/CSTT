/* Обратный отсчёт до матча. Время матчей в админке задаётся по МСК (UTC+3). */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {when} from '../lib/data.js';

export const Countdown=({m,cols})=>{const [now,sn]=useState(Date.now());
  const w=m.st==='up'&&/\d{1,2}:\d{2}/.test(m.tm||'')?when(m):null;
  const at=w?Date.UTC(w.getFullYear(),w.getMonth(),w.getDate(),w.getHours()-3,w.getMinutes()):0;
  useEffect(()=>{if(!at)return;const i=setInterval(()=>sn(Date.now()),1000);return()=>clearInterval(i)},[at]);
  const s=Math.floor((at-now)/1000);if(!at||s<=0)return null;
  const p=n=>String(n).padStart(2,'0'),d=Math.floor(s/86400);
  if(cols)return html`<div class="gl-cd">${[[d,'дней'],[Math.floor(s/3600)%24,'часов'],[Math.floor(s/60)%60,'мин'],[s%60,'сек']].map(([v,l])=>html`<div key=${l}><b>${p(v)}</b><small>${l}</small></div>`)}</div>`;
  return html`<span class="cd" title="До начала матча, время по МСК">${d>0?d+'д ':''}${p(Math.floor(s/3600)%24)}:${p(Math.floor(s/60)%60)}:${p(s%60)}</span>`};
