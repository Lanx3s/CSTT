/* Админка: поддержка — общий чат со всеми игроками. Любой администратор видит все обращения и может ответить в любом, даже если там уже отвечал другой. */
import {useState,useEffect,useRef} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {useAuth} from '../lib/auth.js';
import {MsgList,Composer} from '../components/Chat.js';
import {catName,fmtTime,usePoll,srvMsg,CATS} from '../lib/support.js';

/* новое сообщение пользователю от имени поддержки: создаёт обращение, которое игрок увидит на странице «Поддержка» (на значке чата появится отметка) */
const NewMsg=({prof,th,tpl,me,note,onDone,onCancel,onOpen})=>{
  const [q,sq]=useState(''),[u,su]=useState(null),[sj,ssj]=useState(''),[cat,sc]=useState('other'),[bd,sbd]=useState(''),[bz,sbz]=useState(false),[tp,stp]=useState('');
  const users=Object.values(prof||{}),ql=q.trim().toLowerCase();
  const found=ql?users.filter(x=>x.id!==me&&((x.nick||'').toLowerCase().includes(ql)||String(x.pid||'')===ql||String(x.pid||'').toLowerCase().includes(ql))).slice(0,8):[];
  const open=u?(th||[]).filter(t=>t.uid===u.id&&t.status==='open'):[];
  const pick=e=>{const id=e.target.value;stp(id);const t=(tpl||[]).find(x=>String(x.id)===id);if(t)sbd(bd?bd+(bd.endsWith('\n')?'':'\n')+t.body:t.body)};
  const send=async()=>{
    if(!u)return note('Выберите пользователя',1);
    if(sj.trim().length<3)return note('Тема: от 3 символов',1);
    if(!bd.trim())return note('Напишите сообщение',1);
    sbz(true);const r=await sb.rpc('support_admin_start',{p_uid:u.id,p_subject:sj.trim(),p_category:cat,p_body:bd.trim()});sbz(false);
    if(r.error)return note(srvMsg(r.error)+(/could not find|schema cache/i.test(r.error.message)?'':''),1);
    note('Сообщение отправлено: '+(u.nick||'пользователь')+' увидит его в разделе «Поддержка»');onDone(r.data)};
  return html`<div class="sup-new"><div class="sup-hd"><div><h2>Новое сообщение пользователю</h2><div class="sup-meta"><span class="hint">Придёт от имени поддержки. Пользователь увидит его в разделе «Поддержка», на значке чата появится отметка.</span></div></div><button class="b g" onClick=${onCancel}>Отмена</button></div>
<div class="sup-nf"><label>Кому<div class="sup-us">${u?html`<span class="sup-chip"><b>${u.nick||'—'}</b>${u.pid?html` <small>ID ${u.pid}</small>`:null}<button type="button" onClick=${()=>su(null)} title="Выбрать другого">×</button></span>`:html`<input placeholder="Ник или публичный ID пользователя…" value=${q} onInput=${e=>sq(e.target.value)}/>`}</div></label>
${!u&&found.length>0&&html`<div class="sup-fnd">${found.map(x=>html`<button type="button" key=${x.id} onClick=${()=>{su(x);sq('')}}><b>${x.nick||'—'}</b>${x.pid?html`<small>ID ${x.pid}</small>`:null}${x.banned?html`<em>заблокирован</em>`:null}</button>`)}</div>`}
${!u&&ql&&!found.length&&html`<p class="hint">Никого не найдено. Ищите по нику или по публичному ID из профиля.</p>`}
${open.length>0&&html`<div class="warn">У пользователя уже есть открытые обращения (${open.length}). Можно продолжить диалог там: ${open.slice(0,3).map(t=>html`<button type="button" class="sup-lk" key=${t.id} onClick=${()=>onOpen(t.id)}>«${t.subject}»</button>`)}</div>`}
<label>Тема<input maxLength="80" placeholder="Например: По вашей заявке на регистрацию команды" value=${sj} onInput=${e=>ssj(e.target.value)}/></label>
<label>Категория<select value=${cat} onChange=${e=>sc(e.target.value)}>${CATS.map(([k,l])=>html`<option key=${k} value=${k}>${l}</option>`)}</select></label>
<label>Сообщение<textarea rows="7" maxLength="2000" placeholder="Текст сообщения…" value=${bd} onInput=${e=>sbd(e.target.value)}></textarea></label>
<div class="sup-nb">${(tpl||[]).length>0&&html`<select value=${tp} onChange=${pick} aria-label="Шаблон"><option value="">Вставить шаблон…</option>${tpl.map(t=>html`<option key=${t.id} value=${t.id}>${t.title}</option>`)}</select>`}<span class="hint">${bd.length} / 2000</span><button class="b" disabled=${bz||!u} onClick=${send}>${bz?'Отправка…':'Отправить пользователю'}</button></div></div></div>`};

const FILTERS=[['wait','Ждут ответа'],['mine','Мои'],['open','Открытые'],['closed','Закрытые'],['all','Все']];
export const SupportAdmin=({note})=>{
  const au=useAuth(),me=au.user&&au.user.id;
  const [th,sth]=useState(null),[nick,sn]=useState({}),[admins,sa]=useState([]),[sel,ss]=useState(null),[msgs,sm]=useState([]),[f,sf]=useState('wait'),[q,sq]=useState(''),[tpl,stp]=useState([]),[view,sv]=useState('list'),[err,se]=useState(''),[prof,spf]=useState({}),[nw,snw]=useState(false);
  const loadTh=async()=>{
    const r=await sb.from('support_threads').select('*').order('last_msg_at',{ascending:false}).limit(300);
    if(r.error){se(srvMsg(r.error)+(/relation|does not exist/i.test(r.error.message)?' — выполните обновлённый supabase/schema.sql':''));if(th===null)sth([]);return}
    se('');sth(r.data||[])};
  const loadNick=async()=>{const p=await sb.from('profiles').select('*');if(!p.error){const o={},pf={};(p.data||[]).forEach(x=>{o[x.id]=x.nick;pf[x.id]=x});sn(o);spf(pf)}const a=await sb.from('admins').select('uid');if(!a.error)sa((a.data||[]).map(x=>x.uid))};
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
  const open=id=>{snw(false);ss(id);sv('chat')};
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
<aside class="sup-l"><button type="button" class="b sup-newb" onClick=${()=>{snw(true);sv('chat')}}>✉ Написать пользователю</button><div class="sup-fl">${FILTERS.map(([k,l])=>html`<button key=${k} class=${f===k?'on':''} onClick=${()=>sf(k)}>${l}${cnt[k]>0&&html`<em class=${k==='wait'?'hot':''}>${cnt[k]}</em>`}</button>`)}</div>
<input class="sup-q" placeholder="Поиск: игрок, тема, текст…" value=${q} onInput=${e=>sq(e.target.value)}/>
<div class="sup-lst">${th===null?html`<div class="sup-empty">Загрузка…</div>`:!flt.length?html`<div class="sup-empty">Здесь пусто.</div>`:flt.map(t=>html`<button key=${t.id} class=${'sup-it'+(sel===t.id?' on':'')+(wait(t)?' un':'')} onClick=${()=>open(t.id)}>
<span class="sup-r1"><b>${nm(t.uid)}</b><small>${fmtTime(t.last_msg_at)}</small></span><span class="sup-r1s">${t.subject}</span><span class="sup-r2">${t.last_from==='admin'?'Админ: ':''}${t.last_body||''}</span>
<span class="sup-r3"><span class=${'sup-st '+(t.status==='closed'?'cl':wait(t)?'wt':'ok')}>${t.status==='closed'?'Закрыто':wait(t)?'Ждёт ответа':'Отвечено'}</span><em>${catName(t.category)}</em>${t.assignee&&html`<span class="sup-as">${nm(t.assignee)}</span>`}${wait(t)&&html`<i class="sup-dot"></i>`}</span></button>`)}</div></aside>
<section class="sup-c">${nw?html`<${NewMsg} prof=${prof} th=${th} tpl=${tpl} me=${me} note=${note} onCancel=${()=>{snw(false);sv('list')}} onOpen=${open} onDone=${id=>{snw(false);loadTh();if(id)open(id)}}/>`:cur?html`<div class="sup-hd"><button class="sup-back" onClick=${()=>sv('list')}>← Назад</button>
<div><h2>${cur.subject}</h2><div class="sup-meta"><a href=${'#/user/'+cur.uid} target="_blank" rel="noopener">${nm(cur.uid)}</a><em>${catName(cur.category)}</em><span class=${'sup-st '+(cur.status==='closed'?'cl':wait(cur)?'wt':'ok')}>${cur.status==='closed'?'Закрыто':wait(cur)?'Ждёт ответа':'Отвечено'}</span></div></div>
<div class="sup-ctl"><label>Ответственный<select value=${cur.assignee||''} onChange=${e=>rpc('support_assign',{p_thread:cur.id,p_admin:e.target.value||null},'Ответственный изменён')}><option value="">— никто —</option>${opts.map(u=>html`<option key=${u} value=${u}>${nm(u)}</option>`)}</select></label>
${cur.assignee!==me&&html`<button class="b g" onClick=${()=>rpc('support_assign',{p_thread:cur.id,p_admin:me},'Обращение взято в работу')}>Взять в работу</button>`}
${cur.status==='closed'?html`<button class="b g" onClick=${()=>rpc('support_set_status',{p_thread:cur.id,p_closed:false},'Обращение открыто')}>Открыть снова</button>`:html`<button class="b" onClick=${()=>rpc('support_set_status',{p_thread:cur.id,p_closed:true},'Обращение закрыто')}>Закрыть</button>`}</div></div>
<${MsgList} msgs=${msgs} meRole="admin" name=${name}/>
<${Composer} onSend=${send} canInternal=${true} templates=${tpl} onTplSave=${saveTpl} onTplDel=${delTpl} placeholder="Ответ игроку…" focusKey=${sel}/>`:html`<div class="sup-empty big">Выберите обращение слева.</div>`}</section></div></div>`};
