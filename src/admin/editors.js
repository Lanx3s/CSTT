/* Специальные редакторы полей админки */
import {COUNTRIES} from '../lib/countries.js';
import {ccCode} from '../components/common.js';
import {useState,useRef} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {uploadImage} from '../lib/auth.js';
import {parseMaps,mapsToText,parseVeto,vetoToText,parsePool,parseServers,serversToText,parseKv,parseSubst,substToText,parseStk,stkToText} from '../lib/data.js';
import {StickerEditor} from '../components/Stickers.js';
import {Md} from '../components/Md.js';

/* только карты, добавленные в админке («Карты (картинки)» / «Карты для сравнения»); дубли по написанию (Dust2 / Dust 2) схлопываются */
export const mapNames=D=>{const seen=new Set(),k=n=>String(n||'').toLowerCase().replace(/^de[_ ]/,'').replace(/[^a-z0-9]/g,'');return (D.maps||[]).slice().sort((a,b)=>((a.ord||999)-(b.ord||999))||(a.id-b.id)).map(m=>m.name).filter(n=>n&&!seen.has(k(n))&&seen.add(k(n)))};

/* ---- выбор карт мап-пула ---- */
export const MapSel=({v,set,D})=>{
  const sel=parsePool(v),names=mapNames(D),tog=n=>set(sel.includes(n)?sel.filter(x=>x!==n).join(', '):[...sel,n].join(', '));
  return html`<div class="chips">${names.map(n=>html`<button type="button" key=${n} class=${'ch '+(sel.includes(n)?'on':'')} onClick=${()=>tog(n)}>${sel.includes(n)?(sel.indexOf(n)+1)+'. ':''}${n}</button>`)}<button type="button" class="ch" onClick=${()=>set('')}>Очистить</button></div>`};

/* ---- страна по коду (RU, EU …) с флагом ---- */
export const CcSel=({v,set})=>{
  const cur=(v||'').trim().toUpperCase(),known=COUNTRIES.some(c=>c[0]===cur),k=ccCode(cur);
  return html`<div class="ccsel">${k?html`<img class="ccimg" src=${'https://flagcdn.com/w40/'+k+'.png'} alt=""/>`:cur?html`<span class="ccbad" title="Неизвестный код — флага не будет">?</span>`:null}<select value=${cur} onChange=${e=>set(e.target.value)}><option value="">— не выбрана —</option>${!known&&cur&&html`<option value=${cur}>${cur}${k?'':' (неизвестный код)'}</option>`}${COUNTRIES.map(c=>html`<option key=${c[0]} value=${c[0]}>${c[0]} — ${c[1]}</option>`)}</select></div>`};

/* ---- выбор игроков (id через запятую) ---- */
export const PlSel=({v,set,D})=>{
  const [q,sq]=useState(''),sel=(v||'').split(/[\s,;]+/).filter(Boolean).map(Number),tm=id=>((D.teams||[]).find(x=>x.id===id)||{}).tag||'—',
    tog=id=>set((sel.includes(id)?sel.filter(x=>x!==id):[...sel,id]).join(', '));
  const list=(D.players||[]).filter(p=>sel.includes(p.id)||!q||(p.nick||'').toLowerCase().includes(q.toLowerCase()));
  return html`<div><input placeholder="Найти игрока…" value=${q} onChange=${e=>sq(e.target.value)}/><div class="chips">${list.map(p=>html`<button type="button" key=${p.id} class=${'ch '+(sel.includes(p.id)?'on':'')} onClick=${()=>tog(p.id)}>${p.nick} <small>${tm(p.team)}</small></button>`)}</div></div>`};

/* ---- карты матча: название, счёт, кто выбрал, половины, live ---- */
export const MapsEd=({v,set,D})=>{
  const [rows,sr]=useState(()=>parseMaps(v).map(x=>({m:x.m,a:x.a??'',b:x.b??'',pick:x.pick||'',live:x.live,h:(x.h||[]).join(' ')})));
  const names=mapNames(D),push=r=>{sr(r);set(mapsToText(r.map(x=>({m:x.m,a:x.a===''?null:x.a,b:x.b===''?null:x.b,live:x.live,pick:x.pick,h:x.h.split(/[\s:,]+/).filter(Boolean).map(Number)}))))};
  const up=(i,k,val)=>push(rows.map((x,j)=>j===i?{...x,[k]:val}:x));
  return html`<div class="rows">${rows.map((x,i)=>html`<div class="rw" key=${i}><b>${i+1}</b>
<select value=${x.m} onChange=${e=>up(i,'m',e.target.value)}><option value="">Карта…</option>${names.map(n=>html`<option key=${n}>${n}</option>`)}</select>
<input type="number" class="sm" placeholder="счёт 1" value=${x.a} onChange=${e=>up(i,'a',e.target.value)}/><span>:</span><input type="number" class="sm" placeholder="счёт 2" value=${x.b} onChange=${e=>up(i,'b',e.target.value)}/>
<select value=${x.pick} onChange=${e=>up(i,'pick',e.target.value)}><option value="">Выбор: —</option><option value="a">Выбрала команда 1</option><option value="b">Выбрала команда 2</option><option value="d">Решающая</option></select>
<input class="md" placeholder="половины: 8 4 5 5" title="1-я половина (к1 к2), 2-я половина (к1 к2)" value=${x.h} onChange=${e=>up(i,'h',e.target.value)}/>
<label class="lv"><input type="checkbox" checked=${x.live} onChange=${e=>up(i,'live',e.target.checked)}/> live</label>
<button type="button" class="b d" onClick=${()=>push(rows.filter((_,j)=>j!==i))}>×</button></div>`)}
<button type="button" class="b g" onClick=${()=>push([...rows,{m:'',a:'',b:'',pick:'',live:false,h:''}])}>+ карта</button></div>`};

/* ---- вето ---- */
export const VetoEd=({v,set,D})=>{
  const [rows,sr]=useState(()=>parseVeto(v)),names=mapNames(D),push=r=>{sr(r);set(vetoToText(r))};
  const up=(i,k,val)=>push(rows.map((x,j)=>j===i?{...x,[k]:val}:x));
  const tpl=bo=>push(({1:['a ban','b ban','a ban','b ban','a ban','b ban'],3:['a ban','b ban','a pick','b pick','a ban','b ban'],5:['a ban','b ban','a pick','b pick','a pick','b pick']}[bo]).map(s=>({t:s[0],k:s.slice(2),m:''})).concat([{t:'d',k:'left',m:''}]));
  return html`<div class="rows"><div class="tp">Шаблон: <button type="button" class="b g" onClick=${()=>tpl(1)}>BO1</button><button type="button" class="b g" onClick=${()=>tpl(3)}>BO3</button><button type="button" class="b g" onClick=${()=>tpl(5)}>BO5</button></div>
${rows.map((x,i)=>html`<div class="rw" key=${i}><b>${i+1}</b>
<select value=${x.t} onChange=${e=>up(i,'t',e.target.value)}><option value="a">Команда 1</option><option value="b">Команда 2</option><option value="d">Решающая</option></select>
<select value=${x.k} onChange=${e=>up(i,'k',e.target.value)}><option value="ban">убрала (бан)</option><option value="pick">выбрала (пик)</option><option value="left">осталась</option></select>
<select value=${x.m} onChange=${e=>up(i,'m',e.target.value)}><option value="">Карта…</option>${names.map(n=>html`<option key=${n}>${n}</option>`)}</select>
<button type="button" class="b d" onClick=${()=>push(rows.filter((_,j)=>j!==i))}>×</button></div>`)}
<button type="button" class="b g" onClick=${()=>push([...rows,{t:'a',k:'ban',m:''}])}>+ шаг</button></div>`};

/* ---- призовые ---- */
export const PrizeEd=({v,set,D})=>{
  const parse=()=>(v||'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const [a,b,c]=l.split('|').map(x=>x.trim());return {p:a||'',s:b||'',t:c||''}});
  const [rows,sr]=useState(parse),push=r=>{sr(r);set(r.map(x=>[x.p,x.s,x.t].join(' | ')).join('\n'))},up=(i,k,val)=>push(rows.map((x,j)=>j===i?{...x,[k]:val}:x));
  return html`<div class="rows">${rows.map((x,i)=>html`<div class="rw" key=${i}><input class="sm2" placeholder="Место" value=${x.p} onChange=${e=>up(i,'p',e.target.value)}/><input class="sm2" placeholder="$25,000" value=${x.s} onChange=${e=>up(i,'s',e.target.value)}/>
<select value=${x.t} onChange=${e=>up(i,'t',e.target.value)}><option value="">Команда: —</option>${D.teams.map(t=>html`<option key=${t.id} value=${t.id}>${t.name}</option>`)}</select><button type="button" class="b d" onClick=${()=>push(rows.filter((_,j)=>j!==i))}>×</button></div>`)}
<button type="button" class="b g" onClick=${()=>push([...rows,{p:(rows.length+1)+' место',s:'',t:''}])}>+ строка</button></div>`};

/* ---- текст поста с панелью оформления и предпросмотром ---- */
export const MdEd=({v,set,D})=>{
  const ref=useRef(),[pv,sp]=useState(false),[et,se]=useState('match'),[ei,sei]=useState(''),[ep,sep]=useState(''),[bz,sb2]=useState(false);
  const ins=(pre,post='',ph='')=>{const el=ref.current,s=el.selectionStart,e=el.selectionEnd,val=v||'',mid=val.slice(s,e)||ph,out=val.slice(0,s)+pre+mid+post+val.slice(e);set(out);setTimeout(()=>{el.focus();el.setSelectionRange(s+pre.length,s+pre.length+mid.length)},0)};
  const line=(pre)=>{const el=ref.current,s=el.selectionStart,val=v||'',ls=val.lastIndexOf('\n',s-1)+1;set(val.slice(0,ls)+pre+val.slice(ls))};
  const blk=txt=>{const el=ref.current,s=el.selectionEnd,val=v||'';set(val.slice(0,s)+'\n\n'+txt+'\n\n'+val.slice(s))};
  const img=async e=>{const f=e.target.files[0];if(!f)return;sb2(true);try{blk('!['+(f.name.replace(/\.[^.]+$/,''))+']('+await uploadImage(f)+')')}catch(x){alert('Ошибка загрузки: '+x.message)}sb2(false);e.target.value=''};
  const opts={match:D.matches.slice().reverse().map(m=>[m.id,((D.teams.find(t=>t.id==m.a)||{}).name||'TBD')+' — '+((D.teams.find(t=>t.id==m.b)||{}).name||'TBD')+' ('+(m.d||'')+')']),team:D.teams.map(t=>[t.id,t.name]),player:D.players.map(p=>[p.id,p.nick]),tour:D.tournaments.map(t=>[t.id,t.n]),news:D.news.map(n=>[n.id,n.ru||n.en]),mfull:D.matches.slice().reverse().map(m=>[m.id,((D.teams.find(t=>t.id==m.a)||{}).name||'TBD')+' — '+((D.teams.find(t=>t.id==m.b)||{}).name||'TBD')+' ('+(m.d||'')+')']),bracket:D.tournaments.map(t=>[t.id,t.n]),pfull:D.players.map(p=>[p.id,p.nick]),tfull:D.teams.map(t=>[t.id,t.name])};
  return html`<div class="mded"><div class="tb">
<button type="button" onClick=${()=>ins('**','**','жирный')}><b>B</b></button><button type="button" onClick=${()=>ins('*','*','курсив')}><i>I</i></button>
<button type="button" onClick=${()=>line('## ')}>H2</button><button type="button" onClick=${()=>line('### ')}>H3</button><button type="button" onClick=${()=>line('> ')}>❝</button><button type="button" onClick=${()=>line('- ')}>• список</button>
<button type="button" onClick=${()=>ins('[',']('+'https://)','текст ссылки')}>🔗</button><label class="b g up2">${bz?'…':'🖼 картинка'}<input type="file" accept="image/*" hidden onChange=${img}/></label>
<button type="button" onClick=${()=>blk('---')}>—</button><span class="sp"/><button type="button" class=${pv?'on':''} onClick=${()=>sp(!pv)}>${pv?'Редактор':'Предпросмотр'}</button></div>
${pv?html`<div class="pvw"><${Md} text=${v}/></div>`:html`<textarea ref=${ref} rows="14" value=${v||''} onChange=${e=>set(e.target.value)} placeholder="Пустая строка — новый абзац. Можно вставлять карточки матчей, команд, игроков, турниров."/>`}
<div class="tb emb"><span>Вставить карточку:</span><select value=${et} onChange=${e=>{se(e.target.value);sei('')}}><option value="match">Матч (большая плашка)</option><option value="mfull">Матч подробно: карты и составы</option><option value="team">Команда</option><option value="player">Игрок</option><option value="tour">Турнир (большая плашка)</option><option value="news">Новость</option><option value="bracket">Сетка турнира</option><option value="pfull">Профиль игрока полностью</option><option value="tfull">Профиль команды полностью</option></select>
<select value=${ei} onChange=${e=>sei(e.target.value)}><option value="">Выберите…</option>${opts[et].map(([a,b])=>html`<option key=${a} value=${a}>${b}</option>`)}</select><select title="Где показать плашку" value=${ep} onChange=${e=>sep(e.target.value)}><option value="">Там, где курсор</option><option value="|top">Вверху поста</option><option value="|bottom">Внизу поста</option></select><button type="button" disabled=${!ei} onClick=${()=>{blk('[['+et+':'+ei+ep+']]');sei('')}}>Вставить</button>
<button type="button" onClick=${()=>{const id=prompt('ID видео YouTube (например dQw4w9WgXcQ)');if(id)blk('[[yt:'+id.trim()+']]')}}>▶ YouTube</button></div></div>`};

/* ---- палитра цвета фона за фото игрока ---- */
export const PALETTE=['#3f9b52','#1f9d8f','#1c8fb5','#2f6fd0','#4a55d0','#6f6f70','#c04fb0','#d04f7f','#d03f3f','#e0702f','#e0a82f','#c9c93a','#8fc83a','#686869','#454546','#8a5a3a','#c8d0dc','#181819'];
export const PalSel=({v,set})=>{
  const cur=/^#[0-9a-f]{6}$/i.test(v||'')?v.toLowerCase():'';
  return html`<div class="pal"><div class="pal-g">${PALETTE.map(c=>html`<button type="button" key=${c} class=${'pal-s'+(cur===c?' on':'')} style=${{background:c}} title=${c} onClick=${()=>set(c)}></button>`)}</div>
<div class="pal-r"><input type="color" value=${cur||'#3f9b52'} onChange=${e=>set(e.target.value)}/><input class="sm" placeholder="#3f9b52" value=${v||''} onChange=${e=>set(e.target.value.trim())}/><button type="button" class="b g" onClick=${()=>set('')}>Сбросить</button><span class="pal-p" style=${{background:cur?`radial-gradient(120% 90% at 50% 25%,${cur},#101011 78%)`:'#101011'}}></span></div></div>`};

/* ---- выбор трофеев игрока за конкретную команду ---- */
export const TroSel=({v,set,D,team})=>{
  const sel=(v||'').split(/[\s,;]+/).filter(Boolean).map(Number),tid=Number(team);
  if(!tid)return html`<div class="hint">Сначала выберите команду выше.</div>`;
  const list=(D.trophies||[]).filter(y=>Number(y.team)===tid||sel.includes(y.id)),tn=id=>((D.tournaments||[]).find(x=>x.id===id)||{}).n,
    tog=id=>set((sel.includes(id)?sel.filter(x=>x!==id):[...sel,id]).join(', '));
  return list.length?html`<div class="chips">${list.map(y=>html`<button type="button" key=${y.id} class=${'ch '+(sel.includes(y.id)?'on':'')} onClick=${()=>tog(y.id)}>${y.title||tn(y.tour)||'Трофей'} <small>${[y.place,y.year].filter(Boolean).join(' · ')}</small></button>`)}</div>`:html`<div class="hint">У этой команды пока нет трофеев — добавьте их во вкладке «Достижения команд».</div>`};

/* ---- дата и время (хранится в UTC, показывается по часовому поясу админа) ---- */
export const DtEd=({v,set})=>{
  const [n,sn]=useState(0),d=v?new Date(v):null,loc=d&&!isNaN(d)?new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,16):'';
  return html`<div class="dted"><input key=${n} type="datetime-local" defaultValue=${loc} onChange=${e=>{const x=e.target.value;if(x){const z=new Date(x);if(!isNaN(z))set(z.toISOString())}}}/><button type="button" class="b g" onClick=${()=>{set('');sn(n+1)}}>Без срока</button><span class="hint">Время — по вашему часовому поясу</span></div>`};

/* ---- серверы турнира: название, страна (флаг), пометка ---- */
export const SrvEd=({v,set})=>{
  const [rows,sr]=useState(()=>parseServers(v)),push=r=>{sr(r);set(serversToText(r))},up=(i,k,val)=>push(rows.map((x,j)=>j===i?{...x,[k]:val}:x));
  return html`<div class="rows">${rows.map((x,i)=>html`<div class="rw" key=${i}><input class="sm2" placeholder="Москва" value=${x.n} onChange=${e=>up(i,'n',e.target.value)}/>
<select value=${x.cc} onChange=${e=>up(i,'cc',e.target.value)}><option value="">Флаг: —</option>${COUNTRIES.map(c=>html`<option key=${c[0]} value=${c[0]}>${c[0]} — ${c[1]}</option>`)}</select>
<input placeholder="пометка (необязательно)" value=${x.note} onChange=${e=>up(i,'note',e.target.value)}/><button type="button" class="b d" onClick=${()=>push(rows.filter((_,j)=>j!==i))}>×</button></div>`)}
<button type="button" class="b g" onClick=${()=>push([...rows,{n:'',cc:'',note:''}])}>+ сервер</button></div>`};

/* ---- ИИ следит за матчем: проверить сейчас / распознать скриншот ---- */
const shrink=file=>new Promise((res,rej)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const k=Math.min(1,1800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',0.88).split(',')[1])};im.onerror=()=>rej(new Error('не удалось открыть картинку'));im.src=u});
export const AiBtn=({row,set})=>{
  const [bz,sbz]=useState(false),[msg,sm]=useState(''),[bad,sb2]=useState(false),[ov,so]=useState(false),[rep,srep]=useState('');
  const run=async extra=>{
    sbz(true);sm('');sb2(false);
    try{
      const {data,error}=await sb.functions.invoke('ai-watch',{body:{match_id:row.id,override:ov,...extra}});
      let d=data;
      if(error){d=null;let t=error.message;try{const j=await error.context.json();t=j.error||t}catch(e){}
        if(/not found|404|Failed to send|fetch/i.test(t))t='Функция ai-watch не найдена. Разверните её в Supabase (инструкция: supabase/functions/ai-watch/README.md)';
        sm(t);sb2(true);sbz(false);return}
      if(d&&d.error){sm(d.error);sb2(true)}
      else if(d&&d.skipped)sm('Без изменений: '+d.skipped);
      else if(d&&d.patch){const p=d.patch;['s1','s2','st','maps','veto','ai_watch','ai_at','ai_err'].forEach(k=>{if(k in p)set(k,p[k])});
        sm('Готово: серия '+p.s1+':'+p.s2+', статус '+p.st+(d.note?' · '+d.note:'')+'. Данные уже записаны в базу.')}
      else sm('Ответ получен, но без данных')}
    catch(e){sm(e.message);sb2(true)}
    sbz(false)};
  const yn=x=>x?'да':'нет';
  const diag=async()=>{
    sbz(true);sm('');sb2(false);srep('');
    try{
      const {data,error}=await sb.functions.invoke('ai-watch',{body:{match_id:row.id,probe:true}});
      let d=data;
      if(error){d=null;let t=error.message;try{const j=await error.context.json();t=j.error||t}catch(e){}
        if(/not found|404|Failed to send|fetch/i.test(t))t='Функция ai-watch не найдена. Разверните её в Supabase (инструкция: supabase/functions/ai-watch/README.md)';
        sm(t);sb2(true);sbz(false);return}
      if(d&&d.error){sm(d.error);sb2(true);sbz(false);return}
      srep(['ДИАГНОСТИКА СТРАНИЦЫ МАТЧА','Вывод: '+d.verdict,'','Ссылка: '+d.url,'Ответ: '+d.status+' · '+d.content_type+' · '+d.bytes+' байт · '+d.ms+' мс','Заголовок страницы: '+(d.title||'—'),
        'Видимого текста: '+d.visible_text_length+' символов · встроенных JSON: '+d.embedded_json+' · __NEXT_DATA__: '+yn(d.has_next_data)+' · __NUXT: '+yn(d.has_nuxt),
        'Команда A найдена на странице: '+yn(d.team_a_found)+' · команда B: '+yn(d.team_b_found),
        '','Адреса данных (api/graphql):',(d.api_urls&&d.api_urls.length?d.api_urls.join('\n'):'— не найдены'),'','Скрипты:',(d.scripts&&d.scripts.length?d.scripts.join('\n'):'— нет'),
        '','--- Видимый текст (начало) ---',d.text_head||'(пусто)','','--- Встроенный JSON (начало) ---',d.json_head||'(нет)'].join('\n'));
      sm('Отчёт готов. Скопируйте его кнопкой ниже и пришлите разработчику.')}
    catch(e){sm(e.message);sb2(true)}
    sbz(false)};
  const copy=async()=>{try{await navigator.clipboard.writeText(rep);sm('Скопировано в буфер обмена')}catch(e){sm('Не удалось скопировать автоматически: выделите текст в поле ниже и нажмите Ctrl+C')}};
  const pick=async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;try{sm('Читаю скриншот…');const img=await shrink(f);await run({image:img,media_type:'image/jpeg'})}catch(x){sm(x.message);sb2(true)}};
  const ai=row.ai_at?new Date(row.ai_at).toLocaleString('ru-RU'):'—';
  return html`<div class="aibtn"><div class="aib-r"><button type="button" class="b" disabled=${bz||!row.ext_url} title=${row.ext_url?'':'Сначала вставьте ссылку на матч и сохраните'} onClick=${()=>run()}>${bz?'Читаю страницу…':'Проверить сейчас по ссылке'}</button>
<button type="button" class="b g" disabled=${bz} onClick=${e=>e.currentTarget.nextSibling.click()}>Распознать скриншот (нужен ключ ИИ)</button><input type="file" accept="image/*" hidden onChange=${pick}/>
<button type="button" class="b g" disabled=${bz||!row.ext_url} onClick=${diag}>Диагностика страницы</button>
<span class="aib-o"><input type="checkbox" checked=${ov} onChange=${e=>so(e.target.checked)}/> разрешить исправить уже записанное</span></div>
${msg&&html`<div class=${'aib-m'+(bad?' bad':'')}>${msg}</div>`}${rep&&html`<div class="aib-rep"><textarea readonly rows="12" value=${rep} onFocus=${e=>e.target.select()}/><button type="button" class="b" onClick=${copy}>Скопировать отчёт</button></div>`}
<div class="hint">Последняя проверка: ${ai}${row.ai_err?html` · <span class="aib-e">ошибка: ${row.ai_err}</span>`:''}. Кнопка «по ссылке» работает по сохранённой ссылке: после правки ссылки сначала нажмите «Сохранить».</div></div>`};

/* ---- «название | значение»: строки с кнопками вверх/вниз/удалить; многострочный текст хранится через ¶ ---- */
export const KvEd=({v,set,ph=['Название','Значение'],long})=>{
  const [rows,sr]=useState(()=>parseKv(v));
  const ser=a=>a.filter(x=>x.k||x.v).map(x=>String(x.k).replace(/\|/g,'/').replace(/\r?\n/g,' ')+' | '+String(x.v).replace(/\r?\n/g,'¶')).join('\n');
  const push=r=>{sr(r);set(ser(r))},up=(i,k,val)=>push(rows.map((x,j)=>j===i?{...x,[k]:val}:x));
  const mv=(i,d)=>{const j=i+d;if(j<0||j>=rows.length)return;const r=[...rows];[r[i],r[j]]=[r[j],r[i]];push(r)};
  return html`<div class="rows kv">${rows.map((x,i)=>html`<div class=${'rw kvr'+(long?' long':'')} key=${i}>
<input placeholder=${ph[0]} value=${x.k} onChange=${e=>up(i,'k',e.target.value)}/>
${long?html`<textarea rows="3" placeholder=${ph[1]} value=${x.v} onChange=${e=>up(i,'v',e.target.value)}/>`:html`<input placeholder=${ph[1]} value=${x.v} onChange=${e=>up(i,'v',e.target.value)}/>`}
<span class="kv-b"><button type="button" class="b g" title="Выше" onClick=${()=>mv(i,-1)}>↑</button><button type="button" class="b g" title="Ниже" onClick=${()=>mv(i,1)}>↓</button><button type="button" class="b d" title="Удалить" onClick=${()=>push(rows.filter((_,j)=>j!==i))}>×</button></span></div>`)}
<button type="button" class="b g" onClick=${()=>push([...rows,{k:'',v:''}])}>+ добавить строку</button></div>`};


/* ---- стикеры (в формах команды, игрока, турнира) ---- */
export const StkEd=({v,set})=>html`<${StickerEditor} v=${parseStk(v)} onChange=${a=>set(stkToText(a))}/>`;

/* ---- замены игроков в матче: напротив каждого игрока основы можно выбрать запасного; по умолчанию стоит основной состав ---- */
export const SubEd=({v,set,D,row})=>{
  const cur=parseSubst(v),P=D.players||[],T=id=>(D.teams||[]).find(x=>x.id==id);
  const sides=[['a',row.a],['b',row.b]].filter(z=>z[1]);
  const change=(k,main,sub)=>{const o={a:{...cur.a},b:{...cur.b}};
    Object.keys(o[k]).forEach(m=>{if(sub&&o[k][m]===+sub)delete o[k][m]});   /* один запасной заменяет только одного игрока */
    if(sub)o[k][main]=+sub;else delete o[k][main];set(substToText(o))};
  if(!sides.length)return html`<p class="hint">Сначала выберите команды матча — затем здесь появятся составы.</p>`;
  return html`<div class="sube">${sides.map(([k,id])=>{
    const tm=T(id),mains=P.filter(p=>p.team==id&&!+p.sub).sort((x,y)=>(+y.rt||0)-(+x.rt||0)).slice(0,7),subs=P.filter(p=>p.team==id&&+p.sub),n=mains.filter(p=>cur[k][p.id]).length;
    return html`<div class="sube-t" key=${k}><h5>${tm?tm.name:'#'+id}${n>0&&html` <em>замен: ${n}</em>`}</h5>
${!subs.length&&html`<p class="hint">У команды нет запасных. Добавьте их во вкладке «Составы команд» или в профиле игрока (поле «Состав в команде»).</p>`}
${mains.map(p=>html`<div class=${'sube-r'+(cur[k][p.id]?' on':'')} key=${p.id}><b>${p.nick}</b><span>→</span><select value=${cur[k][p.id]||''} onChange=${e=>change(k,p.id,e.target.value)}><option value="">${p.nick} · основной состав</option>${subs.map(sp=>html`<option key=${sp.id} value=${sp.id}>Замена: ${sp.nick}</option>`)}</select></div>`)}
${!mains.length&&html`<p class="hint">У команды нет игроков основного состава.</p>`}</div>`})}</div>`};
