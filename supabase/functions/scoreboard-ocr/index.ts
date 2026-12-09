/* CSTT · распознавание таблицы статистики карты по скриншоту
   Edge Function Supabase. Принимает скриншот итоговой таблицы одной карты и список известных ников,
   просит ИИ (Gemini или Claude) прочитать строки игроков и возвращает проверенный JSON.
   Вызывается только администратором из админки (Статистика по картам → «Распознать скриншот»).
   Секреты: ОДИН из ключей — GEMINI_API_KEY (бесплатный уровень Google) или ANTHROPIC_API_KEY (платный).
   Те же секреты, что у функции ai-watch: если она уже настроена, новые секреты не нужны.
   Необязательно: AI_PROVIDER (gemini|anthropic), GEMINI_MODEL (по умолчанию gemini-2.5-flash), AI_MODEL (Claude, по умолчанию claude-haiku-5-5).
   SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY Supabase подставляет сам. */
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';

const env=(k:string)=>Deno.env.get(k)||'';
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type'};
const json=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{...CORS,'content-type':'application/json'}});
const MAX_B64=7_000_000;   /* ~5 МБ картинки */

const SYSTEM=`Ты читаешь скриншот итоговой таблицы статистики ОДНОЙ карты Counter-Strike 2 (FACEIT, FASTCUP, Cybershoke, HLTV и т.п.).
Верни ТОЛЬКО JSON без пояснений и без markdown:
{"players":[{"nick":"ник","team":1,"k":0,"d":0,"a":0,"adr":0,"kast":0,"hs":0,"match":null}],"map_score":null,"notes":""}
Правила:
- Одна запись на каждую строку игрока. Строки заголовков, итогов и названия команд в players не включай.
- nick — ровно как написан на скриншоте (регистр и символы сохраняй). team — 1 для верхней таблицы/левой команды, 2 для нижней/правой, если понятно, иначе null.
- k — убийства (Kills), d — смерти (Deaths), a — помощь (Assists): целые числа. Если колонка «K-D» или «+/-» — это не d.
- adr — средний урон за раунд (ADR). kast — KAST в процентах 0–100. hs — процент хедшотов 0–100.
  Если вместо процента HS на скриншоте число хедшотов, посчитай процент = hs/k*100 и округли до целого.
- Если колонки на скриншоте нет или значение невозможно прочитать — ставь null. НИЧЕГО не выдумывай и не оценивай на глаз.
- match — если ник на скриншоте похож на один из ИЗВЕСТНЫХ ников из запроса (отличается регистром, символом или похожей буквой), укажи этот известный ник, иначе null.
- map_score — [счёт команды 1, счёт команды 2], если он виден на скриншоте, иначе null.
- notes — коротко, если что-то нечитаемо или таблица обрезана (иначе пустая строка).`;

const provider=():string=>{const p=env('AI_PROVIDER').toLowerCase();if(p==='gemini'||p==='anthropic')return p;return env('GEMINI_API_KEY')&&!env('ANTHROPIC_API_KEY')?'gemini':env('ANTHROPIC_API_KEY')?'anthropic':env('GEMINI_API_KEY')?'gemini':''};

async function askGemini(b64:string,mt:string,text:string):Promise<string>{
  const model=env('GEMINI_MODEL')||'gemini-2.5-flash';
  const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':env('GEMINI_API_KEY')},
    body:JSON.stringify({systemInstruction:{parts:[{text:SYSTEM}]},contents:[{role:'user',parts:[{inline_data:{mime_type:mt,data:b64}},{text}]}],generationConfig:{temperature:0,maxOutputTokens:4000,responseMimeType:'application/json'}})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){
    const msg=String((j&&j.error&&j.error.message)||'').slice(0,160);
    if(r.status===429)throw new Error('лимит бесплатного уровня Gemini исчерпан, подождите минуту и повторите');
    if(r.status===403)throw new Error('Gemini отказал в доступе (403): проверьте ключ и доступность модели '+model+'. '+msg);
    if(r.status===404)throw new Error('модель '+model+' не найдена: задайте секрет GEMINI_MODEL с актуальным названием из Google AI Studio');
    if(r.status===400&&/API key/i.test(msg))throw new Error('ключ Gemini неверный');
    throw new Error('Gemini API '+r.status+': '+msg)}
  const parts=(((j.candidates||[])[0]||{}).content||{}).parts||[];
  const txt=parts.map((x:any)=>x.text||'').join('');
  if(!txt)throw new Error('Gemini вернул пустой ответ'+(j.promptFeedback&&j.promptFeedback.blockReason?' (заблокирован: '+j.promptFeedback.blockReason+')':''));
  return txt}

async function askAnthropic(b64:string,mt:string,text:string):Promise<string>{
  const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':env('ANTHROPIC_API_KEY'),'anthropic-version':'2023-06-01'},
    body:JSON.stringify({model:env('AI_MODEL')||'claude-haiku-5-5',max_tokens:2500,system:SYSTEM,messages:[{role:'user',content:[{type:'image',source:{type:'base64',media_type:mt,data:b64}},{type:'text',text}]}]})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error('Anthropic API '+r.status+': '+String((j&&j.error&&j.error.message)||'').slice(0,160));
  return (j.content||[]).filter((x:any)=>x.type==='text').map((x:any)=>x.text).join('')}

/* ---------- проверка ответа ИИ: только числа в допустимых пределах ---------- */
const int=(v:any,lo:number,hi:number):number|null=>{const n=Number(String(v).replace(',','.').replace('%',''));return v==null||v===''||!isFinite(n)||n<lo||n>hi?null:Math.round(n)};
const dec=(v:any,lo:number,hi:number):number|null=>{const n=Number(String(v).replace(',','.').replace('%',''));return v==null||v===''||!isFinite(n)||n<lo||n>hi?null:Math.round(n*10)/10};
export function clean(raw:string){
  let t=raw.trim().replace(/^```(?:json)?/i,'').replace(/```$/,'').trim();
  const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw new Error('ИИ вернул не JSON');
  const o=JSON.parse(t.slice(a,b+1)),out:any[]=[];
  for(const p of Array.isArray(o.players)?o.players:[]){
    const nick=String(p&&p.nick||'').trim().slice(0,40);if(!nick)continue;
    const k=int(p.k,0,99),d=int(p.d,0,99),a2=int(p.a,0,99);
    if(k==null&&d==null&&a2==null)continue;
    out.push({nick,team:p.team===1||p.team===2?p.team:null,k,d,a:a2,adr:dec(p.adr,0,300),kast:int(p.kast,0,100),hs:int(p.hs,0,100),match:p.match?String(p.match).slice(0,40):null})}
  const ms=Array.isArray(o.map_score)&&o.map_score.length===2?[int(o.map_score[0],0,60),int(o.map_score[1],0,60)]:null;
  return {players:out.slice(0,12),map_score:ms&&ms[0]!=null&&ms[1]!=null?ms:null,notes:String(o.notes||'').slice(0,200)}}

async function authorize(req:Request,sb:any){
  const jwt=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');if(!jwt)return null;
  const {data,error}=await sb.auth.getUser(jwt);if(error||!data||!data.user)return null;
  const {data:ad}=await sb.from('admins').select('uid').eq('uid',data.user.id).maybeSingle();
  return ad?data.user.id:null}

export async function handler(req:Request):Promise<Response>{
  if(req.method==='OPTIONS')return new Response('ok',{headers:CORS});
  const sb=createClient(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'));
  if(!(await authorize(req,sb)))return json({error:'Нет доступа: нужен вход администратора'},401);
  const body=await req.json().catch(()=>({}));
  const img=String(body.image||'').replace(/^data:[^,]*,/,''),mt=String(body.media_type||'image/jpeg');
  if(!img)return json({error:'Нет картинки'},400);
  if(img.length>MAX_B64)return json({error:'Картинка слишком большая (больше ~5 МБ)'},400);
  if(!['image/png','image/jpeg','image/webp'].includes(mt))return json({error:'Формат: PNG, JPEG или WebP'},400);
  const pv=provider();if(!pv)return json({error:'Не задан ключ ИИ: добавьте секрет GEMINI_API_KEY (бесплатно) или ANTHROPIC_API_KEY в Edge Functions → Secrets'},422);
  const nicks=(Array.isArray(body.nicks)?body.nicks:[]).map((x:any)=>String(x).slice(0,40)).filter(Boolean).slice(0,30);
  const text='Известные ники игроков этого матча: '+(nicks.length?nicks.join(', '):'—')+(body.map_name?'\nКарта: '+String(body.map_name).slice(0,30):'')+'\nПрочитай таблицу на скриншоте.';
  try{
    const raw=pv==='gemini'?await askGemini(img,mt,text):await askAnthropic(img,mt,text);
    const r=clean(raw);
    if(!r.players.length)return json({error:'На скриншоте не найдено строк игроков со статистикой. Нужна итоговая таблица карты (ник, K, D, A…).',notes:r.notes},422);
    return json({...r,provider:pv})
  }catch(e){return json({error:(e as Error).message||'не удалось распознать'},422)}}

if(typeof Deno!=='undefined'&&(Deno as any).serve)(Deno as any).serve(handler);
