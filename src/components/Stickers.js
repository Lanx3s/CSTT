/* Стикеры: квадратные рамки с PNG-картинкой и подписью снизу (у турнира, команды и игрока).
   StickerBoard — блок на странице; администратор может править его прямо на странице.
   StickerEditor — тот же редактор, он же используется в формах админки. */
import {useState,useRef} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {useAuth,uploadImage} from '../lib/auth.js';
import {stkToText} from '../lib/data.js';
import {Box} from './common.js';

const MAX=24,OK=['image/png','image/webp','image/gif','image/svg+xml'];

/* одна рамка (только просмотр) */
const Frame=({x})=>html`<figure class="stk"><div class="stk-f"><img src=${x.i} alt=${x.t||''} loading="lazy"/></div><figcaption class="stk-c" title=${x.t||''}>${x.t||'\u00a0'}</figcaption></figure>`;

/* редактор: загрузка PNG в рамку, подпись, порядок, удаление */
export const StickerEditor=({v,onChange})=>{
  const [list,sl]=useState(()=>(v||[]).map(x=>({i:x.i||'',t:x.t||''}))),[bz,sbz]=useState(-1),[err,se]=useState(''),ref=useRef(list);
  const push=a=>{ref.current=a;sl(a);onChange&&onChange(a)};
  const set=(n,k,val)=>push(list.map((x,j)=>j===n?{...x,[k]:val}:x));
  const move=(n,d)=>{const j=n+d;if(j<0||j>=list.length)return;const a=list.slice();[a[n],a[j]]=[a[j],a[n]];push(a)};
  const up=async(n,f)=>{
    if(!f)return;se('');
    if(!OK.includes(f.type))return se('Нужен PNG (лучше с прозрачным фоном), WebP, GIF или SVG');
    if(f.size>3e6)return se('Файл больше 3 МБ');
    sbz(n);try{const u=await uploadImage(f);push(ref.current.map((x,j)=>j===n?{...x,i:u}:x))}catch(e){se('Ошибка загрузки: '+e.message)}sbz(-1)};
  return html`<div class="stke">
<div class="stk-grid">${list.map((x,n)=>html`<div class="stk-e" key=${n}>
<label class=${'stk-f edit'+(x.i?'':' empty')} title="Нажмите, чтобы загрузить или заменить PNG">${x.i?html`<img src=${x.i} alt=""/>`:html`<span><b>+</b>PNG</span>`}${bz===n&&html`<i class="stk-bz">Загрузка…</i>`}<input type="file" accept="image/png,image/webp,image/gif,image/svg+xml" hidden disabled=${bz>=0} onChange=${e=>{up(n,e.target.files[0]);e.target.value=''}}/></label>
<input class="stk-t" maxLength="60" placeholder="Подпись под рамкой" value=${x.t} onInput=${e=>set(n,'t',e.target.value)}/>
<div class="stk-b"><button type="button" class="b g" disabled=${n===0} onClick=${()=>move(n,-1)} title="Левее">←</button><button type="button" class="b g" disabled=${n===list.length-1} onClick=${()=>move(n,1)} title="Правее">→</button><button type="button" class="b d" onClick=${()=>push(list.filter((_,j)=>j!==n))} title="Удалить стикер">×</button></div></div>`)}
${list.length<MAX&&html`<button type="button" class="stk-add" onClick=${()=>push([...list,{i:'',t:''}])}><b>+</b>Добавить стикер</button>`}</div>
${err&&html`<div class="stk-err">${err}</div>`}
${list.some(x=>!x.i)&&html`<p class="hint">Рамка без картинки на сайте не показывается.</p>`}</div>`};

/* блок на странице: ent — команда / игрок / турнир (нужны ent.id и ent.stk), table — таблица в базе */
export const StickerBoard=({ent,table,title='Стикеры'})=>{
  const au=useAuth(),[list,sl]=useState(ent.stk||[]),[ed,se]=useState(false),[draft,sd]=useState([]),[bz,sbz]=useState(false),[msg,sm]=useState('');
  const canEdit=!!(sb&&au.admin);
  if(!list.length&&!canEdit)return null;
  const start=()=>{sd(list);sm('');se(true)};
  const save=async()=>{
    sbz(true);sm('');
    const clean=draft.filter(x=>x.i),txt=stkToText(clean);
    const r=await sb.from(table).update({stickers:txt||null}).eq('id',ent.id);
    sbz(false);
    if(r.error)return sm('Ошибка: '+r.error.message+(/column|schema/i.test(r.error.message)?' — выполните обновлённый supabase/schema.sql':''));
    ent.stk=clean.map(x=>({i:x.i,t:String(x.t||'').slice(0,60)}));sl(ent.stk);se(false)};
  const right=canEdit&&!ed&&html`<button type="button" class="tal-b" onClick=${start}>${list.length?'Редактировать':'Добавить стикеры'}</button>`;
  return html`<${Box} h=${title} right=${right} cls="stkbox">${ed
    ?html`<div class="in"><${StickerEditor} v=${draft} onChange=${sd}/>${msg&&html`<div class="stk-err">${msg}</div>`}<div class="stk-sv"><button type="button" class="b" disabled=${bz} onClick=${save}>${bz?'Сохранение…':'Сохранить'}</button><button type="button" class="b g" disabled=${bz} onClick=${()=>se(false)}>Отмена</button></div></div>`
    :list.length?html`<div class="in"><div class="stk-grid">${list.map((x,n)=>html`<${Frame} key=${n} x=${x}/>`)}</div></div>`
    :html`<div class="in mu">Стикеров пока нет. Нажмите «Добавить стикеры»: загрузите PNG в рамку и впишите подпись.</div>`}<//>`};
