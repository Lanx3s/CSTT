/* Автоподсчёт статистики: итог матча — из статистики по картам; профиль игрока — из всех его матчей. Без внешних зависимостей. */
export const mapRating=(k,d,a,adr,kast,rounds)=>{
  /* рейтинг карты по формуле, близкой к HLTV Rating 2.0: KAST, KPR, DPR, Impact, ADR */
  if(!(rounds>0))return 0;const kpr=k/rounds,dpr=d/rounds,apr=a/rounds,imp=2.13*kpr+.42*apr-.41;
  return Math.max(0,.0073*kast+.3591*kpr-.5329*dpr+.2372*imp+.0032*adr+.1587)};
export const roundsOf=(m,i)=>{const x=m&&m.maps[i-1];return x&&x.a!=null&&x.b!=null?x.a+x.b:0};
/* строки pmaps -> одна строка на (матч, игрок); если по матчу есть статистика по картам, она заменяет ручные итоги этого игрока */
export const mergeStats=(raw,pm,MS)=>{
  const mm=new Map(MS.map(m=>[m.id,m])),by=new Map();
  pm.forEach(x=>{const k=x.match+':'+x.player;if(!by.has(k))by.set(k,[]);by.get(k).push(x)});
  const out=raw.filter(x=>!by.has(x.m+':'+x.p));
  by.forEach(rows=>{
    const m=mm.get(rows[0].match);let K=0,D=0,A=0,R=0,W=0,adr=0,kast=0,hs=0,rt=0,rw=0;
    rows.forEach(r=>{const rn=roundsOf(m,r.map),w=rn>0?rn:1;K+=r.k;D+=r.d;A+=r.a;R+=rn;W+=w;adr+=r.adr*w;kast+=r.kast*w;hs+=r.hs*w;
      const q=r.rt>0?r.rt:mapRating(r.k,r.d,r.a,r.adr,r.kast,rn);if(q>0){rt+=q*w;rw+=w}});
    out.push({m:rows[0].match,p:rows[0].player,k:K,d:D,a:A,adr:adr/W,kast:kast/W,hs:hs/W,rt:rw?rt/rw:0,maps:rows.length,rounds:R,src:'maps'})});
  return out};
/* профиль игрока: пересчёт rt, kd, adr, kast, hs, kpr, dpr, imp, maps из всех его матчей (по раундам); без статистики остаются значения из админки */
export const applyAuto=(PL,PS,MS)=>{
  const mm=new Map(MS.map(m=>[m.id,m])),by=new Map();
  PS.forEach(x=>{if(!by.has(x.p))by.set(x.p,[]);by.get(x.p).push(x)});
  PL.forEach(p=>{
    const rows=by.get(p.id);if(!rows||!rows.length)return;
    let K=0,D=0,A=0,mapsN=0,KR=0,DR=0,AR=0,Rn=0;const acc={adr:[0,0],kast:[0,0],hs:[0,0],rt:[0,0]};
    rows.forEach(r=>{
      const m=mm.get(r.m),sc=m?m.maps.filter(z=>z.a!=null&&z.b!=null&&!z.live):[],rn=r.rounds!=null?r.rounds:sc.reduce((s,z)=>s+z.a+z.b,0);
      K+=r.k;D+=r.d;A+=r.a;mapsN+=r.maps||Math.max(1,sc.length);
      const w=rn>0?rn:1;if(rn>0){KR+=r.k;DR+=r.d;AR+=r.a;Rn+=rn}
      ['adr','kast','hs','rt'].forEach(f=>{if(r[f]>0){acc[f][0]+=r[f]*w;acc[f][1]+=w}})});
    const av=f=>acc[f][1]?acc[f][0]/acc[f][1]:null;
    p.man={rt:p.rt,kd:p.kd,adr:p.adr,kast:p.kast,hs:p.hs,kpr:p.kpr,dpr:p.dpr,imp:p.imp,maps:p.maps};
    if(av('rt')!=null)p.rt=av('rt');if(D>0)p.kd=K/D;if(av('adr')!=null)p.adr=av('adr');if(av('kast')!=null)p.kast=av('kast');if(av('hs')!=null)p.hs=av('hs');
    if(Rn>0){p.kpr=KR/Rn;p.dpr=DR/Rn;p.imp=2.13*p.kpr+.42*(AR/Rn)-.41}
    p.maps=mapsN;p.games=rows.length;p.auto=true})};
