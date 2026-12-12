/* Поддержка для игроков: обращения и чат с администрацией */
import {useState,useEffect,useRef} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {useAuth} from '../lib/auth.js';
import {Box,Empty} from '../components/common.js';
import {MsgList,Composer} from '../components/Chat.js';
import {CATS,catName,fmtTime,usePoll,srvMsg} from '../lib/support.js';

const Stat=({t})=>html`<span class=${'sup-st '+(t.status==='closed'?'cl':t.last_from==='admin'?'ok':'wt')}>${t.status==='closed'?'Закрыто':t.last_from==='admin'?'Есть ответ':'Ждёт ответа'}</span>`;

export const Support=()=>{
  const au=useAuth(),[th,sth]=useState(null),[sel,ss]=useState(null),[msgs,sm]=useState([]),[view,sv]=useState('list'),[nf,snf]=useState({cat:'',subject:'',body:''}),[nerr,sne]=useState(''),[nbz,snb]=useState(false),lock=useRef(false);
  const me=au.user&&au.user.id;
  const loadTh=async()=>{if(!sb||!me)return;const r=await sb.from('support_threads').select('*').eq('uid',me).order('last_msg_at',{ascending:false});if(!r.error)sth(r.data||[]);else if(th===null)sth([])};
  const loadMs=async()=>{if(!sel)return;const r=await sb.from('support_messages').select('*').eq('thread',sel).order('id',{ascending:true});if(!r.error){sm(p=>p.length===(r.data||[]).length&&p.length&&p[p.length-1].id===(r.data[r.data.length-1]||{}).id?p:(r.data||[]))}};
  usePoll(loadTh,6000,[me]);usePoll(loadMs,3500,[sel,me]);
  const cur=(th||[]).find(t=>t.id===sel);
  useEffect(()=>{if(sel){sm([]);loadMs()}},[sel]);
  useEffect(()=>{if(cur&&cur.user_unread){sb.rpc('support_read',{p_thread:cur.id}).then(()=>loadTh())}},[sel,cur&&cur.user_unread]);
  const open=id=>{ss(id);sv('chat')};
  const send=async body=>{const r=await sb.rpc('support_post',{p_thread:sel,p_body:body,p_internal:false});if(r.error)return {error:srvMsg(r.error)};await loadMs();await loadTh();return {}};
  const setSt=async closed=>{const r=await sb.rpc('support_set_status',{p_thread:sel,p_closed:closed});if(!r.error)loadTh()};
  const create=async()=>{
    if(lock.current)return;sne('');
    if(!nf.cat)return sne('Выберите тему обращения');
    if(nf.subject.trim().length<3)return sne('Укажите короткую тему (от 3 символов)');
    if(!nf.body.trim())return sne('Опишите вопрос');
    lock.current=true;snb(true);const r=await sb.rpc('support_start',{p_subject:nf.subject,p_category:nf.cat,p_body:nf.body});lock.current=false;snb(false);
    if(r.error)return sne(srvMsg(r.error));
    snf({cat:'',subject:'',body:''});await loadTh();open(r.data)};
  if(!sb)return html`<div class="ap"><${Box} h="Поддержка"><div class="in"><p>Чат поддержки работает после подключения Supabase (см. README). Сейчас сайт показывает демо-данные.</p></div><//></div>`;
  if(!au.ready)return html`<div class="ap"><${Box}><div class="in mu">Загрузка…</div><//></div>`;
  if(!au.user)return html`<div class="ap"><${Box} h="Поддержка"><div class="in ap-login"><p>Чтобы написать администрации, войдите в аккаунт или зарегистрируйтесь на сайте.</p><a class="btn" href="#/login">Войти / Регистрация</a></div><//></div>`;
  const name=(uid,role)=>role==='admin'?'Администратор':'Вы';
  const list=th||[];
  return html`<div class="sup-pg"><div class="crumb"><a href="#/">Главная</a><i>›</i><span>Поддержка</span></div>
<div class="ap-hd"><h1>Поддержка</h1><p class="mu">Напишите администрации: по заявкам команд, турнирам, аккаунту или ошибкам на сайте. Ответ придёт сюда — на значке чата в шапке появится отметка.</p></div>
<div class=${'sup sup-v-'+view}>
<aside class="sup-l"><button class="btn sup-new" onClick=${()=>{ss(null);sv('new')}}>+ Новое обращение</button>
<div class="sup-lst">${th===null?html`<div class="sup-empty">Загрузка…</div>`:!list.length?html`<div class="sup-empty">Обращений пока нет.<br/>Нажмите «Новое обращение», мы ответим в чате.</div>`:list.map(t=>html`<button key=${t.id} class=${'sup-it'+(sel===t.id?' on':'')+(t.user_unread?' un':'')} onClick=${()=>open(t.id)}>
<span class="sup-r1"><b>${t.subject}</b><small>${fmtTime(t.last_msg_at)}</small></span><span class="sup-r2">${t.last_from==='admin'?'Поддержка: ':'Вы: '}${t.last_body||''}</span><span class="sup-r3"><${Stat} t=${t}/><em>${catName(t.category)}</em>${t.user_unread&&html`<i class="sup-dot" title="Новый ответ"></i>`}</span></button>`)}</div></aside>
<section class="sup-c">
${view==='new'||(!sel&&view!=='list')?html`<div class="sup-nw"><button class="sup-back" onClick=${()=>sv('list')}>← К обращениям</button><h2>Новое обращение</h2>
<label class="ap-f"><span class="ap-l">Тема <i>*</i></span><select value=${nf.cat} onChange=${e=>snf({...nf,cat:e.target.value})}><option value="">— выберите —</option>${CATS.map(([k,l])=>html`<option key=${k} value=${k}>${l}</option>`)}</select></label>
<label class="ap-f"><span class="ap-l">Кратко о вопросе <i>*</i></span><input maxLength="80" value=${nf.subject} onInput=${e=>snf({...nf,subject:e.target.value})} placeholder="Например: не пришёл код при смене пароля"/></label>
<label class="ap-f"><span class="ap-l">Сообщение <i>*</i></span><textarea rows="6" maxLength="2000" value=${nf.body} onInput=${e=>snf({...nf,body:e.target.value})} placeholder="Опишите, что произошло. Укажите название команды или турнира, если вопрос о них."></textarea><small class="ap-h">${nf.body.length} / 2000 · не указывайте пароли и личные данные</small></label>
${nerr&&html`<div class="ap-fail" role="alert">${nerr}</div>`}
<div class="ap-act"><button class="btn" disabled=${nbz} onClick=${create}>${nbz?'Отправка…':'Отправить'}</button></div></div>`
:cur?html`<div class="sup-hd"><button class="sup-back" onClick=${()=>sv('list')}>← Назад</button><div><h2>${cur.subject}</h2><div class="sup-meta"><${Stat} t=${cur}/><em>${catName(cur.category)}</em></div></div>
${cur.status==='closed'?html`<button class="ap-lk" onClick=${()=>setSt(false)}>Открыть снова</button>`:html`<button class="ap-lk" onClick=${()=>setSt(true)}>Вопрос решён — закрыть</button>`}</div>
<${MsgList} msgs=${msgs} meRole="user" name=${name}/>
${cur.status==='closed'&&html`<div class="sup-cl">Обращение закрыто. Новое сообщение откроет его снова.</div>`}
<${Composer} onSend=${send} placeholder="Ваше сообщение администрации…" focusKey=${sel}/>`
:html`<div class="sup-empty big">Выберите обращение слева или создайте новое.</div>`}
</section></div></div>`};
