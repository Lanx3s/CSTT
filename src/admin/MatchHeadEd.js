/* Редактор плашки матча с живым предпросмотром */
import {useState} from 'react';
import {html} from '../lib/html.js';
import {MS} from '../lib/data.js';
import {uploadImage} from '../lib/auth.js';
import {MH,PRESETS,DEF} from '../lib/matchhead.js';
import {MatchHead} from '../pages/Match.js';

export const MhEd=({v,set})=>{
  let o={};try{o=v?JSON.parse(v):{}}catch(e){}
  const [id,sid]=useState(''),[err,se]=useState(''),m=MS.find(x=>String(x.id)===id)||MS[0];
  const put=(k,x)=>set(JSON.stringify({...DEF,...o,[k]:x}));
  const up=async f=>{if(!f)return;if(f.size>5e6||!f.type.startsWith('image/'))return se('Нужна картинка до 5 МБ');se('');try{put('img',await uploadImage(f))}catch(e){se('Ошибка загрузки: '+e.message)}};
  const ctl=([k,l,d,t])=>{const x=o[k]!=null?o[k]:d;
    if(t==='bool')return html`<label key=${k} class="mhe-b"><input type="checkbox" checked=${x} onChange=${e=>put(k,e.target.checked)}/> ${l}</label>`;
    return html`<label key=${k}><span>${l}${typeof t[0]==='number'?': '+x:''}</span>${t==='color'?html`<input type="color" value=${x} onInput=${e=>put(k,e.target.value)}/>`
      :t==='img'?html`<span class="mhe-i">${x&&html`<button type="button" class="b d" onClick=${()=>put(k,'')}>Убрать картинку</button>`}<input type="file" accept="image/*" onChange=${e=>up(e.target.files[0])}/></span>`
      :typeof t[0]==='number'?html`<input type="range" min=${t[0]} max=${t[1]} value=${x} onInput=${e=>put(k,+e.target.value)}/>`
      :html`<select value=${x} onChange=${e=>put(k,e.target.value)}>${t.map(([a,b])=>html`<option key=${a} value=${a}>${b}</option>`)}</select>`}</label>`};
  return html`<div class="mhe">
<div class="mhe-p">${m?html`<${MatchHead} m=${m} cfg=${v||''}/>`:html`<p class="hint">Добавьте хотя бы один матч, чтобы увидеть предпросмотр.</p>`}</div>
<div class="mhe-t">${PRESETS.map(([n,p])=>html`<button type="button" class="b g" key=${n} onClick=${()=>set(p?JSON.stringify({...DEF,...p}):'')}>${n}</button>`)}
<select value=${id} onChange=${e=>sid(e.target.value)} aria-label="Матч для предпросмотра"><option value="">Матч для предпросмотра</option>${MS.slice(-30).map(x=>html`<option key=${x.id} value=${x.id}>${'№'+x.id+' '+(x.d||'')}</option>`)}</select></div>
${err&&html`<p class="hint">${err}</p>`}
<div class="mhe-g">${MH.map(f=>typeof f==='string'?html`<h5 key=${f}>${f}</h5>`:ctl(f))}</div></div>`};
