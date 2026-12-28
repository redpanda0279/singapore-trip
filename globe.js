/* 첫 화면: 지구에서 싱가포르 섬까지 한 번에 내려간다. 지구 사진 NASA Blue Marble */
const Globe=(()=>{
const el=document.createElement('div'),gc=document.createElement('canvas'),oc=document.createElement('canvas');el.className='gl';el.setAttribute('role','img');el.setAttribute('aria-label','부산에서 다낭을 거쳐 싱가포르로 가는 항로');el.append(gc,oc);
const T=Math.PI/180,HOME=[113,11],AT=[103.823,1.345],still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const P={PUS:[128.94,35.18],DAD:[108.2,16.04],SIN:[103.99,1.36]};
let gl,u,W=0,H=0,dpr=1,x0=0,y0=0,r0=0,cx=0,cy=0,R=0,lon=HOME[0],lat=HOME[1],turn=0,prog=0,z=0,state=0,raf=0,late=0,tags=[],isle=null;
const flat=new Image();flat.onload=()=>{el.classList.add('on');draw()};flat.src='globe.webp';
const cl=x=>Math.min(1,Math.max(0,x)),st=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const x3=([o,a])=>{o*=T;a*=T;return[Math.cos(a)*Math.sin(o),Math.sin(a),Math.cos(a)*Math.cos(o)]};
const arc=(a,b,h)=>{const p=x3(a),q=x3(b),w=Math.acos(p[0]*q[0]+p[1]*q[1]+p[2]*q[2]),L=[];for(let i=0;i<=40;i++){const t=i/40,s=Math.sin((1-t)*w)/Math.sin(w),e=Math.sin(t*w)/Math.sin(w),k=1+h*Math.sin(Math.PI*t);L.push([0,1,2].map(j=>(p[j]*s+q[j]*e)*k))}return L};
const OUT=[...arc(P.PUS,P.DAD,.1),...arc(P.DAD,P.SIN,.06)],BACK=arc(P.SIN,P.PUS,.24);
const pj=v=>{const o=lon*T,a=lat*T,x=v[0]*Math.cos(o)-v[2]*Math.sin(o),k=v[0]*Math.sin(o)+v[2]*Math.cos(o),y=v[1]*Math.cos(a)-k*Math.sin(a),d=v[1]*Math.sin(a)+k*Math.cos(a);return[cx+x*R,cy-y*R,d>0||x*x+y*y>1]};
/* 섬은 평면으로 봐도 될 만큼 작다 */
const fp=(o,a)=>[cx+(o-lon)*T*R,cy-(a-lat)*T*R];
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}',FS=`precision highp float;uniform vec2 c,o;uniform float r;uniform sampler2D t;
void main(){vec2 p=(gl_FragCoord.xy-c)/r;float d=length(p),e=1.4/r;if(d>1.+e){gl_FragColor=vec4(0.);return;}
float z=sqrt(max(1.-d*d,0.)),s=sin(o.y),q=cos(o.y);float la=asin(clamp(p.y*q+z*s,-1.,1.)),lo=o.x+atan(p.x,z*q-p.y*s);
vec3 m=texture2D(t,vec2(fract(lo/6.2831853+.5),.5-la/3.1415927)).rgb;
float l=dot(vec3(p,z),normalize(vec3(-.42,.5,.76)));m*=.62+.52*smoothstep(-.3,.95,l);
m=mix(m,vec3(.80,.91,1.),pow(1.-z,3.2)*.55);float a=1.-smoothstep(1.-e,1.+e,d);gl_FragColor=vec4(m*a,a);}`;
/* 지구 사진을 못 쓰면 미리 그려둔 그림으로 */
const fail=()=>{gl=null;state=1;gc.style.display='none';clearTimeout(late);if(!prog)route();else draw()};
const init=()=>{state=1;late=setTimeout(()=>{if(state<2)route()},1400);try{gl=gc.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});if(!gl)return fail();
  const s=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,x);gl.compileShader(o);return o},p=gl.createProgram();gl.attachShader(p,s(gl.VERTEX_SHADER,VS));gl.attachShader(p,s(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return fail();gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const U=n=>gl.getUniformLocation(p,n);u={c:U('c'),o:U('o'),r:U('r')};gc.addEventListener('webglcontextlost',fail);
  const i=new Image();i.onerror=fail;i.onload=async()=>{try{const bm=await i.decode().then(()=>createImageBitmap(i));if(!gl)return;gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bm);bm.close();if(gl.getError())return fail();
    [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(x=>gl.texParameteri(gl.TEXTURE_2D,...x));state=2;clearTimeout(late);el.classList.add('on');spin()}catch{fail()}};i.src='earth.webp'}catch{fail()}};
/* z 0: 지구, 1: 섬이 화면 가득. 배율은 지수로 키워야 일정하게 내려가는 느낌이 난다 */
const cam=()=>{const pc=W>=900||W>H*1.35,r1=(pc?W*.46:W*.93)/(.448*T),k=1-st(0,.8,z);R=r0*Math.exp(z*Math.log(r1/r0));const s=k*r0/R;lon=AT[0]+(HOME[0]-AT[0])*s+turn*(1-st(0,.2,z));lat=AT[1]+(HOME[1]-AT[1])*s;cx=x0+((pc?W*.64:W/2)-x0)*st(0,.8,z);cy=y0+(H*(pc?.52:.505)-y0)*st(0,.8,z)};
const draw=()=>{if(!W)return;cam();const ga=1-st(.34,.5,z);gc.style.opacity=ga;if(gl&&state===2&&ga>0){gl.viewport(0,0,gc.width,gc.height);gl.uniform2f(u.c,cx*dpr,gc.height-cy*dpr);gl.uniform2f(u.o,lon*T,lat*T);gl.uniform1f(u.r,R*dpr);gl.drawArrays(gl.TRIANGLES,0,3)}
  const g=oc.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  if(state!==2&&flat.naturalWidth&&ga>0){g.globalAlpha=ga;const s=R*1.02;g.drawImage(flat,cx-s,cy-s,s*2,s*2);g.globalAlpha=1}
  const ia=st(.3,.44,z);if(isle&&ia>0){g.globalAlpha=ia;g.fillStyle='#17181c';g.beginPath();isle.poly.forEach(r=>{r.forEach((p,i)=>{const q=fp(p[0],p[1]);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath()});g.fill();
    const n=cl((z-.74)/.24);if(n>0){g.strokeStyle='#fff';g.lineWidth=W>=900?4:2.8;g.lineJoin=g.lineCap='round';isle.lines.forEach(l=>{const k=Math.max(2,Math.ceil(l.length*n));g.beginPath();for(let i=0;i<k&&i<l.length;i++){const q=fp(l[i][1],l[i][0]);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}g.stroke()})}g.globalAlpha=1}
  const ta=st(.88,.99,z);tags.forEach(t=>{const q=fp(t.o,t.a);t.e.style.transform=`translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`;t.e.style.opacity=ta;t.e.style.visibility=ta>.05?'visible':'hidden'});
  const fa=1-st(.06,.2,z);if(prog<=0||fa<=0)return;g.globalAlpha=fa;
  const line=(L,n,c,w,d)=>{g.beginPath();let on=0;for(let i=0;i<n;i++){const p=pj(L[i]);if(!p[2]){on=0;continue}on?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);on=1}g.strokeStyle=c;g.lineWidth=w;g.setLineDash(d||[]);g.lineCap='round';g.stroke();g.setLineDash([])};
  const n=Math.max(2,Math.round(OUT.length*Math.min(1,prog)));if(prog>=1)line(BACK,BACK.length,'#ffffffc0',1.6,[1,6]);line(OUT,n,'#fff',3);
  g.font='700 13px -apple-system,BlinkMacSystemFont,"Pretendard Variable",Pretendard,sans-serif';g.textBaseline='middle';
  [['PUS','부산',1,0],['DAD','다낭',-1,.5],['SIN','싱가포르',-1,1]].forEach(([k,t,s,at])=>{if(prog<at)return;const p=pj(x3(P[k]));if(!p[2])return;g.beginPath();g.arc(p[0],p[1],k==='DAD'?3.5:5,0,7);g.fillStyle='#fff';g.fill();
    g.shadowColor='#03102ecc';g.shadowBlur=5;g.textAlign=s>0?'left':'right';g.fillText(t,p[0]+s*11,p[1]);g.fillText(t,p[0]+s*11,p[1]);g.shadowBlur=0});
  if(prog<1){const a=pj(OUT[Math.max(0,n-3)]),b=pj(OUT[n-1]);g.save();g.translate(b[0],b[1]);g.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2);g.scale(1.25,1.25);g.translate(-12,-12);g.fillStyle='#fff';g.fill(new Path2D('M21 16v-2l-8-5V3.5C13 2.67 12.33 2 11.500 2S10 2.670 10 3.500V9l-8 5v2l8-2.500V19l-2 1.500V22l3.500-1 3.500 1v-1.500L13 19v-5.500l8 2.500z'));g.restore()}g.globalAlpha=1};
const run=(ms,f,end)=>{cancelAnimationFrame(raf);const t0=performance.now(),k=t=>{const x=cl((t-t0)/ms);f(x);draw();x<1?raf=requestAnimationFrame(k):end?.()};raf=requestAnimationFrame(k)};
const ease=x=>1-Math.pow(1-x,4),soft=x=>x<.5?4*x*x*x:1-Math.pow(2-2*x,3)/2;
const route=()=>{if(still){prog=1;return draw()}run(1500,x=>{prog=x},()=>{prog=1;draw()})};
/* 그림과 같은 자리에서 한 바퀴 돌고 멈춘다. 처음 한 번만 */
const spin=()=>{const go=prog<=0;if(still||z>.05){prog=1;return draw()}cancelAnimationFrame(raf);if(!go)prog=1;run(2300,x=>{turn=-360*(1-soft(x))},()=>{turn=0;go?route():draw()})};
const size=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h||w===W&&h===H)return;W=w;H=h;dpr=Math.min(devicePixelRatio||1,2);[gc,oc].forEach(c=>{c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)});const pc=w>=900||w>h*1.35;x0=pc?w*.64:w/2;r0=pc?Math.min(h*.43,w*.29):Math.min(w*.53,h*.36);y0=pc?h*.56:h*.645;draw()};
new ResizeObserver(size).observe(el);
let d=null,back=0;
el.addEventListener('pointerdown',e=>{if(z<.05){d=[e.clientX,turn];clearTimeout(back)}});
addEventListener('pointermove',e=>{if(!d||Math.abs(e.clientX-d[0])<4&&prog===1)return;cancelAnimationFrame(raf);prog=1;turn=d[1]-(e.clientX-d[0])/r0/T*.9;draw()});
const up=()=>{if(!d)return;d=null;back=setTimeout(()=>{const a=turn;if(Math.abs(a)<.5)return;still?(turn=0,draw()):run(1300,x=>{turn=a*(1-ease(x))})},1600)};addEventListener('pointerup',up);addEventListener('pointercancel',up);
document.fonts?.ready.then(()=>draw());
return{mount:(s,q,i)=>{s.append(el);isle=i;tags=q.map(e=>{const[a,o]=e.dataset.ll.split(',');return{e,a:+a,o:+o}});if(!state)init();size();draw()},off:()=>{if(raf){cancelAnimationFrame(raf);raf=0;prog=1;turn=0}},scroll:p=>{p=cl(p);if(Math.abs(p-z)<.0004)return;z=p;if(p>.02&&prog<1){cancelAnimationFrame(raf);prog=1;turn=0}draw()}};
})();
