/* Поддержка: общие функции для чата игрока и админки */
import {useState,useEffect,useRef} from 'react';
import {sb} from './supabase.js';
export const CATS=[['team','Заявка команды'],['tour','Турниры и регистрация'],['account','Аккаунт и вход'],['bug','Ошибка на сайте'],['other','Другое']];
export const catName=k=>(CATS.find(c=>c[0]===k)||[0,'Другое'])[1];
/* время: сегодня — чч:мм, иначе дата */
export const fmtTime=d=>{if(!d)return '';const x=new Date(d),n=new Date(),p=v=>String(v).padStart(2,'0');return x.toDateString()===n.toDateString()?p(x.getHours())+':'+p(x.getMinutes()):p(x.getDate())+'.'+p(x.getMonth()+1)+' '+p(x.getHours())+':'+p(x.getMinutes())};
export const fmtDay=d=>{const x=new Date(d),n=new Date(),y=new Date(Date.now()-864e5);return x.toDateString()===n.toDateString()?'Сегодня':x.toDateString()===y.toDateString()?'Вчера':x.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})};
/* опрос: пока вкладка видна — каждые ms; плюс мгновенное обновление через Realtime, если оно включено */
export const usePoll=(fn,ms,deps,rt=true)=>{
  const f=useRef(fn);f.current=fn;
  useEffect(()=>{
    let stop=false,id,ch=null;
    const tick=async()=>{if(stop)return;if(!document.hidden){try{await f.current()}catch(e){}}id=setTimeout(tick,ms)};
    tick();
    if(rt&&sb&&sb.channel){try{ch=sb.channel('sup-'+Math.random().toString(36).slice(2)).on('postgres_changes',{event:'*',schema:'public',table:'support_messages'},()=>{try{f.current()}catch(e){}}).on('postgres_changes',{event:'*',schema:'public',table:'support_threads'},()=>{try{f.current()}catch(e){}}).subscribe()}catch(e){ch=null}}
    const vis=()=>{if(!document.hidden)try{f.current()}catch(e){}};document.addEventListener('visibilitychange',vis);
    return()=>{stop=true;clearTimeout(id);document.removeEventListener('visibilitychange',vis);if(ch&&sb.removeChannel)try{sb.removeChannel(ch)}catch(e){}};
  },deps)};
/* число непрочитанного: игроку — ответы поддержки, админу — обращения, ждущие ответа */
export const useSupportBadge=au=>{
  const [n,sn]=useState(0);
  usePoll(async()=>{
    if(!sb||!au||!au.user){sn(0);return}
    if(au.admin){const r=await sb.from('support_threads').select('id').eq('status','open').eq('last_from','user');sn(r.error?0:(r.data||[]).length)}
    else{const r=await sb.from('support_threads').select('id').eq('uid',au.user.id).eq('user_unread',true);sn(r.error?0:(r.data||[]).length)}
  },30000,[au&&au.user&&au.user.id,au&&au.admin]);
  return n};
export const srvMsg=e=>{const m=(e&&e.message)||String(e||'');return /could not find the function|schema cache|does not exist|PGRST20/i.test(m)?'Поддержка ещё не включена на сервере. Администратору: выполните обновлённый supabase/schema.sql.':m};
