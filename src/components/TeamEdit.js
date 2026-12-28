/* Изменение состава: капитан отправляет запрос, админ подтверждает */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {ROLES} from '../lib/validate.js';

export const TeamEdit=({team})=>{
  const [d,sd]=useState(null),[msg,sm]=useState(''),[bz,sb_]=useState(false);
  const open=async()=>{if(d)return sd(null);sm('');
    const [t,p,q]=await Promise.all([sb.from('teams').select('coach,about').eq('id',team).single(),sb.from('players').select('id,nick,role,sub').eq('team',team).order('id'),sb.from('team_edits').select('status,reason').eq('team',team).order('id',{ascending:false}).limit(1)]);
    if(t.error||p.error||q.error)return sm('Не удалось загрузить состав. Проверьте, выполнен ли новый schema.sql');
    const l=q.data[0];if(l)sm(l.status==='pending'?'Запрос уже на рассмотрении':l.status==='rejected'?'Прошлый запрос отклонён: '+(l.reason||''):'Прошлый запрос одобрен');
    sd({coach:t.data.coach||'',about:t.data.about||'',comment:'',players:p.data.map(x=>({...x,role:x.role||'',sub:!!x.sub}))})};
  const set=(k,v)=>sd(x=>({...x,[k]:v})),setP=(i,k,v)=>sd(x=>({...x,players:x.players.map((p,j)=>j===i?{...p,[k]:v}:p)}));
  const send=async()=>{sb_(true);const r=await sb.rpc('submit_team_edit',{p_team:team,p:d});sb_(false);if(r.error)return sm(r.error.message);sd(null);sm('Отправлено на подтверждение администратору')};
  return html`<div class="te"><button type="button" class="b g" onClick=${open}>${d?'Закрыть':'Изменить состав'}</button>${msg&&html`<p class="mu" role="status">${msg}</p>`}
${d&&html`<div class="te-f">${d.players.map((p,i)=>html`<div class="te-r" key=${i}><input aria-label="Ник" placeholder="Ник" maxLength="20" value=${p.nick} onInput=${e=>setP(i,'nick',e.target.value)}/><select aria-label="Роль" value=${p.role} onChange=${e=>setP(i,'role',e.target.value)}><option value="">Роль</option>${ROLES.map(r=>html`<option key=${r}>${r}</option>`)}</select><label><input type="checkbox" checked=${p.sub} onChange=${e=>setP(i,'sub',e.target.checked)}/> Запасной</label><button type="button" class="b d" onClick=${()=>set('players',d.players.filter((_,j)=>j!==i))}>Убрать</button></div>`)}
<button type="button" class="b g" onClick=${()=>set('players',[...d.players,{nick:'',role:'',sub:false}])}>Добавить игрока</button>
<input placeholder="Тренер" value=${d.coach} onInput=${e=>set('coach',e.target.value)}/><textarea rows="3" maxLength="600" placeholder="Описание команды" value=${d.about} onInput=${e=>set('about',e.target.value)}></textarea><input placeholder="Что изменилось (для администратора)" maxLength="300" value=${d.comment} onInput=${e=>set('comment',e.target.value)}/>
<button type="button" class="btn" disabled=${bz} onClick=${send}>Отправить на подтверждение</button></div>`}</div>`};

export const TeamEdits=({reload,note})=>{
  const [l,sl]=useState([]);
  const load=async()=>{if(!sb)return;const r=await sb.from('team_edits').select('*,teams(name)').eq('status','pending').order('id');if(r.error)return note('Ошибка: '+r.error.message+' — выполните новый supabase/schema.sql',1);sl(r.data)};
  useEffect(()=>{load()},[]);
  const act=async(id,ok)=>{const why=ok?null:prompt('Причина отклонения');if(!ok&&why===null)return;const r=await sb.rpc('review_team_edit',{p_id:id,p_ok:ok,p_reason:why});if(r.error)return note('Ошибка: '+r.error.message,1);await reload();note(ok?'Состав обновлён':'Отклонено');load()};
  return html`<div><h1>Изменения составов</h1>${!l.length&&html`<p class="hint">Новых запросов нет.</p>`}${l.map(x=>html`<div class="gen" key=${x.id}><h4>${x.teams&&x.teams.name}</h4><p>${x.data.comment}</p>${x.data.name!==undefined&&html`<div>${x.data.logo&&html`<img src=${x.data.logo} alt="" width="64"/>`}<p>${[['Название',x.data.name],['Тег',x.data.tag],['Страна',x.data.cc],['Цвета',[x.data.col,x.data.col2].join(' ')],['Тренер',x.data.coach],['Описание',x.data.about],['Telegram',x.data.tg],['Discord',x.data.ds]].map(([k,v])=>html`<span key=${k} style=${{display:'block'}}>${k}: ${v||'—'}</span>`)}</p>${x.data.players.map((p,j)=>html`<p key=${j}>${p.photo&&html`<img src=${p.photo} alt="" width="40"/>`} ${[p.nick,p.name,p.cc,p.age,p.elo,p.role,p.discord,p.steam,p.sub?'запас':'основа'].filter(v=>v!==''&&v!=null).join(' · ')}</p>`)}</div>`}<ul>${x.data.players.map((p,i)=>html`<li key=${i}>${p.nick} · ${p.role||'без роли'}${p.sub?' · запасной':''}${p.id?'':' (новый)'}</li>`)}</ul><p>Тренер: ${x.data.coach||'—'}</p><p>${x.data.about}</p><button class="b ad-ok" onClick=${()=>act(x.id,true)}>Одобрить</button> <button class="b d" onClick=${()=>act(x.id,false)}>Отклонить</button></div>`)}</div>`};
