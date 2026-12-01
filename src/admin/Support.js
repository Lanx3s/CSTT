/* Админка: поддержка — общий чат со всеми игроками. Любой администратор видит все обращения и может ответить в любом, даже если там уже отвечал другой. */
import {useState,useEffect,useRef} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {useAuth} from '../lib/auth.js';
import {MsgList,Composer} from '../components/Chat.js';
import {catName,fmtTime,usePoll,srvMsg} from '../lib/support.js';

const FILTERS=[['wait','Ждут ответа'],['mine','Мои'],['open','Открытые'],['closed','Закрытые'],['all','Все']];
export const SupportAdmin=({note})=>{
  const au=useAuth(),me=au.user&&au.user.id;
  const [th,sth]=useState(null),[nick,sn]=useState({}),[admins,sa]=useState([]),[sel,ss]=useState(null),[msgs,sm]=useState([]),[f,sf]=useState('wait'),[q,sq]=useState(''),[tpl,stp]=useState([]),[view,sv]=useState('list'),[err,se]=useState('');
  const loadTh=async()=>{
    const r=await sb.from('support_threads').select('*').order('last_msg_at',{ascending:false}).limit(300);
    if(r.error){se(srvMsg(r.error)+(/relation|does not exist/i.test(r.error.message)?' — выполните обновлённый supabase/schema.sql':''));if(th===null)sth([]);return}
    se('');sth(r.data||[])};
  const loadNick=async()=>{const p=await sb.from('profiles').select('id,nick');if(!p.error){const o={};(p.data||[]).forEach(x=>o[x.id]=x.nick);sn(o)}const a=await sb.from('admins').select('uid');if(!a.error)sa((a.data||[]).map(x=>x.uid))};
  const loadTpl=async()=>{const r=await sb.from('support_templates').select('*').order('id',{ascending:true});if(!r.error)stp(r.data||[])};
  const loadMs=async()=>{if(!sel)return;const r=await sb.from('support_messages').select('*').eq('thread',sel).order('id',{ascending:true});if(!r.error)sm(p=>p.length===(r.data||[]).length&&p.length&&p[p.length-1].id===(r.data[r.data.length-1]||{}).id?p:(r.data||[]))};
  usePoll(loadTh,5000,[me]);usePoll(loadNick,60000,[me],false);usePoll(loadMs,3000,[sel]);
  useEffect(()=>{loadTpl()},[]);useEffect(()=>{if(sel){sm([]);loadMs()}},[sel]);
  const nm=uid=>nick[uid]||(uid&&uid===me?'Вы':uid?'ID '+String(uid).slice(0,6):'—');
  const list=(th||[]);
  const wait=t=>t.status==='open'&&t.last_from==='user';
  const cnt={wait:list.filter(wait).length,mine:list.filter(t=>t.assignee===me&&t.status==='open').length,open:list.filter(t=>t.status==='open').length,closed:list.filter(t=>t.status==='closed').length,all:list.length};
  const flt=list.filter(t=>(f==='all'||(f==='wait'?wait(t):f==='mine'?t.assignee===me&&t.status==='open':f==='open'?t.status==='open':t.status==='closed'))&&(!q||(nm(t.uid)+' '+t.subject+' '+(t.last_body||'')).toLowerCase().includes(q.toLowerCase())));
  const cur=list.find(t=>t.id===sel);
  const open=id=>{ss(id);sv('chat')};
  const send=async(body,internal)=>{const r=await sb.rpc('support_post',{p_thread:sel,p_body:body,p_internal:!!internal});if(r.error)return {error:srvMsg(r.error)};await loadMs();await loadTh();return {}};
  const rpc=async(fn,a,ok)=>{const r=await sb.rpc(fn,a);if(r.error)return note(srvMsg(r.error),1);if(ok)note(ok);loadTh()};
  const name=(uid,role)=>role==='admin'?nm(uid):nm(uid);
  const saveTpl=async(title,body)=>{const r=await sb.from('support_templates').insert({title,body,created_by:me});if(r.error)return note('Ошибка: '+r.error.message,1);note('Шаблон сохранён');loadTpl()};
  const delTpl=async id=>{const r=await sb.from('support_templates').delete().eq('id',id);if(r.error)return note('Ошибка: '+r.error.message,1);loadTpl()};
  const opts=[...new Set([...(admins||[]),me,cur&&cur.assignee].filter(Boolean))];
  return html`<div class="sup-ad"><h1>Поддержка</h1>
<p class="hint">Общий ящик обращений игроков. Все администраторы видят все обращения и всю переписку, отвечать можно в любом — даже если уже ответил другой. «Взять в работу» просто показывает остальным, кто занимается вопросом. Заметка «только для админов» не видна игроку.</p>
${err&&html`<div class="warn">${err}</div>`}
<div class=${'sup sup-v-'+view}>
<aside class="sup-l"><div class="sup-fl">${FILTERS.map(([k,l])=>html`<button key=${k} class=${f===k?'on':''} onClick=${()=>sf(k)}>${l}${cnt[k]>0&&html`<em class=${k==='wait'?'hot':''}>${cnt[k]}</em>`}</button>`)}</div>
<input class="sup-q" placeholder="Поиск: игрок, тема, текст…" value=${q} onInput=${e=>sq(e.target.value)}/>
<div class="sup-lst">${th===null?html`<div class="sup-empty">Загрузка…</div>`:!flt.length?html`<div class="sup-empty">Здесь пусто.</div>`:flt.map(t=>html`<button key=${t.id} class=${'sup-it'+(sel===t.id?' on':'')+(wait(t)?' un':'')} onClick=${()=>open(t.id)}>
<span class="sup-r1"><b>${nm(t.uid)}</b><small>${fmtTime(t.last_msg_at)}</small></span><span class="sup-r1s">${t.subject}</span><span class="sup-r2">${t.last_from==='admin'?'Админ: ':''}${t.last_body||''}</span>
<span class="sup-r3"><span class=${'sup-st '+(t.status==='closed'?'cl':wait(t)?'wt':'ok')}>${t.status==='closed'?'Закрыто':wait(t)?'Ждёт ответа':'Отвечено'}</span><em>${catName(t.category)}</em>${t.assignee&&html`<span class="sup-as">${nm(t.assignee)}</span>`}${wait(t)&&html`<i class="sup-dot"></i>`}</span></button>`)}</div></aside>
<section class="sup-c">${cur?html`<div class="sup-hd"><button class="sup-back" onClick=${()=>sv('list')}>← Назад</button>
<div><h2>${cur.subject}</h2><div class="sup-meta"><a href=${'#/user/'+cur.uid} target="_blank" rel="noopener">${nm(cur.uid)}</a><em>${catName(cur.category)}</em><span class=${'sup-st '+(cur.status==='closed'?'cl':wait(cur)?'wt':'ok')}>${cur.status==='closed'?'Закрыто':wait(cur)?'Ждёт ответа':'Отвечено'}</span></div></div>
<div class="sup-ctl"><label>Ответственный<select value=${cur.assignee||''} onChange=${e=>rpc('support_assign',{p_thread:cur.id,p_admin:e.target.value||null},'Ответственный изменён')}><option value="">— никто —</option>${opts.map(u=>html`<option key=${u} value=${u}>${nm(u)}</option>`)}</select></label>
${cur.assignee!==me&&html`<button class="b g" onClick=${()=>rpc('support_assign',{p_thread:cur.id,p_admin:me},'Обращение взято в работу')}>Взять в работу</button>`}
${cur.status==='closed'?html`<button class="b g" onClick=${()=>rpc('support_set_status',{p_thread:cur.id,p_closed:false},'Обращение открыто')}>Открыть снова</button>`:html`<button class="b" onClick=${()=>rpc('support_set_status',{p_thread:cur.id,p_closed:true},'Обращение закрыто')}>Закрыть</button>`}</div></div>
<${MsgList} msgs=${msgs} meRole="admin" name=${name}/>
<${Composer} onSend=${send} canInternal=${true} templates=${tpl} onTplSave=${saveTpl} onTplDel=${delTpl} placeholder="Ответ игроку…" focusKey=${sel}/>`:html`<div class="sup-empty big">Выберите обращение слева.</div>`}</section></div></div>`};
