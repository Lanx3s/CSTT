/* Раздел «Плашка матча»: предпросмотр в полный размер и все настройки */
import {useState,useEffect,useRef} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {MS,team} from '../lib/data.js';
import {uploadImage} from '../lib/auth.js';
import {MH,PRESETS,DEF} from '../lib/matchhead.js';
import {MatchHead} from '../pages/Match.js';

const SEC=MH.reduce((a,f)=>{if(typeof f==='string')a.push([f,[]]);else a[a.length-1][1].push(f);return a},[]);
const parse=v=>{try{const o=JSON.parse(v||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:null}catch(e){return null}};
const stored=()=>{try{return JSON.parse(localStorage.getItem('cstt-mh-presets'))||[]}catch(e){return []}};

export const MhPage=({D,reload,note})=>{
  const init=((D.site&&D.site[0])||{}).mh||'';
  const [h,sh]=useState({l:[init],i:0}),[saved,ss]=useState(init),[sec,se]=useState(0),[id,sid]=useState(''),[st,sst]=useState(''),
    [w,sw]=useState(1200),[fit,sf]=useState(true),[avail,sa]=useState(1200),[my,sm]=useState(stored),[code,sc]=useState(''),[busy,sb2]=useState(false),box=useRef(),last=useRef(['',0]);
  const v=h.l[h.i],o=parse(v)||{},dirty=v!==saved;
  const set=(x,key='')=>{const now=Date.now(),join=key&&last.current[0]===key&&now-last.current[1]<700;last.current=[key,now];
    sh(p=>{const l=p.l.slice(0,join?p.i:p.i+1).concat(x).slice(-60);return {l,i:l.length-1}})};
  const step=d=>{last.current=['',0];sh(p=>({...p,i:Math.max(0,Math.min(p.l.length-1,p.i+d))}))};
  const put=(k,x)=>set(JSON.stringify({...DEF,...o,[k]:x}),k);
  useEffect(()=>{const f=()=>box.current&&sa(box.current.clientWidth);f();addEventListener('resize',f);return()=>removeEventListener('resize',f)},[]);
  useEffect(()=>{if(!dirty)return;const f=e=>{e.preventDefault();e.returnValue=''};addEventListener('beforeunload',f);return()=>removeEventListener('beforeunload',f)},[dirty]);
  const base=MS.find(x=>String(x.id)===id)||MS[0],m=base&&st?{...base,st,s1:st==='up'?0:2,s2:st==='up'?0:1}:base;
  const save=async()=>{sb2(true);const r=await sb.from('site').upsert({id:1,mh:v||null});sb2(false);if(r.error)return note('Не сохранилось: '+r.error.message,1);ss(v);await reload();note('Плашка сохранена')};
  const up=async f=>{if(!f)return;if(f.size>5e6||!f.type.startsWith('image/'))return note('Нужна картинка до 5 МБ',1);try{put('img',await uploadImage(f))}catch(e){note('Ошибка загрузки: '+e.message,1)}};
  const keep=l=>{sm(l);try{localStorage.setItem('cstt-mh-presets',JSON.stringify(l))}catch(e){}};
  const addMy=()=>{const n=(prompt('Название пресета')||'').trim();if(n)keep([...my.filter(x=>x[0]!==n),[n,v]])};
  const apply=()=>{const p=parse(code.trim());if(!p||!code.trim())return note('Это не код плашки',1);set(JSON.stringify({...DEF,...p}))};
  const copy=()=>{sc(v||'{}');navigator.clipboard&&navigator.clipboard.writeText(v||'{}').then(()=>note('Код скопирован'),()=>{})};
  const resetSec=()=>{const n={...DEF,...o};SEC[sec][1].forEach(f=>n[f[0]]=f[2]);set(JSON.stringify(n))};
  const ctl=([k,l,d,t])=>{const x=o[k]!=null?o[k]:d,ch=x!==d;
    const input=t==='bool'?html`<input type="checkbox" checked=${x} onChange=${e=>put(k,e.target.checked)}/>`
      :t==='color'?html`<input type="color" value=${x||'#ffffff'} onInput=${e=>put(k,e.target.value)}/>`
      :t==='img'?html`<input type="file" accept="image/*" onChange=${e=>up(e.target.files[0])}/>`
      :typeof t[0]==='number'?html`<span class="mhp-r"><input type="range" min=${t[0]} max=${t[1]} value=${x} onInput=${e=>put(k,+e.target.value)}/><input type="number" min=${t[0]} max=${t[1]} value=${x} onChange=${e=>put(k,Math.max(t[0],Math.min(t[1],+e.target.value||0)))}/></span>`
      :html`<select value=${x} onChange=${e=>put(k,e.target.value)}>${t.map(([a,b])=>html`<option key=${a} value=${a}>${b}</option>`)}</select>`;
    return html`<div class=${'mhp-f'+(ch?' ch':'')} key=${k}><div class="mhp-l"><span>${l}${t==='color'&&!x?' (по теме)':''}</span>${ch&&html`<button type="button" title="Вернуть стандартное" onClick=${()=>put(k,d)}>↺</button>`}</div>${input}</div>`};
  const btn=(l,fn,cls='g',off=false)=>html`<button type="button" class=${'b '+cls} key=${l} disabled=${off} onClick=${fn}>${l}</button>`;
  return html`<div class="main mhp">
<div class="mhp-top"><h1>Плашка матча</h1>${dirty&&html`<em>Есть несохранённые изменения</em>`}<span class="mhp-s"></span>${btn('Отменить',()=>step(-1),'g',!h.i)}${btn('Вернуть',()=>step(1),'g',h.i>=h.l.length-1)}${btn(busy?'Сохранение…':'Сохранить',save,'',busy||!dirty)}</div>
<div class="mhp-bar">
<select value=${id} onChange=${e=>sid(e.target.value)} aria-label="Матч"><option value="">Матч для предпросмотра</option>${MS.slice(-60).reverse().map(x=>html`<option key=${x.id} value=${x.id}>${'№'+x.id+' '+team(x.a).name+' — '+team(x.b).name}</option>`)}</select>
<select value=${st} onChange=${e=>sst(e.target.value)} aria-label="Состояние"><option value="">Как в матче</option><option value="up">Не начался</option><option value="live">LIVE</option><option value="fin">Завершён</option></select>
<select value=${w} onChange=${e=>sw(+e.target.value)} aria-label="Ширина">${[1400,1200,1000,800].map(n=>html`<option key=${n} value=${n}>Ширина ${n}px</option>`)}</select>
<label><input type="checkbox" checked=${fit} onChange=${e=>sf(e.target.checked)}/> Вписать в экран</label></div>
<div class="mhp-view" ref=${box}><div style=${{width:w+'px',margin:'0 auto',zoom:fit?Math.min(1,avail/w):1}}>${m?html`<${MatchHead} m=${m} cfg=${v}/>`:html`<p class="hint">Добавьте хотя бы один матч.</p>`}</div></div>
<div class="mhp-bar"><span>Пресеты:</span>${PRESETS.map(([n,p])=>btn(n,()=>set(p?JSON.stringify({...DEF,...p}):'')))}${my.map(([n,p])=>html`<span class="mhp-my" key=${n}>${btn(n,()=>set(p))}<button type="button" class="b d" title="Удалить пресет" onClick=${()=>keep(my.filter(x=>x[0]!==n))}>×</button></span>`)}${btn('+ Сохранить свой',addMy)}</div>
<div class="mhp-tabs">${SEC.map(([n],i)=>html`<button type="button" key=${n} class=${sec===i?'on':''} onClick=${()=>se(i)}>${n}</button>`)}</div>
<div class="mhp-g">${SEC[sec][1].map(ctl)}</div>
<div class="mhp-bar">${btn('Сбросить этот раздел',resetSec)}${o.img&&btn('Убрать картинку фона',()=>put('img',''))}${btn('Копировать код',copy)}<input class="mhp-code" placeholder="Вставьте код плашки" value=${code} onInput=${e=>sc(e.target.value)}/>${btn('Применить код',apply)}</div></div>`};
