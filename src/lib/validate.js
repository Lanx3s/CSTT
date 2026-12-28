/* Правила проверки заявок. Те же правила продублированы на сервере (supabase/schema.sql: cstt_bad, cstt_pii, submit_team_app) —
   браузерная проверка нужна только для удобства, окончательное решение принимает база. */

/* ---- запрещённые слова: сравнение без регистра, без пробелов/знаков, с заменой 0→o, 1→i, 3→e, 4→a, 5→s, 7→t, 8→b, @→a, $→s ---- */
const LEET={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b','@':'a','$':'s'};
export const norm=t=>String(t==null?'':t).toLowerCase().replace(/[0134578@$]/g,c=>LEET[c]).replace(/[^a-zа-яё]/g,'');
const BAD=/(fuck|fuk|shit|bitch|cunt|nigg|fagg|retard|whore|slut|nazi|hitler|porn|rapist|pedoph|kkk|хуй|хуе|хуя|хуи|пизд|ебан|ебат|ебал|бляд|блят|мудак|мудил|гандон|пидор|пидар|пидр|залуп|шлюх|дроч|нацист|сучк|сука|ублюд|говн|чурк|хохл)/;
export const isBad=t=>BAD.test(norm(t));
/* личные данные: почта, @ник, ссылки, телефоны */
const PII=/(@[a-z0-9_.]+|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|https?:\/\/|www\.|t\.me\/|discord\.gg|vk\.com|\+?[0-9][0-9 ().-]{8,}[0-9])/i;
export const hasPii=t=>PII.test(String(t||''));

/* Steam ID: принимаем SteamID64 (17 цифр), STEAM_0:1:123, [U:1:123] и ссылку steamcommunity.com/profiles/…; храним SteamID64 */
const B64=76561197960265728n;
export const toSteam64=x=>{x=String(x||'').trim();let m;
  if(/^7656119\d{10}$/.test(x))return x;
  if((m=x.match(/^STEAM_[0-5]:([01]):(\d{1,10})$/i)))return String(B64+BigInt(m[2])*2n+BigInt(m[1]));
  if((m=x.match(/^\[?U:1:(\d{1,10})\]?$/i)))return String(B64+BigInt(m[1]));
  if((m=x.match(/steamcommunity\.com\/profiles\/(7656119\d{10})/i)))return m[1];
  return ''};
export const ROLES=['IGL','AWPer','Entry','Support','Lurker','Rifler','Anchor'];
export const LIM={logoMB:5,photoMB:5,minPx:200,maxPx:6000,types:['image/png','image/webp'],about:600,subs:7};

const RU=(ru,en)=>ru; /* сообщения на русском; сайт двуязычный, но форма заявок — для СНГ-комьюнити */

/* ---- поля: каждая функция возвращает текст ошибки или '' ---- */
export const V={
  name:v=>{v=String(v||'').trim();if(!/^[A-Za-z0-9]+( [A-Za-z0-9]+)*$/.test(v)||v.length<2||v.length>32)return 'Название: 2–32 символа, только латиница, цифры и пробелы';if(isBad(v))return 'Название содержит недопустимые слова';return ''},
  tag:v=>{v=String(v||'').trim();if(!/^[A-Za-z0-9]{2,4}$/.test(v))return 'Сокращение — строго от 2 до 4 символов (латиница и цифры)';if(isBad(v))return 'Сокращение содержит недопустимые слова';return ''},
  cc:v=>{v=String(v||'').trim();return v===''||/^[A-Za-z]{2}$/.test(v)?'':'Код страны — две латинские буквы (RU, EU, UA…)'},
  coach:v=>{v=String(v||'').trim();if(!v)return '';if(v.length>60||!/^[A-Za-zА-Яа-яЁё'’.-]+ [«"“]?[A-Za-z0-9_]+[»"”]? [A-Za-zА-Яа-яЁё'’.-]+$/.test(v)||isBad(v))return 'Тренер: формат Имя «Ник» Фамилия';return ''},
  about:v=>{v=String(v||'').trim();if(!v)return '';if(v.length>LIM.about)return 'Описание — не больше '+LIM.about+' символов';if(isBad(v))return 'Описание содержит недопустимые слова';if(hasPii(v))return 'В описании нельзя указывать почту, телефоны, ссылки и личные контакты';return ''},
  color:v=>{v=String(v||'').trim();return !v||/^#[0-9A-Fa-f]{6}$/.test(v)?'':'Цвет: формат #RRGGBB'},
  discord:v=>{v=String(v||'').trim();if(!v)return 'Укажите Discord никнейм';return /^(?!.*\.\.)[a-z0-9_.]{2,32}$/.test(v)?'':'Discord: 2–32 символа — латиница, цифры, _ и точка (не две подряд)'},
  elo:(v,req)=>{v=String(v==null?'':v).trim();if(!v)return req?'Укажите AVG ELO основного состава':'';if(!/^\d{3,4}$/.test(v)||+v<100||+v>6000)return 'ELO — число от 100 до 6000';return ''},
  nick:v=>{v=String(v||'').trim();if(!/^[A-Za-z0-9_]{2,20}$/.test(v))return 'Ник: 2–20 символов, только латиница, цифры и _';if(isBad(v))return 'Ник содержит недопустимые слова';return ''},
  role:v=>/^[A-Za-z ]{2,16}$/.test(String(v||'').trim())?'':'Выберите игровую роль',
  pname:v=>{v=String(v||'').trim();if(!v)return '';if(!/^[A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё '’.-]{0,38}$/.test(v)||isBad(v))return 'Имя и фамилия — только буквы (без цифр и контактов)';return ''},
  steam:v=>!String(v||'').trim()||toSteam64(v)?'':'Steam ID указан неверно: SteamID64 (17 цифр, начинается с 7656119…), STEAM_0:1:… или ссылку steamcommunity.com/profiles/…',
  age:v=>{v=String(v==null?'':v).trim();if(!v)return '';return /^\d{1,2}$/.test(v)&&+v>=10&&+v<=60?'':'Возраст — от 10 до 60'},
};

/* ---- файл-картинка: формат, размер, габариты и ПРОЗРАЧНЫЙ ФОН (изображения в заявке должны быть без фона). Файл уходит в хранилище как есть, без пережатия ---- */
const NOBG='Фон не прозрачный: нужен PNG или WebP без фона (вырезанный логотип или игрок).';
/* анализ альфа-канала в уменьшенной копии: прозрачные углы и доля прозрачных пикселей */
export const analyzeAlpha=im=>{
  const k=Math.min(1,320/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(8,Math.round(im.naturalWidth*k)),h=Math.max(8,Math.round(im.naturalHeight*k));
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,w,h);
  const d=g.getImageData(0,0,w,h).data;let tr=0;for(let i=3;i<d.length;i+=4)if(d[i]<16)tr++;
  const bk=Math.max(3,Math.round(Math.min(w,h)*.04)),corner=(cx,cy)=>{let a=0,n=0;for(let y=0;y<bk;y++)for(let x=0;x<bk;x++){a+=d[((cy+y)*w+cx+x)*4+3];n++}return a/n};
  const tc=[corner(0,0),corner(w-bk,0),corner(0,h-bk),corner(w-bk,h-bk)].filter(a=>a<24).length,frac=tr/(w*h);
  return {frac,corners:tc,ok:tc>=2&&frac>=.01}};
export const checkImage=(file,mb=5)=>new Promise(res=>{
  if(!file)return res({ok:false,err:'Файл не выбран'});
  if(file.size>mb*1048576)return res({ok:false,err:'Файл больше '+mb+' МБ'});
  if(file.type==='image/jpeg')return res({ok:false,bg:true,err:'JPEG не поддерживает прозрачность. Загрузите PNG или WebP без фона — или уберите фон автоматически.'});
  if(!LIM.types.includes(file.type))return res({ok:false,err:'Формат: только PNG или WebP с прозрачным фоном'});
  const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const w=im.naturalWidth,h=im.naturalHeight;
    if(w<LIM.minPx||h<LIM.minPx){URL.revokeObjectURL(u);return res({ok:false,err:'Слишком маленькая картинка: минимум '+LIM.minPx+'×'+LIM.minPx+' px (у вас '+w+'×'+h+')'})}
    if(w>LIM.maxPx||h>LIM.maxPx){URL.revokeObjectURL(u);return res({ok:false,err:'Слишком большая картинка: максимум '+LIM.maxPx+' px'})}
    let a;try{a=analyzeAlpha(im)}catch(e){a={ok:true}}
    if(!a.ok){URL.revokeObjectURL(u);return res({ok:false,bg:true,err:NOBG+' Или уберите фон автоматически (если он однотонный).'})}
    res({ok:true,url:u,w,h})};
  im.onerror=()=>{URL.revokeObjectURL(u);res({ok:false,err:'Не удалось прочитать картинку — файл повреждён'})};
  im.src=u});
/* автоматическое удаление однотонного фона: заливка от краёв по цвету фона, мягкая кромка; результат — PNG без потери качества */
export const removeBg=file=>new Promise(res=>{
  const u=URL.createObjectURL(file),im=new Image();
  im.onerror=()=>{URL.revokeObjectURL(u);res({ok:false,err:'Не удалось прочитать картинку'})};
  im.onload=()=>{try{
    const k=Math.min(1,4096/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.round(im.naturalWidth*k),h=Math.round(im.naturalHeight*k);
    const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,w,h);URL.revokeObjectURL(u);
    const id=g.getImageData(0,0,w,h),d=id.data,N=w*h;
    /* цвет фона = самый частый цвет по рамке */
    const hist=new Map(),px=(x,y)=>{const i=(y*w+x)*4;if(d[i+3]<200)return;const key=(d[i]>>4)<<8|(d[i+1]>>4)<<4|(d[i+2]>>4),o=hist.get(key)||[0,0,0,0];o[0]++;o[1]+=d[i];o[2]+=d[i+1];o[3]+=d[i+2];hist.set(key,o)};
    for(let x=0;x<w;x++){px(x,0);px(x,h-1)}for(let y=0;y<h;y++){px(0,y);px(w-1,y)}
    let best=null,tot=0;hist.forEach(o=>{tot+=o[0];if(!best||o[0]>best[0])best=o});
    if(!best||best[0]/tot<.6)return res({ok:false,err:'Фон не однотонный — автоматически убрать его нельзя. Загрузите готовый PNG/WebP без фона (например, через remove.bg).'});
    const br=best[1]/best[0],bg=best[2]/best[0],bb=best[3]/best[0],T=34,T2=T*T,S2=(T*1.9)*(T*1.9);
    const dist=i=>{const a=d[i*4]-br,b=d[i*4+1]-bg,c2=d[i*4+2]-bb;return a*a+b*b+c2*c2};
    const vis=new Uint8Array(N),st=new Int32Array(N);let sp=0;
    const tryp=i=>{if(!vis[i]&&(d[i*4+3]<10||dist(i)<=T2)){vis[i]=1;st[sp++]=i}};
    for(let x=0;x<w;x++){tryp(x);tryp((h-1)*w+x)}for(let y=0;y<h;y++){tryp(y*w);tryp(y*w+w-1)}
    while(sp){const i=st[--sp],x=i%w,y=(i/w)|0;d[i*4+3]=0;if(x>0)tryp(i-1);if(x<w-1)tryp(i+1);if(y>0)tryp(i-w);if(y<h-1)tryp(i+w)}
    /* мягкая кромка: пиксели рядом с фоном, чуть отличающиеся от него, становятся полупрозрачными */
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(vis[i])continue;
      if((x>0&&vis[i-1])||(x<w-1&&vis[i+1])||(y>0&&vis[i-w])||(y<h-1&&vis[i+w])){const dd=dist(i);if(dd<=S2){const a=Math.max(0,Math.min(1,(Math.sqrt(dd)-T)/(T*.9)));d[i*4+3]=Math.min(d[i*4+3],Math.round(255*a))}}}
    g.putImageData(id,0,0);
    c.toBlob(b=>{if(!b)return res({ok:false,err:'Не удалось сохранить результат'});const nm=(file.name||'image').replace(/\.[^.]+$/,'')+'-nobg.png';res({ok:true,file:new File([b],nm,{type:'image/png'}),scaled:k<1})},'image/png');
  }catch(e){res({ok:false,err:'Не удалось обработать картинку'})}};
  im.src=u});

/* ---- вся заявка ---- */
export const emptyPlayer=sub=>({nick:'',discord:'',role:'',cc:'',name:'',age:'',elo:'',steam:'',photo:null,sub:!!sub});
export const NMAIN={'5x5':5,'2x2':2},NSUB={'5x5':LIM.subs,'2x2':3};
export const emptyApp=(mode='5x5')=>({mode,tg:'',ds:'',name:'',tag:'',cc:'',coach:'',logo:null,col:'',col2:'',elo:'',about:'',players:Array.from({length:NMAIN[mode]},()=>emptyPlayer(false))});
/* возвращает {поле: ошибка}; пустой объект — всё в порядке */
export const validateApp=a=>{
  const E={},set=(k,m)=>{if(m)E[k]=m};
  set('name',V.name(a.name));set('tag',V.tag(a.tag));set('cc',V.cc(a.cc));set('coach',V.coach(a.coach));set('about',V.about(a.about));
  set('col',a.col?V.color(a.col):'Выберите основной цвет');set('col2',a.col2?V.color(a.col2):'Выберите дополнительный цвет');
  const mains=a.players.filter(p=>!p.sub),all5=mains.length===(NMAIN[a.mode]||5)&&mains.every(p=>String(p.elo||'').trim());
  set('elo',V.elo(a.elo,!all5));
  if(!a.logo)E.logo='Загрузите логотип команды';
  const seen=new Set(),seenS=new Set(),seenD=new Set();
  a.players.forEach((p,i)=>{const k='p'+i+'.',m=(f,e)=>{if(e)E[k+f]=e};
    m('nick',V.nick(p.nick));m('role',V.role(p.role));m('cc',V.cc(p.cc));m('name',V.pname(p.name));m('age',V.age(p.age));m('elo',V.elo(p.elo,false));
    m('steam',V.steam(p.steam));m('discord',V.discord(p.discord));
    const dc=String(p.discord||'').trim();if(dc){if(seenD.has(dc))E[k+'discord']='Этот Discord уже указан у другого игрока';seenD.add(dc)}
    const n=String(p.nick||'').trim().toLowerCase();if(n){if(seen.has(n))E[k+'nick']='Этот ник уже указан';seen.add(n)}
    const s64=toSteam64(p.steam);if(s64){if(seenS.has(s64))E[k+'steam']='Этот Steam ID уже указан у другого игрока';seenS.add(s64)}});
  if(!/^[A-Za-z0-9_]{5,32}$/.test(a.tg||''))E.tg='Telegram: 5–32 символа, латиница, цифры и _';
  if(!/^(?!.*\.\.)[a-z0-9_.]{2,32}$/.test(a.ds||''))E.ds='Discord: 2–32 символа, латиница, цифры, _ и точка';
  const ms=NSUB[a.mode]!=null?NSUB[a.mode]:LIM.subs;if(a.players.filter(p=>p.sub).length>ms)E.players='Запасных — не больше '+ms;
  return E};
/* данные для отправки в базу */
export const toPayload=(a,key)=>({key,tg:(a.tg||'').trim(),ds:(a.ds||'').trim(),mode:a.mode==='2x2'?'2x2':'5x5',name:a.name.trim(),tag:a.tag.trim().toUpperCase(),cc:(a.cc||'').trim().toUpperCase()||'EU',coach:(a.coach||'').trim(),logo:a.logo,col:a.col||'',col2:a.col2||'',elo:String(a.elo||'').trim(),about:(a.about||'').trim(),
  players:a.players.map(p=>({nick:p.nick.trim(),discord:(p.discord||'').trim(),role:p.role.trim(),cc:(p.cc||'').trim().toUpperCase()||'EU',name:(p.name||'').trim(),age:String(p.age||'').trim(),elo:String(p.elo||'').trim(),steam:toSteam64(p.steam),photo:p.photo,sub:!!p.sub}))});
