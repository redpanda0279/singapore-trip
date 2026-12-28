/* 지구본: 부산, 다낭, 싱가포르 항로. 지구 사진 NASA Blue Marble */
const Globe=(()=>{
const el=document.createElement('div'),gc=document.createElement('canvas'),oc=document.createElement('canvas');el.className='gl';el.setAttribute('role','img');el.setAttribute('aria-label','부산에서 다낭을 거쳐 싱가포르로 가는 항로');el.append(gc,oc);
const R0=Math.PI/180,HOME=[113,11],still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const P={PUS:[128.94,35.18],DAD:[108.2,16.04],SIN:[103.99,1.36]};
let gl,u,W=0,H=0,dpr=1,cx=0,cy=0,R=0,lon=HOME[0],lat=HOME[1],prog=0,state=0,raf=0,late=0;
const flat=new Image();flat.onload=()=>{el.classList.add('on');draw()};flat.src='globe.webp';
const x3=([o,a])=>{o*=R0;a*=R0;return[Math.cos(a)*Math.sin(o),Math.sin(a),Math.cos(a)*Math.cos(o)]};
const arc=(a,b,h)=>{const p=x3(a),q=x3(b),w=Math.acos(p[0]*q[0]+p[1]*q[1]+p[2]*q[2]),L=[];for(let i=0;i<=40;i++){const t=i/40,s=Math.sin((1-t)*w)/Math.sin(w),e=Math.sin(t*w)/Math.sin(w),k=1+h*Math.sin(Math.PI*t);L.push([0,1,2].map(j=>(p[j]*s+q[j]*e)*k))}return L};
const OUT=[...arc(P.PUS,P.DAD,.1),...arc(P.DAD,P.SIN,.06)],BACK=arc(P.SIN,P.PUS,.24);
const pj=v=>{const o=lon*R0,a=lat*R0,x=v[0]*Math.cos(o)-v[2]*Math.sin(o),z=v[0]*Math.sin(o)+v[2]*Math.cos(o),y=v[1]*Math.cos(a)-z*Math.sin(a),d=v[1]*Math.sin(a)+z*Math.cos(a);return[cx+x*R,cy-y*R,d>0||x*x+y*y>1]};
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}',FS=`precision highp float;uniform vec2 c,o;uniform float r;uniform sampler2D t,n;
void main(){vec2 p=(gl_FragCoord.xy-c)/r;float d=length(p),e=1.5/r;vec3 L=normalize(vec3(-.52,.50,.69));float h=max(d-1.,0.),sd=.5+.5*dot(normalize(p),normalize(L.xy));
float k=(exp(-h*26.)*.62+exp(-h*7.)*.20)*mix(.28,1.,sd);vec4 bg=vec4(mix(vec3(.30,.55,.98),vec3(.55,.80,1.),exp(-h*30.))*k,k);
if(d>1.+e){gl_FragColor=bg;return;}
float z=sqrt(max(1.-d*d,0.)),s=sin(o.y),q=cos(o.y);float la=asin(clamp(p.y*q+z*s,-1.,1.)),lo=o.x+atan(p.x,z*q-p.y*s);
vec2 uv=vec2(fract(lo/6.2831853+.5),.5-la/3.1415927);vec3 m=texture2D(t,uv).rgb,N=vec3(p,z);float l=dot(N,L),day=smoothstep(-.12,.62,l),sea=smoothstep(.06,.26,m.b-m.r);
float sp=pow(max(dot(reflect(-L,N),vec3(0.,0.,1.)),0.),26.)*sea;float ny=texture2D(n,uv).r;
m=mix(m*vec3(.10,.14,.26),m*(.80+.34*smoothstep(.1,1.,l)),day)+vec3(1.,.95,.85)*sp*.30+vec3(1.,.78,.46)*ny*ny*(1.-day)*1.5;
float f=pow(1.-z,3.4);m=mix(m,vec3(.60,.82,1.),f*.62*mix(.25,1.,sd));
gl_FragColor=mix(vec4(m,1.),bg,smoothstep(1.-e,1.+e,d));}`;
/* 지구 사진을 못 쓰면 미리 그려둔 그림으로 */
const fail=()=>{gl=null;state=1;gc.style.display='none';clearTimeout(late);if(!prog)route();else draw()};
const init=()=>{state=1;late=setTimeout(()=>{if(state<2)route()},1400);try{gl=gc.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});if(!gl)return fail();
  const s=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,x);gl.compileShader(o);return o},p=gl.createProgram();gl.attachShader(p,s(gl.VERTEX_SHADER,VS));gl.attachShader(p,s(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return fail();gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  u=n=>gl.getUniformLocation(p,n);u={c:u('c'),o:u('o'),r:u('r'),n:u('n')};gc.addEventListener('webglcontextlost',fail);
  const i=new Image();i.onerror=fail;i.onload=async()=>{try{const bm=await i.decode().then(()=>createImageBitmap(i));if(!gl)return;gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bm);bm.close();if(gl.getError())return fail();
    [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(x=>gl.texParameteri(gl.TEXTURE_2D,...x));state=2;clearTimeout(late);el.classList.add('on');spin();dusk()}catch{fail()}};i.src='earth.webp'}catch{fail()}};
/* 불빛은 나중에 받아도 된다 */
const dusk=()=>{gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,1,1,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,new Uint8Array([0]));gl.uniform1i(u.n,1);const i=new Image();i.onload=async()=>{try{const bm=await createImageBitmap(i);gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,gl.LUMINANCE,gl.UNSIGNED_BYTE,bm);bm.close();gl.generateMipmap(gl.TEXTURE_2D);draw()}catch{}};i.src='night.webp'};
const STARS=(()=>{let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;return Array.from({length:110},()=>[r(),r(),0.3+r()*r()*.8,.12+r()*.5])})();
const draw=()=>{if(!W)return;if(gl&&state===2){gl.viewport(0,0,gc.width,gc.height);gl.uniform2f(u.c,cx*dpr,gc.height-cy*dpr);gl.uniform2f(u.o,lon*R0,lat*R0);gl.uniform1f(u.r,R*dpr);gl.drawArrays(gl.TRIANGLES,0,3)}
  const g=oc.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);STARS.forEach(s=>{const x=s[0]*W,y=s[1]*H;if(Math.hypot(x-cx,y-cy)<R*1.05||y<96&&Math.abs(x-cx)<160)return;g.globalAlpha=s[3];g.fillStyle='#fff';g.beginPath();g.arc(x,y,s[2],0,7);g.fill()});g.globalAlpha=1;
  if(state!==2&&flat.naturalWidth)g.drawImage(flat,cx-R*1.25,cy-R*1.25,R*2.5,R*2.5);
  const line=(L,n,c,w,d)=>{g.beginPath();let on=0;for(let i=0;i<n;i++){const p=pj(L[i]);if(!p[2]){on=0;continue}on?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);on=1}g.strokeStyle=c;g.lineWidth=w;g.setLineDash(d||[]);g.lineCap='round';g.stroke();g.setLineDash([])};
  if(prog<=0)return;const n=Math.max(2,Math.round(OUT.length*Math.min(1,prog)));if(prog>=1)line(BACK,BACK.length,'#ffffffb0',1.6,[1,6]);line(OUT,n,'#ffffff',3);
  g.font='600 13px -apple-system,BlinkMacSystemFont,"Pretendard Variable",Pretendard,sans-serif';g.textBaseline='middle';
  [['PUS','부산',1,0],['DAD','다낭',-1,.5],['SIN','싱가포르',-1,1]].forEach(([k,t,s,at])=>{if(prog<at)return;const p=pj(x3(P[k]));if(!p[2])return;g.beginPath();g.arc(p[0],p[1],k==='DAD'?3.5:5.5,0,7);g.fillStyle='#fff';g.fill();if(k!=='DAD'){g.beginPath();g.arc(p[0],p[1],3,0,7);g.fillStyle='#0b63e5';g.fill()}
    g.fillStyle='#fff';g.shadowColor='#03102ecc';g.shadowBlur=5;g.textAlign=s>0?'left':'right';g.fillText(t,p[0]+s*11,p[1]);g.fillText(t,p[0]+s*11,p[1]);g.shadowBlur=0});
  if(prog<1){const a=pj(OUT[Math.max(0,n-3)]),b=pj(OUT[n-1]);g.save();g.translate(b[0],b[1]);g.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2);g.scale(1.15,1.15);g.translate(-12,-12);g.fillStyle='#fff';g.fill(new Path2D('M21 16v-2l-8-5V3.5C13 2.67 12.33 2 11.500 2S10 2.670 10 3.500V9l-8 5v2l8-2.500V19l-2 1.500V22l3.500-1 3.500 1v-1.500L13 19v-5.500l8 2.500z'));g.restore()}};
const run=(ms,f,end)=>{cancelAnimationFrame(raf);const t0=performance.now(),k=t=>{const x=Math.min(1,Math.max(0,(t-t0)/ms));f(x);draw();x<1?raf=requestAnimationFrame(k):end?.()};raf=requestAnimationFrame(k)};
const ease=x=>1-Math.pow(1-x,4),soft=x=>x<.5?4*x*x*x:1-Math.pow(2-2*x,3)/2;
const route=()=>{if(still){prog=1;return draw()}run(1500,x=>{prog=x},()=>{prog=1;draw()})};
/* 그림과 같은 자리에서 한 바퀴 돌고 멈춘다. 처음 한 번만 */
const spin=()=>{const go=prog<=0;if(still){prog=1;return draw()}cancelAnimationFrame(raf);if(!go)prog=1;run(2300,x=>{lon=HOME[0]-360*(1-soft(x))},()=>{lon=HOME[0];go?route():draw()})};
const size=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h||w===W&&h===H)return;W=w;H=h;dpr=Math.min(devicePixelRatio||1,2);[gc,oc].forEach(c=>{c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)});const pc=w>=900||w>h*1.35;cx=pc?w*.66:w/2;R=pc?Math.min(h*.4,w*.27):Math.min(w*.47,h*.325);cy=pc?h*(w>=900?.5:.42):h*.435;draw()};
new ResizeObserver(size).observe(el);
let d=null,back=0;
el.addEventListener('pointerdown',e=>{d=[e.clientX,lon];clearTimeout(back)});
addEventListener('pointermove',e=>{if(!d||Math.abs(e.clientX-d[0])<4&&prog===1)return;cancelAnimationFrame(raf);prog=1;lon=d[1]-(e.clientX-d[0])/R/R0*.9;draw()});
const up=()=>{if(!d)return;d=null;back=setTimeout(()=>{const a=lon,b=HOME[0];if(Math.abs(a-b)<.5)return;still?(lon=b,draw()):run(1300,x=>{lon=a+(b-a)*ease(x)})},1600)};addEventListener('pointerup',up);addEventListener('pointercancel',up);
document.fonts?.ready.then(()=>draw());
return{mount:s=>{s.append(el);if(!state)init();size()},off:()=>{if(raf){cancelAnimationFrame(raf);raf=0;prog=1;lon=HOME[0];lat=HOME[1];draw()}}};
})();
