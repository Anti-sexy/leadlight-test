/* What lies outside the window, painted live. Each scene is its own small shader, compiled the first time it is wanted.
   p is a flat picture plane: x right, y up, horizon at 0, roughly -.6 to .8 in view. */
const VIEWS = {
  garden:  { name: 'Garden',  dapple: .8 },
  sea:     { name: 'Sea',     caustic: .5 },
  winter:  { name: 'Winter',  frost: 1 },
  storm:   { name: 'Storm',   wet: 1 },
  autumn:  { name: 'Autumn',  dapple: .9 },
  blossom: { name: 'Blossom', dapple: .5 },
  reef:    { name: 'Reef',    caustic: 1 },
  city:    { name: 'City' },
  cosmos:  { name: 'Cosmos' },
  desert:  { name: 'Desert' },
  falls:   { name: 'Waterfall', caustic: .35, dapple: .5 }
};
const SCENE_HEAD = `
uniform sampler2D uN1,uN2;uniform float uT,uNight,uFlash,uSeed;uniform vec3 uZen,uHor,uDisc,uLit;uniform vec4 uOrb,uBox,uTap;in vec2 uv;out vec4 o;
#define N(q) texture(uN1,q)
#define N0(q) textureLod(uN1,q,0.)
#define below(h,s) smoothstep(s,-(s),p.y-(h))
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 h22(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ridge(float x,float f,float s){return N0(vec2(x*f,s)).b*.72+N0(vec2(x*f*3.7,s+.31)).b*.28;}
vec3 stars(vec2 p,float amt){vec3 c=vec3(0);for(int k=0;k<2;k++){float s=k==0?26.:52.;vec2 g=p*s+float(k)*17.,i=floor(g),h=h22(i);if(h.x<(k==0?.62:.76))continue;float d=length(fract(g)-.2-.6*h),tw=.55+.45*sin(uT*(1.+3.*h.x)+h.y*40.);
  c+=smoothstep(.13,.0,d)*step(k==0?.62:.76,h.x)*tw*mix(vec3(1.,.82,.62),vec3(.7,.85,1.25),h.y)*(.35+2.4*h.y*h.y*h.y);}
  float b=dot(p-vec2(.1,.35),normalize(vec2(.5,.86)));float mw=exp(-b*b*26.)*N(p*.7+.2).b;c+=mw*mw*vec3(.10,.10,.19);
  float cy=floor(uT/7.),f=fract(uT/7.)*7.;if(f<=1.1){vec2 a=vec2(h1(cy)*1.2-.6,.35+.4*h1(cy+3.)),v=normalize(vec2(h1(cy+7.)-.5,-.32));vec2 q=p-a-v*f*.75;float l=dot(q,v);q-=v*clamp(l,-.20,0.);c+=smoothstep(.006,0.,length(q))*smoothstep(-.22,0.,l)*step(f,1.1)*(1.1-f)*vec3(2.2,2.3,2.8);}
  return c*amt;}
vec3 sky(vec2 p,float cloudy){
  float y=p.y;vec3 c=mix(uHor,uZen,pow(smoothstep(-.03,.80,y),.75));vec2 s=p-uOrb.xy;float r=length(s);
  if(uNight>.01)c+=stars(p,uNight*smoothstep(-.02,.2,y));
  c+=uDisc*(.34*exp(-r*2.8)+.75*exp(-r*10.));
  vec2 m=p-uOrb.zw;float mr=length(m);c+=uNight*vec3(.10,.14,.26)*(exp(-mr*4.)+1.4*exp(-mr*16.));
  float disc=smoothstep(.078,.073,mr)*uNight;if(disc>0.){vec4 cr=N(m*1.9+.31);c=mix(c,vec3(1.25,1.27,1.18)*(.62+.62*smoothstep(.30,.62,cr.b))*(.75+.35*dot(m,vec2(-6.,5.))),disc);}
  c=mix(c,uDisc*7.+vec3(1.2,1.,.7)*dot(uDisc,vec3(.6)),smoothstep(.056,.048,r)*smoothstep(0.,.08,dot(uDisc,vec3(.5))));
  if(y<=-.02)return c;vec2 q=vec2(p.x*.55,.42)/(max(y,0.)+.24);vec2 w=vec2(uT*.0045,uT*.0008);
  float a=N(q*.30+w).b*.62+N(q*.95+w*2.3+.3).b*.38,b=N(q*.30+w+normalize(s+1e-4)*vec2(-.018,.018)).b*.62+N(q*.95+w*2.3+.3+normalize(s+1e-4)*vec2(-.02,.02)).b*.38;
  float k=smoothstep(.62-cloudy*.30,.84-cloudy*.22,a)*smoothstep(-.02,.13,y);
  vec3 cc=mix(uHor,uZen,.30)*.85+uDisc*(.16+.95*exp(-r*2.2))*clamp(.62+(a-b)*7.,.1,1.8);cc=mix(cc,cc*.55,smoothstep(.62,.95,a));c=mix(c,cc,k*.88);return c;}
float bird(vec2 p,float f){p.x=abs(p.x);return smoothstep(.0045,.001,abs(p.y-p.x*(.45*f)+p.x*p.x*9.*f))*step(p.x,.030);}
float flock(vec2 p,float seed,float sp){float m=0.;if(p.y<.17||p.y>.55)return m;for(int i=0;i<5;i++){float k=float(i);vec2 a=vec2(mod(uT*sp+seed+k*.075+h1(k+seed)*.05,3.4)-1.7,.36+.10*sin(uT*.13+seed)+.05*h1(k+seed*3.)-abs(k-2.)*.025);if(abs(p.x-a.x)>.028)continue;m=max(m,bird((p-a)*(1.1+.5*h1(k)),sin(uT*(5.+h1(k)*2.)+k*2.)));}return m;}
/* things that drift down (or up): mask, hash, turn */
vec3 drift(vec2 p,float n,vec2 v,float seed){vec2 g=p*n-v*uT*n;float col=floor(g.x);g.y+=h1(col+seed)*7.;vec2 i=floor(g),h=h22(i+seed);vec2 f=fract(g)-.5-(h-.5)*.55;f.x+=.16*sin(uT*1.1+h.x*20.);float a=uT*(.6+h.y)+h.x*9.;return vec3(rot(a)*f,h.y);}
/* the same, for things nearer to their own middle than lim: nothing is turned that will not be seen, and round things need no turning */
vec3 driftin(vec2 p,float n,vec2 v,float seed,float lim){vec2 g=p*n-v*uT*n;float col=floor(g.x);g.y+=h1(col+seed)*7.;vec2 i=floor(g),h=h22(i+seed);vec2 f=fract(g)-.5-(h-.5)*.55;f.x+=.16*sin(uT*1.1+h.x*20.);if(dot(f,f)>lim*lim)return vec3(9.,9.,h.y);float a=uT*(.6+h.y)+h.x*9.;return vec3(rot(a)*f,h.y);}
vec3 driftro(vec2 p,float n,vec2 v,float seed){vec2 g=p*n-v*uT*n;float col=floor(g.x);g.y+=h1(col+seed)*7.;vec2 i=floor(g),h=h22(i+seed);vec2 f=fract(g)-.5-(h-.5)*.55;f.x+=.16*sin(uT*1.1+h.x*20.);return vec3(f,h.y);}
float pines(vec2 p,float base,float sc,float seed,float gap){float m=0.;if(p.y<base||p.y>base+sc*2.6)return m;for(int k=0;k<2;k++){float x=p.x/sc+float(k)*.5+seed,i=floor(x);if(abs((i+.5-float(k)*.5-seed)*sc)<gap)continue;float h=.65+.7*h1(i+seed*7.+float(k)*31.);vec2 q=vec2(abs(fract(x)-.5),(p.y-base)/(sc*1.9*h));float w=(1.-q.y)*.36*(.55+.45*fract(1.-q.y*5.));m=max(m,smoothstep(.02,-.02,q.x-w)*step(0.,q.y)*step(q.y,1.));}return m;}
`;
const SCENE_SRC = {
garden: `vec3 scene(vec2 p){vec3 c=vec3(0);if(p.y>-.084+.02*sin(p.x*3.)){float sw=sin(uT*.7+p.y*3.)*.008+sin(uT*1.9+p.x*9.)*.003,h=.10+.07*ridge(p.x,.22,.1),h3=.01+.03*sin(p.x*1.6+4.);if(p.y>h-.008)c=sky(p,.25);
  if(uNight<1.)c=mix(c,c*.25,flock(p,.4,.035)*(1.-uNight));
  if(p.y>h3-.006){c=mix(c,mix(vec3(.10,.22,.16)*uLit,uHor,.62),below(h,.006));
  h=.055+.045*sin(p.x*2.3+1.)+.05*ridge(p.x,.9,.6);c=mix(c,mix(vec3(.10,.24,.08)*uLit*(.6+.8*N(p*3.).b),uHor,.35),below(h,.005));}
  h=h3;vec4 g=N(vec2(p.x*2.,p.y*7.));c=mix(c,mix(vec3(.22,.42,.07)*uLit*(.6+.8*g.b),uHor,.12),below(h,.004));
  vec2 b=p-vec2(.19,h+.0);float house=step(abs(b.x),.045)*step(-.02,b.y)*step(b.y,.05);float roof=step(abs(b.x),.058*(1.-(b.y-.05)/.045))*step(.05,b.y)*step(b.y,.095);c=mix(c,vec3(.80,.70,.55)*uLit*.8,house);c=mix(c,vec3(.42,.12,.07)*uLit,roof);vec2 wq=abs(vec2(abs(b.x)-.021,b.y-.022))-vec2(.008,.010);c=mix(c,mix(vec3(.05,.07,.1)*uLit,vec3(3.,1.7,.5),smoothstep(.1,.6,uNight)),step(max(wq.x,wq.y),0.));
  for(int k=0;k<2;k++){float s=k==0?-1.:1.;vec2 q=p-vec2(s*.66+sw*2.,.34+.04*s);vec2 cg=(p+sw*2.2)*8.5+float(k)*3.7,ci=floor(cg),ch=h22(ci),cf=fract(cg)-.5-(ch-.5)*.55;float cl=length(cf),d=length(q*vec2(1.,1.15))-.33+(N(p*vec2(1.1,1.2)+float(k)*.3+sw).b-.5)*.30+(cl-.42)*.075;
    c=mix(c,vec3(.12,.07,.04)*uLit,smoothstep(.012,-.012,abs(p.x-s*.62-sin(p.y*7.)*.012)-.028+.02*p.y)*step(-.12,p.y)*step(p.y,.4));if(d>.007)continue;vec4 l=N((p+sw*2.5)*4.2);l.b=l.b*.45+N((p+sw*3.)*11.).b*.25+.30*smoothstep(.55,.05,cl+cf.y*.6-cf.x*.25*s);
    c=mix(c,vec3(.11,.27,.04)*uLit*(.35+1.5*l.b*l.b)*(1.+.9*smoothstep(.15,-.25,d-.1*s*q.x))*mix(vec3(.82,1.,.75),vec3(1.25,1.08,.7),ch.x)+uDisc*vec3(.4,.8,.1)*.10*l.b,smoothstep(.007,-.007,d));}}
  for(int k=0;k<5;k++){float z=float(k),y0=-.05-z*z*.028-z*.035,sc=.030+.017*z;float hh=y0+.02*sin(p.x*3.+z*2.);if(p.y>hh+.013+1.72*sc||k<4&&p.y<y0-.063-.056*z+.02*sin(p.x*3.+z*2.+2.)-.032)continue;c=mix(c,vec3(.15,.33,.05)*uLit*(.45+.9*N(vec2(p.x*(9.-z),p.y*2.+z)).b)*(1.-.09*z),below(hh+(N0(vec2(p.x*6.,z*.2)).b-.5)*.05,.006));
    if(p.y<hh+.004-.42*sc)continue;float x=p.x/sc+z*.37,i=floor(x);for(float j=-1.;j<2.;j++){vec2 r=h22(vec2(i+j,z));vec2 at=vec2((i+j+.5-z*.37+(r.x-.5)*.8)*sc+sin(uT*1.4+r.x*9.+p.x*4.)*.006*(1.+z*.5),hh+.012+r.y*sc*1.3);vec2 q=(p-at)/sc;if(dot(q,q)>.145)continue;float a=atan(q.y,q.x),d=length(q)-.30*(.8+.2*sin(a*5.+r.x*6.));vec3 fc=r.x<.3?vec3(.95,.12,.16):r.x<.5?vec3(1.,.72,.10):r.x<.72?vec3(.92,.88,.98):vec3(.52,.22,.85);
      c=mix(c,fc*uLit*1.25,smoothstep(.07,-.07,d));c=mix(c,vec3(1.,.75,.1)*uLit,smoothstep(.12,.05,length(q)));}}
  if(uNight<1.&&p.y<.09)for(int k=0;k<4;k++){float z=float(k);vec2 a=vec2(sin(uT*.17+z*2.1)*.5+sin(uT*.6+z)*.05,-.12+.10*sin(uT*.43+z*1.7)+.03*sin(uT*2.1+z));vec2 q=p-a;if(dot(q,q)>.0016)continue;q=q*rot(sin(uT*.7+z)*.6);q.x=abs(q.x)/(.35+.65*abs(sin(uT*7.+z*2.)));float d=min(length(q-vec2(.013,.007))-.011,length(q-vec2(.010,-.009))-.008);c=mix(c,(k%2==0?vec3(1.,.55,.08):vec3(.35,.6,1.))*uLit*1.4,smoothstep(.003,-.001,d)*(1.-uNight));
    }
  if(uNight>.02&&p.y<.25){vec2 g2=p*7.+vec2(sin(uT*.21)*.4,uT*.05),i=floor(g2),h_=h22(i);float d=length(fract(g2)-.3-.4*h_+.15*vec2(sin(uT*.9+h_.x*9.),cos(uT*.7+h_.y*9.)));c+=uNight*vec3(1.5,1.7,.25)*exp(-d*d*180.)*max(0.,sin(uT*1.3+h_.x*30.))*smoothstep(.25,-.05,p.y);}
  return c;}`,
sea: `vec3 scene(vec2 p){vec3 c=sky(p,.32);c=mix(c,vec3(.9,.92,.95)*uLit+.02,flock(p*1.1,1.9,.05)*(1.-uNight*.8));
  float hd=(.05+.05*ridge(p.x,1.1,.4))*smoothstep(.12,.42,p.x);c=mix(c,mix(vec3(.12,.16,.11)*uLit,uHor,.42),below(hd,.004)*step(-.002,p.y));
  vec2 L=p-vec2(.40,hd*0.+.085);float tw=step(abs(L.x),.011-.03*L.y)*step(-.01,L.y)*step(L.y,.10);c=mix(c,mix(vec3(.9,.88,.84),vec3(.8,.1,.08),step(.5,fract(L.y*20.)))*uLit*.9,tw);vec2 lp=L-vec2(0,.108);c=mix(c,vec3(.1)*uLit,step(abs(lp.x),.007)*step(abs(lp.y-.004),.012));
  float ba=uT*.8;vec2 bd=vec2(cos(ba),.06);float al=dot(lp,normalize(bd)),ac=abs(lp.x*normalize(bd).y-lp.y*normalize(bd).x);c+=uNight*vec3(1.6,1.4,.9)*(exp(-dot(lp,lp)*2500.)*(1.+2.*max(0.,sin(ba)))+smoothstep(.02+.12*abs(al),0.,ac)*step(0.,al)*exp(-abs(al)*2.6)*.28);
  if(p.y<0.){float z=.12/(.006-p.y);vec2 w=vec2(p.x*z,z);vec4 a=N(w*vec2(.30,.42)+vec2(uT*.010,uT*.030)),b=N(w*vec2(1.1,1.5)+vec2(-uT*.022,uT*.055));float s=a.b*.6+b.b*.4,sl=(a.g-.5)*.9+(b.g-.5)*.9;
    vec3 rf=mix(uHor,uZen,clamp(.15+sl*2.2-p.y*1.3,0.,1.)),dp=vec3(.010,.13,.16)*uLit*(.6+1.5*s);c=mix(dp,rf*.9,mix(.22,.80,exp(p.y*6.))*(.7+.6*s));
    float gl=pow(smoothstep(.42,.74,s+sl*.55),3.);float gx=(p.x-uOrb.x)/(.035-p.y*.55),mx=(p.x-uOrb.z)/(.03-p.y*.42);c+=uDisc*exp(-gx*gx)*(.25+5.*gl)*smoothstep(-.25,.05,uOrb.y);c+=uNight*vec3(.5,.6,.85)*exp(-mx*mx)*(.10+2.6*gl);
    for(int k=0;k<3;k++){float t=fract(uT*.055+float(k)/3.),y=-.10-t*t*.62,am=smoothstep(0.,.35,t)*(1.-smoothstep(.85,1.,t));float e=p.y-y-.018*sin(p.x*4.+float(k)*2.+uT*.2)-.03*(N0(vec2(p.x*.9,float(k)*.3+uT*.01)).b-.5);float cr=smoothstep(.0,.012+.05*t,e)*smoothstep(.05+.09*t,.012,e);c=mix(c,vec3(.06,.42,.42)*uLit,cr*.45*am);float fm=smoothstep(.45,.75,N(vec2(p.x*5.,e*14.-uT*.05)).b+.35*smoothstep(.03,.0,abs(e-.004)));c=mix(c,vec3(.95,.98,1.)*uLit,fm*smoothstep(-.035-.05*t,-.0,e)*smoothstep(.022,.004,e)*am);}}
  float bx=mod(uT*.014+.75,2.6)-1.3;vec2 q=(p-vec2(bx,.004+.004*sin(uT*1.1)))*rot(.05*sin(uT*.9));float hull=step(abs(q.x),.052-.6*max(.012-q.y,0.))*step(-.006,q.y)*step(q.y,.014);c=mix(c,vec3(.32,.08,.05)*uLit,hull);
  float m1=step(0.004,q.x)*step(q.x,.05*(1.-(q.y-.018)/.125))*step(.018,q.y),m2=step(q.x,-.002)*step(-.036*(1.-(q.y-.018)/.10),q.x)*step(.018,q.y);c=mix(c,vec3(1.,.95,.86)*uLit*1.1+uDisc*.12,m1);c=mix(c,vec3(.95,.25,.12)*uLit*1.1+uDisc*.08,m2);c+=uNight*vec3(2.,1.2,.4)*exp(-dot(q-vec2(0,.02),q-vec2(0,.02))*4000.);
  return c;}`,
winter: `vec3 scene(vec2 p){float hf=-.215+.05*sin(p.x*5.+1.)+.10*p.x*p.x,hm=-.07+.03*sin(p.x*3.+2.)-.02*sin(p.x*7.),hn=.012+.02*sin(p.x*2.+1.),h=0.;vec3 c=vec3(0);if(p.y>hf-.008){if(p.y>hm-.012){if(p.y>hn-.006){float r0=ridge(p.x,.42,.23),r1=ridge(p.x,.6,.71),ha=.05+.36*r0,hb=.02+.14*r1;if(p.y>max(ha,hb)-.008)c=sky(p,.18);
  if(uNight>.01&&p.y>.08&&p.y>max(ha,hb)-.008){float y=p.y;for(int k=0;k<3;k++){float z=float(k);float x=p.x+.18*sin(p.x*2.2+uT*.13+z*2.)+(N(vec2(p.x*.5+uT*.006,z*.3)).b-.5)*.5;float b0=.22+.11*z+.10*sin(x*3.+uT*.11+z);float f=N(vec2(x*1.5+uT*.012,z*.37+y*.03)).b;float a=smoothstep(b0-.03,b0+.03,y)*exp(-(y-b0)*(3.6-z*.5));vec3 co=mix(vec3(.10,1.25,.55),vec3(.55,.20,1.1),smoothstep(0.,.42,y-b0));c+=uNight*co*a*pow(f,2.4)*2.3*(.7+.3*sin(uT*.4+x*5.));}}
  h=ha;if(p.y<h+.006&&p.y>hb-.008){vec4 n=N(p*vec2(1.7,2.4));float sh=smoothstep(-.05,.05,ridge(p.x+.012,.42,.23)-ridge(p.x-.012,.42,.23)+(n.b-.5)*.20);vec3 m=mix(vec3(.72,.80,.95),vec3(.26,.34,.52),sh)*uLit+uDisc*.22*(1.-sh);c=mix(c,mix(m,uHor,.32),below(h,.004));}
  h=hb;c=mix(c,mix(vec3(.36,.46,.60)*uLit,uHor,.30),below(h,.006));
  c=mix(c,mix(vec3(.05,.10,.10)*uLit,uHor,.22),pines(p,.0,.055,3.,-1.));}h=hn;if(p.y<h+.006)c=mix(c,vec3(.74,.81,.93)*uLit*(.86+.2*N(p*vec2(2.,6.)).b),below(h,.004));
  c=mix(c,vec3(.035,.085,.075)*uLit,pines(p,-.05,.11,9.,.19));vec2 q=p-vec2(.02,-.02);float bd=step(abs(q.x),.07)*step(0.,q.y)*step(q.y,.055),rf=step(abs(q.x),.092*(1.-(q.y-.05)/.07))*step(.05,q.y);c=mix(c,vec3(.24,.13,.08)*uLit*(.7+.5*step(.5,fract(q.y*60.))),bd);c=mix(c,vec3(.88,.93,1.)*uLit,rf);vec2 w=abs(vec2(abs(q.x)-.032,q.y-.028))-vec2(.013,.012);float wl=smoothstep(.0,.55,uNight)*.9+.1;c=mix(c,vec3(3.2,1.75,.5)*wl*(.9+.1*sin(uT*7.)),step(max(w.x,w.y),0.));c+=vec3(1.3,.6,.15)*wl*.5*exp(-dot(q-vec2(0,-.02),q-vec2(0,-.02))*60.);
  vec2 s=q-vec2(.05+.05*(q.y-.12)+.02*sin(q.y*14.-uT*.8),.12);c=mix(c,mix(uHor,vec3(.8)*uLit,.5),smoothstep(.012+.12*s.y,0.,abs(s.x))*smoothstep(0.,.02,s.y)*smoothstep(.34,.04,s.y)*.5);
  }h=hm;if(p.y<h+.012){c=mix(c,vec3(.80,.87,.98)*uLit*(.82+.3*N(p*vec2(1.4,4.)+.3).b)+uDisc*.05,below(h,.006));c+=smoothstep(.80,.9,h2(floor(p*150.)))*.35*uLit*below(h,.01)*max(0.,sin(uT*2.+h2(floor(p*150.))*200.));
  }c=mix(c,vec3(.03,.07,.065)*uLit,pines(p,-.24,.27,1.35,.36));}h=hf;if(p.y<h+.008)c=mix(c,mix(vec3(.62,.72,.92),vec3(.92,.96,1.),smoothstep(-.10,.0,p.y-h))*uLit*(.84+.3*N(p*vec2(1.1,3.)).b)+uDisc*.05,below(h,.006));
  for(int k=0;k<4;k++){float z=float(k);vec3 d=driftro(p,17.-z*3.6,vec2(.02+.02*sin(uT*.1+z),-.075-.045*z),z*11.);if(d.z<.35||dot(d.xy,d.xy)>.0123)continue;c=mix(c,vec3(1.,1.02,1.08)*(uLit*1.15+.03),smoothstep(.11,.02,length(d.xy))*step(.35,d.z)*(.35+.6*d.z));}
  return c;}`,
storm: `const vec3 LF[8]=vec3[8](vec3(-.115,.045,.092),vec3(-.005,.092,.112),vec3(.130,.062,.092),vec3(.232,.010,.062),vec3(-.165,-.035,.074),vec3(-.055,-.012,.100),vec3(.075,-.022,.088),vec3(.175,-.052,.058));
float leaves(vec2 p,int m,float t){float d=9.;for(int i=0;i<4;i++){vec3 k=LF[m*4+i];vec2 v=p-k.xy;float a=atan(v.y,v.x),f=float(i)*2.+float(m);d=min(d,length(v)-k.z-.010*abs(sin(a*4.+f+.25*sin(t*2.1+f)))-.005*abs(sin(a*9.-f*2.-t*.9)));}return d;}
vec3 scene(vec2 p){float t=uT;vec2 q=vec2(p.x*.5,.4)/(max(p.y,0.)+.30);float a=N(q*.34+vec2(t*.012,t*.002)+(N(q*.2+t*.004).rg-.5)*.16).b,b=N(q*1.05+vec2(t*.026,.2)).b,d=a*.68+b*.32;
  vec3 c=mix(uHor,uZen,smoothstep(0.,.7,p.y))*(.40+1.25*smoothstep(.75,.30,d));c+=uFlash*vec3(.55,.62,.95)*(.25+1.6*smoothstep(.35,.7,d))*exp(-abs(p.x-(uSeed-.5)*.9)*1.6);
  if(uFlash>.02){float x=(uSeed-.5)*.9,y=p.y,j=0.;for(float k=1.;k<5.;k++)j+=(N0(vec2(uSeed*3.+k*.17,y*.55*k)).b-.5)*.36/k;float l=abs(p.x-x-j);c+=uFlash*step(.02,y)*vec3(2.4,2.6,3.6)*(smoothstep(.005,.0,l)*2.+exp(-l*38.)*.5);float l2=abs(p.x-x-j*1.8-(.45-y)*.35);c+=uFlash*step(.10,y)*step(y,.45)*vec3(1.2,1.3,1.9)*smoothstep(.0035,0.,l2)*2.;}
  float h=.07+.09*ridge(p.x,.4,.5);c=mix(c,mix(vec3(.10,.15,.16)*uLit,uHor,.5),below(h,.008));
  if(p.y<.02){float z=.12/(.028-p.y);vec2 w=vec2(p.x*z,z);vec4 n=N(w*vec2(.42,.62)+vec2(t*.05,t*.07)),m=N(w*vec2(1.3,1.9)+vec2(-t*.05,t*.10));float s=n.b*.6+m.b*.4;c=vec3(.05,.10,.12)*uLit*(.5+1.4*s)+mix(uHor,uZen,.4)*.45*smoothstep(.35,.7,s);c+=uFlash*vec3(.6,.7,1.)*smoothstep(.5,.75,s)*.9;c=mix(c,vec3(.55,.62,.66)*uLit,smoothstep(.62,.76,s+.03*sin(z*9.+t*2.)));}
  float g=-.20+.05*sin(p.x*4.)+.10*smoothstep(.25,.7,abs(p.x));c=mix(c,vec3(.03,.045,.04)*uLit*2.,below(g,.01));
  /* two trees leaning out of the wind, leaves in broad masses */
  for(int k=0;k<2;k++){float s=k==0?-1.:1.;float wnd=.10*(1.+.5*sin(t*1.3+s))*(p.y+.2);vec2 r=p-vec2(s*.50+wnd,.10);if(abs(r.x)>.36||r.y>.26||p.y<-.21)continue;vec3 lc=vec3(.035,.060,.045)*(uLit*2.2+uFlash*1.4);float bx=p.x-s*.50-wnd*.7-.16*(p.y+.20)+.055;
    float tr=max(abs(bx)-.0155+.035*(p.y+.1)-.020*smoothstep(-.14,-.21,p.y),max(p.y-.12,-.205-p.y));c=mix(c,lc*.55,smoothstep(.0014,-.0014,tr));
    r.x-=.34*r.y+.012;r.x*=k==0?1.:1.12;r.y*=k==0?1.:.94;for(int m=0;m<2;m++){float d=leaves(r,m,t),px=.0014;if(d>px)continue;float e=leaves(r+vec2(-.006,.016),m,t);c=mix(c,lc*mix(m==0?.62:.92,m==0?.95:1.55,smoothstep(-px,px,e)),smoothstep(px,-px,d));}}
  for(int k=0;k<3;k++){float z=float(k),n=26.-z*7.;vec2 r=vec2(p.x+p.y*.20,p.y);float cx=floor(r.x*n),v=r.y*(1.1+.3*z)+t*(1.9+.5*z)+h1(cx+z*9.)*7.;float f=fract(v),x=fract(r.x*n)-.5;c+=vec3(.45,.52,.60)*(uLit*.55+uFlash*.7+.015)*smoothstep(.09,.0,abs(x))*smoothstep(.0,.22,f)*smoothstep(.34,.22,f)*step(.35,h1(cx*1.7+floor(v)))*(.35+.25*z);}
  return c;}`,
autumn: `vec3 scene(vec2 p){float t=uT,sw=.01*sin(t*.8+p.y*4.);
  /* from the front of the wood backwards, stopping as soon as nothing behind can show */
  vec3 F=vec3(0);float T=1.;float B=log2(max(abs(dFdx(p.x)),abs(dFdy(p.y)))*float(textureSize(uN1,0).x));
  for(int k=3;k>=0;k--){if(T<.0004)break;float z=float(k),sc=.15+.075*z,hz=.52-.17*z;float x=p.x/sc+z*3.3,i=floor(x);float gy=-.015-.045*z*z*.55-.05*z;
    float a=below(gy+.012*sin(p.x*6.+z*2.),.006);if(a>0.){vec4 g=textureLod(uN1,vec2(p.x*(5.-z*.6),p.y*13.)+z,B+3.7004);F+=T*a*mix(mix(vec3(.60,.24,.04),vec3(.85,.52,.08),g.b)*uLit*(.35+.95*g.a),uHor,hz*.8);T*=1.-a;if(T<=0.)break;}
    float ls=1.5+z*.35,l2s=6.-z*.7;vec4 l=textureLod(uN1,(p+vec2(sw*(1.+z),0.))*ls+z*.23,B+log2(ls));if(l.b*.75+.35+(p.y-.42+.03*z)*.85>.5){vec4 l2=textureLod(uN1,(p+sw*2.)*l2s+z*.4,B+log2(l2s));float cv=smoothstep(.50,.60,l.b*.75+l2.b*.35+(p.y-.42+.03*z)*.85);
      if(cv>0.){vec3 lf=mix(vec3(.70,.11,.02),vec3(.95,.44,.04),smoothstep(.35,.65,l2.a));lf=mix(lf,vec3(.55,.60,.08),step(.66,l.a)*.6);F+=T*cv*(mix(lf*uLit*(.35+1.35*l2.b),uHor,hz*.75)+uDisc*lf*.22*l2.b);T*=1.-cv;}}
    if(T<=0.)break;float r=h1(i+z*13.),cx=(i+.5-z*3.3+(r-.5)*.55)*sc,w=(.010+.011*z)*(.7+.6*r),e=p.x-cx-.012*sin(p.y*(3.+r*3.)+r*9.)-sw*z*p.y;float tr=smoothstep(w,w*.7,abs(e))*step(gy,p.y);
    if(tr>0.){vec3 bk=mix(vec3(.80,.76,.68),vec3(.20,.14,.10),step(.55,r));float mark=smoothstep(.62,.72,textureLod(uN1,vec2(e*9.+r,p.y*(9.-z)+r*4.),B+3.1699).b);bk=mix(bk,vec3(.08,.06,.05),mark*step(r,.55));bk*=.55+.6*smoothstep(w,-w,e*sign(p.x-uOrb.x+.001));F+=T*tr*mix(bk*uLit,uHor*.9,hz);T*=1.-tr;}}
  vec3 c=F;if(T>=.0004){vec3 b=mix(sky(p,.1),uHor*1.1+uDisc*.25,.45);b=mix(b,mix(vec3(.55,.30,.10)*uLit,uHor,.55),smoothstep(.30,.55,N(p*vec2(1.1,.8)+sw).b+.25*p.y)*.8);c+=T*b;}
  vec2 o_=p-vec2(uOrb.x,max(uOrb.y,.25)+.35);float an=atan(o_.x,-o_.y);c+=uDisc*.30*smoothstep(.42,.75,N(vec2(an*1.3+t*.004,.2)).b)*smoothstep(-.5,.4,p.y);
  for(int k=0;k<3;k++){float z=float(k);vec3 d=drift(p,7.5-z*1.7,vec2(.035+.03*sin(t*.2+z),-.060-.035*z),z*7.+2.);d.x*=.6+.4*sin(t*2.+d.z*20.);float m=smoothstep(.02,-.01,length(d.xy*vec2(1.,1.9))-.085+.02*abs(d.x)*9.);vec3 lf=d.z<.35?vec3(.85,.14,.03):d.z<.7?vec3(1.,.55,.05):vec3(.72,.34,.05);c=mix(c,lf*uLit*1.25+uDisc*lf*.15,m);}
  if(uNight>.02){for(int k=0;k<2;k++){vec2 e=p-vec2(-.16+.38*float(k),-.035-.03*float(k));float bl=step(.06,fract(uT*.21+float(k)*.4));c+=uNight*bl*vec3(1.6,1.3,.2)*(exp(-dot(e-vec2(.009,0),e-vec2(.009,0))*30000.)+exp(-dot(e+vec2(.009,0),e+vec2(.009,0))*30000.));}}
  return c;}`,
blossom: `vec3 land(vec2 p){float x=abs(p.x+.10);float h=.40*exp(-x*3.1)-.02+.012*ridge(p.x,1.6,.2);float cap=.245+.05*sin(p.x*46.)*.5+.045*(N0(vec2(p.x*3.,.4)).b-.5);vec3 m=mix(vec3(.20,.27,.46),vec3(.95,.96,1.),smoothstep(cap-.01,cap+.012,p.y))*uLit;float h2_=.035+.05*ridge(p.x,.8,.9),b=.028+.035*ridge(p.x,2.4,.35);h=min(h,.335+.006*sin(p.x*70.));vec3 c=vec3(0);if(p.y>max(h,max(h2_,b))-.008)c=sky(p,.20);if(p.y<h+.006&&p.y>max(h2_,b)-.007){m*=.78+.42*smoothstep(.03,-.03,(p.x+.10)*sign(uOrb.x+.001)*-1.+(N(p*2.).b-.5)*.10);c=mix(c,mix(m,uHor,.35-.2*p.y),below(h,.004));}
  h=h2_;c=mix(c,mix(vec3(.16,.26,.18)*uLit,uHor,.38),below(h,.005));if(p.y<b+.006)c=mix(c,mix(vec3(.92,.50,.62)*uLit*(.6+.7*N(p*7.).b),uHor,.12),below(b,.005));return c;}
vec3 scene(vec2 p){float t=uT;vec3 c;if(p.y>0.)c=land(p);else{float z=.1/(.01-p.y);vec4 n=N(vec2(p.x*z,z)*vec2(.5,.8)+vec2(t*.006,t*.018));vec2 q=vec2(p.x+(n.r-.5)*.10*(1.+3.*-p.y),-p.y*1.05+(n.g-.5)*.16);c=land(max(q,vec2(-9.,.002)))*vec3(.70,.80,.86)*(.75+.4*n.b)+vec3(.0,.02,.03)*uLit;c+=(uDisc*.6+uNight*vec3(.12,.15,.22))*smoothstep(.66,.8,n.b)*.6;}
  vec2 g=p-vec2(.24,-.10);vec3 rd=vec3(.85,.10,.05)*uLit;float r=0.;r=max(r,step(abs(abs(g.x)-.072+.05*g.y),.010)*step(-.03,g.y)*step(g.y,.17));r=max(r,step(abs(g.x),.105)*step(abs(g.y-.135),.007));r=max(r,step(abs(g.x),.13)*step(abs(g.y-.172-.9*g.x*g.x),.011));float rr=step(abs(abs(g.x)-.072),.011)*step(-.16,g.y)*step(g.y,-.03)*.55;c=mix(c,rd,rr*.6);c=mix(c,rd,r);
  if(p.y<.08)for(int k=0;k<5;k++){float z=float(k);vec2 a=vec2(sin(z*2.4+t*.02)*.52,-.10-.07*z+.004*sin(t+z)),q=p-a;float s=.010+.0035*z;float on=smoothstep(.05,.4,uNight);vec2 e=abs(q)-vec2(s,s*1.25);if(max(e.x,e.y)>.003&&(on<=0.||dot(q,q)>.03&&abs(q.x)>4.2*s))continue;c=mix(c,mix(vec3(.75,.7,.6)*uLit,vec3(3.,1.35,.35),on),smoothstep(.002,-.002,max(e.x,e.y)));c+=on*vec3(1.,.42,.1)*(.35*exp(-dot(q,q)*500.)+.4*exp(-pow(q.x/s,2.))*smoothstep(0.,-.02,q.y)*exp(q.y*13.));}
  for(int k=0;k<2;k++){float s=k==0?-1.:1.;float sw=.010*sin(t*.8+s);vec2 q=vec2(p.x*s,p.y);if(q.x<.02||q.y<.02)continue;for(int b=0;b<3;b++){float z=float(b);float y=.62-.13*z+.10*k_(k)-.42*(.62-q.x)*(z*.5-.3)-.35*(.62-q.x)*(.62-q.x)+sw*(.7-q.x)*3.;float x0=.10+.10*z+.08*k_(k);float w=.004+.018*smoothstep(x0,.75,q.x);c=mix(c,vec3(.13,.07,.06)*uLit,smoothstep(w,w*.6,abs(q.y-y))*step(x0,q.x));
      float d=abs(q.y-y+.01)-.075*smoothstep(x0-.10,x0+.16,q.x);if(d>.066||q.x<x0-.08)continue;vec2 u=(p+vec2(sw,sw*.5))*rot(.5+z*.7)*21.+z*3.7;vec2 i=floor(u);for(int m=0;m<1;m++){vec2 h=h22(i+z*5.);vec2 f=fract(u)-.5-(h-.5)*.34;float a=atan(f.y,f.x)+h.x*6.;float fl=length(f)-(.30+.12*h.y)*(.72+.28*abs(cos(a*2.5)));float on=step(d+(N0(i*.037).b-.5)*.13,0.)*step(x0-.08,q.x);vec3 pk=mix(vec3(1.,.55,.70),vec3(1.,.86,.91),h.y);c=mix(c,(pk*uLit*(1.15-.5*length(f))+uDisc*pk*.12),smoothstep(.05,-.05,fl)*on);c=mix(c,vec3(.85,.25,.35)*uLit,smoothstep(.10,.05,length(f))*on);}}}
  for(int k=0;k<3;k++){float z=float(k);vec3 d=driftin(p,9.-z*2.,vec2(.05+.03*sin(t*.23+z),-.045-.03*z),z*5.+1.,.125);if(d.x>8.)continue;d.y*=1.5+.7*sin(t*1.7+d.z*30.);c=mix(c,mix(vec3(1.,.62,.74),vec3(1.,.9,.94),d.z)*uLit*1.2+uDisc*.05,smoothstep(.02,-.02,length(d.xy)-.075)*.92);}
  return c;}`.replace(/k_\(k\)/g, 'float(k)'),
reef: `float fish(vec2 q,float w){float b=length(q*vec2(1.,2.3))-.5;vec2 t=q-vec2(-.55,.12*sin(w));float tl=max(abs(t.y)-.34*(-t.x+.12),max(t.x-.05,-t.x-.32));return min(b,tl);}
vec3 scene(vec2 p){float t=uT,lum=.10+.90*(1.-uNight);vec3 c=mix(vec3(.004,.045,.12),vec3(.05,.50,.62),smoothstep(-.65,.85,p.y))*lum;c+=vec3(.25,.75,.75)*lum*pow(smoothstep(.2,1.05,p.y),2.);
  vec2 s=p-vec2(uOrb.x*.6,1.15);float a=atan(s.x,-s.y);float rx=smoothstep(.2,.7,abs(p.x))*.09;vec3 H=vec3(-.17+.13*ridge(p.x,.5,.1)+rx,-.27+.13*ridge(p.x,.62,.39)+rx,-.37+.13*ridge(p.x,.74,.68)+rx);
  if(p.y>H.z-.012){float ry=N(vec2(a*.9+t*.004,t*.006)).b*.6+N(vec2(a*2.6-t*.008,.4)).b*.4;c+=vec3(.30,.85,.80)*lum*pow(smoothstep(.40,.78,ry),1.6)*exp(-length(s)*.95)*1.9;}
  if(p.y>.69)c+=vec3(.5,1.,.95)*lum*smoothstep(.7,.95,p.y)*pow(N(p*vec2(1.4,5.)+vec2(t*.02,t*.03)).b,3.)*2.;
  for(int k=0;k<3;k++){float z=float(k),hz=.62-.27*z,h=k==0?H.x:k==1?H.y:H.z;if(k<2&&p.y<(k==0?max(H.y,H.z):H.z)-.012)continue;if(p.y<h+.012){vec4 n=N(p*(2.6+z)+z);vec3 rk=mix(vec3(.10,.24,.30),vec3(.42,.20,.34),n.a)*(.45+.9*n.b);vec2 cq=vec2(p.x*3.,p.y*7.);float cs=pow(1.-abs(2.*N(cq*.35+vec2(t*.013,t*.009)).b-1.),9.)+pow(1.-abs(2.*N(cq*.5-vec2(t*.011,.3)).b-1.),9.);
    c=mix(c,mix(rk*lum+vec3(.4,.9,.8)*lum*cs*.16,vec3(.02,.22,.32)*lum,hz),below(h,.008));}
    float sc=.085+.05*z,x=p.x/sc+z*1.7,i=floor(x),r=h1(i+z*17.);vec2 q=vec2(fract(x)-.5-(r-.5)*.3,(p.y-h)/sc);if(q.y>-.35&&q.y<(r<.6?.7:4.15)){vec3 cl=r<.25?vec3(1.,.28,.22):r<.5?vec3(1.,.62,.12):r<.75?vec3(.85,.28,.75):vec3(.35,.85,.55);
    if(r<.6){float d=length(q*vec2(1.,.9)-vec2(0.,.18))-.30;if(d<.03){float fg=abs(sin(atan(q.x,q.y+.25)*(9.+r*9.)))*.09;c=mix(c,mix(cl*lum*(.35+.8*smoothstep(-.2,.5,q.y))*(.75+3.*fg),vec3(.02,.22,.32)*lum,hz*.8),smoothstep(.03,-.03,d+fg));}}
    else{for(float j=-1.;j<2.;j++){if(abs(q.x-j*.24)>.135+.053*abs(q.y))continue;float len=2.4+1.7*h1(i+j*3.1),kx=q.x-j*.24-.13*sin(q.y*1.9-t*.9+r*9.+j)*q.y*.4;float w=.085*(1.-q.y/len)*(1.+.35*sin(q.y*11.));c=mix(c,mix(vec3(.12,.42,.13)*lum*(.5+.35*q.y),vec3(.02,.22,.32)*lum,hz),smoothstep(.02,-.02,abs(kx)-w)*step(-.3,q.y)*step(q.y,len));}}}
    if(abs(p.y-.20+.13*z)<.25)for(int f=0;f<7;f++){float u=float(f),dr=z==1.?-1.:1.,ss=.036+.024*z;if(abs((p.x*dr)-mod(t*(.045+.02*z)+u*.095+z*.9,2.6)+1.275)>ss+.026)continue;float ax=dr*(mod(t*(.045+.02*z)+u*.095+z*.9+h1(u+z*3.)*.05,2.6)-1.3);if(abs(p.x-ax)>ss)continue;vec2 at=vec2(ax,.20-.13*z+.07*sin(u*1.9+z)+.035*sin(t*.5+u)+.10*sin(t*.11+z*2.));vec2 q2=(p-at)/ss;if(abs(q2.y)>.6)continue;q2.x*=dr;float d=fish(q2,t*9.+u);vec3 fc=z<1.?vec3(.95,.90,.35):z<2.?vec3(1.,.42,.08):vec3(.25,.55,1.);fc=mix(fc,vec3(1.),step(1.,z)*step(abs(abs(q2.x)-.16),.05));fc=mix(fc,vec3(.02),smoothstep(.07,.04,length(q2-vec2(.33,.05))));c=mix(c,mix(fc*(lum*1.15+.05)*(.7+.5*q2.y),vec3(.02,.25,.35)*lum,hz*.55),smoothstep(.06,-.03,d));}}
  if(uNight>.02)for(int k=0;k<4;k++){float z=float(k);vec2 a2=vec2(sin(z*2.1+t*.05)*.45,mod(z*.31+t*.018,1.25)-.35),q=(p-a2)/(.055+.02*h1(z));if(dot(q,q)>30.)continue;float pu=1.+.12*sin(t*1.8+z);float d=length(q*vec2(1./pu,1.))-1.;float bl=smoothstep(.06,-.06,d)*step(0.,q.y);vec3 gl=z<2.?vec3(.55,.35,1.5):vec3(.2,1.1,1.3);float ten=0.;if(q.y<=0.&&q.y>-2.8&&abs(q.x)<1.)for(float j=-2.;j<3.;j++)ten+=smoothstep(.09,.0,abs(q.x-j*.32-.14*sin(q.y*2.5+t*2.+j)))*step(q.y,0.)*smoothstep(-2.8,0.,q.y);c+=uNight*gl*(bl*(.30+.6*smoothstep(-.45,0.,d))+ten*.20+.10*exp(-dot(q,q)*.5));}
  for(int k=0;k<2;k++){vec3 d=driftro(p,13.-5.*float(k),vec2(.004,.075+.03*float(k)),float(k)*9.);if(d.z<.8)continue;float l=length(d.xy),r=.05+.09*d.z;c+=vec3(.5,.95,1.)*(lum*.8+.06)*(smoothstep(.03,.0,abs(l-r))*.55+smoothstep(.05,0.,length(d.xy))*.0)*step(.8,d.z);}
  vec3 m=driftro(p,20.,vec2(.012,-.012),3.);if(dot(m.xy,m.xy)<.0050)c+=mix(vec3(.5,.9,.9)*lum*.25,vec3(.2,1.4,1.2),uNight)*smoothstep(.07,0.,length(m.xy))*(.3+.7*max(0.,sin(t+m.z*30.)));return c;}`,
city: `vec3 scene(vec2 p){float t=uT;vec3 c=sky(p,.22);float gl=smoothstep(.02,.7,uNight);c+=gl*vec3(.42,.20,.16)*exp(-max(p.y,0.)*4.5)*.5;
  vec2 pl=p-vec2(1.4-mod(t*.030,2.8),.52);c+=(vec3(2.,.2,.1)*step(.5,fract(t*.9))+.3*vec3(1.))*exp(-dot(pl,pl)*30000.);
  for(int k=0;k<4;k++){float z=float(k),sc=.075+.040*z,hz=.62-.20*z;float x=p.x/sc+z*5.3,i=floor(x),r=h1(i+z*19.),w=.40+.10*h1(i*1.7+z);float H=(.17+.36*r*r+.10*(1.-abs(p.x)))*(1.15-.21*z)-.07*z;float lx=fract(x)-.5;float body=step(abs(lx),w);
    float top=H;if(r>.72)top+=.05*step(abs(lx),w*.55);if(r>.86)top+=.10*step(abs(lx),.035);float m=body*below(top,.002);vec3 bc=mix(vec3(.24,.27,.35),vec3(.42,.32,.28),h1(i+z*3.))*uLit*(.55+.5*smoothstep(w,-w,lx*sign(uOrb.x+.01)));bc+=uDisc*.10*step(.5,h1(i*3.1+z))*exp(-abs(p.y-uOrb.y)*5.);
    vec2 gd=vec2(lx/w*(3.+floor(r*3.)),p.y/(.0135+.0045*z));vec2 id=floor(gd)+i*vec2(17.,3.);vec2 f=abs(fract(gd)-.5);float wn=step(f.x,.30)*step(f.y,.30)*step(p.y,top-.012);float hh=h2(id+z);float on=step(hh,gl*.62)*(.75+.25*step(.02,fract(hh*77.+t*.013)));vec3 wc=mix(vec3(1.9,1.15,.42),mix(vec3(1.5,1.45,1.3),vec3(.45,.85,1.6),step(.93,hh/.62)),step(.35,fract(hh*31.)));
    bc=mix(bc,mix(uHor*.42+uZen*.25,wc*(.75+.35*z*.4),on),wn*mix(.75,1.,z*.33));c=mix(c,mix(bc,uHor*(1.-.4*gl)+gl*vec3(.10,.06,.08),hz*.75),m);if(r>.86){vec2 q=p-vec2((i+.5-z*5.3)*sc,top);c+=gl*vec3(2.5,.12,.06)*exp(-dot(q,q)*9000.)*step(.4,fract(t*.45+r));}}
  float rv=-.17;if(p.y<rv){float z=.08/(rv+.008-p.y);vec4 n=N(vec2(p.x*z,z)*vec2(.8,1.2)+vec2(t*.01,t*.05));c=vec3(.03,.05,.08)*uLit+mix(uHor,uZen,.4)*(.30+.35*n.b);float x=p.x+(n.r-.5)*.07;float cl=floor(x*24.);vec3 lc=mix(vec3(1.7,.85,.25),h1(cl)>.6?vec3(.25,.7,1.5):vec3(1.6,.25,.35),step(.45,h1(cl*1.3)));c+=gl*lc*step(.35,h1(cl+4.))*smoothstep(.5,.1,abs(fract(x*24.)-.5))*(.25+1.1*smoothstep(.45,.7,n.b))*exp((p.y-rv)*3.4)*.75;c+=uDisc*smoothstep(.55,.75,n.b)*.8*exp(-pow((p.x-uOrb.x)*4.,2.));}
  float br=abs(p.y-rv-.012);c=mix(c,vec3(.10,.10,.12)*uLit+gl*vec3(.04,.03,.02),step(br,.013));for(int k=0;k<2;k++){float dr=k==0?1.:-1.;float x=(p.x*dr-t*.10)*7.+float(k)*.4;vec2 q=vec2((fract(x)-.5)/7.,p.y-rv-.028-.007*float(k));float on=step(.35,h1(floor(x)+float(k)*7.));c+=on*(gl*.9+.12)*(k==0?vec3(2.4,2.1,1.5):vec3(2.4,.18,.1))*exp(-dot(q*vec2(.8,1.),q)*22000.);}
  for(int k=0;k<7;k++){float z=float(k);vec2 q=p-vec2(sin(z*2.7)*.6+.03*sin(t*.13+z),-.42-.10*h1(z)+.01*sin(t*.3+z));float r=.045+.035*h1(z+2.);c+=gl*(h1(z)>.5?vec3(1.3,.6,.18):h1(z)>.25?vec3(.2,.6,1.1):vec3(1.1,.2,.4))*.30*smoothstep(r,r*.9,length(q))*(.7+.3*sin(t*.7+z*3.));}
  return c;}`,
desert: `float dune(float x,float z){float a=x*(1.9-.22*z)+z*2.3;return -.005-z*z*.017-z*.050+(.024+.022*z)*(sin(a)+.35*sin(a*2.1+z))+.012*sin(x*.7+z);}
vec3 scene(vec2 p){float t=uT,hh[5];hh[0]=dune(p.x,0.);hh[1]=dune(p.x,1.);hh[2]=dune(p.x,2.);hh[3]=dune(p.x,3.);hh[4]=dune(p.x,4.);float cov[5];cov[4]=-9.;for(int k=3;k>=0;k--)cov[k]=max(cov[k+1],hh[k+1]);float all=max(cov[0],hh[0])-.0045;vec3 c=vec3(0);if(p.y>all)c=sky(p,.06);if(uNight>.01&&p.y>max(all,0.))c+=stars(p*.8+4.,uNight*.8*smoothstep(0.,.2,p.y));
  if(p.y>all&&p.y<.21)for(int k=0;k<2;k++){float z=float(k),x=p.x*(1.5+z)+z*3.1,i=floor(x),r=h1(i+z*7.),f=abs(fract(x)-.5);float h=(.05+.13*r*step(.35,r))*(1.-.35*z)*smoothstep(.40+.05*r,.33,f+.02*N0(vec2(p.y*3.,r)).b)+.018;float st=N(vec2(p.x*.7,p.y*9.)).b;c=mix(c,mix(mix(vec3(.62,.24,.12),vec3(.86,.46,.24),step(.5,fract(p.y*24.+st*.9)))*uLit*(.7+.5*smoothstep(.4,-.4,(fract(x)-.5)*sign(uOrb.x+.001))),uHor,.52-.24*z),below(h,.003));}
  for(int k=0;k<5;k++){float z=float(k),h=hh[k];if(p.y>h+.105||p.y<cov[k]-.0045)continue;float a=p.x*(1.9-.22*z)+z*2.3,s=sin(a);float sl=cos(a)*sign(uOrb.x+.001);float rp=.5+.5*sin((p.y-h)*(330.-44.*z)+N(p*vec2(2.,5.)+z).b*9.);vec3 sd=mix(vec3(.98,.62,.30),vec3(.52,.24,.17),smoothstep(-.25,.55,sl))*uLit*(.88+.16*rp);sd+=uDisc*vec3(1.,.6,.3)*.10*smoothstep(.2,-.6,sl);c=mix(c,mix(sd,uHor,.34-.08*z),below(h,.0035));float bl=N(vec2(p.x*2.-t*.10,(p.y-h)*9.)).b;c=mix(c,vec3(1.,.8,.55)*uLit+uDisc*.12,smoothstep(.52,.75,bl)*exp(-abs(p.y-h-.006)*110.)*.55);}
  if(p.y>-.06&&p.y<.09)for(int k=0;k<4;k++){float z=float(k);vec2 q=(p-vec2(mod(t*.009+.5-z*.068,1.9)-.95,-.012+.0*z));if(abs(q.x)>.07)continue;q.y-=.0022*abs(sin(t*2.2+z*1.4));float bd=length(q*vec2(1.,1.7)-vec2(0.,.032))-.013,hp=length(q-vec2(-.002,.028))-.0075,nk=length(q-vec2(.017+.12*(q.y-.02),clamp(q.y,.016,.034)))-.0028,hd=length((q-vec2(.024,.035))*vec2(1.,1.5))-.0055;float lg=min(abs(abs(q.x)-.009-.004*sin(t*2.2+z*1.4+q.x*200.)*step(q.y,.01))-.0014,9.);float m=min(min(bd,hp),min(nk,hd));m=min(m,max(lg,max(q.y-.014,-q.y-.010)));float rd=length((q-vec2(-.001,.043))*vec2(1.4,1.))-.0075;c=mix(c,vec3(.10,.05,.04)*(uLit+.02),smoothstep(.0015,-.0005,m));c=mix(c,(z<1.?vec3(.7,.1,.08):vec3(.1,.22,.5))*uLit,smoothstep(.0015,-.0005,rd));c+=uNight*vec3(1.6,.8,.25)*exp(-dot(q-vec2(.004,.03),q-vec2(.004,.03))*9000.)*step(.5,mod(z+1.,2.));}
  return c;}`,
falls: `vec3 scene(vec2 p){float t=uT,py=-.20,pd=py+.012*sin(p.x*7.),h=.26+.12*ridge(p.x,.5,.3),tp=.40+.10*ridge(p.x,1.3,.77);vec3 c=vec3(0);
  if(p.y>max(h-.012,tp-.112)){c=sky(p,.28);if(uNight<1.)c=mix(c,c*.3,flock(p*.9+vec2(0.,.12),3.1,.03)*(1.-uNight));}
  c=mix(c,mix(vec3(.10,.26,.14)*uLit,uHor,.55),below(h,.01));
  float e=abs(p.x+.03+.03*sin(p.y*5.)),gap=.135+.05*N0(vec2(p.y*.9,.3)).b+.05*smoothstep(.1,-.2,p.y),top=tp-.10*smoothstep(.2,.0,e);
  if(p.y<top+.010&&p.y>pd-.014){vec4 r=N(p*vec2(1.5,.8)),r2=N(p*vec2(5.,2.2)+.3);vec3 rock=mix(vec3(.13,.15,.16),vec3(.34,.33,.30),r.b*.6+r2.b*.5)*uLit*(.55+.8*r2.a);rock=mix(rock,vec3(.10,.30,.09)*uLit*(.4+1.2*r2.b),smoothstep(.45,.62,r.a+.25*N(p*3.).b-.1));c=mix(c,rock,below(top,.008));}
  if(e<gap+.03&&p.y<top&&p.y>pd-.014){float x=p.x*10.;float s1=N(vec2(x*.42,p.y*.55+t*.42)).b,s2=N(vec2(x*1.3+.4,p.y*1.1+t*.75)).b,fl=s1*.55+s2*.55;vec3 w=mix(vec3(.28,.52,.58),vec3(.95,1.,1.),smoothstep(.38,.72,fl))*(uLit*1.05+uDisc*.10+uNight*vec3(.05,.08,.14));c=mix(c,w,smoothstep(gap+.02,gap-.02,e+.04*(s2-.5)));}
  if(p.y<py+.02){float z=.10/(py+.035-p.y);vec4 n=N(vec2(p.x*z,z)*vec2(.7,1.1)+vec2(t*.008,t*.035));float rg=sin((length((p-vec2(-.03,py))*vec2(1.,3.))-t*.10)*85.)*exp(-length(p-vec2(-.03,py))*4.);vec3 wt=mix(vec3(.02,.20,.20),vec3(.12,.48,.44),n.b)*uLit+mix(uHor,uZen,.5)*(.16+.30*smoothstep(.5,.75,n.b))+rg*.07*uLit+(uDisc*.5+uNight*vec3(.12,.16,.24))*smoothstep(.64,.80,n.b);c=mix(c,wt,below(py+.012*sin(p.x*7.),.012));}
  float me=pow((p.y-py-.02)*7.,2.)+pow((p.x+.03)*2.6,2.);if(me<9.){float ms=N(vec2(p.x*.8-t*.012,p.y*1.1-t*.022)).b*.6+N(vec2(p.x*2.1+t*.02,p.y*2.-t*.05)).b*.4;c=mix(c,mix(vec3(.85,.95,.97)*uLit,uHor,.3)+uDisc*.12,smoothstep(.30,.75,ms)*exp(-pow((p.y-py-.02)*7.,2.)-pow((p.x+.03)*2.6,2.))*.95);}
  vec2 rb=p-vec2(.10,py-.02);float rr=length(rb),k=(rr-.36)/.055;if(k>0.&&k<1.)c+=(1.-uNight)*smoothstep(0.,.5,dot(uDisc,vec3(.5)))*.20*sin(k*3.14)*(.55+.45*cos(6.283*(k*.8+vec3(.0,.33,.67)+.0)))*smoothstep(py,.05,p.y);
  for(int k=0;k<2;k++){float s=k==0?-1.:1.,sw=.012*sin(t*.7+s);for(int j=0;j<7;j++){float z=float(j);vec2 q=p-vec2(s*(.66+.03*h1(z)),-.32+.145*z);if(dot(q,q)>.215)continue;q.x*=-s;q=rot(-.35+.18*z*.5+sw*2.-.25*h1(z+4.))*q;if(q.x<0.||q.x>.44||abs(q.y+.35*q.x*q.x)>.055)continue;float L=.34+.10*h1(z+9.),w=.050*sin(clamp(q.x/L,0.,1.)*3.14159)*(.75+.25*step(.35,fract(q.x*34.+abs(q.y)*20.)));float d=abs(q.y+.35*q.x*q.x)-w;vec3 lf=mix(vec3(.05,.20,.05),vec3(.20,.48,.08),h1(z*3.+s))*uLit*(.55+.6*smoothstep(.0,.012,abs(q.y+.35*q.x*q.x)))+uDisc*vec3(.2,.5,.05)*.05;c=mix(c,lf,smoothstep(.004,-.003,d)*step(0.,q.x)*step(q.x,L));}}
  for(int k=0;k<3;k++){float z=float(k),x=-.42+.38*z+.10*h1(z+2.);if(abs(p.x-x)>.075)continue;float sw=.016*sin(t*.6+z*2.)*(.9-p.y);float d=abs(p.x-x-sw-.01*sin(p.y*18.));float lf=smoothstep(.016,.010,length(vec2(fract((p.y)*17.)-.5,(p.x-x-sw)*17.-.35*sign(sin(floor(p.y*17.)*3.1)))*vec2(.055,.055)));float on=step(.24+.10*h1(z),p.y);c=mix(c,vec3(.06,.20,.05)*uLit,max(smoothstep(.004,.002,d),lf*.9)*on);}
  if(uNight>.02){vec2 g=p*13.,i=floor(g),hh=h22(i);float d=length(fract(g)-.2-.6*hh);if(hh.x>=.52&&p.y<top+.02)c+=uNight*vec3(.25,1.3,1.1)*exp(-d*d*110.)*step(.52,hh.x)*(.56+.44*sin(t*.9+hh.y*30.))*smoothstep(gap,gap+.08,e)*below(top,.02)*smoothstep(py-.02,py+.05,p.y);}
  return c;}`,
cosmos: `vec3 scene(vec2 p){float t=uT;vec2 q=p*.42*rot(t*.0025);vec4 w=N(q*.7+t*.0012);vec4 a=N(q+(w.ba-.5)*.62+t*.0010),b=N(q*2.3+(a.ab-.5)*.5-t*.0022);float d=a.b*.68+b.b*.32;
  vec3 c=vec3(.006,.006,.022);c+=vec3(.85,.10,.55)*pow(smoothstep(.36,.82,d),1.7)*1.15;c+=vec3(.04,.45,.80)*pow(smoothstep(.38,.80,w.b*.6+b.a*.4),1.9)*1.0;c+=vec3(1.5,.68,.22)*pow(smoothstep(.56,.86,d*.7+w.a*.35),2.)*1.1;c*=.45+.95*smoothstep(.24,.62,b.b);
  c+=stars(p*1.05,1.35)+stars(p.yx*1.7+3.,.8)*.6;vec2 s=p-uOrb.xy;float r=length(s);c+=uDisc*(.12*exp(-r*3.)+.7*exp(-r*13.));c+=uDisc*.5*(exp(-abs(s.x)*90.-abs(s.y)*7.)+exp(-abs(s.y)*90.-abs(s.x)*7.));c=mix(c,uDisc*6.+1.,smoothstep(.030,.022,r)*step(.05,uDisc.r));
  vec2 g=p-vec2(.22,.30);g*=rot(-.38);float R=.165,l=length(g);vec3 L=normalize(vec3(uOrb.xy-vec2(.22,.30),.35));L.xy*=rot(-.38);float ring=length(g*vec2(1.,3.6));float rm=smoothstep(.225,.235,ring)*smoothstep(.375,.365,ring)*(.45+.55*smoothstep(.35,.65,N(vec2(ring*3.1,.2)).b))*(1.-.8*smoothstep(.006,.0,abs(ring-.305)));vec3 rc=vec3(.95,.72,.48)*rm*.8;
  float bk=step(0.,g.y);c+=rc*bk;if(l<R){vec3 n=vec3(g/R,sqrt(max(0.,1.-l*l/R/R)));float bn=N(vec2(n.x*.10+t*.003,n.y*.62+(N(vec2(n.x*.4+t*.004,n.y)).b-.5)*.09)).b;vec3 pc=mix(vec3(.90,.52,.30),vec3(.35,.28,.62),smoothstep(.32,.68,bn));float df=max(dot(n,L),0.);c=mix(c,pc*(df*1.25+.035)*(1.-.45*smoothstep(.02,.0,abs(g.y+.02))*df)+vec3(.35,.5,1.1)*pow(1.-n.z,3.)*(.15+df),smoothstep(R,R-.004,l));}
  c=mix(c,rc*1.1,(1.-bk)*rm*.92);float mo=t*.09;vec2 mp=vec2(.22,.30)+vec2(cos(mo)*.42,sin(mo)*.13);float ml=length(p-mp);if(ml<.022&&(sin(mo)<0.||l>R)){vec3 n=vec3((p-mp)/.022,0.);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));c=vec3(.75,.78,.8)*(max(dot(n,normalize(vec3(uOrb.xy-mp,.35))),0.)+.03)*(.7+.5*N(p*9.).b);}
  float ct=mod(t*.018,2.4)-1.2;vec2 cp=p-vec2(ct,-.18+.12*ct);vec2 cd=normalize(vec2(1.,.12));float al=dot(cp,cd),ac=dot(cp,vec2(-cd.y,cd.x));c+=vec3(.7,1.1,1.5)*(exp(-dot(cp,cp)*5000.)*2.+step(al,0.)*exp(al*7.)*exp(-ac*ac/(.00006+al*al*.012))*.55);
  return c;}`
};
/* what flies up when you tap the view. kind: 0 flakes, leaves and petals, 1 bubbles, 2 sparks. Then count, spread, fall, size and two colours. */
const REACT = { desert: [0, 26, 1.2, .30, .008, '1.,.78,.45', '.9,.6,.35'], falls: [0, 26, 1., .50, .009, '.92,1.,1.', '.5,1.,.7'], garden: [0, 22, 1, .10, .017, '1.,.75,.25', '.95,.35,.75'], sea: [0, 20, .8, .55, .010, '.95,.98,1.', '.6,.9,1.'], winter: [0, 26, 1.1, .16, .011, '1.,1.,1.', '.75,.88,1.'], storm: [0, 1, 0, 0, .001, '0.,0.,0.', '0.,0.,0.'], autumn: [0, 24, 1.1, .16, .020, '1.,.42,.04', '.80,.12,.03'], blossom: [0, 28, 1.1, .09, .015, '1.,.62,.76', '1.,.90,.94'], reef: [1, 20, .55, -.20, .020, '.5,.95,1.', '.8,1.,1.'], city: [2, 34, 1.5, .13, .010, '3.,1.1,.35', '.7,1.6,3.'], cosmos: [2, 26, 1.7, 0, .009, '2.6,2.,3.', '.8,2.,2.8'] };
const sceneSource = k => { const [kind, n, spread, fall, size, c1, c2] = REACT[k], f = v => Number(v).toFixed(4); return SCENE_HEAD + SCENE_SRC[k] + `
vec3 react(vec2 p,vec3 c){float t=uTap.z,e=1.-exp(-t*2.8),fade=1.-smoothstep(1.3,2.6,t);
  if(${k === 'sea' ? 'true' : 'false'}&&uTap.y<.02){vec2 q=(p-uTap.xy)*vec2(1.,3.2);float l=length(q);c+=vec3(.5,.7,.75)*(uLit+uNight*.1)*max(0.,sin((l-t*.22)*70.))*exp(-pow((l-t*.22)*9.,2.))*fade*step(p.y,0.);}
  for(int i=0;i<${n};i++){float k=float(i);vec2 h=h22(vec2(k*1.7,uTap.w*97.));float a=(k+h.x)*${f(6.28318 / n)},v=(.05+.17*h.y)*${f(spread)};vec2 q=p-uTap.xy-vec2(cos(a),sin(a)${k === 'sea' ? '*.6+.9' : ''})*v*e+vec2(0.,${f(fall)}*t*t*.5);q.x+=.012*sin(t*4.+k*2.)*t;float r=${f(size)}*(.6+.8*h.x);vec3 co=mix(vec3(${c1}),vec3(${c2}),step(.5,h.y));
    ${kind === 0 ? 'q=rot(t*(2.+3.*h.x)+k)*q;q.y*=1.7+.6*sin(t*5.+k);c=mix(c,co*(uLit*1.35+.03)+uDisc*co*.1,smoothstep(r,r*.7,length(q))*fade);' : kind === 1 ? 'float l=length(q);c+=co*(.25+.7*(1.-uNight))*(smoothstep(.004,0.,abs(l-r))*.8+smoothstep(r,0.,length(q-vec2(-r,r)*.35))*.25)*fade;' : 'float l=length(q);c+=co*(exp(-l*l/(r*r*.10))*1.6+exp(-l*l/(r*r*4.))*.12)*fade*(.7+.3*sin(t*30.+k*5.));'}}
  ${kind === 2 ? 'vec2 g=p-uTap.xy;c+=vec3(1.6,1.3,1.8)*exp(-dot(g,g)*(60.+t*120.))*exp(-t*4.)*2.;' : ''}return c;}
void main(){vec2 p=uBox.xy+(uv*2.-1.)*uBox.zw;vec3 c=scene(p);if(uTap.z>=0.&&uTap.z<2.6)c=react(p,c);o=vec4(clamp(c,0.,14.),1);}`; };

/* ---------- the sky over a full day. Every value is continuous, so night arrives by degrees ---------- */
const DAY = [
  [0,    [.007, .012, .040], [.022, .036, .095]],
  [4.4,  [.010, .018, .058], [.040, .052, .130]],
  [5.5,  [.036, .055, .170], [.330, .190, .270]],
  [6.5,  [.105, .150, .360], [1.080, .450, .250]],
  [8,    [.180, .330, .700], [.920, .760, .600]],
  [12,   [.150, .370, .930], [.620, .840, 1.050]],
  [16.5, [.170, .350, .800], [.880, .800, .700]],
  [18.8, [.190, .230, .540], [1.270, .640, .260]],
  [20,   [.130, .095, .340], [1.180, .310, .150]],
  [20.8, [.060, .050, .210], [.520, .150, .260]],
  [21.8, [.018, .026, .090], [.095, .078, .200]],
  [23,   [.008, .013, .043], [.026, .040, .105]],
  [24,   [.007, .012, .040], [.022, .036, .095]]
];
function skyFor(hour, season, view, t, flash) {
  const like = (typeof VIEWS !== 'undefined' && VIEWS[view] && VIEWS[view].like) || view; view = like;   /* a new view may borrow the light of an old one */
  const h = ((hour % 24) + 24) % 24, clip = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), st = (a, b, v) => { v = clip((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), mul = (a, k) => a.map(v => v * k);
  let i = 0; while (DAY[i + 1][0] < h) i++; const A = DAY[i], B = DAY[i + 1], k = (h - A[0]) / (B[0] - A[0]); let zen = mix(A[1], B[1], k), hor = mix(A[2], B[2], k);
  const up = h >= 6 && h <= 20, f = up ? (h - 6) / 14 : ((h - 20 + 24) % 24) / 10, e = up ? Math.sin(f * Math.PI) : -Math.sin(f * Math.PI);   // e: height of the sun, below 0 at night
  const sunK = st(-.05, .30, e), moonK = st(.10, .50, -e), night = st(-.02, .42, -e), day = 1 - night, low = 1 - st(0, .6, e);
  // both cross the same sky, one after the other, and the light only changes hands while it is dark
  const sf = clip((h - 5) / 16), mf = (((h - 19.4) + 24) % 24) / 11.2, sunXY = [-.50 + 1.0 * sf, -.05 + .55 * Math.max(-.3, e)], moonXY = [-.52 + 1.04 * mf, -.12 + .60 * Math.sin(clip(mf, 0, 1) * Math.PI) + (mf > 1 ? -.4 * (mf - 1) : 0)];
  const isMoon = e < -.075, xy = isMoon ? moonXY : sunXY, el = (29 + 17 * (isMoon ? Math.sin(clip(mf) * Math.PI) : clip(e)) + season * 13) * Math.PI / 180, az = xy[0] * 74 * Math.PI / 180;
  const warm = [1, .93 - .52 * low, .80 - .68 * low], cloud = .86 + .14 * Math.sin(t * .11) * Math.sin(t * .071 + 1);
  let disc = mul(warm, sunK * (1.05 + .5 * low)), sun = isMoon ? mul([.17, .25, .50], moonK) : mul(warm, 3.1 * sunK * (1 - .30 * low) * cloud);
  let lit = mix(mul(mix(zen, hor, .5), 1.0), [1, .97, .92], .0).map((v, j) => v * .85 + sun[j] * (isMoon ? .5 : .24) + .008);
  if (view === 'storm') { const g = .3 * (zen[0] + zen[1] + zen[2]) + .12 * day; zen = mix(zen, [g * .75, g * .86, g], .72); hor = mix(hor, [g * 1.5, g * 1.65, g * 1.7], .66); sun = mul(sun, .30); disc = mul(disc, .3); lit = mul(mix(lit, [g, g * 1.1, g * 1.15], .5), .9); if (flash) { zen = zen.map((v, j) => v + flash * [.25, .29, .45][j]); sun = sun.map((v, j) => v + flash * [2.0, 2.3, 3.2][j]); } }
  if (view === 'reef') { const l = .10 + .90 * day; zen = mul([.05, .42, .52], l); hor = mul([.03, .30, .42], l); sun = mul([.70, 1.0, .92], .25 + 2.3 * day * (.6 + .4 * clip(e))); lit = mul([.6, .9, .9], l); }
  if (view === 'cosmos') { const c = .5 + .5 * Math.sin(h / 24 * Math.PI * 4); zen = [.22 + .16 * c, .10 + .05 * c, .40]; hor = [.52, .24 + .14 * c, .56]; disc = mul([1, .82, .62], .9); sun = mul(mix([1, .62, .86], [.62, .78, 1.1], c), 1.9); lit = [.5, .4, .7]; }
  // under water and in space there is no nightfall to hide the change of light, so it swings round in one smooth loop
  const loop = view === 'cosmos' || view === 'reef', turn = h / 24 * Math.PI * 2, orb = loop ? [-.56 * Math.cos(turn), .26 + .20 * Math.sin(turn * 2)] : sunXY, Z = loop ? orb[0] * .85 : az, E = loop ? (40 + 6 * Math.sin(turn * 2) + season * 13) * Math.PI / 180 : el;
  return { zen, hor, disc, lit, sun, night: view === 'cosmos' ? .6 : night, day, dark: view === 'cosmos' ? .75 : st(.10, -.40, e) , orb: [...orb, ...moonXY], dir: [-Math.sin(Z) * Math.cos(E), -Math.sin(E), Math.cos(Z) * Math.cos(E)] };
}
