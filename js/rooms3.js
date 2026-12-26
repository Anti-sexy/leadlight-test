/* More places, made for the windows that remember films, games, songs and songs about games. See rooms.js for the contract. */
/* What these places share, all of it painted once: relief is modelled as a height, and its slope is taken by looking either side */
const HALLS = `
float hSm(float a,float b,float k){float h=clamp(.5+.5*(a-b)/k,0.,1.);return mix(b,a,h)+k*h*(1.-h);}
/* a rounded limb from a to b, thick ra to rb: how high it stands off the wall, below 0 outside */
float hCap(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 e=b-a;float k=clamp(dot(p-a,e)/dot(e,e),0.,1.),r=mix(ra,rb,k),l=length(p-a-e*k)/r;return l<1.?r*sqrt(1.-l*l):(1.-l)*r*1.6;}
`;
Object.assign(ROOM_ART, {
  /* THE DRAGON'S HALL. What looks like carving round the window is asleep, on everything it owns. Notes run up its body like fire under the scales; stroke it and the scales lift, wake it and it looks at you */
  dragonhall: { name: 'Dragon’s hall', night: .06, reverb: [3.6, 2200, .95], sound: ['stone', 'stone'], frameW: .05, lamps: [['eggs', 3], ['brazier', 3]], side: { shape: 'gothic', h: 1.25, gap: .92 }, skip: '(i)==0.&&(sd)>0.',
    common: KIT + STONE + HALLS + `
const float DB=.135;
/* where the head lies: 1 out on the gold beside the window if the screen is wide; 0 along the top; 2 under a tall window that fills a phone; 3 a smaller one beside a tall window on a tablet */
float drg_as(){return uRes.x/uRes.y*(uPix>0.?1.:.8358);}
/* the shorter the screen, the less there is above the window: the head shrinks to fit */
float drg_sm(){return clamp((drg_as()-.505)/.075,0.,1.);}
int drg_m(){float as=drg_as();return as>1.2?1:uP.z<=uHalf*2.4?0:as>.68?3:2;}
float drg_k(){int m=drg_m();return m==1?.96:m==0?mix(.98,.62,drg_sm()):m==2?.72:.68;}
vec2 drg_mid(){int m=drg_m();return m==1?vec2(uHalf+FRAME+.86,.625):m==0?vec2(-.14,uP.y+FRAME+mix(.52,.215,drg_sm())):m==2?vec2(.44,.238):vec2(uHalf+FRAME+.44,.47);}
/* into the head's own measure: it is about 1 long and looks left */
vec2 drg_in(vec2 w){vec2 v=w-drg_mid();return rot(drg_m()==0?.06:drg_m()==2?.03:.10)*vec2(drg_m()==0?v.x:-v.x,v.y)/drg_k();}
/* where along the dragon a point is: 0 the tip of its tail, 1 where the neck begins */
float drg_s(vec2 w){float t=kRunW(w),f=t/(2.*kLap)+.5;int m=drg_m();return m==1||m==3?fract(.84-f)/.93:m==0?fract(.45-f)/.90:fract(.93-f)/.86;}
/* two slopes of gold with a hollow between them; the biggest is wherever the head has been laid down */
float drg_heap(float x){int m=drg_m();float a=abs(x+.06),nz=N(vec2(x*.16,.3)).b,b=.030+.40*smoothstep(.15,uHalf+.20,a)*(.65+.7*nz)-.16*smoothstep(uHalf+.5,uHalf+2.2,a)+.05*N(vec2(x*.9,.7)).b;if(m==1||m==3)b=max(b,(m==1?.10:.02)+.27*exp(-pow((x-drg_mid().x)*1.25,2.))+.04*nz);if(m==2)b=min(b,.05+.23*smoothstep(.25,.95,x<0.?-x:max(x-.55,0.)*2.));return b;}`,
    wall: `
vec3 n_;float id_;vec4 x=N(w*.33),y=N2(w*.7),z=N(w*1.1);float d=kWin(w)-FRAME;int M_=drg_m();bool land=M_==1||M_==3;float K_=drg_k();
/* the hall: great blocks, blue with cold, black above where the smoke goes */
vec2 wc=w+vec2(.05*sin(w.y*1.3),.055*sin(w.y*5.3+1.)+.05*sin(w.y*2.1));s.al=stone(wc,vec2(.70,.335),1.1,n_,id_)*mix(vec3(.15,.185,.235),vec3(.27,.275,.285),x.b*.8+id_*.3);s.n=n_;s.gloss=.14;s.al*=1.-.45*smoothstep(.45,.75,x.a);
{float ck=smoothstep(.007,.0015,abs(N(w*.27+x.rg*.06).b-.52))*smoothstep(.45,.7,x.b);s.al*=1.-.6*ck;}
/* the banners */
{float c,hw=.225,T,B,q;bool on_=false;
#if WIDE==1
 {float u=abs(w.x)-uHalf-FRAME-.05,i=floor(u/uSd.w+.5);if(i>=1.&&!(M_==1&&w.x>0.&&i<2.)){c=sign(w.x)*(uHalf+FRAME+.05+i*uSd.w);T=3.05;B=1.12;q=i*2.+(w.x<0.?1.:0.);on_=true;}if(M_==1&&w.x>0.&&u<uSd.w*1.1){c=uHalf+FRAME+.86;T=3.30;B=1.36;q=7.;on_=true;}}
#endif
 if(M_!=1&&w.y>uP.y+.9){float i=floor(w.x/.62+.5);c=i*.62;T=uP.y+2.62+.0*i;q=i+4.;B=uP.y+1.36-.16*abs(mod(i,2.))+.05*i*sign(i)*0.;on_=true;}
 if(on_){float X=w.x-c,v=(T-w.y)/(T-B),fold=sin(X*30.+sin(w.y*2.1+q)*1.3+v*1.5),slope=cos(X*30.+sin(w.y*2.1+q)*1.3+v*1.5);float cut=B+.20*(1.-abs(X)/hw)*step(0.,1.)-.0;
  /* rod and rings */
  if(abs(X)<hw+.055){float ro=abs(w.y-T);if(ro<.014){s.al=vec3(.085,.080,.080);s.n=normalize(vec3(0.,(w.y-T)*60.,.8));s.gloss=.9;}if(abs(abs(X)-hw-.040)<.022&&length(vec2(abs(X)-hw-.040,w.y-T))<.022){s.al=vec3(.62,.42,.15);s.n=normalize(vec3((abs(X)-hw-.04)*sign(X)*36.,(w.y-T)*36.,1.));s.gloss=1.4;}}
  float edge=max(abs(X)-hw,max(w.y-T-.012,cut-w.y));
  if(edge>0.&&edge<.09&&w.y<T)s.al*=mix(.42,1.,smoothstep(.0,.075,kBox(vec2(X-.02,w.y-(T+B)*.5+.02),vec2(hw,(T-B)*.5))));
  if(edge<0.){vec3 A=uPal[int(mod(q,3.))*2+1>5?5:int(mod(q,3.))*2],C=vec3(.74,.52,.20);A*=A;{float mx=max(A.r,max(A.g,A.b)),mn=min(A.r,min(A.g,A.b));A=mix(vec3(.60,.05,.045),A,smoothstep(.45,.75,(mx-mn)/max(mx,.05)));}A=A/max(max(A.r,max(A.g,A.b)),.12)*.30;vec4 wv=N2(w*3.4);
   vec3 cl=A*(.75+.5*x.b);vec2 e=vec2(X,w.y-mix(T,B,.44));float D=9.,k=mod(q,5.);
   if(k<1.){/* a tower */D=kBox(e,vec2(.060,.125));for(int j=-1;j<=1;j++)D=min(D,kBox(e-vec2(float(j)*.045,.145),vec2(.016,.025)));D=min(D,kBox(e+vec2(0.,.135),vec2(.085,.016)));D=max(D,-kBox(e+vec2(0.,.075),vec2(.020,.045)));D=max(D,-kBox(e-vec2(0.,.055),vec2(.008,.026)));}
   else if(k<2.){/* a moon holding a star */D=max(length(e)-.120,-(length(e-vec2(.042,.030))-.095));float a=atan(e.x-.050,e.y-.036),l=length(e-vec2(.050,.036));D=min(D,l-.040*(.62+.38*cos(a*5.)));}
   else if(k<3.){/* a sword, point down, between two wings */D=max(abs(e.x)-.013*clamp((e.y+.20)*14.,0.,1.),max(-e.y-.20,e.y-.10));D=min(D,kBox(e-vec2(0.,.100),vec2(.062,.011)));D=min(D,kBox(e-vec2(0.,.135),vec2(.009,.032)));D=min(D,length(e-vec2(0.,.180))-.019);for(int j=0;j<4;j++){float fj=float(j);vec2 h=vec2(abs(e.x)-.03,e.y-.050+fj*.036);h=rot(-.35-.10*fj)*h;D=min(D,kEll(h-vec2(.055-.008*fj,0.),vec2(.062-.009*fj,.012)));}}
   else if(k<4.){/* a crowned heart tree */D=kBox(e+vec2(0.,.095),vec2(.013,.070));for(int j=0;j<9;j++){float a=float(j)*.698;vec2 h=e-vec2(0.,.045)-vec2(sin(a),cos(a))*.078;D=min(D,length(h)-.032);}D=min(D,length(e-vec2(0.,.045))-.040);for(int j=0;j<3;j++)D=min(D,kSeg(vec2(abs(e.x),e.y),vec2(0.,-.150),vec2(.035+.03*float(j),-.175))-.007);}
   else{/* three fish chasing */for(int j=0;j<3;j++){float a=float(j)*2.0944;vec2 h=rot(a)*e-vec2(0.,.085);h.y+=h.x*h.x*5.;D=min(D,kEll(h,vec2(.062,.024)));vec2 t2=h-vec2(.078,0.);D=min(D,max(abs(t2.y)-.004-.9*max(t2.x+.022,0.),abs(t2.x)-.022));}}
   float bd=min(hw-abs(X),min(T-w.y,(w.y-cut)*.72));cl=mix(cl,C*(.75+.5*x.b),kIn(D,.003));if(D>0.&&D<.007)cl*=.45;if(abs(bd-.030)<.006||bd<.011)cl=C*(.7+.5*x.a);
   s.al=cl*(.68+.36*fold)*(.80+.35*wv.a)*mix(.55,1.,smoothstep(0.,.10,T-w.y));s.n=normalize(vec3(slope*.62,.0,1.));s.gloss=.10;}}}
/* the dragon */
float reach=.36;bool near_=d<reach||length(drg_in(w))<1.3;
if(near_&&d>-.02){
 float H[3];float kind=0.,S=0.,seam=1.,cell=0.;vec2 P0;{float a=land?2.52:M_==0?.46:-2.72;vec2 dr=vec2(sin(a),cos(a)),c=vec2(0.,uP.y-uP.z*.5);float l=2.2;for(int i=0;i<12;i++)l+=(DB+FRAME-kWin(c+dr*l))*.9;P0=c+dr*l;}
 for(int e=0;e<3;e++){vec2 u=w+(e==1?vec2(.0028,0.):e==2?vec2(0.,.0028):vec2(0.));float h=0.,kd=0.,se=1.,ce=0.;float dd=kWin(u)-FRAME,sv=drg_s(u),t=kRunW(u);
  /* body */
  if(sv<1.02){float R=.020+.100*pow(smoothstep(0.,.50,sv),.75)+.034*max(0.,1.-abs(sv-.020)/.020);float c0=DB-.012+.012*sin(sv*21.),v=(dd-c0)/R;
   if(abs(v)<1.){float a=asin(clamp(v,-1.,1.))/1.5708;h=R*sqrt(1.-v*v)*.95;kd=1.;
    if(a<-.42){/* belly plates, on the side that lies against the window */float f=fract(t/.052);h+=.010*f-.006*smoothstep(.10,.0,f);se=smoothstep(.0,.16,f)*smoothstep(-.42,-.47,a);kd=2.;ce=floor(t/.052);}
    else{vec2 p=vec2(t/.066,(a+.42)/1.42*5.);float hit=0.;for(int k=0;k<3;k++){float r=floor(p.x)-1.+float(k),of=mod(r,2.)*.5,cy=floor(p.y-of)+.5+of;vec2 q=vec2(p.x-r,p.y-cy);float hwd=q.x<.35?.52:.52*sqrt(max(0.,1.-(q.x-.35)*(q.x-.35)));if(q.x>1.35)continue;float ed=hwd-abs(q.y);if(ed>0.){h+=(.0135*q.x+.007*(1.-4.*q.y*q.y)-.006)*min(1.,R*9.);se=smoothstep(.0,.11,min(ed,(1.35-q.x)*.9));se*=1.;ce=hi(vec2(r,cy*2.+9.));hit=1.;break;}}}
   }
   /* the crest down its back */
   float cs=.118,tt=t/cs,f=fract(tt)-.5,ch=R*.95*(.75+.25*sin(floor(tt)*2.4)),q=(dd-c0-R*.80)/max(ch,.001);if(q>0.&&q<1.){float wd=.50*(1.-q)*(1.+.3*q)-abs(f-.42*q*q);if(wd>0.){float hh=.050*min(wd*3.,1.)*(1.-.4*q)+.01;if(hh>h){h=hh;kd=3.;se=1.;ce=q;}}}}
  /* neck and head */
  vec2 p=drg_in(u);if(length(p)<1.5){vec2 n0=drg_in(P0),nm=land?vec2(.62,-.20):M_==0?vec2(.52,-.10):vec2(.50,.02);float sc=K_;float nk=max(hCap(p,n0,nm,.125/K_,.165),hCap(p,nm,vec2(.24,.0),.165,.155));
   if(nk>0.&&nk*sc>h-.02){vec2 ax=normalize(vec2(.24,.0)-n0),q=p-vec2(.24,0.);float al_=dot(q,-ax),ac=dot(q,vec2(-ax.y,ax.x));vec2 g=vec2(al_/.078,ac/.062);h=max(h,nk*sc);kd=1.;se=0.;sv=1.;for(int k=0;k<3;k++){float r=floor(g.x)-1.+float(k),of=mod(r,2.)*.5,cy=floor(g.y-of)+.5+of;vec2 q2=vec2(g.x-r,g.y-cy);float hwd=q2.x<.35?.52:.52*sqrt(max(0.,1.-(q2.x-.35)*(q2.x-.35)));if(q2.x>1.35)continue;float ed=hwd-abs(q2.y);if(ed>0.){h+=.0135*q2.x+.007*(1.-4.*q2.y*q2.y)-.006;se=smoothstep(0.,.11,min(ed,(1.35-q2.x)*.9));ce=hi(vec2(r,cy*2.+77.));break;}}}
   float hd=hSm(hCap(p,vec2(.08,.055),vec2(.22,.03),.165,.165),hCap(p,vec2(-.40,-.020),vec2(.06,.030),.088,.150),.05);
   hd=hSm(hd,hCap(p,vec2(-.47,.008),vec2(-.43,.018),.066,.075),.03);hd=hSm(hd,hCap(p,vec2(-.455,.062),vec2(-.40,.060),.030,.026),.025);
   hd=hSm(hd,hCap(p,vec2(-.37,.070),vec2(-.13,.115),.026,.040),.03);
   float jw=hSm(hCap(p,vec2(-.41,-.118),vec2(.08,-.110),.042,.080),hCap(p,vec2(.10,-.070),vec2(.19,-.030),.120,.130),.05);
   /* the lips meet in a long, rather pleased line */
   float ml=-.072-.018*sin((p.x+.50)*9.)+.075*smoothstep(-.02,.13,p.x),mm=p.y-ml;float hf=p.x<.13?(mm>0.?max(hd,jw-.05):max(jw,hd-.05)):hSm(hd,jw,.04);
   if(p.x<.13&&p.x>-.52)hf-=.030*exp(-mm*mm*9000.);
   hf=max(hf,hCap(p,vec2(-.105,.150),vec2(.10,.178),.030,.052)+.115);if(hCap(p,vec2(-.105,.150),vec2(.10,.178),.030,.052)<0.)hf=min(hf,9.);
   vec2 ey=p-vec2(-.035,.092);float er=kEll(rot(.12)*ey,vec2(.060,.040));bool eye=er<0.&&p.y<.150;
   if(hf>0.){kd=4.;h=hf*sc+.045;ce=0.;se=1.;/* small scales, larger towards the cheek */vec2 g=rot(.5)*p*mix(30.,17.,smoothstep(-.3,.25,p.x));vec2 gi=floor(g);float f1=9.,f2=9.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 o=gi+vec2(a,b);float l=length(g-o-.5-(h2(o)-.5)*.6);if(l<f1){f2=f1;f1=l;ce=h1(o);}else f2=min(f2,l);}se=smoothstep(.0,.20,f2-f1);h+=.0065*se*smoothstep(-.55,-.2,p.x+.2*abs(mm))+.002*se;
    float no=length((p-vec2(-.452,.066))*vec2(1.,1.5));if(no<.020){h-=.030*smoothstep(.020,.012,no);kd=6.;}
    if(eye){h=.150*sc+.03*sqrt(max(0.,-er/.04));kd=7.;}else if(er<.014&&p.y<.16){h+=.010*sin((er/.014)*3.14159);se=1.;}}
   /* horns, a frill of spikes behind the jaw, teeth that show */
   float hn=max(max(hCap(p,vec2(.20,.165),vec2(.40,.262),.058,.048),hCap(p,vec2(.40,.262),vec2(.60,.300),.048,.034)),hCap(p,vec2(.60,.300),vec2(.82,.262),.034,.006));float hb=max(hCap(p,vec2(.24,.075),vec2(.42,.130),.042,.030),hCap(p,vec2(.42,.130),vec2(.58,.112),.030,.005));float fr=max(max(hCap(p,vec2(.25,-.015),vec2(.43,-.020),.034,.005),hCap(p,vec2(.24,-.085),vec2(.40,-.135),.032,.005)),max(hCap(p,vec2(.17,-.150),vec2(.30,-.235),.028,.005),hCap(p,vec2(-.33,-.140),vec2(-.30,-.215),.022,.004)));
   float al_=dot(p,normalize(vec2(1.,.25)));hn=max(max(hn,hb),fr);if(hn>0.){float hh=(hn+.10)*sc+.004*sin(al_*150.)*step(.02,hn);if(hh>h||hn>.0&&kd<3.5){h=hh;kd=5.;se=1.;ce=al_;}}
   if(hf>0.&&p.x<.02&&p.x>-.46&&mm<.004&&mm>-.036){float f=abs(fract(p.x/.060)-.5);if(f<.26*(1.+mm/.036)){h+=.012;kd=8.;}}
  }
  H[e]=h;if(e==0){kind=kd;S=sv;seam=se;cell=ce;}}
 if(kind>0.){float ho=H[0];vec2 g=vec2(H[0]-H[1],H[0]-H[2])/.0028;g=clamp(g,-2.6,2.6);s.n=normalize(vec3(g*.85+(y.ba-.5)*.16,1.));s.gloss=.95;s.mask=0.;s.id=0.;
  float worn=smoothstep(.40,.75,z.b);vec3 deep=vec3(.030,.120,.105),mid_=vec3(.100,.330,.250),br=vec3(.86,.58,.20);
  if(kind==1.||kind==4.){vec3 c=mix(deep,mid_,cell*.75+.35*z.b);c=mix(c,vec3(.34,.26,.08),.55*smoothstep(.75,1.,cell));s.al=mix(c*.18,c*(.85+.4*seam),seam);s.al=mix(s.al,br*.75,smoothstep(.45,.9,seam)*smoothstep(.8,.35,seam)*0.+(1.-smoothstep(.55,.85,seam))*smoothstep(.12,.45,seam)*.62*(.4+.6*worn));s.mask=1.-seam;}
  if(kind==2.){s.al=vec3(.56,.40,.19)*(.55+.6*z.b)*mix(.22,1.,seam);s.mask=(1.-seam)*.9;}
  if(kind==3.){s.al=mix(vec3(.080,.21,.165),vec3(.74,.57,.30),smoothstep(.1,.9,cell))*(.75+.5*z.b);}
  if(kind==5.){s.al=mix(vec3(.36,.26,.14),vec3(.80,.68,.46),smoothstep(.15,.75,cell))*(.7+.5*z.b);s.gloss=.8;}
  if(kind==6.)s.al=vec3(.012,.010,.010);if(kind==8.)s.al=vec3(.66,.58,.42);if(kind==7.){s.al=vec3(.045,.12,.095);s.gloss=1.3;}
  bool hd=kind>=4.;s.id=hd?.62:.03+.55*clamp(S,0.,1.);if(kind==6.)s.mask=1.;if(kind==7.||kind==8.||kind==5.||kind==3.)s.mask=0.;
  s.al*=mix(.55,1.,smoothstep(.0,.05,ho));
 }else{/* its shadow on the stones */float sh=smoothstep(.34,.20,d)*step(drg_s(w),1.)*smoothstep(.0,.3,drg_s(w));s.al*=1.-.50*sh;vec2 p=drg_in(w+vec2(-.01,.05));float hs=max(hCap(p,vec2(-.40,-.05),vec2(.2,.0),.12,.2),hCap(p,vec2(.2,.165),vec2(.6,.30),.07,.05));s.al*=mix(1.,.45,smoothstep(-.12,.0,hs));}
}
/* what it is asleep on */
{float top=drg_heap(w.x);if(w.y<top+.07){float sh=smoothstep(top+.07,top,w.y);s.al*=1.-.5*sh;}
 /* gold is .70 and over in s.id, the dragon below that: the gaps between coins count as gold, or their edges would be taken for dragon */
 if(w.y<top-.03){s.id=.70;s.mask=0.;}
 for(int k=0;k<5;k++){float fk=float(k),cs=.108-.004*fk;vec2 g=w/cs+vec2(fk*3.37,fk*5.71),gi=floor(g);vec2 id=gi+vec2(fk*41.,7.);float a=hi(id),b=hi(id+vec2(3.,50.)),c=hi(id+vec2(9.,90.));vec2 ct=(gi+.5+(vec2(a,b)-.5)*.5-vec2(fk*3.37,fk*5.71))*cs;if(ct.y>drg_heap(ct.x)-.010-.03*c)continue;
  float r=.044+.009*c,asp=.42+.58*b;vec2 q=rot((a-.5)*2.4)*(w-ct);vec2 e=vec2(q.x,q.y/asp);float l=length(e)/r;/* the coin's own edge shows below it */vec2 e2=vec2(q.x,(q.y+.0045)/asp);if(l>1.){if(length(e2)<r&&q.y<0.){s.al=vec3(.34,.20,.055)*(.5+.5*step(.5,fract(q.x*330.)));s.n=normalize(vec3(q.x*30.,-.4,1.));s.gloss=1.;s.mask=0.;s.id=.70;}else s.al*=mix(.30,1.,smoothstep(1.,1.5,l));continue;}
  bool silver=c>.86;vec3 au=silver?vec3(.62,.63,.62):mix(vec3(.80,.50,.14),vec3(.98,.70,.26),a);float an=atan(e.y,e.x);float em=l>.80?1.:l>.72?.42:.70;float fc=b>.5?cos(an*5.):cos(an*2.+1.)*.8;if(l<.60&&l<.36+.18*fc)em=.95;s.al=au*em*(.40+.45*z.b+.35*b);s.n=normalize(vec3((vec2(a,c)-.5)*1.3+e/r*smoothstep(.75,.95,l)*.7,1.));s.gloss=1.9;s.mask=(.30+.7*a)*smoothstep(1.,.84,l);s.id=.70+.28*b;}
 /* and the better pieces */
 if(abs(w.x-drg_mid().x)>.62||M_==0){float cw=.60,i=floor(w.x/cw),a=hi(vec2(i,303.)),b=hi(vec2(i,302.)),cx=(i+.35+.3*b)*cw,cy=drg_heap(cx)-.045;vec2 q=rot((b-.5)*.9)*(w-vec2(cx,cy))/1.45;vec3 au=vec3(.92,.62,.20)*(.65+.5*z.b);
 if(a<.22){/* a round shield, half buried */vec2 e=q-vec2(0.,.055);float r=length(e)/.135;if(r<1.){float an=atan(e.y,e.x);vec3 A=uPal[int(b*5.99)];A=A*A*.55+.02;float sp=abs(fract(an/6.2832*8.)-.5);s.al=r>.86?au:r<.24?au*1.1:(mod(floor(an/6.2832*8.),2.)<.5?A:vec3(.50,.44,.33)*(.7+.4*z.b));if(r>.86&&length(vec2((fract(an/6.2832*18.)-.5)*.045,(r-.93)*.135))<.006)s.al*=1.5;if(abs(r-.85)<.018||abs(r-.25)<.02)s.al*=.4;s.n=normalize(vec3(e/.135*(r<.24?3.:r>.86?1.2:.45),1.));s.gloss=r>.86||r<.24?1.8:.7;s.mask=0.;s.id=.70;}else if(r<1.3)s.al*=mix(.45,1.,smoothstep(1.,1.3,r));}
 else if(a<.40){/* a goblet */float hh=q.y;float wd=hh<.012?.036:hh<.060?.007+.010*exp(-pow((hh-.036)*110.,2.)):hh<.150?.044*sqrt(clamp((hh-.056)/.05,0.,1.))+.05*(hh-.10)*step(.10,hh):-1.;if(hh>-.004&&abs(q.x)<wd){float u=q.x/wd;s.al=au;s.n=normalize(vec3(u*1.1,.1,sqrt(max(.05,1.-u*u))));s.gloss=1.9;s.mask=0.;s.id=.70;if(abs(hh-.108)<.012){s.al=abs(fract(u*2.2)-.5)<.30?uPal[0]*uPal[0]*.8+.02:au;s.mask=.5;s.id=.9;}if(abs(hh-.146)<.004)s.al*=1.4;}}
 else if(a<.64){/* a crown, tipped over */float u=q.x/.085,tp=.060+.055*pow(abs(cos(u*3.1416*1.25)),2.5);if(abs(u)<1.&&q.y>-.01-.012*(1.-u*u)&&q.y<tp){s.al=au*(.75+.3*abs(u));s.n=normalize(vec3(u*1.1,0.,.8));s.gloss=1.9;s.mask=0.;s.id=.70;if(q.y>.028&&length(vec2((abs(fract(u*1.25+.5)-.5))*.068,q.y-.058))<.011){vec3 g=uPal[2];s.al=g*g+.02;s.gloss=2.-.1;s.mask=.6;s.id=.8;}if(abs(q.y-.010)<.004||abs(q.y-.030)<.0025)s.al*=.45;}float bl=length(vec2(abs(fract(u*1.25+.5)-.5)*.068,q.y-.122))-.0085;if(bl<0.&&abs(u)<1.){s.al=vec3(.85,.80,.70);s.n=normalize(vec3(0.,.4,1.));s.gloss=1.5;}}
 else if(a<.80){/* a cut stone the size of a fist, in the window's own colours */vec2 e=q-vec2(0.,.040);float an=atan(e.x,e.y),sg=6.2832/7.,f=mod(an+sg*.5,sg)-sg*.5,r=length(e)*cos(f)/.050;if(r<1.){vec3 g=uPal[int(b*5.99)];g=g*g*.9+.03;float fa=floor((an+sg*.5)/sg);float sh=.45+.75*h1(vec2(fa,i));if(r<.52)sh=.95;s.al=g*sh;s.n=normalize(vec3(r<.52?vec2(.1,.2):.8*vec2(sin(fa*sg),cos(fa*sg)),1.));s.gloss=1.95;s.mask=.8;s.id=.75+.2*b;if(abs(r-.52)<.03)s.al=g*1.6+.05;}}
 else{/* a sword nobody came back for */vec2 e=rot(-.12)*(w-vec2(cx,cy));float g=.40;if(e.y>-.02&&e.y<g+.16){if(e.y<g&&abs(e.x)<.016){s.al=vec3(.40,.43,.47)*(abs(e.x)<.003?.45:e.x>0.?1.2:.7)*(.7+.5*z.b);s.n=normalize(vec3(sign(e.x)*.5,0.,1.));s.gloss=1.7;s.mask=0.;s.id=.70;}if(kBox(e-vec2(0.,g),vec2(.066,.010))<0.||length(e-vec2(0.,g+.138))<.018){s.al=au;s.n=normalize(vec3(0.,(e.y-g)*50.,1.));s.gloss=1.8;s.mask=0.;s.id=.70;}else if(e.y>g&&e.y<g+.125&&abs(e.x)<.011){s.al=vec3(.22,.05,.035)*(fract((e.y+e.x*.6)*60.)<.5?1.3:.6);s.n=normalize(vec3(e.x*70.,0.,1.));s.gloss=.4;s.mask=0.;s.id=.70;}}}}
}`,
    frame: `vec4 x=N(w*.7),y=N2(w*1.4);bool sd=abs(w.x)>uHalf+FRAME+.01;vec2 o=sd?normalize(p*vec2(1.,-1.)+1e-4):kWinN(w);float t=kRun(p,w);vec3 st=vec3(.255,.265,.275)*(.6+.6*x.b);s.gloss=.25;
/* three plain orders of stone, each set back from the last, and a line of old letters nobody reads */
float c=k*3.,i=floor(c),f=fract(c);s.al=st*(.72+.16*i);if(i==1.){float L=.052,g=floor(t/L);vec2 q=vec2((fract(t/L)-.5)*L,(f-.5)*FRAME*.333);float h=hi(vec2(g,5.)),D=9.;D=min(D,abs(q.x+.010)-.0022);D=max(D,abs(q.y)-.013);vec2 a=vec2(-.010,.013-.012*h),b=vec2(.010,.004-.010*fract(h*7.));D=min(D,kSeg(q,a,b)-.0020);if(h>.35)D=min(D,kSeg(q,b,vec2(-.010,-.006+.010*fract(h*13.)))-.0020);if(h>.72)D=min(D,max(abs(q.x-.010)-.0022,abs(q.y)-.013));if(h<.12)D=length(q)-.004;s.al=mix(s.al,vec3(.80,.53,.18),kIn(D,.0012)*.9);s.gloss=mix(.2,1.2,kIn(D,.0012));s.n=normalize(vec3((y.ba-.5)*.3,1.));}
else{float u=(f-.5)*2.;s.n=normalize(vec3(o*u*1.15+(y.ba-.5)*.35,.8));float ch=smoothstep(.60,.70,N(w*1.9).b);s.al*=1.-.3*ch;}
s.al*=mix(.40,1.,smoothstep(0.,.10,min(f,1.-f)));`,
    floor: `
vec4 x=N(w*.4),y=N2(w*.9);vec2 g=w/vec2(.74,.52);g.x+=mod(floor(g.y),2.)*.5+.2*hi(vec2(floor(g.y),3.));vec2 i=floor(g),f=abs(fract(g)-.5)*vec2(.74,.52);float j=min(.37-f.x,.26-f.y),h=h1(i);s.al=mix(vec3(.085,.095,.112),vec3(.165,.165,.165),h*.6+x.b*.5)*mix(.30,1.,smoothstep(.003,.018,j+(x.a-.5)*.01));s.n=normalize(vec3((y.b-.5)*.30+(h-.5)*.05,1.,(y.a-.5)*.30));s.gloss=mix(.35,.9,smoothstep(.55,.35,x.b));
/* coins that rolled */
for(int k=0;k<4;k++){float fk=float(k),cs=.105+.03*fk;vec2 q=w/cs+fk*4.3,c=floor(q);float a=hi(c+vec2(fk*31.,11.)),b=hi(c+vec2(fk*31.,60.));float hv=exp(-w.y*4.4)*(abs(w.x)>uHalf+.4?.62:.95)*smoothstep(.10,uHalf,abs(w.x))+.007;if(a>hv)continue;vec2 v=(fract(q)-.5-(vec2(b,fract(a*37.))-.5)*.5)*cs;float r=length(v)/.026;if(r<1.){s.al=mix(vec3(.80,.50,.14),vec3(.98,.70,.26),b)*(r>.78?1.:r>.68?.4:.65);s.n=normalize(vec3((b-.5)*.35,1.,(fract(a*91.)-.5)*.35));s.gloss=1.7;s.mask=.4+.6*b;s.id=.70+.28*b;}else s.al*=mix(.5,1.,smoothstep(1.,1.5,r));}`,
    live: `if(onWall){vec2 hp=drg_in(w);bool hn=length(hp)<.95;
 /* it breathes: the whole coil swells a little, and the head rises and settles */
 {float b=sin(uTime*.75)*.5+.5;vec2 c=vec2(0.,uP.y-uP.z*.5);Surf z=grab(q-vec3(hn?vec2(0.,.016*b):normalize(w-c)*.009*b,0.),true);bool A=s.id>.02&&s.id<.66,B=z.id>.02&&z.id<.66;if(A||B)s=z;}
 if(s.id>.02&&s.id<.66){bool hd=s.id>.60;float S=hd?1.05-.25*hp.x:(s.id-.03)/.55,lum=dot(s.al,vec3(.33));
  /* it was only carving until now */
  if(uArr<8.){float t=(uArr-.9)/2.6-S,on=smoothstep(0.,.10,t);vec3 rock=vec3(.150,.165,.185)*(.45+3.*lum);s.al=mix(rock,s.al,on);s.gloss=mix(.1,s.gloss,on);add+=vec3(1.,.42,.10)*(s.mask*1.6+.12)*exp(-pow((t-.06)*13.,2.));}
  /* a note is an ember that runs from its tail to its throat, under the scales */
  add+=s.al*smoothstep(.70,1.,S)*(drg_m()==2?1.:.45)*(vec3(1.,.66,.34)*(.20+.75*(1.-s.n.z))+vec3(.10,.16,.14))*(.60+.25*uDark);
  float g=0.;for(int k=0;k<6;k++)if(uNote[k].y>=0.){float a=uNote[k].y,at=.05+.75*uNote[k].x+a*.42,e=(S-at);g+=uNote[k].z*exp(-a*.75)*smoothstep(-.34,0.,e)*smoothstep(.05,.0,e);}
  /* the cold of the hall along its back, and the gold shining up from underneath */
  {float f=1.-s.n.z;add+=s.al*f*(vec3(.42,.62,.80)*max(s.n.y,0.)*1.7+vec3(1.,.58,.18)*max(.25-s.n.y,0.)*1.9)*(.40+.6*uDark);}
  float tc=kTouch(w,0.,.20),own=.10+.10*uMus.w+.05*sin(uTime*.75);if(hd&&s.mask>.98){add+=vec3(1.,.34,.06)*(.25+.5*uMus.w+1.3*g+.8*uMus.x);}
  else{add+=s.mask*s.mask*vec3(1.,.36,.07)*(own*(.35+.65*S)+g*2.6+tc*1.8+2.4*dot(wave,vec3(.33)));add+=(s.al*vec3(1.7,.50,.12)+vec3(.09,.022,.003))*(g*1.1+tc*.8);}
 }else if(s.id>.69){float hs=(s.id-.70)/.28,g=0.;for(int k=0;k<6;k++)if(uNote[k].y>=0.)g+=smoothstep(.12,.03,abs(hs-uNote[k].x))*uNote[k].z*exp(-uNote[k].y*1.6);add+=s.al*s.mask*(g*.9+uMus.z*.25+2.8*wave+.9*kTouch(w,0.,.14));}
 /* the eye. It opens a crack for a strong note, wide for a hand, and it follows the hand */
 if(hn){vec2 e=rot(.12)*(hp-vec2(-.035,.092));if(abs(e.x)<.07&&abs(e.y)<.06){vec2 mid=drg_mid();float t=max(kTouch(mid,0.,1.0)*1.6,uMus.y*.75*smoothstep(.45,.85,uMus.y));if(uArr<30.)t=max(t,smoothstep(3.7,4.1,uArr)*smoothstep(7.4,6.2,uArr));float bl=smoothstep(.0,.03,abs(fract(uTime*.17)-.5));float op=clamp(t,0.,1.)*bl;vec2 lk=vec2(0.);for(int k=0;k<uTugN;k++)if(uTugA[k].z==0.)lk=mix(lk,clamp((uTug[k].xy-mid)*vec2(drg_m()==0?1.:-1.,1.),-1.,1.),uTugA[k].x);
   float px=.0022,lid=max(abs(e.y+.004)-.036*op*sqrt(max(0.,1.-e.x*e.x/.0030)),abs(e.x)-.055);float m=smoothstep(px,-px,lid)*step(.02,op);if(m>0.){vec2 pu=e-lk*vec2(.014,.008);float r=length(pu)/.040;vec3 ir=mix(vec3(1.5,.95,.16),vec3(1.1,.26,.03),smoothstep(.25,1.,r))*(.72+.4*sin(atan(pu.y,pu.x)*22.)*.35);ir*=smoothstep(.0045,.0075,abs(pu.x)*(1.+0.)+max(0.,abs(pu.y)-.022)*.5);ir*=smoothstep(1.25,.95,r);ir+=vec3(1.6)*smoothstep(.0085,.005,length(e-vec2(-.014,.014)));ir*=mix(.35,1.,smoothstep(.0,.012,-lid));s.al*=1.-m;add=mix(add,ir*(.55+.35*uDark),m);}
   else if(abs(lid)<.004&&abs(e.x)<.05)s.al*=.35;}}
}else if(s.id>.69)add+=s.al*s.mask*(1.5*wave+uMus.z*.15);`,
    play: 'wall',
    /* on a phone, under a tall window, the lights stand aside so that it can be seen asleep */
    stand(p) { const g = glassAt(); if (Render.F.w <= Render.F.h * .68 && g.P > g.half * 2.4) p.x = p.x * .72 - .27; },
    things(x, y, onWall) { if (!onWall) return null; const g = glassAt(), F = .05, as = Render.F.w / Render.F.h, m = as > 1.2 ? 1 : g.P <= g.half * 2.4 ? 0 : as > .68 ? 3 : 2, land = m === 1, sm = Math.max(0, Math.min(1, (as - .505) / .075)), k = [.98 - .36 * sm, .96, .72, .68][m], wide = Render.wideOf === 'dragonhall', mx = [-.14, g.half + F + .86, .44, g.half + F + .44][m], my = [g.top + F + .52 - .305 * sm, .625, .238, .47][m], d = winAt(x, y) - F;
      if (y < (Math.abs(x) > g.half + .35 ? .31 : .20) && !(m === 2 && x > .08 && x < .82)) { const c = .09, i = Math.floor(x / c), j = Math.floor(y / c); return { id: `c${i},${j}`, x: (i + .5) * c, y: (j + .5) * c, w: .075, h: .075, note: .35 + .6 * hash2(i, j + 301), mode: 'pop', sound: 'crystal', stay: .8 }; }
      const hx = (m ? -1 : 1) * (x - mx) / k, hy = (y - my) / k; if (hx > -.52 && hx < .32 && hy > -.2 && hy < .24) return { id: 'head', x: mx, y: my, w: .002, h: .002, note: .08, mode: 'pop', sound: 'stone', stay: 4 };
      if (d > 0 && d < .26) { const t = runAt(x, y), c = .10, i = Math.floor(t / c), j = d > .13 ? 1 : 0; return { id: `s${i},${j}`, x, y, w: Math.max(.04, Math.min(.085, d + .005)), h: Math.max(.04, Math.min(.085, d + .005)), note: ((Math.abs(i) * 3 + j * 2) % 12) / 11, mode: 'pop', sound: 'stone', stay: 1.2 }; }
      const ban = (c, T, B, q) => Math.abs(x - c) < .22 && y < T && y > B ? { id: 'b' + q, x: c, y: (T + B) / 2, w: .27, h: (T - B) / 2 + .03, note: .15 + .12 * (Math.abs(q) % 5), mode: 'sway', sound: 'paper', stay: 1.6 } : null;
      if (!land && y > g.top + .9) { const i = Math.round(x / .62); return ban(i * .62, g.top + 2.62, g.top + 1.30, i + 4); }
      if (!wide) return null; if (land && x > 0) { const b = ban(g.half + F + .86, 3.30, 1.36, 7); if (b) return b; }
      const P = 1.25 * (Render.sideA || .6) + .92, i = Math.round((Math.abs(x) - g.half - F - .05) / P); return i >= 1 && !(land && x > 0 && i < 2) ? ban(Math.sign(x) * (g.half + F + .05 + i * P), 3.05, 1.12, i * 2 + (x < 0 ? 1 : 0)) : null; } },
  /* THE BLANKET FORT. A sheet over a broom handle, fairy lights behind it, and a torch: so the toys' shadows stand up on the cloth, and the shadows are the ones that dance */
  fort: { name: 'Blanket fort', night: .075, reverb: [.35, 3000, .35], sound: ['paper', 'paper'], frameW: .135, lamps: [['torch', 3], ['telly', 2], ['lavalamp', 3], ['fireflies', 4], ['moon', 4]], side: { shape: 'round', h: .8, gap: .5 }, skip: 'true',
    common: KIT + HALLS + `
/* the painter works on a wider sheet than the screen (and has no uPix), hence the two figures */
bool frt_land(){return uRes.x>uRes.y*(uPix>0.?1.2:1.435);}
/* the shorter the screen, the less sheet there is above the window: 0 on a long phone, 1 on a tablet */
float frt_sm(){return frt_land()?0.:clamp((uRes.x/uRes.y*(uPix>0.?1.:.8358)-.505)/.075,0.,1.);}
float frt_pole(){return uP.y+FRAME+mix(.80,.455,frt_sm());}
/* which shadow a spot of the sheet belongs to: its feet, its height, its own number */
vec4 frt_cell(vec2 w){if(frt_land()){float u=abs(w.x)-uHalf-FRAME-.06,i=max(floor(u/1.34),0.);return vec4(sign(w.x)*(uHalf+FRAME+.06+(i+.5)*1.34),w.x>0.&&i<.5?.05:.27,1.24,mod(i*2.+(w.x>0.?0.:1.),6.));}float i=floor(w.x/.66);return vec4((i+.5)*.66,uP.y+FRAME+.045,mix(.56,.32,frt_sm()),mod(i+7.,6.));}
/* the strings of lights: how high each hangs behind the sheet at x */
float frt_wire(float x){float s=1.3,u=(fract(x/s+.5)-.5)*2.;float m=frt_sm();return frt_pole()-mix(.10,.045,m)-mix(.17,.055,m)*(1.-u*u);}
float frt_low(float x){float u=clamp((abs(x)-uHalf-.1)/1.9,0.,1.);return uP.y-uP.z*.16-.34*sin(u*3.1416)+.10*u;}
vec3 frt_dye(float k){int i=int(mod(k*5.99,6.));vec3 c=uPal[i];c*=c;float m=max(c.r,max(c.g,c.b));c=mix(vec3(dot(c,vec3(.33))),c,.94)/max(m,.10);return mix(c,vec3(1.,.70,.42),.16);}
/* the toys, feet at 0 and one tall, facing left */
float frt_min(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float frt_limb(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 e=b-a;float k=clamp(dot(p-a,e)/dot(e,e),0.,1.);return length(p-a-e*k)-mix(ra,rb,k);}
float frt_toy(vec2 p,float k){float d;
 if(k<.5){d=kEll(p-vec2(.06,.335),vec2(.27,.165));d=frt_min(d,frt_limb(p,vec2(-.12,.38),vec2(-.255,.62),.100,.062),.07);d=min(d,frt_limb(p,vec2(-.255,.62),vec2(-.275,.83),.062,.050));d=frt_min(d,kEll(rot(.12)*(p-vec2(-.345,.865)),vec2(.110,.056)),.03);d=frt_min(d,frt_limb(p,vec2(.26,.34),vec2(.44,.20),.095,.045),.06);d=min(d,frt_limb(p,vec2(.44,.20),vec2(.58,.17),.045,.010));for(int i=0;i<4;i++){float x=float(i)*.115-.115;d=frt_min(d,frt_limb(p,vec2(x,.26),vec2(x-.01,.045),.056,.047),.025);}return max(d,-p.y);}
 if(k<1.5){d=kEll(p-vec2(0.,.235),vec2(.185,.225));d=min(d,kEll(p-vec2(0.,.535),vec2(.150,.135)));d=min(d,kEll(rot(.16)*(p-vec2(-.075,.800)),vec2(.046,.185)));d=min(d,frt_limb(p,vec2(.075,.62),vec2(.110,.88),.042,.048));d=min(d,frt_limb(p,vec2(.110,.88),vec2(.215,.80),.048,.038));d=min(d,min(kEll(p-vec2(-.13,.050),vec2(.105,.052)),kEll(p-vec2(.13,.050),vec2(.105,.052))));d=min(d,frt_limb(p,vec2(-.14,.36),vec2(-.255,.27),.052,.046));d=min(d,frt_limb(p,vec2(.14,.36),vec2(.250,.46),.052,.046));return max(d,-p.y);}
 if(k<2.5){d=kBox(p-vec2(0.,.375),vec2(.165,.150))-.018;d=min(d,kBox(p-vec2(0.,.665),vec2(.125,.082))-.018);d=min(d,kBox(p-vec2(0.,.555),vec2(.045,.04)));d=min(d,kSeg(p,vec2(0.,.74),vec2(0.,.90))-.010);d=min(d,length(p-vec2(0.,.925))-.034);d=max(d,-(length(vec2(abs(p.x)-.058,p.y-.675))-.026));for(int i=0;i<2;i++){float s=float(i)*2.-1.;d=min(d,kBox(p-vec2(s*.090,.125),vec2(.036,.095)));d=min(d,kBox(p-vec2(s*.098,.030),vec2(.066,.030)));vec2 a=vec2(s*.195,.46),b=vec2(s*.275,i==0?.33:.60);d=min(d,kSeg(p,a,b)-.026);float up_=i==0?-1.:1.;vec2 cl=p-b-vec2(0.,.045*up_);d=min(d,max(abs(length(cl)-.036)-.013,cl.y*up_-.018));}return max(d,-p.y);}
 if(k<3.5){float y=(p.y-.14)/.84,hw=.150*pow(max(0.,sin(clamp(y*.78+.22,0.,1.)*3.1416)),.62);d=max(abs(p.x)-hw,max(.14-p.y,p.y-.98))*.85;d=max(d,-(length(p-vec2(0.,.62))-.052));vec2 q=vec2(abs(p.x),p.y);d=min(d,max(max(q.x-.27+max(q.y-.10,0.)*.75,.085-q.x),max(-q.y,q.y-.36+q.x*.2)));d=min(d,kBox(p-vec2(0.,.11),vec2(.075,.045)));return max(d,-p.y);}
 if(k<4.5){d=kEll(p-vec2(.055,.360),vec2(.265,.165));d=frt_min(d,frt_limb(p,vec2(.22,.42),vec2(.385,.565),.09,.012),.05);d=frt_min(d,frt_limb(p,vec2(-.115,.42),vec2(-.135,.62),.10,.085),.04);d=min(d,length(p-vec2(-.145,.700))-.128);d=min(d,kEll(rot(-.08)*(p-vec2(-.300,.675)),vec2(.085,.032)));d=max(d,-(length(p-vec2(-.180,.735))-.017));d=min(d,kBox(p-vec2(.04,.165),vec2(.26,.022)));for(int i=0;i<2;i++){float l=length(p-vec2(float(i)*.36-.14,.085));d=min(d,max(l-.085,.026-l));}return max(d,-p.y);}
 d=kEll(p-vec2(.09,.440),vec2(.275,.215));d=frt_min(d,kEll(p-vec2(-.185,.590),vec2(.150,.155)),.05);d=min(d,frt_limb(p,vec2(-.30,.56),vec2(-.41,.46),.060,.046));d=min(d,frt_limb(p,vec2(-.41,.46),vec2(-.50,.56),.046,.036));d=min(d,frt_limb(p,vec2(-.50,.56),vec2(-.485,.72),.036,.028));for(int i=0;i<4;i++){float x=float(i)*.135-.115;d=frt_min(d,frt_limb(p,vec2(x,.32),vec2(x,.055),.062,.058),.02);}d=min(d,frt_limb(p,vec2(.35,.47),vec2(.43,.28),.018,.012));float ear=kEll(rot(-.2)*(p-vec2(-.085,.600)),vec2(.105,.140));d=max(d,-(abs(ear)-.007));return max(d,-p.y);}
/* the pillow in place i of row r: middle and half size */
vec4 frt_pil(float i,float r){float a=hi(vec2(i,r+20.)),b=hi(vec2(i,r+30.));float cx=(i+.5+(a-.5)*.16)*.62+r*.31,up=smoothstep(.1,uHalf+.1,abs(cx)),z=a>.60?1.24:.90;return r<.5?vec4(cx,.165*z+.075*up*(2.-z),.350*z,.195*z):vec4(cx,.085+.015*b,.290+.03*a,.135+.02*b);}
/* the bear sits where he can be seen: beside the window if there is room, under it if not, and then he has to be a smaller bear. z: his size */
vec3 frt_bear(){float a=uRes.x/uRes.y*(uPix>0.?1.:.8358);if(frt_land())return vec3(-max(uHalf-.30,.42)-.62,.02,.52);if(a>.68&&uP.z>uHalf*2.4)return vec3(-uHalf-FRAME-.32,.02,.52);float x=-max(uHalf-.30,.42);return vec3(x,.02,kWin(vec2(x,.46))<FRAME+.03?.30:.52);}
float frt_bz(){vec2 b=vec2(max(uHalf-.22,.50)+(frt_land()?.42:0.),.33);return kWin(b)<FRAME+.03?.88:1.;}
vec2 frt_blok(){return vec2(max(uHalf-.22,.50)+(frt_land()?.42:0.),0.);}`,
    wall: `
float PY=frt_pole();vec4 x=N(w*.33),y=N2(w*2.2);
if(w.y>PY+.022){
 /* the rest of the room, dark, with stars stuck up by somebody standing on a chair */
 s.al=vec3(.040,.055,.115)*(.8+.4*x.b);s.n=vec3(0.,0.,1.);s.id=0.;vec2 g=w/.30,i=floor(g);if(hi(i+vec2(5.,77.))>.45){vec2 v=(fract(g)-.5-(vec2(hi(i),hi(i+9.))-.5)*.5)*.30;v=rot(hi(i+3.)*2.)*v;float a=atan(v.x,v.y),k=6.2832/5.,f=abs(mod(a+k*.5,k)-k*.5),r=.030+.014*hi(i+4.);vec2 q=length(v)*vec2(cos(f),sin(f)),e=r*.45*vec2(cos(k*.5),sin(k*.5))-vec2(r,0.),dd=q-vec2(r,0.);float sd=(e.x*dd.y-e.y*dd.x)/length(e);s.al=mix(s.al,vec3(.55,.72,.40),kIn(-sd,.0015));s.mask=kIn(-sd,.002);}
}else{
 /* the sheet: washed cotton, hanging from its pegs, pulled a little where the window is tied in */
 float H[3];for(int e=0;e<3;e++){vec2 u=w+(e==1?vec2(.004,0.):e==2?vec2(0.,.004):vec2(0.));float h=.016*sin(u.x*8.3+sin(u.y*1.1)*1.1+.6)+.010*sin(u.x*15.7-u.y*1.3+2.)*(.5+.5*sin(u.x*2.1));
  for(int j=0;j<2;j++){float px=(floor(u.x/.65)+float(j))*.65;vec2 v=u-vec2(px,PY);float r=length(v),a=atan(v.x,-v.y);h+=.020*sin(a*9.+px*4.)*exp(-r*2.1)*smoothstep(0.,.16,r);}
  float dd=kWin(u)-FRAME;h+=.0075*sin(kRunW(u)*46.)*exp(-dd*11.);h+=.012*(N(u*.21+3.).b);H[e]=h;}
 vec2 g=vec2(H[0]-H[1],H[0]-H[2])/.004;s.n=normalize(vec3(g*1.25+(y.ba-.5)*.05,1.));
 vec3 c=vec3(.56,.47,.365)*(.90+.18*x.b);
 /* a printed stripe, very faded */
 float st=abs(fract(w.x/.31+.02*sin(w.y*3.))-.5)*.31;c=mix(c,vec3(.40,.44,.47),(kIn(st-.020,.002)*.55+kIn(abs(st-.032)-.0026,.0012)*.6));c*=.95+.06*y.a;
 s.al=c*(.86+4.2*(H[0]-.012));s.gloss=.04;s.id=.5;
 /* the hem, turned over and stitched */
 if(PY-w.y<.075){float q=PY-w.y;s.al*=q>.060&&q<.064&&fract(w.x*52.)<.62?.55:1.;if(q<.03)s.al*=mix(.75,1.,q/.03);}
 /* the shadow is painted once, soft at the edges; it is the shadow that moves, see live */
 {vec4 C=frt_cell(w);vec2 p=(w-C.xy)/C.z;if(C.x>0.)p.x=-p.x;if(abs(p.x)<.70&&p.y>-.05&&p.y<1.1){float D=frt_toy(p,C.w)*C.z;s.mask=smoothstep(.013,-.009,D);}}
 /* pegs */
 {float px=floor(w.x/.65+.5)*.65;vec2 v=rot((hi(vec2(px*10.,4.))-.5)*.25)*(w-vec2(px,PY-.015));float b=kBox(v,vec2(.0135,.052));if(b<0.){s.al=vec3(.62,.42,.22)*(.8+.4*N(v*vec2(9.,2.)).b);if(abs(v.x)<.0016&&v.y<.02)s.al*=.3;if(abs(v.y-.006)<.005)s.al=vec3(.55);s.n=normalize(vec3(v.x*40.,0.,1.));s.id=0.;s.mask=0.;s.gloss=.3;}else if(b<.012)s.al*=mix(.6,1.,b/.012);}
}
/* the broom handle */
{float q=(w.y-PY-.018)/.020;if(abs(q)<1.){s.al=vec3(.44,.255,.12)*(.7+.6*N(vec2(w.x*.4,w.y*7.)).b);s.n=normalize(vec3(0.,q*1.3,.7));s.gloss=.5;s.id=0.;s.mask=0.;}}
/* pillows, plump, two deep */
for(int r=0;r<2;r++){float fr=float(r);for(int k=-1;k<=1;k++){float i=floor((w.x-fr*.31)/.62)+float(k);vec4 P=frt_pil(i,fr);if(fr>.5&&(hi(vec2(i,71.))<.52||abs(P.x)<.30)||frt_land()&&abs(P.x-uHalf-FRAME-.80)<.33)continue;float tl=(hi(vec2(i,fr+50.))-.5)*(P.z>.40?.55:.30);vec2 v=rot(tl)*(w-P.xy),q=v/P.zw,aq=abs(q);
  /* corners drawn out, sides drawn in */
  vec2 z=vec2(aq.x/(1.-.085*(1.-aq.y*aq.y)),aq.y/(1.-.10*(1.-aq.x*aq.x)));float e=pow(pow(z.x,5.)+pow(z.y,5.),.2);if(e>1.){s.al*=mix(.42,1.,smoothstep(1.,1.22,e));s.mask*=smoothstep(1.,1.2,e);continue;}
  float h=sqrt(max(0.,1.-e*e));vec3 A=frt_dye(hi(vec2(i,fr+60.)))*.62,cr=vec3(.74,.64,.49),c;float t=mod(i*2.+fr+10.,5.);
  if(t<.5)c=A;else if(t<1.5)c=mix(cr,A,kIn(abs(fract(v.x/.085)-.5)*.085-.021,.001));else if(t<2.5){vec2 g=v/.078;g.x+=mod(floor(g.y),2.)*.5;c=mix(A,cr,kIn(length((fract(g)-.5)*.078)-.0165,.001));}else if(t<3.5){vec2 g=step(.5,fract(v/.070));c=mix(cr,A,(g.x+g.y)*.5);}else{vec2 g=rot(.785)*v/.10,f=abs(fract(g)-.5);c=A*1.05;c=mix(c,cr,kIn(abs(max(f.x,f.y)*.10-.045)-.0022,.001)*.9);}
  s.al=c*(.62+.45*h+.12*(N(v*.9+i).b-.5))*(.93+.12*y.a);vec2 nn=q*vec2(.8,1.)*pow(e,2.5)*1.15;float cs=sin(atan(aq.y-1.05,aq.x-1.05)*16.)*exp(-length(aq-1.)*3.2);nn+=cs*.28*sign(q);s.n=normalize(vec3(nn+(N(v*1.3+i*.3).rg-.5)*.55,1.));s.gloss=.05;s.id=0.;s.mask=0.;
  if(e>.945){float tw=fract((abs(q.x)>abs(q.y)?v.y:v.x)*85.);s.al=(t<1.5&&t>.5?A*1.2:cr*1.05)*(.65+.5*tw);s.n=normalize(vec3(sign(q)*step(.8,aq)*.6,1.));}
  if(t<.5){float b=length(v)/.019;if(b<1.){s.al=cr*(b>.8?.7:1.);s.n=normalize(vec3(v*30.,1.));s.gloss=.6;if(length(abs(v)-.0045)<.0026)s.al*=.3;}else if(b<2.6)s.al*=mix(.62,1.,(b-1.)/1.6);}}}
/* a bear who has seen everything */
{vec3 b0=frt_bear();vec2 p0=(w-b0.xy)/b0.z;if(abs(p0.x)<.5&&p0.y<1.05&&p0.y>-.05){float H[3];float kd=0.;for(int e=0;e<3;e++){vec2 p=p0+(e==1?vec2(.007,0.):e==2?vec2(0.,.007):vec2(0.));vec2 m=vec2(abs(p.x),p.y);
  float hd=hCap(p,vec2(-.035,.685),vec2(.035,.685),.205,.205),er=hCap(m,vec2(.165,.855),vec2(.170,.86),.080,.080),bd=hCap(p,vec2(0.,.22),vec2(0.,.40),.225,.170),ar=hCap(m,vec2(.165,.435),vec2(.300,.235),.075,.078),lg=hCap(m,vec2(.130,.105),vec2(.265,.095),.100,.108),mz=hCap(p,vec2(-.022,.625),vec2(.022,.625),.082,.082);
  float h=max(bd,0.),k=0.;if(bd>0.)k=1.;if(ar>0.){h=max(h,ar+.05);k=1.;}if(er>0.){h=max(h,er);k=length(m-vec2(.172,.862))<.045?2.:1.;}if(hd>0.){h=max(h,hd+.05);k=1.;}if(mz>0.){h=max(h,mz+.105);if(mz+.105>=h)k=2.;}if(lg>0.){h=max(h,lg+.11);k=length((m-vec2(.268,.095))*vec2(1.,.9))<.074?3.:1.;}
  H[e]=k>0.?h+.02:min(0.,max(max(max(hd,er),max(bd,ar)),lg));if(e==0)kd=k;}
  if(kd>0.){vec2 g=clamp(vec2(H[0]-H[1],H[0]-H[2])/.007,-1.9,1.9);vec4 f=N2(w*3.6),f2=N(w*3.1);s.al=(kd>1.5?vec3(.62,.46,.28):vec3(.44,.255,.120))*(.70+.40*f.a+.25*f2.b);s.n=normalize(vec3(g*.95+(f.ba-.5)*.75,1.));s.gloss=.05;s.id=0.;s.mask=0.;vec2 m=vec2(abs(p0.x),p0.y);
   if(kd==3.)s.al*=1.-.35*kIn(abs(length((m-vec2(.268,.095))*vec2(1.,.9))-.062)-.003,.002)*step(.4,fract(atan(m.y-.095,m.x-.268)*4.));
   float sx=p0.x<0.?-1.:1.;if(length(m-vec2(.082,.715))<.024){s.al=vec3(.018,.012,.010);s.n=normalize(vec3((p0-vec2(sx*.082,.715))*32.,1.));s.gloss=1.8;if(length(p0-vec2(sx*.082-.007,.723))<.0055)s.al=vec3(.85);}
   vec2 no=p0-vec2(0.,.655);if(kEll(no,vec2(.036,.024))<0.){s.al=vec3(.035,.022,.020);s.gloss=.9;s.n=normalize(vec3(no*22.,1.));}
   else if(kd==2.&&p0.y<.66){float ml=min(kSeg(p0,vec2(0.,.632),vec2(0.,.606)),abs(length(vec2(m.x-.026,p0.y-.609))-.026)+step(.609,p0.y)*.1)-.0035;if(ml<.001)s.al*=.18;}
   if(abs(p0.x)<.0028&&p0.y>.14&&p0.y<.44)s.al*=.5;
   /* its bow, cut from the same cloth as the window */
   vec2 bw=vec2(m.x,p0.y-.472);float bo=max(bw.x-.125,abs(bw.y)-.020-.34*bw.x+.9*max(bw.x-.09,0.));if(length(bw)<.026){s.al=frt_dye(.2)*.55;s.n=normalize(vec3(p0.x*18.,bw.y*18.,1.));}else if(bo<0.){s.al=frt_dye(.2)*.5*(.75+.5*smoothstep(0.,.1,bw.x))*(abs(bw.y)<.004?.6:1.);s.n=normalize(vec3(-sx*.3,bw.y*9.,1.));}else if(bo<.010)s.al*=.6;
  }else s.al*=mix(.45,1.,smoothstep(.0,.09,-H[0]));}}
/* three wooden blocks */
{vec2 b0=frt_blok(),wb=b0+(w-b0)/frt_bz();for(int k=0;k<3;k++){float S=.082;vec2 c=b0+(k==0?vec2(-.093,S):k==1?vec2(.082,S):vec2(-.014,S*3.)),v=rot(k==2?.13:0.)*(wb-c);float e=max(abs(v.x),abs(v.y));if(e>S){s.al*=mix(.5,1.,smoothstep(0.,.03,kBox(v,vec2(S))));continue;}s.al=vec3(.60,.42,.235)*(.72+.5*N(vec2(v.x*.6+float(k),v.y*4.)).b);s.id=0.;s.mask=0.;s.gloss=.35;s.n=vec3(0.,0.,1.);float r=S-e;if(r<.010){s.n=normalize(vec3(abs(v.x)>abs(v.y)?vec2(sign(v.x),0.):vec2(0.,sign(v.y)),.8));s.al*=1.1;}
  vec3 pt=frt_dye(.12+.33*float(k))*.52;if(r>.016&&r<.021)s.al=pt;float D;if(k==0){float a=atan(v.x,v.y),kk=6.2832/5.,f=abs(mod(a+kk*.5,kk)-kk*.5);vec2 q=length(v)*vec2(cos(f),sin(f)),A=vec2(.046,0.),ee=.021*vec2(cos(kk*.5),sin(kk*.5))-A,dd=q-A;D=-(ee.x*dd.y-ee.y*dd.x)/length(ee);}else if(k==1)D=max(length(v)-.042,-(length(v-vec2(.020,.012))-.034));else{vec2 q=vec2(abs(v.x),v.y);D=min(length(q-vec2(.0205,.0165))-.0235,max((q.x-q.y-.0445)*.72,q.y-.018));}
  if(D<0.){s.al=pt;s.n=normalize(vec3(0.,.12,1.));}else if(D<.002)s.al*=.5;}}
`,
    frame: `/* patchwork, quilted by hand, in the window's own colours */
float t=kRun(p,w),c=kCell(.185),i=floor(t/c),u=(fract(t/c)-.5)*c,r=(k-.5)*FRAME;vec2 o=kWinN(w),tg=vec2(o.y,-o.x);vec4 x=N(w*.9),y=N2(w*2.4);float h=hi(vec2(i,7.)),W=FRAME*.5;vec3 A=frt_dye(fract(h*3.+i*.17))*.72,cr=vec3(.80,.69,.52),col=A;
float m=mod(i,4.);if(m>=.5&&m<1.5){vec2 g=vec2(u,r)/.030;g.x+=mod(floor(g.y),2.)*.5;col=mix(cr,A,kIn(length((fract(g)-.5)*.030)-.0070,.0008));}else if(m>=1.5&&m<2.5)col=mix(cr,A,kIn(abs(fract((u+r)/.032)-.5)*.032-.0075,.0008));else if(m>=2.5){vec2 g=step(.5,fract(vec2(u,r)/.034+.25));col=mix(cr,A,(g.x+g.y)*.5);}
float e=min(c*.5-abs(u),W-abs(r)),puff=smoothstep(0.,.030,e);bool side_=c*.5-abs(u)<W-abs(r);s.al=col*(.60+.45*puff)*(.92+.14*y.a);vec2 nn=side_?tg*sign(u):o*sign(r);s.n=normalize(vec3(nn*(1.-puff)+(x.rg-.5)*.7,1.));s.gloss=.04;
if(e<.0022)s.al*=.42;if(abs(e-.0105)<.0011){float q=side_?r:u;s.al=fract(q/.0125)<.58?vec3(.78,.72,.60):s.al*.72;}
if(k>.93||k<.05){s.al=frt_dye(.55)*.34*(.8+.3*y.a);s.n=normalize(vec3(o*(k>.5?1.:-1.)*.8,1.));}`,
    floor: `
vec4 x=N(w*.42);float b=floor(w.x/.17),f=abs(fract(w.x/.17)-.5)*.17;vec4 g=N(vec2(w.x*1.4+b*.37,w.y*.16+b*.23));s.al=mix(vec3(.115,.060,.032),vec3(.27,.155,.080),g.b*.8+.3*h1(vec2(b,2.)))*mix(.35,1.,smoothstep(.0015,.006,.085-f));float ej=abs(fract(w.y/1.1+h1(vec2(b,5.)))-.5)*1.1;s.al*=mix(1.,.4,smoothstep(.004,.001,.55-ej));s.n=normalize(vec3((g.r-.5)*.08,1.,0.));s.gloss=.55;
/* a rag rug, plaited round and round from old clothes */
vec2 c=(w-vec2(0.,1.36))/vec2(1.,.78);float r=length(c),a=atan(c.y,c.x),RW=.074,R=1.18;if(r<R){float i=floor(r/RW),fr=fract(r/RW)-.5,sd=fr>0.?0.:.5;vec3 A=mod(i,3.)<.5?vec3(.50,.42,.31):frt_dye(fract(i*.29+.1))*.36;float n=max(6.,floor(6.2832*(i+.5)*RW/.060)),t=a/6.2832*n+sd,q=(fract(t)-.5)*2.,v=abs(fr)*2.,hgt=(1.-q*q)*(1.-pow(abs(v-.5)*2.,2.)*.6);
 s.al=A*(.72+.5*hi(vec2(i*7.+floor(t),sd*2.+1.)))*(.35+.80*hgt)*(.85+.25*N2(w*3.).a);s.gloss=0.;s.n=normalize(vec3(cos(a)*fr*.8,1.,sin(a)*fr*.8));s.mask=.3;s.id=i/20.;}
else if(r<R+.05)s.al*=mix(.45,1.,(r-R)/.05);`,
    live: `if(onWall){float PY=frt_pole(),nt=.52+.48*uDark;bool land=frt_land();
 /* the sheet is hauled up over the handle, and falls slack */
 float up=1.;bool dk=false;if(uArr<9.){float t=clamp((uArr-.7)/1.9,0.,1.);up=t*t*(3.-2.*t);}
 if(up<.999&&(s.id>.4||w.y>PY-.08)){float L=mix(.30,PY,up),bl=(1.-up)*.10*sin(w.x*5.+uArr*7.);if(w.y>L+bl&&w.y<PY+.04){s.al=vec3(.040,.055,.115);s.n=vec3(0.,0.,1.);s.mask=0.;s.id=0.;dk=w.y<PY;}else if(s.id>.4){float to_=min(PY-L-bl,PY-w.y-.002);Surf z=grab(q+vec3(0.,to_,0.),true);if(z.id>.4||w.y+to_>PY-.09)s=z;s.mask=0.;}}
 if(s.id>.4){
  /* it stirs, as anything does with somebody breathing behind it */
  float br=sin(w.x*3.1+uTime*.55)*sin(w.y*2.3-uTime*.40);s.n=normalize(s.n+vec3(.10*br,0.,0.));
  /* the shadows: up on their toes for a note, and down again */
  vec4 C=frt_cell(w);float hop=0.;for(int k=0;k<6;k++)if(uNote[k].y>=0.){float a=uNote[k].y/.46;if(a<1.&&floor(uNote[k].w*2.99)==mod(C.w,3.))hop=max(hop,sin(a*3.1416)*uNote[k].z);}
  for(int i=0;i<uTugN;i++)if(uTugA[i].z==0.&&length(uTug[i].xy-C.xy-vec2(0.,C.z*.45))<.05){float a=uTugA[i].y;hop=max(hop,abs(sin(a*6.8))*exp(-a*.8)*1.3);}
  float rise=uArr<9.?smoothstep(3.1+C.w*.22,3.8+C.w*.22,uArr):1.;vec2 v=w-C.xy;float st=1.+.10*hop+.025*sin(uTime*1.1+C.w*2.)+.05*uMus.x;v.y=(v.y-.13*C.z*hop)/(st*max(rise,.02));v.x=v.x*sqrt(st)-.050*v.y*sin(uTime*.7+C.w*1.9)-.05*C.z*sin(uTime*.23+C.w);
  float sh=v.y>-.03&&v.y<C.z*1.08&&abs(v.x)<C.z*.56?grab(vec3(C.xy+v+vec2(uP.x,0.),0.),true).mask*rise:0.;
  /* light from the other side of the cloth */
  vec2 tc=land?vec2(abs(w.x)-uHalf-FRAME-.78,(w.y-.42)*.66):vec2(w.x*.8,w.y-uP.y-.40);float on=uArr<9.?smoothstep(2.7,2.78,uArr)*(1.-.7*step(2.86,uArr)*step(uArr,2.96)):1.,to=on*(exp(-dot(tc,tc)*(land?1.7:1.15))*(land?1.9:2.5)+(land?.24:.62))*nt;
  add+=s.al*vec3(1.,.60,.27)*to*(.80+.35*s.n.z+.30*s.n.x)*(1.-.90*sh)*(.95+.18*uMus.w);s.al*=1.-.45*sh;
  /* and the fairy lights, each with a note of its own */
  for(int j=0;j<2;j++){if(j==1&&abs(w.x)<uHalf-.40)continue;float sp=.217,i=floor(w.x/sp),bx=(i+.5)*sp,by=j==0?frt_wire(bx):frt_low(bx),wy=j==0?frt_wire(w.x):frt_low(w.x);add*=1.-.35*smoothstep(.007,.002,abs(w.y-wy))*nt;vec2 e=w-vec2(bx,by+.012);float l=length(e*vec2(1.,.85));if(l<.22){float h=hi(vec2(i,40.+float(j))),g=0.;for(int k=0;k<6;k++)if(uNote[k].y>=0.)g+=smoothstep(.12,.03,abs(h-uNote[k].x))*uNote[k].z*exp(-uNote[k].y*1.5);g+=kTouch(vec2(bx,by),0.,.12)*1.3;float o=uArr<9.?smoothstep(0.,.12,uArr-3.5-abs(i)*.09-float(j)*.4):1.;add+=frt_dye(h)*o*(1.-.8*sh)*(smoothstep(.038,.016,l)*.85+exp(-l*l*330.)*.60)*(nt*.95+g*1.6)*(1.-smoothstep(.085,.1085,abs(e.x)))*(1.-smoothstep(.17,.22,l));}}
  add+=s.al*wave*1.4;
 }else if(w.y>PY){add+=s.mask*vec3(.28,.52,.22)*(.10+.75*uDark+uMus.z*.8);}
 else if(!dk)add+=s.al*(wave*1.4+vec3(1.,.60,.28)*.20*nt);
}else if(s.mask>.2){float i=s.id*20.,g=0.;for(int k=0;k<6;k++)if(uNote[k].y>=0.)g+=exp(-pow((i-uNote[k].y*9.)*.9,2.))*uNote[k].z*exp(-uNote[k].y*.9);add+=s.al*(g*.55+wave*1.5+.5*kTouch(w,1.,.16));}`,
    play: 'wall floor',
    things(x, y, onWall) { const g = glassAt(), F = .135; if (!onWall) { const cy = (y - 1.36) / .78, r = Math.hypot(x, cy); if (r > 1.18) return null; const i = Math.floor(r / .074), a = Math.floor(Math.atan2(cy, x) / .5); return { id: `r${i},${a}`, x, y, w: .11, h: .10, note: 1 - i / 16, mode: 'pop', sound: 'paper', stay: .8 }; }
      /* how tall a thing may swell before it would take the patchwork with it */
      const under = (x, y, w, h) => { while (h > .04 && [-.5, 0, .5].some(e => winAt(x + e * w, y + h * (e ? .8 : 1)) < F + .004)) h -= .01; return h; };
      const land = Render.F.w > Render.F.h * 1.2, as = Render.F.w / Render.F.h, sm = land ? 0 : Math.max(0, Math.min(1, (as - .505) / .075)), PY = g.top + F + .80 - .345 * sm, side = !land && as > .68 && g.P > g.half * 2.4, bx = side ? -g.half - F - .32 : -Math.max(g.half - .30, .42) - (land ? .62 : 0), bs = land || side || winAt(bx, .46) >= F + .03 ? 1 : .577, kx = Math.max(g.half - .22, .50) + (land ? .42 : 0);
      const z = winAt(kx, .33) < F + .03 ? .88 : 1; for (const [k, cx, cy] of [[2, kx - .014 * z, .246 * z], [0, kx - .093 * z, .082 * z], [1, kx + .082 * z, .082 * z]]) if (Math.abs(x - cx) < .085 * z && Math.abs(y - cy) < .085 * z) return { id: 'k' + k, x: cx, y: cy, w: .088 * z, h: k === 2 ? under(cx, cy, .088 * z, .088 * z) : .088 * z, note: [.3, .5, .8][k], mode: k === 2 ? 'pop' : 'press', sound: 'wood', stay: 1.2 };
      if (Math.abs(x - bx) < .20 * bs && y < .50 * bs) return { id: 'bear', x: bx, y: .02 + .25 * bs, w: .30 * bs, h: under(bx, .02 + .25 * bs, .3 * bs, .34 * bs), note: .12, mode: 'pop', sound: 'paper', stay: 1 };
      for (const r of [1, 0]) for (const k of [0, -1, 1]) { const i = Math.floor((x - r * .31) / .62) + k, a = hash2(i, r + 20), b = hash2(i, r + 30), cx = (i + .5 + (a - .5) * .16) * .62 + r * .31, t = Math.max(0, Math.min(1, (Math.abs(cx) - .1) / g.half)), z = a > .6 ? 1.24 : .9, P = r ? [cx, .085 + .015 * b, .29 + .03 * a, .135 + .02 * b] : [cx, .165 * z + .075 * t * t * (3 - 2 * t) * (2 - z), .35 * z, .195 * z]; if (r && (hash2(i, 71) < .52 || Math.abs(cx) < .3) || land && Math.abs(cx - g.half - F - .8) < .33) continue; if (Math.abs(x - P[0]) < P[2] * .9 && Math.abs(y - P[1]) < P[3] * .9) return { id: `p${r},${i}`, x: P[0], y: P[1], w: P[2] * 1.05, h: under(P[0], P[1], P[2], P[3] * 1.1), note: .1 + .5 * hash2(i, r + 60), mode: 'pop', sound: 'paper', stay: 1 }; }
      const sp = .217, i = Math.floor(x / sp), lx = (i + .5) * sp, u = (((lx / 1.3 + .5) % 1 + 1) % 1 - .5) * 2, v = Math.max(0, Math.min(1, (Math.abs(lx) - g.half - .1) / 1.9)), wires = [PY - .10 + .055 * sm - (.17 - .115 * sm) * (1 - u * u), g.top - g.P * .16 - .34 * Math.sin(v * 3.1416) + .10 * v];
      for (let j = 0; j < 2; j++) if (Math.abs(y - wires[j]) < .10 && (!j || Math.abs(x) > g.half)) return { id: `l${j},${i}`, x: lx, y: wires[j], w: .002, h: .002, note: hash2(i, 40 + j), mode: 'pop', sound: 'crystal', stay: 1 };
      const m = land ? 1.34 : .66, C = land ? Math.sign(x) * (g.half + F + .06 + (Math.max(0, Math.floor((Math.abs(x) - g.half - F - .06) / m)) + .5) * m) : (Math.floor(x / m) + .5) * m, by = land ? C > 0 && C < g.half + 1.2 ? .05 : .27 : g.top + F + .045, H = land ? 1.24 : .56 - .24 * sm; if (Math.abs(x - C) < H * .42 && y > by && y < by + H) return { id: 's' + C.toFixed(1), x: C, y: by + H * .45, w: .002, h: .002, note: .2 + .6 * hash2(Math.round(C * 9), 3), mode: 'pop', sound: 'wood', stay: 1.6 };
      return null; } },
  /* THE ARCADE, after closing. The whole wall is push-buttons, thousands of them, and somebody left a game running on it. The notes are the shots */
  arcade: { name: 'Arcade', night: .04, reverb: [1.1, 4800, .55], sound: ['crystal', 'paper'], frameW: .10, lamps: [['neon', 3], ['telly', 3], ['lavalamp', 4], ['milkshake', 4]], side: { shape: 'tall', h: .8, gap: .5 }, skip: 'true',
    common: KIT + `
/* the painter works on a wider sheet than the screen (and has no uPix), hence the two figures */
bool arc_land(){return uRes.x>uRes.y*(uPix>0.?1.2:1.435);}
/* where there is less wall above the window the buttons are smaller, so that whoever lives there still fits */
bool arc_low(){float a=uRes.x/uRes.y*(uPix>0.?1.:.8358);return a>.535&&a<=1.2;}
#define BP (arc_low()?.050:.066)
/* the window's colours, turned up until they would do for a screen; dull ones give way to pink, blue and amber */
vec3 arc_hue(float k){int i=int(mod(k,6.));vec3 c=uPal[i];c*=c;float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b));vec3 alt=i<2?vec3(1.,.10,.42):i<4?vec3(.06,.72,1.):vec3(1.,.62,.08);c=(c-n*.75)/max(m-n*.75,.05);return mix(alt,c,smoothstep(.30,.60,(m-n)/max(m,.05)));}
/* a machine stands either side: x from its middle, y from the floor */
bool arc_cab(vec2 w,out vec2 p){p=vec2(abs(w.x)-uHalf-FRAME-.80,w.y);return WIDE==1&&arc_land()&&abs(p.x)<.40&&p.y<1.90;}
/* who lives on the wall, ten squares by eight: a cat, a fish, a teapot that got up and left, a cloud in a mood, a duck. Their feet move */
const int ARC_ART[40]=int[40](258,390,510,378,510,204,120,132,112,249,447,1023,511,249,112,32,48,120,764,951,509,510,248,136,96,246,511,891,951,1023,0,292,224,416,993,231,255,254,124,40);
bool arc_px(float who,bool step_,float cx,float cy){if(cx<0.||cx>9.||cy<0.||cy>7.)return false;int r=ARC_ART[int(mod(who,5.))*8+int(cy)];if(cy>6.5&&step_)r=r>>1;return ((r>>int(9.-cx))&1)==1;}
/* a five-pointed star, r across, i its waist */
float arc_star(vec2 v,float r,float i){float a=atan(v.x,v.y),k=6.2832/5.,f=abs(mod(a+k*.5,k)-k*.5);vec2 q=length(v)*vec2(cos(f),sin(f))-vec2(r,0.),e=i*vec2(cos(k*.5),sin(k*.5))-vec2(r,0.);return -(e.x*q.y-e.y*q.x)/length(e);}`,
    wall: `
vec4 x=N(w*.4);vec2 p;s.mask=0.;s.id=0.;
if(arc_cab(w,p)){
 /* a machine, square on: painted sides, a lit sign, a screen sunk in black, a stick and buttons, a coin door */
 float X=abs(p.x),y=p.y,R_=w.x>0.?0.:2.;vec3 hue=arc_hue(R_),lam=vec3(.030,.028,.045);s.al=lam*(.8+.5*x.b);s.n=vec3(0.,0.,1.);s.gloss=.55;s.id=.20;
 if(X>.365){s.al=hue*.42;s.n=normalize(vec3(sign(p.x)*(X-.382)*60.,0.,.8));s.gloss=1.1;}
 else if(y>1.60&&y<1.86){vec2 q=vec2(p.x,y-1.73);float e=kBox(q,vec2(.335,.105));if(e<0.){float r=length(q),a=atan(q.y,q.x);s.al=mix(arc_hue(R_),arc_hue(R_+3.),smoothstep(-.09,.09,q.y))*.32;s.al=mix(s.al,vec3(.70,.58,.25),kIn(abs(fract(a/6.2832*16.)-.5)*r*.39-.010-.030*r,.002)*smoothstep(.095,.10,r)*.6);float st=arc_star(q,.082,.036);if(st<.012)s.al=vec3(.03,.02,.06);if(st<0.)s.al=vec3(.80,.69,.32);s.id=.40;s.mask=smoothstep(0.,-.03,e);s.gloss=.9;}else if(e<.012){s.al=vec3(.40,.42,.46);s.n=normalize(vec3(0.,q.y*4.,1.));s.gloss=1.6;}}
 else if(y>.96&&y<1.56){vec2 q=vec2(p.x,y-1.265);float in_=kBox(q,vec2(.235,.195))-.03;if(in_<0.){s.al=vec3(.010,.012,.018);s.n=normalize(vec3(q*vec2(1.1,1.3),1.));s.gloss=1.7;s.id=.60;s.mask=smoothstep(0.,-.012,in_);}else if(kBox(q,vec2(.335,.275))<0.){s.al=vec3(.016,.016,.020)*(1.+6.*in_);s.n=normalize(vec3(-normalize(q+1e-4)*.9,1.));s.gloss=.6;}}
 else if(y>.76&&y<.93){vec2 q=vec2(p.x,y-.845);s.al=mix(vec3(.035,.032,.055),hue*.25,kIn(abs(q.y+.062)-.006,.002));s.n=normalize(vec3(0.,.55,.8));s.gloss=.9;vec2 j=q-vec2(-.18,0.);if(length(j*vec2(1.,1.4))<.040){s.al=vec3(.02);s.gloss=1.2;s.n=normalize(vec3(j*18.,1.));}if(abs(j.x)<.0075&&j.y>-.01&&j.y<.055)s.al=vec3(.55)*(1.-abs(j.x)*70.);j.y-=.058;if(length(j)<.026){s.al=vec3(.70,.045,.05);s.n=normalize(vec3(j*36.,1.));s.gloss=1.6;}
  for(int i=0;i<6;i++){float a=float(i/2),b=float(i-2*(i/2));vec2 c=vec2(.03+a*.085,b*.052-.030+.012*sin(a*1.4));float l=length((q-c)*vec2(1.,1.25));if(l<.024){s.al=l<.017?arc_hue(float(i))*.45:vec3(.02);s.n=normalize(vec3((q-c)*24.,1.));s.gloss=1.4;}}}
 else if(y>.14&&y<.60&&X<.20){vec2 q=vec2(p.x,y-.37);float e=kBox(q,vec2(.185,.215));if(e<0.){s.al=vec3(.055,.055,.065)*(.8+.5*x.a);s.gloss=.8;if(e>-.010){s.al=vec3(.30,.31,.34);s.gloss=1.4;}for(int i=0;i<2;i++){vec2 c=q-vec2(float(i)*.16-.08,.075);if(kBox(c,vec2(.040,.055))<0.){s.al=vec3(.03);if(kBox(c-vec2(0.,.012),vec2(.024,.030))<0.){s.al=vec3(.42,.06,.03);s.mask=1.;s.id=.40;if(abs(c.x)<.0025&&abs(c.y-.012)<.018)s.al=vec3(.02);}}if(kBox(c+vec2(0.,.17),vec2(.032,.026))<0.)s.al=vec3(.008);}}}
 if(y<.07){s.al=vec3(.010);s.gloss=.2;}
 s.al*=mix(.45,1.,smoothstep(0.,.03,.40-X))*mix(.5,1.,smoothstep(.0,.02,1.90-y));
}else{
 /* one button after another: a black collar, and a cap you can nearly see into */
 vec2 g=w/BP,i=floor(g),v=(fract(g)-.5)*.066;float r=length(v),h=hi(i),h2_=hi(i+vec2(500.,0.));
 s.al=vec3(.022,.019,.038)*(.75+.6*x.b);s.n=normalize(vec3((N2(w*3.).ba-.5)*.10,1.));s.gloss=.45;s.al*=mix(.45,1.,smoothstep(.029,.034,r));
 if(r<.0295){float k=(r-.0258)/.0037;s.al=vec3(.030,.029,.036);s.n=normalize(vec3(v/max(r,.001)*k*1.2,.7));s.gloss=1.3;}
 if(r<.0235){vec2 e=v/.0235;float q=dot(e,e);vec3 c=mix(vec3(.085,.080,.105),arc_hue(floor(w.x*.55+w.y*.4+N(w*.12).b*5.+20.))*.16,.55);if(h>.985)c=vec3(.20,.17,.10);s.al=c*(.70+.45*q)*(.85+.3*h2_);
  /* the cap is a shallow dish: its lip catches the light */
  s.n=normalize(vec3(q>.74?e*.95:-e*.42,1.));s.gloss=1.45;s.mask=smoothstep(1.,.80,q)*(.62+.38*(1.-q));s.id=.10;s.al+=vec3(.10,.10,.12)*smoothstep(.10,.03,abs(length(e)-.76))*smoothstep(.2,.8,dot(normalize(e+1e-4),vec2(-.6,.8)));}
#if WIDE==1
 if(arc_land())s.al*=mix(.35,1.,smoothstep(0.,.12,kBox(vec2(abs(w.x)-uHalf-FRAME-.80,w.y-.95),vec2(.40,.95))));
#endif
}`,
    frame: `/* cabinet black, chrome edges, and a glass tube bent round the window */
vec4 x=N(w*.8);vec2 o=kWinN(w);float u=(k-.5)*2.;s.al=vec3(.026,.024,.040)*(.8+.5*x.b);s.n=normalize(vec3(o*-u*.35,1.));s.gloss=.8;
if(k>.86||k<.10){float e=k>.5?(k-.93)/.07:(k-.05)/.05;s.al=vec3(.44,.46,.50);s.n=normalize(vec3(o*e*1.2,.7));s.gloss=1.9;}
else{float r=abs(k-.48)*FRAME;if(r<.0085){float e=(k-.48)*FRAME/.0085;s.al=vec3(.50);s.n=normalize(vec3(o*e*1.2,.6));s.gloss=1.6;s.id=.80;s.mask=sqrt(max(0.,1.-e*e));}else s.al*=mix(.4,1.,smoothstep(.0085,.018,r));
 float t=kRun(p,w),c=kCell(.36),q=abs(fract(t/c)-.5)*c;if(q<.0055&&r<.017){s.al=vec3(.34,.35,.38);s.id=0.;s.mask=0.;s.gloss=1.6;}}`,
    floor: `
/* the carpet. Everybody remembers the carpet */
vec4 x=N(w*.5),y=N2(w*3.4);s.al=vec3(.020,.016,.055)*(.7+.6*x.b)*(.75+.5*y.a);s.n=normalize(vec3((y.b-.5)*.5,1.,(y.a-.5)*.5));s.gloss=0.;s.mask=0.;
for(int k=0;k<2;k++){float fk=float(k),C=k==0?.46:.23;vec2 g=w/C+fk*3.5,i=floor(g);float h=hi(i+vec2(fk*60.,3.)),h2_=hi(i+vec2(fk*60.,40.)),h3=hi(i+vec2(fk*60.,90.));if(k==1&&h>.62)continue;vec2 v=rot(h3*6.283)*((fract(g)-.5-(vec2(h2_,h)-.5)*.25)*C);float D=9.;
 if(k==1){D=h<.22?length(v)-.013:h<.42?abs(length(v)-.026)-.0055:max(abs(v.x)-.030,abs(v.y)-.0065);}
 else if(h<.30){D=abs(v.y-.036*sin(v.x*34.))*.62-.0105;D=max(D,abs(v.x)-.135);}
 else if(h<.50){/* a ringed planet */float b=length(v)-.062;vec2 e=rot(.4)*v;float ri=(abs(length(e*vec2(1.,3.4))-.118)-.013)*.6;D=b<.008?(e.y<0.&&ri<.008?max(-ri,.0)*0.+ri:b):ri;}
 else if(h<.70){vec2 q=vec2(abs(v.x),v.y+.022);D=abs(max(q.x*.866+q.y*.5-.060,-q.y-.020))-.0095;}
 else if(h<.86){float t=abs(fract(v.x/.09)-.5)*.09;D=abs(v.y-(t-.0225)*1.3)*.70-.0095;D=max(D,abs(v.x)-.13);}
 else D=arc_star(v,.070,.032);
 float m=kIn(D+(y.b-.5)*.004,.0025);if(m>0.){vec3 c=arc_hue(floor(h2_*5.99));s.al=mix(s.al,c*.50*(.72+.5*y.a),m);s.mask=max(s.mask,m);s.id=.05+.9*h3;}}`,
    live: `if(onWall){vec2 p;float nt=.45+.55*uDark;
 if(s.id>.75){/* the tube strikes, stutters, then holds */float on=uArr<9.?step(2.2,uArr)*(1.-.85*step(.5,fract(uArr*9.))*step(uArr,2.75)):1.;vec3 c=arc_hue(0.);s.al*=1.-.8*on;add+=mix(c,vec3(1.),.50*s.mask*s.mask)*on*(.60+.45*uMus.w+.35*uMus.x)*(.35+.65*s.mask)*(.6+.5*uDark);}
 else if(arc_cab(w,p)){bool R=w.x>0.;float held=0.;for(int i=0;i<uTugN;i++)if(uTugA[i].z==0.&&uTug[i].x*w.x>0.&&abs(uTug[i].y-1.265)<.001&&uTug[i].w<.0105)held=max(held,uTugA[i].x);
  /* one of them was never switched off. The other wakes if you touch it */
  float on=max(R?1.:0.,held)*(uArr<9.?step(3.,uArr):1.);
  if(s.id>.55){vec2 q=vec2(p.x,p.y-1.265)/.0205+.5,c=floor(q),f=abs(fract(q)-.5);float t=uTime*(R?1.:1.3),st=floor(t*2.);vec3 L=vec3(.012,.020,.050);
   /* a creature strolls, jumps for the tune, and the ground slides by */
   float jy=floor(5.*uMus.y+2.*held);vec2 a=c-vec2(-5.,-4.+jy);if(arc_px(R?0.:2.,mod(st,2.)<.5,a.x,7.-a.y))L=arc_hue(R?2.:0.);
   else if(c.y<-4.)L=(c.y>-5.5?arc_hue(1.):arc_hue(4.))*(mod(c.x+floor(t*8.)+c.y*3.,7.)<3.?.55:.28);else if(hi(vec2(c.x+floor(t*2.),c.y))>.985)L=vec3(.75);
   add+=L*s.mask*on*(.55+.45*smoothstep(.5,.36,max(f.x,f.y)))*(.60+.25*uDark);}
  else if(s.id>.35)add+=s.al*s.mask*on*(1.1+.5*uMus.x)*nt;
  else add+=s.al*arc_hue(R?2.:0.)*on*.9*exp(-abs(p.y-1.1)*2.2)*nt;}
 else{
  vec2 c=floor(w/BP);vec3 L=vec3(0.);bool land=arc_land();float R0=arc_low()?ceil((uP.y+FRAME+.015)/BP):ceil((uP.y+FRAME+.05)/BP)+1.,b=floor((c.y-R0)/11.),cy=c.y-R0-b*11.,st=floor(uTime*1.45),dir=mod(b,2.)<.5?1.:-1.,sx=c.x+dir*st,ix=floor(sx/13.),cx=sx-ix*13.-1.,boot=uArr<9.?uArr:99.,bars=0.,hit=0.;bool game=boot>3.2+max(b,0.)*.35+abs(c.x)*.012;
  /* the shots: one for every note, straight up from the floor. What they meet bursts, and thinks better of it */
  for(int k=0;k<6;k++)if(uNote[k].y>=0.){float a=uNote[k].y,cn=floor((uNote[k].w-.5)*(land?80.:36.)),y_=a*34.;if(c.x==cn&&c.y<y_&&c.y>y_-5.)L+=vec3(1.,.95,.80)*(1.-(y_-c.y)/6.);float at=a-(R0+b*11.)/34.,ic=floor((cn+dir*st)/13.);if(at>0.&&at<.75&&ic==ix)hit=max(hit,1.-at/.75);
   /* and the bottom rows are the sound itself */float e=(c.x-(uNote[k].x-.5)*(land?70.:32.))*.36;bars=max(bars,6.8*uNote[k].z*exp(-a*2.1)*exp(-e*e));}
  if((land||uP.z>uHalf*2.4&&b<0.&&uRes.x>uRes.y*.68?b==-1.:b>=0.&&mod(b,2.)<.5)&&game&&hi(vec2(ix,b+60.))>.12){if(hit>0.){float r=length(vec2(cx-4.5,cy-3.5)),s_=(1.-hit)*6.5;if(abs(r-s_)<.8&&hi(c+st)>.35)L+=mix(vec3(1.,.9,.6),arc_hue(b+7.),1.-hit)*hit;}
   else{float who=floor(hi(vec2(ix,b+90.))*4.99);if(arc_px(who,mod(st,2.)<.5,cx,7.-cy))L+=arc_hue(who+1.)*((land?.34:.48)+.25*uMus.y);}}
  float eq=max(bars,1.+1.2*uMus.x*(.5+.5*sin(c.x*.9)));if(c.y<eq&&boot>3.)L+=mix(arc_hue(1.),arc_hue(4.),clamp(c.y/6.,0.,1.))*(c.y>eq-1.?.60:.32);
  /* a press runs outward, square by square */
  for(int i=0;i<uTugN;i++)if(uTugA[i].z==0.){vec2 e=abs(c-floor(uTug[i].xy/BP));float m=e.x+e.y;if(m<9.)L+=arc_hue(floor(uTug[i].x*3.+uTug[i].y*2.+12.))*(m<.5?uTugA[i].x*1.1:step(abs(m-floor(uTugA[i].y*15.)),.5)*max(0.,1.-m/8.)*.8);}
  /* switched on: a wave of every colour, corner to corner, and then dark, and then the game */
  if(boot<3.4){float z=(c.x*.45+c.y)/60.+.5,e=(boot-.7)/1.9*1.5-z;L+=rainbow(z*1.2+.1)*smoothstep(0.,.03,e)*exp(-max(e,0.)*5.5)*.95;}
  float dw=kWin(w)-FRAME,m=s.id>.05&&s.id<.15?s.mask:0.;L=(L+wave*2.6)*nt*mix(.30,1.,smoothstep(.0,.30,dw));s.al*=mix(.55,1.,smoothstep(0.,.35,dw));add+=min(L,vec3(1.1))*(m*.78+.030);
  add+=arc_hue(0.)*exp(-max(dw,0.)*15.)*.030*uDark*(uArr<9.?step(2.7,uArr):1.);
 }
}else if(s.mask>.05){float g=0.;for(int k=0;k<6;k++)if(uNote[k].y>=0.)g+=smoothstep(.16,.04,abs(s.id-uNote[k].w))*uNote[k].z*exp(-uNote[k].y*1.4);add+=s.al*s.mask*((.10+.55*uDark)+g*1.6+wave*3.+1.3*kTouch(w,1.,.22));}`,
    play: 'wall floor',
    things(x, y, onWall) { const g = glassAt(), as = Render.F.w / Render.F.h, P = as > .535 && as <= 1.2 ? .05 : .066, F = .10; if (!onWall) { if (y > 3.4) return null; const c = .23, i = Math.floor(x / c), j = Math.floor(y / c); return { id: `f${i},${j}`, x: (i + .5) * c, y: (j + .5) * c, w: .15, h: .15, note: hash2(i, j + 9), mode: 'pop', sound: 'paper', stay: .7 }; }
      if (Render.F.w > Render.F.h * 1.2 && Render.wideOf === 'arcade') { const s = x < 0 ? -1 : 1, cx = s * (g.half + F + .80), px = s * (x - cx); if (Math.abs(px) < .40 && y < 1.90) { for (let i = 0; i < 6; i++) { const a = i >> 1, b = i & 1, bx = .03 + a * .085, by = .845 + b * .052 - .03 + .012 * Math.sin(a * 1.4); if (Math.hypot(px - bx, y - by) < .032) return { id: `j${s}${i}`, x: cx + s * bx, y: by, w: .024, h: .020, note: .3 + i * .12, mode: 'press', sound: 'crystal', stay: .5 }; } return { id: 'cab' + s, x: cx, y: 1.265, w: .002, h: .002, note: s > 0 ? .7 : .2, mode: 'pop', sound: 'wood', stay: 5 }; } }
      const i = Math.floor(x / P), j = Math.floor(y / P); return { id: `${i},${j}`, x: (i + .5) * P, y: (j + .5) * P, w: P * .47, h: P * .47, note: Math.max(0, Math.min(1, .15 + j * P / 6 + ((i % 8) + 8) % 8 / 14)), mode: 'press', sound: 'crystal', stay: .5 }; } },
});
Object.assign(MOVES, {
  s_throne: ['dragonhall', 'crag', 18.2], s_wall: ['dragonhall', 'crag', 21.5], g_colossus: ['dragonhall', 'crag', 8], bonfire: ['dragonhall', 'crag', 20.5], chest: ['dragonhall', 'crag', 17.5],
  g_ghosts: ['arcade', 'palms', 21.5], g_claw: ['arcade', 'palms', 20.2], g_dino: ['arcade', 'desert', 18.4], g_kart: ['arcade', 'cosmos', 21], m_cube: ['arcade', 'palms', 22], m_breaker: ['arcade', 'city', 20.5], onemorego: ['arcade', 'palms', 22.5], lattice: ['arcade', 'city', 21],
  g_starters: ['fort', 'cul', 20.5], g_handheld: ['fort', 'cul', 21.5], m_cape: ['fort', 'cul', 20.2], m_lava: ['fort', 'cul', 19.4], m_spring: ['fort', 'autumn', 19], s_cow: ['fort', 'cul', 21.3], s_toys: ['fort', 'cul', 20], keyhole: ['fort', 'garden', 20.5]
});
