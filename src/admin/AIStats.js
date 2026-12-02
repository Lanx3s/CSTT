import {useState,useMemo} from 'react';
import {html} from '../lib/html.js';
import {sb} from '../lib/supabase.js';

const mapsOf=m=>String(m?.maps||'').split(/\n/).map(x=>x.split('|')[0].trim()).filter(Boolean);
const readFile=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(file)});
const cleanJson=s=>{const t=String(s||'').replace(/```(?:json)?/gi,'').trim();const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw new Error('ИИ вернул ответ в неверном формате');return JSON.parse(t.slice(a,b+1))};

export const AIStats=({D,reload,note})=>{
 const [tour,st]=useState(''),[match,sm]=useState(''),[map,smap]=useState(''),[file,sf]=useState(null),[key,sk]=useState(''),[busy,sbsy]=useState(false),[rows,sr]=useState([]),[raw,sraw]=useState(''),[err,se]=useState('');
 const tours=D.tournaments||[],matches=(D.matches||[]).filter(m=>!tour||String(m.tour)===String(tour));
 const selected=matches.find(m=>String(m.id)===String(match));
 const teams=[...(D.teams||[])],players=(D.players||[]);
 const teamA=teams.find(t=>t.id===selected?.a),teamB=teams.find(t=>t.id===selected?.b);
 const roster=players.filter(p=>p.team===selected?.a||p.team===selected?.b);
 const teamLabel=p=>p.team===selected?.a?(teamA?.tag||teamA?.name||'Team A'):(teamB?.tag||teamB?.name||'Team B');
 const maps=selected?(mapsOf(selected).length?mapsOf(selected):(D.maps||[]).map(x=>x.name).filter(Boolean)):[];
 const analyze=async()=>{
  se('');sr([]);
  if(!key.trim())return se('Введите Gemini API key. Ключ используется только в этой сессии и не сохраняется.');
  if(!selected)return se('Сначала выберите матч.');
  if(!map)return se('Выберите карту матча.');
  if(!file)return se('Загрузите скриншот табло.');
  if(!roster.length)return se('У выбранных команд не найдены игроки в базе CSTT.');
  sbsy(true);
  try{
   const base64=await readFile(file);
   const names=roster.map(p=>({nickname:p.nick,team:teamLabel(p)}));
   const prompt=`Ты — система распознавания статистики Counter-Strike 2. Проанализируй скриншот табло после карты ${map}. Извлеки только значения, которые реально видны на изображении. Игроки CSTT и команды: ${JSON.stringify(names)}. Сопоставляй ники максимально точно, не выдумывай игроков. Верни строго JSON без Markdown в формате {"players":[{"nickname":"точный ник из списка","k":0,"d":0,"a":0,"hs":0,"adr":null,"kast":null,"rt":null,"confidence":0.0}]}. k=убийства, d=смерти, a=ассисты, hs=процент попаданий в голову. adr, kast и rt заполняй только если они действительно отображены на скриншоте, иначе null. Не добавляй игроков, которых нет в списке. Не угадывай нечитаемые цифры: используй null. confidence от 0 до 1.`;
   const res=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key='+encodeURIComponent(key.trim()),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt},{inline_data:{mime_type:file.type||'image/png',data:base64}}]}],generationConfig:{temperature:0,responseMimeType:'application/json'}})});
   const body=await res.json();if(!res.ok)throw new Error(body?.error?.message||'Ошибка Gemini API');
   const text=body?.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('')||'';
   const parsed=cleanJson(text),found=parsed.players||[];
   const normalized=found.map(x=>{const p=roster.find(y=>y.nick.toLowerCase()===String(x.nickname||'').toLowerCase())||roster.find(y=>y.nick.toLowerCase().replace(/[^a-z0-9]/g,'')===String(x.nickname||'').toLowerCase().replace(/[^a-z0-9]/g,''));return p?{player:p.id,nick:p.nick,team:teamLabel(p),k:x.k,d:x.d,a:x.a,hs:x.hs,adr:x.adr,kast:x.kast,rt:x.rt,confidence:x.confidence??0.5}:null}).filter(Boolean);
   if(!normalized.length)throw new Error('Не удалось сопоставить игроков. Попробуйте скриншот крупнее и чётче.');
   sr(normalized);sraw(text);
  }catch(e){se(e.message||'Не удалось распознать изображение')}
  finally{sbsy(false)}
 };
 const setVal=(i,k,v)=>sr(old=>old.map((r,j)=>j===i?{...r,[k]:v===''?null:Number(v)}:r));
 const save=async()=>{
  if(!rows.length)return;
  sbsy(true);try{
   for(const r of rows){
    const payload={match:Number(match),player:r.player,map:map,k:r.k==null?null:Number(r.k),d:r.d==null?null:Number(r.d),a:r.a==null?null:Number(r.a),hs:r.hs==null?null:Number(r.hs),adr:r.adr==null?null:Number(r.adr),kast:r.kast==null?null:Number(r.kast),rt:r.rt==null?null:Number(r.rt)};
    const old=await sb.from('pstats').select('id').eq('match',payload.match).eq('player',payload.player).eq('map',payload.map).maybeSingle();
    if(old.error)throw old.error;
    const result=old.data?await sb.from('pstats').update(payload).eq('id',old.data.id):await sb.from('pstats').insert(payload);
    if(result.error)throw result.error;
   }
   await reload();note('Статистика сохранена для '+rows.length+' игроков.');sr([]);
  }catch(e){se('Ошибка сохранения: '+e.message)}
  finally{sbsy(false)}
 };
 return html`<div class="ai-stats">
 <h1>AI Match Stats</h1>
 <p class="hint">Загрузите табло CS2 — ИИ распознает игроков и показатели, сопоставит их с составами CSTT и подготовит статистику к сохранению.</p>
 <div class="ai-warning"><b>Важно:</b> для распознавания используется Gemini Vision API. API-ключ вводится вручную и не сохраняется сайтом. Для публичного продакшена рекомендуется перенести ключ в защищённую серверную функцию.</div>
 <div class="fm ai-controls">
  <label class="wide">Gemini API key<input type="password" value=${key} onInput=${e=>sk(e.target.value)} placeholder="Вставьте API key"/></label>
  <label>Турнир<select value=${tour} onChange=${e=>{st(e.target.value);sm('');smap('');sr([])}}><option value="">Все турниры</option>${tours.map(t=>html`<option value=${t.id}>${t.n}</option>`)}</select></label>
  <label>Матч<select value=${match} onChange=${e=>{sm(e.target.value);smap('');sr([])}}><option value="">Выберите матч</option>${matches.map(m=>{const a=teams.find(t=>t.id===m.a),b=teams.find(t=>t.id===m.b);return html`<option value=${m.id}>${a?.tag||a?.name||'?'} — ${b?.tag||b?.name||'?'} · ${m.d||'без даты'} · #${m.id}</option>`})}</select></label>
  <label>Карта<select value=${map} onChange=${e=>smap(e.target.value)}><option value="">Выберите карту</option>${maps.map(m=>html`<option value=${m}>${m}</option>`)}</select></label>
  <label class="wide">Скриншот табло CS2<input type="file" accept="image/png,image/jpeg,image/webp" onChange=${e=>{sf(e.target.files?.[0]||null);sr([])}}/></label>
 </div>
 ${file&&html`<div class="ai-preview"><img src=${URL.createObjectURL(file)} alt="Предпросмотр скриншота"/><span>${file.name}</span><button class="b g" onClick=${()=>sf(null)}>Убрать</button></div>`}
 <div class="sv"><button class="b" disabled=${busy} onClick=${analyze}>${busy?'Обработка…':'✦ Распознать статистику'}</button></div>
 ${err&&html`<div class="warn">${err}</div>`}
 ${rows.length>0&&html`<h3 class="ad-h">Результат распознавания · ${rows.length} игроков</h3><p class="hint">Проверьте значения перед сохранением. Низкая уверенность отмечена предупреждением; пустые значения не будут придуманы.</p>
 <div class="ai-table-wrap"><table class="ai-table"><thead><tr><th>Команда</th><th>Игрок</th><th>K</th><th>D</th><th>A</th><th>HS %</th><th>ADR</th><th>KAST %</th><th>Rating</th><th>Уверенность</th></tr></thead><tbody>${rows.map((r,i)=>html`<tr><td>${r.team}</td><td><b>${r.nick}</b></td>${['k','d','a','hs','adr','kast','rt'].map(k=>html`<td><input type="number" step="any" value=${r[k]??''} placeholder="—" onChange=${e=>setVal(i,k,e.target.value)}/></td>`)}<td>${Math.round((r.confidence||0)*100)}% ${r.confidence<0.7?'⚠':''}</td></tr>`)}</tbody></table></div>
 <div class="sv"><button class="b" disabled=${busy} onClick=${save}>Сохранить статистику</button><button class="b g" onClick=${()=>sr([])}>Отменить</button></div>`}
 </div>`;
};
