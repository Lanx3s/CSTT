/* Зал славы в левой колонке главной: компактная строка с последним чемпионом.
   Клик по строке открывает зал на этом турнире, стрелки ‹ › листают чемпионов. */
import {useState,useMemo} from 'react';
import {html} from '../lib/html.js';
import {lang} from '../lib/i18n.js';
import {TeamLogo} from './common.js';
import {editions,yearOf} from '../pages/Hall.js';

export const HallWidget=()=>{
  const ru=lang==='ru',E=useMemo(editions,[]),[i,si]=useState(0);
  if(!E.length)return null;
  const e=E[i],o=e.o,w=e.w,y=yearOf(o),go=n=>si((n+E.length)%E.length);
  return html`<div class="hw"><a class="hw-m" href=${'#/hall/'+o.id} key=${o.id} title=${(ru?'Зал славы: ':'Hall of Fame: ')+o.n}>
<span class="hw-lg"><${TeamLogo} x=${w} s=${24}/></span>
<span class="hw-t"><small>★ ${ru?'Чемпион':'Champion'}${y?' · '+y:''}</small><b>${w.name}</b></span></a>
${E.length>1&&html`<span class="hw-nv"><button type="button" onClick=${()=>go(i-1)} aria-label=${ru?'Предыдущий чемпион':'Previous champion'}>‹</button><button type="button" onClick=${()=>go(i+1)} aria-label=${ru?'Следующий чемпион':'Next champion'}>›</button></span>`}</div>`};
