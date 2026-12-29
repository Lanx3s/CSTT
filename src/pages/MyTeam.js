/* Моя команда: видит только капитан. Любые правки уходят на проверку администратору. */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {useAuth} from '../lib/auth.js';
import {ROLES} from '../lib/validate.js';

/* a: undefined — ещё грузим, null — одобренной команды нет */
export const useMyTeam=au=>{const [a,sa]=useState(undefined),uid=au.user&&au.user.id;
  useEffect(()=>{if(!sb||!uid)return sa(null);sa(undefined);sb.from('team_apps').select('*').eq('uid',uid).order('id',{ascending:false}).then(r=>{const l=r.data||[],ok=l.find(x=>x.status==='approved'&&x.team_id!=null);sa(ok||null)})},[uid]);
  return a};

/* картинка с компьютера -> уменьшенный PNG (прозрачность сохраняется) */
const shrink=file=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const k=Math.min(1,500/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(i.src);ok(c.toDataURL('image/png'))};i.onerror=()=>no();i.src=URL.createObjectURL(file)});
const Pic=({v,set,l})=>html`<label class="my-pic">${v?html`<img src=${v} alt=""/>`:html`<i>+</i>`}<span>${l}</span><input type="file" accept="image/*" hidden onChange=${e=>{const f=e.target.files[0];f&&shrink(f).then(set).catch(()=>alert('Не удалось открыть картинку'))}}/></label>`;
const F=({l,v,set,...p})=>html`<label class="my-f"><span>${l}</span><input ...${p} value=${v??''} onInput=${e=>set(e.target.value)}/></label>`;

export const MyTeam=()=>{const au=useAuth(),a=useMyTeam(au),[d,sd]=useState(null),[last,sl]=useState(null),[msg,sm]=useState(''),[bz,sb_]=useState(false);
  useEffect(()=>{if(!a)return;(async()=>{const id=a.team_id;
    const [t,p,q]=await Promise.all([sb.from('teams').select('*').eq('id',id).single(),sb.from('players').select('*').eq('team',id).order('id'),sb.from('team_edits').select('status,reason').eq('team',id).order('id',{ascending:false}).limit(1)]);
    if(t.error||p.error)return sm('Не удалось загрузить команду');
    const T=t.data,c=a.contact||{},old=n=>(a.players||[]).find(x=>(x.nick||'').toLowerCase()===(n||'').toLowerCase())||{};
    sl((q.data||[])[0]||null);
    sd({name:T.name||'',tag:T.tag||'',cc:T.cc||'',logo:T.logo||'',col:T.col||'',col2:T.col2||'',coach:T.coach||'',about:T.about||'',tg:c.tg||'',ds:c.discord||'',comment:'',
      players:p.data.map(x=>{const o=old(x.nick);return {id:x.id,nick:x.nick||'',name:x.name||'',cc:x.cc||'',age:x.age??'',elo:x.elo??'',role:x.role||'',sub:!!x.sub,photo:x.photo||'',discord:o.discord||'',steam:o.steam||''}})})})()},[a&&a.id]);
  if(!au.ready||(au.user&&a===undefined))return html`<p class="mu">Загрузка…</p>`;
  if(!au.user||!a)return html`<div class="my"><h1>Моя команда</h1><section class="my-empty">
<div class="my-lead"><h2>У вас пока нет команды</h2><p>Зарегистрируйте состав, чтобы участвовать в турнирах и управлять командой на этой странице.</p>
<div class="my-act"><a class="btn" href="#/apply">Зарегистрировать команду</a>${!au.user&&html`<a class="my-login" href="#/login">Уже есть команда? Войти</a>`}</div></div>
<ol>${[['Заполните заявку','Название, тег, логотип, состав и контакты капитана.'],['Дождитесь проверки','Администратор посмотрит заявку и одобрит её.'],['Управляйте командой','Меняйте состав, ники, логотип и другие данные прямо здесь.']].map(([h,p],i)=>html`<li key=${i}><i>${i+1}</i><h3>${h}</h3><p>${p}</p></li>`)}</ol></section></div>`;
  if(!d)return html`<p class="mu">${msg||'Загрузка…'}</p>`;
  const set=k=>v=>sd(x=>({...x,[k]:v})),setP=(i,k)=>v=>sd(x=>({...x,players:x.players.map((p,j)=>j===i?{...p,[k]:v}:p)})),wait=last&&last.status==='pending';
  const send=async()=>{sb_(true);sm('');const r=await sb.rpc('submit_team_edit',{p_team:a.team_id,p:d});sb_(false);if(r.error)return sm(r.error.message);sl({status:'pending'});sm('Отправлено на проверку администратору')};
  return html`<div class="my"><h1>Моя команда</h1>
${wait&&html`<div class="my-note">Изменения на проверке. Новые можно отправить после решения администратора.</div>`}
${last&&last.status==='rejected'&&html`<div class="my-note">Прошлый запрос отклонён: ${last.reason||'без причины'}</div>`}
<section><h3>Команда</h3><div class="my-g"><${Pic} v=${d.logo} set=${set('logo')} l="Логотип"/><${F} l="Название" v=${d.name} set=${set('name')} maxLength="32"/><${F} l="Тег" v=${d.tag} set=${set('tag')} maxLength="5"/><${F} l="Страна (код)" v=${d.cc} set=${set('cc')} maxLength="2"/><${F} l="Тренер" v=${d.coach} set=${set('coach')}/><${F} l="Основной цвет" v=${d.col} set=${set('col')} placeholder="#d4141c"/><${F} l="Доп. цвет" v=${d.col2} set=${set('col2')}/></div>
<label class="my-f"><span>Описание</span><textarea rows="3" maxLength="600" value=${d.about} onInput=${e=>set('about')(e.target.value)}></textarea></label></section>
<section><h3>Связь с капитаном</h3><div class="my-g"><${F} l="Telegram" v=${d.tg} set=${set('tg')}/><${F} l="Discord" v=${d.ds} set=${set('ds')}/></div></section>
<section><h3>Состав</h3>${d.players.map((p,i)=>html`<div class="my-p" key=${p.id||'n'+i}><div class="my-g"><${Pic} v=${p.photo} set=${setP(i,'photo')} l="Фото"/><${F} l="Ник" v=${p.nick} set=${setP(i,'nick')} maxLength="20"/><${F} l="Имя" v=${p.name} set=${setP(i,'name')}/><${F} l="Страна" v=${p.cc} set=${setP(i,'cc')} maxLength="2"/><${F} l="Возраст" v=${p.age} set=${setP(i,'age')} type="number"/><${F} l="ELO" v=${p.elo} set=${setP(i,'elo')} type="number"/><${F} l="Discord" v=${p.discord} set=${setP(i,'discord')}/><${F} l="Steam ID" v=${p.steam} set=${setP(i,'steam')}/>
<label class="my-f"><span>Роль</span><select value=${p.role} onChange=${e=>setP(i,'role')(e.target.value)}><option value="">—</option>${[...new Set([...ROLES,p.role].filter(Boolean))].map(r=>html`<option key=${r}>${r}</option>`)}</select></label></div>
<label><input type="checkbox" checked=${p.sub} onChange=${e=>setP(i,'sub')(e.target.checked)}/> Запасной</label> <button type="button" onClick=${()=>set('players')(d.players.filter((_,j)=>j!==i))}>Убрать игрока</button></div>`)}
<button type="button" disabled=${d.players.length>=15} onClick=${()=>set('players')([...d.players,{nick:'',name:'',cc:'',age:'',elo:'',role:'',sub:true,photo:'',discord:'',steam:''}])}>+ Добавить игрока</button></section>
<${F} l="Комментарий для администратора" v=${d.comment} set=${set('comment')}/>
${msg&&html`<p role="status">${msg}</p>`}<button type="button" class="btn" disabled=${bz||wait} onClick=${send}>${bz?'Отправка…':'Отправить на проверку'}</button></div>`};
