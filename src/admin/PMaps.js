/* Админка: статистика игроков по картам. Итог матча, страница матча и профили игроков считаются из неё автоматически. */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {MS,PL,PM,team,tour} from '../lib/data.js';
import {mapRating,roundsOf} from '../lib/agg.js';

const FIELDS=[['k','K'],['d','D'],['a','A'],['adr','ADR'],['kast','KAST %'],['hs','HS %']];
const num=v=>v===''||v==null||isNaN(+v)?null:+v;
const label=m=>{const R=tour(m.tour);return team(m.a).tag+' vs '+team(m.b).tag+' · '+(m.d||'—')+(R?' · '+R.n:'')};

/* ---------- распознавание таблицы по скриншоту (ИИ) ---------- */
const nz=s=>String(s||'').toLowerCase().replace(/[^a-z0-9а-яё]/g,'');
const lev=(a,b)=>{const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];}for(let j=1;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length]};
/* сопоставление ников со скриншота с игроками матча: сначала точные совпадения, затем похожие (1–2 символа разницы) */
const assign=(rows,roster)=>{
  const taken=new Set(),out=rows.map(()=>null);
  rows.forEach((r,i)=>{for(const key of [r.match,r.nick].filter(Boolean).map(nz)){const e=roster.find(p=>!taken.has(p.id)&&nz(p.nick)===key);if(e){out[i]=e.id;taken.add(e.id);break}}});
  rows.forEach((r,i)=>{if(out[i]!=null)return;const n=nz(r.nick);let best=null,bd=99;roster.forEach(p=>{if(taken.has(p.id))return;const q=nz(p.nick),d=lev(q,n);if(d<bd){bd=d;best=p}});
    if(best&&bd<=Math.max(1,Math.floor(Math.max(n.length,nz(best.nick).length)*.3))){out[i]=best.id;taken.add(best.id)}});
  return out};
const toJpeg=file=>new Promise((res,rej)=>{const url=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const k=Math.min(1,2400/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',.93))};
  im.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('Не удалось открыть картинку'))};im.src=url});
const fnError=async e=>{let m=(e&&e.message)||String(e||'');try{if(e&&e.context&&e.context.json){const j=await e.context.json();if(j&&j.error)m=j.error}}catch(x){}
  return /not found|404|Failed to send|NetworkError|Failed to fetch/i.test(m)&&!/Gemini|Anthropic|модель/.test(m)?'Функция распознавания не подключена на сервере. Разверните scoreboard-ocr (supabase/functions/scoreboard-ocr/README.md).':m};
const COLS=[['k','K'],['d','D'],['a','A'],['adr','ADR'],['kast','KAST'],['hs','HS']];
const ScoreOcr=({roster,m,mi,mp,onApply,note})=>{
  const [img,si]=useState(''),[bz,sbz]=useState(false),[res,sr2]=useState(null),[err,se]=useState('');
  const load=async f=>{if(!f)return;if(!/^image\//.test(f.type))return se('Нужна картинка (PNG, JPG или WebP)');se('');sr2(null);try{si(await toJpeg(f))}catch(e){se(e.message)}};
  const onPaste=e=>{const it=[...(e.clipboardData&&e.clipboardData.files||[])].find(x=>/^image\//.test(x.type));if(it){e.preventDefault();load(it)}};
  const run=async()=>{
    if(!img)return;sbz(true);se('');sr2(null);
    const r=await sb.functions.invoke('scoreboard-ocr',{body:{image:img,media_type:'image/jpeg',nicks:roster.map(p=>p.nick),map_name:mp&&mp.m||''}});
    sbz(false);
    if(r.error||!r.data||r.data.error)return se(await fnError(r.error||new Error(r.data&&r.data.error||'Пустой ответ')));
    const rows=r.data.players||[],ids=assign(rows,roster);
    sr2({map_score:r.data.map_score,notes:r.data.notes,rows:rows.map((x,i)=>({pid:ids[i]==null?'':String(ids[i]),nick:x.nick,k:x.k==null?'':String(x.k),d:x.d==null?'':String(x.d),a:x.a==null?'':String(x.a),adr:x.adr==null?'':String(x.adr),kast:x.kast==null?'':String(x.kast),hs:x.hs==null?'':String(x.hs)}))})};
  const upd=(i,k,v)=>sr2(o=>({...o,rows:o.rows.map((x,j)=>j===i?{...x,[k]:v.replace(',','.')}:x)}));
  const rs=res?res.rows:[],used=rs.filter(x=>x.pid),dup=used.filter((x,i)=>used.findIndex(y=>y.pid===x.pid)!==i),un=rs.filter(x=>!x.pid);
  const sum=f=>used.reduce((a,x)=>a+(+x[f]||0),0),sk=sum('k'),sd=sum('d'),warns=[];
  if(res){
    if(dup.length)warns.push('Один игрок выбран в нескольких строках: '+[...new Set(dup.map(x=>(roster.find(p=>String(p.id)===x.pid)||{}).nick))].join(', '));
    if(un.length)warns.push('Не сопоставлены ('+un.length+'): '+un.map(x=>x.nick).join(', ')+' — выберите игрока справа или оставьте строку пропущенной');
    if(used.length&&Math.abs(sk-sd)>Math.max(6,sk*.12))warns.push('Сумма убийств ('+sk+') заметно отличается от суммы смертей ('+sd+'): возможно, цифра прочитана неверно — сверьтесь со скриншотом');
    if(res.map_score&&mp&&mp.a!=null&&!((res.map_score[0]===mp.a&&res.map_score[1]===mp.b)||(res.map_score[0]===mp.b&&res.map_score[1]===mp.a)))warns.push('Счёт на скриншоте ('+res.map_score.join(':')+') не совпадает со счётом карты в матче ('+mp.a+':'+mp.b+'): проверьте, что выбрана нужная карта');
    if(rs.some(x=>x.pid&&COLS.some(([f])=>x[f]==='')))warns.push('У части строк нет некоторых колонок (на скриншоте их не было): они останутся пустыми');
    if(res.notes)warns.push('ИИ: '+res.notes)}
  const apply=()=>{
    if(dup.length)return note('Исправьте дубли: один игрок в нескольких строках',1);
    if(!used.length)return note('Не выбрано ни одного игрока',1);
    const v={};used.forEach(x=>{v[x.pid]={k:x.k,d:x.d,a:x.a,adr:x.adr,kast:x.kast,hs:x.hs}});onApply(v);sr2(null);si('')};
  return html`<details class="pm-ocr" open=${!!(img||res)} onPaste=${onPaste}><summary>Распознать скриншот (ИИ)</summary>
<p class="hint">Загрузите или вставьте (Ctrl+V) скриншот итоговой таблицы карты ${mp?html`<b>${mp.m}</b>`:null}. ИИ прочитает ники, K, D, A, ADR, KAST и HS, сайт сопоставит их с игроками команд. Рейтинг посчитается автоматически. Результат сначала попадёт в таблицу ниже — проверьте его и нажмите «Сохранить карту».</p>
<div class="ocr-row"><label class="b g">${img?'Заменить скриншот':'Выбрать скриншот'}<input type="file" accept="image/*" hidden onChange=${e=>{load(e.target.files[0]);e.target.value=''}}/></label>${img&&html`<button class="b" disabled=${bz} onClick=${run}>${bz?'Распознаю…':res?'Распознать заново':'Распознать'}</button>`}${img&&!bz&&html`<button class="b g" onClick=${()=>{si('');sr2(null);se('')}}>Убрать</button>`}</div>
${err&&html`<div class="warn">${err}</div>`}
${img&&html`<div class="ocr-prev"><img src=${img} alt="скриншот"/></div>`}
${res&&html`<div class="ocr-res"><table><thead><tr><th>Ник на скриншоте</th>${COLS.map(([f,l])=>html`<th key=${f}>${l}</th>`)}<th>Игрок на сайте</th></tr></thead><tbody>${rs.map((x,i)=>html`<tr key=${i} class=${x.pid?'':'skip'}><td><b>${x.nick}</b></td>${COLS.map(([f])=>html`<td key=${f}><input class="sm" inputMode="decimal" value=${x[f]} onInput=${e=>upd(i,f,e.target.value)}/></td>`)}<td><select value=${x.pid} onChange=${e=>upd(i,'pid',e.target.value)}><option value="">— пропустить —</option>${roster.map(p=>html`<option key=${p.id} value=${p.id}>${team(p.team).tag} · ${p.nick}${p.sub?' (запас)':''}</option>`)}</select></td></tr>`)}</tbody></table>
${warns.length>0&&html`<ul class="ocr-w">${warns.map((w,i)=>html`<li key=${i}>${w}</li>`)}</ul>`}
<div class="sv"><button class="b" onClick=${apply}>Внести в таблицу (${used.length})</button><button class="b g" onClick=${()=>sr2(null)}>Отмена</button></div></div>`}</details>`};
export const PMapsEd=({reload,note})=>{
  const [mid,sm]=useState(null),[mi,smi]=useState(1),[q,sq]=useState(''),[rows,sr]=useState({}),[bz,sb2]=useState(false),[paste,sp]=useState(''),[ver,sv]=useState(0);
  const list=MS.filter(m=>m.a!=null&&m.b!=null&&m.st!=='up').slice().sort((a,b)=>b.ts-a.ts||b.id-a.id).filter(m=>!q||label(m).toLowerCase().includes(q.toLowerCase()));
  const m=MS.find(x=>x.id===mid);
  const pmOf=(id,i)=>PM.filter(x=>x.match===id&&x.map===i);
  const nMaps=m?Math.min(9,Math.max(m.maps.length,m.bo||1,...PM.filter(x=>x.match===m.id).map(x=>x.map),1)):0;
  const roster=m?[...PL.filter(p=>p.team===m.a||p.team===m.b),...PM.filter(x=>x.match===m.id).map(x=>PL.find(p=>p.id===x.player)).filter(Boolean)].filter((p,i,a)=>a.findIndex(z=>z.id===p.id)===i):[];
  roster.sort((a,b)=>(a.team===m.a?0:1)-(b.team===m.a?0:1)||a.sub-b.sub||b.rt-a.rt);
  useEffect(()=>{if(!m)return;const o={};pmOf(m.id,mi).forEach(x=>{o[x.player]={k:String(x.k),d:String(x.d),a:String(x.a),adr:String(x.adr),kast:String(x.kast),hs:String(x.hs),rt:x.rt>0?String(x.rt):''}});sr(o);sp('')},[mid,mi,ver]);
  const rn=m?roundsOf(m,mi):0,mp=m&&m.maps[mi-1];
  const set=(pid,f,v)=>sr(o=>({...o,[pid]:{k:'',d:'',a:'',adr:'',kast:'',hs:'',rt:'',...(o[pid]||{}),[f]:v.replace(',','.')}}));
  const filled=r=>r&&['k','d','a','adr','kast','hs'].some(f=>r[f]!==''&&r[f]!=null);
  const calc=r=>{if(!r)return null;if(num(r.rt)>0)return +r.rt;if(!(rn>0)||!filled(r))return null;return mapRating(num(r.k)||0,num(r.d)||0,num(r.a)||0,num(r.adr)||0,num(r.kast)||0,rn)};
  const doPaste=()=>{
    const bad=[];const o={...rows};
    paste.split(/\n+/).map(l=>l.trim()).filter(Boolean).forEach(l=>{const t=l.split(/[\s,;\t]+/).filter(Boolean),nick=t[0],nums=t.slice(1).map(x=>x.replace('%','').replace(',','.'));
      const p=roster.find(x=>x.nick.toLowerCase()===String(nick).toLowerCase());if(!p||nums.length<3||nums.some(x=>isNaN(+x))){bad.push(nick);return}
      o[p.id]={k:nums[0]||'',d:nums[1]||'',a:nums[2]||'',adr:nums[3]||'',kast:nums[4]||'',hs:nums[5]||'',rt:nums[6]||''}});
    sr(o);if(bad.length)note('Не распознаны строки: '+bad.join(', '),1);else{note('Вставлено');sp('')}};
  const save=async()=>{
    for(const p of roster){const r=rows[p.id];if(!filled(r))continue;
      for(const [f,l] of FIELDS){const v=r[f];if(v!==''&&(isNaN(+v)||+v<0)){return note(p.nick+': поле «'+l+'» — число от 0',1)}}
      if(+r.kast>100||+r.hs>100)return note(p.nick+': KAST и HS — проценты от 0 до 100',1);if(+r.adr>300)return note(p.nick+': ADR не может быть больше 300',1);
      if(r.rt!==''&&(isNaN(+r.rt)||+r.rt<0||+r.rt>5))return note(p.nick+': рейтинг от 0 до 5',1)}
    sb2(true);
    try{
      const up=[],del=[];
      roster.forEach(p=>{const r=rows[p.id],had=pmOf(m.id,mi).some(x=>x.player===p.id);
        if(filled(r))up.push({match:m.id,map:mi,player:p.id,k:num(r.k)||0,d:num(r.d)||0,a:num(r.a)||0,adr:num(r.adr)||0,kast:num(r.kast)||0,hs:num(r.hs)||0,rt:num(r.rt)>0?+r.rt:null});
        else if(had)del.push(p.id)});
      if(up.length){const r=await sb.from('pmaps').upsert(up,{onConflict:'match,map,player'});if(r.error)throw r.error}
      for(const id of del){const r=await sb.from('pmaps').delete().eq('match',m.id).eq('map',mi).eq('player',id);if(r.error)throw r.error}
      await reload();sv(v=>v+1);note('Статистика карты сохранена. Итог матча и профили игроков пересчитаны автоматически.')
    }catch(e){note('Ошибка: '+e.message+(/relation|does not exist/i.test(e.message)?' — выполните обновлённый supabase/schema.sql':''),1)}
    sb2(false)};
  const tot=tid=>{const ps=roster.filter(p=>p.team===tid);let k=0,d=0,a=0;ps.forEach(p=>{const r=rows[p.id];if(filled(r)){k+=num(r.k)||0;d+=num(r.d)||0;a+=num(r.a)||0}});return [k,d,a]};
  const teamRows=tid=>roster.filter(p=>p.team===tid||(tid===m.a?false:false));
  const T=tid=>html`<div class="pm-tb"><h3>${team(tid).name}</h3><table><thead><tr><th>Игрок</th>${FIELDS.map(([f,l])=>html`<th key=${f}>${l}</th>`)}<th>Rating</th></tr></thead><tbody>${roster.filter(p=>p.team===tid).map(p=>{const r=rows[p.id]||{},c=calc(rows[p.id]);return html`<tr key=${p.id} class=${filled(r)?'on':''}><td><b>${p.nick}</b>${p.sub?html` <small>(запас)</small>`:''}</td>${FIELDS.map(([f])=>html`<td key=${f}><input class="sm" inputMode="decimal" value=${r[f]==null?'':r[f]} onInput=${e=>set(p.id,f,e.target.value)}/></td>`)}<td><input class="sm" inputMode="decimal" value=${r.rt||''} placeholder=${c?c.toFixed(2):'авто'} onInput=${e=>set(p.id,'rt',e.target.value)}/></td></tr>`})}<tr class="tot"><td>Сумма</td><td>${tot(tid)[0]}</td><td>${tot(tid)[1]}</td><td>${tot(tid)[2]}</td><td colspan="4"></td></tr></tbody></table></div>`;
  return html`<div class="pm-ed"><h1>Статистика по картам</h1>
<p class="hint">Внесите статистику игроков по каждой карте матча. Итоговая статистика матча на его странице и статистика в профилях игроков (рейтинг, K/D, ADR, KAST, HS, KPR, DPR, число карт) считаются из этих данных автоматически. Рейтинг карты можно не вводить: он считается по K/D/A, ADR, KAST и числу раундов карты. Если по матчу введена статистика по картам, она заменяет общие цифры из вкладки «Статистика матчей».</p>
<div class="tools"><input class="srch" placeholder="Найти матч: команда, турнир, дата…" value=${q} onInput=${e=>sq(e.target.value)}/><select value=${mid||''} onChange=${e=>{sm(e.target.value?+e.target.value:null);smi(1)}}><option value="">— выберите матч (${list.length}) —</option>${list.slice(0,300).map(x=>html`<option key=${x.id} value=${x.id}>${label(x)}</option>`)}</select></div>
${m?html`<div class="pm-hd"><b>${team(m.a).name} ${m.s1}:${m.s2} ${team(m.b).name}</b><a class="ap-lk" href=${'#/match/'+m.id} target="_blank" rel="noopener noreferrer">страница матча</a></div>
<div class="tabs ad-tabs">${Array.from({length:nMaps},(_,i)=>i+1).map(i=>{const mm=m.maps[i-1],has=pmOf(m.id,i).length;return html`<button key=${i} class=${mi===i?'on':''} onClick=${()=>smi(i)}>Карта ${i}${mm?' · '+mm.m+(mm.a!=null?' '+mm.a+':'+mm.b:''):''}<em>${has?'✓ '+has:'—'}</em></button>`})}</div>
${rn>0?'':html`<div class="warn">У этой карты нет счёта в матче — рейтинг автоматически не посчитается, и при сводке карты будут учтены с равным весом. Внесите счёт карты в матче (вкладка «Матчи», поле «Карты»), либо введите рейтинг вручную.</div>`}
<${ScoreOcr} roster=${roster} m=${m} mi=${mi} mp=${mp} note=${note} onApply=${v=>{sr(o=>{const n={...o};Object.entries(v).forEach(([pid,x])=>{n[pid]={k:'',d:'',a:'',adr:'',kast:'',hs:'',...(n[pid]||{}),...x,rt:''}});return n});note('Статистика внесена в таблицу — проверьте и нажмите «Сохранить карту»')}}/>
<div class="pm-two">${T(m.a)}${T(m.b)}</div>
<details class="pm-paste"><summary>Быстрая вставка таблицы</summary><p class="hint">Строка на игрока: ник K D A ADR KAST HS [Rating]. Например: <code>s1mple 22 14 3 85.2 78 45</code></p><textarea rows="6" value=${paste} onInput=${e=>sp(e.target.value)} placeholder="s1mple 22 14 3 85.2 78 45"></textarea><button class="b g" onClick=${doPaste} disabled=${!paste.trim()}>Заполнить таблицу</button></details>
<div class="sv"><button class="b" disabled=${bz} onClick=${save}>${bz?'Сохранение…':'Сохранить карту '+mi}</button></div>`:html`<p class="hint">Выберите матч, чтобы внести статистику по его картам.</p>`}</div>`};
