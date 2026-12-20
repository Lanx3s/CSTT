/* Заявка организатора турнира: форма = все поля страницы турнира -> RPC submit_org_app -> админка «Заявки организаторов».
   После одобрения сервер создаёт турнир и выдаёт права только на него (кабинет #/org). */
import {useState,useEffect,useRef} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {useAuth} from '../lib/auth.js';
import {fetchAll} from '../lib/data.js';
import {Box} from '../components/common.js';
import {Field,srvErr} from '../components/Forms.js';
import {Status} from './TeamApply.js';
import {Fld} from '../admin/Admin.js';
import {ORG_FORM,orgFields} from '../admin/schema.js';

const DRAFT='cstt_orgapp_draft_v1',LIMIT=2;
const newKey=()=>(self.crypto&&crypto.randomUUID?crypto.randomUUID():'k'+Date.now()+Math.random().toString(36).slice(2));
const def={mode:'5x5',reg:1,col:'#d4141c',col2:'#0b0c0f',col3:'#ffffff'};
const REQ=[['n','Название турнира'],['d','Даты'],['organizer','Организатор'],['tn','Количество команд'],['servers','Серверы (добавьте хотя бы один)']];
const rd=()=>{try{return JSON.parse(localStorage.getItem(DRAFT)||'null')}catch(e){return null}};
const wr=v=>{try{v?localStorage.setItem(DRAFT,JSON.stringify(v)):localStorage.removeItem(DRAFT)}catch(e){}};

export const OrgApply=()=>{
  const au=useAuth(),d0=rd(),[x,sx]=useState({...def,...((d0&&d0.x)||{})}),[c,sc]=useState((d0&&d0.c)||{discord:'',tg:'',about:''}),[ok,sok]=useState(false);
  const [D,sD]=useState(null),[mine,sm]=useState(null),[act,sa]=useState(0),[bz,sb2]=useState(false),[err,se]=useState(''),[done,sd]=useState(false),lock=useRef(false),key=useRef(newKey()),top=useRef();
  const set=(k,v)=>sx(o=>({...o,[k]:v})),fields=orgFields();
  useEffect(()=>{fetchAll().then(sD).catch(e=>se('Не удалось загрузить данные сайта: '+e.message))},[]);
  useEffect(()=>{if(!sb||!au.user)return;
    sb.from('org_apps').select('id,status,reason,data,created_at').eq('uid',au.user.id).order('id',{ascending:false}).then(r=>{if(!r.error)sm(r.data||[]);else sm([])});
    sb.from('org_members').select('tour,status,tournaments(s)').eq('uid',au.user.id).eq('status','active').then(r=>{if(!r.error)sa((r.data||[]).filter(m=>!m.tournaments||m.tournaments.s!=='fin').length)})},[au.user&&au.user.id,done]);
  useEffect(()=>{if(!done)wr({x,c})},[x,c,done]);
  const pending=(mine||[]).some(a=>a.status==='pending');
  const miss=()=>{const m=REQ.filter(([k])=>!String(x[k]||'').trim()).map(r=>r[1]);if(!x.col||!x.col2||!x.col3)m.push('3 основных цвета');if(!(c.discord||'').trim()&&!(c.tg||'').trim())m.push('Discord или Telegram для связи');if((c.about||'').trim().length<20)m.push('Опыт проведения турниров (от 20 символов)');return m};
  const send=async()=>{
    if(lock.current)return;se('');
    const m=miss();if(m.length)return se('Заполните: '+m.join('; '));
    if(!ok)return se('Подтвердите согласие с правилами внизу формы');
    const data={};ORG_FORM.forEach(k=>{const v=x[k];if(v!==undefined&&v!==null&&String(v).trim()!=='')data[k]=typeof v==='string'?v.trim():v});
    lock.current=true;sb2(true);
    const r=await sb.rpc('submit_org_app',{p:{key:key.current,agree:ok,contact:{discord:(c.discord||'').trim(),tg:(c.tg||'').trim(),about:(c.about||'').trim()},data}});
    sb2(false);if(r.error){lock.current=false;return se(srvErr(r.error)||r.error.message)}
    wr(null);sd(true);top.current&&top.current.scrollIntoView({behavior:'smooth'})};
  const head=html`<div class="crumb"><a href="#/tournaments">Турниры</a><i>›</i><span>Стать организатором</span></div><div class="ap-hd"><h1>Заявка организатора турнира</h1><p class="mu">Опишите свой турнир так, как он будет выглядеть на сайте. После одобрения администратором турнир появится в списке, а вы получите свой кабинет: матчи, участники, статистика, заявки команд, настройки турнира и предложение новостей. Доступа к остальному сайту у организатора нет.</p></div>`;
  if(!sb)return html`<div class="ap" ref=${top}>${head}<${Box}><div class="in"><p>Подача заявок работает после подключения Supabase.</p></div><//></div>`;
  if(!au.ready)return html`<div class="ap">${head}<${Box}><div class="in mu">Загрузка…</div><//></div>`;
  if(!au.user)return html`<div class="ap">${head}<${Box} h="Нужен аккаунт"><div class="in ap-login"><p>Чтобы подать заявку, войдите в аккаунт или зарегистрируйтесь на сайте.</p><a class="btn" href="#/login">Войти / Регистрация</a></div><//></div>`;
  if(done)return html`<div class="ap" ref=${top}>${head}<${Box} h="Заявка отправлена"><div class="in ap-ok"><i>✓</i><h2>Заявка отправлена</h2><p>Статус: <${Status} s="pending"/> Администратор рассмотрит заявку, при необходимости свяжется с вами по указанным контактам. Статус виден на этой странице.</p><a class="btn gh" href="#/tournaments">К турнирам</a></div><//></div>`;
  const list=html`${mine&&mine.length>0&&html`<${Box} h="Мои заявки организатора"><div class="ap-mine">${mine.map(a=>html`<div class="ap-m" key=${a.id}><div><b>${a.data.n||'Турнир'}</b> <span class="mu">${a.data.d||''} · ${a.data.mode||'5x5'}</span>${a.reason&&html`<small class="apl-ab">Причина: ${a.reason}</small>`}</div><${Status} s=${a.status}/></div>`)}</div><//>`}${au.org&&au.org.length>0&&html`<div class="ap-note in"><a class="btn" href="#/org">Открыть мой кабинет организатора</a></div>`}`;
  if(act>=LIMIT)return html`<div class="ap" ref=${top}>${head}${list}<${Box} h="Лимит турниров"><div class="in"><p>Вы уже ведёте ${act} активных турнира — это максимум одновременно. Новую заявку можно подать после завершения одного из них (завершённые турниры не считаются).</p></div><//></div>`;
  if(pending)return html`<div class="ap" ref=${top}>${head}${list}<${Box}><div class="in"><p>Ваша заявка на рассмотрении. Пока она не обработана, новую подать нельзя.</p></div><//></div>`;
  if(!D)return html`<div class="ap">${head}<${Box}><div class="in mu">${err||'Загрузка формы…'}</div><//></div>`;
  return html`<div class="ap orgf-pg" ref=${top}>${head}${list}
<${Box} h="Контакты (видны только администратору)"><div class="in ap-tr">
<${Field} l="Discord" hint="Ник или ссылка, нужен хотя бы один способ связи"><input maxLength="80" value=${c.discord} onInput=${e=>sc({...c,discord:e.target.value})}/><//>
<${Field} l="Telegram"><input maxLength="80" placeholder="@username" value=${c.tg} onInput=${e=>sc({...c,tg:e.target.value})}/><//>
<${Field} l="Ваш опыт проведения турниров" req hint="Какие турниры проводили, где можно посмотреть (от 20 до 1000 символов)"><textarea rows="4" maxLength="1000" value=${c.about} onInput=${e=>sc({...c,about:e.target.value})}/><//></div><//>
<${Box} h="Данные турнира"><div class="in"><p class="mu" style=${{marginTop:0}}>Это те же поля, что на странице турнира. Обязательные: название, даты, формат, организатор, количество команд, серверы, 3 основных цвета. Остальное можно дополнить позже в кабинете. Черновик сохраняется в браузере.</p>
<div class="adm orgf"><div class="fm">${fields.map((f,i)=>html`<${Fld} key=${f[0]+i} f=${f} row=${x} set=${set} D=${D}/>`)}</div></div></div><//>
<${Box} h="Подтверждение"><div class="in ap-ck"><label><input type="checkbox" checked=${ok} onChange=${e=>sok(e.target.checked)}/> Я буду проводить турнир честно и по заявленному регламенту, отвечаю за вносимые данные и тексты. Администрация сайта вправе скрыть неверную информацию и отозвать права организатора.</label>
${err&&html`<div class="ap-fail" role="alert">${err}</div>`}<div class="ap-act"><button type="button" class="btn" disabled=${bz} onClick=${send}>${bz?'Отправка…':'Отправить заявку'}</button><a class="btn gh" href="#/tournaments">Отмена</a></div></div><//></div>`};
