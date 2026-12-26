/* More views: what is outside the window. */
const VIEW_KIT = `
#define FILL(d) smoothstep(.0014,-.0014,d)
float box(vec2 q,vec2 b){q=abs(q)-b;return max(q.x,q.y);}
/* a line of footprints coming down the picture towards us */
float prints(vec2 p,float top,float at,float bend){if(p.y>top)return 0.;float e=top+.12-p.y,s=4.6/e,i=floor(s),f=fract(s)-.5,sd=mod(i,2.)*2.-1.,x=at+bend*sin(i*.21)*(e-.12);vec2 q=vec2((p.x-x)/e-sd*.040,f);return smoothstep(1.12,.88,length(q/vec2(.021,.30)))*smoothstep(top,top-.03,p.y);}
`;
Object.assign(VIEWS, {
  palms: { name: 'Palm Coast', caustic: .35, dapple: .25, taps: 'city', mood: 'neon', sound: { day: { waves: .42 }, night: { waves: .32, 'city:deep': .26 } } },
  crag: { name: 'Far North', frost: .7, taps: 'winter', mood: 'ominous', sound: { day: { wind: .5 }, night: { wind: .48, 'fireplace:deep': .10 } } },
  rails: { name: 'Shallow Sea', caustic: .3, taps: 'sea', mood: 'nostalgic', sound: { day: { 'waves:deep': .22, birds: .14 }, night: { 'waves:deep': .24, crickets: .14 } } },
  moon: { name: 'The Moon', like: 'cosmos', taps: 'cosmos', mood: 'cosmic', sound: { day: { 'wind:deep': .16 }, night: { 'wind:deep': .16 } } },
  cul: { name: 'Cul-de-sac', dapple: .4, taps: 'garden', mood: 'nostalgic', sound: { day: { birds: .4, wind: .08 }, night: { crickets: .48, 'city:deep': .08 } } }
});
Object.assign(SCENE_SRC, {
palms: VIEW_KIT + `/* which way each leaf sets out: most can be ruled out for a given spot from this alone */
const vec2 FD[12]=vec2[12](vec2(0.9027,-0.4303),vec2(0.1893,0.9819),vec2(-0.9980,-0.0639),vec2(0.7957,0.6057),vec2(-0.7864,0.6177),vec2(0.9969,-0.0790),vec2(-0.1744,0.9847),vec2(-0.9091,-0.4165),vec2(0.5265,0.8502),vec2(-0.9553,0.2956),vec2(0.9592,0.2828),vec2(-0.5150,0.8572));
/* a palm: mask and how brightly each leaf stands. Leaves droop under their own weight and stir one by one */
vec3 palm(vec2 p,vec2 foot,vec2 top,float sz,float seed){
  float t=clamp((p.y-foot.y)/(top.y-foot.y),0.,1.);vec2 sway=vec2(.018*sin(uT*.55+seed)+.007*sin(uT*1.3+seed*2.),0.)*sz*3.;
  float mx=mix(foot.x,top.x,t*t*.75+t*.25)+sway.x*t*t,w=sz*(.040-.016*t+.022*exp(-t*14.))*(1.-.10*fract((p.y-foot.y)/sz*16.));
  vec3 r=vec3(FILL(max(abs(p.x-mx)-w,max(p.y-top.y,foot.y-p.y))),.25+.5*smoothstep(-w,w,(p.x-mx)*sign(uOrb.x-foot.x+.001)),1.);
  vec2 q=(p-top-sway)/sz;if(dot(q,q)>1.5)return r;
  float px=.0016/sz;
  for(int k=0;k<12;k++){vec2 D=FD[k];float s0=dot(q,D);if(s0<-.08||s0>1.2)continue;float n0=q.y*D.x-q.x*D.y+.73*D.x*s0*s0;if(abs(n0)>.17+.07*abs(s0)+.45*s0*s0)continue;float z=float(k),h=h1(z+seed*7.),a=mix(-.62,3.76,fract(z*.4167+.04)+.05*(h-.5))+.030*sin(uT*(.8+.5*h)+z*2.);vec2 u=rot(a)*q;float s=u.x/(.86+.26*h);if(s<0.||s>1.)continue;
    float n=u.y+(.50+.22*h)*cos(a)*s*s*1.2+.10*s*s*(h-.5),an=abs(n);if(an>.152)continue;float e=.235*pow(s,.42)*pow(1.-s,.55)*(n<0.?1.08:.92)+.004,v=an/e;if(v>1.)continue;
    float f=abs(fract((s-abs(n)*.95)*21.+h)-.5),gap=mix(.47,.0,v*v),m=smoothstep(px*18.,-px*18.,f-gap);m=max(m,smoothstep(px,-px,abs(n)-.010*(1.-s)));
    if(m>.01){r.x=max(r.x,m);r.y=mix(r.y,.22+.60*h1(z*3.1+seed)+.20*s-.25*step(n,0.)*(1.-v),m);r.z=mix(r.z,0.,m);}}
  float hb=smoothstep(px,-px,length((q-vec2(0.,-.01))*vec2(1.,.9))-.055);r=mix(r,vec3(1.,.35,1.),hb*(1.-r.x*(1.-r.z)));return r;}
float deck(float x){return .030+.050*exp(-(x-.40)*(x-.40)*26.);}
vec3 neon(float h){return h<.34?vec3(2.6,.28,1.15):h<.67?vec3(.22,1.75,2.1):vec3(2.6,1.15,.22);}
vec3 scene(vec2 p){float t=uT,gl=smoothstep(.0,.30,uNight),dusk=smoothstep(.0,.35,dot(uDisc,vec3(.6)))*smoothstep(.34,.02,uOrb.y);
  float e0=p.y+.215-.075*smoothstep(-.2,-.9,p.x)-.055*smoothstep(.25,.9,p.x)-.008*sin(p.x*7.);bool wet=e0>-.02;vec3 c=p.y>-.01?sky(p,-.35):vec3(0);
  c=mix(c,c*vec3(1.05,.62,.95)+vec3(.30,.02,.16)*exp(-pow((p.y-.26)*4.2,2.)),dusk*smoothstep(.0,.18,p.y)*.8);
  /* long evening clouds, lit from underneath */
  if(p.y>.12&&p.y<.66)for(int k=0;k<5;k++){float z=float(k);vec2 q=p-vec2(mod(h1(z+3.)*3.8+t*(.0035+.001*z),3.8)-1.9,.15+.105*z);float L=.30+.22*h1(z*2.7),x=q.x/L,e=1.-x*x;if(e>0.){float b=.5+.5*sin(q.x*(9.+z*2.)+z*2.),b2=.5+.5*sin(q.x*23.+z*5.),hh=(.012+.020*b+.008*b*b2)*e,lo=-.006*e;float d=max(q.y-hh,lo-q.y),u=(q.y-lo)/(hh-lo);
    vec3 cc=mix(uDisc*vec3(1.15,.66,.60)*.9+uHor*.62,mix(uZen,uHor,.55)*mix(1.2,.95,dusk)+uDisc*.10,smoothstep(.0,.9,u));c=mix(c,cc,smoothstep(.004,-.006,d)*(.80-.45*uNight));}}
  if(uNight<.99&&p.y>.18&&p.y<.60)c=mix(c,c*.28,flock(p*1.15+vec2(0.,.06),2.3,.028)*(1.-uNight));
  float sea=0.;vec2 P=p;
  if(p.y<0.&&wet){sea=1.;float z=.11/(.007-p.y);vec2 w=vec2(p.x*z,z);vec4 a=N(w*vec2(.24,.62)+vec2(t*.008,t*.022)),b=N(w*vec2(1.5,3.7)+vec2(-t*.018,t*.050));float s=a.b*mix(.58,.30,smoothstep(-.04,-.20,p.y))+b.b*mix(.42,.70,smoothstep(-.04,-.20,p.y)),sl=(a.g-.5)+(b.g-.5)*.8;
    c=mix(vec3(.010,.30,.32)*uLit*(.55+1.2*s)*(1.-.4*dusk),mix(uHor,uZen,clamp(.12+sl*1.6-p.y*1.5,0.,1.)),mix(.26,.86,exp(p.y*7.)));c=mix(c,c*vec3(1.08,.66,.94),dusk*.6);
    float gx=(p.x-uOrb.x)/(.050-p.y*.42),mx=(p.x-uOrb.z)/(.03-p.y*.36),g=pow(smoothstep(.44,.70,s+sl*.4),2.);c+=uDisc*exp(-gx*gx)*(.10+.12*dusk+(1.6+2.*dusk)*g)*smoothstep(-.2,.05,uOrb.y)+uNight*vec3(.5,.6,.85)*exp(-mx*mx)*(.08+1.8*g);
    P=vec2(p.x+sl*.05*smoothstep(0.,-.2,p.y),-p.y*1.05);}
  /* the bay: hotels down the left shore, once in the air and once in the water */
  float land=.012+.016*N0(vec2(P.x*1.1,.6)).b;vec3 L=c;
  if(P.x<.16)L=mix(L,mix(vec3(.10,.24,.10)*uLit,uHor,.25),FILL(P.y-land*smoothstep(.16,.02,P.x)));
  vec3 em=vec3(0);
  if(wet&&P.y<.34&&P.x<.14)for(int k=0;k<11;k++){float z=float(k),h=h1(z*3.7+1.),x0=.090-.072*z-.0030*z*z,sc=.50+.080*z,w=(.034+.012*h)*sc,H=(.075+.125*h1(z*5.1+2.))*sc;vec2 q=P-vec2(x0,.004);if(abs(q.x)>w*1.25)continue;
    float st=mod(z,3.),d=box(q-vec2(0.,H*.5),vec2(w,H*.5));
    d=min(d,st<1.?box(q-vec2(0.,H*.55),vec2(w*.62,H*.60)):st<2.?max(length((q-vec2(0.,H))*vec2(1.,1.9))-w*.98,-q.y):box(q-vec2(-w*.45,H*.6),vec2(w*.36,H*.62)));if(st<1.)d=min(d,box(q-vec2(0.,H*.62),vec2(w*.24,H*.68)));
    vec3 wall=(h<.25?vec3(.98,.48,.46):h<.5?vec3(.36,.80,.74):h<.75?vec3(1.,.80,.42):vec3(.95,.92,.90))*uLit*(.62+.45*smoothstep(-w,w,q.x*sign(uOrb.x-x0)));wall+=uDisc*.10*smoothstep(-w,w,q.x);
    float fl=.0125*sc,fy=fract(q.y/fl),cx=q.x/w*(3.+st),id=h2(vec2(floor(q.y/fl),floor(cx)+z*9.));float win=smoothstep(.22,.30,fy)*smoothstep(.80,.72,fy)*step(q.y,H-.004)*step(abs(q.x),w*.92)*smoothstep(.44,.36,abs(fract(cx)-.5));
    wall=mix(wall,mix(vec3(.10,.20,.27)*uLit+uHor*.30,vec3(2.1,1.25,.50)*(.5+.6*fract(id*7.)),gl*step(id,.52)),win*.85);wall*=1.-.35*gl;
    vec3 nc=neon(fract(z*.382+.1));float fn=abs(d+.0022)+.05*smoothstep(H*.62,H*.30,q.y);
    float m=FILL(d);L=mix(L,mix(wall*mix(.82,1.,dusk),uHor,.10-.009*z),m);em=mix(em,vec3(0),m);em+=gl*nc*(smoothstep(.0032,.0006,fn)+.13*exp(-fn*150.))*max(m,step(d,.02)*.5);}
  L+=em;
  /* street lamps along the shore */
  if(wet&&P.x<.14&&P.y<.06){vec2 u=vec2((fract(P.x*26.)-.5)/26.,P.y-.012);L+=gl*vec3(2.4,1.35,.5)*(smoothstep(.0035,.0012,length(u))+.16*exp(-length(u)*130.));}
  /* the causeway, and what is happening on it */
  if(wet&&P.x>-.02&&P.y<.17){float dy=deck(P.x),k=smoothstep(-.02,.02,P.x);float px=abs(fract(P.x*17.)-.5)/17.;float dd=min(max(max(px-.0030,P.y-dy),-P.y),abs(P.y-dy)-.0042);vec3 cc=mix(vec3(.72,.70,.68)*uLit*(.45+.55*step(dy-.001,P.y)),uHor,.22);L=mix(L,cc,FILL(dd)*k);
    vec2 lq=vec2((fract(P.x*8.5)-.5)/8.5,P.y-dy-.026);L=mix(L,cc*.6,FILL(box(lq+vec2(0.,.013),vec2(.0009,.013)))*k*.8);L+=gl*k*vec3(2.2,1.35,.55)*(smoothstep(.0045,.002,length(lq))+.10*exp(-length(lq)*90.));
    for(int j=0;j<2;j++){float dr=j==0?1.:-1.,x=(P.x*dr-t*(j==0?.034:.027))*22.,i=floor(x),on=step(.45,h1(i*1.3+float(j)*9.));vec2 q=vec2((fract(x)-.5)/22.*dr,P.y-dy-.0062-.0012*float(j));float car=min(box(q,vec2(.0062,.0016)),box(q-vec2(0.,.0022),vec2(.0032,.0018)))-.0008;L=mix(L,(h1(i)>.5?vec3(.8,.15,.12):vec3(.85,.85,.82))*uLit,FILL(car)*on*k*step(0.,q.y+.004));
      L+=on*k*(gl+.06)*(j==0?vec3(2.6,.22,.12):vec3(2.8,2.4,1.7))*exp(-dot(q+vec2(.007*dr,0.),q+vec2(.007*dr,0.))*60000.)*1.3;}
    /* now and then, one very fast car and the two that want a word with it */
    float cy=mod(t,46.)-20.;if(cy>0.&&cy<11.){for(int j=0;j<3;j++){float z=float(j);vec2 q=vec2(P.x-(1.25-cy*.135+(z<.5?0.:.075+.05*z)),P.y-dy-.008);float car=min(box(q,vec2(.0072,.0018)),box(q-vec2(0.,.0026),vec2(.0036,.0020)))-.0009;L=mix(L,(z<1.?vec3(1.,.72,.05):vec3(.08,.09,.12))*uLit,FILL(car)*k);L+=k*vec3(2.6,2.2,1.5)*exp(-dot(q+vec2(.009,0.),q+vec2(.009,0.))*50000.)*(.3+gl);
        if(z>.5){vec2 u=q-vec2(0.,.0065);L+=k*mix(vec3(3.,.12,.10),vec3(.15,.35,3.4),step(.5,fract(t*1.4+z*.4)))*(exp(-dot(u,u)*70000.)*1.6+.20*exp(-dot(u,u)*2500.));}}}}
  if(sea>.5&&wet){c=mix(c,L*vec3(.80,.88,.92),mix(1.,.60*exp(p.y*4.),smoothstep(.0,-.012,p.y))*step(P.y,.30));
    /* a speedboat, drawing its white line across the bay */
    float bt=mod(t*.030,4.6)-2.3;vec2 q=p-vec2(bt,-.075-.018*sin(bt*2.));float wk=smoothstep(.006-.025*q.x,.0,abs(q.y+.002+.018*q.x*q.x))*step(q.x,0.)*exp(q.x*3.4);c=mix(c,vec3(.95,.98,1.)*(uLit*1.1+.05),wk*.75);float hu=max(abs(q.x-.004)-.026+.9*max(-q.y+.004,0.),max(q.y-.008-.10*max(q.x,0.),-q.y-.003));c=mix(c,vec3(.96,.93,.88)*uLit*1.1+.02,FILL(hu));c=mix(c,vec3(.10,.13,.20)*uLit,FILL(box(q-vec2(-.004,.0115),vec2(.007,.0035))));c+=gl*vec3(2.4,.3,.2)*exp(-dot(q-vec2(-.022,.010),q-vec2(-.022,.010))*60000.);}
  else if(p.y>=0.)c=L;
  /* sand, and the tide breathing on it */
  float sh=-.215+.075*smoothstep(-.2,-.9,p.x)+.055*smoothstep(.25,.9,p.x)+.008*sin(p.x*7.),ti=.010*sin(t*.42+p.x*2.);float e=p.y-sh-ti;c=mix(c,vec3(.10,.55,.52)*uLit+uHor*.10,smoothstep(.055,.0,e)*.45*smoothstep(-.02,0.,e));
  vec3 sd=mix(vec3(.93,.78,.58),vec3(.80,.60,.44),N(p*vec2(1.2,4.)).b)*uLit*(1.-.25*dusk);sd=mix(sd*.62+uHor*.18,sd,smoothstep(.0,-.030,p.y-sh+.004));c=mix(c,sd,FILL(e));float fo=N(vec2(p.x*4.,t*.02)).b;c=mix(c,vec3(1.,.99,.97)*uLit+uDisc*.08,smoothstep(.0075,.003,abs(e-.003*fo-.002))*.92);c=mix(c,vec3(.97)*uLit,smoothstep(.0028,.0010,abs(e-.018-.012*fo))*.5);
  /* a palm behind us, lying across the sand as shade */
  if(p.y<-.25){vec2 q=vec2(p.x*.92+(p.y+.3)*.5,(-p.y-.26)*1.7);c*=1.-(.30*(1.-uNight)+.12*uNight)*palm(q,vec2(.62,.95),vec2(.18,.26),.36,4.2).x*smoothstep(-.25,-.29,p.y);}
  /* the palms that frame it all; after dark somebody has lit them from below */
  for(int k=0;k<5;k++){float z=float(k);vec2 ft=k==0?vec2(-.40,-.16):k==1?vec2(.60,-.20):k==2?vec2(.86,-.17):k==3?vec2(-.70,-.23):vec2(.74,-.27),tp=k==0?vec2(-.455,.20):k==1?vec2(.535,.13):k==2?vec2(.93,.22):k==3?vec2(-.60,.43):vec2(.66,.50);float sz=k==0?.125:k==1?.10:k==2?.13:k==3?.26:.29;
    vec3 m=palm(p,ft,tp,sz,z*2.3+1.);if(m.x>.003){vec3 g=mix(vec3(.05,.13,.05),vec3(.24,.44,.10),m.y)*uLit;g=mix(g,vec3(.055,.012,.075)*uLit+uDisc*vec3(.5,.10,.12)*.17*m.y*m.y,dusk*.93);g=mix(g,mix(vec3(.20,.13,.10),vec3(.55,.42,.31),m.y)*uLit*(1.-.80*dusk),m.z);
      vec3 up=k==0||k==3?vec3(1.15,.10,.52):vec3(.06,.62,.74);float from=k==0||k==3?-1.:1.;g+=gl*up*(m.z>.5?.95*pow(from<0.?1.-smoothstep(.25,.62,m.y):smoothstep(.38,.75,m.y),2.)*smoothstep(tp.y+sz*.3,ft.y,p.y):.85*m.y*m.y*smoothstep(sz*.75,-sz*.8,p.y-tp.y+(p.x-tp.x)*from*-.5))+gl*up*.035;c=mix(c,g,m.x);}}
  return c;}`,
crag: VIEW_KIT + `/* a winged thing seen in the round: h where it is heading, f how high the wings are raised */
float wyrm(vec2 q,float hd,float f){float ch=cos(hd),sh=sin(hd),r=9.;for(int k=0;k<2;k++){float sg=k==0?1.:-1.,dn=.46+f*sg*ch;if(abs(dn)<.05)dn=.05;float z=(q.y+f*sg*q.x*sh)/dn;float s=q.x*ch+z*sh,n=(-q.x*sh+z*ch)*sg;if(n<-.02)continue;
    float lead=n<.42?mix(.16,.40,n/.42):mix(.40,-.12,pow((n-.42)/.78,1.35)),fr=fract(n*2.45+.02),trail=mix(-.34,-.16,n/1.2)+.17*sqrt(max(0.,1.-pow(2.*fr-1.,2.)))*smoothstep(1.22,.7,n);float d=max(max(s-lead,trail-s),n-1.2);
    float w=s>.5?.030+.028*smoothstep(.76,.60,s):s>.22?mix(.075,.030,(s-.22)/.28):s>-.3?.078:mix(.078,.010,clamp((-.3-s)/.75,0.,1.));d=min(d,min(max(n-w,max(s-.74,-1.1-s)),abs(s+1.12)*.7+n-.075));r=min(r,d);}return r;}
float keep(vec2 q,vec2 b,float hh,float roof){float tw=b.y*(1.+.10*smoothstep(hh*.86,hh*.88,q.y)),x=abs(q.x-b.x);float d=max(x-tw,max(q.y-hh,-q.y-.015));
  if(roof>0.)d=min(d,max(max(hh-q.y,q.y-hh-roof),x-tw*1.22*(1.-(q.y-hh)/roof)));else d=min(d,max(max(abs(fract((q.x-b.x)/b.y*1.75+.5)-.5)*b.y/1.75-b.y*.17,x-tw),abs(q.y-hh)-.007));return d;}
vec3 fire(vec2 q,float s,float t){float y=q.y/s,w=(.42-.36*y)*(1.-smoothstep(-.1,-.25,y))+.10*sin(y*5.-t*7.)*y;float d=abs(q.x/s+.12*sin(y*3.5-t*5.)*y)-w;return mix(vec3(3.6,2.2,.6),vec3(3.,.55,.06),smoothstep(-.3,.05,d+y*.12))*smoothstep(.06,-.08,d)*step(-.2,y)*step(y,1.15);}
/* a fir: mask, snow lying on the boughs */
vec2 fir(vec2 q,float H,float s){float ax=abs(q.x),y=q.y/H+ax/H*.45+.012*sin(q.x/H*60.+s*9.),T=6.+floor(3.*h1(s)),k=floor(y*T),f=fract(y*T);if(y<0.||y>1.)return vec2(0.,0.);float w=mix(1.-k/T,(1.-(k+1.)/T)*.62,f)*.245*H*(.86+.28*h1(k*1.7+s*3.+step(0.,q.x)*5.));w=max(w,.004);float m=smoothstep(.0016,-.0016,ax-w)*step(-.0,q.y);return vec2(m,smoothstep(.30,.75,ax/w)*smoothstep(.0,.10,f)*smoothstep(.40,.18,f)*(1.-y)*smoothstep(.25,.75,h1(k*2.3+s*1.7+step(0.,q.x)*3.)));}
vec3 scene(vec2 p){float t=uT,gl=smoothstep(.0,.35,uNight);vec3 c=uHor;float hs=-.085+.030*sin(p.x*2.7+.6)+.05*smoothstep(-.3,-.9,p.x),hn=-.205+.07*p.x*p.x+.028*sin(p.x*4.2+2.);bool far=p.y>hs-.002;
  /* where it is on its round: a wide slow ring, behind the keep and then out in front */
  float an=t*.115,dz=sin(an);vec2 at=vec2(.12+.62*cos(an),.4701-.10*dz+.02*sin(t*.31));float big=.115-.045*dz;float gd=smoothstep(-.2,.5,sin(t*.23)),fl=mix(.45*sin(t*2.7),.14+.04*sin(t*.9),gd);float hdg=atan(cos(an),-sin(an));vec2 wq=(p-at)/big;float wy=dot(wq,wq)<3.6?wyrm(wq,hdg,fl):9.;
  float wm=smoothstep(.016,-.016,wy);vec3 wc=mix(vec3(.050,.045,.060)*uLit+.004,uHor,.10+.14*dz);
  float br=mod(t,38.);float ff=smoothstep(24.,24.6,br)*smoothstep(28.,27.,br);vec2 fdir=normalize(vec2(cos(hdg),-.42+.46*sin(hdg)));vec2 fo=p-at-vec2(cos(hdg),.46*sin(hdg))*big*.72;float fa=dot(fo,fdir),fw=abs(dot(fo,vec2(-fdir.y,fdir.x)));vec3 jet=ff*mix(vec3(3.4,2.3,.8),vec3(2.8,.5,.05),smoothstep(0.,.25,fa))*smoothstep(.010+max(fa,0.)*.22,.0,fw+(N(vec2(fa*4.-t*1.6,fw*5.+.2)).b-.45)*fa*.35)*smoothstep(-.005,.01,fa)*smoothstep(.30,.10,fa);
  if(far){bool open=p.y>.10||p.x>.30;float pa=9.,pb=9.;if(open&&p.y<.62){pa=ridge(p.x,.62,.83);pb=ridge(p.x+.2,.95,.17);}if(open&&(p.y>.62||p.y>max(.05+.50*pa*pa+.05*pa,.30*pb*pb)-.004))c=sky(p,.12);if(open&&p.y<.62)
  for(int k=0;k<2;k++){float z=float(k),f=k==0?.62:.95,s=k==0?.83:.17;float a=k==0?pa:pb,h=k==0?.05+.50*a*a+.05*a:.30*a*a;if(p.y>h+.003)continue;float e=.010,sx=p.x+z*.2-(h-p.y)*.42*(h1(floor(p.x*5.+z*3.))*0.+1.),sl=(ridge(sx+e,f,s)-ridge(sx-e,f,s))*sign(uOrb.x-p.x+.001);float face=smoothstep(-.010,.010,sl);
    vec3 m=mix(vec3(.23,.30,.44),vec3(.80,.87,.98),face)*uLit+uDisc*vec3(1.,.8,.7)*.20*face;m=mix(m,vec3(.13,.17,.25)*uLit,smoothstep(.53,.57,N(vec2(sx*2.2+z,(h-p.y)*.9)).b)*smoothstep(.02,.10,h-p.y)*.50);c=mix(c,mix(m,uHor,.46-.20*z),below(h,.0016));}
  if(dz>0.){c=mix(c,wc,wm);c+=jet;}}
  /* the wall of ice across the pass, with its watch fires */
  float wt=.118+.006*N0(vec2(p.x*2.,.4)).b;if(far&&p.y<wt+.06&&p.x<.36){float fl2=N(vec2(p.x*3.4,p.y*.35+.2)).b,cr=N(vec2(p.x*9.,p.y*.8)).b;vec3 ic=mix(vec3(.30,.48,.62),vec3(.78,.91,1.),smoothstep(.30,.68,fl2*.65+cr*.35))*uLit*(.66+.42*smoothstep(-.02,wt,p.y));ic+=uDisc*.10*smoothstep(.5,.7,fl2);ic=mix(ic,vec3(.95,.98,1.)*uLit,smoothstep(wt-.008,wt-.005,p.y));float ch=p.x+.44+.0050*(abs(fract(p.y*17.+.3)*2.-1.)-.5)-.10*p.y;float cv=abs(ch)-.0034*smoothstep(wt,.05,p.y)-.013*pow(clamp(1.-(p.y+.012)/.075,0.,1.),.8);ic=mix(ic,mix(vec3(.010,.075,.20),vec3(.04,.24,.46),smoothstep(-.012,.0,cv))*uLit+uNight*vec3(.0,.05,.09),FILL(cv)*step(p.y,wt-.012));ic=mix(ic,vec3(.93,.98,1.)*uLit,smoothstep(.0045,.001,abs(cv-.002))*step(p.y,wt-.012)*step(ch,0.)*.6);c=mix(c,mix(ic,uHor,.12),FILL(p.y-wt));
    float x=p.x*7.3,i=floor(x);vec2 q=vec2((fract(x)-.5)/7.3,p.y-wt);c=mix(c,vec3(.10,.09,.10)*uLit,FILL(box(q-vec2(0.,.006),vec2(.0055,.006))));float lit=smoothstep(.04+.045*(i+6.),.10+.045*(i+6.),uNight*1.1);c+=lit*(fire(q-vec2(0.,.013),.017,t+i*3.)+vec3(1.4,.5,.12)*.35*exp(-dot(q,q)*1400.));}
  /* a frozen lake under it */
  if(far){if(p.y<.004){float z=.1/(.03-p.y);vec4 n=N(vec2(p.x*z,z)*vec2(.35,.8));vec3 lk=mix(vec3(.34,.50,.62),vec3(.80,.89,.97),smoothstep(.35,.7,n.b))*uLit;lk=mix(lk,mix(uHor,uZen,.35),.35);float ck=abs(N(vec2(p.x*z,z)*vec2(.22,.30)+.3).b-.5);lk=mix(lk,vec3(.12,.24,.34)*uLit,smoothstep(.012,.004,ck)*.6);c=mix(c,lk,FILL(p.y-.004));}
  /* the crag */
  vec2 q=p-vec2(.42,0.);float side=N0(vec2(p.y*(q.x<0.?2.3:1.7),q.x<0.?.81:.35)).b,wd=(.115+.10*smoothstep(.22,-.12,p.y)+.16*smoothstep(.02,-.18,p.y))+(side-.5)*.10;float tpy=.245+.035*N0(vec2(p.x*2.6,.3)).b-1.1*q.x*q.x+.05*q.x;float cd=max(abs(q.x)-wd,q.y-tpy)*.7;
  if(cd<.01){vec2 rq=vec2(q.x*1.5+q.y*.25,q.y*.62);float a0=N(rq*.8+.13).b,ax=N(rq*.8+vec2(.035,.0)+.13).b;float dr=sign(uOrb.x-.42),fc=smoothstep(-.012,.012,(a0-ax)*dr+q.x*.06*dr);vec3 rk=mix(vec3(.080,.090,.125),vec3(.27,.28,.33),fc)*uLit*(.86+.28*N(q*vec2(6.,2.)).b)+uDisc*vec3(.9,.6,.45)*.13*fc;
    float st=(q.y+.30*q.x*(q.x<0.?1.:-1.))*13.+2.6*N0(vec2(q.x*.8,.3)).b,sf=fract(st),si=floor(st),run=N0(vec2(q.x*1.5+si*.37,si*.29)).b;float th=smoothstep(.40,.62,run)*.34;rk*=1.-.30*smoothstep(-.20,-.02,sf-1.)*step(.05,th);rk=mix(rk,mix(vec3(.56,.66,.82),vec3(.86,.92,1.),fc)*uLit+uDisc*.08*fc,max(smoothstep(.02,-.02,sf-th)*step(.02,th),smoothstep(-.018,-.008,q.y-tpy)));c=mix(c,rk,FILL(cd));}
  }
  /* the keep on top: a few windows lit */
  {vec2 k=p-vec2(.42,.225);if(abs(k.x)<.12&&k.y>-.02&&k.y<.33)for(int j=0;j<8;j++){float z=float(j);vec4 b=j==0?vec4(-.082,.017,.075,.045):j==1?vec4(.078,.020,.095,0.):j==2?vec4(-.045,.024,.115,0.):j==3?vec4(.047,.018,.150,.060):j==4?vec4(.0,.032,.150,0.):j==5?vec4(-.018,.013,.245,.065):j==6?vec4(.0,.090,.055,0.):vec4(.020,.010,.205,.050);
      float e=keep(k,b.xy,b.z,b.w);if(e<.002){float u=(k.x-b.x)/b.y,li=smoothstep(-.22,-.12,u*sign(uOrb.x-.42))*.8+.2*smoothstep(.72,.80,u*sign(uOrb.x-.42)),cs=N(vec2(k.x*5.,k.y*9.)).b;vec3 s=mix(vec3(.13,.13,.17),vec3(.37,.355,.38),li)*uLit*(.90+.2*cs)*(.84+.04*z)+uDisc*vec3(.9,.6,.45)*.10*li;if(k.y>b.z)s=(b.w>0.?mix(vec3(.07,.10,.15),vec3(.20,.26,.34),li):vec3(.75,.82,.92))*uLit;if(b.w>0.)s=mix(s,vec3(.88,.93,1.)*uLit,smoothstep(.0,.004,k.y-b.z)*smoothstep(.70,.85,li));
        vec2 g=vec2(u*1.35,(k.y-.012)/.034);float id=h2(floor(g+vec2(z*7.,z)));vec2 f=abs(fract(g)-.5);float w=step(f.x,.14)*step(f.y,.20)*step(k.y,b.z-.014)*step(abs(u),.8)*step(id,.42);s=mix(s,mix(vec3(.02,.02,.03),vec3(3.2,1.55,.42)*(.85+.15*sin(t*3.+id*60.)),gl*step(id,.27)),w);c=mix(c,s,FILL(e));}}}
  {vec2 k=p-vec2(.402,.547);float fw=.006*sin(k.x*60.-t*5.)*smoothstep(0.,-.05,k.x);c=mix(c,vec3(.55,.05,.05)*uLit,FILL(max(abs(k.y-.012+fw)-.010+.10*max(-k.x-.03,0.),max(k.x,-k.x-.060))));c=mix(c,vec3(.05)*uLit,FILL(box(k,vec2(.0010,.025))));}
  if(dz<=0.){c=mix(c,wc,wm);c+=jet;}
  /* snowfields in front, black pines, and a line of riders going the other way */
  float h=hs;if(p.y<h+.14&&p.y>hn-.004){vec3 sn=vec3(.72,.81,.94)*uLit*(.80+.34*N(p*vec2(1.2,4.)).b)+uDisc*.05;c=mix(c,vec3(.040,.070,.080)*uLit,(p.y>h-.02&&p.y<h+.14?pines(p,h-.012,.052,5.,-1.):0.)*step(.30,N0(vec2(p.x*1.3,.6)).b));c=mix(c,sn,FILL(p.y-h));
  float rx=(p.x+t*.0085)*15.,ri=floor(rx),gr=step(mod(ri,15.),5.);vec2 rq=vec2((fract(rx)-.5)/15.,p.y-h+.036-.0012*abs(sin(t*3.+ri*1.7)))/1.25;if(gr>.5&&rq.y>-.01&&rq.y<.062){float ph=t*3.+ri*1.7;float hb=length((rq-vec2(.001,.0145))*vec2(1.,2.5))-.0128,nk=length(rq-vec2(-.0085-.85*(clamp(rq.y,.0145,.0220)-.0145),clamp(rq.y,.0145,.0220)))-.0040,hd=length((rq-vec2(-.0172,.0216)-vec2(0.,.62)*(rq.x+.0172))*vec2(1.,1.7))-.0042,tl=length(rq-vec2(.0128,clamp(rq.y,.007,.016)))-.0012;float lg=9.;for(int l=0;l<4;l++){float lx=l<2?-.0070:.0088;lg=min(lg,max(abs(rq.x-lx-(rq.y-.012)*.32*sin(ph+float(l)*1.9))-.0009,max(rq.y-.013,-rq.y)));}
    float cl=max(abs(rq.x-.0015-.10*(.034-rq.y))-.0024-.16*(.036-rq.y),max(.0150-rq.y,rq.y-.036)),hh=length(rq-vec2(.0008,.0385))-.0031;c=mix(c,vec3(.040,.032,.045)*uLit+.003,FILL(min(min(min(hb,nk),min(hd,tl)),min(lg,min(cl,hh)))));
    if(mod(ri,2.)<1.){vec2 u=rq-vec2(-.0050,.045);c=mix(c,vec3(.05)*uLit,FILL(box(u+vec2(0.,.011),vec2(.0006,.011))));c+=(.35+.65*gl)*fire(u-vec2(0.,.002),.010,t+ri)+gl*vec3(1.2,.45,.12)*.45*exp(-dot(u,u)*7000.);}}
  }
  h=-.205+.07*p.x*p.x+.028*sin(p.x*4.2+2.);for(int k=0;k<7;k++){vec3 b=k==0?vec3(-.50,.150,.030):k==1?vec3(.71,.190,.030):k==2?vec3(-.585,.235,.015):k==3?vec3(.885,.300,.0):k==4?vec3(.785,.270,-.02):k==5?vec3(-.80,.330,-.01):vec3(-.695,.375,-.045);vec2 q=p-vec2(b.x+.004*sin(t*.6+float(k)*2.)*(p.y-h)/b.y,-.205+.07*b.x*b.x+.028*sin(b.x*4.2+2.)-.012+b.z);if(abs(q.x)>b.y*.3)continue;vec2 m=fir(q,b.y,float(k)+1.);float li=smoothstep(-.12,.12,q.x/b.y*sign(uOrb.x-b.x));vec3 g=mix(vec3(.020,.052,.060),vec3(.060,.115,.105),li)*uLit;g=mix(g,vec3(.70,.80,.95)*uLit*(.55+.5*li)+uDisc*.06*li,m.y*.62);c=mix(c,g,m.x);}
  c=mix(c,mix(vec3(.50,.61,.80),vec3(.86,.93,1.),smoothstep(-.14,.0,p.y-h))*uLit*(.84+.28*N(p*vec2(1.,3.)).b)+uDisc*.06,FILL(p.y-h));
  c=mix(c,vec3(.40,.52,.74)*uLit,.55*prints(p,-.235,.10,.55));
  for(int k=0;k<2;k++){float z=float(k);vec3 d=drift(p,13.-z*3.2,vec2(.055+.02*sin(t*.13+z),-.050-.035*z),z*11.);c=mix(c,vec3(1.,1.02,1.08)*(uLit*1.1+.02),smoothstep(.052,.030,length(d.xy))*step(.72,d.z)*.8);}
  return c;}`,
rails: VIEW_KIT + `/* a summer cloud cut from a few big rounds: how far outside it we are */
const vec3 CA[9]=vec3[9](vec3(.02,.80,.24),vec3(-.24,.62,.25),vec3(.27,.58,.27),vec3(-.02,.45,.32),vec3(-.50,.35,.25),vec3(.55,.30,.27),vec3(-.80,.13,.19),vec3(.88,.11,.17),vec3(.02,.12,.45));
const vec3 CB[9]=vec3[9](vec3(-.28,.36,.22),vec3(.02,.27,.21),vec3(.34,.20,.19),vec3(-.56,.20,.20),vec3(-.84,.09,.13),vec3(.60,.04,.17),vec3(.0,.0,.1),vec3(-.20,.12,.24),vec3(.20,.07,.22));
float cum(vec2 q,int w){float d=9.;for(int i=0;i<9;i++){vec3 k=w==0?CA[i]:CB[i];d=min(d,length(q-k.xy)-k.z);}return d;}
void cloud(inout vec3 c,vec2 p,vec2 at,float sz,int w,float hz){vec2 q=(p-at)/vec2(sz,abs(sz));q.x+=.0;if(abs(q.x)>1.1||q.y<-.02||q.y>1.08)return;float d=cum(q,w),px=.0016/abs(sz);if(d>px)return;vec2 L=mix(uOrb.xy+vec2(0.,.30),uOrb.zw,step(.5,uNight))-at-vec2(0.,.4*abs(sz));L=normalize(L+vec2(0.,.06));L.x*=sign(sz);
  float e=cum(q+L*.045,w),e2=cum(q+L*.20,w);vec3 body=mix(uZen,uHor,.52)*.86+uDisc*vec3(.42,.16,.20)*.34+uNight*vec3(.012,.016,.035),lit=mix(uLit*.95+.02,uHor,.25)+uDisc*vec3(1.,.74,.56)*.34+uNight*vec3(.10,.13,.22);
  vec3 cc=mix(body,mix(body,lit,.42),smoothstep(-.16,.10,e2));cc=mix(cc,lit,smoothstep(-px,px,e)*smoothstep(.02,.42,q.y));cc=mix(cc,uHor,hz);c=mix(c,cc,smoothstep(px,-px,d)*smoothstep(.0,.42,q.y));}
vec3 far(vec2 p){vec3 c=sky(p,-1.2);cloud(c,p,vec2(-.66+.03*sin(uT*.012+1.),.004),.36,1,.22);cloud(c,p,vec2(.60+.03*sin(uT*.010),.004),.46,0,.04);
  float h=.010+.016*smoothstep(.14,.0,abs(p.x+.02))+.006*ridge(p.x,2.,.3);c=mix(c,mix(vec3(.10,.20,.20)*uLit,uHor,.45),FILL(p.y-h*smoothstep(.34,.20,abs(p.x-.04))));
  /* one house out there, and somebody always up */
  vec2 q=p-vec2(-.055,.026);if(abs(q.x)<.09&&q.y<.09){float gl=smoothstep(.0,.30,uNight);vec3 dk=mix(vec3(.10,.17,.16)*uLit,uHor,.22);float tr=min(length((q-vec2(.046,.034))*vec2(1.15,1.))-.024,min(length(q-vec2(.062,.022))-.017,box(q-vec2(.048,.004),vec2(.0022,.014))));c=mix(c,dk,FILL(tr));float ro=max(abs(q.x)-.026*(1.-(q.y-.020)/.021),max(.020-q.y,q.y-.041));c=mix(c,mix(vec3(.80,.76,.68)*uLit,uHor,.18)*(1.-.45*gl),FILL(max(abs(q.x)-.020,max(q.y-.022,-q.y-.008))));c=mix(c,mix(vec3(.46,.17,.12)*uLit,uHor,.18),FILL(ro));vec2 w=q-vec2(-.006,.010);c=mix(c,mix(vec3(.12,.16,.20)*uLit,vec3(2.9,1.65,.55),gl),FILL(box(w,vec2(.0052,.0050))));c+=gl*vec3(1.4,.75,.22)*.30*exp(-dot(w,w)*2600.);}
  return c;}
/* what stands in the shallows, premultiplied: poles and wire, the little halt, the train */
vec4 ov(vec4 a,vec3 c,float m){return vec4(mix(a.rgb,c,m),mix(a.a,1.,m));}
vec4 stand(vec2 q,float gl,float tx,float t){vec4 a=vec4(0);if(q.y<-.004||q.y>.21)return a;float sd=sign(uOrb.x+.001);
  float s=.235,x=q.x/s+.32,i=floor(x),u=(fract(x)-.5)*s,H=.165;vec3 wd=vec3(.17,.12,.10)*uLit;
  float pl=min(max(abs(u-.004*sin(i*3.))-.0024,q.y-H),min(box(vec2(u,q.y-H+.012),vec2(.020,.0016)),box(vec2(u,q.y-H+.030),vec2(.014,.0014))));for(int k=0;k<2;k++){float f=fract(x)-.5,e=fract(x)*(1.-fract(x))*4.;float sg=fract(x+.5),y=H-.009-.018*float(k)-.026*4.*sg*(1.-sg);a=ov(a,wd*.8,smoothstep(.0016,.0002,abs(q.y-y))*.55);}a=ov(a,wd,FILL(pl));
  /* the train: two cars, cream over red, always lamplit inside */
  vec2 r=(q-vec2(tx,.006))/.90;if(abs(r.x)<.30){float car=abs(abs(r.x)-.139);float b=max(box(vec2(car,r.y-.040),vec2(.1355,.0315))-.0035,0.-9.);float in_=FILL(b);float cb=smoothstep(.0365,.0372,r.y);vec3 bc=mix(vec3(.62,.09,.07),vec3(.92,.84,.68),cb)*uLit;bc=mix(bc,vec3(.92,.84,.68)*uLit,smoothstep(.0012,.0004,abs(r.y-.0315)));bc=mix(bc,vec3(.34,.35,.38)*uLit,smoothstep(.0690,.0698,r.y));bc*=.86+.22*smoothstep(.0,.07,r.y);bc+=uDisc*.05;
    float wx=(car)/.0385,wi=fract(wx+.5)-.5;float dr=step(1.5,wx)*step(wx,2.5);float win=FILL(box(vec2(wi*.0385,r.y-.0515),vec2(dr>.5?.0082:.0148,.0098))-.0012)*step(wx,3.4);vec3 gls=mix(mix(uZen,uHor,.5)*.45+vec3(.32,.20,.08),vec3(2.7,1.65,.62)*(.80+.25*smoothstep(.040,.062,r.y)),max(gl,.12));float pp=length(vec2(wi*.0385-.004,(r.y-.0445)))-.0042;gls=mix(gls,gls*.12,FILL(min(pp,box(vec2(wi*.0385-.004,r.y-.040),vec2(.0052,.0035))))*step(.45,h1(floor(wx+.5)+step(0.,r.x)*7.))*(1.-dr));bc=mix(bc,gls,win);bc=mix(bc,bc*.6,dr*smoothstep(.0012,.0005,abs(abs(wi*.0385)-.0115))*step(r.y,.066));
    a=ov(a,bc,in_);a=ov(a,vec3(.07,.07,.08)*uLit,FILL(min(box(vec2(abs(abs(r.x)-.139)-.085,r.y-.004),vec2(.030,.0042)),box(r-vec2(0.,.036),vec2(.004,.026)))));a.rgb+=(gl*.9+.25)*vec3(2.8,2.3,1.4)*(exp(-dot(r-vec2(-.277,.018),r-vec2(-.277,.018))*9000.));}
  /* the halt */
  vec2 h=q-vec2(-.50,0.);vec3 bd=vec3(.42,.30,.21)*uLit;a=ov(a,bd*.55,FILL(max(abs(fract(h.x*22.)-.5)/22.-.0028,max(q.y-.016,abs(h.x)-.112))));a=ov(a,bd*(.85+.3*step(.5,fract(h.x*40.))),FILL(box(h-vec2(0.,.019),vec2(.118,.0042))));
  a=ov(a,bd*.7,FILL(min(box(h-vec2(-.085,.055),vec2(.0022,.036)),box(h-vec2(-.012,.055),vec2(.0022,.036)))));a=ov(a,mix(vec3(.16,.34,.36),vec3(.30,.52,.50),smoothstep(-.06,.06,(h.x+.048)*sd))*uLit,FILL(max(abs(h.y-.098+.10*abs(h.x+.048))-.0052,abs(h.x+.048)-.062)));a=ov(a,bd*.8,FILL(min(box(h-vec2(-.048,.036),vec2(.026,.0016)),box(h-vec2(-.048,.030),vec2(.0014,.007)))));
  a.rgb+=gl*vec3(2.6,1.6,.6)*(.55*exp(-dot(h-vec2(-.048,.084),h-vec2(-.048,.084))*2600.)+smoothstep(.0050,.0030,length(h-vec2(-.048,.085))));
  a=ov(a,bd*.6,FILL(box(h-vec2(.092,.056),vec2(.0016,.034))));a=ov(a,vec3(.88,.86,.78)*uLit,FILL(box(h-vec2(.092,.078),vec2(.017,.0065))));
  /* somebody waiting, with a red umbrella */
  vec2 g=h-vec2(.038,.023);a=ov(a,vec3(.10,.12,.20)*uLit,FILL(min(max(abs(g.x)-.0032-.18*max(.026-g.y,0.),max(g.y-.027,-g.y)),length(g-vec2(0.,.031))-.0042)));vec2 um=g-vec2(.002,.036);float ur=max(length(um*vec2(1.,1.35))-.0175,-um.y+.0010*sin(um.x*900.)*0.);a=ov(a,vec3(.86,.10,.09)*uLit*(.75+.4*smoothstep(-.015,.015,um.x*sd)),FILL(ur));
  return a;}
vec3 scene(vec2 p){float t=uT,gl=smoothstep(.02,.45,uNight);const float B=-.075;
  float u=mod(t+22.,58.),k=clamp(u/15.,0.,1.),m=clamp((u-25.)/16.,0.,1.);float tx=1.45-1.64*(1.-(1.-k)*(1.-k))-1.75*m*m;float mv=(1.-k)*step(0.,u)+m*step(u,41.)*1.2;
  vec3 c;if(p.y>0.)c=far(p);else{float z=.10/(.006-p.y);vec2 w=vec2(p.x*z,z);vec4 n=N(w*vec2(.30,.55)+vec2(t*.004,t*.010)),n2=N(w*vec2(1.0,1.9)+vec2(-t*.006,t*.018));float near=smoothstep(0.,-.35,p.y);vec2 sl=(n.rg-.5)*.6+(n2.rg-.5)*.4;vec2 q=vec2(p.x+sl.x*.040*(.4+3.*near),-p.y*1.02+abs(sl.y)*.10*(.3+2.*near));c=far(max(q,vec2(-9.,.001)))*mix(vec3(.93,.96,.98),vec3(.66,.80,.86),near);
    /* the bed shows where you look down into it, and the line running over it */
    vec3 bed=mix(vec3(.10,.42,.44),vec3(.34,.62,.55),n.b)*uLit;c=mix(c,bed,near*near*.42);c+=(uDisc*.5+uNight*vec3(.10,.13,.20))*smoothstep(.66,.80,n2.b)*.35*near;
    float ry=p.y-B+.012;float rl=min(abs(ry),abs(ry+.011))-.0011;float sp=max(abs(fract(p.x*42.)-.5)/42.-.0032,abs(ry+.0055)-.0095);c=mix(c,c*vec3(.50,.55,.55),FILL(sp)*.45);c=mix(c,c*vec3(.35,.38,.42)+uDisc*.03,FILL(rl)*.75);
    if(p.y<B){vec2 rq=vec2(p.x+sl.x*.030,-(p.y-B)+sl.y*.012);vec4 a=stand(rq,gl,tx,t);c=c*(1.-a.a*.72)+(a.rgb)*.72*vec3(.82,.90,.92)*mix(1.,.7,smoothstep(0.,.15,B-p.y));}
    /* its wake */
    float wy=B-p.y-.004;for(int j=0;j<2;j++){float d=(p.x-tx+.28-float(j)*.0);if(d>0.){float e=abs(wy-.004-.055*(1.-exp(-d*1.5))*(1.+float(j)*.8));c+=(mix(uHor,uZen,.3)*.5+uDisc*.1+.01)*smoothstep(.0045,.0,e)*exp(-d*1.6)*clamp(mv,0.,1.)*.6;}}}
  vec4 a=p.y>B?stand(vec2(p.x,p.y-B),gl,tx,t):vec4(0);c=c*(1.-a.a)+a.rgb;
  c=mix(c,vec3(.96)*uLit,flock(p*1.05,3.7,.022)*(1.-uNight));
  return c;}`,
moon: VIEW_KIT + `float gnd(float x,float k){return k<.5?.045+.10*ridge(x,.34,.52)*ridge(x,.9,.12)*2.:k<1.5?-.004+.016*sin(x*1.9+1.):-.190+.10*x*x+.022*sin(x*2.6+3.4)+.012*pow(max(0.,sin(x*9.+1.)),3.);}
/* a crater seen at a slant: x shade, y how much of it there is */
vec2 pit(vec2 q,vec2 L){float r=length(q);if(r>1.5)return vec2(0.);vec2 n=q/max(r,.001);float in_=smoothstep(1.,.80,r),rim=smoothstep(.72,.98,r)*smoothstep(1.45,1.0,r),d=dot(n,L);return vec2(-d*in_*smoothstep(.05,.55,r)*1.1+d*rim*.9-.18*in_,max(in_,rim));}
vec3 scene(vec2 p){float t=uT;vec3 c=vec3(.0015,.002,.006)+stars(p*1.05,1.1)*smoothstep(.40,.62,N(p*.45+.3).b);
  vec2 S=vec2(uOrb.x,max(uOrb.y,.10)+.12),s=p-S;float r=length(s);vec3 sun=vec3(1.,.96,.90);c+=sun*(.022*exp(-r*7.)+1.2*exp(-r*30.));c+=sun*.30*(exp(-abs(s.x)*260.-abs(s.y)*34.)+exp(-abs(s.y)*260.-abs(s.x)*34.));c=mix(c,sun*8.,FILL(r-.026));
  /* home, coming up over the edge and going down again */
  float ea=t*.021+.75;vec2 E=vec2(-.38+.09*cos(ea*.7),.225+.235*sin(ea));vec2 g=(p-E)/.150;float l=dot(g,g);vec3 sl=normalize(vec3(S-E,mix(-.20,.42,smoothstep(.09,.33,length(S-E)))));if(l<1.){vec3 n=vec3(g,sqrt(1.-l));vec2 u=rot(.4)*n.xy;float tu=t*.0035,zz=n.z;vec2 m=vec2(asin(clamp(u.x/sqrt(max(.02,1.-u.y*u.y)),-1.,1.))*.30+tu,u.y*.42);float la=N0(m*1.1+.17).b*.62+N0(m*3.1+.4).b*.38,cl=N0(m*vec2(1.3,2.1)+vec2(tu*.6,.5)+(N0(m*2.).rg-.5)*.16).b*.6+N0(m*vec2(4.2,5.6)+.1).b*.4;
    vec3 e=mix(vec3(.010,.075,.26),vec3(.02,.20,.42),smoothstep(.30,.52,la));vec3 ld=mix(vec3(.09,.24,.06),vec3(.50,.36,.17),smoothstep(.25,.0,abs(u.y))*.8);float is=smoothstep(.535,.55,la);e=mix(e,ld,is);e=mix(e,vec3(.92),smoothstep(.80,.90,abs(u.y)+.10*(la-.5)));e=mix(e,vec3(1.),smoothstep(.50,.66,cl)*.92);float df=dot(n,sl),lt=smoothstep(-.06,.30,df);
    vec3 nt=vec3(1.7,1.0,.35)*is*smoothstep(.60,.74,N0(m*9.).b+.18*(la-.5))*(1.-lt)*smoothstep(.62,.45,cl);e=e*(lt*1.25+.006)+nt+vec3(.20,.50,1.25)*pow(1.-zz,2.6)*(.05+lt*1.1);c=mix(c,e,smoothstep(1.,.978,sqrt(l)));}
  float ar=sqrt(l);c+=vec3(.12,.32,.95)*exp(-(ar-1.)*15.)*step(1.,ar)*(.10+.75*smoothstep(-.4,.7,dot(normalize(g),normalize(S-E))));
  float up=smoothstep(-.12,.16,E.y);vec3 blue=vec3(.035,.075,.16)*up;
  /* far hills; then a plain with a few great craters in it; then our own dark ridge */
  for(int k=0;k<3;k++){float z=float(k),h=gnd(p.x,z);if(p.y>h+.003)continue;float dx=S.x-p.x,dir=dx/sqrt(dx*dx+.05),hx=(gnd(p.x+.01,z)-gnd(p.x-.01,z))*50.,li=.60;
    if(k==0){float sx=p.x-(h-p.y)*.62;li=smoothstep(-.10,.10,(gnd(sx+.014,0.)-gnd(sx-.014,0.))*18.*-dir+.03)*.62+.13;li*=1.-.35*smoothstep(.0,.07,h-p.y);}
    else if(k==1){float e=h-p.y;li=.50+hx*-dir*.22+.10*smoothstep(.12,.0,e);float cl=0.;for(int j=0;j<5;j++){vec4 b=j==0?vec4(-.26,-.072,.205,.24):j==1?vec4(.235,-.105,.150,.25):j==2?vec4(-.66,-.060,.110,.22):j==3?vec4(.055,-.038,.062,.19):vec4(.74,-.080,.090,.23);vec2 q=(p-b.xy)/(b.z*vec2(1.,b.w));float r=length(q);if(r>1.6)continue;vec2 n=q/max(r,.01);vec2 L=normalize(vec2(dir,.50));float d=dot(n,L);
        float wall=smoothstep(.52,.80,r)*smoothstep(1.012,.985,r),rim=smoothstep(.985,1.0,r)*smoothstep(1.55,1.0,r),fl=smoothstep(.80,.52,r);li=mix(li,.50-.50*d+.10*smoothstep(.3,1.,r),wall);li=mix(li,li+.34*d,rim);li=mix(li,.40-.22*smoothstep(-.1,1.1,dot(q,L)/.62),fl);li*=1.-.86*smoothstep(-.03,.03,dot(q,L)-.42-.30*(1.-pow(abs(dot(q,vec2(-L.y,L.x))),2.)))*smoothstep(1.0,.96,r)*smoothstep(-.05,.02,d);}}
    else li=.055+.42*smoothstep(.0055,.0015,h-p.y);
    vec3 rk=vec3(.60,.592,.585)*(.95+.10*N(p*vec2(1.3,3.)+z).b)*(k==0?.80:1.);c=mix(c,rk*(sun*max(li,0.)*1.1+blue+.004),FILL(p.y-h));}
  c*=1.-.45*prints(p,gnd(p.x,2.)-.015,-.10,-.5);
  /* the lander, gold leaf and spindly legs, somebody home */
  vec2 q=p-vec2(.50,gnd(.50,1.)-.030);float dir=sign(S.x-.5);if(abs(q.x)<.16&&q.y>-.05&&q.y<.22){float lit=smoothstep(-.06,.06,q.x*dir);q.y+=.0;c*=1.-.72*FILL(length((q-vec2(-.050*dir,-.001))*vec2(1.,7.))-.075)*1.;
    float a=abs(q.x),lg=min(length(vec2(a-.040-.62*(.052-clamp(q.y,.004,.052)),q.y-clamp(q.y,.004,.052)))-.0022,length(vec2(a-.030-.95*(.036-clamp(q.y,.012,.036)),q.y-clamp(q.y,.012,.036)))-.0013);lg=min(lg,length((vec2(a-.070,q.y-.003))*vec2(1.,3.))-.009);c=mix(c,vec3(.62,.60,.56)*(.12+.9*lit),FILL(lg));c=mix(c,vec3(.20,.19,.20)*(.2+.8*lit),FILL(max(abs(q.x)-.012-.35*(.035-q.y),max(q.y-.035,.012-q.y))));
    float bs=max(a-.046,abs(q.y-.050)-.018);bs=max(bs,a+abs(q.y-.050)-.055);vec2 cr=vec2(q.x*70.,q.y*85.);float fo=h2(floor(cr+vec2(0.,.5*floor(cr.x))));c=mix(c,mix(vec3(.85,.48,.10),vec3(1.5,1.05,.38),fo)*(.10+1.0*lit*(.6+.6*fo)),FILL(bs));
    float tp=max(a-.034,abs(q.y-.092)-.026);tp=max(tp,a*.8+abs(q.y-.092)-.041);tp=min(tp,max(abs(q.x+.012)-.012,abs(q.y-.124)-.007));c=mix(c,mix(vec3(.16,.17,.20),vec3(.90,.90,.88),lit)*(1.-.35*smoothstep(.002,.0008,abs(q.y-.088))),FILL(tp));vec2 wq=q-vec2(-.012,.098);c=mix(c,vec3(2.6,1.7,.75),FILL(max(box(wq,vec2(.0085,.0075)),wq.x+wq.y-.011)));
    float an=length(q-vec2(.024+.12*(clamp(q.y,.115,.158)-.115),clamp(q.y,.115,.158)))-.0011;vec2 dq=rot(.7)*(q-vec2(.030,.162));an=min(an,max(abs(length(dq-vec2(0.,.014))-.014)-.0013,dq.y-.0085));c=mix(c,vec3(.85)*(.2+.8*lit),FILL(an));c+=vec3(2.6,.15,.10)*exp(-dot(q-vec2(-.012,.134),q-vec2(-.012,.134))*60000.)*smoothstep(.4,.6,sin(t*1.7));}
  /* somebody out for a walk, in no hurry to come down */
  {float hp=t*.42,n=floor(hp),f=fract(hp),st=.058;float X=mod((n+f)*st+.3,2.6)-1.3,hy=.052*4.*f*(1.-f),gy=-.090+.012*sin(X*3.);vec2 a=p-vec2(X,gy);c*=1.-.6*FILL(length((a-vec2(-.020*sign(S.x-X)*(1.+hy*20.),0.))*vec2(1.,5.))-.013);
    float ds=f*2.38;vec2 du=a+vec2(f*st,-.004-.010*ds+.006*ds*ds);c+=sun*.30*smoothstep(.030,.0,length(du*vec2(1.,2.)))*exp(-ds*2.4)*step(du.y,.03);
    vec2 b=rot(-.10+.18*sin(f*6.283))*(a-vec2(0.,hy+.026))/1.15;float sw=cos(f*3.1416);float lit=smoothstep(-.012,.012,b.x*sign(S.x-X));if(dot(b,b)<.0030){float d=max(abs(b.x)-.0075+.12*b.y,abs(b.y-.003)-.0105);float pk=box(b-vec2(-.0095,.004),vec2(.0040,.0090))-.001;
      for(int k=0;k<2;k++){float g1=k==0?1.:-1.;vec2 kn=vec2(.0010+.0075*sw*g1+.002,-.0155+.003*(1.-abs(sw))),ft=kn+vec2(-.003-.004*sw*g1,-.0095);vec2 v=vec2(.0,-.006);vec2 e=kn-v;float hz=length(b-v-e*clamp(dot(b-v,e)/dot(e,e),0.,1.));e=ft-kn;hz=min(hz,length(b-kn-e*clamp(dot(b-kn,e)/dot(e,e),0.,1.)));d=min(d,hz-.0038);vec2 sh=vec2(.001,.010),hn=vec2(.012+.002*g1,.0045-.006*sw*g1);e=hn-sh;d=min(d,length(b-sh-e*clamp(dot(b-sh,e)/dot(e,e),0.,1.))-.0031);}
      vec3 su=mix(vec3(.20,.21,.25),vec3(1.05,1.02,.97),lit);c=mix(c,su*.72,FILL(pk));c=mix(c,su,FILL(d));float hm=length(b-vec2(.0005,.0195))-.0088;c=mix(c,su,FILL(hm));vec2 vq=b-vec2(.0035,.0195);c=mix(c,mix(vec3(.50,.26,.05),vec3(1.7,1.15,.45),smoothstep(-.004,.006,vq.y+vq.x*.4)),FILL(length(vq*vec2(1.,1.15))-.0060));}}
  return c;}`,
cul: VIEW_KIT + `float sg(vec2 p,vec2 a,vec2 b){vec2 e=b-a;return length(p-a-e*clamp(dot(p-a,e)/dot(e,e),0.,1.));}
/* one family house, one unit across. gl: how far the evening has got */
void home(inout vec3 c,vec2 q,float s,float seed,float gl,float hz){float px=.0015/s,sd=sign(uOrb.x+.001);if(abs(q.x)>.62||q.y<-.03||q.y>.86)return;float fl=h1(seed*3.1)>.5?1.:-1.;q.x*=fl;sd*=fl;
#define M(d) smoothstep(px,-px,d)
  float h=mod(seed*.4,1.);vec3 w=(h<.2?vec3(.90,.70,.38):h<.4?vec3(.30,.52,.64):h<.6?vec3(.86,.44,.32):h<.8?vec3(.42,.60,.42):vec3(.88,.80,.66))*uLit,rf=mix(vec3(.23,.17,.18),vec3(.34,.20,.17),h1(seed*7.))*uLit,tr=vec3(.95,.93,.88)*uLit;w*=.94+.06*smoothstep(.10,.16,abs(fract(q.y*17.)-.5));
  float lamp=smoothstep(.10+.45*h1(seed*5.3),.16+.45*h1(seed*5.3),gl),up=smoothstep(.20+.5*h1(seed*9.1),.26+.5*h1(seed*9.1),gl);vec3 warm=vec3(2.7,1.55,.55),dark=mix(vec3(.10,.15,.20)*uLit+uHor*.18,vec3(.01,.015,.03),gl*.6);
  /* chimney, then the wing with the garage */
  c=mix(c,vec3(.45,.22,.17)*uLit,M(box(q-vec2(.12,.58),vec2(.034,.10))));
  vec3 rs=mix(rf*.80,rf*1.25,step(0.,sd));c=mix(c,rs,M(max(max(abs(q.y-.45)-.085,abs(q.x-.17)-.375+.55*(q.y-.365)),-1.)));
  c=mix(c,w*(.72+.12*sd),M(box(q-vec2(.24,.185),vec2(.27,.185))));c=mix(c,w*.55,M(box(q-vec2(.24,.352),vec2(.27,.016)))*.8);
  vec2 g=q-vec2(.315,.125);c=mix(c,tr*.9,M(box(g,vec2(.150,.130))));c=mix(c,tr*.72*(1.-.25*smoothstep(.40,.48,abs(fract(g.y*16.)-.5))),M(box(g,vec2(.135,.118))));
  /* the gable end */
  float ga=max(abs(q.x+.20)-.235,-q.y);ga=max(ga,q.y-.44-(.235-abs(q.x+.20))*.95);c=mix(c,w*(1.+.10*sd),M(ga));float rl=q.y-.445-(.235-abs(q.x+.20))*.95;c=mix(c,rf*1.1,M(max(abs(rl-.012)-.030,abs(q.x+.20)-.275)));c=mix(c,tr*.85,M(max(abs(rl+.030)-.010,abs(q.x+.20)-.262)));
  /* windows, some with somebody still up; one always has the television on */
  vec2 a=q-vec2(-.20,.475);vec2 b=q-vec2(-.285,.175);float tv=step(.62,h1(seed*2.7));float fk=.62+.38*sin(uT*2.3+seed*9.)*sin(uT*1.13+seed);vec3 tvc=vec3(.30,.70,1.7)*fk;
  c=mix(c,tr,M(box(a,vec2(.062,.075))));c=mix(c,mix(dark,warm,up),M(box(a,vec2(.050,.063))));c=mix(c,tr*(.8-.5*up),M(min(abs(a.x)-.005,abs(a.y)-.005))*M(box(a,vec2(.050,.063))));
  c=mix(c,tr,M(box(b,vec2(.092,.078))));vec3 wn=mix(dark,mix(warm*(.85+.3*smoothstep(-.07,.07,b.y)),tvc,tv),lamp);c=mix(c,wn,M(box(b,vec2(.080,.066))));c=mix(c,tr*(.8-.5*lamp),M(min(abs(abs(b.x)-.030)-.004,9.))*M(box(b,vec2(.080,.066))));
  vec2 d=q-vec2(-.085,.115);c=mix(c,tr*.9,M(box(d,vec2(.055,.118))));c=mix(c,(h1(seed*4.)>.5?vec3(.55,.10,.08):vec3(.08,.25,.30))*uLit,M(box(d-vec2(0.,-.006),vec2(.043,.110))));c+=lamp*vec3(1.6,.9,.32)*exp(-dot(q-vec2(-.085,.27),q-vec2(-.085,.27))*420.)*.8;
  c=mix(c,vec3(.10,.22,.08)*uLit*(.7+.5*smoothstep(-.03,.05,q.y)),M(length((q-vec2(-.33,.02))*vec2(.75,1.))-.062)+0.);c=mix(c,vec3(.12,.26,.09)*uLit,M(length((q-vec2(-.22,.012))*vec2(.8,1.))-.048));}
/* street lamps go out one by one towards us, and later all come back at once */
float power(float i){float u=mod(uT+8.,74.);return 1.-smoothstep(0.,.10,u-34.-i*1.15)*(1.-smoothstep(0.,.25,u-52.))*1.+.0;}
/* a child on a bicycle, about a unit tall */
float bike(vec2 q,float ph,out float cloth){vec2 A=vec2(-.27,.17),B=vec2(.27,.17),S=vec2(-.10,.45),H=vec2(.20,.50),C=vec2(-.02,.17);float r=1e3;r=min(r,abs(length(q-A)-.155)-.017);r=min(r,abs(length(q-B)-.155)-.017);r=min(r,min(sg(q,A,S),min(sg(q,S,C),min(sg(q,C,H),min(sg(q,S+vec2(.02,-.05),H-vec2(0.,.03)),min(sg(q,H,B),sg(q,A,C))))))-.013);r=min(r,sg(q,H,H+vec2(.05,.05))-.014);
  vec2 hip=vec2(-.11,.52),sh=vec2(.02,.80);cloth=sg(q,hip,sh)-.062;for(int k=0;k<2;k++){float a=ph+float(k)*3.1416;vec2 ft=C+.075*vec2(cos(a),-sin(a)),kn=(hip+ft)*.5+vec2(.115,.035);r=min(r,min(sg(q,hip,kn)-.036,sg(q,kn,ft)-.028));}
  cloth=min(cloth,min(sg(q,sh-vec2(0.,.04),vec2(.12,.66))-.027,sg(q,vec2(.12,.66),H+vec2(.04,.05))-.023));r=min(r,length(q-vec2(.055,.945))-.085);r=min(r,max(length((q-vec2(.060,.965))*vec2(.9,1.))-.095,.955-q.y));r=min(r,sg(q,vec2(.12,.965),vec2(.175,.955))-.013);return r;}
/* leaves in broad flat masses: the back of the tree, the middle, the front */
const vec3 LV[15]=vec3[15](vec3(-.62,.64,.13),vec3(-.47,.56,.095),vec3(-.80,.62,.14),vec3(-.95,.44,.12),vec3(-.40,.48,.060),
  vec3(-.66,.55,.105),vec3(-.54,.49,.085),vec3(-.80,.50,.12),vec3(-.93,.55,.12),vec3(-.90,.36,.070),
  vec3(-.76,.435,.080),vec3(-.65,.425,.066),vec3(-.88,.45,.085),vec3(-.555,.430,.046),vec3(-.96,.40,.080));
float canopy(vec2 p,int m){float d=9.;for(int i=0;i<5;i++){vec3 k=LV[m*5+i];vec2 v=p-k.xy;d=min(d,length(v)-k.z-.007*abs(sin(atan(v.y,v.x)*5.+float(i)*2.)));}return d;}
float small(vec2 q,float z){float d=min(length((q-vec2(0.,.44))*vec2(1.,1.15))-.175,min(length(q-vec2(-.115,.39))-.115,length(q-vec2(.125,.40))-.110));d=min(d,min(length(q-vec2(-.055+.02*z,.56))-.115,length(q-vec2(.075,.545))-.090));return d;}
vec3 scene(vec2 p){float t=uT,gl=smoothstep(.0,.32,uNight);vec3 c=p.y>-.03?sky(p,-.55):vec3(0);float u=mod(t+8.,74.);
  /* the thing behind the woods, while the street is dark */
  float go=clamp((u-42.)/11.,0.,1.);vec2 U=vec2(-.56+.16*go*go+.9*pow(smoothstep(.82,1.,go),3.),.02+.33*smoothstep(0.,.6,go)+.5*pow(smoothstep(.85,1.,go),2.));float us=gl*smoothstep(0.,.04,go)*smoothstep(1.,.985,go);
  if(us>.0){vec2 v=p-U;c+=us*(vec3(.95,1.05,.75)*(.42*exp(-dot(v,v)*190.))+vec3(2.6,2.7,2.0)*smoothstep(.016,.010,length(v*vec2(1.,1.7))));for(int k=0;k<3;k++){vec2 w=v-vec2((float(k)-1.)*.022,-.011+.004*abs(float(k)-1.));c+=us*(k==0?vec3(2.4,.4,.2):k==1?vec3(.3,2.,.7):vec3(.3,.7,2.6))*exp(-dot(w,w)*50000.)*(.5+.5*sin(t*6.-float(k)*2.));}}
  c=mix(c,c*.30,flock(p+vec2(0.,.05),5.1,.022)*(1.-uNight));
  /* water tower over the rooftops */
  {vec2 q=p-vec2(.40,.300);if(abs(q.x)<.09&&q.y<.09){float li=smoothstep(-.045,.045,q.x*sign(uOrb.x-.40));vec3 st=mix(vec3(.40,.47,.52),vec3(.86,.88,.86),li)*uLit+uDisc*.10*li;float lg=min(abs(abs(q.x)-.040-.10*(-.03-q.y)*.35)-.0024,min(abs(q.x)-.0036,min(abs(q.y+.11),abs(q.y+.19))-.0014+step(.056,abs(q.x))*9.));float xb=abs(abs(q.x)-.045*abs(fract((q.y+.03)*12.5)*2.-1.))-.0010;c=mix(c,st*.62,FILL(max(min(lg,xb),max(q.y+.030,-.34-q.y))));
      float d=max(abs(q.x)-.056,abs(q.y)-.026);d=min(d,max(length((q-vec2(0.,.026))*vec2(1.,1.8))-.056,.026-q.y));d=min(d,max(length((q+vec2(0.,.026))*vec2(1.,2.))-.056,q.y+.026));c=mix(c,st,FILL(d));c=mix(c,vec3(.80,.20,.14)*uLit*(.7+.4*li),FILL(max(abs(q.y-.004)-.010,abs(q.x)-.056)));c=mix(c,st*.5,FILL(box(q+vec2(0.,.029),vec2(.064,.0022))));c+=vec3(3.,.18,.10)*(gl+.1)*exp(-dot(q-vec2(0.,.060),q-vec2(0.,.060))*26000.)*smoothstep(.2,.7,sin(t*1.5));}}
  /* the woods at the end of town */
  float h=.050+.030*ridge(p.x,1.1,.42)+.020*abs(sin(p.x*31.+sin(p.x*13.)*2.))*(.5+.5*sin(p.x*7.));c=mix(c,mix(vec3(.055,.115,.075)*uLit,uHor,.20)+us*vec3(.20,.24,.12)*exp(-pow((p.x-U.x)*7.,2.))*smoothstep(-.03,.0,p.y-h),FILL(p.y-h));
  /* lawns, road, kerb, driveways; e is depth: a house at this row is e across */
  if(p.y<.0){float e=max(-p.y/.30,.001),x=abs(p.x)/e;vec4 n=N(vec2(p.x/e*.6,.8/e));vec3 gr=mix(vec3(.15,.28,.055),vec3(.24,.37,.075),n.b)*uLit+uDisc*vec3(.35,.28,.05)*.10;gr*=1.-.10*step(.5,fract(p.x/e*2.2+.6/e*0.));vec3 rd=vec3(.23,.235,.26)*uLit*(.88+.24*N(vec2(p.x/e*2.,2./e)).b);float w=.0022/e;
    gr=mix(gr,vec3(.55,.53,.50)*uLit,smoothstep(w,-w,abs(x-.70)-.055));c=mix(gr,vec3(.60,.59,.57)*uLit,smoothstep(w,-w,x-.590));c=mix(c,rd,smoothstep(w,-w,x-.560));}
  vec3 pool=vec3(0);
  /* the sun comes in low across the lawns: everything standing lays its shadow over the road */
  if(p.y<0.&&uNight<.95){float sh=0.,ln=mix(2.1,.55,smoothstep(.0,.42,uOrb.y));for(int j=0;j<4;j++){float z=float(j),e=j==0?.105:j==1?.155:j==2?.235:.370;for(int k=0;k<2;k++){float sd=k==0?-1.:1.;if(mod(z+float(k),2.)<1.){float X=sd*e*1.03,dr=-sign(uOrb.x-X+.001);vec2 q=(p-vec2(X,-e*.30))/e;q.x*=dr;q.y+=q.x*.045;float w=.0025/e;float trk=max(abs(q.y)-.010,max(-q.x,q.x-ln*.36));float cr=length((q-vec2(ln*.62,0.))*vec2(1./ln,6.5))-.27-.02*sin(q.x*26./ln);sh=max(sh,smoothstep(w,-w,min(trk,cr)));}}}
    for(int j=0;j<6;j++){float z=float(j),e=.085*pow(1.42,z),sd=mod(z,2.)<1.?1.:-1.,X=sd*e*.66,dr=-sign(uOrb.x-X+.001);vec2 q=(p-vec2(X,-e*.30))/e;q.x*=dr;q.y+=q.x*.045;float w=.002/e;sh=max(sh,smoothstep(w,-w,max(abs(q.y)-.0065,max(-q.x,q.x-ln*1.02))));}
    float own=length((p-vec2(-.60,-.330))*vec2(1.,3.6))-.40-.016*abs(sin(p.x*24.))-.014*abs(sin(p.x*41.+1.));sh=max(sh,FILL(own));c*=1.-sh*vec3(.46,.42,.32)*(1.-uNight)*smoothstep(.0,.3,dot(uDisc,vec3(.6)));}
  /* houses down both sides, far to near, with the lamps between them */
  for(int j=0;j<4;j++){float z=float(j),e=j==0?.105:j==1?.155:j==2?.235:.370;for(int k=0;k<2;k++){float sd=k==0?-1.:1.,X=sd*e*(j==3?1.50:1.42);home(c,(p-vec2(X,-e*.30))/e,e,z*2.+float(k)+3.,gl,0.);
      /* and a tree in every other garden */
      if(mod(z+float(k),2.)<1.){vec2 q=(p-vec2(sd*e*(1.03),-e*.30))/e;if(dot(q-vec2(0.,.5),q-vec2(0.,.5))<.30){float px=.0015/e;q.x+=.010*sin(t*.8+z)*q.y;c=mix(c,vec3(.15,.10,.08)*uLit,smoothstep(px,-px,max(abs(q.x)-.020,abs(q.y-.12)-.14)));float sx=sign(uOrb.x-sd*e*1.03+.001),d=small(q,z),d2=small(q+vec2(.030*sx,.034),z),d3=small(q+vec2(.12*sx,.14),z);vec3 lf=mix(vec3(.055,.15,.060),vec3(.10,.23,.075),smoothstep(-px,px,d3))*uLit;lf=mix(lf,vec3(.27,.43,.10)*uLit+uDisc*vec3(.5,.45,.10)*.10,smoothstep(-px,px,d2));c=mix(c,lf,smoothstep(px,-px,d));}}}
    }
  for(int j=0;j<6;j++){float z=float(j),e=.085*pow(1.42,z),sd=mod(z,2.)<1.?1.:-1.;vec2 q=(p-vec2(sd*e*.66,-e*.30))/e;q.x*=-sd;float px=.0015/e,on=power(z)*smoothstep(.10+.05*z,.16+.05*z,gl);
    float d=min(max(abs(q.x)-.013,abs(q.y-.50)-.50),sg(q,vec2(0.,.99),vec2(.15,1.035))-.010);c=mix(c,vec3(.13,.14,.15)*uLit,smoothstep(px,-px,d));vec2 hd=q-vec2(.185,1.030);c=mix(c,vec3(.20,.21,.22)*uLit,smoothstep(px,-px,max(length(hd*vec2(1.,1.6))-.055,-hd.y-.006)));
    c+=on*vec3(3.2,2.1,.85)*smoothstep(px,-px,max(length((hd+vec2(0.,.004))*vec2(1.,2.))-.044,hd.y+.004));c+=on*vec3(1.4,.85,.32)*(.20*exp(-dot(hd,hd)*60.)+.10*smoothstep(.0,-.9,hd.y)*0.);
    if(p.y<0.){vec2 g=vec2((p.x-sd*e*.475)/e,(p.y+e*.30)/e*3.2);pool+=on*vec3(1.5,.95,.38)*exp(-dot(g,g)*2.6);}}
  if(p.y<0.)c*=1.+pool*4.5*gl;
  /* three of them, racing the dark home */
  float gx=mod(t*.062+.15,2.7)-1.35;if(abs(p.x-gx)<.22&&p.y>-.25&&p.y<-.08){for(int k=0;k<3;k++){float z=float(k),s=.082-.006*z;vec2 q=(p-vec2(gx-.088*(z-1.)+.012*sin(t*.35+z*2.),-.205+.014*z+.0010*sin(t*7.+z)))/s;float cl;c*=1.-.35*smoothstep(1.,.3,length((q-vec2(0.,.0))*vec2(1.7,9.)));float ph=-t*5.2+z*2.,d=bike(q,ph,cl),px=.0015/s;c=mix(c,vec3(.055,.045,.060)*uLit+.002,smoothstep(px,-px,d));c=mix(c,(k==0?vec3(.80,.14,.10):k==1?vec3(.92,.66,.12):vec3(.12,.42,.55))*uLit*(1.+.3*gl)+.004,smoothstep(px,-px,cl));
      vec2 l=q-vec2(.29,.46);c+=gl*vec3(2.6,2.3,1.6)*(exp(-dot(l,l)*500.)+.30*smoothstep(.24*l.x+.02,.0,abs(l.y+.22*l.x))*step(0.,l.x)*exp(-l.x*3.6));if(k==1){vec2 b=q-vec2(.33,.56);c=mix(c,vec3(.55,.40,.24)*uLit+gl*vec3(.7,.5,.2)*0.,smoothstep(px,-px,box(b,vec2(.080,.050))));c=mix(c,vec3(.88,.86,.82)*uLit+gl*vec3(1.1,.75,.30)*(.6+.4*sin(t*1.3)),smoothstep(px,-px,max(length((b-vec2(0.,.045))*vec2(1.,1.1))-.070,-b.y+.035)));}}}
  /* our own tree, and the tyre somebody hung in it */
  {vec2 q=p-vec2(-.80,.0);if(p.x<-.28&&p.y>-.30){float sw=.006*sin(t*.6);vec3 bk=mix(vec3(.10,.065,.055),vec3(.22,.15,.11),smoothstep(-.05,.05,q.x*sign(uOrb.x+.7)))*uLit;float tr=abs(q.x+.02-.03*sin(p.y*5.))-.044+.03*p.y-.05*smoothstep(-.12,-.30,p.y);tr=min(tr,sg(p,vec2(-.80,.22),vec2(-.53,.375))-.013+.03*(p.x+.80)*.6);c=mix(c,bk,FILL(tr));
      vec2 pv=vec2(-.575,.350);float an=.10*sin(t*1.15);vec2 v=rot(an)*(p-pv);c=mix(c,vec3(.45,.36,.24)*uLit,FILL(max(abs(v.x)-.0014,abs(v.y+.150)-.150)));float ty=abs(length((v+vec2(0.,.335))*vec2(1.05,1.))-.030)-.0115;c=mix(c,vec3(.060,.058,.065)*uLit+.10*uLit*smoothstep(.004,.0,abs(ty+.006)),FILL(ty));
      vec2 u=p-vec2(sw*1.5,0.),L=vec2(sign(uOrb.x+.7)*.018,.022);for(int m=0;m<3;m++){float d=canopy(u,m);if(d<.002){float mm=float(m);vec3 lf=mix(vec3(.040,.115,.055),vec3(.105,.235,.070),mm*.5)*uLit;lf=mix(lf,mix(vec3(.10,.22,.07),vec3(.29,.45,.10),mm*.5)*uLit+uDisc*vec3(.5,.45,.10)*.08*mm,smoothstep(-.0014,.0014,canopy(u+L,m)));c=mix(c,lf,FILL(d));}}}}
  return c;}`
});
Object.assign(REACT, {
  palms: [2, 34, 1.5, .16, .010, '3.,.5,1.6', '.5,2.2,2.8'],
  crag: [2, 30, 1.2, -.10, .009, '3.,1.1,.2', '3.,2.,.7'],
  rails: [0, 22, .8, .55, .009, '.95,.98,1.', '.6,.9,1.'],
  moon: [0, 26, 1.1, .05, .008, '.75,.74,.72', '.55,.55,.56'],
  cul: [2, 22, 1., -.02, .008, '1.6,2.2,.4', '2.2,1.7,.5']
});
