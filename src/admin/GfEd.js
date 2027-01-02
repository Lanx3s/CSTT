/* Раздел «Плашка гранд-финала»: предпросмотр, перетаскивание мышью и настройки каждого объекта */
import {useState,useEffect,useRef} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {MS,SITE,team,rosterFor} from '../lib/data.js';
import {uploadImage} from '../lib/auth.js';
import {GF_OBJ,GF_PLAYER,gfField,gfGet,parseGf} from '../lib/gfcfg.js';
import {GfView,grandFinal} from '../components/GrandFinal.js';

const DRAG=['title','tour','when','dots','bo','logoL','logoR','nameL','nameR'];

export const GfPage=({D,reload,note})=>{
  const init=((D.site&&D.site[0])||{}).gf||'';
  const [h,sh]=useState({l:[init],i:0}),[saved,ss]=useState(init),[sel,setSel]=useState('box'),[id,sid]=useState(''),[st,sst]=useState('live'),[bo,sbo]=useState(''),
    [w,sw]=useState(1100),[fit,sf]=useState(true),[avail,sa]=useState(1100),[busy,sbusy]=useState(false),[code,sc]=useState(''),box=useRef(),last=useRef(['',0]),cur=useRef();
  const v=h.l[h.i],cfg=parseGf(v),dirty=v!==saved;
  cur.current=cfg;
  /* join — ключ склейки: серия быстрых изменений (ползунок, перетаскивание) отменяется одним шагом */
  const push=(x,join='')=>{const now=Date.now(),same=join&&last.current[0]===join&&now-last.current[1]<700;last.current=[join,now];
    sh(p=>{const l=p.l.slice(0,same?p.i:p.i+1).concat(x).slice(-80);return {l,i:l.length-1}})};
  const write=(changes,join)=>{const n={...cur.current};Object.entries(changes).forEach(([k,x])=>{if(x===gfField(k)[2])delete n[k];else n[k]=x});cur.current=n;push(Object.keys(n).length?JSON.stringify(n):'',join)};
  const step=d=>{last.current=['',0];sh(p=>({...p,i:Math.max(0,Math.min(p.l.length-1,p.i+d))}))};
  useEffect(()=>{const f=()=>box.current&&sa(box.current.clientWidth);f();addEventListener('resize',f);return()=>removeEventListener('resize',f)},[]);
  useEffect(()=>{if(!dirty)return;const f=e=>{e.preventDefault();e.returnValue=''};addEventListener('beforeunload',f);return()=>removeEventListener('beforeunload',f)},[dirty]);

  const pairs=MS.filter(x=>x.a!=null&&x.b!=null),finals=pairs.filter(x=>x.stage==='Grand Final');
  const base=pairs.find(x=>String(x.id)===id)||grandFinal()||finals[0]||pairs[0];
  /* состояние для предпросмотра (в базу не пишется) */
  let m=base;
  if(base){const n=+bo||base.bo||3,need=Math.ceil(n/2);m={...base,bo:n};
    if(st==='up')m={...m,st:'up',s1:0,s2:0,maps:[]};
    if(st==='live'||st==='fin'){const seq=[];let a=0,b=0;
      /* пример хода серии: победы чередуются, в завершённой левая команда добирает нужное */
      for(let i=0;seq.length<(st==='live'?Math.max(0,n-1):n)&&a<need&&b<need;i++){let s=i%2?'b':'a';if(s==='b'&&b>=need-1)s='a';if(st==='live'&&s==='a'&&a>=need-1)break;seq.push(s);s==='a'?a++:b++}
      m={...m,st,s1:a,s2:b,maps:[...seq.map(s=>({a:s==='a'?13:8,b:s==='a'?8:13})),...(st==='live'&&a<need&&b<need?[{a:7,b:5,live:true}]:[])]}}}
  const roster=m?[['a',team(m.a)],['b',team(m.b)]].map(([s,T])=>[T,rosterFor(m,s).slice(0,gfGet(cfg,'players.count'))]):[];
  const player=sel.startsWith('p:')?roster.flatMap(x=>x[1]).find(p=>'p:'+p.id===sel):null;
  const grp=sel.startsWith('p:')?['p'+sel.slice(2),player?'Игрок '+player.nick:'Игрок',GF_PLAYER]:GF_OBJ.find(x=>x[0]===sel)||GF_OBJ[0];
  const scale=fit?Math.min(1,avail/w):1,phone=w<=760;

  const down=e=>{e.preventDefault();const el=e.target.closest('[data-o]');if(!el)return setSel('box');
    const o=el.getAttribute('data-o');setSel(o);
    const q=o.startsWith('p:')?'p'+o.slice(2):DRAG.includes(o)?o:null;if(!q||phone||e.button)return;
    const kx=q+'.x',ky=q+'.y',x0=gfGet(cur.current,kx),y0=gfGet(cur.current,ky),sx=e.clientX,sy=e.clientY,join='drag'+Date.now();let moved=false;
    const lim=(k,val)=>{const [a,b]=gfField(k)[3];return Math.max(a,Math.min(b,Math.round(val)))};
    const dir=el.getAttribute('data-mirror')?-1:1;
    const move=ev=>{const dx=dir*(ev.clientX-sx)/scale,dy=(ev.clientY-sy)/scale;if(!moved&&Math.abs(dx)+Math.abs(dy)<3)return;moved=true;last.current[1]=last.current[0]===join?Date.now():0;write({[kx]:lim(kx,x0+dx),[ky]:lim(ky,y0+dy)},join)};
    const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)};
    addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up)};

  const save=async()=>{sbusy(true);const r=await sb.from('site').upsert({id:1,gf:v||null});sbusy(false);
    if(r.error)return note('Не сохранилось: '+r.error.message+(/column|schema/i.test(r.error.message)?' — выполните в Supabase → SQL Editor: alter table site add column if not exists gf text;':''),1);
    ss(v);await reload();note('Плашка гранд-финала сохранена')};
  const upload=async(k,f)=>{if(!f)return;if(f.size>5e6||!f.type.startsWith('image/'))return note('Нужна картинка до 5 МБ',1);try{write({[k]:await uploadImage(f)})}catch(e){note('Ошибка загрузки: '+e.message,1)}};
  const resetObj=()=>{const p=grp[0]+'.',n={...cfg};Object.keys(n).forEach(k=>k.startsWith(p)&&delete n[k]);push(Object.keys(n).length?JSON.stringify(n):'')};
  const apply=()=>{const n=parseGf(code.trim());if(!code.trim().startsWith('{'))return note('Это не код плашки',1);push(Object.keys(n).length?JSON.stringify(n):'');sc('')};
  const copy=()=>{sc(v||'{}');navigator.clipboard&&navigator.clipboard.writeText(v||'{}').then(()=>note('Код скопирован'),()=>{})};

  const ctl=([name,label,d,type])=>{const k=grp[0]+'.'+name,x=gfGet(cfg,k),ch=x!==d;
    const input=type==='bool'?html`<input type="checkbox" checked=${x} onChange=${e=>write({[k]:e.target.checked})}/>`
      :type==='color'?html`<input type="color" value=${x||'#ffffff'} onInput=${e=>write({[k]:e.target.value},k)}/>`
      :type==='text'?html`<input type="text" maxLength="60" value=${x} onInput=${e=>write({[k]:e.target.value},k)}/>`
      :type==='img'?html`<span class="mhp-r"><input type="file" accept="image/*" onChange=${e=>{upload(k,e.target.files[0]);e.target.value=''}}/>${x&&html`<button type="button" class="b d" onClick=${()=>write({[k]:''})}>Убрать</button>`}</span>`
      :typeof type[0]==='number'?html`<span class="mhp-r"><input type="range" min=${type[0]} max=${type[1]} value=${x} onInput=${e=>write({[k]:+e.target.value},k)}/><input type="number" min=${type[0]} max=${type[1]} value=${x} onChange=${e=>write({[k]:Math.max(type[0],Math.min(type[1],+e.target.value||0))})}/></span>`
      :html`<select value=${x} onChange=${e=>write({[k]:e.target.value})}>${type.map(([a,b])=>html`<option key=${a} value=${a}>${b}</option>`)}</select>`;
    return html`<div class=${'mhp-f'+(ch?' ch':'')} key=${k}><div class="mhp-l"><span>${label}${type==='color'&&!x?' (стандартный)':''}</span>${ch&&html`<button type="button" title="Вернуть стандартное" onClick=${()=>write({[k]:d})}>↺</button>`}</div>${input}</div>`};
  const btn=(l,fn,cls='g',off=false)=>html`<button type="button" class=${'b '+cls} key=${l} disabled=${off} onClick=${fn}>${l}</button>`;
  const chip=(k,l,off)=>html`<button type="button" key=${k} class=${(sel===k?'on':'')+(off?' off':'')} onClick=${()=>setSel(k)}>${l}</button>`;
  return html`<div class="main mhp gfp">
<div class="mhp-top"><h1>Плашка гранд-финала</h1>${dirty&&html`<em>Есть несохранённые изменения</em>`}<span class="mhp-s"></span>${btn('Отменить',()=>step(-1),'g',!h.i)}${btn('Вернуть',()=>step(1),'g',h.i>=h.l.length-1)}${btn(busy?'Сохранение…':'Сохранить',save,'',busy||!dirty)}</div>
${SITE.s_gf==='0'&&html`<div class="warn">Сейчас плашка выключена на сайте: «Настройки сайта» → «Плашка гранд-финала вверху главной».</div>`}
<div class="mhp-bar">
<select value=${id} onChange=${e=>sid(e.target.value)} aria-label="Матч"><option value="">Матч для предпросмотра: финал</option>${[...finals,...pairs.filter(x=>x.stage!=='Grand Final').slice(0,40)].map(x=>html`<option key=${x.id} value=${x.id}>${'№'+x.id+' '+team(x.a).name+' — '+team(x.b).name+(x.stage==='Grand Final'?' (финал)':'')}</option>`)}</select>
<select value=${st} onChange=${e=>sst(e.target.value)} aria-label="Состояние"><option value="">Как в матче</option><option value="up">Не начался</option><option value="live">Пример: идёт</option><option value="fin">Пример: завершён</option></select>
<select value=${bo} onChange=${e=>sbo(e.target.value)} aria-label="Формат"><option value="">Формат матча</option><option value="1">BO1</option><option value="3">BO3</option><option value="5">BO5</option></select>
<select value=${w} onChange=${e=>sw(+e.target.value)} aria-label="Экран"><option value="1100">Компьютер (1100px)</option><option value="900">Узкий экран (900px)</option><option value="390">Телефон (390px)</option></select>
<label><input type="checkbox" checked=${fit} onChange=${e=>sf(e.target.checked)}/> Вписать в экран</label></div>
<div class="mhp-view gfp-view" ref=${box}><div style=${{width:w+'px',margin:'0 auto',zoom:scale}} onPointerDown=${down}>${m?html`<${GfView} m=${m} cfg=${cfg} edit sel=${sel}/>`:html`<p class="hint">Нужен хотя бы один матч с двумя командами.</p>`}</div></div>
<p class="gfp-hint">${phone?'На телефоне раскладка своя: сдвиги не применяются, меняются размеры, цвета и видимость.':'Нажмите на объект в предпросмотре и перетащите мышью. Точные значения — в настройках ниже. Вид до начала матча — «Не начался».'}</p>
<div class="gfp-chips">${GF_OBJ.map(([k,l])=>chip(k,l))}</div>
${roster.map(([T,list])=>html`<div class="gfp-chips" key=${T.id}><span>${T.name}:</span>${list.map(p=>chip('p:'+p.id,p.nick,gfGet(cfg,'p'+p.id+'.hide')))}${!list.length&&html`<em>состав не указан</em>`}</div>`)}
<div class="gfp-head"><b>${grp[1]}</b>${btn('Сбросить этот объект',resetObj)}</div>
<div class="mhp-g">${grp[2].map(ctl)}</div>
<div class="mhp-bar">${btn('Сбросить всё',()=>push(''))}${btn('Копировать код',copy)}<input class="mhp-code" placeholder="Вставьте код плашки" value=${code} onInput=${e=>sc(e.target.value)}/>${btn('Применить код',apply)}</div></div>`};
