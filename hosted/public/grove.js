/* The moonlit grove: five nursery plants drawn in points of light on a beach at night.
   Each plant is a list of points; choosing another plant sends every point to a new place. */
{
const sec=document.getElementById("grove"),cv=document.getElementById("groveSky"),
  gl=cv&&cv.getContext("webgl2",{antialias:false,alpha:false,powerPreference:"high-performance"});
if(gl){
let calm=matchMedia("(prefers-reduced-motion: reduce)").matches;const small=innerWidth<760||matchMedia("(pointer:coarse)").matches;
const N=small?32000:80000,TAU=Math.PI*2,DEN=small?1.02:.72;
let seed=11;const R=()=>(seed=seed*16807%2147483647)/2147483647,G=()=>(R()+R()+R()-1.5)/1.5;
const mix=(a,b,t)=>a+(b-a)*t,add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const unit=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

/* ---- plants ---- a part is {w: share of the points, f: () => [position, colour, sway]} */
const bark=[.62,.50,.34],pale=[.92,.80,.56];
const tint=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const trunk=(a,b,r0,r1,rings)=>()=>{const q=R(),ring=R()<.55,h=ring?Math.round(q*rings)/rings:q,t=R()*TAU,r=mix(r0,r1,h)*(ring?1.06:1);
  const p=[mix(a[0],b[0],h)+Math.cos(t)*r,mix(a[1],b[1],h),mix(a[2],b[2],h)+Math.sin(t)*r];return[p,tint(blend(bark,pale,ring?.8:.1),ring?.9:.5),h*.12]};
/* a fan leaf: a stalk, then stiff fingers spread round its end */
const fan=(base,az,el,stalk,size,col,tip,spread,n)=>{const d=unit([Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)]),sag=stalk*.16*Math.cos(el),
  end=add(add(base,d,stalk),[0,-sag,0]),side=unit(cross(d,[0,1,0])),out=unit([d[0],d[1]-.28,d[2]]),nrm=unit(cross(side,out));
  return()=>{if(R()<.1){const t=R(),p=add(base,d,stalk*t);p[1]-=sag*t*t;return[p,tint(pale,.5),t*.5]}
    const k=Math.floor(R()*n),a=(k/(n-1)-.5)*spread,t=Math.pow(R(),.72),l=size*(1-.22*Math.abs(a)/spread*2),w=(R()-.5)*.055*size*Math.sin(Math.PI*Math.min(1,t+.15));
    const c=Math.cos(a),s=Math.sin(a);let p=add(add(end,out,c*l*t),side,s*l*t+w*c);p=add(p,nrm,size*(.10*(k%2?1:-1)*t*(1-t)+.16*Math.abs(s)*t));p[1]-=size*.24*t*t*t;
    return[p,tint(blend(col,tip,t*t),.45+.6*t),.45+.55*t]}};
/* a feather leaf: an arching rib with leaflets both sides */
const feather=(base,az,el,len,droop,leaf,col,tip)=>{const h=[Math.cos(az),0,Math.sin(az)],sd=[-h[2],0,h[0]];
  const rib=t=>[base[0]+h[0]*len*Math.cos(el)*t,base[1]+len*(Math.sin(el)*t-droop*t*t),base[2]+h[2]*len*Math.cos(el)*t];
  return()=>{if(R()<.16){const t=R();return[rib(t),tint(tip,.8),t*.8]}
    const n=56,t=(Math.floor(R()*n)+.5)/n,u=R(),s=R()<.5?-1:1,l=leaf*Math.sin(Math.PI*Math.pow(t*.94+.05,.75)),p=rib(t);
    return[[p[0]+sd[0]*s*l*u+h[0]*l*u*.42,p[1]+l*u*.34-l*u*u*.3,p[2]+sd[2]*s*l*u+h[2]*l*u*.42],tint(blend(col,tip,u),.5+.45*u),t*.8]}};

const plants={
bismarck(){const top=[0,3.15,0],P=[{w:9,f:trunk([0,0,0],top,.34,.25,34)}];
  for(let i=0;i<33;i++){const q=i/32,el=mix(1.35,-.42,Math.pow(q,.8));P.push({w:2.6,f:fan(add(top,[0,.1-q*.35,0]),i*2.39996,el,1.25+.35*q,1.28,[.34,.56,.74],[.86,.95,1],4.6,42)})}return P},
fanpalm(){const P=[];[[0,0,2.9,0],[-.75,.25,2.1,-.5],[.8,-.1,2.35,.55],[.3,.75,1.45,.35],[-.45,-.7,1.6,-.35]].forEach(([x,z,h,l],j)=>{
  const a=[x*.7,0,z*.7],b=[x+l*.7,h,z*1.3];P.push({w:3.2,f:trunk(a,b,.17,.2,18)});
  for(let i=0;i<18;i++){const q=i/17;P.push({w:1.05,f:fan(b,i*2.39996+j,mix(1.3,-.45,q),.62,.62,[.20,.55,.30],[.74,.95,.55],3.5,22)})}});return P},
dragon(){const P=[],tips=[];const grow=(a,d,l,r,k)=>{const b=add(a,d,l);P.push({w:r*l*13,f:()=>{const t=R(),q=R()*TAU,s=unit(cross(d,[.3,.2,1])),u=cross(d,s),rr=r*mix(1,.8,t),c=add(add(add(a,d,l*t),s,Math.cos(q)*rr),u,Math.sin(q)*rr);
    return[c,tint(blend(bark,[.86,.62,.46],Math.pow(.5+.5*Math.sin(q*3+t*9),3)),.75),.05]}});
    if(!k){tips.push(b);return}const n=k===4?5:R()<.35?3:2,o=R()*TAU;for(let i=0;i<n;i++){const z=o+i/n*TAU,s=k===4?.95:.62;grow(b,unit([d[0]+Math.cos(z)*s,d[1]*.8+.34,d[2]+Math.sin(z)*s]),l*(k===4?.62:.78),r*.68,k-1)}};
  grow([0,0,0],[0,1,0],1.55,.34,4);
  tips.forEach(b=>P.push({w:70/tips.length,f:()=>{const k=Math.floor(R()*46),az=k*2.39996,el=mix(1.45,-.12,k/46),t=Math.pow(R(),.8),l=.62;
    return[[b[0]+Math.cos(az)*Math.cos(el)*l*t+G()*.008,b[1]+Math.sin(el)*l*t-.1*t*t,b[2]+Math.sin(az)*Math.cos(el)*l*t+G()*.008],tint(blend([.62,.30,.20],[.34,.86,.50],Math.min(1,t*2.2)),.25+.5*t),.2+.3*t]}}));return P},
bamboo(){const P=[];for(let i=0;i<24;i++){const a=i*2.39996,r=.2*Math.sqrt(i)*1.12,x=Math.cos(a)*r,z=Math.sin(a)*r,h=3.4+R()*1.6,lx=Math.cos(a)*(.25+r*.75),lz=Math.sin(a)*(.25+r*.75);
  const at=t=>[x+lx*t*t*t*1.15,h*(t-.06*t*t*t),z+lz*t*t*t*1.15],n=15;
  P.push({w:1.5,f:()=>{const node=R()<.3,t=node?Math.round(R()*n)/n:R(),q=R()*TAU,c=at(t),w=.05*(1-.55*t)*(node?1.35:1);return[[c[0]+Math.cos(q)*w,c[1],c[2]+Math.sin(q)*w],node?tint([1,.94,.66],1):tint([.50,.72,.30],.62),t*.7]}});
  P.push({w:3,f:()=>{const k=Math.floor(R()*30),t=.34+.66*(k/30),s=Math.sin(k*91.7+i*13.1),q=k*2.4+i,c=at(t),b=.12+.42*Math.abs(s),y=Math.floor(R()*5),aa=q+(y-2)*.42,u=R(),l=.40,w=Math.sin(Math.PI*u)*.032*(R()*2-1);
    return[[c[0]+Math.cos(q)*b+Math.cos(aa)*l*u-Math.sin(aa)*w,c[1]+.05-l*u*.52,c[2]+Math.sin(q)*b+Math.sin(aa)*l*u+Math.cos(aa)*w],tint(blend([.22,.56,.26],[.80,.98,.50],u),.75),.5+.5*t]}})}return P},
cycad(){const P=[{w:12,f:()=>{const k=Math.floor(R()*220),a=k*2.39996,h=k/220,r=.52*Math.sin(Math.PI*(.24+.6*h)),q=R()*TAU,s=.045*Math.sqrt(R());return[[Math.cos(a)*r+Math.cos(q)*s,h*1.25+Math.sin(q)*s,Math.sin(a)*r+Math.cos(q)*s*.5],tint(blend(bark,pale,R()),.7),0]}},
  {w:5,f:()=>{const k=Math.floor(R()*160),a=k*2.39996,h=k/160,r=.2*Math.sin(Math.PI*(.12+.86*h));return[[Math.cos(a)*r+G()*.012,1.2+h*.72+G()*.012,Math.sin(a)*r+G()*.012],[1,.80,.42],.05]}}];
  for(let i=0;i<52;i++){const q=i/51;P.push({w:1.7,f:feather([Math.cos(i*2.4)*.16,1.2,Math.sin(i*2.4)*.16],i*2.39996,mix(1.2,.18,q),2.35-.2*q,mix(.42,.72,q),.36,[.12,.40,.25],[.48,.74,.44])})}return P}};

/* every plant gets N points of x,y,z,sway and r,g,b,size, plus a few low motes around its foot */
const build=k=>{seed=11+k.length*97;const P=plants[k](),W=P.reduce((s,p)=>s+p.w,0),pos=new Float32Array(N*4),col=new Uint8Array(N*4);let i=0;
  const put=(p,c,s,z)=>{pos.set([p[0],Math.max(.01,p[1]),p[2],s],i*4);col.set([c[0]*255,c[1]*255,c[2]*255,z*255].map(v=>Math.max(0,Math.min(255,v))),i*4);i++};
  const M=Math.floor(N*.045);for(let j=0;j<M;j++){const a=R()*TAU,r=.4+3.2*Math.pow(R(),1.5);put([Math.cos(a)*r,.02+.05*R(),Math.sin(a)*r],tint([1,.82,.55],.30+.35*R()),.1,.25)}
  P.forEach((p,j)=>{let n=j===P.length-1?N-i:Math.min(N-i,Math.round(p.w/W*(N-M)));while(n-->0){const[q,c,s]=p.f();put(q,c,s,R()<.035?.95:.22+.3*R())}});
  /* shuffle, so that points cross the whole plant when it changes */
  for(let a=N-1;a>0;a--){const b=Math.floor(R()*(a+1));for(let c=0;c<4;c++){let t=pos[a*4+c];pos[a*4+c]=pos[b*4+c];pos[b*4+c]=t;t=col[a*4+c];col[a*4+c]=col[b*4+c];col[b*4+c]=t}}
  return{pos,col}},made={},shape=k=>made[k]||(made[k]=build(k));

/* ---- drawing ---- */
const prog=(v,f)=>{const p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(([t,s])=>{const o=gl.createShader(t);gl.shaderSource(o,"#version 300 es\nprecision highp float;\n"+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)});
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name;u[n.replace("[0]","")]=gl.getUniformLocation(p,n)}return{p,u}};
const waves=`uniform vec4 rip[6];uniform float T;
vec2 slope(vec2 p,float far){vec2 g=vec2(0);float a=.9,f=1.1,k=.030;for(int i=0;i<6;i++){vec2 d=vec2(cos(a),sin(a));g+=d*cos(dot(d,p)*f+T*sqrt(f)*1.15+a*3.)*k*exp(-far*f*.012);a+=2.1;f*=1.72;k*=.86;}
for(int i=0;i<6;i++){float t=T-rip[i].z;if(rip[i].w<=0.||t<0.||t>7.)continue;vec2 v=p-rip[i].xy;float r=length(v)+.01,w=r-t*1.25;g+=v/r*sin(w*9.)*exp(-w*w*2.6-t*.55)*.32*rip[i].w;}return g;}`;
const sky=prog(`out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(q,0,1);}`,
`in vec2 q;out vec4 o;uniform mat3 cam;uniform vec3 eye,moon,glow;uniform vec2 tn,sh;uniform float lift;uniform vec4 met;uniform float ml,gr;${waves}
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.1+7.)*.27+n(p*4.3+3.)*.15+n(p*8.9)*.08;}
vec3 air(vec3 d){float e=max(d.y,0.),m=max(dot(d,moon),0.);vec3 c=mix(vec3(.052,.092,.185),vec3(.010,.020,.058),pow(e,.42));
c+=vec3(.42,.50,.66)*(.10*pow(m,14.)+.24*pow(m,160.));vec2 p=d.xz/(e+.16);float k=smoothstep(.46,.82,fbm(p*vec2(.55,1.5)+vec2(T*.006,3.)))*smoothstep(.0,.22,e);
return c+k*(vec3(.030,.042,.070)+vec3(.30,.33,.40)*.45*pow(m,9.));}
vec3 disc(vec3 d){float c=dot(d,moon),r=acos(min(c,1.))/.066;if(r>1.02)return vec3(0);vec3 x=normalize(cross(vec3(0,1,0),moon)),y=cross(moon,x);vec2 p=vec2(dot(d,x),dot(d,y))/.066;
float s=smoothstep(.40,.66,fbm(p*1.7+4.));return vec3(1.,.955,.84)*(1.-.34*s-.10*fbm(p*7.))*(.66+.24*sqrt(max(1.-r*r,0.)))*smoothstep(1.02,.97,r);}
void main(){vec3 d=normalize(cam*vec3((q-sh)*tn,-1.)),c;
if(d.y>0.){c=air(d)+disc(d);}else{float t=-eye.y/min(d.y,-.0006);vec3 p=eye+d*t;vec2 g=slope(p.xz,t);vec3 N=normalize(vec3(-g.x,1.,-g.y)),r=reflect(d,N);r.y=abs(r.y);float F=.03+.97*pow(1.-max(dot(-d,N),0.),5.);
c=mix(vec3(.006,.016,.038),air(r)*1.05,clamp(F*1.25,0.,1.));float m=max(dot(r,moon),0.);c+=vec3(1.,.93,.78)*(.8*pow(m,900.)+.08*pow(m,60.))*(.35+F);float az=max(dot(normalize(r.xz),normalize(moon.xz)),0.);c+=smoothstep(-.03,.14,moon.y)*vec3(1.,.93,.76)*(.42*pow(az,520.)*smoothstep(.02,.10,abs(g.x)+abs(g.y))+.045*pow(az,60.))*exp(-t*.012);
float w=length(p.xz);
/* a beach: the plant stands in rippled sand, and the ocean starts behind it */
float edge=12.4+4.2*(n(p.xz*.17+9.)-.5)+1.1*(n(p.xz*.7)-.5)+.28*sin(T*.55+n(p.xz*.12)*9.),s=edge-w;
if(s>-1.4){vec2 q2=p.xz;float wp=fbm(q2*.33),fr=exp(-t*.045),ph=dot(q2,vec2(6.6,3.9))+wp*13.,e1=.35;
vec2 sl=vec2(3.9,2.3)/4.5*cos(ph)*.24*fr*(.45+.9*n(q2*.6+20.))+vec2(n((q2+vec2(e1,0))*.42)-n((q2-vec2(e1,0))*.42),n((q2+vec2(0,e1))*.42)-n((q2-vec2(0,e1))*.42))*.62;
sl+=(vec2(n(q2*17.),n(q2*17.+40.))-.5)*.34*exp(-t*.10);sl-=q2*1.0*exp(-w*w*.62);
vec3 SN=normalize(vec3(-sl.x,1.,-sl.y));float df=max(dot(SN,normalize(moon+vec3(0,.10,0))),0.);
vec2 mx=normalize(moon.xz+1e-5);float al=dot(q2,-mx),ac2=abs(dot(q2,vec2(-mx.y,mx.x)));
float shd=1.-gr*(.62*smoothstep(.34+al*.02,.10,ac2)*smoothstep(-.1,.25,al)*smoothstep(11.,3.,al)+.42*exp(-ac2*ac2*.30-pow((al-9.)*.38,2.))+.55*exp(-w*w*2.2));
vec3 al0=mix(vec3(.90,.79,.62),vec3(1.,.92,.76),n(q2*1.3))*(.86+.28*n(q2*38.)*exp(-t*.12)+.07);
vec3 sd=al0*(vec3(.105,.118,.165)+vec3(.98,.94,.88)*df*shd*smoothstep(-.05,.16,moon.y));
sd+=al0*glow*(.17*exp(-w*w*.10)+.05*exp(-w*w*.02));
float gl2=h(floor(q2*70.));sd+=vec3(1.,.94,.8)*step(.9965,gl2)*.35*df*exp(-t*.16);
for(int i=0;i<6;i++){float a=T-rip[i].z;if(rip[i].w<=0.||a<0.||a>6.)continue;float z=length(q2-rip[i].xy)-a*1.9;sd+=(glow*.6+vec3(.3,.24,.14))*al0*exp(-z*z*7.-a*.75)*.55*rip[i].w;}
float wet=smoothstep(1.7,.15,s);sd=mix(sd,sd*.42+air(vec3(r.x,max(r.y,.02),r.z))*.34,wet);
float fo=n(q2*5.+T*.2)*.6+n(q2*13.)*.4;
c=mix(c,sd,smoothstep(-.12,.10,s));
c+=vec3(.50,.58,.70)*(smoothstep(.30,0.,abs(s))*smoothstep(.28,.62,fo)*.62+smoothstep(.22,0.,abs(s+.95+.3*sin(T*.4+wp*7.)))*smoothstep(.45,.7,fo)*.30);}c=mix(c,vec3(.052,.092,.185),1.-exp(-t*.011));}
if(ml>0.&&d.y>0.){vec2 asp=vec2(tn.x/tn.y,1.),v=(q-met.xy)*asp,e=met.zw*asp;float u=clamp(dot(v,e)/dot(e,e),0.,1.);c+=vec3(.85,.93,1.)*ml*u*u*exp(-dot(v-e*u,v-e*u)*90000.);}
c*=(1.-.22*dot(q,q)*.5)*lift;o=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1);}`);
const pts=prog(`layout(location=0)in vec4 a;layout(location=1)in vec4 ca;layout(location=2)in vec4 b;layout(location=3)in vec4 cb;
uniform mat4 vp;uniform vec3 eye;uniform vec2 sh;uniform float M,px,mir,fade,focus,wide,fall,fl;${waves}out vec3 c;out float A;
float hh(float n){return fract(sin(n)*43758.5453);}
void main(){float id=float(gl_VertexID),r1=hh(id*.0137),r2=hh(id*.0291+5.),r3=hh(id*.0473+9.);
float dim0=1.;
/* a point leaves early or late by chance, and lands from the roots upward */
float s=.24*r1+.34*clamp(b.y/5.6,0.,1.),t=clamp((M-s)/.42,0.,1.);if(fall>.5)t=clamp((M-.24*r1-.10*clamp(b.y/5.6,0.,1.))/.66,0.,1.);float raw=t;t=t*t*(3.-2.*t);
vec3 p=mix(a.xyz,b.xyz,t);float air=4.*t*(1.-t),an=(r2-.5)*1.6*air+(1.-t)*t*(1.-t)*18.;float R=1.+air*(.35+.9*r3);p.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*p.xz*R;p.y=max(.01,p.y+air*(.2+r1*2.3));
if(fall>.5){/* the first arrival: three ribbons of light wind down out of the sky, tightening, and each light peels off to its place */
float e=raw,arm=float(gl_VertexID%3)*2.0944,an2=arm+e*15.5+T*.12,rr=mix(5.2,.55,pow(e,.8)),thick=.10+.34*(1.-e);
vec3 c0=vec3(cos(an2)*rr,mix(12.5,1.2,pow(e,.92)),sin(an2)*rr)+vec3(r2-.5,(r1-.5)*1.3,r3-.5)*2.*thick*vec3(1.);
float home=smoothstep(.34,.62,e),set=smoothstep(.50,1.,e),puff=1.-set,un=puff*puff*(3.2+1.2*r2),ab=atan(b.z,b.x+1e-4)-un,wide2=length(b.xz)*(1.+puff*(.5+1.1*r3))+puff*.9*r2;
vec3 tb=vec3(cos(ab)*wide2,b.y+puff*(.1+1.9*r1)*(1.-.12*b.y),sin(ab)*wide2);
p=mix(c0,tb,home);air=puff;t=set;dim0=smoothstep(0.,.06,e)*(1.+.55*air);}
/* the foot is rooted in the sand; the crown lifts and drifts, and a few points come loose */
if(b.y>.075||wide>.5){float up=smoothstep(.25,2.6,p.y)*t*fl;p.y+=up*(.10+.12*sin(T*.95));float yw=.07*sin(T*.42)*fl;p.xz=mat2(cos(yw),-sin(yw),sin(yw),cos(yw))*p.xz;
float loose=r3>.90?1.:.05;p+=fl*t*loose*vec3(sin(T*(.5+r1)+r2*40.),.8*sin(T*(.4+r2)+r1*50.),cos(T*(.45+r3)+r1*30.))*.17;p.y=max(p.y,.01);}
float w=mix(a.w,b.w,t);float gu=.55+.45*sin(T*.31+p.x*.35);p.x+=w*gu*(.13*sin(T*1.05+p.y*.7+p.z*.5)+.035*sin(T*2.7+p.x*3.+p.z*2.));p.z+=w*gu*.09*cos(T*.85+p.x*.7);p.y+=w*gu*.035*sin(T*1.6+p.x*2.+p.z*1.4);
vec4 k=mix(ca,cb,t);float dim=dim0;
if(mir<0.){vec2 g=slope(p.xz*vec2(1.,1.)+vec2(0.,p.y*.8),2.);p.x+=g.x*p.y*1.5;p.y=-p.y*(1.+g.y*.9);dim=.40*exp(p.y*.17);}
gl_Position=vp*vec4(p,1);float z=gl_Position.w;gl_Position.xy+=sh*z;
float tw=.80+.20*sin(T*(1.+2.*r2)+r1*60.);float sz=(.55+2.3*k.a*k.a*k.a+.75*k.a)*px*.0165/z,base=max(sz*2.6,1.3),coc=max(0.,abs(z-focus)-1.1)/z*px*mix(.052,.016,wide);gl_PointSize=clamp(sqrt(base*base+coc*coc),1.3,72.);
float cover=min(1.,sz*2.6/1.3),near=smoothstep(focus+2.8,focus-2.8,z);dim*=base/max(base,sqrt(base*base+coc*coc)*.86)*mix(.42,1.12,mix(near,.8,wide))*min(1.,pow(12.5/focus,1.2))*mix(1.,smoothstep(3.5,8.,z)*exp(-max(z-focus,0.)*.035)*.95,wide);k.rgb=mix(k.rgb*vec3(.80,.89,1.08),k.rgb,mix(near,.15,wide));c=k.rgb*(1.+.5*air)+air*vec3(.10,.09,.05);A=tw*dim*fade*cover*cover*(k.a>.8?.60:.34);}`,
`in vec3 c;in float A;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;o=vec4(c*A*exp(-r*3.6),1.);}`);
const stars=prog(`layout(location=0)in vec4 a;uniform mat4 vp;uniform vec3 eye;uniform vec2 sh;uniform float T,dpr,lift;out float A;void main(){gl_Position=vp*vec4(eye+a.xyz*50.,1);gl_Position.xy+=sh*gl_Position.w;gl_PointSize=(1.3+2.4*a.w*a.w)*dpr;A=(.35+.9*a.w)*smoothstep(.0,.2,a.y)*(.75+.25*sin(T*(1.+a.w)+a.x*90.))*lift;}`,
`in float A;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;o=vec4(vec3(.86,.92,1.)*A*exp(-dot(p,p)*3.),1);}`);
const motes=prog(`uniform mat4 vp;uniform vec2 sh;uniform vec3 glow;uniform float T,px,lift;out vec3 c;float hh(float n){return fract(sin(n)*43758.5453);}
void main(){float i=float(gl_VertexID)+1.,a=hh(i*.37),b=hh(i*.71),k=hh(i*1.13),t=fract(T*(.022+.03*b)+k),r=.5+5.5*sqrt(a),an=a*91.+T*(.05+.09*b);
vec3 p=vec3(cos(an)*r,.03+t*(2.+4.5*b),sin(an)*r);p.x+=.25*sin(T*.7+i);gl_Position=vp*vec4(p,1);float z=gl_Position.w;gl_Position.xy+=sh*z;gl_PointSize=clamp((.7+1.5*k*k)*px*.05/z,1.5,26.);
c=mix(glow,vec3(1.,.90,.66),step(.6,b))*smoothstep(0.,.12,t)*smoothstep(1.,.55,t)*(.35+.65*pow(.5+.5*sin(T*(1.+2.*b)+i),2.))*.75*lift;}`,
`in vec3 c;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;o=vec4(c*exp(-r*4.),1);}`);
const buf=(d,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,u);return b};
/* before the first plant the points are star dust, scattered low over the water */
seed=5;const dust={pos:new Float32Array(N*4),col:new Uint8Array(N*4)};
for(let i=0;i<N;i++){const u=R(),a=(i%3)*TAU/3+u*4.5+G()*.45,r=.9+u*4.6+G()*.5;dust.pos.set([Math.cos(a)*r,7.5+u*6.5,Math.sin(a)*r,.2],i*4);const k=.5+.5*R(),w=R()<.3;dust.col.set(w?[k*255,k*214,k*140,110]:[k*190,k*216,k*255,90],i*4)}
const A={p:buf(dust.pos),c:buf(dust.col)},B={p:buf(dust.pos),c:buf(dust.col)},vao=gl.createVertexArray(),none=gl.createVertexArray();
gl.bindVertexArray(vao);[[A.p,gl.FLOAT,false],[A.c,gl.UNSIGNED_BYTE,true],[B.p,gl.FLOAT,false],[B.c,gl.UNSIGNED_BYTE,true]].forEach(([b,t,n],i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,t,n,0,0)});
const load=(o,d)=>{gl.bindBuffer(gl.ARRAY_BUFFER,o.p);gl.bufferData(gl.ARRAY_BUFFER,d.pos,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,o.c);gl.bufferData(gl.ARRAY_BUFFER,d.col,gl.STATIC_DRAW)};
const BN=small?9000:22000,makeWood=()=>{const pos=new Float32Array(BN*4),col=new Uint8Array(BN*4),spots=[];seed=77;
  for(let i=0;i<15;i++){const a=i*2.39996+.5,r=6.6+i*.27;spots.push([Math.cos(a)*r,Math.sin(a)*r,.62+R()*.5,["bismarck","fanpalm","dragon","cycad","fanpalm"][i%5],R()*TAU])}
  const src={};for(const s of spots)src[s[3]]||(src[s[3]]=shape(s[3]));
  for(let i=0;i<BN;i++){const s=spots[i%15],m=src[s[3]],j=(i*7919)%N,x=m.pos[j*4],y=m.pos[j*4+1],z=m.pos[j*4+2],c=Math.cos(s[4]),n=Math.sin(s[4]);
    pos.set([s[0]+(x*c-z*n)*s[2],y*s[2],s[1]+(x*n+z*c)*s[2],m.pos[j*4+3]],i*4);col.set([m.col[j*4],m.col[j*4+1],m.col[j*4+2],Math.min(255,m.col[j*4+3]*1.3)],i*4)}
  return{p:buf(pos),c:buf(col)}};
/* the far grove and the other plants are worked out in spare moments after the first plant lands, so nothing stalls the opening */
let wv=null,wt=0,warming=0,landed=0,pulse=0;const later=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:1200}):setTimeout(f,50);
const woodUp=()=>{if(wv)return;const wood=makeWood();wv=gl.createVertexArray();gl.bindVertexArray(wv);[[wood.p,gl.FLOAT,false],[wood.c,gl.UNSIGNED_BYTE,true],[wood.p,gl.FLOAT,false],[wood.c,gl.UNSIGNED_BYTE,true]].forEach(([b,t,n],i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,t,n,0,0)});gl.bindVertexArray(null);wt=T};
const warmUp=()=>{const k=["bismarck","fanpalm","dragon","cycad","bamboo"].find(k=>!made[k]);if(k){shape(k);later(warmUp)}else later(woodUp)};

/* ---- film ---- the picture is drawn to a texture, then given glow, moonbeams, grain and widescreen bars */
const full="out vec2 v;void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=q;gl_Position=vec4(q*2.-1.,0,1);}";
const soft=prog(full,`in vec2 v;out vec4 o;uniform sampler2D s;uniform vec2 d;uniform float cut;void main(){vec3 c=vec3(0);float w[5]=float[5](.227,.1946,.1216,.054,.0162);for(int i=-4;i<=4;i++)c+=max(texture(s,v+d*float(i)).rgb-cut,0.)*w[abs(i)];o=vec4(c*(1.+cut*1.2),1);}`);
const film=prog(full,`in vec2 v;out vec4 o;uniform sampler2D s,b;uniform vec2 moon;uniform float T,bar,beam;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){vec2 e=(v-.5);float e2=dot(e,e);vec3 c=vec3(texture(s,v+e*e2*.007).r,texture(s,v).g,texture(s,v-e*e2*.007).b);
c+=texture(b,v).rgb*.42*max(1.-c,0.);vec3 r=vec3(0);vec2 st=(moon-v)/16.;vec2 p=v+st*h(gl_FragCoord.xy+T);float k=1.;for(int i=0;i<12;i++){r+=texture(b,clamp(p,.002,.998)).rgb*k;p+=st;k*=.90;}
c+=r*vec3(.86,.93,1.)*.040*beam*max(1.-c,0.);c=c*(1.+c*.10)/(1.+c*.16);c*=1.-e2*.85;c+=(h(gl_FragCoord.xy+fract(T)*91.)-.5)*.020;
c*=smoothstep(bar-.001,bar+.001,v.y)*smoothstep(bar-.001,bar+.001,1.-v.y);o=vec4(c,1);}`);
const plate=()=>{const t=gl.createTexture(),f=gl.createFramebuffer();return{t,f,w:0,h:0}},fit=(p,w,h)=>{w=Math.max(1,w|0);h=Math.max(1,h|0);if(p.w===w&&p.h===h)return;p.w=w;p.h=h;gl.bindTexture(gl.TEXTURE_2D,p.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.bindFramebuffer(gl.FRAMEBUFFER,p.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,p.t,0)};
const shotP=plate(),glowA=plate(),glowB=plate(),from=(t,u)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t)};
const SN=small?500:900,sd=new Float32Array(SN*4);for(let i=0;i<SN;i++){const y=R(),a=R()*TAU,h=Math.sqrt(1-y*y);sd.set([Math.cos(a)*h,y,Math.sin(a)*h,Math.pow(R(),2.6)],i*4)}
const sv=gl.createVertexArray();gl.bindVertexArray(sv);buf(sd);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);

/* ---- state ---- */
const info=[...sec.querySelectorAll("[data-tree]")],keys=info.map(b=>b.dataset.tree),say=document.getElementById("groveSay"),go=document.getElementById("groveGo"),ring=document.getElementById("groveRing"),nextName=document.getElementById("groveNextName"),snd=document.getElementById("groveSound");let queued=-1,first=true;
const LONG=7,EMPTY=.7;let I=0,E=1,grow=3.6,met=[0,0,0,0],mt=2.5;
let W=0,H=0,dpr=1,T=0,M=1,now=dust,at=-1,yaw=.5,vy=0,tilt=0,raf=0,last=0,seen=false,held=0,tour=!calm,wait=0,ri=0,view=null,glow=[.5,.7,.9];
const rip=new Float32Array(24),glows={bismarck:[.55,.8,1],fanpalm:[.5,.95,.5],dragon:[.8,.85,.6],bamboo:[.65,1,.45],cycad:[.6,1,.6]};
const size=()=>{const r=cv.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(devicePixelRatio||1,small?1.35:1.75);cv.width=W*dpr;cv.height=H*dpr;if(W&&!raf)draw()};
function pick(i,byHand){i=(i+keys.length)%keys.length;if(byHand)tour=false;if(i===at)return;
  /* a choice made in the middle of a change waits for it, and hurries it along */
  if(M<1&&at>=0){queued=i;grow=Math.min(grow,1.8);return}at=i;const next=shape(keys[i]);
  if(at>0||i!==0||now!==dust)first=false;load(A,now);load(B,next);now=next;M=0;wait=0;if(!calm)splash(0,0,.8);
  const b=info[i];info.forEach(x=>{x.classList.toggle("now",x===b);x.setAttribute("aria-pressed",x===b)});say.textContent=b.dataset.say;nextName.textContent="Tap for "+info[(i+1)%keys.length].dataset.a;chime(i);const pb=document.getElementById("grovePlant");if(pb){pb.textContent="Plant this "+b.textContent.replace(/^(?!Bis)./,c=>c.toLowerCase());pb.dataset.plant=b.dataset.lab}
  if(!raf)draw()}
const splash=(x,z,p)=>{rip.set([x,z,T,p],ri*4);ri=(ri+1)%6};
/* distance, height, where it looks */
const shots=[[12.6,2.05,2.5],[11.4,.55,2.75],[13,3.2,2.15],[12.6,.8,2.75],[10.8,2.2,1.65]],lens=[...shots[0]];let ptx=0,pty=0,ox=0,oy=0;
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10)};
function camera(){const far=calm?0:1-ease(I/5.6),sweep=calm||at<0?0:Math.sin(Math.PI*M),breathe=calm?0:Math.sin(T*.13)*.5-sweep*(I<LONG?0:1.7),wide=W>900,tall=W/H<.8,f=wide?.36:tall?.44:.42,dist=lens[0]+(wide?0:1.2)+far*9+breathe,cy=Math.max(.35,mix(lens[1],.42,far)+tilt*2.2+oy*.9+(calm?0:.18*Math.sin(T*.19))),ya=yaw-far*1.1+ox*.16,eye=[Math.sin(ya)*dist,cy,Math.cos(ya)*dist],
  F=unit([-eye[0],lens[2]+far*2.4-cy,-eye[2]]),X=unit(cross(F,[0,1,0])),Y=cross(X,F),tn=[f*W/H,f],sh=W>1160?[.08,.12]:wide?[0,.10]:[0,tall?.03:.06],n=.1,z=-1.002,w=-.2002;
  if(tall){const k=Math.max(1,.30/(f*W/H));tn[0]*=k;tn[1]*=k}
  const tr=v=>-(v[0]*eye[0]+v[1]*eye[1]+v[2]*eye[2]),a=1/tn[0],b=1/tn[1];
  return{ya,dist:Math.hypot(...eye),pitch:Math.atan2(lens[2]+far*2.4-cy,dist),eye,X,Y,F,tn,sh,vp:new Float32Array([X[0]*a,Y[0]*b,-F[0]*z,F[0],X[1]*a,Y[1]*b,-F[1]*z,F[1],X[2]*a,Y[2]*b,-F[2]*z,F[2],tr(X)*a,tr(Y)*b,-tr(F)*z+w,tr(F)])}}
function draw(){const c=view=camera(),g=glows[keys[Math.max(0,at)]];for(let i=0;i<3;i++)glow[i]+=(g[i]-glow[i])*.03;
  fit(shotP,cv.width,cv.height);gl.activeTexture(gl.TEXTURE0);fit(glowA,cv.width/4,cv.height/4);fit(glowB,cv.width/4,cv.height/4);gl.bindFramebuffer(gl.FRAMEBUFFER,shotP.f);
  gl.viewport(0,0,cv.width,cv.height);gl.disable(gl.BLEND);gl.useProgram(sky.p);gl.bindVertexArray(none);let u=sky.u;
  /* the moon keeps its place beside the plant while the view turns */
  const lift=ease(I/1.5),my=c.ya+Math.PI+(W>900?-.27:-.125),up=ease(I/3.4),me=Math.max((W>900?.24:.21)-.36*(1-up)+(c.pitch-.065)*.8,-.36+.455*up),mo=[Math.sin(my)*Math.cos(me),Math.sin(me),Math.cos(my)*Math.cos(me)];
  gl.uniformMatrix3fv(u.cam,false,[...c.X,...c.Y,-c.F[0],-c.F[1],-c.F[2]]);gl.uniform3fv(u.eye,c.eye);gl.uniform3fv(u.moon,mo);gl.uniform3fv(u.glow,glow);gl.uniform2fv(u.tn,c.tn);gl.uniform2fv(u.sh,c.sh);gl.uniform1f(u.T,T);gl.uniform4fv(u.rip,rip);gl.uniform1f(u.lift,lift);gl.uniform1f(u.gr,at<0?0:first?ease(M*1.3-.3):1);
  const ma=T-mt;gl.uniform1f(u.ml,ma>0&&ma<1.1?Math.sin(ma/1.1*Math.PI)*1.3:0);{const k=ma*.75;gl.uniform4f(u.met,met[0]+met[2]*k,met[1]+met[3]*k,met[2]*.26,met[3]*.26)}gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  gl.useProgram(stars.p);u=stars.u;gl.bindVertexArray(sv);gl.uniformMatrix4fv(u.vp,false,c.vp);gl.uniform3fv(u.eye,c.eye);gl.uniform2fv(u.sh,c.sh);gl.uniform1f(u.T,T);gl.uniform1f(u.dpr,dpr);gl.uniform1f(u.lift,lift);gl.drawArrays(gl.POINTS,0,SN);
  {gl.useProgram(motes.p);u=motes.u;gl.bindVertexArray(none);gl.uniformMatrix4fv(u.vp,false,c.vp);gl.uniform2fv(u.sh,c.sh);gl.uniform3fv(u.glow,glow);gl.uniform1f(u.T,T);gl.uniform1f(u.px,cv.height/c.tn[1]/2);gl.uniform1f(u.lift,lift*ease((I-1.5)/2));gl.drawArrays(gl.POINTS,0,small?130:240)}
  gl.useProgram(pts.p);u=pts.u;gl.uniformMatrix4fv(u.vp,false,c.vp);gl.uniform2fv(u.sh,c.sh);gl.uniform1f(u.T,T);gl.uniform1f(u.M,M);gl.uniform1f(u.px,cv.height/c.tn[1]/2);gl.uniform1f(u.fade,DEN*lift*E);gl.uniform4fv(u.rip,rip);
  gl.uniform1f(u.focus,c.dist);
  if(wv){gl.bindVertexArray(wv);gl.uniform1f(u.fall,0);gl.uniform1f(u.fl,.6);gl.uniform1f(u.wide,1);gl.uniform1f(u.M,1);gl.uniform1f(u.fade,(small?1.25:1)*E*ease((I-3.8)/2.6)*ease((T-wt)/2.4));/* the far grove keeps its own point count */gl.uniform1f(u.mir,1);gl.drawArrays(gl.POINTS,0,BN)}
  gl.bindVertexArray(vao);gl.uniform1f(u.fade,DEN*lift*E);gl.uniform1f(u.fall,first?1:0);gl.uniform1f(u.fl,1);gl.uniform1f(u.wide,0);gl.uniform1f(u.M,M);gl.uniform1f(u.mir,1);gl.drawArrays(gl.POINTS,0,N);
  gl.disable(gl.BLEND);gl.bindVertexArray(none);gl.useProgram(soft.p);u=soft.u;gl.uniform1i(u.s,0);gl.viewport(0,0,glowA.w,glowA.h);
  for(let i=0;i<4;i++){const a=i%2?glowB:glowA,src=i?(i%2?glowA:glowB):shotP,k=i<2?1:2.6;gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);from(src.t,0);gl.uniform1f(u.cut,i?0:.30-.12*pulse);gl.uniform2f(u.d,i%2?0:k/glowA.w,i%2?k/glowA.h:0);gl.drawArrays(gl.TRIANGLES,0,3)}
  const z=mo[0]*c.F[0]+mo[1]*c.F[1]+mo[2]*c.F[2],d=v=>mo[0]*v[0]+mo[1]*v[1]+mo[2]*v[2];
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.useProgram(film.p);u=film.u;from(shotP.t,0);from(glowB.t,1);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.s,0);gl.uniform1i(u.b,1);gl.uniform2f(u.moon,(d(c.X)/z/c.tn[0]+c.sh[0])*.5+.5,(d(c.Y)/z/c.tn[1]+c.sh[1])*.5+.5);gl.uniform1f(u.T,T%60);gl.uniform1f(u.beam,ease((I-1)/2.5));gl.uniform1f(u.bar,.115*(1-ease((I-2.8)/1.8)));gl.drawArrays(gl.TRIANGLES,0,3)}
function step(t){const d=Math.min(.05,(t-last)/1e3||0);last=t;T+=d;{const s=shots[Math.max(0,at)],k=1-Math.exp(-d*.75);for(let i=0;i<3;i++)lens[i]+=(s[i]-lens[i])*k;ox+=((calm?0:ptx)-ox)*k*2;oy+=((calm?0:pty)-oy)*k*2}
  slow+=d>.030?1:-1;if(slow<0)slow=0;if(slow>50&&dpr>.7){slow=0;dpr*=.8;cv.width=W*dpr;cv.height=H*dpr}
  I=Math.min(LONG,I+d);if(I>EMPTY||at>0||queued>=0)M=Math.min(1,M+d/grow);ring.style.strokeDashoffset=100-100*M;pulse*=Math.pow(.25,d);if(M===1&&at>=0&&!landed){landed=1;pulse=1;if(!calm)splash(0,0,1.4);if(!warming){warming=1;later(warmUp)}}if(M===1){grow=3.6;if(queued>=0){const k=queued;queued=-1;pick(k)}}
  if(!calm&&T-mt>1.2){mt=T+4+Math.random()*7;const l=Math.random()<.5?-1:1;met=[l*-.15+Math.random()*.5-.25,.55+Math.random()*.35,l*.55,-.24]}if(I===LONG&&Math.random()<d*.22)splash((Math.random()-.5)*8,(Math.random()-.5)*8,.55);if(!held){if(!calm)yaw+=d*(.085+(M<1&&at>0?.30*Math.sin(Math.PI*M):0))+vy*d;vy*=Math.pow(.06,d);tilt*=Math.pow(.6,d)}
  if(tour&&M===1&&(wait+=d)>5.5)pick(at+1);draw();raf=seen&&!document.hidden?requestAnimationFrame(step):0}
let slow=0;addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){ptx=e.clientX/innerWidth*2-1;pty=1-e.clientY/innerHeight*2}},{passive:true});
const run=()=>{if(at<0){pick(0);grow=5}if(seen&&!raf&&!document.hidden){last=performance.now();raf=requestAnimationFrame(step)}};
/* the bubble turns one plant into the next. On a device set to reduce motion, pressing it is also what starts the film */
go.addEventListener("click",()=>{if(calm){calm=false;tour=true}pick(at+1)});

/* names are doors too: each brings its own plant */
info.forEach((b,i)=>b.addEventListener("click",()=>{calm=false;pick(i,true)}));

/* ---- sound, off until asked for ---- wind over water, a low chord and a few bells, all made here */
let ac=null,out,bells,loud=false;
const bell=(f,when,v)=>{const o=ac.createOscillator(),p=ac.createOscillator(),e=ac.createGain(),h=ac.createGain();o.frequency.value=f;p.frequency.value=f*2.76;h.gain.value=.18;e.gain.setValueAtTime(0,when);e.gain.linearRampToValueAtTime(v,when+.02);e.gain.exponentialRampToValueAtTime(.0001,when+3.6);o.connect(e);p.connect(h).connect(e);e.connect(bells);o.start(when);p.start(when);o.stop(when+3.7);p.stop(when+3.7)};
const scale=[293.66,329.63,440,493.88,587.33,659.25,880];
function chime(i){if(ac&&loud)for(let k=0;k<5;k++)bell(scale[(i+k)%5+(k>2?2:0)],ac.currentTime+.1+k*.17,.045)}
function start(){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=0;out.connect(ac.destination);
  const echo=ac.createDelay(1),fb=ac.createGain();echo.delayTime.value=.42;fb.gain.value=.42;bells=ac.createGain();bells.connect(out);bells.connect(echo);echo.connect(fb).connect(echo);fb.connect(out);
  const len=ac.sampleRate*6,b=ac.createBuffer(1,len,ac.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<len;i++){l=l*.97+(Math.random()*2-1)*.03;d[i]=l*4*Math.min(1,i/4000,(len-i)/4000)}
  [[420,.30,.09],[1300,.10,.053]].forEach(([f,v,rate])=>{const n=ac.createBufferSource(),q=ac.createBiquadFilter(),a=ac.createGain(),w=ac.createOscillator(),k=ac.createGain();n.buffer=b;n.loop=true;q.type="lowpass";q.frequency.value=f;a.gain.value=v;w.frequency.value=rate;k.gain.value=v*.6;w.connect(k).connect(a.gain);n.connect(q).connect(a).connect(out);n.start(0,f/400);w.start()});
  [73.42,110,146.83,220,293.66].forEach((f,i)=>{const o=ac.createOscillator(),a=ac.createGain(),w=ac.createOscillator(),k=ac.createGain();o.type=i<2?"triangle":"sine";o.frequency.value=f*(1+(i%2?.0015:-.0015));a.gain.value=.030;w.frequency.value=.035+.013*i;k.gain.value=.022;w.connect(k).connect(a.gain);o.connect(a).connect(out);o.start();w.start()});
  setInterval(()=>{if(loud&&!hush()&&Math.random()<.5)bell(scale[Math.floor(Math.random()*7)],ac.currentTime+Math.random(),.022)},2600)}
const hush=()=>document.hidden||sec.hidden,level=()=>{if(!ac)return;const on=loud&&!hush();if(on)ac.resume();out.gain.cancelScheduledValues(ac.currentTime);out.gain.setTargetAtTime(on?.9:0,ac.currentTime,on?.8:.15)};
snd.addEventListener("click",()=>{loud=!loud;snd.setAttribute("aria-pressed",loud);if(loud&&!ac)start();level();if(loud)chime(Math.max(0,at))});
document.addEventListener("visibilitychange",level);addEventListener("hashchange",()=>requestAnimationFrame(level));
let sx,sy,moved;
cv.addEventListener("pointerdown",e=>{sx=e.clientX;sy=e.clientY;moved=0;held=1;vy=0;try{cv.setPointerCapture(e.pointerId)}catch(x){}});
cv.addEventListener("pointermove",e=>{if(!held)return;const x=e.clientX-sx,y=e.clientY-sy;sx=e.clientX;sy=e.clientY;moved+=Math.abs(x)+Math.abs(y);yaw-=x*.006;vy=-x*.12;tilt=Math.max(-.4,Math.min(1.3,tilt+y*.005));if(!raf)draw()});
cv.addEventListener("pointerup",e=>{held=0;if(moved>8||!view)return;const r=cv.getBoundingClientRect(),c=view,x=((e.clientX-r.left)/W*2-1-c.sh[0])*c.tn[0],y=(1-(e.clientY-r.top)/H*2-c.sh[1])*c.tn[1],d=add(add(c.F,c.X,x),c.Y,y);
  if(d[1]<-.02){const k=-c.eye[1]/d[1];splash(c.eye[0]+d[0]*k,c.eye[2]+d[2]*k,1.3)}else pick(at+1)});
cv.addEventListener("pointercancel",()=>{held=0});
cv.addEventListener("webglcontextlost",e=>{e.preventDefault();sec.classList.add("flat")});
new ResizeObserver(size).observe(cv);
new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;if(seen)run()},{threshold:.12}).observe(cv);
document.addEventListener("visibilitychange",()=>{if(seen)run()});
sec.still=(i,m,t,y,o=LONG)=>{seen=false;I=o;if(raf)cancelAnimationFrame(raf);raf=1;M=1;E=1;const f=first;if(i>=0)shots[i].forEach((v,k)=>{lens[k]=v});if(i!==at)pick(i,true);if(i===0&&o<LONG)first=f;M=m;T=t;if(y!=null)yaw=y;draw()};
}else if(sec)sec.classList.add("flat");
/* over the scene the menu bar is clear; the titles rise only on the first landing */
const root=document.documentElement,bar=()=>root.classList.toggle("night",!sec.hidden&&scrollY<sec.offsetHeight-140);
addEventListener("scroll",bar,{passive:true});addEventListener("hashchange",()=>{sec.classList.add("back");bar();requestAnimationFrame(bar)});bar();
}
