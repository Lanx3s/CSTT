/* Настройки плашки матча: хранятся строкой JSON в site.mh (админка → Настройки сайта) */
import {useState,useEffect} from 'react';
/* [ключ, подпись, по умолчанию, варианты | [мин,макс] | 'color' | 'img' | 'bool'] ; строка — заголовок раздела */
export const MH=[
 'Плашка',
 ['box','Вид','card',[['card','Карточка'],['flat','Только фон, без рамки и тени'],['none','Убрать плашку совсем']]],
 ['h','Высота, px',236,[160,460]],['pad','Внутренний отступ, px',24,[0,60]],['rad','Скругление, px',30,[0,60]],['bw','Рамка, px',1,[0,6]],
 ['stripe','Цветная полоса команд','none',[['none','Нет'],['top','Сверху'],['bottom','Снизу'],['sides','По бокам']]],
 'Фон',
 ['bg','Что за командами','glow',[['glow','Свечение'],['flag','Флаги стран'],['logo','Крупные логотипы'],['split','Заливка двумя цветами'],['image','Своя картинка'],['plain','Чистый фон']]],
 ['src','Откуда брать цвет','team',[['team','Цвет команды'],['logo','Из логотипа'],['custom','Свои цвета']]],
 ['ca','Свой цвет слева','#d4141c','color'],['cb','Свой цвет справа','#2f6fb8','color'],
 ['op','Яркость фона, %',30,[0,100]],['size','Размер свечения / флага / лого, %',55,[20,100]],['fade','Мягкость краёв, %',80,[0,100]],
 ['img','Картинка фона','','img'],
 'Размеры',
 ['logo','Логотипы, px',92,[32,200]],['name','Названия, px',18,[11,40]],['time','Время, px',54,[20,100]],['score','Счёт, px',34,[18,80]],['flag','Флаг внизу, px (высота)',16,[8,48]],
 ['layout','Расположение команды','column',[['column','Лого над названием'],['row','Лого сбоку от названия']]],
 'Что показывать',
 ['sflag','Флаг внизу',true,'bool'],['srank','Место в рейтинге',true,'bool'],['slogo','Логотипы',true,'bool'],['sname','Названия команд',true,'bool'],['sdate','Дата',true,'bool'],['stour','Название турнира',true,'bool'],['sbo','Формат BO',true,'bool'],
];
export const PRESETS=[
 ['Как было',null],
 ['Флаги вместо свечения',{bg:'flag',sflag:false,op:35,size:50}],
 ['Крупные лого',{bg:'logo',op:14,size:45,rad:8}],
 ['Строгая HLTV',{bg:'plain',rad:4,stripe:'bottom',layout:'row',logo:64,h:170,time:40}],
 ['Дуэль цветов',{bg:'split',src:'logo',op:35,rad:16}],
];
export const DEF=Object.fromEntries(MH.filter(Array.isArray).map(f=>[f[0],f[2]]));
export const parseMh=s=>{try{const o=s?JSON.parse(s):null;return o&&Object.keys(o).length?{...DEF,...o}:null}catch(e){return null}};

/* средний насыщенный цвет логотипа; если картинку нельзя прочитать — null (берётся цвет команды) */
export const useLogoColor=(url,on)=>{const [c,set]=useState(null);
  useEffect(()=>{set(null);if(!on||!url)return;let live=true;const im=new Image();im.crossOrigin='anonymous';
    im.onload=()=>{try{const cv=document.createElement('canvas');cv.width=cv.height=40;const g=cv.getContext('2d');g.drawImage(im,0,0,40,40);
      const d=g.getImageData(0,0,40,40).data;let R=0,G=0,B=0,W=0;
      for(let i=0;i<d.length;i+=4){if(d[i+3]<128)continue;const sat=Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2]),w=(sat/255)**2;R+=d[i]*w;G+=d[i+1]*w;B+=d[i+2]*w;W+=w}
      if(live&&W>2)set('#'+[R,G,B].map(v=>Math.round(v/W).toString(16).padStart(2,'0')).join(''))}catch(e){}};
    im.src=url;return()=>{live=false}},[url,on]);
  return c};
