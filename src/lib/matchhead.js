/* Настройки плашки матча: хранятся строкой JSON в site.mh (админка → Плашка матча) */
import {useState,useEffect} from 'react';
/* [ключ, подпись, по умолчанию, варианты | [мин,макс] | 'color' | 'img' | 'bool'] ; строка — заголовок раздела */
export const MH=[
 'Дизайн',
 ['design','Дизайн плашки','std',[['std','Обычная'],['glass','Стекло (вариант 10)']]],
 ['gcol','Стекло: цвет свечения','','color'],['gop','Стекло: яркость свечения, %',28,[0,80]],['gfh','Стекло: высота флага, px',170,[90,230]],
 ['gblur','Стекло: размытие, px',22,[0,40]],['grad','Стекло: скругление, px',8,[0,32]],['gmaps','Стекло: счёт по картам',true,'bool'],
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
 'Цвета и фон плашки',
 ['bgc','Цвет плашки','','color',v=>`{background:${v}!important}`],
 ['bc','Цвет рамки','','color',v=>`{border-color:${v}!important}`],
 ['cnm','Названия команд','','color',v=>` .mteam .nm{color:${v}}`],
 ['ctm','Время матча','','color',v=>` .hx-time{color:${v}}`],
 ['cev','Название турнира','','color',v=>` .hx-ev{color:${v}}`],
 ['ccd','Обратный отсчёт','','color',v=>` .mcenter .cd{color:${v}}`],
 ['crk','Место в рейтинге','','color',v=>` .mteam .sb em{color:${v}}`],
 ['blur','Размытие фона, px',0,[0,30],v=>` .mh-bg i{filter:blur(${v}px)}`],
 ['gray','Фон в чёрно-белом, %',0,[0,100],v=>` .mh-bg{filter:grayscale(${v}%)}`],
 'Текст и отступы',
 ['cw','Ширина центра, px',300,[140,520],v=>` .mh-main{grid-template-columns:1fr ${v}px 1fr!important}`],
 ['top','Сдвиг содержимого вниз, px',0,[0,120],v=>` .mh-main{padding-top:${v}px!important}`],
 ['gap','Отступы у команд, px',7,[0,40],v=>` .mteam{gap:${v}px}`],
 ['cgap','Отступы в центре, px',6,[0,30],v=>` .mcenter{gap:${v}px}`],
 ['fdt','Дата, px',12,[8,28],v=>` .hx-date{font-size:${v}px}`],
 ['fev','Турнир, px',13,[8,32],v=>` .hx-ev{font-size:${v}px}`],
 ['fbo','Формат BO, px',15,[8,36],v=>` .hx-st,HEAD .bo{font-size:${v}px}`],
 ['fcd','Отсчёт, px',22,[10,56],v=>` .mcenter .cd{font-size:${v}px}`],
 ['frk','Рейтинг, px',12,[8,32],v=>` .mteam .sb em{font-size:${v}px}`],
 ['wnm','Жирность названий',700,[300,800],v=>` .mteam .nm{font-weight:${Math.round(v/100)*100}}`],
 ['up','Названия заглавными',false,'bool',()=>` .mteam .nm{text-transform:uppercase}`],
 ['lsh','Тень под логотипами',18,[0,60],v=>` .mteam .tlg{filter:drop-shadow(0 ${v}px ${v*1.3}px #0009)}`],
 ['frad','Скругление флага, px',2,[0,24],v=>` .mteam .sb .flag{border-radius:${v}px!important}`],
 ['scd','Обратный отсчёт',true,'bool',()=>` .mcenter .cd{display:none}`],
];
export const mhCss=c=>c?MH.filter(f=>Array.isArray(f)&&f[4]&&c[f[0]]!==f[2]&&/^(#[0-9a-f]{6}|true|false|\d+)$/i.test(String(c[f[0]]))).map(f=>('HEAD'+f[4](c[f[0]])).replace(/HEAD/g,'.mhd.mhx')).join('\n'):'';
export const PRESETS=[['Вариант 10 (стекло)',{design:'glass'}],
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
