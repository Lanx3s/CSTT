/* Зал славы в левой колонке главной: последний чемпион, переключатель изданий, ссылка в зал */
import {useState,useMemo} from 'react';
import {html} from '../lib/html.js';
import {lang} from '../lib/i18n.js';
import {TeamLogo,PlayerPic} from './common.js';
import {editions,details,Cup} from '../pages/Hall.js';

export const HallWidget=()=>{
  const ru=lang==='ru',E=useMemo(editions,[]),[i,si]=useState(0);
  if(!E.length)return null;
  const e=E[i],d=details(e),o=e.o,w=e.w,go=n=>si((n+E.length)%E.length);
  return html`<div class="hw"><div class="hw-bg" aria-hidden="true"><i>${d.bgyear||''}</i></div>
<div class="hw-h"><span><b>★</b> ${ru?'Зал славы':'Hall of Fame'}</span>${E.length>1&&html`<span class="hw-nv"><button type="button" onClick=${()=>go(i-1)} aria-label="‹">‹</button><em>${i+1}/${E.length}</em><button type="button" onClick=${()=>go(i+1)} aria-label="›">›</button></span>`}</div>
<a class="hw-b" href=${'#/hall/'+o.id} key=${o.id}>
<span class="hw-cup">${o.trophy?html`<img src=${o.trophy} alt=""/>`:html`<${Cup}/>`}</span>
<span class="hw-k">${ru?'Чемпион':'Champion'}${d.year?' · '+d.year:''}</span>
<span class="hw-tm"><${TeamLogo} x=${w} s=${34}/><b>${w.name}</b></span>
<span class="hw-tn">${o.n}</span>
${d.roster.length>0&&html`<span class="hw-ros">${d.roster.slice(0,5).map(p=>html`<span class="hw-p" key=${p.id} title=${p.nick}><${PlayerPic} p=${p}/></span>`)}</span>`}
</a>
<a class="hw-go" href="#/hall">${ru?'Открыть зал славы':'Enter the hall'} →</a></div>`};
