/* Админка: заявки команд, заявки на турниры, карты для сравнения */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {uploadImage} from '../lib/auth.js';
import {validateApp,ROLES,toPayload} from '../lib/validate.js';
import {ImgLinks} from '../components/Forms.js';
import {Status} from '../pages/TeamApply.js';
import {cmpMaps,mapKey} from '../lib/mapcmp.js';
import {Flag} from '../components/common.js';

const FILTERS=[['pending','На рассмотрении'],['approved','Принятые'],['unapproved','Не принятые'],['rejected','Отклонённые'],['all','Все']];
const inF=(f,r)=>f==='all'||(f==='unapproved'?r.status!=='approved':r.status===f);
const fmt=d=>d?String(d).replace('T',' ').slice(0,16):'—';
const useRows=(table,reloadKey)=>{
  const [s,ss]=useState({rows:null,nick:{},prof:{},err:''}),load=async()=>{
    const [a,p]=await Promise.all([sb.from(table).select('*').order('id',{ascending:false}),sb.from('profiles').select('*')]);
    if(a.error)return ss({rows:[],nick:{},prof:{},err:a.error.message+(/relation|does not exist|schema/i.test(a.error.message)?' — выполните обновлённый supabase/schema.sql':'')});
    const nick={},prof={};(p.data||[]).forEach(x=>{nick[x.id]=x.nick;prof[x.id]=x});ss({rows:a.data,nick,prof,err:''})};
  useEffect(()=>{load()},[reloadKey]);return [s,load]};

const Filter=({cur,on,rows})=>html`<div class="apf">${FILTERS.map(([k,l])=>html`<button type="button" key=${k} class=${'apf-b'+(cur===k?' on':'')} onClick=${()=>on(k)}>${l}<em>${rows.filter(r=>inF(k,r)).length}</em></button>`)}</div>`;

/* ---------- заявки команд ---------- */
const lc=v=>String(v==null?'':v).toLowerCase();
const plOf=a=>Array.isArray(a.players)?a.players:[];
const csvCell=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
const download=(name,text)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
const copy=async txt=>{try{await navigator.clipboard.writeText(txt);return true}catch(e){return false}};
const REASONS=['Логотип не подходит (фон, качество или содержание)','Состав не соответствует требованиям','В анкете недопустимые данные','Дубль уже поданной заявки'];
const whoLine=(prof,uid)=>{const p=prof[uid];return p?(p.nick||'—')+(p.pid?' · ID '+p.pid:''):'—'};

export const TeamApps=({D,reload,note})=>{
  const [s,load]=useRows('team_apps'),[f,sf]=useState('all'),[q,sq]=useState(''),[so,sso]=useState('new'),[open,sopen]=useState(null);
  if(s.rows===null)return html`<div><h1>Заявки команд</h1><p class="hint">Загрузка…</p></div>`;
  if(s.err)return html`<div><h1>Заявки команд</h1><div class="warn">${s.err}</div></div>`;
  const hay=r=>lc([r.name,r.tag,r.cc,r.coach,r.about,whoLine(s.prof,r.uid),...plOf(r).map(p=>[p.nick,p.name,p.steam,p.role].join(' '))].join(' '));
  const sorters={new:(x,y)=>y.id-x.id,old:(x,y)=>x.id-y.id,name:(x,y)=>lc(x.name).localeCompare(lc(y.name)),elo:(x,y)=>(+y.elo||0)-(+x.elo||0)};
  const list=s.rows.filter(r=>inF(f,r)&&(!q||hay(r).includes(lc(q)))).sort(sorters[so]);
  const ids=list.map(r=>r.id),cur=open!=null?s.rows.find(r=>r.id===open):null;
  if(cur)return html`<${AppView} key=${cur.id} a=${cur} nick=${s.nick[cur.uid]} prof=${s.prof} rows=${s.rows} ids=${ids} go=${sopen} back=${()=>{sopen(null);load()}} reload=${reload} load=${load} note=${note} D=${D}/>`;
  const wcount=r=>Object.keys(validateApp({...r,elo:r.elo==null?'':String(r.elo),players:plOf(r).map(p=>({...p,age:p.age==null?'':String(p.age),elo:p.elo==null?'':String(p.elo)}))})).length;
  const csv=()=>{const h=['№','Дата','Статус','Название','Тег','Страна','Тренер','AVG ELO','Основа','Запас','Подал','Игроки','Описание'];
    const st={pending:'На рассмотрении',approved:'Принята',rejected:'Отклонена'};
    download('team-apps-'+new Date().toISOString().slice(0,10)+'.csv',[h,...list.map(r=>[r.id,fmt(r.created_at),st[r.status]||r.status,r.name,r.tag,r.cc,r.coach,r.elo,plOf(r).filter(p=>!p.sub).length,plOf(r).filter(p=>p.sub).length,whoLine(s.prof,r.uid),plOf(r).map(p=>p.nick).join(', '),r.about])].map(l=>l.map(csvCell).join(';')).join('\r\n'))};
  return html`<div><h1>Заявки команд</h1><p class="hint">Заявки со страницы «Регистрация команды». Откройте заявку: там вся анкета, проверка данных перед одобрением, заметки для админов. Одобрение создаёт команду и игроков (основа и запасные), отклонение — с причиной, которую увидит заявитель.</p>
<${Filter} cur=${f} on=${sf} rows=${s.rows}/>
<div class="tools"><input class="srch" placeholder="Поиск: команда, тег, тренер, ник игрока, Steam ID, заявитель…" value=${q} onInput=${e=>sq(e.target.value)}/><select value=${so} onChange=${e=>sso(e.target.value)}><option value="new">Сначала новые</option><option value="old">Сначала старые</option><option value="name">По названию</option><option value="elo">По AVG ELO</option></select><button class="b g" onClick=${load}>Обновить</button><button class="b g" disabled=${!list.length} onClick=${csv}>Скачать CSV</button><span class="hint">Показано ${list.length} из ${s.rows.length}</span></div>
<div class="apl-w2"><table class="apl"><thead><tr><th>№</th><th>Дата</th><th>Команда</th><th>Состав</th><th>Тренер</th><th>ELO</th><th>Подал</th><th>Данные</th><th>Статус</th><th></th></tr></thead><tbody>${list.map(r=>{const P=plOf(r),n=wcount(r);
return html`<tr key=${r.id} class=${'apl-r '+r.status} onDoubleClick=${()=>sopen(r.id)}><td>${r.id}</td><td>${fmt(r.created_at)}</td>
<td class="apl-t"><span class="chk apl-lg">${r.logo&&html`<img src=${r.logo} alt=""/>`}</span><span>${r.edit_team&&html`<em class="apl-ed">изменение</em>`}<b>${r.name}</b> <span class="hint">[${r.tag}]</span> <${Flag} cc=${r.cc}/> <small class="hint">${r.cc}</small>${r.about&&html`<small class="apl-ab">${r.about.length>90?r.about.slice(0,90)+'…':r.about}</small>`}</span></td>
<td><b>${P.filter(p=>!p.sub).length}</b>+${P.filter(p=>p.sub).length}<small class="apl-ab">${P.slice(0,5).map(p=>p.nick).join(', ')}${P.length>5?'…':''}</small></td><td>${r.coach||'—'}</td><td>${r.elo||'—'}</td><td>${whoLine(s.prof,r.uid)}</td>
<td>${n>0?html`<span class="apl-w" title="Замечания к данным">⚠ ${n}</span>`:html`<span class="apl-g">✓</span>`}</td><td><${Status} s=${r.status}/>${r.status==='rejected'&&r.reason&&html`<small class="apl-ab">${r.reason}</small>`}</td><td class="act"><button class="b" onClick=${()=>sopen(r.id)}>Открыть</button></td></tr>`})}</tbody></table></div>${!list.length&&html`<p class="hint">Заявок по этому фильтру нет.</p>`}</div>`};

/* изменение команды: что поменяется на сайте после одобрения */
const teamDiff=(x,D)=>{
  const t=(D.teams||[]).find(z=>z.id===x.edit_team);if(!t)return null;
  const rows=[],same=(a,b)=>String(a==null?'':a).trim()===String(b==null?'':b).trim();
  [['name','Название'],['tag','Тег'],['cc','Страна'],['coach','Тренер'],['elo','AVG ELO'],['col','Основной цвет'],['col2','Доп. цвет'],['about','Описание']].forEach(([k,l])=>{const o=t[k]===0?'':t[k];if(!same(o,x[k])&&!(k==='col'&&!x[k]))rows.push([l,o||'—',x[k]||'—'])});
  if(!same(t.logo,x.logo))rows.push(['Логотип','прежний','новый']);
  const now=(D.players||[]).filter(p=>p.team===t.id),P=plOf(x),find=(list,n)=>list.find(z=>lc(z.nick)===lc(n));
  const added=P.filter(p=>!find(now,p.nick)).map(p=>p.nick),removed=now.filter(p=>!find(P,p.nick)).map(p=>p.nick),changed=[];
  P.forEach(p=>{const o=find(now,p.nick);if(!o)return;const d=[];if(!!+o.sub!==!!p.sub)d.push(p.sub?'в запас':'в основу');if(!same(o.role,p.role))d.push('роль: '+(p.role||'—'));if(!same(o.cc,p.cc))d.push('страна: '+(p.cc||'—'));if(p.photo&&!same(o.photo,p.photo))d.push('новое фото');if(d.length)changed.push(p.nick+' ('+d.join(', ')+')')});
  return {team:t,rows,added,removed,changed}};
const Diff=({d})=>html`<div class="apv-card apv-diff"><h4>Что изменится в команде «${d.team.name}»</h4>
${d.rows.map(([l,o,n])=>html`<div class="apv-df" key=${l}><span>${l}</span><s>${o}</s><b>${n}</b></div>`)}
${d.added.length>0&&html`<div class="apv-df add"><span>Добавляются</span><b>${d.added.join(', ')}</b></div>`}
${d.removed.length>0&&html`<div class="apv-df del"><span>Уходят из состава</span><b>${d.removed.join(', ')}</b></div>`}
${d.changed.length>0&&html`<div class="apv-df"><span>Изменения у игроков</span><b>${d.changed.join('; ')}</b></div>`}
${!d.rows.length&&!d.added.length&&!d.removed.length&&!d.changed.length&&html`<p class="hint">Отличий от того, что уже на сайте, нет.</p>`}</div>`;

/* проверка заявки перед одобрением: ok / warn / bad */
const runChecks=(a,x,rows,D,steam)=>{
  const out=[],add=(l,m)=>out.push([l,m]),P=plOf(x),PL=D.players||[],own=a.edit_team,T=(D.teams||[]).filter(t=>t.id!==own);
  const tn=T.find(t=>lc(t.name)===lc(a.name)),tg=T.find(t=>lc(t.tag)===lc(a.tag));
  tn?add('bad','Команда «'+tn.name+'» уже есть на сайте — одобрить с таким названием нельзя'):add('ok','Название свободно');
  tg?add('bad','Тег ['+tg.tag+'] уже занят командой «'+tg.name+'»'):add('ok','Тег свободен');
  const dup=rows.filter(r=>r.id!==a.id&&r.status==='pending'&&(lc(r.name)===lc(a.name)||lc(r.tag)===lc(a.tag)));
  if(dup.length)add('warn','Есть другие заявки на рассмотрении с таким названием или тегом: №'+dup.map(r=>r.id).join(', №'));
  x.logo?add('ok','Логотип загружен (проверьте глазами: прозрачный фон, без запрещённого контента)'):add('bad','Логотип не загружен');
  const mains=P.filter(p=>!p.sub),subs=P.filter(p=>p.sub);
  mains.length===5?add('ok','Основной состав: 5 игроков'+(subs.length?', запасных: '+subs.length:'')):add('warn','Основной состав: '+mains.length+' из 5');
  const seen={};P.forEach(p=>{const k=lc(p.nick);if(k)seen[k]=(seen[k]||0)+1});Object.entries(seen).filter(z=>z[1]>1).forEach(z=>add('bad','Ник «'+z[0]+'» повторяется в заявке'));
  P.forEach(p=>{const e=PL.find(z=>lc(z.nick)===lc(p.nick));if(!e||(own&&e.team==own))return;const et=e.team!=null?T.find(t=>t.id==e.team):null;
    et?add('bad','Игрок '+p.nick+' уже состоит в команде «'+et.name+'» — одобрение будет отклонено'):add('warn','Игрок '+p.nick+' уже есть на сайте без команды: профиль привяжется к новой команде')});
  const nos=P.filter(p=>!p.steam);if(nos.length)add('warn','Steam ID не указан: '+nos.map(p=>p.nick).join(', '));
  if(steam)P.forEach(p=>{if(!p.steam||!steam[p.steam])return;const e=PL.find(z=>z.id==steam[p.steam]);if(e&&lc(e.nick)!==lc(p.nick))add('bad','Steam ID игрока '+p.nick+' уже закреплён за игроком '+e.nick)});
  const el=mains.filter(p=>p.elo).map(p=>+p.elo);if(el.length===5&&x.elo){const av=Math.round(el.reduce((s2,v)=>s2+v,0)/5);Math.abs(av-(+x.elo))>1?add('warn','AVG ELO в заявке ('+x.elo+') не совпадает со средним по игрокам ('+av+')'):add('ok','AVG ELO совпадает со средним по игрокам ('+av+')')}
  return out};

const AppView=({a,nick,prof,rows,ids,go,back,reload,load,note,D})=>{
  const [ed,se]=useState(false),[x,sx]=useState(a),[busy,sb2]=useState(false),[rej,sr]=useState(false),[why,sw]=useState(''),[mn,smn]=useState(''),[nt,snt]=useState(''),[steam,ssteam]=useState(null);
  useEffect(()=>{sx(a)},[a]);
  useEffect(()=>{sb.from('team_app_notes').select('note').eq('app',a.id).maybeSingle().then(r=>{const v=(r.data&&r.data.note)||'';smn(v);snt(v)})},[a.id]);
  useEffect(()=>{sb.from('player_steam').select('player,steam').then(r=>ssteam(r.error?{}:Object.fromEntries((r.data||[]).map(z=>[z.steam,z.player]))))},[]);
  const pend=a.status==='pending',set=(k,v)=>sx(o=>({...o,[k]:v})),setP=(i,k,v)=>sx(o=>({...o,players:o.players.map((p,j)=>j===i?{...p,[k]:v}:p)}));
  const warn=validateApp({...x,elo:x.elo==null?'':String(x.elo),players:(x.players||[]).map(p=>({...p,age:p.age==null?'':String(p.age),elo:p.elo==null?'':String(p.elo)}))});
  const wc=Object.keys(warn).length,P=x.players||[],checks=runChecks(a,x,rows,D,steam),bad=checks.filter(c=>c[0]==='bad'),wr=checks.filter(c=>c[0]==='warn');
  const pr=prof[a.uid]||{},mine=rows.filter(r=>r.uid===a.uid&&r.id!==a.id);
  const i=ids.indexOf(a.id),prev=i>0?ids[i-1]:null,next=i>=0&&i<ids.length-1?ids[i+1]:null;
  const up=async(k,file,pi)=>{if(!file)return;if(!file.type.startsWith('image/')||file.size>5e6)return note('Нужна картинка до 5 МБ',1);try{const u=await uploadImage(file);pi==null?set(k,u):setP(pi,k,u)}catch(e){note('Ошибка загрузки: '+e.message,1)}};
  const save=async()=>{sb2(true);const o={name:x.name,tag:String(x.tag||'').toUpperCase(),cc:String(x.cc||'EU').toUpperCase(),coach:x.coach||null,logo:x.logo,col:x.col||null,col2:x.col2||null,elo:x.elo===''||x.elo==null?null:+x.elo,about:x.about||null,players:x.players.map(p=>({...p,age:p.age===''||p.age==null?null:+p.age,elo:p.elo===''||p.elo==null?null:+p.elo,name:p.name||null}))};
    const r=await sb.from('team_apps').update(o).eq('id',a.id);sb2(false);if(r.error)return note('Ошибка: '+r.error.message,1);note('Изменения сохранены');se(false);load()};
  const approve=async()=>{
    if(bad.length&&!confirm('Проверка нашла проблемы ('+bad.length+'):\n• '+bad.map(c=>c[1]).join('\n• ')+'\n\nВсё равно попробовать одобрить?'))return;
    if(wc&&!confirm('В заявке есть замечания к данным ('+wc+'). Всё равно одобрить?'))return;
    if(!confirm(a.edit_team?'Применить изменения к команде «'+a.name+'»? Игроки, которых нет в новом составе, станут свободными.':'Одобрить заявку и создать команду «'+a.name+'» с профилями игроков?'))return;
    sb2(true);const r=await sb.rpc('approve_team_app',{p_id:a.id});sb2(false);if(r.error)return note('Ошибка: '+r.error.message,1);await reload();note(a.edit_team?'Изменения применены к команде':'Команда создана и добавлена на сайт (id '+r.data+')');load()};
  const reject=async()=>{if(why.trim().length<3)return note('Укажите причину отклонения',1);sb2(true);const r=await sb.rpc('reject_team_app',{p_id:a.id,p_reason:why});sb2(false);if(r.error)return note('Ошибка: '+r.error.message,1);note('Заявка отклонена');sr(false);load()};
  const reopen=async()=>{if(!confirm('Вернуть заявку на рассмотрение?'))return;sb2(true);const r=await sb.from('team_apps').update({status:'pending',reason:null,reviewed_at:null,reviewed_by:null}).eq('id',a.id);sb2(false);if(r.error)return note('Ошибка: '+r.error.message,1);note('Заявка снова на рассмотрении');load()};
  const del=async()=>{if(!confirm('Удалить заявку №'+a.id+' насовсем? Созданная по ней команда (если была) останется.'))return;sb2(true);const r=await sb.from('team_apps').delete().eq('id',a.id);sb2(false);if(r.error)return note('Ошибка: '+r.error.message,1);note('Заявка удалена');back()};
  const saveNote=async()=>{const v=mn.trim(),r=v?await sb.from('team_app_notes').upsert({app:a.id,note:v,updated_at:new Date().toISOString()}):await sb.from('team_app_notes').delete().eq('app',a.id);if(r.error)return note('Ошибка: '+r.error.message+(/relation|schema|does not exist/i.test(r.error.message)?' — выполните обновлённый supabase/schema.sql':''),1);snt(v);note('Заметка сохранена')};
  const text=()=>['Заявка №'+a.id+' — '+a.name+' ['+a.tag+']','Страна: '+(a.cc||'—'),'Тренер: '+(a.coach||'—'),'AVG ELO: '+(a.elo||'—'),'Подал: '+whoLine(prof,a.uid),'Описание: '+(a.about||'—'),'','Игроки:',...P.map(p=>'- '+p.nick+' ('+(p.sub?'запас':'основа')+', '+(p.role||'—')+', '+(p.cc||'—')+(p.name?', '+p.name:'')+(p.age?', '+p.age+' л.':'')+(p.elo?', ELO '+p.elo:'')+(p.steam?', Steam '+p.steam:'')+')')].join('\n');
  const I=(k,l,ty='text',w)=>html`<label class=${w||''}>${l}<input type=${ty} value=${x[k]==null?'':x[k]} disabled=${!ed} onInput=${e=>set(k,e.target.value)}/></label>`;
  const D1=(l,v)=>html`<div class="apv-kv"><span>${l}</span><b>${v==null||v===''?'—':v}</b></div>`;
  const sw2=c=>c?html`<i class="apv-sw" style=${{background:c}}></i>${c}`:'—';
  const ico={ok:'✓',warn:'!',bad:'✕'};
  return html`<div class="ad-app"><div class="tools"><button class="b g" onClick=${back}>← К списку</button><h1>${a.edit_team?'Изменение команды':'Заявка'} №${a.id}: ${a.name}</h1><${Status} s=${a.status}/>
<span class="apv-nav"><button class="b g" disabled=${prev==null} onClick=${()=>go(prev)} title="Предыдущая в списке">←</button><span class="hint">${i>=0?(i+1)+' / '+ids.length:'—'}</span><button class="b g" disabled=${next==null} onClick=${()=>go(next)} title="Следующая в списке">→</button></span></div>
<p class="hint">Подана ${fmt(a.created_at)}${a.reviewed_at&&html` · обработана ${fmt(a.reviewed_at)}${a.reviewed_by&&prof[a.reviewed_by]?' ('+prof[a.reviewed_by].nick+')':''}`}${a.team_id&&html` · <a href=${'#/team/'+a.team_id}>профиль команды →</a>`}</p>
${a.status==='rejected'&&a.reason&&html`<div class="warn">Причина отклонения: ${a.reason}</div>`}
${wc>0&&html`<div class="warn">Замечания к данным (${wc}): ${Object.entries(warn).slice(0,6).map(([k,m])=>k+' — '+m).join('; ')}${wc>6?'…':''}</div>`}
<div class="apv-grid"><div class="apv-main">
${a.edit_team&&pend&&(()=>{const d=teamDiff(x,D);return d?html`<${Diff} d=${d}/>`:html`<div class="warn">Команда, которую просят изменить, не найдена — возможно, её удалили.</div>`})()}
<div class="apv-card"><h4>Команда</h4>${!ed?html`<div class="apv-team"><div class="chk apv-logo">${x.logo?html`<img src=${x.logo} alt="logo"/>`:html`<span class="mu">нет логотипа</span>`}</div>
<div class="apv-kvs">${D1('Название',html`${x.name} <span class="hint">[${x.tag}]</span>`)}${D1('Страна',html`<${Flag} cc=${x.cc}/> ${x.cc}`)}${D1('Тренер',x.coach)}${D1('AVG ELO',x.elo)}${D1('Основной цвет',sw2(x.col))}${D1('Доп. цвет',sw2(x.col2))}</div></div>
<div class="apv-ab"><span>Описание команды</span><p>${x.about||'— не заполнено —'}</p></div><div class="apv-lg"><${ImgLinks} url=${x.logo} name=${a.tag+'-logo'}/></div>`
:html`<div class="ad-top"><div class="ad-logo">${x.logo?html`<img src=${x.logo} alt="logo"/>`:html`<span class="mu">нет логотипа</span>`}<${ImgLinks} url=${x.logo} name=${a.tag+'-logo'}/><label class="b g">Заменить<input type="file" accept="image/*" hidden onChange=${e=>up('logo',e.target.files[0])}/></label></div>
<div class="fm">${I('name','Название')}${I('tag','Сокращение')}${I('cc','Страна (код)')}${I('coach','Тренер')}${I('elo','AVG ELO','number')}${I('col','Основной цвет')}${I('col2','Доп. цвет')}<label class="wide">Описание<textarea rows="5" value=${x.about||''} onInput=${e=>set('about',e.target.value)}></textarea></label></div></div>`}</div>
<h3 class="ad-h">Игроки (${P.filter(p=>!p.sub).length} основа, ${P.filter(p=>p.sub).length} запас)</h3>
${!ed?html`<div class="apv-pls">${P.map((p,k)=>html`<div class=${'apv-p'+(p.sub?' sub':'')} key=${k}><div class="chk apv-ph">${p.photo?html`<img src=${p.photo} alt=""/>`:html`<span>${(p.nick||'?').slice(0,2).toUpperCase()}</span>`}</div>
<div class="apv-pi"><div class="apv-pn"><b>${p.nick}</b><em class=${'apv-bd'+(p.sub?' s':'')}>${p.sub?'Запас':'Основа'}</em></div><small>${p.role||'роль не указана'} · <${Flag} cc=${p.cc}/> ${p.cc||'—'}</small><small>${[p.name,p.age&&p.age+' л.',p.elo&&'ELO '+p.elo].filter(Boolean).join(' · ')||'—'}</small>
<small class="apv-st">${p.steam?html`<code>${p.steam}</code> <a class="ap-lk" href=${'https://steamcommunity.com/profiles/'+p.steam} target="_blank" rel="noopener noreferrer">Steam ↗</a>`:html`<i class="mu">Steam ID не указан</i>`}</small>${p.photo&&html`<${ImgLinks} url=${p.photo} name=${p.nick+'-photo'}/>`}</div></div>`)}${!P.length&&html`<p class="hint">Игроков в заявке нет.</p>`}</div>`
:html`<table class="ad-pl"><thead><tr><th>Фото</th><th>Ник</th><th>Роль</th><th>Страна</th><th>Имя</th><th>Возраст</th><th>ELO</th><th>Steam ID</th><th>Состав</th></tr></thead><tbody>${P.map((p,k)=>html`<tr key=${k}><td class="ad-ph">${p.photo?html`<img src=${p.photo} alt=""/>`:'—'}<${ImgLinks} url=${p.photo} name=${p.nick+'-photo'}/><label class="b g">Заменить<input type="file" accept="image/*" hidden onChange=${e=>up('photo',e.target.files[0],k)}/></label></td>
<td><input value=${p.nick||''} onInput=${e=>setP(k,'nick',e.target.value)}/></td><td><select value=${p.role||''} onChange=${e=>setP(k,'role',e.target.value)}>${[...new Set([p.role,...ROLES])].filter(Boolean).map(r=>html`<option key=${r}>${r}</option>`)}</select></td><td><input class="sm" value=${p.cc||''} onInput=${e=>setP(k,'cc',e.target.value.toUpperCase())}/></td><td><input value=${p.name||''} onInput=${e=>setP(k,'name',e.target.value)}/></td><td><input class="sm" type="number" value=${p.age==null?'':p.age} onInput=${e=>setP(k,'age',e.target.value)}/></td><td><input class="sm" type="number" value=${p.elo==null?'':p.elo} onInput=${e=>setP(k,'elo',e.target.value)}/></td><td class="ad-st"><input value=${p.steam||''} onInput=${e=>setP(k,'steam',e.target.value.trim())} placeholder="7656119…"/></td><td>${p.sub?'Запасной':'Основа'}</td></tr>`)}</tbody></table>`}
</div>
<aside class="apv-side">
<div class="apv-card"><h4>Заявитель</h4>${D1('Аккаунт',html`${pr.nick||nick||'—'}${pr.pid?html` <span class="hint">ID ${pr.pid}</span>`:null}`)}${D1('На сайте с',fmt(pr.created_at))}${pr.banned?html`<div class="warn">Аккаунт заблокирован</div>`:null}${pr.pid||pr.nick?html`<p><a class="ap-lk" href=${'#/user/'+(pr.pid||pr.nick)}>Профиль пользователя →</a></p>`:null}
${mine.length>0&&html`<div class="apv-oth"><span>Другие заявки этого пользователя</span>${mine.map(r=>html`<button class="apv-o" key=${r.id} onClick=${()=>go(r.id)}>№${r.id} ${r.name} <${Status} s=${r.status}/></button>`)}</div>`}</div>
<div class="apv-card"><h4>Проверка перед одобрением ${bad.length?html`<em class="apv-n bad">${bad.length}</em>`:wr.length?html`<em class="apv-n warn">${wr.length}</em>`:html`<em class="apv-n ok">✓</em>`}</h4><ul class="apv-ck">${checks.map(([l,m],k)=>html`<li key=${k} class=${l}><i>${ico[l]}</i>${m}</li>`)}${steam===null&&html`<li class="warn"><i>…</i>Проверка Steam ID на дубли…</li>`}</ul></div>
<div class="apv-card"><h4>Заметка для админов</h4><textarea rows="3" placeholder="Видна только администраторам: что проверили, что уточнить у заявителя…" value=${mn} onInput=${e=>smn(e.target.value)}></textarea><div class="sv0"><button class="b g" disabled=${mn.trim()===nt.trim()} onClick=${saveNote}>Сохранить заметку</button><button class="b g" onClick=${async()=>note(await copy(text())?'Данные заявки скопированы':'Не удалось скопировать',0)}>Копировать данные</button></div></div>
</aside></div>
${pend?html`<div class="sv">${!ed?html`<button class="b g" onClick=${()=>se(true)}>Редактировать данные</button>`:html`<button class="b" disabled=${busy} onClick=${save}>Сохранить изменения</button><button class="b g" onClick=${()=>{sx(a);se(false)}}>Отмена</button>`}
${!ed&&html`<button class="b ad-ok" disabled=${busy} onClick=${approve}>${a.edit_team?'Применить изменения':'Одобрить и создать команду'}</button><button class="b d" disabled=${busy} onClick=${()=>sr(!rej)}>Отклонить…</button>`}${!ed&&html`<button class="b g" disabled=${busy} onClick=${del}>Удалить</button>`}</div>
${rej&&html`<div class="ad-rej"><label>Причина отклонения (увидит заявитель)<textarea rows="2" value=${why} onInput=${e=>sw(e.target.value)} placeholder="Например: логотип содержит запрещённый контент"></textarea></label><div class="apv-rs">${REASONS.map(r=>html`<button type="button" class="ch" key=${r} onClick=${()=>sw(r)}>${r}</button>`)}</div><button class="b d" disabled=${busy} onClick=${reject}>Отклонить заявку</button></div>`}`
:html`<div class="sv">${a.status==='rejected'&&html`<button class="b g" disabled=${busy} onClick=${reopen}>Вернуть на рассмотрение</button>`}<button class="b g" disabled=${busy} onClick=${del}>Удалить заявку</button></div>`}</div>`};

/* ---------- заявки на турниры ---------- */
export const TourRegs=({D,reload,note,org})=>{
  const [s,load]=useRows('tour_regs'),[f,sf]=useState('all'),[tr,st]=useState(''),[q,sq]=useState(''),[bz,sb2]=useState(0),[rej,sr]=useState(null),[why,sw]=useState('');
  if(s.rows===null)return html`<div><h1>Заявки на турниры</h1><p class="hint">Загрузка…</p></div>`;
  if(s.err)return html`<div><h1>Заявки на турниры</h1><div class="warn">${s.err}</div></div>`;
  const T=id=>D.teams.find(x=>x.id===id),O=id=>D.tournaments.find(x=>x.id===id),roster=id=>(D.players||[]).filter(p=>p.team===id);
  const list=s.rows.filter(r=>{if(!inF(f,r)||(tr&&String(r.tour)!==tr))return false;if(!q)return true;const t=T(r.team),o=O(r.tour);return lc([t&&t.name,t&&t.tag,t&&t.coach,o&&o.n,whoLine(s.prof,r.uid),...roster(r.team).map(p=>p.nick)].join(' ')).includes(lc(q))});
  const ok=async r=>{sb2(r.id);const e=await sb.rpc('review_tour_reg',{p_id:r.id,p_ok:true,p_reason:null});sb2(0);if(e.error)return note('Ошибка: '+e.error.message,1);await reload();note('Заявка одобрена, команда добавлена в участники турнира');load()};
  const no=async r=>{if(why.trim().length<3)return note('Укажите причину отклонения',1);sb2(r.id);const e=await sb.rpc('review_tour_reg',{p_id:r.id,p_ok:false,p_reason:why});sb2(0);if(e.error)return note('Ошибка: '+e.error.message,1);note('Заявка отклонена');sr(null);sw('');load()};
  const del=async r=>{if(!confirm('Удалить заявку из списка?'))return;const e=await sb.from('tour_regs').delete().eq('id',r.id);if(e.error)return note('Ошибка: '+e.error.message,1);load()};
  const reopen=async r=>{if(!confirm('Вернуть заявку на рассмотрение?'))return;const e=await sb.from('tour_regs').update({status:'pending',reason:null,reviewed_at:null,reviewed_by:null}).eq('id',r.id);if(e.error)return note('Ошибка: '+e.error.message,1);load()};
  return html`<div><h1>Заявки на турниры</h1><p class="hint">Команды, подавшие заявку на участие со страницы турнира. После одобрения команда автоматически появляется в «Участниках турнира» (там же задаются посев и группа).</p>
<${Filter} cur=${f} on=${sf} rows=${s.rows}/><div class="tools"><input class="srch" placeholder="Поиск: команда, тренер, игрок, турнир, заявитель…" value=${q} onInput=${e=>sq(e.target.value)}/><select value=${tr} onChange=${e=>st(e.target.value)}><option value="">Все турниры</option>${D.tournaments.map(o=>html`<option key=${o.id} value=${o.id}>${o.n}</option>`)}</select><button class="b g" onClick=${load}>Обновить</button><span class="hint">Показано ${list.length} из ${s.rows.length}</span></div>
<div class="apl-w2"><table class="apl"><thead><tr><th>№</th><th>Дата</th><th>Турнир</th><th>Команда</th><th>Состав</th><th>Подал</th><th>Статус</th><th></th></tr></thead><tbody>${list.map(r=>{const t=T(r.team),o=O(r.tour),pl=t?roster(t.id):[];return html`<tr key=${r.id} class=${'apl-r '+r.status}><td>${r.id}</td><td>${fmt(r.created_at)}</td><td>${o?o.n:'#'+r.tour}</td>
<td class="apl-t"><span class="chk apl-lg">${t&&t.logo&&html`<img src=${t.logo} alt=""/>`}</span><span><b>${t?t.name:'#'+r.team}</b>${t&&html` <span class="hint">[${t.tag}]</span> <${Flag} cc=${t.cc}/>`}<small class="apl-ab">${t&&t.coach?'Тренер: '+t.coach+' · ':''}${t&&t.elo?'ELO '+t.elo:''}</small></span></td>
<td><b>${pl.filter(p=>!+p.sub).length}</b>+${pl.filter(p=>+p.sub).length}<small class="apl-ab">${pl.slice(0,6).map(p=>p.nick).join(', ')}</small></td><td>${whoLine(s.prof,r.uid)}</td><td><${Status} s=${r.status}/>${r.reason&&html`<small class="apl-ab">${r.reason}</small>`}</td>
<td class="act">${r.status==='pending'?(rej===r.id?html`<span class="ad-inl"><input placeholder="Причина" value=${why} onInput=${e=>sw(e.target.value)}/><button class="b d" disabled=${bz===r.id} onClick=${()=>no(r)}>Отклонить</button><button class="b g" onClick=${()=>sr(null)}>×</button></span>`:html`<button class="b ad-ok" disabled=${bz===r.id} onClick=${()=>ok(r)}>Одобрить</button><button class="b d" onClick=${()=>{sr(r.id);sw('')}}>Отклонить…</button>`):html`${r.status==='rejected'&&html`${!org&&html`<button class="b g" onClick=${()=>reopen(r)}>Вернуть</button>`}`}${!org&&html`<button class="b g" onClick=${()=>del(r)}>Удалить</button>`}`}</td></tr>`})}</tbody></table></div>${!list.length&&html`<p class="hint">Заявок по этому фильтру нет.</p>`}</div>`};

/* ---------- карты для сравнения команд (единый список) ---------- */
export const MapCmp=({D,reload,note})=>{
  const [bz,sbz]=useState(false),[nn,sn]=useState('');
  const rows=cmpMaps(D.maps.map(m=>({id:m.id,name:m.name,img:m.img,col:m.col,active:m.active!==0&&m.active!=='0',cmp:m.cmp!==0&&m.cmp!=='0',ord:+m.ord||0})),true);
  const noCol=D.maps.length&&D.maps.every(m=>!('cmp' in m)&&!('ord' in m));
  const run=async fn=>{sbz(true);try{await fn();await reload()}catch(e){note('Ошибка: '+e.message+(/column/i.test(e.message)?' — выполните обновлённый supabase/schema.sql':''),1)}sbz(false)};
  const upd=(id,p)=>run(async()=>{const r=await sb.from('maps').update(p).eq('id',id);if(r.error)throw r.error});
  const move=(i,d)=>{const j=i+d;if(j<0||j>=rows.length)return;const a=rows.slice();[a[i],a[j]]=[a[j],a[i]];run(async()=>{for(let k=0;k<a.length;k++){const r=await sb.from('maps').update({ord:k+1}).eq('id',a[k].id);if(r.error)throw r.error}})};
  const add=()=>{const n=nn.trim();if(!/^[A-Za-z0-9 _-]{2,24}$/.test(n))return note('Название карты: латиница, цифры, пробел (2–24)',1);if(rows.some(m=>mapKey(m.name)===mapKey(n)))return note('Такая карта уже есть',1);run(async()=>{const r=await sb.from('maps').insert({name:n,active:1,cmp:1,ord:rows.length+1});if(r.error)throw r.error;sn('');note('Карта добавлена')})};
  const del=m=>{if(!confirm('Удалить карту «'+m.name+'» из общего списка? Прошлые матчи не изменятся.'))return;run(async()=>{const r=await sb.from('maps').delete().eq('id',m.id);if(r.error)throw r.error})};
  const shown=rows.filter(m=>m.cmp&&m.active);
  return html`<div><h1>Карты для сравнения</h1><p class="hint">Единый список карт. Включённые карты («В сравнении») показываются в блоке «Map stats» на странице любого матча в том порядке, который задан здесь. Изменения применяются сразу ко всем матчам, настраивать каждый матч не нужно. Картинки карт — во вкладке «Карты (картинки)».</p>
${noCol&&html`<div class="warn">В базе нет колонок cmp/ord. Выполните обновлённый supabase/schema.sql (SQL Editor), затем обновите страницу.</div>`}
<table class="ad-maps"><thead><tr><th>Порядок</th><th>Карта</th><th>В мап-пуле</th><th>В сравнении</th><th></th></tr></thead><tbody>${rows.map((m,i)=>html`<tr key=${m.id} class=${m.cmp&&m.active?'':'off'}><td class="act"><button class="b g" disabled=${bz||i===0} onClick=${()=>move(i,-1)} title="Выше">↑</button><button class="b g" disabled=${bz||i===rows.length-1} onClick=${()=>move(i,1)} title="Ниже">↓</button> <span class="mu">${i+1}</span></td>
<td><input defaultValue=${m.name} onBlur=${e=>{const v=e.target.value.trim();if(v&&v!==m.name)upd(m.id,{name:v})}}/></td>
<td><label class="ad-sw"><input type="checkbox" checked=${m.active} disabled=${bz} onChange=${e=>upd(m.id,{active:e.target.checked?1:0})}/><i></i></label></td>
<td><label class="ad-sw"><input type="checkbox" checked=${m.cmp} disabled=${bz} onChange=${e=>upd(m.id,{cmp:e.target.checked?1:0})}/><i></i></label></td>
<td class="act"><button class="b d" disabled=${bz} onClick=${()=>del(m)}>Удалить</button></td></tr>`)}</tbody></table>
<div class="tools"><input placeholder="Новая карта (например Dust2)" value=${nn} onInput=${e=>sn(e.target.value)} onKeyDown=${e=>{if(e.key==='Enter')add()}}/><button class="b" disabled=${bz} onClick=${add}>+ Добавить в общий список</button></div>
<p class="hint">Сейчас на страницах матчей показываются (${shown.length}): ${shown.map(m=>m.name).join(' → ')||'—'}</p></div>`};
