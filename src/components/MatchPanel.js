/* Панель матча: настройки, цвет команды из логотипа и редактор для админки */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';
import {SITE} from '../lib/data.js';

export const MHD={mode:'glow',color:'logo',h:240,logo:92,time:48,r:16,glow:42,flag:38,row:'plain',sfl:'1',srk:'1',fw:30,fh:20,fr:3,ffit:'cover',bgw:44,bgfit:'cover',bgpos:'center'};
export const mhdCfg=()=>{try{return {...MHD,...JSON.parse(SITE.mhd||'{}')}}catch(e){return MHD}};

const cache={};
const dominant=src=>cache[src]||(cache[src]=new Promise(res=>{
  const im=new Image();im.crossOrigin='anonymous';
  im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=40;const g=c.getContext('2d');g.drawImage(im,0,0,40,40);
    const d=g.getImageData(0,0,40,40).data,B={};
    for(let i=0;i<d.length;i+=4){const [r,gr,b,a]=[d[i],d[i+1],d[i+2],d[i+3]],mx=Math.max(r,gr,b),mn=Math.min(r,gr,b);if(a<200||mx<60||(mx-mn)/mx<.4)continue;
      const k=[r,gr,b].map(v=>v>>6).join(),x=B[k]||(B[k]=[0,0,0,0]);x[0]+=r;x[1]+=gr;x[2]+=b;x[3]++}
    const top=Object.values(B).sort((p,q)=>q[3]-p[3])[0];
    res(top&&top[3]>12?`rgb(${top.slice(0,3).map(v=>Math.round(v/top[3])).join(',')})`:null)}catch(e){res(null)}};
  im.onerror=()=>res(null);im.src=src}));

/* цвет стороны: из логотипа (если он цветной) или из настроек команды */
export const useTeamColor=(T,from)=>{
  const [c,sc]=useState(null);
  useEffect(()=>{let on=true;sc(null);if(from==='logo'&&T.logo)dominant(T.logo).then(v=>on&&sc(v));return()=>{on=false}},[T.logo,from]);
  return c||T.col||'#4f4f50'};

export const MatchPanelEd=({match,Head,reload,note})=>{
  const [c,sc]=useState(mhdCfg),set=(k,v)=>sc(x=>({...x,[k]:v}));
  const save=async()=>{if(!sb)return note('Нет подключения к базе',1);const {error}=await sb.from('site').upsert({id:SITE.id||1,mhd:JSON.stringify(c)});if(error)return note('Ошибка: '+error.message+' — выполните новый supabase/schema.sql',1);await reload();note('Панель матча сохранена')};
  const sel=(k,l,o)=>html`<label>${l}<select value=${c[k]} onChange=${e=>set(k,e.target.value)}>${o.map(([v,n])=>html`<option key=${v} value=${v}>${n}</option>`)}</select></label>`,
    num=(k,l,a,b)=>html`<label>${l}: ${c[k]}<input type="range" min=${a} max=${b} value=${c[k]} onInput=${e=>set(k,+e.target.value)}/></label>`;
  return html`<div><h1>Панель матча</h1><div class="gen"><div class="mp-grid">
${sel('mode','Фон сторон',[['glow','Свечение'],['flags','Флаги'],['both','Флаги и свечение']])}
${sel('color','Цвет свечения',[['logo','Из логотипа'],['team','Из настроек команды']])}
${num('h','Высота',180,380)}${num('logo','Размер логотипа',48,160)}${num('time','Размер времени и даты',28,80)}${num('r','Скругление',0,40)}${num('glow','Яркость свечения',0,80)}</div>
<h4>Строка под командой</h4><div class="mp-grid">${sel('row','Подложка',[['plain','Без подложки'],['box','С подложкой'],['hide','Убрать строку совсем']])}${sel('sfl','Маленький флаг',[['1','Показывать'],['0','Скрыть']])}${sel('srk','Место в рейтинге',[['1','Показывать'],['0','Скрыть']])}
${num('fw','Ширина флага',16,80)}${num('fh','Высота флага',10,54)}${num('fr','Скругление флага',0,27)}${sel('ffit','Изображение флага',[['cover','Заполнить рамку'],['contain','Показать целиком'],['fill','Растянуть']])}</div>
<h4>Большие флаги на фоне</h4><div class="mp-grid">${num('flag','Яркость',5,100)}${num('bgw','Ширина, %',20,50)}${sel('bgfit','Изображение',[['cover','Заполнить'],['contain','Показать целиком'],['100% 100%','Растянуть']])}${sel('bgpos','Положение',[['center','По центру'],['top','Верх'],['bottom','Низ'],['left','Левый край'],['right','Правый край']])}</div>
<div class="tools"><button class="b" onClick=${save}>Сохранить</button><button class="b g" onClick=${()=>sc(MHD)}>Сбросить</button></div></div>
${match?html`<${Head} m=${match} cfg=${c}/>`:html`<p class="hint">Для предпросмотра создайте хотя бы один матч.</p>`}</div>`};
