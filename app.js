{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mins=t=>{const [h,m]=String(t).split(':');return +h*60+ +m},pad=n=>String(n).padStart(2,'0');
const hm=m=>`${pad(Math.floor(m/60)%24)}:${pad(((m%60)+60)%60)}`;
const dur=m=>m<60?`${m}분`:`${Math.floor(m/60)}시간${m%60?` ${m%60}분`:''}`;
const WD=['일','월','화','수','목','금','토'];

/* ---------- 저장: 항목마다 문서 하나, 나중에 고친 것이 이긴다 ---------- */
const KEY='sg27-v2',COLLS=['stops','places','votes','conf'];
let S={stops:{},places:{},exp:{},votes:{},conf:{}},dirty={},loc={todo:{},me:'x'+Math.random().toString(36).slice(2,10)};
try{const x=JSON.parse(localStorage.getItem(KEY));if(x){S={...S,...x.S};dirty=x.dirty||{};loc={...loc,...x.loc}}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({S,dirty,loc}))}catch{}};
save();
let db=null,mode='local',me=loc.me,undo=null,ready=false;
const queue={};
const push=(c,id)=>{if(!COLLS.includes(c))return save();const k=c+'/'+id;if(mode!=='shared'){dirty[k]=1;save();return}
  dirty[k]=1;save();if(queue[k])return;queue[k]=1;
  (async()=>{try{let last;do{last=S[c][id];await db.doc(k).set(JSON.parse(JSON.stringify(last)))}while(S[c][id]!==last);delete dirty[k];save()}
   catch(e){if(e?.code==='invalid_argument'||e?.code==='not_granted'||e?.code==='revoked'){mode='read';toast('편집 권한 없음. 이 기기에만 저장됨')}else toast('저장 지연. 이 기기에는 저장됨');syncUI()}
   finally{delete queue[k]}})()};
const commit=(list,msg)=>{const before=list.map(([c,id])=>[c,id,S[c][id]]),u=Date.now();
  list.forEach(([c,id,v])=>{S[c][id]={...v,u};push(c,id)});save();undo=()=>{const t=Date.now();before.forEach(([c,id,v])=>{S[c][id]=v?{...v,u:t}:{gone:1,u:t};push(c,id)});save();undo=null;render()};
  render();if(msg)toast(msg,true)};
const syncT=()=>({shared:'다 같이 고치는 중',read:'이 기기에만 저장',local:'이 기기에만 저장'})[mode];
const syncUI=()=>$$('.syn').forEach(b=>b.textContent=syncT());
const connect=async()=>{const C=window.claude;syncUI();if(!C?.use)return;
  try{const [d,u]=await Promise.all([C.use('db'),C.use('user')]);if(!d)return;db=d;const id=await u?.id?.();const w=await u?.can?.('data.write');
    if(id&&id!==me){const v=S.votes[me];me=id;if(v&&!S.votes[id]){S.votes[id]=v;dirty['votes/'+id]=1}delete S.votes[loc.me];delete dirty['votes/'+loc.me]}
    mode=w===false?'read':'shared';syncUI();
    COLLS.forEach(c=>{let first=true;db.collection(c).onSnapshot(q=>{let ch=[];
      q.docs.forEach(s=>{const v=s.data(),o=S[c][s.id];if(!v||typeof v!=='object')return;if(!o||(v.u||0)>(o.u||0)){S[c][s.id]={...v};delete dirty[c+'/'+s.id];ch.push(s.id)}});
      if(ch.length){save();render();if(!first&&c==='stops'&&!q.metadata.hasPendingWrites){const x=item(ch[0]);toast(x?`'${x.t}' 일정 변경됨`:'일정 변경됨')}}
      if(!q.metadata.fromCache&&first){first=false;if(mode==='shared')Object.keys(dirty).filter(k=>k.startsWith(c+'/')).forEach(k=>{const i=k.slice(c.length+1);S[c][i]?push(c,i):delete dirty[k]})}
    },()=>{mode='read';syncUI()})})}catch{syncUI()}};

/* ---------- 데이터 읽기 ---------- */
const base={};
BASE.forEach(b=>{const [id,d,s,e,t,p,rt,st,n,k,a]=b;base[id]={id,d,s:mins(s),e:mins(e),t,p,st,n,k,a}});
const RT=Object.entries(ROUTES).map(([k,r])=>({...r,to:({in:'hotel',tpback:'hotel',crab:'jumbo',home6:'hotel',home7:'hotel',out:'t4'})[k]||k}));
/* 다른 사람이 저장했거나 코드로 받은 값은 형식을 맞춘 뒤에만 쓴다 */
const num=(v,a,b,f)=>Number.isFinite(+v)&&+v>=a&&+v<=b?+v:f,str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const cleanPlace=x=>({n:str(x.n,50)||'이름 없는 곳',c:CATS[x.c]?x.c:'see',a:AREAS[x.a]?x.a:'etc',d:str(x.d,300),q:str(x.q,80),url:str(x.url,600),...(Array.isArray(x.ll)&&num(x.ll[0],1.1,1.6)&&num(x.ll[1],103.5,104.2)?{ll:[+x.ll[0],+x.ll[1]]}:{})});
const cleanStop=x=>({d:num(x.d,4,7,4)|0,s:num(x.s,0,2000,720)|0,e:num(x.e,0,2000,780)|0,t:str(x.t,60)||'일정',p:str(x.p,80)||null,n:str(x.n,600),st:['ok','wait','book','pick'].includes(x.st)?x.st:'ok',k:str(x.k,8)||'see',a:AREAS[x.a]?x.a:undefined});
const place=k=>{if(!k)return null;if(Object.hasOwn(PLACES,k))return{id:k,...PLACES[k]};const x=Object.hasOwn(S.places,k)?S.places[k]:null;return x&&!x.gone&&!x.del?{id:k,...cleanPlace(x)}:null};
const allPlaces=()=>[...Object.keys(PLACES),...Object.keys(S.places)].map(place).filter(Boolean);
const item=id=>{if(REV.out.includes(id))return null;const b=base[id],o=S.stops[id];if(o&&!o.gone){if(b&&!o.del&&(o.u||0)<(REV.at[id]||0))return b;return o.del?null:{...cleanStop({...b,...o}),id}}return b||null};
const items=()=>[...new Set([...Object.keys(base),...Object.keys(S.stops)])].map(item).filter(Boolean);
const day=d=>items().filter(x=>x.d==d).sort((a,b)=>a.s-b.s||a.e-b.e);
const votes=k=>Object.values(S.votes).filter(v=>v?.p?.[k]).length,mine=k=>!!S.votes[me]?.p?.[k];
const hav=(a,b)=>{const r=Math.PI/180,x=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742000*Math.asin(Math.sqrt(x))};
const fare=km=>[[3.2,1.4],[4.2,1.5],[5.2,1.6],[6.2,1.7],[7.2,1.8],[10.2,2],[15.2,2.2],[20.2,2.4]].find(x=>km<=x[0])?.[1]||2.5;
const route=(a,b)=>{if(!a||!b||a.id===b.id)return null;const r=RT.find(x=>x.from===a.id&&x.to===b.id);if(r)return r;if(!a.ll||!b.ll)return null;
  /* 호텔 바로 옆에서 나설 때는 호텔 기준 지하철 길을 쓴다 */
  if(a.id!=='hotel'&&hav(a.ll,PLACES.hotel.ll)<200){const h=RT.find(x=>x.from==='hotel'&&x.to===b.id&&x.c);if(h)return h}
  const m=hav(a.ll,b.ll)*1.3;if(m<1600)return{est:1,m:Math.max(2,Math.round(m/75)),c:0,g:[['w',Math.max(2,Math.round(m/75)),'구글 지도 참고']]};
  return{est:1,m:Math.round(14+m/1000*2.4),c:fare(m/1000),g:[]}};
const hoursOf=(p,wd)=>{if(!p?.h)return undefined;const o=p.h[1];return o&&wd in o?o[wd]:p.h[0]};
const spans=h=>h?h.split(',').map(x=>x.split('-').map(t=>+t.slice(0,2)*60+ +t.slice(2))):[];
const wdOf=d=>(d-3)%7;/* 1/4=월=1 */
const openAt=(p,d,s,e)=>{const h=hoursOf(p,wdOf(d));if(h===undefined)return{k:'?'};if(h===null)return{k:'closed',t:`${WD[wdOf(d)]}요일 휴무`};
  const sp=spans(h),f=sp.find(([a,b])=>s>=a&&s<b);const ht=h.split(',').map(x=>x.replace(/(\d\d)(\d\d)-(\d\d)(\d\d)/,(_,a,b,c,z)=>`${a}:${b}~${c>24?'다음 날 '+pad(c-24):c}:${z}`)).join(', ');
  if(!f){const n=sp.find(([a])=>a>s);return{k:'closed',t:n?`${hm(n[0])}부터`:'이 시간엔 닫음',ht}}
  if(e>f[1])return{k:'part',t:`${hm(f[1])}까지`,ht};return{k:'open',t:'영업 중',ht}};
const stepL=x=>`<ol class="sq">${STEPS[x.id].map(a=>`<li><b>${hm(x.s+a[0])}</b><span><strong>${a[1]}</strong>${a[2]?`<span class="dim">${a[2]}</span>`:''}</span></li>`).join('')}</ol>`;
const fixed=x=>x.k==='fly'||x.k==='work'&&x.st!=='pick'&&['s505','s610','s702','s704'].includes(x.id)||x.st==='book';
const early=x=>Object.hasOwn(EARLY,x.id)?EARLY[x.id]:0,dep=x=>x.r?Math.floor((x.s-x.r.m-early(x))/5)*5:x.s;
const analyze=d=>{const L=day(d);let prev=d>4?place('hotel'):null,pe=null,n=0;return L.map(x=>{const p=place(x.p),r=route(prev,p),w=[];
  if(p&&['food','cafe','bar','see','shop'].includes(p.c)){const o=openAt(p,d,x.s,x.e);if(o.k==='closed'||o.k==='part')w.push(`${p.ko||p.n} ${o.t}`)}
  if(pe!==null&&x.s<pe)w.push(`앞 일정이랑 ${pe-x.s}분 겹침`);else if(r&&pe!==null&&x.s-r.m<pe)w.push(`가는 시간이 ${pe-(x.s-r.m)}분 모자람`);else if(r&&pe!==null&&early(x)&&x.s-r.m-pe<early(x))w.push(`여유 ${x.s-r.m-pe}분`);
  const out={...x,pl:p,prev,r,w,gap:pe===null||!r?null:x.s-r.m-pe,no:p?.ll?++n:0};if(p?.ll)prev=p;pe=Math.max(pe??0,x.e);return out})};
const G=p=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.q||p.n+' Singapore');
const DIR=(a,b,walk)=>`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(b.q||b.n+' Singapore')}${a?'&origin='+encodeURIComponent(a.q||a.n):''}&travelmode=${walk?'walking':'transit'}`;
const gic=(u,t,w)=>`<a class="gm${w?' w':''}" href="${esc(u)}" target="_blank" rel="noopener" aria-label="${esc(t)}">${w||ic('go')}</a>`;
const ext=(u,t,c='')=>`<a class="b ${c}" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`;
const img=(k,c='')=>PHOTO[k]?`<img class="${c}" src="${c==='th'||c==='im'?PHOTO[k].f.replace('p-','t-'):PHOTO[k].f}" alt="" loading="lazy">`:'';

const real=p=>Object.hasOwn(REAL,p.id)?REAL[p.id]:[],thumb=p=>{const r=real(p)[0];return r&&!r[2]?r[0]:p.ph},isEx=p=>['food','cafe','bar'].includes(p.c)&&!!p.ph&&thumb(p)===p.ph&&!real(p).some(x=>x[0]===p.ph);
const nm=p=>p.ko?`${esc(p.ko)} <small>${esc(p.n)}</small>`:esc(p.n),nt=p=>p.ko?`${p.ko} (${p.n})`:p.n;
const rate=()=>num(loc.rate,500,3000,1025); /* S$1 = 1,025원 (2026.12.31) */
const man=v=>{const k=v>=5e4?Math.round(v/1e4)*10:Math.max(1,Math.round(v/1000)),m=Math.floor(k/10),c=k%10;return m?`${m}만${c?` ${c}천`:''}`:`${c}천`};
const krw=s=>{const m=String(s||'').match(/S\$(\d+)(?:~(\d+))?/);if(!m)return'';const c=rate(),a=man(m[1]*c),b=m[2]?man(m[2]*c):'';return`약 ${a}${b&&b!==a?`~${b}`:''}\u00a0원`};
const bits=a=>a.filter(Boolean).map(x=>`<span class="nb">${esc(x)}</span>`).join(' ');
const im=p=>`<button class="im" data-place="${esc(p.id)}" aria-label="${esc(p.ko||p.n)} 자세히">${thumb(p)?img(thumb(p),'im')+(isEx(p)?'<span class="ex">예시</span>':''):`<span class="np">${ic('places')}</span>`}</button>`;
const isDone=i=>{const v=SHARED.includes(i)?S.conf['t'+i]:null;return v&&!v.gone?!!v.on:!!loc.todo[i]};
const todoRow=i=>`<div class="tr"><label class="td"><input type="checkbox" data-todo="${i}" ${isDone(i)?'checked':''}><span>${esc(TODO[i][1])}</span></label>${HELP[i]&&!(i===6&&sgNow().days>2)?`<button data-help="${i}">${i===0?'전화하기':i===6?'내러 가기':'보기'}</button>`:TODO[i][0]!=='오늘'?`<span class="dim">${TODO[i][0]}</span>`:''}</div>`;
/* 좋아요: 목록에서는 하트만, 창에서는 글자까지 */
const heart=(k,t)=>{const v=votes(k);return`<button class="hv${t?' t':''}" data-vote="${esc(k)}" aria-pressed="${mine(k)}" aria-label="가고 싶어요${v?`, ${v}명`:''}">${ic('heart')}${t?'가고 싶어요 ':''}${v||''}</button>`};

/* ---------- 화면 상태 ---------- */
const I={now:'<path d="M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z"/>',plan:'<rect x="4" y="5" width="16" height="15.500" rx="4"/><path d="M4.500 10h15M8.500 3v3.500M15.500 3v3.500"/>',places:'<path d="M12 21s-6.700-6.200-6.700-11.200a6.700 6.700 0 0 1 13.400 0C18.700 14.800 12 21 12 21z"/><circle cx="12" cy="9.800" r="2.400"/>',money:'<rect x="3.500" y="6" width="17" height="13.500" rx="3.800"/><path d="M3.500 10.500h17M14.500 15h2.800"/>',prep:'<path d="M4 6.500l1.500 1.500L8 5M4 13l1.500 1.500L8 11.500M4 19.500L5.500 21 8 18M12 7h8M12 13.500h8M12 20h8"/>',fly:'<path fill="currentColor" stroke="none" transform="rotate(90 12 12)" d="M21 16v-2l-8-5V3.500C13 2.670 12.330 2 11.500 2S10 2.670 10 3.500V9l-8 5v2l8-2.500V19l-2 1.500V22l3.500-1 3.500 1v-1.500L13 19v-5.500l8 2.500z"/>',heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',back:'<path d="M14.500 5l-7 7 7 7"/>',go:'<path d="M12 3.200L20.800 12 12 20.800 3.200 12z"/><path d="M9 14.800v-2.300a1.500 1.500 0 0 1 1.500-1.500H15M13 8.800l2.200 2.200L13 13.200"/>'};
const ic=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
/* WEB: 깃허브 주소로 열었을 때. claude.ai 안에서는 다 같이 고치기를 쓴다 */
const WEB=!window.claude?.use;
const TABS=[['now','홈'],['plan','일정'],['places','장소'],['money','가계부'],['prep','준비']];
let V='now',D=4,sel=null,cand=false,F={q:'',c:'food'};
const SGF=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Singapore',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const sgNow=()=>{const p=Object.fromEntries(SGF.formatToParts(new Date()).map(x=>[x.type,x.value]));
  return{y:+p.year,mo:+p.month,d:+p.day,m:+p.hour*60+ +p.minute,days:Math.round((Date.UTC(2027,0,4)-Date.UTC(+p.year,+p.month-1,+p.day))/864e5)}};
/* 4일은 김해(+1시간), 다낭(-1시간)을 거친다. 일정표는 현지 시각이라 싱가포르 시각을 거기에 맞춘다 */
const day4=m=>m<450?m+60:m<720?Math.round(510+(m-450)*150/270):m<920?m-60:m<1095?Math.round(860+(m-920)*235/175):m;
const during=n=>n.y===2027&&n.mo===1&&n.d>=4&&n.d<=8;
const toast=(t,u)=>{const e=$('#toast');e.innerHTML=`<span>${esc(t)}</span>${u?'<button data-act="undo">되돌리기</button>':'<span></span>'}`;try{e.hidePopover();}catch{}try{e.showPopover()}catch{}requestAnimationFrame(()=>e.classList.add('on'));clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),u?6000:3000)};
const copy=async(t,m)=>{try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;($('#sheet').open?$('#sheet'):document.body).append(a);a.select();document.execCommand('copy');a.remove()}toast(m||'복사됨')};

/* ---------- 조각 ---------- */
const ST={wait:'아직 미정',book:'예약 예정',pick:'식당 미정'};
const memo=x=>x.st==='ok'?'':x.st==='wait'&&Object.hasOwn(MEMO,x.id)?MEMO[x.id]:ST[x.st];
const chip=x=>memo(x)?`<span class="memo">${memo(x)}</span>`:'';
const legs=r=>r.g.length?`<div class="legs">${r.g.map(l=>l[0]==='w'?`<div class="leg w"><i></i><p>걸어서 ${l[1]}분<small>${esc(l[2])}</small></p></div>`:`<div class="leg" style="--l:${LINES[l[0]][1]}"><i></i><p><em>${LINES[l[0]][0]}</em> ${l[1]} → ${l[2]}<small>${[l[3]&&l[3]+'정거장',l[4]&&(l[0]==='BUS'?l[4]:l[4]+' 방면'),l[5]+'분'].filter(Boolean).join(', ')}</small></p></div>`).join('')}</div>`:'<p class="dim" style="padding:4px 0 10px">노선은 구글 지도 참고</p>';
const isWalk=r=>r.g.length&&r.g.every(l=>l[0]==='w');
const by=r=>isWalk(r)?'걸어서':r.g.length?'지하철':'버스나 지하철';
const rides=r=>r.g.filter(l=>l[0]!=='w').map(l=>`<em style="--l:${LINES[l[0]][1]}">${l[0]==='BUS'?'셔틀':l[0]}</em>`).join('');
const move=x=>{const r=x.r;return`<div class="mw"><details class="mv"><summary><span>${rides(r)}${r.g.filter(l=>l[0]!=='w').length>1?'':by(r)+' '}${r.m}분${x.gap===null||x.gap>=20||!isWalk(r)?`<span class="lvt"><b>${hm(dep(x))} 출발</b>${early(x)>9?` (${early(x)}분 여유)`:''}</span>`:''}</span></summary>${legs(r)}<div>${r.c?`<span class="dim">S$${r.c.toFixed(1)}</span> `:''}</div></details>${gic(DIR(x.prev,x.pl,isWalk(r)),`길찾기, ${x.pl.ko||x.pl.n}까지 구글 지도`,'길찾기')}</div>`};
/* 날짜 제목: 줄바꿈과 하트 */
const dayT=(t,br)=>esc(t).replace('\n',br).replace('♥',`<span class="ht">${ic('heart')}</span>`);
let D0=4;
/* 고른 날짜 칸이 이전 자리에서 미끄러져 온다 */
const daysBar=()=>{const a=D0;D0=D;return`<div class="days"><div style="--a:${a-4};--b:${D-4}">${Object.entries(DAYS).map(([d,x])=>`<button data-day="${d}" data-d="${d}" aria-pressed="${d==D}"><b>${d}</b>${x.n}</button>`).join('')}</div></div>`};

/* ---------- 일정 ---------- */
const vPlan=()=>{const L=analyze(D),c=L.reduce((a,x)=>a+(x.r?.c||0),0);
  return daysBar()+`<div class="sum"><h2>${dayT(DAYS[D].t,', ')}</h2><p class="dim">1월 ${D}일 ${DAYS[D].n}요일, 교통비 S$${c.toFixed(1)}쯤</p>${wx?.d[dk(D)]?(w=>`<p class="wl">${wi(w[0])}${wn(w[0])} ${w[1]}° / ${w[2]}°${ok(w[3])?`, 비 올 확률 ${w[3]}%`:''}</p>`)(wx.d[dk(D)]):''}</div>`+
  L.map(x=>`${x.r?move(x):''}<button class="stop ${sel===x.id?'sel':''}" data-stop="${esc(x.id)}"><b class="tm">${hm(x.s)}</b><span class="nd">${x.no?`<span class="num">${x.no}</span>`:x.k==='fly'?`<span class="num">${ic('fly')}</span>`:''}</span><span class="bd"><h3>${esc(x.t)}</h3>${x.pl&&x.pl.n!==x.t&&x.pl.id!=='hotel'?`<span class="dim">${esc(x.pl.ko||x.pl.n)}${x.st==='pick'?' (미정)':''}</span>`:''}${x.k==='work'&&x.n?`<span class="dim">${esc(x.n.split('. ')[0])}</span>`:''}${x.st!=='pick'?chip(x):''}${x.w.map(t=>`<span class="warn">${esc(t)}</span>`).join('')}</span>${x.pl&&thumb(x.pl)?img(thumb(x.pl),'th'):''}</button>${x.st==='pick'?`<div class="pk"><button data-pick="${esc(x.id)}">${x.k==='bar'?'술집':'식당'} 고르기</button></div>`:STEPS[x.id]?`<div class="pk st2"><details><summary>순서 ${STEPS[x.id].length}개</summary>${stepL(x)}</details></div>`:''}`).join('')+
  `<div class="row" style="margin-top:22px"><button data-act="add">일정 추가</button><button data-act="copyday">카톡용으로 복사</button></div>`};

/* ---------- 날씨: Open-Meteo. claude.ai 안에서는 외부 연결이 막혀 평년값만 ---------- */
const WK='sg27-w',WU='https://api.open-meteo.com/v1/forecast?latitude=1.30&longitude=103.85&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&hourly=temperature_2m,precipitation_probability,weather_code&current=temperature_2m,weather_code&timezone=Asia%2FSingapore&forecast_days=16';
let wx=null,wtry=0;try{wx=JSON.parse(localStorage.getItem(WK))}catch{}if(!wx?.d)wx=null;
const wk=c=>c<=1?'sun':c===2?'part':c===3?'cloud':c<50?'fog':c>=95?'storm':'rain',wn=c=>c===0?'맑음':c===1?'대체로 맑음':c===2?'구름 조금':c===3?'흐림':c<50?'안개':c<60?'이슬비':c<70?'비':c>=95?'천둥번개':'소나기';
const CL='<path fill="var(--cl,#aebdd6)" d="M7 18.500a4.200 4.200 0 0 1-.5-8.400 5.600 5.600 0 0 1 10.800-.9A4.700 4.700 0 0 1 17 18.500z"/>',CU=CL.replace('<path','<path transform="translate(0 -3.500)"'),SN='<circle cx="12" cy="12" r="4.600" fill="var(--sn,#ffae00)"/><path stroke="var(--sn,#ffae00)" stroke-width="2" stroke-linecap="round" d="M12 2.800v1.700M12 19.500v1.700M2.800 12h1.700M19.500 12h1.700M5.500 5.500l1.200 1.200M17.300 17.300l1.200 1.200M18.500 5.500l-1.200 1.200M6.700 17.300l-1.200 1.200"/>';
const WI={sun:SN,part:'<circle cx="16" cy="8.500" r="4.300" fill="var(--sn,#ffae00)"/>'+CL,cloud:CL,fog:CU+'<path stroke="var(--cl,#aebdd6)" stroke-width="2" stroke-linecap="round" d="M6 18h12M8 21h8"/>',rain:CU+'<path stroke="var(--rn,#2a86f0)" stroke-width="2" stroke-linecap="round" d="M8.500 17.500l-1 3M12.500 17.500l-1 3M16.500 17.500l-1 3"/>',storm:CU+'<path fill="var(--sn,#ffae00)" d="M13 14.500l-4 4.700h2.600L10.500 23l4.500-5.300h-2.700l1.500-3.200z"/>'};
const wi=c=>`<svg class="wi" viewBox="0 0 24 24" role="img" aria-label="${wn(c)}">${WI[wk(c)]}</svg>`;
const dk=d=>`2027-01-0${d}`,ok=v=>Number.isFinite(v),wcur=()=>wx?.c&&Date.now()-wx.t<108e5?wx.c:null;
const getWx=async()=>{if(!WEB||wx&&Date.now()-wx.t<36e5||Date.now()-wtry<6e5)return;wtry=Date.now();try{const r=await fetch(WU);if(!r.ok)return;const j=await r.json(),D1=j.daily,H1=j.hourly,d={...wx?.d},h={};
  D1.time.forEach((t,i)=>{if(t>='2027-01-04'&&t<='2027-01-08'&&ok(D1.temperature_2m_max[i])&&ok(D1.weather_code[i]))d[t]=[D1.weather_code[i],Math.round(D1.temperature_2m_max[i]),Math.round(D1.temperature_2m_min[i]),D1.precipitation_probability_max[i]]});
  H1.time.forEach((t,i)=>{const a=t.slice(0,10);if(a>='2027-01-04'&&a<='2027-01-08'&&ok(H1.temperature_2m[i])&&ok(H1.weather_code[i]))(h[a]??=[]).push([+t.slice(11,13),H1.weather_code[i],Math.round(H1.temperature_2m[i]),H1.precipitation_probability[i]])});
  const c=j.current;wx={t:Date.now(),c:c&&ok(c.temperature_2m)?[c.weather_code,Math.round(c.temperature_2m)]:null,d,h};try{localStorage.setItem(WK,JSON.stringify(wx))}catch{}if(V==='now'||V==='plan')render()}catch{}};
const wsrc=()=>{const t=new Date(wx.t),n=new Date();return`<p class="dim">${t.toDateString()===n.toDateString()?'':`${t.getMonth()+1}월 ${t.getDate()}일 `}${pad(t.getHours())}:${pad(t.getMinutes())} 기준, <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></p>`};
const wtile=(k,c,a,b,p,s)=>`<div${s?` aria-label="${s}"`:''}><small>${k}</small>${wi(c)}<b>${a}°${ok(b)?`<i>${b}°</i>`:''}</b><span>${ok(p)?`비 ${p}%`:'&nbsp;'}</span></div>`;
const wBlk=()=>{const L=[4,5,6,7].filter(d=>wx?.d[dk(d)]);return`<div class="blk"><h2>싱가포르 날씨</h2>${L.length?`<div class="wk${L.filter(d=>wx.d[dk(d)][3]>=60).length>=L.length/2?' rn':''}">${L.map(d=>{const w=wx.d[dk(d)];return wtile(`${d}일 ${DAYS[d].n}`,...w)}).join('')}</div><div class="row sp">${wsrc()}<button class="tx" data-tip="${TIPS.findIndex(t=>t[0]==='비 올 때')}">비 올 때 갈 곳</button></div>`:'<div class="pn"><p>1월 평균 24~31도, 비 오는 날 13일쯤<br>작은 우산 챙기기</p></div>'}</div>`};
const wDay=n=>{const L=(wx?.h?.[dk(n.d)]||[]).filter(x=>x[0]>=Math.floor(n.m/60)).filter((x,i)=>i%3===0).slice(0,5);return L.length>1?`<div class="blk"><h2>싱가포르 날씨</h2><div class="wk${L[0][3]>=60?' rn':''}">${L.map((x,i)=>wtile(i?x[0]+'시':'지금',x[1],x[2],null,x[3])).join('')}</div>${wsrc()}</div>`:''};

/* ---------- 지금 ---------- */
const lRow=l=>`<li><h3>${l[1]}</h3><b>${l[0]}</b><p>${l[2]}</p></li>`;
const corB=`<button class="cor" data-big="No coriander, please." data-ko="고수 빼주세요."><span><b>고수 빼주세요</b><span lang="en">No coriander, please.</span></span><span class="st">크게 보기</span></button>`;
const tail=x=>`${x?'':corB}<div class="blk law"><h2>싱가포르 주의사항</h2><div class="pn"><ul>${LAW.slice(0,4).map(lRow).join('')}</ul><details class="a mor"><summary>${LAW.length-4}개 더 보기</summary><ul>${LAW.slice(4).map(lRow).join('')}</ul></details></div><p class="dim">첫 적발 기준, 2026.12.28 확인. 경찰 999, 구급차 995</p></div>`;
const trip=(d,k,day,no,a,b,via)=>`<button class="bp" data-day="${d}"><span class="top"><b>${k}</b><span>${day}</span></span><span class="rt"><span class="ap"><b>${a[0]}</b><span>${a[1]} ${a[2]}</span></span><span class="ln">${ic('fly')}<small>${via}</small></span><span class="ap"><b>${b[0]}</b><span>${b[1]} ${b[2]}</span></span></span><span class="no">${no}</span></button>`;
const days=()=>Object.entries(DAYS).map(([d,x])=>{const l=analyze(+d),a=l[0],z=l[l.length-1];return`<button data-day="${d}">${`<img src="c-${d}.webp" alt="" width="760" height="980" ${d>4?'loading="lazy"':''} decoding="async">`}<span class="in2"><small>1월 ${d}일 ${x.n}</small><strong>${dayT(x.t,'<br>')}</strong>${l.length?`<small>${hm(a.r?Math.floor(dep(a)/10)*10:a.s)} ~ ${hm(z.k==='fly'?z.s:z.e)}</small>`:''}</span></button>`}).join('');
const uRow=x=>`<button ${x.st==='pick'?'data-pick':'data-stop'}="${esc(x.id)}"><span class="t">${x.d}일 ${hm(x.s)}</span><span>${esc(x.t)}</span><span class="${x.st==='pick'?'lk':'memo'}">${x.st==='pick'?'고르기':x.w[0]?esc(x.w[0]):memo(x)}</span></button>`;
const vNow=()=>{const n=sgNow();if(!during(n)){const over=n.days<-4;if(over)return`<div class="cover"><img src="c-6.webp" alt=""><div><h2>싱가포르 연수</h2><p>2027년 1월 4일 ~ 8일</p></div></div><div class="blk"><h2>일정</h2><div class="dl">${days()}</div></div>`;
   const un=[4,5,6,7].flatMap(d=>analyze(d).filter(x=>x.st!=='ok'||x.w.length)).sort((a,b)=>(a.st==='pick')-(b.st==='pick')),td=TODO.map((_,i)=>i).filter(i=>TODO[i]&&!isDone(i)).sort((a,b)=>SHARED.includes(b)-SHARED.includes(a));
   const c=wcur();
   return`<div class="sky"><div id="gslot"></div><header><h2>싱가포르 연수</h2><p>1월 4일 월요일 ~ 8일 금요일</p></header>
    <div class="dd"><b>${n.days?`D-${n.days}`:'D-DAY'}</b><div><span><small>싱가포르</small><strong>${hm(n.m)}</strong></span><span><small>${c?wn(c[0]):'1월 평균'}</small><strong>${c?`${c[1]}°`:'24~31°'}</strong></span></div></div></div>
   <div class="lift"><section class="pass" aria-label="항공편">${trip(4,'가는 편','1월 4일 월','VJ989, VJ889',['08:30','PUS','부산'],['18:15','SIN','싱가포르'],'다낭 경유')}${trip(7,'오는 편','1월 8일 금','7C2642',['00:25','SIN','싱가포르'],['08:05','PUS','부산'],'직항')}</section>
   ${wBlk()}
   <div class="blk"><h2>일정</h2><div class="dl" tabindex="0" role="group" aria-label="날짜별 일정">${days()}</div></div>
   <div class="blk"><h2>쇼핑 목록</h2><div class="pn lk2">${BUY.map((g,i)=>`<button data-seg="1" data-grp="${i}"><b>${g.t.replace(', ',' ')}</b><span>${g.l.length}개</span></button>`).join('')}</div></div>
   <div class="two"><div class="blk"><h2>출발 전 할 일</h2><div class="pn">${td.length?td.slice(0,innerWidth>=900?20:4).map(todoRow).join(''):'<p>완료</p>'}${td.length>4&&innerWidth<900?`<button class="mo" data-tab="prep">${td.length-4}개 더 보기</button>`:''}</div></div>
   <div class="blk"><h2>미정</h2><div class="board">${un.slice(0,5).map(uRow).join('')||'<p>없음</p>'}${un.length>5?`<details class="a mor"><summary>${un.length-5}개 더 보기</summary>${un.slice(5).map(uRow).join('')}</details>`:''}</div></div></div>
   ${tail()}</div>`}
  const d=Math.min(n.d,7),m=n.d===8?n.m+1440:n.d===4?day4(n.m):n.m,L=analyze(d),cur=L.find(x=>m>=x.s&&m<x.e),nx=L.find(x=>x.s>m),r=nx?.r,go=nx?dep(nx):0;
  const top=cur||nx;$('#app').dataset.d=d;
  return`
  ${top?`<div class="now">${top.pl&&thumb(top.pl)?img(thumb(top.pl)):`<img src="c-${d}.webp" alt="">`}<div class="nw"><p>${cur?`지금, ${hm(cur.e)}까지`:`${dur(top.s-m)} 뒤에`}</p><div class="big">${esc(top.t)}</div>${top.pl&&top.pl.n!==top.t?`<p>${esc(nt(top.pl))}</p>`:''}${cur&&nx?`<p class="nx"><b>${r?(go>m?`${hm(go)}에 출발`:'지금 출발'):`${hm(nx.s)}부터 다음 일정`}</b>${r&&go>m?`, ${dur(go-m)} 뒤`:''}</p>`:top.n?`<p>${esc(top.n)}</p>`:''}<div class="row">${top.pl?ext(cur?G(top.pl):DIR(null,top.pl,r&&isWalk(r)),cur?'구글 지도':'길찾기'):''}<button class="gh" data-stop="${esc(top.id)}">자세히</button></div></div></div>`:'<div class="blk"><h2>오늘 일정 끝</h2></div>'}
  <div class="qk"><button data-big="No coriander, please." data-ko="고수 빼주세요.">고수 빼주세요</button><button data-tab="money">돈 쓴 거 적기</button><button data-tip="${TIPS.findIndex(t=>t[0]==='긴급')}">긴급</button></div>
  ${cur&&nx?`<div class="blk"><h2>다음, ${esc(nx.t)}</h2><p>${hm(nx.s)}${r?`, ${by(r)} ${r.m}분${r.c?`, S$${r.c.toFixed(1)}`:''}`:''}${nx.pl&&nx.pl.n!==nx.t?`<br><span class="dim">${esc(nt(nx.pl))}</span>`:''}</p>${r?`${legs(r)}<div class="row">${ext(DIR(null,nx.pl,isWalk(r)),'길찾기','pri')}</div>`:''}</div>`:!cur&&r?`<div class="blk"><h2>${go<=m?'지금 출발':`${hm(go)} 출발 <small>${dur(go-m)} 뒤</small>`}</h2>${legs(r)}</div>`:''}
  ${shift(d,m+1,15).length&&(nx?.k||cur?.k)!=='fly'?`<div class="blk"><h2>늦었을 때</h2><p class="dim">남은 일정만 뒤로. 기관 방문, 예약, 비행기는 그대로</p><div class="row"><button data-late="15">15분 밀기</button><button data-late="30">30분 밀기</button></div></div>`:''}
  ${wDay(n)}<div class="blk"><h2>오늘 남은 일정</h2><div class="pn">${L.filter(x=>x.e>m).map(x=>`<button class="li" data-stop="${esc(x.id)}"><span class="num ${x.no?'':'no'}">${x.no||(x.k==='fly'?ic('fly'):'')}</span><span><b>${esc(x.t)}</b><br><span class="dim">${hm(x.s)}~${hm(x.e)}</span></span></button>`).join('')||'<p>없음</p>'}</div></div>${tail(1)}`};

/* ---------- 장소 ---------- */
const plFiltered=()=>{const h=PLACES.hotel.ll,q=F.q.trim().toLowerCase();return allPlaces().filter(p=>p.c!=='base'&&(q||F.c==='all'||(F.c==='fav'?votes(p.id)>0:p.c===F.c))&&(!q||[p.n,p.ko,p.f,p.d,AREAS[p.a]].join(' ').toLowerCase().includes(q))).sort((a,b)=>votes(b.id)-votes(a.id)||(b.r||0)-(a.r||0))};
const used=k=>items().filter(x=>x.p===k&&x.st!=='pick');
const pInfo=(p,ex)=>`${p.f||ex?`<p class="dim">${bits([p.f!==p.ko&&p.f,ex||AREAS[p.a]])}</p>`:`<p class="dim">${esc(AREAS[p.a]||'')}</p>`}<p class="mt3">${p.r?`<span class="rs"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.600l2.900 6 6.500.900-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z"/></svg><span class="sr">평점 </span>${p.r.toFixed(1)}</span>`:''}${p.pr?esc(krw(p.pr)||p.pr):''}</p>`;
const plCard=p=>{const u=used(p.id);return`<article class="pl">${im(p)}<div><h3><button data-place="${esc(p.id)}">${esc(p.ko||p.n)}</button></h3>${pInfo(p)}${u.length?`<p class="in">${u.map(x=>`${x.d}일 ${hm(x.s)}`).join(', ')} 일정</p>`:''}</div><div class="ri">${heart(p.id)}${gic(G(p),`${p.ko||p.n} 구글 지도`)}</div></article>`};
/* ---------- 쇼핑 목록: 담은 것은 이 기기에만 ---------- */
const buyS=()=>{const B=loc.buy||{};return BUY.flatMap(g=>g.l).filter(x=>B[x[0]])};
const buyT=()=>{const L=buyS(),t=L.reduce((a,x)=>a+x[2],0),z=L.filter(x=>!x[2]).length;return L.length?`<b>${sd(Math.round(t))}</b><span>약 ${man(t*rate())} 원, ${L.length}개${z?` (값 모름 ${z}개)`:''}</span>`:`<b>담은 것 없음</b><button data-act="buyex">${man(BUY.flatMap(g=>g.l).filter(x=>BUYEX.includes(x[0])).reduce((a,x)=>a+x[2],0)*rate())} 원 예시 담기</button>`};
const seg=()=>`<div class="seg" role="group" aria-label="장소, 쇼핑"><button data-seg="" aria-pressed="${!F.s}">장소</button><button data-seg="1" aria-pressed="${!!F.s}">쇼핑 목록</button></div>`;
const vBuy=()=>{const B=loc.buy||{};return`<h2 class="ttl">쇼핑</h2>${seg()}<div class="sum2" id="buyt" aria-live="polite">${buyT()}</div>
  ${BUY.map(g=>`<div class="blk"><h2>${g.t}</h2><p class="dim">${g.n}</p><div class="pn">${g.l.map(x=>`<label class="by"><input type="checkbox" data-buy="${x[0]}" ${B[x[0]]?'checked':''}><span><b>${x[1]}</b><span class="dim">${x[3]}</span></span><span class="pr">${x[2]?`<b>${sd(x[2])}</b><small>${man(x[2]*rate())} 원</small>`:'<small>매장 확인</small>'}</span></label>${x[5]?`<div class="byl">${x[6]?`<button data-en="${x[0]}" aria-label="${x[1]} 직원에게 보여주기">직원에게 보여주기</button>`:''}<a href="${x[5]}" target="_blank" rel="noopener" aria-label="${x[1]} ${x[6]?'사진':'상품'} 보기">${x[6]?'사진':'상품'} 보기</a></div>`:''}`).join('')}</div><button class="tx" data-stop="${g.s}">이 일정 순서 보기</button></div>`).join('')}
  <div class="blk"><h2>사지 말 것</h2><div class="pn"><ul class="nob">${NOBUY.map(x=>`<li><b>${x[0]}</b><span class="dim">${x[1]}</span></li>`).join('')}</ul></div></div>
  <p class="dim" style="margin-top:18px">인스타 인기 게시물이랑 매장 사이트에서 고름. 값은 2027.1.2에 온라인에서 본 것. 공항 찰스 값은 시내 정가에서 세금 9%를 뺀 예상</p>`};
const vPlaces=()=>{if(F.s)return vBuy();const L=plFiltered();return`<h2 class="ttl">장소</h2>${seg()}<div class="stack"><div class="row" style="flex-wrap:nowrap"><input id="pq" type="search" placeholder="음식, 가게, 지역" aria-label="장소 찾기" value="${esc(F.q)}"><button class="monly" data-act="mapon" style="flex:none">${$('#app').classList.contains('mapon')?'목록만':'지도'}</button></div>
  <div class="chips">${[['all','전체'],['fav','찜한 곳'],...Object.entries(CATS).filter(c=>c[0]!=='base')].map(c=>`<button data-fc="${c[0]}" aria-pressed="${F.c===c[0]}">${c[1]}</button>`).join('')}</div>
  </div>
  <h2 class="sr">장소 목록</h2><div id="pll">${plList(L)}</div><div class="row" style="margin-top:18px"><button data-act="copyvote">찜 목록 복사</button></div>`};
const plList=L=>L.map(plCard).join('')||'<p style="padding:24px 0">검색 결과 없음</p>';

/* ---------- 가계부: 혼자 쓰는 용도. 이 기기에만 저장하고 공유 링크에도 안 들어간다 ---------- */
const EK=['식비','교통','쇼핑','기타'],EN={0:'출발 전',4:'4일 월',5:'5일 화',6:'6일 수',7:'7일 목',8:'8일 금'};
const exps=()=>Object.entries(S.exp).filter(([,x])=>x&&!x.del&&!x.gone&&num(x.a,.01,1e5,0)).map(([id,x])=>({id,a:+x.a,w:num(x.w,1,1e8,0),t:str(x.t,40),c:EK.includes(x.c)?x.c:'기타',d:EN[x.d]?+x.d:4,u:x.u||0}));
const sd=a=>'S$'+(Math.round(a*100)/100).toLocaleString('en-US',{minimumFractionDigits:a%1?2:0,maximumFractionDigits:2}),won=a=>`${(Math.round(a*rate()/10)*10).toLocaleString('ko-KR')}원`;
const eDay=()=>{const n=sgNow();return during(n)?n.d:n.days>0?0:8};
const vMoney=()=>{const L=exps(),T=L.reduce((a,x)=>a+x.a,0),by=EK.map(k=>[k,L.filter(x=>x.c===k).reduce((a,x)=>a+x.a,0)]).filter(x=>x[1]);
  return`<h2 class="ttl">가계부</h2><div class="mt"><h3>쓴 돈</h3><b>${sd(T)}</b><span>${T?'약 '+won(T):'아직 없음'}</span>${by.length?`<div class="bar" aria-hidden="true">${by.map(x=>`<i class="k${EK.indexOf(x[0])}" style="flex:${x[1]}"></i>`).join('')}</div><p>${by.map(x=>`<span class="nb"><i class="k${EK.indexOf(x[0])}"></i>${x[0]} ${sd(x[1])}</span>`).join('')}</p>`:''}</div>
  <div class="pn ad"><div class="am"><button data-act="cur" aria-label="돈 단위 바꾸기">${loc.won?'원':'S$'}</button><input id="ma" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="금액"></div><input id="mm" maxlength="40" autocomplete="off" placeholder="메모" aria-label="메모"><div class="cg">${EK.map(k=>`<button data-exp="${k}">${k}</button>`).join('')}</div><p class="dim">종류를 누르면 저장</p></div>
  ${Object.keys(EN).map(Number).sort((a,b)=>b-a).map(d=>[d,L.filter(x=>x.d===d).sort((a,b)=>b.u-a.u)]).filter(x=>x[1].length).map(([d,l])=>`<div class="blk"><h2>${EN[d]} <small>${sd(l.reduce((a,x)=>a+x.a,0))}</small></h2><div class="pn">${l.map(x=>`<button class="li" data-ex="${esc(x.id)}"><i class="k${EK.indexOf(x.c)}"></i><span><b>${esc(x.t||x.c)}</b>${x.t?` <span class="dim">${x.c}</span>`:''}</span><span class="pr"><b>${x.w?x.w.toLocaleString('ko-KR')+'원':sd(x.a)}</b><small>${x.w?sd(x.a):won(x.a)}</small></span></button>`).join('')}</div></div>`).join('')}
  <div class="blk"><div class="pn lk2"><button data-act="rate"><b>환율</b><span>S$1 = ${rate().toLocaleString('ko-KR')}원</span></button></div><p class="dim">이 기기에만 저장. 공유 링크에 안 들어감</p></div>`};
const amt=v=>{const n=parseFloat(String(v).replace(/[^0-9.]/g,''));return n>0&&n<1e8?n:0};
const addExp=c=>{const n=amt($('#ma').value);if(!n){$('#ma').focus();return toast('금액부터')}const w=loc.won?Math.round(n):0,a=w?w/rate():n;if(a>1e5)return toast('금액 확인');commit([['exp','e'+Date.now().toString(36),{a,w,t:$('#mm').value.trim(),c,d:eDay()}]],`${c} ${w?w.toLocaleString('ko-KR')+'원':sd(a)} 적음`)};
const sheetExp=id=>{const x=exps().find(e=>e.id===id);if(!x)return;open('고치기',`<form id="fx" class="stack" data-id="${esc(id)}"><label class="f">금액 (${x.w?'원':'S$'})<input id="x-a" inputmode="decimal" required value="${x.w||Math.round(x.a*100)/100}"></label><label class="f">메모<input id="x-t" maxlength="40" value="${esc(x.t)}"></label><div class="g2"><label class="f">종류<select id="x-c">${EK.map(k=>`<option ${k===x.c?'selected':''}>${k}</option>`).join('')}</select></label><label class="f">날짜<select id="x-d">${Object.entries(EN).map(([d,t])=>`<option value="${d}" ${+d===x.d?'selected':''}>${t}</option>`).join('')}</select></label></div><button class="pri">저장</button><div class="row"><button type="button" class="del" data-delx="${esc(id)}">지우기</button></div></form>`)};
const sheetRate=()=>open('환율',`<form id="fr" class="stack"><label class="f">S$1에 몇 원<input id="r-r" inputmode="numeric" required value="${rate()}"></label><button class="pri">저장</button></form>`);

/* ---------- 준비 ---------- */
const vPrep=()=>{const A=TODO.map((_,i)=>i).filter(i=>TODO[i]),sh1=A.filter(i=>SHARED.includes(i)),my=A.filter(i=>!SHARED.includes(i)),lf=a=>a.filter(i=>!isDone(i)).length;return`<h2 class="ttl">준비</h2><div class="blk" style="margin-top:18px"><h2>대표로 할 일</h2><div class="pn">${lf(sh1)?sh1.map(todoRow).join(''):'<p>완료</p>'}</div></div><div class="blk"><h2>각자 준비</h2><div class="pn">${my.map(todoRow).join('')}</div></div>
  <div class="blk"><h2>영어 표현</h2><div class="pn">${ENG.map(g=>`<details class="a"><summary>${esc(g[0])}</summary><div>${g[1].map(s=>`<div class="say"><div><b lang="en">${esc(s[0])}</b><span class="dim">${esc(s[1])}</span></div><button data-big="${esc(s[0])}" data-ko="${esc(s[1])}">크게 보기</button></div>`).join('')}</div></details>`).join('')}</div></div>
  <div class="blk"><h2>참고</h2><div class="pn">${TIPS.map(t=>`<details class="a"><summary>${t[0]}</summary><div><ul>${t[1].map(x=>`<li>${x}</li>`).join('')}</ul></div></details>`).join('')}</div></div>
  <div class="blk"><h2>공유</h2><div class="pn lk2">${WEB?'<button data-act="sharelink"><b>고친 일정 보내기</b><span>링크로 공유</span></button>':`<button data-act="syncinfo"><b class="syn">${syncT()}</b><span>저장 상태</span></button>`}<button data-act="copyall"><b>전체 일정 복사</b><span>카톡에 붙여넣기</span></button>${WEB&&'caches' in window?`<button data-act="offline"><b>인터넷 없이 보기</b><span id="off">${loc.off?'저장됨':'미리 저장 (8MB)'}</span></button>`:''}</div></div>
  <div class="blk"><p class="dim">평점, 영업시간은 구글 지도 (2026.12.28). 이동 시간, 요금, 고수는 대략. 지도 © OpenStreetMap 기여자, 노선 cheeaun/sgraildata, LTA. 날씨 <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0), 1월 평균은 싱가포르 기상청. 지구 사진 NASA</p><details class="a pn"><summary>사진 출처</summary><div class="dim"><p>'예시'는 다른 가게 사진. 크기, 색감 조정. 일부 자름</p><ul>${Object.values(PHOTO).map(p=>`<li><a href="${esc(p.page)}" target="_blank" rel="noopener">${esc(p.t)}</a>, ${esc(p.by)} (${esc(p.lic)})</li>`).join('')}</ul></div></details><div style="margin-top:10px"><button class="del" data-act="reset">이 기기 데이터 초기화</button></div></div>`};

/* ---------- 지도 ---------- */
let M,layer,dotL,pinL,dots=[],pins=[],hi={},fitKey='';
const initMap=()=>{if(!window.L){if(!initMap.on){initMap.on=1;const U='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.',c=document.createElement('link'),j=document.createElement('script');c.rel='stylesheet';c.href=U+'css';j.src=U+'js';c.crossOrigin=j.crossOrigin='anonymous';c.onload=()=>{j.onload=()=>drawMap(true);document.head.append(j)};c.onerror=j.onerror=()=>{initMap.on=0;$('#map').innerHTML='<p style="padding:18px">지도 로딩 실패. 구글 지도 버튼 사용</p>'};document.head.append(c)}return}
  M=L.map('map',{zoomControl:false,minZoom:10.5,maxZoom:18,zoomSnap:.25,maxBounds:MAPS.sg,maxBoundsViscosity:.8}).setView(PLACES.hotel.ll,14);
  M.attributionControl.setPrefix('').setPosition('bottomleft').addAttribution('© OpenStreetMap 기여자');
  L.imageOverlay('map-sg.webp',MAPS.sg,{zIndex:1}).addTo(M);L.imageOverlay('map-mid.webp',MAPS.mid,{zIndex:2}).addTo(M);
  Object.keys(MAPS).filter(k=>k!=='sg'&&k!=='mid').forEach(k=>hi[k]=L.imageOverlay(`map-${k}.webp`,MAPS[k],{zIndex:3}));
  const z=()=>Object.values(hi).forEach(o=>M.getZoom()>=14.75?o.addTo(M):o.remove());M.on('zoomend',z);z();layer=L.layerGroup().addTo(M);dotL=L.layerGroup().addTo(M);pinL=L.layerGroup().addTo(M);M.on('zoomend',()=>{drawDots();drawPins()});
  new ResizeObserver(()=>{M.invalidateSize({pan:false});if(fitKey&&!M.fitted&&$('#mapw').offsetHeight)drawMap(true)}).observe($('#mapw'))};
const legLine=l=>{const a=l[1].split(' ')[0],b=l[2].split(' ')[0];return LEG[a+'-'+b]||(LEG[b+'-'+a]?[...LEG[b+'-'+a]].reverse():null)};
const drawMap=force=>{if(!$('#mapw').offsetHeight)return;if(!M)initMap();if(!M)return;M.invalidateSize({pan:false});layer.clearLayers();pins=[];const pts=[],css=getComputedStyle($('#app'));
  if(V==='places'){const q=plFiltered().filter(p=>p.ll);q.forEach(p=>pts.push(p.ll));dots=q}
  else{const Lx=analyze(D),col=css.getPropertyValue('--f').trim()||'#0b63e5';
    Lx.forEach(x=>{const r=x.r;if(!r||!x.pl?.ll||!x.prev?.ll)return;let at=x.prev.ll;const dash=(a,b)=>L.polyline([a,b],{color:'#16181d',weight:3,opacity:.75,dashArray:'1 7'}).addTo(layer);
      r.g.forEach(l=>{if(l[0]==='w'||l[0]==='BUS')return;const g=legLine(l);if(!g)return;dash(at,g[0]);L.polyline(g,{color:'#fff',weight:8,opacity:.95}).addTo(layer);L.polyline(g,{color:LINES[l[0]][1],weight:4.5}).addTo(layer);at=g[g.length-1]});dash(at,x.pl.ll)});
    dots=cand?allPlaces().filter(p=>p.ll&&p.c!=='base'&&!Lx.some(x=>x.p===p.id)):[];
    pins=Lx.filter(x=>x.no);pins.forEach(x=>pts.push(x.pl.ll))}
  const key=V+D+F.c;if((force||key!==fitKey)&&pts.length){let P=pts;if(V==='plan'&&D==4)P=pts;M.fitBounds(P,{paddingTopLeft:[40,34],paddingBottomRight:[40,innerWidth<900?92:44],maxZoom:16,animate:false});M.fitted=true}fitKey=key;drawDots();drawPins()};
const drawPins=()=>{if(!pinL)return;pinL.clearLayers();const gs=[];pins.forEach(x=>{const c=M.latLngToLayerPoint(x.pl.ll),g=gs.find(g=>Math.hypot(g.c.x-c.x,g.c.y-c.y)<24);g?g.l.push(x):gs.push({c,l:[x]})});
  gs.forEach(g=>{const on=g.l.some(x=>x.id===sel),t=g.l.map(x=>x.no).join('·'),h=on?36:30,x=g.l.find(x=>x.id===sel)||g.l[0];L.marker(x.pl.ll,{zIndexOffset:on?900:500,icon:L.divIcon({className:'pin'+(on?' on':''),html:t,iconSize:[Math.max(h,15+t.length*8.5),h]}),title:g.l.map(x=>x.t).join(', ')}).on('click',()=>{const i=g.l.findIndex(x=>x.id===sel);sel=g.l[(i+1)%g.l.length].id;render();$(`[data-stop="${CSS.escape(sel)}"]`)?.scrollIntoView({block:'center',behavior:'smooth'})}).addTo(pinL)})};
const drawDots=()=>{if(!M||!dotL)return;dotL.clearLayers();const z=M.getZoom(),gs=[];dots.forEach(p=>{const c=M.latLngToLayerPoint(p.ll),g=gs.find(g=>Math.hypot(g.c.x-c.x,g.c.y-c.y)<(z>=16.5?12:34));g?g.l.push(p):gs.push({c,l:[p]})});
  gs.forEach(g=>{const p=g.l[0],n=g.l.length,name=n===1&&z>=14.5;const ico=n>1?L.divIcon({className:'cand grp',html:n,iconSize:[34,34]}):name?L.divIcon({className:'lab',html:`<span>${esc(p.f||p.ko||p.n)}</span>`,iconSize:[0,0]}):L.divIcon({className:'cand',html:esc((p.f||p.n).slice(0,1)),iconSize:[26,26]});
    L.marker(p.ll,{icon:ico,title:n>1?g.l.map(x=>x.n).join(', '):p.n}).on('click',()=>{if(n===1)return sheetPlace(p.id);if(z<17)M.fitBounds(g.l.map(x=>x.ll),{padding:[50,50],maxZoom:Math.max(z+1.5,17)});else sheetPlace(p.id)}).addTo(dotL)})};
const focusStop=id=>{const x=analyze(D).find(a=>a.id===id);if(M&&x?.pl?.ll&&$('#mapw').offsetHeight)M.setView(x.pl.ll,Math.max(M.getZoom(),15),{animate:true})};

/* ---------- 시트 ---------- */
const sh=$('#sheet');let cur=null,hist=[];
const nav=(f,...a)=>{if(sh.open&&cur)hist.push([...cur,sh.scrollTop]);cur=[f,a];f(...a)};
const open=(t,h,d,ft)=>{sh.innerHTML=`<div class="hd">${hist.length?`<button data-act="back" aria-label="뒤로">${ic('back')}</button>`:''}<h2>${t}</h2><button data-act="close" aria-label="닫기">${ic('x')}</button></div><div class="bod">${h}</div>${ft?`<div class="ft">${ft}</div>`:''}`;sh.dataset.d=d||D;if(!sh.open)sh.showModal();sh.scrollTop=0};
const pic=p=>{if(!p)return'';const L=[...real(p)];if(p.ph&&!L.some(x=>x[0]===p.ph))L.push([p.ph,p.cap||(['food','cafe','bar'].includes(p.c)&&p.f?`${p.f} (예시 사진)`:'')]);
  return`${L.length?`<div class="gal${L.length>1?' many':''}" ${L.length>1?'tabindex="0" role="group" aria-label="사진 여러 장"':''}>${L.map(x=>`<figure>${img(x[0],'hero')}${x[1]?`<figcaption>${esc(x[1])}</figcaption>`:''}</figure>`).join('')}</div>`:''}${['food','cafe','bar','shop'].includes(p.c)?ext(p.url&&/^https:\/\//.test(p.url)?p.url:G(p),'구글 지도에서 사진, 메뉴'):''}`};
const order=p=>{const f=p&&Object.hasOwn(FOOD,p.f||'')?FOOD[p.f]:null;return f?`<div class="ord"><h3>주문</h3><p class="say1" lang="en">${esc(f.o)}</p><p class="dim">${esc(f.k)}</p>${f.c?`<p class="dim">고수: ${esc(f.c)}</p>`:''}<button data-big="${esc(f.o)}" data-ko="${esc(f.k)}">크게 보기</button></div>`:''};
const sheetBig=(t,k)=>open('점원에게 보여주기',`<p class="bigt" lang="en">${esc(t)}</p><p>${esc(k)}</p>${'speechSynthesis' in window?`<button data-say="${esc(t)}">듣기</button>`:''}`);
const sheetTip=i=>open(TIPS[i][0],`<ul>${TIPS[i][1].map(x=>`<li>${x}</li>`).join('')}</ul>`);
const sheetEn=id=>{const x=BUY.flatMap(g=>g.l).find(x=>x[0]===id);open(x[1],`<p class="askstaff" lang="en">Excuse me, where can I find this?<b>${esc(x[6])}</b></p><p class="dim">${x[2]?`${sd(x[2])} (${man(x[2]*rate())} 원). `:''}${x[3]}</p>`,0,ext(x[5],'사진 보기','pri'))};
const sheetHelp=i=>{const h=HELP[i],p=h.p?place(h.p):null;open(esc(TODO[i][1]),`<p>${esc(h.d)}</p>${h.m?`<pre class="msg">${esc(h.m)}</pre>`:''}<div class="row">${p?tel(p)+ext(G(p),'구글 지도'):''}${h.to?`<button data-cp="${esc(h.to)}">메일 주소 복사</button>`:''}${h.u?ext(h.u,h.ul,'pri'):''}</div>`,4,h.m?`<button class="pri" data-cp="${esc(h.m)}">복사</button>`:'')};
const tel=p=>p?.tel?`<a class="b" href="tel:${esc(p.tel.replace(/\s/g,''))}">전화 ${esc(p.tel)}</a>`:'';
const close=()=>{hist=[];cur=null;if(sh.open)sh.close()};
const kv=a=>`<dl class="kv">${a.filter(x=>x[1]).map(x=>`<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl>`;
const sheetStop=id=>{const it=item(id);if(!it)return;const x=analyze(it.d).find(a=>a.id===id),p=x.pl,o=p?openAt(p,x.d,x.s,x.e):{};
  open(esc(x.t),`${pic(p)}<div class="row"><b>${x.d}일 ${hm(x.s)}~${hm(x.e)}</b><span class="dim">${dur(x.e-x.s)}</span>${x.st==='pick'?'':chip(x)}</div>${x.w.map(t=>`<p class="warn">${esc(t)}</p>`).join('')}${x.n?`<p>${esc(x.n)}</p>`:''}${STEPS[x.id]?`<div><h3>순서</h3>${stepL(x)}</div>`:''}${BUY.some(g=>g.s===x.id)||x.id==='s605'?'<button data-seg="1">쇼핑 목록</button>':''}
   ${p?`<div class="stack">${(p.ko||p.n)===x.t||p.n===x.t?'':`<h3>${nm(p)}</h3>`}<p>${esc(p.d||'')}</p>${p.tip?`<p class="dim">${esc(p.tip)}</p>`:''}${kv([['영업',o.ht?`${o.ht}<br><span class="dim">${o.t}</span>`:o.k==='closed'?o.t:''],['평점',p.r],['1인',bits([p.pr,krw(p.pr)])]])}</div>${order(p)}`:''}
   ${x.st==='pick'||['food','bar'].includes(x.k)&&!fixed(x)?`<button class="${x.st==='pick'?'pri':''}" data-pick="${esc(id)}">${x.st==='pick'?'식당 고르기':'다른 식당'}</button>`:''}
   ${x.r?`<div><h3>${esc(x.prev.ko||x.prev.n)}에서 가는 길</h3><p class="dim" style="margin-bottom:6px">${by(x.r)} ${x.r.m}분${x.r.c?`, S$${x.r.c.toFixed(1)}`:''}, ${hm(dep(x))} 출발${early(x)>9?`, ${early(x)}분 여유`:''}</p>${legs(x.r)}</div>`:''}
   <div class="row">${p&&['base','see'].includes(p.c)?ext(G(p),'구글 지도'):''}${tel(p)}</div>`,x.d,`${p?ext(DIR(null,p,x.r&&isWalk(x.r)),'길찾기','pri'):''}<button data-edit="${esc(id)}">고치기</button>`)};
const plOpts=v=>`<option value="">장소 없음</option>${Object.entries(CATS).map(([c,n])=>`<optgroup label="${n}">${allPlaces().filter(p=>p.c===c).map(p=>`<option value="${esc(p.id)}" ${p.id===v?'selected':''}>${esc(p.n)}</option>`).join('')}</optgroup>`).join('')}`;
const sheetEdit=(id,pre)=>{const x=id?item(id):{d:D,s:pre?.s??720,e:pre?.e??780,t:pre?.t||'',p:pre?.p||'',n:'',st:'ok',k:pre?.k||'see'};const late=x.s>=1440;
  open(id?'고치기':'일정 추가',`<form id="fe" class="stack" data-id="${esc(id||'')}"><label class="f">제목<input id="e-t" required maxlength="60" value="${esc(x.t)}" placeholder="예: 저녁, 산책"></label><label class="f">장소<select id="e-p">${plOpts(x.p)}</select></label>
   ${late?'<p class="dim">비행기 시간은 변경 불가</p>':`<label class="f">날짜<select id="e-d">${Object.entries(DAYS).map(([d,v])=>`<option value="${d}" ${d==x.d?'selected':''}>1월 ${d}일 ${v.n}요일</option>`).join('')}</select></label><div class="g2"><label class="f">시작<input id="e-s" type="time" required value="${hm(x.s)}"></label><label class="f">끝<input id="e-e" type="time" required value="${hm(x.e)}"></label></div>${id?'<label class="c"><input type="checkbox" id="e-sh">뒤 일정도 같이 옮기기</label>':''}`}
   <label class="f">상태<select id="e-st">${[['ok','정함'],['wait','아직 미정'],['book','예약 예정'],['pick','식당 미정']].map(s=>`<option value="${s[0]}" ${s[0]===x.st?'selected':''}>${s[1]}</option>`).join('')}</select></label><label class="f">메모<textarea id="e-n" maxlength="600">${esc(x.n||'')}</textarea></label><p class="warn" id="e-w" hidden></p><button class="pri">저장</button>${id?`<div class="row sp"><button type="button" class="del" data-del="${esc(id)}">일정 지우기</button>${base[id]&&S.stops[id]&&!S.stops[id].gone?`<button type="button" data-orig="${esc(id)}">처음 일정으로</button>`:''}</div>`:''}</form>`,x.d)};
const sheetPlace=id=>{const p=place(id);if(!p)return;const v=votes(id),h=PLACES.hotel,r=p.ll?route(h,p):null;
  open(nm(p),`${pic(p)}<p>${esc(p.d||'')}</p>${p.tip?`<p class="dim">${esc(p.tip)}</p>`:''}${kv([['평점',p.r],['1인',bits([p.pr,krw(p.pr)])],['지역',AREAS[p.a]],['호텔에서',r?`${by(r)} ${r.m}분${r.c?`, S$${r.c.toFixed(1)}`:''}`:'']])}
   ${order(p)}${p.h?`<div><h3>영업시간</h3><div class="kv" style="margin-top:6px">${[4,5,6,7].map(d=>{const o=openAt(p,d,720,721);return`<span class="dim">${d}일 ${DAYS[d].n}</span><b>${o.ht||'휴무'}</b>`}).join('')}</div></div>`:p.c==='see'?'':'<p class="dim">영업시간은 구글 지도 참고</p>'}
   <div class="row">${['base','see'].includes(p.c)?ext(p.url&&/^https:\/\//.test(p.url)?p.url:G(p),'구글 지도'):''}${ext(DIR(null,p),'길찾기')}${tel(p)}<button data-cp="${esc(p.q||p.n)}">이름 영어로 복사</button></div>${S.places[id]?`<button class="del" data-delp="${esc(id)}">이 장소 지우기</button>`:''}`,D,`${heart(id,1)}<button class="pri" data-put="${esc(id)}">일정에 추가</button>`)};
const sheetPut=id=>{const p=place(id),kinds=p.c==='bar'?['bar']:p.c==='food'||p.c==='cafe'?['food']:[],sl=[4,5,6,7].flatMap(d=>analyze(d).filter(x=>kinds.includes(x.k)&&!fixed(x)||x.st==='pick'&&kinds.includes(x.k)));
  open('날짜 선택',`<p>${esc(nt(p))}</p>${sl.length?`<div>${sl.map(x=>{const o=openAt(p,x.d,x.s,x.e);return`<button class="li" data-set="${esc(x.id)}" data-p="${esc(id)}" data-d="${x.d}"><span class="num">${x.d}</span><span><b>${esc(x.t)}</b> ${hm(x.s)}<br><span class="dim">${o.k==='closed'||o.k==='part'?`<span style="color:var(--red)">${o.t}</span>`:o.k==='open'?'영업 중':'영업시간 모름'}, 지금은 ${esc(x.pl?x.pl.ko||x.pl.n:'비어 있음')}</span></span></button>`}).join('')}</div>`:''}<button data-newat="${esc(id)}">새 일정으로 추가</button>`)};
const sheetPick=id=>{const it=item(id),A=analyze(it.d),i=A.findIndex(a=>a.id===id),x=A[i],from=x.prev,nxt=A.slice(i+1).find(a=>a.pl?.ll)?.pl,cs=x.k==='bar'?['bar']:x.s<660?['cafe','food']:['food'];
  const L=allPlaces().filter(p=>cs.includes(p.c)&&p.f!=='학생식당').map(p=>({p,o:openAt(p,x.d,x.s,x.e),r:from&&p.ll?route(from,p):null,v:votes(p.id),n:nxt&&p.ll?route(p,nxt):null})).map(c=>({...c,z:c.p.ll?(c.r?.m||0)+(c.n?.m||0):999})).sort((a,b)=>(a.o.k==='closed')-(b.o.k==='closed')||b.v-a.v||(b.p.a===x.a)-(a.p.a===x.a)||(a.p.a===x.a&&x.a==='marina'?(b.p.r||0)-(a.p.r||0):0)||a.z-b.z);
  open(`${x.d}일 ${esc(x.t)} 고르기`,`<p class="dim">${hm(x.s)}~${hm(x.e)}${from?`, ${esc(from.n)}에서 출발`:''}</p>${(row=>`<div>${L.slice(0,6).map(row).join('')}</div>${L.length>6?`<details class="a"><summary>${L.length-6}곳 더 보기</summary><div>${L.slice(6).map(row).join('')}</div></details>`:''}`)(c=>`<div class="pl">${im(c.p)}<div><h3>${esc(c.p.ko||c.p.n)}</h3>${pInfo(c.p,c.r?`${by(c.r)} ${c.r.m}분`:'')}${c.o.k==='open'||c.o.k==='?'?'':`<p class="warn">${c.o.t}</p>`}<button class="go" data-set="${esc(id)}" data-p="${esc(c.p.id)}">${c.p.id===x.p&&x.st!=='pick'?'정한 곳':'여기로'}</button></div><div class="ri">${heart(c.p.id)}${gic(G(c.p),`${c.p.ko||c.p.n} 구글 지도`)}</div></div>`)}`,x.d);sh.dataset.pick=id};

/* ---------- 동작 ---------- */
const clean=x=>{const {pl,prev,r,w,gap,no,id,u,...y}=x;return y};
const shift=(d,from,m,skip)=>day(d).filter(x=>x.s>=from&&x.id!==skip&&!fixed(x)&&x.s+m>=0&&x.e+m<1500).map(x=>['stops',x.id,{...clean(x),s:x.s+m,e:x.e+m}]);
const dayTxt=d=>`1월 ${d}일 ${DAYS[d].n}요일, ${DAYS[d].t.replace('\n',', ')}\n`+analyze(d).map(x=>`- ${hm(x.s)}~${hm(x.e)} ${x.t}${x.pl&&x.pl.n!==x.t&&x.pl.id!=='hotel'?` (${x.pl.ko||x.pl.n}${x.st==='pick'?', 미정':''})`:''}${x.st==='wait'?` - ${memo(x)}`:''}`).join('\n');
const pack=()=>JSON.stringify({v:1,S:Object.fromEntries(COLLS.map(c=>[c,S[c]]))});
const merge=(x,dry)=>{if(x?.v!==1||!x.S)throw 0;let n=0;COLLS.forEach(c=>Object.entries(x.S[c]||{}).forEach(([id,v])=>{if(!/^[\w.-]{1,80}$/.test(id)||id==='__proto__'||!v||typeof v!=='object')return;if(c==='stops'&&!v.gone&&!v.del&&![4,5,6,7].includes(+v.d))return;if(!S[c][id]||(v.u||0)>(S[c][id].u||0)){n++;if(!dry){S[c][id]=v;push(c,id)}}}));if(!dry)save();return n};
const bytes=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
/* 고친 내용을 주소 뒤(#s=)에 눌러 담는다. 서버로는 가지 않는다 */
const zip=async(b,k)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new k('deflate-raw'))).arrayBuffer());
const linkOut=async()=>{const z=await zip(new TextEncoder().encode(pack()),CompressionStream);let t='';z.forEach(c=>t+=String.fromCharCode(c));return location.origin+location.pathname+'#s='+btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
let inbox=null;
const linkIn=async()=>{const h=location.hash;if(!h.startsWith('#s='))return;try{history.replaceState(null,'','#now')}catch{}
  try{const x=JSON.parse(new TextDecoder().decode(await zip(bytes(h.slice(3).replace(/-/g,'+').replace(/_/g,'/')),DecompressionStream))),n=merge(x,1);if(!n)return toast('이미 반영된 일정');inbox=x;open('받은 일정',`<p>바뀐 내용 ${n}개</p>`,D,'<button class="pri" data-act="take">반영</button><button data-act="close">취소</button>')}catch{toast('링크 오류. 다시 받아보기')}};
const offline=async()=>{const el=()=>$('#off');try{const c=await caches.open('sg27'),L=[...new Set(['./','index.html','style.css','data.js','globe.js','app.js','earth.webp','night.webp','globe.webp',...[4,5,6,7].map(d=>`c-${d}.webp`),...Object.values(PHOTO).flatMap(p=>[p.f,p.f.replace('p-','t-')]),...Object.keys(MAPS).map(k=>`map-${k}.webp`),...['css','js'].map(x=>'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.'+x)])];let n=0,bad=0;
  for(const u of L){try{const r=await fetch(u,{cache:'reload',mode:'cors'});if(r.ok)await c.put(u,r);else if(!/^t-/.test(u))bad++}catch{bad++}n++;if(el())el().textContent=`${Math.round(n/L.length*100)}%`}
  if(bad)throw 0;loc.off=1;save();if(el())el().textContent='저장됨';toast('저장됨. 인터넷 없이도 열림')}catch{if(el())el().textContent='다시 시도';toast('저장 실패. 와이파이에서 다시')}};
const VW={now:vNow,plan:vPlan,places:vPlaces,money:vMoney,prep:vPrep};let last='';
$('#tabs').innerHTML=TABS.map(t=>`<button data-tab="${t[0]}">${ic(t[0])}${t[1]}</button>`).join('');
/* 바뀐 게 없으면 다시 그리지 않는다. 다시 그릴 때는 스크롤과 펼친 칸을 그대로 둔다 */
const render=()=>{const app=$('#app'),v=$('#view'),same=app.dataset.v===V;app.dataset.v=V;app.classList.toggle('home',V==='now'&&!during(sgNow()));app.dataset.d=D;
  const h=VW[V]();if(h!==last||!same){last=h;const y=v.scrollTop,f=document.activeElement?.id==='pq',dx=$('.dl')?.scrollLeft||0,od=same?$$('#view details').map(d=>d.open):[];
    v.innerHTML=h;v.scrollTop=y;const nd=$$('#view details');if(nd.length===od.length)nd.forEach((d,i)=>d.open=od[i]);if($('.dl'))$('.dl').scrollLeft=dx;if(f){const q=$('#pq');q?.focus();q?.setSelectionRange(9999,9999)}
    const gs=$('#gslot');gs?Globe.mount(gs):Globe.off();$('meta[name=theme-color]').content=gs?'#060c1f':'#f3f4f8'}
  $('#tabs').style.setProperty('--i',TABS.findIndex(t=>t[0]===V));$$('#tabs button').forEach(b=>b.dataset.tab===V?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));$('#cbtn').hidden=V!=='plan';shade();drawMap()};
const shade=()=>{const k=$('.sky');$('#tabs').classList.toggle('dk',!!k&&innerWidth<900&&k.getBoundingClientRect().bottom-34>$('#tabs').getBoundingClientRect().top+30)};
{let t=0;$('#view').addEventListener('scroll',()=>{if(!t)t=requestAnimationFrame(()=>{t=0;shade()})},{passive:true});addEventListener('resize',shade)}
const SC={},calm=matchMedia('(prefers-reduced-motion:reduce)');
/* 메뉴를 오가도 보던 자리로. 폰 뒤로 가기를 누르면 홈으로 */
const go=(v,d,keep,pop)=>{const w=$('#view'),from=V;$('#toast').classList.remove('on');SC[V]=w.scrollTop;V=v;if(d)D=+d;sel=null;w.scrollTop=0;render();w.scrollTop=keep&&SC[v]||0;shade();if(!calm.matches)w.animate([{opacity:.2,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.9,.25,1)'});
  if(!pop)try{const u='#'+(v==='plan'?'day'+D:v);from==='now'&&v!=='now'?history.pushState(null,'',u):history.replaceState(null,'',u)}catch{}};
addEventListener('popstate',()=>{if(location.hash.startsWith('#s='))return;const h=location.hash.slice(1),d=/^day([4-7])$/.exec(h);if(sh.open)close();go(d?'plan':TABS.some(t=>t[0]===h)?h:'now',d?.[1],1,1)});
const vote=k=>{const p={...(S.votes[me]?.p||{})};p[k]?delete p[k]:p[k]=1;S.votes[me]={p,u:Date.now()};push('votes',me);save();render();
  if(sh.open){const b=[...sh.querySelectorAll('[data-vote]')].find(b=>b.dataset.vote===k);if(b){b.outerHTML=heart(k,b.classList.contains('t'))}}};
const ACT={close,buyex:()=>{loc.buy=Object.fromEntries(BUYEX.map(k=>[k,1]));save();render();toast(BUYEX.length+'개 담음')},offline,take:()=>{const n=merge(inbox);inbox=null;close();render();toast(`${n}개 반영됨`)},sharelink:async()=>{if(!COLLS.some(c=>Object.keys(S[c]).length))return toast('고친 내용 없음');let u;try{u=await linkOut()}catch{return toast('이 브라우저에서는 안 됨. 크롬으로 열기')}if(navigator.share)try{return await navigator.share({title:'싱가포르 연수',url:u})}catch(e){if(e?.name==='AbortError')return}copy(u,'링크 복사됨')},back:()=>{const h=hist.pop();if(!h)return close();cur=[h[0],h[1]];h[0](...h[1]);sh.scrollTop=h[2]},votefood:()=>{F={q:'',c:'food'};F.s='';go('places')},undo:()=>{undo?.();$('#toast').classList.remove('on')},add:()=>sheetEdit(null,{}),copyday:()=>copy(dayTxt(D)),copyall:()=>copy([4,5,6,7].map(dayTxt).join('\n\n')),
  cands:b=>{cand=!cand;b.setAttribute('aria-pressed',cand);b.classList.toggle('dark',cand);drawMap()},msize:b=>{const w=$('#mapw'),g=w.style.getPropertyValue('--mh')==='66vh';w.style.setProperty('--mh',g?'34vh':'66vh');b.textContent=g?'지도 크게':'지도 작게';setTimeout(()=>drawMap(true),60)},
  mapon:()=>{$('#app').classList.toggle('mapon');render();setTimeout(()=>drawMap(true),60)},
  copyvote:()=>{const L=allPlaces().filter(p=>votes(p.id)).sort((a,b)=>votes(b.id)-votes(a.id));if(!L.length)return toast('찜한 곳 없음');copy('가고 싶은 곳\n'+L.map(p=>`- ${p.n} (${p.f||CATS[p.c]}, ${AREAS[p.a]}) ${votes(p.id)}표 ${G(p)}`).join('\n'))},
  reset:()=>open('초기화','<p>이 기기의 일정, 찜, 가계부 삭제. 복구 불가</p><button class="del" data-act="resetgo">지우기</button><button data-act="close">취소</button>'),resetgo:()=>{try{localStorage.removeItem(KEY)}catch{}location.reload()},
  rate:()=>nav(sheetRate),cur:b=>{loc.won=loc.won?0:1;save();b.textContent=loc.won?'원':'S$';$('#ma').focus()},syncinfo:()=>open('저장',`<p>${mode==='shared'?'일정, 찜은 바로 공유됨. 각자 준비 목록은 이 기기에만 저장':window.claude?.use?'이 기기에만 저장 중. 같이 편집하려면 편집자 초대와 Claude 계정 필요':'이 기기에만 저장 중'}</p>`)};
document.addEventListener('click',e=>{if(e.target===sh){const r=sh.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right||e.clientY>r.bottom)return close()}
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.act)ACT[d.act]?.(b);else if(d.tab)d.tab===V?$('#view').scrollTo({top:0,behavior:calm.matches?'auto':'smooth'}):go(d.tab,null,1);else if(d.day)go('plan',d.day);else if(d.stop){const x=item(d.stop);if(V==='plan'){sel=d.stop;$$('.stop').forEach(s=>s.classList.toggle('sel',s.dataset.stop===sel));drawMap();focusStop(sel)}nav(sheetStop,d.stop)}
  else if(d.edit)nav(sheetEdit,d.edit);else if(d.pick)nav(sheetPick,d.pick);else if(d.place)nav(sheetPlace,d.place);else if(d.big)nav(sheetBig,d.big,d.ko);else if(d.help)nav(sheetHelp,+d.help);else if(d.en)nav(sheetEn,d.en);else if(d.vote)vote(d.vote);else if(d.put)nav(sheetPut,d.put);
  else if(d.set){const x=item(d.set);close();D=x.d;commit([['stops',x.id,{...clean(x),p:d.p,st:x.st==='pick'?'ok':x.st}]],`${x.d}일 ${x.t}: ${place(d.p).ko||place(d.p).n}`)}
  else if(d.newat){const p=place(d.newat);nav(sheetEdit,null,{p:p.id,t:p.ko||p.n,k:p.c==='cafe'?'food':p.c})}
  else if(d.del){const x=item(d.del);close();commit([['stops',x.id,{...clean(x),del:1}]],`'${x.t}' 일정 삭제됨`)}
  else if(d.orig){close();commit([['stops',d.orig,{gone:1}]],'원래대로')}
  else if(d.delp){close();commit([['places',d.delp,{...S.places[d.delp],del:1}]],'장소 삭제됨')}
  else if(d.exp)addExp(d.exp);else if(d.ex)nav(sheetExp,d.ex);else if(d.delx){close();commit([['exp',d.delx,{...S.exp[d.delx],del:1}]],'삭제됨')}else if(d.tip)nav(sheetTip,+d.tip);
  else if(d.cp)copy(d.cp);else if(d.fc){F.c=d.fc;render()}else if(d.seg!==undefined){if(sh.open)close();F.s=d.seg;$('#app').classList.remove('mapon');go('places');if(d.grp){const k=$$('#view .blk')[+d.grp];if(k)$('#view').scrollTop+=k.getBoundingClientRect().top-$('#view').getBoundingClientRect().top-80}}else if(d.late){const n=sgNow(),dd=Math.min(n.d,7),L=shift(dd,(n.d===4?day4(n.m):n.m)+1,+d.late);if(L.length)commit(L,`남은 일정 ${L.length}개를 ${d.late}분 옮김`);else toast('옮길 일정 없음')}
  else if(d.say){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(d.say);u.lang='en-US';u.rate=.85;speechSynthesis.speak(u)}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.buy){loc.buy={...loc.buy};t.checked?loc.buy[t.dataset.buy]=1:delete loc.buy[t.dataset.buy];save();$('#buyt').innerHTML=buyT()}else if(t.dataset.todo&&SHARED.includes(+t.dataset.todo)){const on=t.checked?1:0;commit([['conf','t'+t.dataset.todo,{on}]],on?'완료':'완료 취소')}else if(t.dataset.todo){t.checked?loc.todo[t.dataset.todo]=1:delete loc.todo[t.dataset.todo];save();if(V==='prep')render()}});
document.addEventListener('input',e=>{if(e.target.id==='pq'){F.q=e.target.value;$('#pll').innerHTML=plList(plFiltered());drawMap()}});
{let y0=null,dy=0;sh.addEventListener('touchstart',e=>{y0=e.target.closest('.hd')&&!e.target.closest('button')?e.touches[0].clientY:null;dy=0},{passive:true});sh.addEventListener('touchmove',e=>{if(y0===null)return;dy=Math.max(0,e.touches[0].clientY-y0);sh.style.transform=`translateY(${dy}px)`},{passive:true});sh.addEventListener('touchend',()=>{if(y0===null)return;sh.style.transform='';y0=null;if(dy>90)close()})}
{let p=null;const v=$('#view');v.addEventListener('touchstart',e=>{p=V==='plan'&&e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});v.addEventListener('touchend',e=>{if(!p)return;const t=e.changedTouches[0],x=t.clientX-p[0],y=t.clientY-p[1];p=null;if(Math.abs(x)>80&&Math.abs(y)<45){const n=D+(x<0?1:-1);if(n>=4&&n<=7)go('plan',n)}},{passive:true})}
sh.addEventListener('close',()=>{if(!sh.open){hist=[];cur=null;delete sh.dataset.pick}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,v=i=>$('#'+i)?.value;
  if(f.id==='fr'){const n=num(amt(v('r-r')),500,3000,0);if(!n)return toast('500~3000원 사이');loc.rate=n;save();close();render();return toast('환율 바뀜')}
  if(f.id==='fx'){const o=S.exp[f.dataset.id],n=amt(v('x-a'));if(!n)return toast('금액 확인');const w=o.w?Math.round(n):0;close();return commit([['exp',f.dataset.id,{...o,w,a:w?w/rate():n,t:v('x-t').trim(),c:v('x-c'),d:+v('x-d')}]],'저장됨')}
  if(f.id==='fe'){const id=f.dataset.id||'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),o=f.dataset.id?item(id):{k:'see'},late=o.s>=1440,s=late?o.s:mins(v('e-s')),en=late?o.e:mins(v('e-e'));if(en<=s){const w=$('#e-w');w.hidden=false;w.textContent='끝나는 시간 확인';return}
    const p=v('e-p')||null,pc=place(p)?.c,k=f.dataset.id?o.k:({cafe:'food',base:'base'}[pc]||pc||'see'),d=late?o.d:+v('e-d'),n={...clean(o),d,s,e:en,t:v('e-t').trim(),p,n:v('e-n').trim(),st:v('e-st'),k};
    const L=[['stops',id,n]];if($('#e-sh')?.checked&&d===o.d&&en!==o.e)L.push(...shift(d,o.e,en-o.e,id));D=d;close();commit(L,f.dataset.id?(L.length>1?`일정 ${L.length}개 변경됨`:'저장됨'):'일정 추가됨')}});

const h=location.hash.slice(1),n0=sgNow();if(/^day[4-7]$/.test(h)){V='plan';D=+h.slice(3)}else if(TABS.some(t=>t[0]===h))V=h;else if(during(n0)){V='now';D=Math.min(n0.d,7)}
render();connect();linkIn();getWx();document.addEventListener('visibilitychange',()=>{if(!document.hidden)getWx()});addEventListener('hashchange',linkIn);
if(WEB&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
setInterval(()=>{getWx();if(V==='now'&&!sh.open)render()},60000);
}
