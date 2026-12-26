/* More places. Each has one idea to be read in a second, something to run a finger along, and its own way of showing the notes. See rooms.js for the contract. */
const PLACE_LIB = `
vec3 pal(int i){vec3 c=uPal[i%6];return c*c;}
float box2(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float seg2(vec2 p,vec2 a,vec2 b){vec2 d=b-a;p-=a;return length(p-d*clamp(dot(p,d)/max(dot(d,d),1e-7),0.,1.));}
float ed(float d,float w){return smoothstep(w,-w,d);}
/* sawn and planed wood. along: the grain runs down y */
vec3 timber(vec2 w,float k,vec3 a,vec3 b,out float g){vec4 x=N(vec2(w.x*2.6+k*3.7,w.y*.22+k*1.3)),y=N(vec2(w.x*9.+k,w.y*.5));float r=.5+.5*sin((w.x*34.+x.b*13.+k*9.)+sin(w.y*1.3+k*5.)*1.2);g=x.b*.55+r*.25+y.b*.35;return mix(a,b,clamp(g,0.,1.));}
/* metal that has been handled: brighter on the edges, dull in the hollows */
vec3 oldgold(vec2 w){vec4 x=N(w*2.3);return mix(vec3(.30,.17,.05),vec3(.85,.56,.20),smoothstep(.25,.75,x.b));}
/* for live(): lay a flat cut-out over what is there, already lit */
void c_mix(inout Surf s,inout vec3 add,float d,float px,vec3 c){float m=smoothstep(px,-px,d);s.al*=1.-m;add=mix(add,c,m);}
`;
/* how high the window reaches, in metres */
const viewTop = () => .46 + Math.min(2.4, 2.9 / (Render.g ? Render.g.A : 1));
/* the clock's wheels: across, up from the top of the window, teeth. The same train is written into its shader */
const CLOCK_WHEELS = [[0.3, 0.66, 35], [-0.334, 0.429, 15], [-0.895, 0.579, 28], [-1.089, 0.047, 14], [0.869, 0.183, 20], [1.206, -0.402, 30], [1.468, -1.38, 45], [2.242, -1.661, 16], [2.78, -1.21, 36], [-1.48, -0.306, 25], [-2.305, -0.606, 40], [1.22, -2.193, 18], [-1.14, -2.5, 24]];
Object.assign(ROOM_ART, {
  /* THE GLASSWORKS. Where the windows come from: racks of sheet glass to the ceiling, in the colours of the one you are looking at. Slide a finger along and each sheet rings */
  glassworks: { name: 'Glassworks', reverb: [1.5, 5200, .7], sound: ['crystal', 'stone'], frameW: .13, lamps: [['votive', 7], ['oillamp', 5], ['candle', 6]],
    common: PLACE_LIB + `
const float RH=.46,PT=.155;
vec3 sheetCol(float h,float k){vec3 c=pal(int(h*5.99));vec3 o=h>.93?vec3(.80,.84,.78):h>.86?vec3(.62,.42,.14):c;return mix(o,vec3(dot(o,vec3(.33))),.10)*(.75+.5*k);}`,
    wall: `
float r=floor(w.y/RH),fy=w.y-r*RH;vec4 x=N(w*.5);float g;
/* the kiln, on a wide wall */
float kx=w.x-uHalf-1.55,kr=length(vec2(kx,max(w.y-.98,0.)*1.05));bool kiln=abs(kx)<.86&&w.y<2.25;
if(kiln){float ar=length(vec2(kx,w.y-.98)),inr=.40;vec2 bs=vec2(.215,.072);float ro=floor(w.y/bs.y),bo=mod(ro,2.)*.5;vec2 u=vec2(kx/bs.x+bo,w.y/bs.y),c=floor(u),f=(abs(fract(u)-.5))*bs;float j=min(bs.x*.5-f.x,bs.y*.5-f.y),h=h1(c);
  bool arch=w.y>.98&&ar<inr+.20&&ar>inr;if(arch){float a=atan(kx,w.y-.98)/.155;vec2 q=vec2(fract(a)-.5,(ar-inr)/.2-.5);j=min((.5-abs(q.x))*.155*ar,(.5-abs(q.y))*.2);h=h1(vec2(floor(a),91.));}
  vec3 bk=mix(vec3(.30,.115,.065),vec3(.50,.24,.13),h)*(.65+.6*x.b);float so=exp(-max(ar-inr,0.)*2.3)*step(.4,w.y);bk=mix(bk,vec3(.035,.026,.022),so*.75);s.al=mix(vec3(.17,.15,.13)*(.7+.5*x.a),bk,smoothstep(.004,.012,j));s.n=normalize(vec3((N2(w*1.4).ba-.5)*.7+(j<.012?vec2(0.):vec2(0.)),1.));
  float mo=w.y>.98?ar-inr:max(abs(kx)-inr,.62-w.y);if(mo<0.){s.al=vec3(.03,.012,.006);s.n=vec3(0.,0.,1.);s.mask=.60;s.id=clamp(-mo/inr,0.,1.);
    /* pots of glass in the heat */
    for(int i=0;i<2;i++){vec2 v=vec2(kx-(float(i)-.5)*.36,w.y-.70);float d=max(abs(v.x)-.125-.03*v.y/.1,abs(v.y-.02)-.09);if(d<0.){s.al=vec3(.10,.035,.02);s.id=.12+.2*step(.075,v.y);}}}
  if(abs(w.y-.60)<.035&&abs(kx)<.52){s.al=vec3(.10,.095,.09)*(.7+.6*x.a);s.n=normalize(vec3(0.,(w.y-.60)*30.,1.));s.mask=0.;}
  if(w.y>2.12||abs(kx)>.80){s.al=vec3(.16,.15,.145)*(.6+.7*x.b);float rv=length(vec2(abs(kx)>.80?abs(kx)-.83:fract(kx/.2)-.5,abs(kx)>.80?fract(w.y/.24)-.5:(w.y-2.185)/.2)*vec2(abs(kx)>.80?1.:.2,abs(kx)>.80?.24:.2));s.n=normalize(vec3(0.,0.,1.));if(rv<.019){s.al*=1.9;s.n=normalize(vec3(0.,.5,1.));}s.gloss=.4;}
}else{
  float up=.052,bx=mod(w.x+.62,1.24)-.62;bool post=abs(abs(bx)-.62)<up*.5;
  if(fy<.034){s.al=timber(w.yx*vec2(1.,1.),r,vec3(.085,.046,.024),vec3(.27,.155,.080),g)*mix(.55,1.35,fy/.034);s.n=normalize(vec3(0.,(fy-.017)*26.,1.));
    float tk=abs(fract(w.x/1.24+.5)-.5)*1.24;vec2 tv=vec2(abs(bx)-.30,fy-.017);if(box2(tv,vec2(.055,.012))<0.&&hi(vec2(floor((w.x+.62)/1.24),r+40.))>.35){s.al=vec3(.70,.62,.46)*(.8+.3*x.b);if(abs(fy-.018)<.0035&&fract(w.x*42.)<.6)s.al*=.35;}}
  else{
    /* the gloom at the back of the bay, then the sheets, each standing in front of the last */
    s.al=vec3(.018,.013,.011);s.n=vec3(0.,0.,1.);float ox=w.x+r*.063;
    for(int k=2;k>=0;k--){float i=floor(ox/PT)-float(k)+1.;vec2 id=vec2(i,r*7.+3.);float h=hi(id),h2_=hi(id+vec2(0.,1.)),h3=hi(id+vec2(0.,2.));if(h2_>.94)continue;float cx=(i+.5)*PT,wd=PT*(.62+.55*h3),ht=.25+.135*h2_,ti=(h3-.5)*.26;vec2 v=vec2(ox-cx,fy-.034);v.x+=v.y*ti;vec2 c=vec2(0.,ht*.5);float d=box2(v-c,vec2(wd,ht*.5));if(d>0.){s.al*=mix(.40,1.,smoothstep(0.,.05,d));continue;}
      vec2 t=v*vec2(1.,1.)+vec2(i*.37,r*.71);vec4 a=N(t*vec2(.9,2.2)),b=N2(t*2.4);vec3 T=sheetCol(h,h2_),T2=sheetCol(fract(h*3.1+.3),h3);float ty=fract(h*17.);vec2 nn=vec2(0.);
      if(ty<.28){T=mix(T,T2,smoothstep(.44,.60,a.b)*.55);nn=(a.rg-.5)*.5;}else if(ty<.5){nn=(b.rg-.5)*1.5;T*=.85+.35*b.r;}else if(ty<.68){float rp=sin(v.y*150.+a.b*9.);nn=vec2(0.,rp*.45);T*=.86+.16*rp;}else if(ty<.84){vec2 q=fract(t*13.)-.5;float bu=smoothstep(.20,.12,length(q-(h2(floor(t*13.))-.5)*.5))*step(.45,h1(floor(t*13.)+i));T*=1.+.55*bu;nn=(q)*bu*2.;}else{T=mix(T,vec3(.85),smoothstep(.40,.65,a.b)*.35);nn=(a.rg-.5)*.3;}
      float lt=.50+.60*(v.y/ht)+.25*a.a,e=-d,rim=smoothstep(.0075,.0035,e);float sl=(v.x*.8+v.y*.55)*7.+h*9.,sh=smoothstep(.16,.10,abs(fract(sl)-.42))*.9+smoothstep(.05,.02,abs(fract(sl)-.70))*.6;vec3 al=T*lt*.70+s.al*(T*1.5+.25)*.55;al+=(T*.55+.10)*sh*smoothstep(0.,.25,v.y/ht)*.55;al=mix(al,mix(T,vec3(.70,1.,.88),.55)*1.25,rim*(v.x<0.||v.y>ht*.5?1.:.40));al*=mix(.55,1.,smoothstep(0.,.05,v.y));
      float st=box2(v-vec2(wd*.45*(h3-.5),ht*.76),vec2(.030,.016));if(h2_>.72&&st<0.){al=vec3(.72,.66,.52)*(abs(v.y-ht*.76)<.004&&fract(v.x*70.)<.7?.4:1.);nn=vec2(0.);}
      s.al=al;s.n=normalize(vec3(nn+vec2(v.x<0.?-1.:1.,1.)*rim*.8,1.));s.gloss=1.15;s.mask=1.;s.id=h;}
    s.al*=mix(.42,1.,smoothstep(0.,.07,RH-fy));}
  if(post){float px_=(abs(bx)-.62)/(up*.5);s.al=timber(w,floor((w.x)/1.24)+7.,vec3(.085,.046,.024),vec3(.25,.14,.072),g)*1.05;s.n=normalize(vec3(px_*.9*sign(bx),0.,1.));s.gloss=.25;s.mask=0.;float pg=length(vec2(abs(bx)-.62,fy-.05));if(pg<.011)s.al*=.45;}
}`,
    frame: `float g;bool sd=abs(p.x)*1.02>abs(p.y)*(uP.x+1.)*1.;vec2 dir=normalize(p+1e-4);float an=atan(p.y,p.x);s.al=timber(vec2(k*.12,an*1.2),3.,vec3(.10,.052,.026),vec3(.34,.19,.095),g)*(.75+.4*k);float bv=smoothstep(.0,.16,k)*smoothstep(1.,.86,k);s.n=normalize(vec3(dir*vec2(1.,-1.)*((k<.16?-1.1:0.)+(k>.86?1.1:0.)),1.));s.al*=mix(.55,1.,bv);
/* copper straps with their rivets, every so often round */
float q=abs(fract(an/1.0472+.5)-.5)*1.0472*length(p)*uP.z;if(q<.040){vec4 x=N(w*3.);s.al=mix(vec3(.62,.25,.10),vec3(.15,.36,.28),smoothstep(.50,.72,x.b)*.8)*(.7+.5*x.a);s.n=normalize(vec3(0.,0.,1.)+vec3((x.rg-.5)*.5,0.));s.gloss=.8;float rv=length(vec2(q,abs(k-.5)*.13-.036));if(rv<.0085){s.al*=1.6;s.n=normalize(vec3(0.,.6,1.));}s.al*=mix(.5,1.,smoothstep(.040,.035,q));}`,
    floor: `vec4 x=N(w*.45);vec2 u=w/.115;float r=floor(u.y);vec2 b=vec2(u.x*.5+mod(r,2.)*.5,u.y),c=floor(b),f=(abs(fract(b)-.5))*vec2(.23,.115);float j=min(.115-f.x,.0575-f.y),h=h1(c);s.al=mix(vec3(.21,.105,.070),vec3(.36,.21,.15),h)*(.6+.6*x.b);s.al=mix(vec3(.10,.085,.075),s.al,smoothstep(.002,.011,j));s.n=normalize(vec3((N2(w*1.3).b-.5)*.35+(x.r-.5)*.2,1.,(N2(w*1.3).a-.5)*.35));s.gloss=.35;
/* cullet: what was dropped, swept toward the wall and never quite picked up */
for(int k=0;k<3;k++){float sc=k==0?.16:k==1?.11:.24;vec2 g=w/sc+float(k)*7.7,ci=floor(g);float q=hi(ci+vec2(float(k)*50.,9.)),de=exp(-w.y*(k==2?1.5:1.0));if(q>de*.62)continue;vec2 v=(fract(g)-.5-(h2(ci+3.)-.5)*.4)*sc;float a=h1(ci+5.)*6.28;v=rot(a)*v;float sz=sc*(.13+.16*h1(ci+8.)),d=max(max(-v.y-sz*.5,v.y*.6+v.x*.9-sz*.55),v.y*.7-v.x*1.1-sz*.6);if(d<0.){float qh=fract(q*37.);vec3 T=sheetCol(qh*.9,.6);s.al=T*(.75+.5*smoothstep(-.012,0.,d))+smoothstep(-.005,0.,d)*.22;s.n=normalize(vec3((qh-.5)*.7,1.,(fract(qh*9.)-.5)*.7));s.gloss=1.3;s.mask=1.;s.id=qh;}else s.al*=mix(.6,1.,smoothstep(0.,.02,d));}`,
    /* a note finds the sheets cut from its own colour, and lights them from behind */
    live: `if(s.mask>.85){float g=0.;for(int i=0;i<6;i++){float a=uNote[i].y;if(a<0.)continue;float d=abs(s.id-uNote[i].x);g+=smoothstep(.055,.02,d)*uNote[i].z*smoothstep(0.,.08,a)*exp(-a*1.15);}add+=s.al*(g*(onWall?1.5:1.1)*(.6+.4*s.n.z)+wave*4.2+.04*uMus.w);}
else if(onWall&&s.mask>.2&&abs(w.x-uHalf-1.55)<.42&&w.y>.6&&w.y<1.42){float f=N(vec2(w.x*.7+sin(uTime*.7)*.02,w.y*.5-uTime*.16)).b,k=.62+.30*sin(uTime*1.3)*sin(uTime*2.1)+.7*uMus.x;add+=mix(vec3(1.5,.24,.02),vec3(4.2,1.9,.45),smoothstep(.35,.75,f)*smoothstep(.0,.7,s.id))*k*(.25+.9*s.id);}
if(onWall&&s.mask<.5){float kx=w.x-uHalf-1.55;vec2 v=vec2(kx,w.y-.9);add+=s.al*vec3(1.,.36,.08)*(.9+.5*uMus.x+.12*sin(uTime*2.3))*.55/(dot(v,v)*2.2+.16)*step(.0,1.7-length(v))*(1.-smoothstep(1.,1.7,length(v)));}
else if(!onWall){vec2 v=vec2(w.x-uHalf-1.55,w.y);add+=s.al*vec3(1.,.34,.07)*(1.+.6*uMus.x+.12*sin(uTime*2.3))*.8*exp(-v.x*v.x*2.6-v.y*.9);}`,
    things(x, y, onWall) { if (!onWall) return null; const RH = .46, PT = .155, kx = x - winHalf() - 1.55; if (Math.abs(kx) < .86 && y < 2.25) return null; const r = Math.floor(y / RH), fy = y - r * RH, ox = x + r * .063; if (fy < .034) return null; const i = Math.floor(ox / PT), h = hash2(i, r * 7 + 3), h2 = hash2(i, r * 7 + 4), h3 = hash2(i, r * 7 + 5); if (h2 > .94) return null; const ht = .25 + .135 * h2; if (fy - .034 > ht + .04) return null; return { id: `${r},${i}`, x: (i + .5) * PT - r * .063, y: r * RH + .034 + ht / 2, w: PT * .5, h: ht / 2, note: h, mode: 'pull', sound: 'crystal', stay: 1.8 }; } },

  /* THE LITTLE THEATRE. A stage made of card, paint and string: cut-out waves that really rock, stars on threads, a paper ship. The tune lifts the sea and lights the stars */
  theatre: { name: 'Little theatre', reverb: [.9, 3600, .5], sound: ['paper', 'wood'], frameW: .17, lamps: [['footlight', 8], ['bulb', 9], ['moon', 5], ['lantern', 4]],
    common: PLACE_LIB + `
/* a curtain hanging in folds. returns shade, gives the slope */
float folds(float x,float y,out float nx){float a=x*31.+sin(x*7.)*1.7+sin(y*1.1+x*3.)*.35;float b=a*.5+1.3;nx=-cos(a)*.75-cos(b)*.35;return .62+.30*sin(a)+.14*sin(b);}
/* the stars: where the one in cell c hangs. Kept in step with things() below */
const vec2 SC=vec2(.40,.36);
float starS(vec2 v,float r,float n){float a=atan(v.x,v.y),k=6.2832/n;a=abs(mod(a+k*.5,k)-k*.5);vec2 q=length(v)*vec2(cos(a),sin(a));vec2 A=vec2(r,0.),B=r*.42*vec2(cos(k*.5),sin(k*.5)),e=B-A,d=q-A;float s_=sign(e.x*d.y-e.y*d.x);return length(d-e*clamp(dot(d,e)/dot(e,e),0.,1.))*-s_;}`,
    wall: `
float W=uHalf,T=uP.y;vec4 x=N(w*.35),y=N(w*vec2(1.3,.35)+3.);
/* the painted sky: canvas, broad brushes, the seams of the cloth */
float up=clamp((w.y-.3)/3.2,0.,1.);vec3 sky=mix(vec3(.14,.24,.33),vec3(.030,.045,.135),up);sky=mix(sky,vec3(.36,.22,.24),exp(-pow((w.y-.55)*2.2,2.))*.6);float br=N(vec2(w.x*.35+w.y*.06,w.y*2.2)).b;s.al=sky*(.68+.7*br)*(.9+.2*y.b);s.n=normalize(vec3((N2(w*3.).ba-.5)*.30+(x.rg-.5)*.25,1.));float sm=abs(fract(w.x/1.4+.2)-.5)*1.4;s.al*=mix(.72,1.,smoothstep(.0,.006,abs(sm-.69)));
/* rays painted out from behind the window */
{vec2 c=w-vec2(0.,T-uP.z*.5);float a=atan(c.x,c.y),l=length(c);s.al*=1.+.20*smoothstep(-.1,.1,sin(a*22.))*smoothstep(W*2.6,W,l);}
/* card clouds, three deep, on struts */
for(int k=0;k<3;k++){float q=float(k),yy=(k==0?T+.62:k==1?T+.30:.86),px_=k==2?W+.62:.0;for(int e=0;e<4;e++){float se=e%2==0?-1.:1.,far_=e<2?0.:1.;vec2 c=vec2(se*(k==2?W+.62+far_*1.25:(k==0?.62+far_*1.5:1.12+far_*1.35)),yy+(se>0.?.10:0.)+far_*.12-(far_*float(k==1)*.25));vec2 v=w-c;if(abs(v.x)>.62||abs(v.y)>.32)continue;float r1=hi(vec2(q*4.+float(e),70.)),d=max(-(v.y+.075),abs(v.x)-.46);float dc=9.;for(int b=0;b<5;b++){float bb=float(b)-2.;dc=min(dc,length(v-vec2(bb*.155,-.03+.055*cos(bb*1.3+r1*3.)))-(.155-.030*abs(bb)+.03*fract(r1*9.+bb*.37)));}d=max(dc,-(v.y+.085));
    if(d<0.){float ri=smoothstep(-.020,-.012,d);vec3 cc=mix(vec3(.46,.50,.60),vec3(.80,.74,.70),smoothstep(-.10,.18,v.y))*(.72+.45*N(v*vec2(1.2,4.)+r1).b);float sw=0.;for(int b=0;b<3;b++){float bb=float(b)-1.;sw=max(sw,smoothstep(.009,.004,abs(length(v-vec2(bb*.23,-.02))-.085))*step(-.02,v.y));}cc=mix(cc,vec3(.62,.40,.14),sw*.75);s.al=mix(cc,vec3(.75,.52,.20),ri);s.n=normalize(vec3(normalize(v+1e-4)*ri*.9,1.));s.gloss=.15;}else s.al*=mix(.52,1.,smoothstep(0.,.055,length(vec2(max(d,0.)))+max(0.,v.y*.12)));}}
/* stars on threads */
{vec2 g=vec2(w.x/SC.x,(w.y-.1)/SC.y);float col=floor(g.x);for(int dx=0;dx<1;dx++){float rw=floor(g.y);vec2 id=vec2(col,rw);
  for(float k=0.;k<6.;k++){vec2 i2=vec2(col,rw-k);if(hi(i2+vec2(90.,0.))<.46||i2.y<1.)continue;float cx=(col+.30+.40*hi(i2+vec2(0.,30.)))*SC.x;float cy=(i2.y+.5)*SC.y+.1;if(w.y>cy)s.al=mix(s.al,vec3(.55,.52,.46),smoothstep(.0035,.001,abs(w.x-cx))*.55);break;}
  if(hi(id+vec2(90.,0.))>=.46&&rw>=1.){float cx=(col+.30+.40*hi(id+vec2(0.,30.)))*SC.x,cy=(rw+.5)*SC.y+.1,sz=.055+.040*hi(id+vec2(0.,60.));vec2 v=rot((hi(id+vec2(9.,9.))-.5)*.5)*(w-vec2(cx,cy));float n=hi(id+vec2(5.,5.))>.7?6.:5.,d=starS(v,sz,n);
    if(d<0.){float a=atan(v.x,v.y),k=6.2832/n,f=mod(a+k*.5,k)-k*.5;s.al=oldgold(w+7.)*(f<0.?1.25:.60)*1.05;s.n=normalize(vec3(rot(a-f)*vec2(0.,1.)*.0+vec2(f<0.?-.6:.6,.35),1.));s.gloss=1.2;s.mask=1.;s.id=hi(id+vec2(0.,77.));}else s.al*=mix(.55,1.,smoothstep(0.,.03,length(v-vec2(.012,-.018))-sz*.55));}}}
/* backstage, for those with a wide enough view: brick, ropes and a flat waiting its turn */
float cu=W+1.62;if(abs(w.x)>cu+.30){float X=abs(w.x)-cu-.30;vec2 bs=vec2(.23,.078);float ro=floor(w.y/bs.y);vec2 u=vec2(w.x/bs.x+mod(ro,2.)*.5,w.y/bs.y),f=abs(fract(u)-.5)*bs;float j=min(bs.x*.5-f.x,bs.y*.5-f.y);s.al=mix(vec3(.060,.052,.048),mix(vec3(.13,.060,.044),vec3(.22,.115,.08),h1(floor(u)))*(.6+.6*x.b),smoothstep(.003,.010,j));s.n=normalize(vec3((N2(w*1.5).ba-.5)*.7,1.));s.mask=0.;s.gloss=.1;
  for(int k=0;k<3;k++){float q=float(k),rx=.22+q*.17,d=abs(X-rx)-.013;if(d<0.&&w.y>1.0+q*.12){s.al=vec3(.42,.33,.20)*(.55+.5*step(.5,fract(w.y*26.+(X-rx)*30.)));s.n=normalize(vec3((X-rx)*60.,0.,1.));}vec2 v=vec2(X-rx,w.y-.86-q*.12);d=box2(v,vec2(.050+.012*sin(v.y*22.),.13));if(d<0.){s.al=vec3(.40,.35,.25)*(.6+.5*N(w*1.8).b);s.n=normalize(vec3(v.x*14.,v.y*2.,1.));if(abs(v.y-.10)<.010)s.al*=.4;}}
  {vec2 v=w-vec2(sign(w.x)*(cu+1.18),.62);float a=atan(v.x,v.y),l=length(v),d=l-.42-.13*abs(fract(a*2.546)-.5)*2.;if(d<0.&&w.x>0.){float fc=l<.36?1.:0.;s.al=mix(vec3(.62,.28,.07)*(fract(a*2.546)<.5?1.2:.75),vec3(.80,.50,.14),fc)*(.7+.5*N(w*1.4).b);if(abs(l-.36)<.012)s.al*=.4;vec2 e=vec2(abs(v.x)-.12,v.y-.06);if(length(e*vec2(1.,1.5))<.035||abs(length(vec2(v.x,v.y+.02))-.17)<.011&&v.y<-.08)s.al=vec3(.12,.05,.02);s.n=vec3(0.,0.,1.);}}}
/* red house curtains gathered at either side, tied back with rope */
{float X=abs(w.x),tie=1.18,sq=(w.y-tie);float ed_=cu-(sq>0.?.34*pow(clamp(sq/2.1,0.,1.),1.7)*1.6:.10*smoothstep(0.,-.8,sq));ed_=mix(ed_,cu+.05,exp(-sq*sq*30.));float ou=cu+.62-.18*exp(-sq*sq*8.);if(X>ed_&&X<ou){float nx;float c=(X-ed_)/(ou-ed_),sh=folds(c*.62+floor(sign(w.x)),w.y,nx);s.al=mix(vec3(.10,.008,.012),vec3(.42,.035,.040),sh*.9)*(.75+.35*N(w*vec2(5.,.6)).b);s.n=normalize(vec3(nx*sign(w.x),0.,.8));s.gloss=.2;s.mask=0.;if(abs(sq)<.045){s.al=oldgold(w)*(.55+.5*step(.5,fract(X*24.+sq*9.)));s.n=normalize(vec3(0.,sq*22.,1.));}float hem=min(X-ed_,w.y*.6);if(hem<.028){s.al=oldgold(w*2.)*(.6+.5*sin(w.y*160.));}}else if(X<=ed_)s.al*=mix(.42,1.,smoothstep(0.,.12,ed_-X));}
/* the pelmet: scalloped velvet, bullion fringe, tassels to run a finger along */
{float TP=T+.90,sc=.46,i=floor(w.x/sc+.5),fx=w.x-i*sc,dp=.17*(1.-pow(abs(fx)/(sc*.5),2.)),lo=TP-dp;if(w.y>lo){float nx;float sh=folds(w.x*.9+fx*(w.y-TP)*.9,0.,nx);s.al=mix(vec3(.12,.010,.014),vec3(.46,.040,.042),sh)*(.8+.3*x.b);s.n=normalize(vec3(nx*.8,-.25,.9));s.gloss=.2;s.mask=0.;float fr=w.y-lo;if(fr<.085){s.al=oldgold(w*2.)*(.50+.65*pow(.5+.5*sin(w.x*230.),.6))*(fr>.068?1.4:1.);s.n=normalize(vec3(sin(w.x*230.)*.5,.2,1.));}}
  else{s.al*=mix(.35,1.,smoothstep(0.,.10,lo-w.y));float j=floor(w.x/sc),tx=(j+.5)*sc,ty=TP-.02;vec2 v=vec2(w.x-tx,w.y-ty);float d=v.y>-.11?abs(v.x)-.007:v.y>-.16?length(v-vec2(0.,-.135))-.030:max(abs(v.x)-.020-.045*smoothstep(-.16,-.30,v.y),-.30-v.y);if(d<0.&&v.y<.03){s.al=oldgold(w*2.)*(v.y<-.165?.5+.6*pow(.5+.5*sin(v.x*380.),.7):1.1);s.n=normalize(vec3(v.x*22.,0.,1.));s.mask=0.;s.gloss=.4;}}}`,
    frame: `/* a carved proscenium: rope, acanthus, rope */
float a=atan(p.y,p.x);vec2 dr=normalize(p+1e-4)*vec2(1.,-1.);float ar=a*length(p)*uP.z;float h=0.;vec2 n=vec2(0.);vec3 g=oldgold(w*1.7);if(k<.20||k>.80){float q=(k<.2?k:1.-k)/.2,t=fract(ar*17.+(k<.2?1.:-1.)*q*.8)-.5;h=sqrt(max(0.,1.-pow(abs(t)*2.,2.)))*sqrt(max(0.,1.-pow(q*2.-1.,2.)));n=dr*(1.-q*2.)*.9+vec2(-dr.y,dr.x)*t*1.6;s.al=g*(.30+.85*h);}
else{float q=(k-.2)/.6,c=floor(ar/.125),t=fract(ar/.125)-.5;vec2 v=vec2(t*2.,q);float lf=.92*sin(clamp(q,0.,1.)*3.1416*.86+.25)*(1.-.20*abs(sin(q*19.))),d=abs(v.x)-lf;float ve=abs(v.x)*2.2-fract(q*4.+abs(v.x)*1.2);bool in_=d<0.;h=in_?.45+.55*(1.-abs(v.x)/max(lf,.05)):.0;n=in_?vec2(-dr.y,dr.x)*v.x*1.0+dr*(.5-fract(q*4.+abs(v.x)*1.1))*.8:vec2(0.);s.al=in_?g*(.45+.75*h)*(.72+.4*fract(q*4.+abs(v.x)*1.1)):vec3(.20,.022,.028)*(.7+.5*N(w*2.).b);if(abs(v.x)<.05)s.al*=1.35;}
s.n=normalize(vec3(n,1.));s.gloss=.7;`,
    floor: `float b=floor(w.x/.165),f=fract(w.x/.165);float pl=floor(w.y/1.7+hi(vec2(b,3.))*1.0);float g;s.id=0.;s.al=timber(w,b*1.7+pl*3.,vec3(.10,.055,.032),vec3(.33,.195,.110),g)*(.75+.40*hi(vec2(b,pl+20.)));float ga=min(f,1.-f)*.165;s.al*=mix(.25,1.,smoothstep(.001,.006,ga))*mix(.5,1.,smoothstep(.0,.004,abs(fract(w.y/1.7+hi(vec2(b,3.)))-.0)*1.7));vec4 x=N(w*.6);
float wear=smoothstep(.42,.62,x.b);s.al=mix(s.al,s.al*vec3(.45,.60,.85)+vec3(.012,.018,.030),(1.-wear)*.75);s.gloss=.5;s.n=normalize(vec3((g-.5)*.10+(f<.06?-.5:f>.94?.5:0.),1.,(x.g-.5)*.06));
float nl=length(vec2(abs(f-.5)*.165-.055,mod(w.y,.85)-.42));if(nl<.0055)s.al*=.3;
/* chalk: where to stand, and somebody's dance */
{vec2 v=w-vec2(-.30,1.45);float d=min(abs(v.x+v.y),abs(v.x-v.y))*.707;if(max(abs(v.x),abs(v.y))<.075&&d<.013)s.al=mix(s.al,vec3(.62,.12,.10),.8);float l=length((w-vec2(.62,1.75))*vec2(1.,1.3));float ch=smoothstep(.010,.003,abs(l-.42))*step(.35,N(w*4.).b)*step(-.2,sin(atan(w.y-1.75,w.x-.62)*1.));s.al=mix(s.al,vec3(.62,.60,.55),ch*.6);}`,
    /* the sea: three rows of card, each on its own rocker, with a ship between them. The tune pushes a swell along it, as high as the note */
    live: `
if(onWall){float g=0.,b=0.;if(s.mask>.85){for(int i=0;i<6;i++){float a=uNote[i].y;if(a<0.)continue;g+=smoothstep(.09,.03,abs(s.id-uNote[i].x))*uNote[i].z*smoothstep(0.,.07,a)*exp(-a*1.2);}add+=vec3(1.5,.92,.34)*s.al*(g*3.2+dot(wave,vec3(2.2))+.05+.10*uMus.z);}
  if(w.y<.56){float X=w.x;float sw=0.;for(int i=0;i<4;i++){float a=uNote[i].y;if(a<0.)continue;float c=(uNote[i].x*2.-1.)*max(uHalf,1.1)*1.05;sw+=uNote[i].z*.060*exp(-pow((X-c)*2.6,2.))*sin(min(a*3.2,3.1416))*step(a,1.);}
    for(int k=0;k<3;k++){float q=float(k),dir=k==1?-1.:1.,ph=uTime*(.62+.10*q)+q*2.1,ox=dir*.055*sin(ph),oy=.018*cos(ph),L=.34-.035*q,Y0=.355-.105*q;
      /* the ship rides behind the second row */
      if(k==1){float sx=mod(uTime*.045+uHalf+2.2,2.*uHalf+4.4)-uHalf-2.2;vec2 v=rot(.07*sin(uTime*.9+sx*3.))*(vec2(X-sx,w.y-.335-.014*sin(uTime*1.24+1.)-sw));if(abs(v.x)<.2&&v.y>-.12){float px=.0022,h=max(-v.y-.06,max(v.y-.012-v.x*v.x*1.6,abs(v.x)-.115-.55*(v.y+.02)));float ms=max(abs(v.x+.005)-.004,max(-v.y,v.y-.215));float s1=max(max(-(v.x-.008),v.y-.20),max(.035-v.y,(v.x-.008)-.115*(1.-pow(abs((v.y-.10)/.115),1.6)*.55)));float s2=max(max(v.x+.018,v.y-.175),max(.045-v.y,-(v.x+.018)-.085*(1.-(v.y-.045)/.15)));vec3 lc=uAmb*2.2+textureLod(uI0,uv,0.).rgb*1.15;
          float sl=min(s1,s2);vec3 sc=mix(vec3(.86,.80,.66),vec3(.60,.12,.09),step(.5,fract(v.y*13.)))*lc;c_mix(s,add,sl,px,sc);c_mix(s,add,ms,px,vec3(.10,.06,.03)*lc);c_mix(s,add,h,px,mix(vec3(.20,.085,.04),vec3(.72,.45,.15),step(-.012,v.y-v.x*v.x*1.6)+step(abs(v.y+.032),.004))*lc);}}
      float x=X+ox+q*.13,i=floor(x/L),f=fract(x/L)-.5;float cr=.062*(1.-pow(abs(f)*2.,1.35));vec2 v=vec2(f*L,w.y-Y0-oy-sw*(1.-.2*q));float hk=length(v-vec2(.045,.028))-.036;float top=v.y-cr-.012;float d=min(top,max(hk,-(length(v-vec2(.062,.014))-.030)));float m=smoothstep(.0022,-.0022,d);float sha=smoothstep(.05,0.,d)*.45*(1.-m);s.al*=1.-sha;add*=1.-m;
      if(m>0.){vec3 lc=vec3(1.);vec3 co=mix(vec3(.05,.20,.30),vec3(.055,.33,.36),q*.5);float e=-d,ln=min(abs(e-.030),abs(e-.052)),pt=N(vec2(x*.8+q*.3,w.y*2.4)).b;co*=.62+.75*pt;co=mix(co,vec3(.62,.62,.54)*(.7+.5*pt),smoothstep(.0145,.0115,e));co=mix(co,vec3(.52,.62,.58)*.8,smoothstep(.0036,.0012,ln)*.65);s.al=mix(s.al,co*(1.-.35*smoothstep(.0,.20,e)),m);s.n=mix(s.n,normalize(vec3(-f*.5,.35,1.)),m);s.mask=0.;add+=m*co*wave*1.5;}}}
}`,
    things(x, y, onWall) { if (!onWall) return null; const T = Render.g ? viewTop() : 2.86, TP = T + .90, sc = .46; { const j = Math.floor(x / sc), tx = (j + .5) * sc; if (y > TP - .36 && y < TP + .04 && Math.abs(x - tx) < .13) return { id: 't' + j, x: tx, y: TP - .165, w: .075, h: .16, note: .15 + .7 * hash2(j, 200), mode: 'sway', sound: 'paper', stay: 1.6 }; }
      const c = Math.floor(x / .40), r = Math.floor((y - .1) / .36); if (r < 1 || Math.abs(x) > winHalf() + 1.8) return null; if (hash2(c + 90, r) < .46) return null; const cx = (c + .30 + .40 * hash2(c, r + 30)) * .40, cy = (r + .5) * .36 + .1; if (Math.hypot(x - cx, y - cy) > .17) return null; return { id: `s${c},${r}`, x: cx, y: cy, w: .105, h: .115, note: hash2(c, r + 77), mode: 'pop', sound: 'crystal', stay: 1.5, spark: true }; } },

  /* THE SLEEPER. A panelled carriage crossing the country at night. Lamps outside go by and their light walks the length of the wall; the leather straps swing with the rails */
  sleeper: { night: 0.02, name: 'Night train', reverb: [.45, 2800, .4], sound: ['wood', 'wood'], frameW: .115, lamps: [['oillamp', 5], ['booklamp', 3], ['bulb', 9], ['candle', 5]], side: { shape: 'tall', h: 1.20, gap: .56 },
    common: PLACE_LIB + `
const float PITCH=.30;
/* a pressed flower in three woods and shell */
float leafD(vec2 v,float L,float W){float t=clamp(v.y/L,0.,1.);return max(abs(v.x)-W*pow(max(sin(t*3.1416),0.),.75),max(-v.y,v.y-L));}
void posy(vec2 v,float sz,float k,inout vec3 al,inout float gl){float st=abs(v.x-.10*sz*sin(v.y/sz*2.4))-.010*sz;vec3 lt=vec3(.62,.40,.19),md=vec3(.38,.17,.07),gr=vec3(.20,.22,.10),sh=vec3(.74,.78,.72);if(st<0.&&v.y<0.&&v.y>-1.5*sz)al=lt*.8;
  for(int i=0;i<4;i++){float s_=i%2==0?-1.:1.,yy=-.35-.32*float(i);vec2 q=rot(s_*1.05)*(v-vec2(.10*sz*sin(yy*2.4),yy*sz));float d=leafD(q,.52*sz,.11*sz);if(d<0.){al=mix(gr,lt,q.x*s_>0.?.55:.12);if(d>-.008*sz)al=lt;}}
  for(int i=0;i<7;i++){float a=float(i)*.8976+k;vec2 q=rot(a)*v;float d=leafD(q,.46*sz,.150*sz);if(d<0.){al=i%2==0?lt*1.05:mix(lt,md,.45);if(q.x>0.)al*=.78;if(d>-.007*sz)al=vec3(.75,.55,.28);}}
  float l=length(v);if(l<.115*sz){al=sh*(.7+.3*rainbow(l*9.+v.x*7.+k));gl=1.4;}}
float egg(vec2 p,vec2 c,vec2 r,float a){p=rot(a)*(p-c);float k=length(p/r);return (k-1.)*k/max(length(p/(r*r)),1e-4);}
/* somebody's dog, asleep in the aisle. v: from the middle of its blanket; br: a breath; up_: how far a sound has woken it */
vec3 irrAt(){return textureLod(uI0,uv,0.).rgb;}
void dog(vec2 v,float br,float up_,float wag,float px,vec3 lc,vec3 rim,inout Surf s,inout vec3 add){
  float bl=max(abs(v.x)-.335-.010*sin(v.y*90.),abs(v.y-.012)-.030);c_mix(s,add,egg(v,vec2(0.,.0),vec2(.42,.045),0.),.02,add*.25);{vec3 tw=mix(vec3(.30,.045,.040),vec3(.045,.10,.085),step(.5,fract(v.x*11.)));tw=mix(tw,vec3(.62,.46,.20),step(.86,fract(v.x*11.+.2)));c_mix(s,add,bl,px,tw*lc*(.7+9.*max(v.y,0.)));}
  vec3 fur=vec3(.50,.27,.11),pale=vec3(.74,.60,.42);float fr=N(v*vec2(3.2,5.)).b;
  float body_=egg(v,vec2(.035,.115+br*.5),vec2(.225,.105+br),.05),rump=egg(v,vec2(.165,.100+br*.4),vec2(.120,.094+br*.6),0.);float bd=min(body_,rump);
  vec2 tp=v-vec2(.235,.045);float tl=9.;vec2 c0=vec2(.045,-.012);for(int i=1;i<5;i++){float k=float(i)/4.;vec2 c=vec2(.045-.24*k,-.012+.026*sin(k*3.)+wag*.055*k*k);tl=min(tl,seg2(tp,c0,c)-.027+.009*k);c0=c;}
  float sh=clamp(.35+4.2*(v.y)-.8*max(0.,-bd*0.),.2,1.15);vec3 fc=fur*(.62+.75*fr)*mix(1.,.42,smoothstep(.02,-.05,v.y-.02));
  c_mix(s,add,bd,px,fc*lc*sh+rim*fur*2.2*smoothstep(-.030,0.,bd)*smoothstep(.08,.2,v.y));c_mix(s,add,abs(rump)-.0016,px,add*.45+.0*fur);c_mix(s,add,tl,px,mix(fc,pale,smoothstep(-.06,-.10,tp.x))*lc*.95);
  float pw=min(egg(v,vec2(-.245,.030),vec2(.080,.024),.05),egg(v,vec2(-.200,.024),vec2(.085,.022),-.04));c_mix(s,add,pw,px,pale*(.7+.5*fr)*lc*.85);
  vec2 hc=vec2(-.185,.105+br*.3+up_*.085),h=rot(-.10+up_*.22)*(v-hc);float hd=min(egg(h,vec2(0.),vec2(.085,.068),0.),egg(h,vec2(-.075,-.024),vec2(.062,.036),.12));
  c_mix(s,add,egg(h,vec2(.0,-.02),vec2(.11,.075),0.),.03,add*.72);c_mix(s,add,hd,px,mix(fur,pale,smoothstep(-.035,-.075,h.x+h.y*.5))*(.68+.65*fr)*lc*(.85+3.*h.y)+rim*fur*2.4*smoothstep(-.022,0.,hd)*smoothstep(-.02,.05,h.y));
  c_mix(s,add,egg(h,vec2(-.128,-.012),vec2(.016,.013),0.),px,vec3(.012));c_mix(s,add,egg(h,vec2(-.131,-.008),vec2(.005,.003),0.),px,lc*.5);
  float ey=length(h-vec2(-.035,.012))-.011;c_mix(s,add,max(abs(length(h-vec2(-.035,.022))-.015)-.0024,h.y-.016),px,vec3(.02,.012,.008));if(up_>.25)c_mix(s,add,ey,px,vec3(.02,.012,.008)+smoothstep(.006,.002,length(h-vec2(-.038,.016)))*lc);
  float ea=egg(h,vec2(.040+up_*.012,-.004+up_*.050),vec2(.034,.062),-.38-up_*.65);c_mix(s,add,ea,px,fur*.52*(.6+.8*fr)*lc+rim*fur*1.5*smoothstep(-.016,0.,ea));}`,
    wall: `
float W=uHalf,T=uP.y,g;vec4 x=N(w*.4);float RL=T+.50;
/* lacquered panels, book-matched, with a stringing of brass and an inlaid flower in each */
vec2 ps=vec2(.92,1.46);vec2 q=vec2(w.x/ps.x+.5,(w.y-.46)/ps.y);vec2 id=floor(q),f=(fract(q)-.5)*ps,e=ps*.5-abs(f);float m=min(e.x,e.y);vec2 mw=vec2(abs(f.x)*1.4+id.x*1.7,w.y);
s.al=timber(mw*vec2(.7,1.),id.x+id.y*3.,vec3(.095,.032,.014),vec3(.30,.115,.045),g);s.gloss=1.05;s.n=normalize(vec3((x.rg-.5)*.05,1.));
if(m<.055){s.al=timber(e.x<e.y?w:w.yx,id.x+9.,vec3(.070,.024,.012),vec3(.19,.070,.030),g);float bv=smoothstep(.040,.055,m)-smoothstep(.012,.0,m);s.n=normalize(vec3((e.x<e.y?vec2(sign(f.x),0.):vec2(0.,sign(f.y)))*bv*-.9,1.));s.al*=mix(.45,1.,smoothstep(.0,.006,m));}
else{float st=abs(m-.092);if(st<.0045){s.al=vec3(.78,.52,.20);s.gloss=1.2;}else if(abs(m-.106)<.006){s.al=mix(vec3(.62,.42,.20),vec3(.06,.025,.012),step(.5,fract((f.x+f.y)*17.)));}
  float gl=s.gloss;vec2 c2=f;posy(f-vec2(0.,.22),.30,id.x*1.3+id.y,s.al,gl);if(abs(f.x)>ps.x*.5-.27&&abs(f.y)>ps.y*.5-.30){vec2 v=vec2(abs(f.x)-ps.x*.5+.17,abs(f.y)-ps.y*.5+.19);float a=rot(.785*1.)[0][0];vec2 r_=rot(-.785)*v;float d=leafD(r_+vec2(0.,.06),.13,.030);if(d<0.)s.al=vec3(.60,.40,.19)*(r_.x>0.?.75:1.);}s.gloss=gl;}
/* below: buttoned plush, and the heating grille */
if(w.y<.46){if(w.y>.40){s.al=timber(w.yx,4.,vec3(.080,.028,.013),vec3(.24,.090,.036),g)*1.1;s.n=normalize(vec3(0.,(w.y-.43)*24.,1.));s.gloss=.9;if(abs(w.y-.43)<.004){s.al=vec3(.78,.52,.20);}}
  else if(w.y>.10){vec2 u=vec2(w.x/.23,(w.y-.10)/.15);u.x+=mod(floor(u.y),2.)*.5;vec2 a=vec2(u.x+u.y*.5,u.x-u.y*.5);vec2 c=fract(vec2(w.x/.23+(w.y-.10)/.30,w.x/.23-(w.y-.10)/.30))-.5;float cr=min(.5-abs(c.x),.5-abs(c.y)),bt=length(vec2((abs(c.x)-.5),(abs(c.y)-.5)));vec3 vel=mix(vec3(.018,.070,.060),vec3(.045,.17,.14),smoothstep(.0,.35,cr))*(.75+.5*N(w*2.6).b);s.al=vel;s.n=normalize(vec3(vec2(c.x+c.y,c.x-c.y)*1.0*smoothstep(.0,.2,.5-cr),.9));s.gloss=.15;if(bt<.085){s.al=vec3(.62,.40,.15);s.n=normalize(vec3(0.,.4,1.));}s.al*=mix(.35,1.,smoothstep(.0,.05,cr));}
  else{float sl=abs(fract(w.x/.034)-.5);s.al=mix(vec3(.010),vec3(.62,.40,.15)*(.6+.5*x.b),smoothstep(.20,.26,sl));if(w.y>.085||w.y<.018)s.al=vec3(.58,.37,.14)*(.7+.5*x.b);s.n=normalize(vec3(0.,(w.y-.05)*7.,1.));s.gloss=.9;}s.mask=0.;}
/* the rack: a brass rail, a net, and everybody's luggage */
if(w.y>RL-.012){float y=w.y-RL;s.al=vec3(.026,.011,.008);s.n=vec3(0.,0.,1.);s.gloss=.2;
  float bx=w.x+.9,cw=.62,i=floor(bx/cw);for(int k=0;k<2;k++){float ii=i;if(k==1)ii=i+(fract(bx/cw)>.5?1.:-1.);float a=hi(vec2(ii,300.)),b=hi(vec2(ii,301.)),c3=hi(vec2(ii,302.));float wd=.21+.085*a,ht=.20+.13*b;vec2 v=vec2(bx-(ii+.5)*cw+(c3-.5)*.05,y-.035);float d=box2(v-vec2(0.,ht*.5),vec2(wd,ht*.5)-.025)-.025;if(c3>.80)d=max(abs(v.x)-.19,max(-v.y,v.y-.25));if(d<0.){vec3 le=a<.3?vec3(.26,.095,.035):a<.55?vec3(.055,.095,.085):a<.8?vec3(.34,.21,.10):vec3(.20,.035,.040);vec4 lx=N(v*1.6+a*7.);s.al=le*(.6+.7*lx.b);s.n=normalize(vec3((lx.rg-.5)*.5+normalize(v-vec2(0.,ht*.5)+1e-4)*smoothstep(-.03,0.,d)*.9,1.));s.gloss=.5;
      if(c3>.80){s.al=(abs(v.y-.05)<.022?vec3(.30,.05,.06):vec3(.62,.50,.34))*(.6+.6*lx.b);if(v.y>.20)s.al*=1.25;s.n=normalize(vec3(v.x*4.5,0.,1.));}
      else{float bl=abs(abs(v.x)-wd*.52);if(bl<.018){s.al=vec3(.13,.055,.025);if(abs(v.y-ht*.60)<.020){s.al=vec3(.80,.55,.22);if(bl<.009&&abs(v.y-ht*.60)<.010)s.al=vec3(.05);}}vec2 cc=vec2(wd-abs(v.x),min(v.y,ht-v.y));if(max(cc.x,cc.y)<.045)s.al=vec3(.70,.46,.18)*(.7+.5*lx.a);
        if(b>.35){vec2 lb=rot((a-.5)*.7)*(v-vec2((b-.6)*.22,ht*.42));vec3 pc=pal(int(b*5.9));if(a>.5?length(lb)<.052:box2(lb,vec2(.060,.038))<0.){s.al=mix(vec3(.74,.66,.48),pc,a>.5?step(length(lb),.040)*.8:step(abs(lb.y),.014)*.85)*(.75+.3*lx.b);}}
        float hd=abs(length(vec2(v.x*.8,v.y-ht))-.045)-.009;}}
    else s.al*=mix(.5,1.,smoothstep(0.,.05,d));}
  /* the net, the rail and its brackets */
  if(y<.13){vec2 u=vec2(w.x,y)/.042;vec2 c=abs(fract(vec2(u.x+u.y+.18*sin(w.x*5.),u.x-u.y))-.5);float n=min(.5-c.x,.5-c.y);if(n<.055){s.al=vec3(.56,.44,.25)*.8;s.n=normalize(vec3(0.,.3,1.));}}
  if(abs(y)<.014||abs(y-.13)<.008){s.al=vec3(.80,.53,.21);s.n=normalize(vec3(0.,(abs(y)<.014?y*70.:(y-.13)*90.),.6));s.gloss=1.3;}
  float bk=abs(mod(w.x+.15,1.2)-.6);if(bk<.016){s.al=vec3(.72,.47,.18);s.n=normalize(vec3((mod(w.x+.15,1.2)-.6)*50.,0.,1.));s.gloss=1.3;}
  if(w.y>T+1.02){s.al=vec3(.40,.33,.24)*(.75+.35*x.b);s.n=normalize(vec3(0.,-.5,1.));s.al*=mix(.5,1.,smoothstep(0.,.02,w.y-T-1.02));if(abs(w.y-T-1.09)<.006)s.al=vec3(.78,.52,.20);}}
else s.al*=mix(.40,1.,smoothstep(0.,.16,RL-w.y));`,
    frame: `float g,a=atan(p.y,p.x);vec2 d=normalize(p+1e-4)*vec2(1.,-1.);if(k<.22||k>.86){s.al=vec3(.80,.53,.21)*(.75+.35*N(w*2.).b);float q=k<.22?k/.22:(k-.86)/.14;s.n=normalize(vec3(d*(q*2.-1.)*1.2,.7));s.gloss=1.4;float sc=abs(fract(a*4.775)-.5)*length(p)*uP.z*.209;if(k<.22&&sc<.0065&&abs(q-.5)<.32){s.al*=1.2;if(sc<.0015)s.al*=.2;}}
else{s.al=timber(vec2(k*.10,a*1.3),2.,vec3(.10,.034,.015),vec3(.34,.13,.05),g);float q=(k-.22)/.64;s.n=normalize(vec3(d*(q*2.-1.)*.75,1.));s.gloss=1.05;s.al*=.7+.5*sin(q*3.14);}`,
    floor: `vec4 x=N(w*.5);float X=abs(w.x);vec2 c=w-vec2(0.,1.05);s.al=vec3(.055,.020,.022)*(.7+.6*x.b);s.gloss=.08;s.n=normalize(vec3((N2(w*3.).b-.5)*.4,1.,(N2(w*3.).a-.5)*.4));
if(w.y<.24){float g;s.al=timber(w.yx,1.,vec3(.070,.024,.012),vec3(.22,.085,.036),g);s.gloss=1.1;s.n=vec3(0.,1.,0.);if(w.y>.215){s.al=vec3(.72,.47,.18);s.gloss=1.3;}}
else{/* a runner: fans, stepped borders */
  float y=w.y-.24;vec2 u=vec2(w.x/.34,y/.17);float r=floor(u.y);u.x+=mod(r,2.)*.5;vec2 v=vec2((fract(u.x)-.5)*2.,fract(u.y));float l=length(vec2(v.x,v.y)),l2=length(vec2(abs(v.x)-1.,v.y+1.));float t=l<1.?l:length(vec2(1.-abs(v.x),v.y+0.));if(l>=1.)t=length(vec2(abs(v.x)-1.,v.y+1.))*.5+.0;float b=fract(t*4.),an=atan(v.x,v.y);vec3 A=vec3(.045,.10,.095),B=vec3(.34,.21,.085),C=vec3(.22,.035,.030);float q=floor(t*4.);vec3 k=q<1.?B:q<2.?A:q<3.?C:A*.7;if(q==2.)k=mix(C,B*.8,step(.55,fract(an*3.5)));k=mix(B,k,smoothstep(.03,.10,min(b,1.-b)));s.al=k*(.62+.6*N(w*2.2).b)*(.82+.3*step(.5,fract(w.x*95.))*step(.5,fract(w.y*95.)));s.mask=q<1.?1.:0.;}`,
    /* light from outside walks along the wall; straps swing with the rails, more when the tune has them or a finger does */
    live: `
float sp=1.55,tt=uTime*sp;{float X=w.x+(onWall?0.:w.y*.35),b=0.;for(int i=0;i<2;i++){float P=i==0?6.4:9.7,k=mod(X-tt*(i==0?1.:1.0)+float(i)*3.,P)-P*.5;float sl=k+(onWall?(w.y-1.6)*.22:0.);b+=smoothstep(.36,.30,abs(sl))*(1.-.75*smoothstep(.035,.02,abs(sl+.02)))*(i==0?1.:.7);}
  float fd=onWall?smoothstep(.10,.5,w.y)*smoothstep(uP.y+.55,uP.y+.2,w.y):exp(-w.y*.7);vec3 lc=mix(vec3(1.,.62,.26),uHor*2.+.1,.35)*(.10+.50*uDark)+uSunC*.05;add+=s.al*b*fd*lc*(1.+.7*uMus.x);}
if(onWall&&w.y>uP.y+.10&&w.y<uP.y+.52){float RL=uP.y+.50,i=floor(w.x/PITCH),cx=(i+.5)*PITCH,pt=hi(vec2(i,400.));if(pt>.0){float an=.085*sin(uTime*2.2+i*.35)+.035*sin(uTime*5.1+i),gl=0.;
    for(int n=0;n<6;n++){float a=uNote[n].y;if(a<0.)continue;float k=smoothstep(.10,.03,abs(pt-uNote[n].x))*uNote[n].z*exp(-a*.9);an+=.42*k*sin(a*6.5);gl+=k*smoothstep(0.,.06,a);}for(int n=0;n<uTugN;n++){if(uTugA[n].z>.5||abs(uTug[n].x-cx)>.02||uTug[n].y<uP.y)continue;an+=.55*uTugA[n].x*cos(uTugA[n].y*6.)*exp(-uTugA[n].y*.5);gl+=uTugA[n].x*.7;}
    vec2 v=rot(-an)*(w-vec2(cx,RL)),v2=v;vec2 sh=rot(-an)*(w-vec2(cx+.02,RL-.03));float px=.0024;float dS=box2(sh+vec2(0.,.13),vec2(.012,.13)),dH=abs(length((sh+vec2(0.,.31))*vec2(1.,.92))-.052)-.011;s.al*=1.-.45*smoothstep(.02,-.004,min(dS,dH));
    float ds=box2(v+vec2(0.,.125),vec2(.0125,.125)),dh=abs(length((v+vec2(0.,.305))*vec2(1.,.92))-.052)-.0115,db=box2(v+vec2(0.,.235),vec2(.021,.016))-.004;float m=smoothstep(px,-px,ds);if(m>0.){s.al=mix(s.al,vec3(.30,.13,.055)*(.8+.4*step(abs(abs(v.x)-.009),.0015)),m);s.n=mix(s.n,normalize(vec3(v.x*40.,0.,1.)),m);s.gloss=.4;}
    m=smoothstep(px,-px,min(dh,db));if(m>0.){vec2 r=v+vec2(0.,.305);float q=dh<db?(length(r*vec2(1.,.92))-.052)/.0115:v.x*30.;s.al=mix(s.al,dh<db?vec3(.86,.80,.66):vec3(.80,.53,.21),m);s.n=mix(s.n,normalize(vec3(normalize(r+1e-4)*q*.8,.7)),m);s.gloss=1.4;add+=m*vec3(1.,.72,.38)*(gl*.9+dot(wave,vec3(.8)));}}}
if(!onWall){add+=s.al*s.mask*(wave*3.+vec3(.9,.6,.25)*uMus.y*.10);
  /* the lit windows of whatever we are passing, thrown across the carpet */
  {float X=w.x+(w.y-1.)*.55-tt*1.25,k=mod(X,3.1)-1.55,c=floor(X/3.1);vec2 e=vec2(abs(abs(k)-.30)-.255,abs(w.y-1.02)-.62);float pn=smoothstep(.05,-.05,max(e.x,e.y))*(.75+.5*N(vec2(k*.5,w.y*.4)).b);float hu=fract(sin(c*7.3)*43.7);vec3 lc=mix(vec3(1.,.60,.24),hu>.6?vec3(.55,.75,1.):vec3(1.,.78,.45),hu);add+=(s.al*2.0+.012)*pn*lc*(.12+.34*uDark)*(1.+.8*uMus.x);}
  vec3 rd=look();float t=(1.22-uCam.z)/rd.z;vec3 h=uCam+rd*t;vec2 v=vec2(h.x-uP.x-min(uHalf*.42,.55),h.y-.035);if(abs(v.x)<.46&&v.y<.34){float up_=0.,wg=0.;for(int n=0;n<uTugN;n++)if(uTugA[n].z>.5&&uTug[n].w<.002){up_=uTugA[n].x;wg=sin(uTugA[n].y*19.)*uTugA[n].x;}vec3 lc=irrAt()*1.25+uAmb*2.6+mean()*uSunC*.05+.006;add+=s.al*0.;vec3 a0=add;dog(v,.006*sin(uTime*1.5),up_,wg,t*uPix*.7,lc,mean()*(uHor*1.6+uSunC*.1),s,add);}}else add+=s.al*wave*step(1.15,s.gloss)*2.5;`,
    play: 'wall', things(x, y, onWall) { if (!onWall) { const X = Math.min(winHalf() * .42, .55); return Math.abs(x - X) < .40 && y > .35 && y < 1.35 ? { id: 'dog', x: X, y: 1, w: .001, h: .001, note: .18, mode: 'press', sound: 'leaf', stay: 3.2 } : null; } const T = viewTop(), RL = T + .50, P = .30; if (y > RL - .42 && y < RL + .02) { const i = Math.floor(x / P); return { id: 'h' + i, x: (i + .5) * P, y: RL - .18, w: .001, h: .001, note: hash2(i, 400), mode: 'press', sound: 'wood', stay: 2.4 }; }
      if (y >= RL + .02 && y < RL + .40) { const cw = .62, i = Math.floor((x + .9) / cw), a = hash2(i, 300), b = hash2(i, 301), c = hash2(i, 302), wd = .21 + .085 * a, ht = c > .8 ? .25 : .20 + .13 * b; return { id: 'l' + i, x: (i + .5) * cw - .9 - (c - .5) * .05, y: RL + .035 + ht / 2, w: c > .8 ? .19 : wd, h: ht / 2, note: .1 + .5 * b, mode: 'pull', sound: 'book' }; }
      if (y < .40 && y > .10) { const i = Math.floor(x / .115); return { id: 'p' + i, x: (i + .5) * .115, y: .25, w: .056, h: .14, note: Math.min(1, Math.max(0, .5 + x * .28)), mode: 'press', sound: 'leaf' }; } return null; } },

  /* BEHIND THE CLOCK. The window is the dial, seen from the inside, and all round it the works go on: a true train of wheels, each driving the next, a tick at a time */
  clockwork: { name: 'Clock tower', reverb: [3.4, 2300, .85], sound: ['stone', 'wood'], frameW: .24, lamps: [['oillamp', 5], ['candle', 6], ['moon', 5], ['censer', 3]],
    common: PLACE_LIB + `
const int NG=13;const vec4 GE[13]=vec4[13](vec4(0.3,0.66,35.,1.),vec4(-0.3343,0.4291,15.,-2.3333),vec4(-0.895,0.5794,28.,1.25),vec4(-1.0889,0.0466,14.,-2.5),vec4(0.8688,0.1827,20.,-1.75),vec4(1.2063,-0.4018,30.,1.1667),vec4(1.4683,-1.3798,45.,-0.7778),vec4(2.2422,-1.6615,16.,2.1875),vec4(2.7799,-1.2103,36.,-0.9722),vec4(-1.4802,-0.3057,25.,1.4),vec4(-2.3048,-0.6058,40.,-0.875),vec4(1.2197,-2.1932,18.,1.9444),vec4(-1.14,-2.5,24.,-1.2));const float GA[13]=float[13](0.,0.3258,-0.1278,0.106,0.1222,0.1629,0.0834,0.2018,0.1333,-0.0468,0.1252,-0.287,0.1);
const float BP=.205;
/* a wheel with N teeth. v: from its middle, already turned. Gives distance, and the slope of its face */
float wheel(vec2 v,float N_,float k,out vec2 n,out float rim){float R=N_*.0135,l=length(v),a=atan(v.y,v.x);vec2 er=v/max(l,1e-4),et=vec2(-er.y,er.x);float tz=clamp(cos(a*N_)*1.9,-1.,1.),d=l-R-tz*.0125;n=er*smoothstep(-.012,0.,d)*.9;
  float sp=N_>30.?6.:N_>19.?5.:4.,in_=R*.24+.012,ou=R*.80-.010;if(N_>15.&&l<ou+.01){float cu=(l-in_)/(ou-in_),b=a+cu*(N_>30.?.55:.0)+k,p=6.2832/sp,wS=.017+.024*abs(cu-.5),h=max(max(in_-l,l-ou),wS-(p*.5-abs(mod(b,p)-p*.5))*l);d=max(d,-h);n+=smoothstep(.012,0.,h)*step(0.,h)*(l>(in_+ou)*.5?-er:er)*.7;}
  rim=smoothstep(.004,.0,abs(l-R*.90))+smoothstep(.0035,.0,abs(l-in_*.72));return d;}
vec3 metalOf(int j,vec2 v){vec4 x=N(v*1.1+float(j)*.37);int k=j%4;vec3 c=k==0?vec3(.74,.47,.17):k==1?vec3(.34,.35,.37):k==2?vec3(.60,.27,.12):vec3(.66,.52,.28);return c*(.55+.65*x.b);}`,
    wall: `float W=uHalf,T=uP.y;vec4 x=N(w*.5);
/* old brick, iron ties, and the shade of the wheels */
vec2 bs=vec2(.25,.083);float ro=floor(w.y/bs.y);vec2 u=vec2(w.x/bs.x+mod(ro,2.)*.5,w.y/bs.y),c=floor(u),f=abs(fract(u)-.5)*bs;float j=min(bs.x*.5-f.x,bs.y*.5-f.y),h=h1(c);s.al=mix(vec3(.13,.115,.10)*(.6+.5*x.a),mix(vec3(.125,.055,.042),vec3(.26,.125,.085),h)*(.55+.8*x.b),smoothstep(.003,.011,j));s.al*=mix(1.,.55,smoothstep(.55,.70,N(vec2(w.x*.7,w.y*.12)).b));s.n=normalize(vec3((N2(w*1.4).ba-.5)*.8+(x.rg-.5)*.3,1.));s.gloss=.15;
for(int i=0;i<NG;i++){vec2 v=w-GE[i].xy-vec2(.055,T-.075);float R=GE[i].z*.0135;s.al*=mix(.40,1.,smoothstep(R*.55,R+.06,length(v)));}
/* the iron frame that carries it all */
for(int k=0;k<4;k++){float X=k==0?-W-.62:k==1?W+.62:k==2?-W-2.35:W+2.55,d=abs(w.x-X)-.050;if(d<0.){float g=abs(w.x-X);s.al=vec3(.090,.085,.085)*(.6+.8*x.b)*(g<.018?.6:1.);s.al=mix(s.al,vec3(.22,.085,.035),smoothstep(.55,.72,N(w*vec2(3.,.9)).b)*.7);s.n=normalize(vec3((g>.040?sign(w.x-X)*.9:g<.018?0.:sign(X-w.x)*.5),0.,1.));s.gloss=.5;float rv=length(vec2(g-.032,fract(w.y/.19)*.19-.095));if(rv<.0085){s.al*=1.8;s.n=normalize(vec3(0.,.6,1.));}}else s.al*=mix(.5,1.,smoothstep(0.,.05,d));}
/* the beam the chimes hang from */
if(w.y<.47){float g;if(w.y>.395){s.al=timber(w.yx,3.,vec3(.060,.034,.020),vec3(.19,.115,.066),g);s.n=normalize(vec3(0.,(w.y-.432)*24.,1.));s.gloss=.3;}else{s.al*=.42*mix(.3,1.,smoothstep(0.,.05,.395-w.y));}}`,
    frame: `/* the dial from inside: enamel, numerals, sixty minutes, and a brass bezel */
s.id=1.;float a=atan(p.x,-p.y),L=length(p)*uP.z;vec2 dr=normalize(p+1e-4)*vec2(1.,-1.);
if(k<.13||k>.84){float q=k<.13?k/.13:(k-.84)/.16;s.al=oldgold(w*1.3)*(.55+.6*sin(q*3.1416));s.n=normalize(vec3(dr*(q*2.-1.)*1.15,.8));s.gloss=1.2;if(k>.84){float kn=abs(fract(a*19.1)-.5);s.al*=mix(.55,1.,smoothstep(.08,.2,kn));}}
else{float q=(k-.13)/.71;vec4 x=N(w*1.1);s.al=vec3(.50,.465,.385)*(.82+.28*x.b);float cr=smoothstep(.016,.004,abs(x.b-.52))*step(.50,x.a);s.al*=1.-.45*cr;s.al*=mix(.55,1.,smoothstep(0.,.10,min(q,1.-q)));s.gloss=.9;s.n=normalize(vec3((x.rg-.5)*.05,1.));vec3 ink_=vec3(.030,.026,.030);
  float mi=a/6.2832*60.,mc=floor(mi+.5),md=abs(mi-mc)/60.*6.2832*L;bool big=mod(mc+300.,5.)<.5;if(q<.20&&q>.05){if(md<(big?.0085:.0038)){s.al=ink_;s.mask=.5;s.id=fract(mc/60.+1.);}}if(abs(q-.05)<.012||abs(q-.20)<.012)s.al=ink_;
  float hc=floor(a/6.2832*12.+.5),hh=mod(hc+12.,12.);if(hh<.5)hh=12.;float tx=(a-hc*6.2832/12.)*L,ty=(q-.29)/.58;if(ty>0.&&ty<1.){ty=1.-ty;int code=hh<1.5?1:hh<2.5?11:hh<3.5?111:hh<4.5?1111:hh<5.5?2:hh<6.5?21:hh<7.5?211:hh<8.5?2111:hh<9.5?13:hh<10.5?3:hh<11.5?31:311;
    /* read right to left: 1 is I, 2 is V, 3 is X */
    float tw=0.;int cc=code;for(int i=0;i<4;i++){if(cc==0)break;int m_=cc%10;tw+=m_==1?.024:.046;cc/=10;}float X=tw*.5-tx,cu=0.;cc=code;float hit=0.;
    for(int i=0;i<4;i++){if(cc==0)break;int m_=cc%10;float wd=m_==1?.024:.046,v=.5-(X-cu)/wd;if(abs(v)<.5){float th;if(m_==1)th=abs(v)-.26;else if(m_==2){float e=ty*.36;th=min(abs(v+e)-.13,abs(v-e)-.065);}else{float e=(.5-ty)*.72;th=min(abs(v-e)-.13,abs(v+e)-.065);}hit=max(hit,step(th,0.));}cu+=wd;cc/=10;}
    if(abs(tx)<tw*.5+.004&&(ty<.045||ty>.955))hit=1.;s.al=mix(s.al,ink_,hit);if(hit>.5)s.gloss=1.3;}}`,
    floor: `vec4 x=N(w*.45);float b=floor(w.x/.27),f=fract(w.x/.27);float g;float pl=floor(w.y/2.1+hi(vec2(b,3.)));s.al=timber(w*vec2(.8,1.),b*1.9+pl,vec3(.050,.031,.021),vec3(.20,.125,.078),g)*(.65+.5*hi(vec2(b,pl+9.)));float ga=min(f,1.-f)*.27;s.al*=mix(.14,1.,smoothstep(.002,.009,ga));s.n=normalize(vec3((g-.5)*.16+(f<.05?-.6:f>.95?.6:0.),1.,(x.g-.5)*.08));s.gloss=.45;
/* iron plates let into the boards */
{vec2 v=vec2(mod(w.x+.95,1.9)-.95,w.y-.98);float hk=hi(vec2(floor((w.x+.95)/1.9),44.));float d=box2(v,vec2(.34,.20));if(d<0.&&hk>.2){vec2 q=v/.055;float o_=mod(floor(q.x)+floor(q.y),2.);vec2 e=rot(o_<.5?.785:-.785)*(fract(q)-.5);float t=length(e*vec2(1.,3.4))-.40;s.al=vec3(.095,.090,.092)*(.6+.7*x.b)*(t<0.?1.5:.8);s.al=mix(s.al,vec3(.20,.08,.035),smoothstep(.52,.70,N(w*1.4).b)*.6);s.n=normalize(vec3(e.x*smoothstep(.1,-.1,abs(t))*1.2,1.,e.y*.8));s.gloss=.9;float rv=length(vec2(.34-abs(v.x)-.030,.20-abs(v.y)-.030));if(rv<.011)s.al*=2.;}else if(d<.02&&hk>.2)s.al*=.35;}
/* oil, where it has always dripped */
s.al*=1.-.55*smoothstep(.60,.72,N(w*.7+.3).b);`,
    /* everything turns on the tick. A finger on a wheel gives the whole train a shove; the chimes ring the tune */
    live: `
if(onWall){float T=uP.y,W=uHalf,px=uPix*uCam.z*.75,tk=uTime*.5,th=(floor(tk)+1.-exp(-9.*fract(tk))*cos(fract(tk)*26.))*.18;
  for(int n=0;n<uTugN;n++)if(uTugA[n].z<.5&&uTug[n].w>.0015&&uTug[n].w<.003)th+=uTugA[n].x*.50*(1.-exp(-uTugA[n].y*3.));th+=.05*uMus.x;
  if(s.id>.002){if(s.mask>.3){float df=abs(fract(s.id-fract(floor(uTime)/60.)+.5)-.5)*60.;add+=vec3(1.3,.75,.28)*smoothstep(1.6,.2,df)*.55;}}
  else if(w.y>.47){for(int i=0;i<NG;i++){vec2 v=w-GE[i].xy-vec2(0.,T);float R=GE[i].z*.0135;if(dot(v,v)>(R+.014)*(R+.014))continue;float an=th*GE[i].w*1.7+GA[i];vec2 r=rot(an)*v,n;float rm;float d=wheel(r,GE[i].z,float(i),n,rm);n=n*rot(an);vec3 m=metalOf(i,r);float l=length(v);m*=1.-.62*rm;m*=.86+.14*sin(l*620.);
      float hub=l-R*.10-.012;if(hub<0.){m*=1.45;n+=v/max(l,.001)*smoothstep(-.012,0.,hub);if(l<.009)m*=.3;}float k=smoothstep(px,-px,d);s.al=mix(s.al,m*mix(.62,1.,smoothstep(0.,-.006,d)),k);s.n=mix(s.n,normalize(vec3(n,1.)),k);s.gloss=mix(s.gloss,1.1,k);add+=k*m*(wave*2.2+vec3(1.,.6,.25)*.10*uMus.x*smoothstep(R*.6,R,l));}}
  /* the pendulum, for those who can see that far */
  if(w.x<-W-.74){vec2 pv=vec2(-W-1.42,T+1.1);float A=.115*sin(uTime*1.5708);vec2 v=rot(A)*(w-pv);float d=abs(v.x)-.0095,Lb=v.y+T+.10,b=length(vec2(v.x,Lb))-.185;if(v.y>-T-.10&&d<.03&&v.y<0.){float k=smoothstep(px,-px,d);s.al=mix(s.al*(1.-.4*smoothstep(.03,0.,d)),vec3(.62,.42,.18),k);s.n=mix(s.n,normalize(vec3(v.x*60.,0.,1.)),k);s.gloss=mix(s.gloss,1.2,k);}
   if(b<.05){float k=smoothstep(px,-px,b);vec2 q=vec2(v.x,Lb);float l=length(q),a=atan(q.x,q.y);vec3 m=vec3(.80,.52,.19)*(.7+.4*N(q*.9).b);float ry=smoothstep(.0,.02,.150-l)*step(.088,l)*smoothstep(-.2,.2,sin(a*16.)*.9+.3-(l-.088)*9.);m*=mix(1.,.55,ry)*(abs(l-.158)<.004||abs(l-.084)<.003?.45:1.);vec2 fe=vec2(abs(q.x)-.030,q.y-.016);if(length(fe*vec2(1.,1.7))<.0125||abs(length(q-vec2(0.,-.004))-.044)<.0035&&q.y<-.020)m*=.25;s.al=mix(s.al*(1.-.5*smoothstep(.05,0.,b)),m,k);s.n=mix(s.n,normalize(vec3(q*4.,1.)),k);s.gloss=mix(s.gloss,1.4,k);add+=k*m*uMus.x*vec3(1.,.6,.25)*.25;}}
  /* the chimes */
  if(w.y<.41&&s.id<.002){float i=floor(w.x/BP),cx=(i+.5)*BP,pt=clamp(.5+(i+.5)*BP/3.1,0.,1.),sz=mix(.105,.052,pt),A=.018*sin(uTime*1.3+i),gl=0.;for(int n=0;n<6;n++){float a=uNote[n].y;if(a<0.)continue;float k=smoothstep(.052,.025,abs(pt-uNote[n].x))*uNote[n].z*exp(-a*.85);A+=.34*k*sin(a*8.);gl+=k*smoothstep(0.,.05,a);}for(int n=0;n<uTugN;n++){if(uTugA[n].z>.5||abs(uTug[n].x-cx)>.02||uTug[n].w>.0015)continue;float a=uTugA[n].y;A+=.42*sin(a*8.)*exp(-a*.9)*uTugA[n].x;gl+=exp(-a*1.1);}
    vec2 v=rot(A)*(w-vec2(cx,.395));float y=-v.y-.030,H=sz*1.75,t=clamp(y/H,0.,1.),r=sz*(.40*smoothstep(0.,.12,t)+.16*t+.44*pow(t,5.));float d=max(abs(v.x)-r,max(-y,y-H)),st=max(abs(v.x)-.007,max(-y-.04,y)),cl=length(v+vec2(0.,.030+H+sz*.10))-sz*.16;float k=smoothstep(px,-px,min(d,st));
    s.al*=1.-.4*smoothstep(.03,0.,min(d,cl));{float q=smoothstep(px,-px,cl);s.al=mix(s.al,vec3(.12,.11,.11),q);}if(k>0.){vec3 m=vec3(.70,.45,.18)*(.6+.55*N(v*1.6+i*.3).b);m=mix(m,vec3(.16,.34,.28),smoothstep(.55,.75,N(v*2.+i*.7).b)*.6);float bd=smoothstep(.0035,.001,abs(t-.80)*H)+smoothstep(.003,.001,abs(t-.22)*H)+smoothstep(.003,.001,abs(t-.86)*H);m*=1.-.55*bd;s.al=mix(s.al,m,k);s.n=mix(s.n,normalize(vec3(v.x/max(r,.01)*1.2,.15-.5*pow(t,4.),.8)),k);s.gloss=mix(s.gloss,1.4,k);add+=k*m*(vec3(1.5,.95,.40)*gl*1.5+wave*3.);}}
}else add+=s.al*wave*step(.8,s.gloss)*2.;`,
    things(x, y, onWall) { if (!onWall) return null; if (y < .40) { const i = Math.floor(x / .205), pt = Math.max(0, Math.min(1, .5 + (i + .5) * .205 / 3.1)); return { id: 'c' + i, x: (i + .5) * .205, y: .30, w: .001, h: .001, note: pt, mode: 'press', sound: 'crystal', stay: 3 }; }
      const T = viewTop(); for (let i = 0; i < CLOCK_WHEELS.length; i++) { const [cx, cy, N] = CLOCK_WHEELS[i]; if (Math.hypot(x - cx, y - cy - T) < N * .0135) return { id: 'g' + i, x: cx, y: cy + T, w: .002, h: .002, note: 1 - N / 50, mode: 'press', sound: 'stone', stay: 1.4 }; } return null; } },

  /* THE EMPTY BALLROOM. Nobody has been here in a hundred years, and they are still dancing: footprints waltz across the dust on the notes, eyes open in the portraits, and the one tall mirror shows the couples */
  ballroom: { night: 0.03, name: 'Empty ballroom', reverb: [3.0, 3200, .9], sound: ['wood', 'wood'], frameW: .19, lamps: [['candelabra', 3], ['chandelier', 8], ['candle', 6]], side: { shape: 'tall', h: 1.36, gap: .82 }, skip: '(i)==0.&&(sd)<0.',
    common: PLACE_LIB + `
#define arc2(v) sqrt(max(0.,1.-(v)*(v)))
const float PP=.47;
float smin2(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float leafB(vec2 v,float L,float W){float t=clamp(v.y/L,0.,1.);return max(abs(v.x)-W*pow(max(sin(t*3.1416),0.),.7),max(-v.y,v.y-L));}
/* one couple, turning. a: which way they face. Gives distance to him, and to her */
vec2 couple(vec2 v,float a){float s_=cos(a);vec2 h=v-vec2(-.085*s_,0.),g=v-vec2(.085*s_,0.);
  float him=length((h-vec2(0.,1.62))*vec2(1.05,.9))-.082;him=smin2(him,box2(h-vec2(0.,1.24),vec2(.115,.20))-.045,.05);him=min(him,max(abs(abs(h.x)-.062)-.050-.02*h.y,abs(h.y-.52)-.52));
  float her=length((g-vec2(0.,1.52))*vec2(1.,.88))-.076;her=min(her,length(g-vec2(-.035*s_,1.625))-.050);her=smin2(her,max(abs(g.x)-.075-.02*sin(g.y*9.),abs(g.y-1.22)-.20),.04);float sk=clamp((1.10-g.y)/1.08,0.,1.);her=min(her,max(abs(g.x+.05*sin(a)*sk)-.07-.36*pow(sk,.72)-.012*sin(g.x*60.)*sk,max(g.y-1.10,-g.y+.02)));
  float ar=seg2(v,vec2(-.18*s_,1.36),vec2(-.33*s_-.02,1.30))-.030;ar=min(ar,seg2(v,vec2(-.33*s_-.02,1.30),vec2(.18*s_,1.33))-.022);return vec2(min(him,ar),her);}
/* a shoe print: sole and heel. y points to the toe */
float shoe(vec2 p,float lady){float so=length((p-vec2(0.,.035))*vec2(mix(2.05,2.7,lady),mix(1.,.92,lady)))-.075,he=length(p-vec2(0.,-.078))-mix(.030,.013,lady);return min(so,he);}`,
    wall: `float W=uHalf,T=uP.y,g;vec4 x=N(w*.4),y=N(w*1.7+5.);
/* damask: a woven palmette in each cell of an ogee net, faded, stained, and coming away */
vec2 cs=vec2(.46,.66);vec2 u=w/cs;vec2 best=vec2(9.);float bd=9.;for(int i=0;i<2;i++){vec2 q=fract(u+float(i)*.5)-.5;vec2 v=q*cs;float l=abs(q.x)+abs(q.y);if(l<bd){bd=l;best=v;}}
vec2 v=best;v.x=abs(v.x);float oc=cs.x*.25*(1.+cos(v.y/cs.y*6.2832)),d=abs(v.x-oc)-.0085;d=min(d,abs(v.x-oc+.022)-.0028);
d=min(d,leafB(v-vec2(0.,-.02),.20,.034));for(int i=0;i<4;i++){float a=.50+.52*float(i);d=min(d,leafB(rot(a)*(v-vec2(0.,-.03)),.165-.020*float(i),.024));}d=min(d,leafB(rot(3.1416-.35)*(v-vec2(0.,-.05)),.15,.020));d=min(d,abs(length(v-vec2(.052,-.115))-.026)-.007);d=min(d,length(v-vec2(0.,-.055))-.022);
float fig=ed(d,.0022);float fade=smoothstep(.30,.75,x.b);vec3 ba=mix(vec3(.055,.105,.130),vec3(.095,.140,.145),fade),fi=mix(vec3(.170,.260,.255),vec3(.250,.270,.220),fade);s.al=mix(ba,fi,fig)*(.75+.45*y.b);s.gloss=mix(.12,.65,fig);s.n=normalize(vec3((x.rg-.5)*.14,1.));
s.al=mix(s.al,s.al*vec3(.62,.48,.36),smoothstep(.55,.72,N(vec2(w.x*.55,w.y*.13)).b)*.75);float seam=abs(fract(w.x/.53+.31)-.5)*.53;s.al*=mix(.70,1.,smoothstep(0.,.004,.265-seam));
/* where it has let go of the wall */
{float pe=N(w*vec2(.42,.27)+.77).b*.72+N(w*1.35+.2).b*.28+.055*smoothstep(1.5,3.6,w.y),e=pe-.655;if(e>0.){s.al=vec3(.35,.30,.245)*(.62+.6*y.b);float la=abs(fract(w.y/.052)-.5);if(e>.045){s.al=vec3(.20,.125,.070)*(la<.36?.8+.5*x.a:.12);s.n=normalize(vec3(0.,la<.36?(fract(w.y/.052)-.5)*1.4:0.,1.));}else s.n=normalize(vec3((y.rg-.5)*.6,1.));s.gloss=.05;s.al*=mix(.35,1.,smoothstep(0.,.018,e));}else if(e>-.012){s.al=mix(s.al,vec3(.46,.42,.35),smoothstep(-.012,-.002,e)*.8);s.n=normalize(vec3(.4,.6,1.));}}
/* portraits, hung in a row above the window and in two more on a wide wall */
for(int r=0;r<4;r++){float cy=r==0?T+.60:1.02+.56*float(r-1);if(abs(w.y-cy)>.30)continue;float R=float(r)*10.,i=floor(w.x/PP),cx=(i+.5)*PP;if(r>0){
#if WIDE==1
    float X0=W+FRAME+.05,kk=floor((abs(w.x)-X0)/uSd.w+.5);if(kk<1.)continue;cx=sign(w.x)*(X0+kk*uSd.w);i=kk*sign(w.x)+50.;if(abs(w.x-cx)>.24)continue;
#else
    continue;
#endif
    }float h1_=hi(vec2(i,R+501.)),h2_=hi(vec2(i,R+502.));vec2 q=rot((h2_-.5)*.12)*(w-vec2(cx,cy));bool ov=h1_>.45;vec2 sz=vec2(.128,.168)*(.88+.2*h2_);float fd=ov?(length(q/sz)-1.)*sz.x:box2(q,sz);
  if(fd<.042){if(fd>0.){float t=fd/.042,a=atan(q.y,q.x);s.al=oldgold(w*2.)*(.30+.70*sin(t*3.14))*(.75+.35*step(.0,sin(a*44.)));s.n=normalize(vec3(normalize(q)*(t*2.-1.)*1.1,.9));s.gloss=.9;s.mask=0.;}
    else{vec3 bg=mix(vec3(.040,.030,.020),vec3(.13,.095,.055),smoothstep(.22,.0,length(q-vec2(-.05,.04))));s.al=bg*(.7+.6*N(w*3.).b);s.n=normalize(vec3((N2(w*4.).ba-.5)*.25,1.));s.gloss=.8;float he=length((q-vec2(0.,.040))*vec2(1.15,.90))-.046,sh=length((q-vec2(0.,-.135))*vec2(.82,1.))-.108,nk=box2(q-vec2(0.,-.015),vec2(.018,.03));float hs=h2_;vec3 sk=vec3(.52,.42,.32)*(.75+.5*smoothstep(.04,-.05,q.x));
      vec3 co=h1_<.25?vec3(.13,.020,.024):h1_<.5?vec3(.020,.040,.070):h1_<.75?vec3(.10,.085,.060):vec3(.030,.050,.035);if(sh<0.){s.al=co*(.6+.7*N(w*2.2).b);if(q.y<-.04&&abs(q.x)<.018&&hs<.6)s.al=vec3(.50,.46,.38)*(.7+.4*sin(q.y*300.));if(hs>.75&&length(q-vec2(0.,-.062))<.010)s.al=vec3(.75,.55,.2);}
      if(hs>.35&&hs<.60){float ru=length((q-vec2(0.,-.028))*vec2(1.,2.0));if(ru<.070)s.al=vec3(.56,.52,.44)*(.6+.5*step(0.,sin(atan(q.x,q.y+.028)*30.)));}if(min(he,nk)<0.)s.al=sk;
      vec3 hr=h1_>.6?vec3(.42,.38,.32):vec3(.045,.028,.018);float hd=max(he-.017,-(length((q-vec2(.0,.018))*vec2(1.25,.92))-.043));if(hd<0.&&q.y>.0)s.al=hr;if(hs<.35){float ha=min(box2(q-vec2(0.,.088),vec2(.075,.008)),box2(q-vec2(0.,.118),vec2(.040,.030)));if(ha<0.)s.al=vec3(.018,.014,.014);}
      vec2 ey=vec2(abs(q.x)-.0165,q.y-.038);if(length(ey*vec2(1.,1.55))<.0098){s.al=vec3(.10,.07,.05);s.mask=1.;s.id=hi(vec2(i,R+503.));}if(abs(q.x)<.012&&abs(q.y-.008)<.0022)s.al*=.5;s.al*=1.-.5*smoothstep(.010,.002,abs(N(w*2.1+3.).b-.5));}}
  else{if(w.y>cy&&abs(abs(q.x)-(.20-(q.y-sz.y)*.55)*.45)<.0022&&q.y>sz.y&&q.y<sz.y+.12)s.al=vec3(.25,.18,.09);s.al*=mix(.45,1.,smoothstep(.04,.09,fd));}}
#if WIDE==1
/* the mirror, in place of a window */
{float cx=-(W+FRAME+.05+uSd.w*.5);vec2 q=w-vec2(cx,1.40);float ar=q.y-.62,fd=ar>0.?length(vec2(q.x,ar*.95))-.46:box2(q-vec2(0.,-.06),vec2(.46,.68));if(fd<.085){if(fd>0.){float t=fd/.085;s.al=oldgold(w*1.6)*(.28+.75*sin(t*3.14)*(.7+.3*sin((q.x+q.y)*95.)));s.n=normalize(vec3(normalize(q)*(t*2.-1.)*1.2,.8));s.gloss=1.;s.mask=0.;}
  else{s.al=vec3(.030,.036,.040)*(.7+.7*x.b);float fx=N(w*.8+.4).b*.6+N(w*3.).b*.4;s.al=mix(s.al,vec3(.012,.010,.009),smoothstep(.10,.0,-fd+(.5-fx)*.16));s.n=vec3(0.,0.,1.);s.gloss=.5;s.mask=.55;float cr=min(abs(q.x*.8+q.y-.52+.03*sin(q.x*21.)),abs(q.x*-1.9+q.y-.80));if(cr<.0024&&q.y>.15)s.al=vec3(.35,.38,.40);}}else s.al*=mix(.5,1.,smoothstep(.085,.17,fd));}
#endif
/* white and gold below the rail, plaster garlands at the ceiling */
if(w.y<.43&&s.mask<.5){vec2 ps=vec2(.56,.30),q=vec2((fract(w.x/ps.x+.5)-.5)*ps.x,w.y-.225),e=vec2(ps.x*.5-.045,.115)-abs(q);float m=min(e.x,e.y);s.al=vec3(.36,.335,.285)*(.62+.6*x.b);s.n=normalize(vec3((x.rg-.5)*.15,1.));s.gloss=.35;float cr=smoothstep(.012,.003,abs(N(w*.9+.3).b-.5))*step(.45,x.a);s.al*=1.-.55*cr;if(m>-.012&&m<.012){s.al=oldgold(w)*(.7+.4*sin(m*260.));s.n=normalize(vec3((e.x<e.y?vec2(sign(q.x),0.):vec2(0.,sign(q.y)))*m*-70.,1.));s.gloss=.9;}else if(m>.012)s.al*=.82;
  if(m>.02){vec2 r=vec2(abs(q.x),q.y);float lf=min(leafB(rot(1.25)*r,.11,.016),leafB(rot(.62)*r,.070,.014));lf=min(lf,leafB(rot(2.0)*r,.075,.013));lf=min(lf,length(r)-.016);if(lf<0.){s.al=oldgold(w*2.)*1.05;s.gloss=.9;s.n=normalize(vec3(-sign(q.x)*.2,.5,1.));}}
  if(w.y>.385){s.al=vec3(.38,.35,.30)*(.7+.5*x.b)*mix(.6,1.3,(w.y-.385)/.045);s.n=normalize(vec3(0.,sin((w.y-.385)*140.),.8));}if(w.y<.055){s.al=vec3(.26,.24,.205)*(.6+.6*x.b);}}
if(w.y>T+1.02){float yy=w.y-T-1.02;s.al=vec3(.40,.37,.31)*(.65+.55*x.b);s.mask=0.;s.gloss=.2;float gx=fract(w.x/.62)-.5,ca=yy-.055-.64*gx*gx;float lv=abs(ca)-.026*(.7+.3*sin(w.x*70.));s.n=normalize(vec3(0.,-.4,1.));if(lv<0.){s.al*=1.2;s.n=normalize(vec3(cos(w.x*70.)*.6,ca*20.,.8));}else if(yy>.02)s.al*=.72;if(yy<.018){s.al=oldgold(w);}}else s.al*=mix(.55,1.,smoothstep(0.,.10,T+1.02-w.y));`,
    frame: `/* rocaille: a gilded rope of shells, half its leaf gone to the red clay beneath */
float a=atan(p.y,p.x),ar=a*length(p)*uP.z;vec2 dr=normalize(p+1e-4)*vec2(1.,-1.),tg=vec2(-dr.y,dr.x);vec4 x=N(w*1.4);vec3 g=mix(oldgold(w*1.5),vec3(.30,.075,.040),smoothstep(.62,.76,x.b)*.65);float h,t;vec2 n;
if(k<.18){float q=k/.18;t=fract(ar/.032)-.5;h=arc2(t*2.)*arc2(q*2.-1.);n=dr*(1.-q*2.)+tg*t*2.;}
else if(k<.74){float q=(k-.18)/.56;vec2 v=vec2((fract(ar/.21)-.5)*2.,q);float r=length(vec2(v.x,(v.y-.02)*1.02)),an=atan(v.x,v.y+.12);float fl=abs(sin(an*9.));h=step(r,.95)*(.35+.65*fl)*smoothstep(0.,.3,r);if(r>=.95){float cu=length(vec2(abs(v.x)-1.,v.y-.80));h=.25+.6*smoothstep(.22,.0,abs(cu-.22));}n=tg*cos(an*9.)*sign(sin(an*9.))*.8+dr*(.4-q)*.7;}
else{float q=(k-.74)/.26;h=.35+.65*sin(q*3.14);n=dr*(q*2.-1.)*1.1;h*=.8+.2*sin(ar*150.+q*4.);}
s.al=g*(.22+.90*h);s.n=normalize(vec3(n,.95));s.gloss=.9;`,
    floor: `vec4 x=N(w*.5);float P=.66;vec2 u=w/P,id=floor(u),q=(fract(u)-.5)*P,e=P*.5-abs(q);float m=min(e.x,e.y),g,k;vec2 gr;
/* parquet in woven squares */
if(m<.042){gr=e.x<e.y?w:w.yx;k=id.x*3.+id.y+(e.x<e.y?1.:0.);}else{vec2 r=rot(.7854)*q;vec2 c=r/.118;vec2 ci=floor(c),f=fract(c);bool ho=mod(ci.x+ci.y,2.)<.5;gr=ho?r:r.yx;k=ci.x*1.7+ci.y*2.3+id.x*5.+id.y*7.;float ga=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*.118;m=min(ga,m-.042);}
s.al=timber(gr,k,vec3(.095,.050,.026),vec3(.30,.170,.088),g)*(.72+.42*h1(vec2(k,3.)));s.al*=mix(.30,1.,smoothstep(.0008,.005,abs(m)));s.gloss=1.0;s.n=normalize(vec3((g-.5)*.05+(h1(vec2(k,8.))-.5)*.035,1.,(h1(vec2(k,9.))-.5)*.035));
/* dust, thicker by the wall, worn through where they go round */
float ring=length((w-vec2(0.,1.45))/vec2(1.15,.62));float du=smoothstep(.30,.65,x.b)*.55+.30-.42*exp(-pow((ring-1.)*2.6,2.));du=clamp(du+.25*exp(-w.y*3.),0.,.75);s.al=mix(s.al,vec3(.20,.19,.175)*(.8+.4*N2(w*3.).b),du*.62);s.gloss*=1.-du*.95;s.mask=du;`,
    live: `
if(onWall){if(s.mask>.85){float g=0.;for(int i=0;i<6;i++){float a=uNote[i].y;if(a<0.)continue;g+=smoothstep(.13,.05,abs(s.id-uNote[i].x))*uNote[i].z*smoothstep(0.,.10,a)*exp(-a*.75);}add+=vec3(1.7,1.25,.45)*(g*1.5+dot(wave,vec3(2.)));}
#if WIDE==1
  /* in the glass, and only in the glass */
  else if(s.mask>.4&&s.mask<.7){float cx=-(uHalf+FRAME+.05+uSd.w*.5);vec2 q=w-vec2(cx,.70);if(abs(q.x)<.47){vec3 gl=mix(uHor,uZen,.5)*.10+vec3(.030,.022,.012)*(1.+2.*uMus.w);add+=gl*(.5+.7*smoothstep(.9,.0,abs(q.y-.35)))*vec3(1.,.82,.58);for(int i=0;i<3;i++){float fi=float(i),X=mix(-1.05,1.05,fract(uTime*.11+fi*.37))*(1.-.2*fi),z=.80-.13*fi;vec2 v=(q-vec2(X,.075*fi-.02+.012*abs(sin(uTime*2.35+fi))))/z;if(abs(v.x)>.62||v.y>1.8||v.y<-.05)continue;vec2 d=couple(v,uTime*1.17+fi*2.);float dd=min(d.x,d.y),m=smoothstep(.006,-.006,dd)*(.985-.07*fi);add=mix(add,vec3(.006,.005,.009)+vec3(1.,.66,.30)*.060*pow(smoothstep(-.045,0.,dd),2.)*(1.+uMus.y)+(d.y<d.x?vec3(.030,.006,.012):vec3(0.)),m);s.al*=1.-m;}}}
#endif
  else add+=s.al*wave*step(.5,s.gloss)*2.;}
else{
  /* the waltz: one pair of prints for every note, along the ring they have worn */
  for(int i=0;i<9;i++){float a,z;if(i<6){a=uNote[i].y;z=uNote[i].z;if(a<0.||a>5.)continue;}else{a=mod(uTime,.86)+float(i-6)*.86;z=.26;}float b=uTime-a,t=b*.42+(i<6?0.:2.2),turn=b*1.9;vec2 r=w-vec2(cos(t)*1.05,1.42+sin(t)*.58);if(dot(r,r)>.075)continue;r=rot(turn)*r;float px=uPix*4.;
    float d1=min(shoe(r-vec2(-.055,.085),0.),shoe(r-vec2(.060,.045),0.)),d2=min(shoe(vec2(r.x,-r.y)-vec2(-.045,.095),1.),shoe(vec2(r.x,-r.y)-vec2(.050,.055),1.));float m=smoothstep(px,-px,min(d1,d2)),fd=exp(-a*.8)*smoothstep(0.,.05,a)*z;vec3 co=d1<d2?vec3(.55,.78,1.):vec3(1.,.80,.52);add+=co*m*fd*.62+co*fd*.045*exp(-dot(r,r)*42.);s.al*=1.-.55*m*exp(-a*.4)*z;s.gloss=mix(s.gloss,1.,m*exp(-a*.4)*z);}
  add+=vec3(.5,.48,.42)*s.mask*wave*.55;}`,
    things(x, y, onWall) { if (!onWall) return null; const W = winHalf(), T = viewTop(), PP = .47, i = Math.floor(x / PP), cx = (i + .5) * PP; const X0 = W + .19 + .05, pitch = SHAPES.tall.A * 1.36 + .82, kk = Math.floor((Math.abs(x) - X0) / pitch + .5); for (let r = 0; r < 4; r++) { const cy = r === 0 ? T + .60 : 1.02 + .56 * (r - 1); if (Math.abs(y - cy) > .24 || (r > 0 && kk < 1)) continue; const X = r ? Math.sign(x) * (X0 + kk * pitch) : cx, j = r ? kk * Math.sign(x) + 50 : i; if (Math.abs(x - X) > .20) continue; return { id: `p${r},${j}`, x: X, y: cy, w: .165, h: .235, note: hash2(j, r * 10 + 503), mode: 'sway', sound: 'wood', stay: 1.8 }; }
      if (y < .37 && y > .06) { const j = Math.floor(x / .56 + .5); return { id: 'd' + j, x: j * .56, y: .225, w: .235, h: .115, note: Math.max(0, Math.min(1, .5 + x * .16)), mode: 'press', sound: 'wood' }; } return null; } },

  /* THE DROWNED CABIN. A captain's cabin on the sea bed, still listing the way it settled. Kelp has come up through the boards; each note is a fish, and brings its friends */
  wreck: { night: 0.036, name: 'Drowned cabin', reverb: [2.6, 1500, .95], sound: ['wood', 'splash'], frameW: .19, lamps: [['jelly', 5], ['pearl', 5], ['crystal', 5]], side: { shape: 'round', h: .74, gap: .62 }, skip: '(i)==0.&&(sd)>0.',
    common: PLACE_LIB + `
#define arc2(v) sqrt(max(0.,1.-(v)*(v)))
const float BW=.128;
/* what the sea has done to wood: silver, weed, worm */
vec3 drift(vec2 w,float k,out float g){vec3 c=timber(w,k,vec3(.055,.066,.062),vec3(.40,.365,.285),g);float al=N(w*.55+k*.1).b;return mix(c,vec3(.055,.150,.095)*(.5+1.*g),smoothstep(.56,.74,al)*.7);}
/* bottles: h1_ picks the shape. y from the foot, returns half width */
float bottle(float t,float k){float b=k<.35?mix(.92,1.,smoothstep(0.,.05,t))*(t<.58?1.:mix(1.,.30,smoothstep(.56,.72,t))):k<.65?(t<.62?sqrt(max(0.,1.-pow((t-.31)/.33,2.)))*.98+.05:.24):(t<.66?.80:mix(.80,.36,smoothstep(.64,.76,t)));if(t>.93)b=k<.35?.38:k<.65?.32:.44;return b;}`,
    wall: `float W=uHalf,T=uP.y,g;vec4 x=N(w*.4),y=N(w*1.6);
/* the hull's lining: long strakes, tilted, some sprung, some gone */
vec2 q=rot(.070)*w;q.y+=.020*sin(q.x*1.7);float r=floor(q.y/.205),fy=fract(q.y/.205),jx=q.x/1.9+hi(vec2(r,11.));float pl=floor(jx),k=r*3.+pl*7.;s.al=drift(q.yx*vec2(1.,1.),k,g)*(.70+.45*hi(vec2(r,pl+30.)));float gp=min(fy,1.-fy)*.205,jo=min(fract(jx),1.-fract(jx))*1.9;s.al*=mix(.18,1.,smoothstep(.002,.012,min(gp,jo)));s.n=normalize(vec3((g-.5)*.2,(fy<.08?-1.:fy>.92?1.:0.)*.8+(g-.5)*.35,1.));s.gloss=.45;
if(jo<.055&&jo>.02&&length(vec2(jo-.036,(abs(fy-.5)-.22)*.205))<.0085){s.al=vec3(.12,.27,.21);}
/* great ribs */
for(int i=-3;i<4;i++){float cx=float(i)*1.46+.73*0.+(float(i)<0.?-.35:.35),v=w.x-cx-.050*w.y*1.4;if(abs(v)<.095){float gg;s.al=drift(w,float(i)+40.,gg)*1.05;s.n=normalize(vec3(smoothstep(.060,.095,abs(v))*sign(v)*1.1,(gg-.5)*.3,1.));s.al*=.8+.4*gg;float bo=length(vec2(abs(v)-.0,fract(w.y/.62)*.62-.31));if(bo<.021){s.al=mix(vec3(.13,.30,.24),vec3(.30,.16,.07),step(.5,y.b));s.n=normalize(vec3(v*40.,.4,1.));}}else s.al*=mix(.38,1.,smoothstep(.095,.19,abs(v)));}
/* a rack of bottles over the window, another low down: fiddled so that nothing slid off, and nothing did */
for(int j=0;j<2;j++){float yb=j==0?T+.36:.045;float v=w.y-yb,H=j==0?.40:.30;if(v<-.055||v>H+.06)continue;if(v>H){s.al=drift(w.yx,60.,g);s.n=normalize(vec3(0.,(v-H-.03)*28.,1.));continue;}
  if(v>0.)s.al*=.30;float i=floor(w.x/BW),cx=(i+.5)*BW,h=hi(vec2(i,float(j)*10.+600.)),h2_=hi(vec2(i,float(j)*10.+601.));
  if(v>0.&&h2_>.13){float ht=H*(.60+.32*fract(h2_*7.)),t=v/ht,u=(w.x-cx+(fract(h2_*31.)-.5)*.10*v)/(BW*.40),b=bottle(t,h);if(t<1.&&abs(u)<b){float n=u/b,z=arc2(n);vec3 gl=h2_<.55?mix(vec3(.10,.42,.30),vec3(.16,.40,.46),fract(h*9.)):pal(int(h*5.99));vec3 a=gl*(.55+.45*z+.7*pow(abs(n),3.));a+=s.al*.5;
      float in_=fract(h*17.);if(in_<.24&&t<.52&&t>.05){vec2 c=vec2(n*b,(t-.30)*ht/(BW*.40));float hu=max(-c.y-.52,max(c.y+.24-c.x*c.x*.3,abs(c.x)-.42-.4*(c.y+.4))),sa=max(max(-c.x-.02,c.y-.55),max(-.18-c.y,c.x-.34*(1.-c.y*1.4))),s2=max(max(c.x+.05,c.y-.42),max(-.16-c.y,-c.x-.28*(1.-c.y*1.7)));if(hu<0.)a=vec3(.30,.15,.07);if(min(sa,s2)<0.)a=vec3(.62,.57,.45);}
      else if(in_<.42&&t<.50&&t>.06){float ro=abs(n*b*.9+(t-.28)*.6);if(ro<.20)a=vec3(.60,.52,.36)*(.7+.4*step(.5,fract((t-n*.2)*9.)));}else if(in_<.7&&t<.36)a=mix(a,gl*.45,.7);
      if(t>.955)a=vec3(.30,.19,.10);a+=vec3(.26,.32,.30)*(pow(max(0.,1.-abs(n+.50)*5.),2.)*smoothstep(0.,.06,t)*.9);a=mix(a,vec3(.12,.20,.13),smoothstep(.58,.72,N(w*1.9+h).b)*.55);s.al=a;s.n=normalize(vec3(n*1.2,0.,z+.2));s.gloss=1.35;s.mask=1.;s.id=h;}}
  if(v<.012||abs(v-.072)<.014){float e=v<.012?(v+.022)/.034:(v-.072)/.014;s.al=drift(w.yx,50.+float(j),g)*1.15;s.n=normalize(vec3(0.,e*.8,1.));s.mask=0.;s.gloss=.4;}}
#if WIDE==1
/* the wheel, where it came to rest */
{float X0=W+FRAME+.05+uSd.w*.5;vec2 v=rot(.42)*(w-vec2(X0,1.16));float l=length(v),a=atan(v.y,v.x),p=.7854,b=(abs(mod(a,p)-p*.5));float sp=(p*.5-b)*l;float gg;float hd=sp-(l<.40?.018+.012*sin(l*42.):l>.50?.022+.014*sin((l-.50)*32.):.020);bool on_=l<.68&&hd<0.||abs(l-.44)<.055||l<.115;if(on_){s.al=drift(l>.38&&l<.50?vec2(l,a*.4):rot(a)*v,71.,gg)*vec3(1.7,1.25,.80)*1.5;s.n=normalize(vec3(v/max(l,.01)*(abs(l-.44)<.055?(l-.44)*14.:0.),.9));s.mask=0.;s.gloss=.5;if(l<.075||abs(l-.115)<.010||abs(abs(l-.44)-.050)<.006){s.al=mix(vec3(.55,.36,.14),vec3(.12,.30,.24),smoothstep(.40,.62,y.b));s.gloss=1.;}}else s.al*=mix(.55,1.,smoothstep(0.,.10,abs(abs(l-.44)-.055)));}
#endif
/* barnacles, in colonies, big ones shouldering out the small */
for(int o_=0;o_<2;o_++){float sc=o_==0?.052:.095,co=N(w*.42+.5+float(o_)*.13).b+.16*N(w*1.9).b;if(co<.70)continue;vec2 gq=w/sc+float(o_)*5.7,ci=floor(gq);for(int e=0;e<4;e++){vec2 c2=ci+vec2(float(e%2),float(e/2))-step(fract(gq),vec2(.5));float h=h1(c2+3.);if(h>(co-.665)*7.)continue;vec2 v=gq-c2-.5-(h2(c2)-.5)*.75;float R=.26+.26*h1(c2+9.),a=atan(v.y,v.x),l=length(v)*(1.+.06*sin(a*5.+h*9.));if(l<R){float t=l/R;s.al=mix(vec3(.66,.63,.52),vec3(.34,.36,.31),smoothstep(.4,1.,t))*(.62+.5*abs(sin(a*4.+h*5.)));if(t<.40)s.al=t<.30?vec3(.010,.014,.014):vec3(.72,.70,.58);s.n=normalize(vec3(v/R*(t<.4?-1.:1.4),.7));s.gloss=.1;s.mask=0.;}else if(l<R*1.35)s.al*=.55;}}`,
    frame: `/* a deadlight: bronze gone green, dogged down with eight big nuts, and rusting where it weeps */
float a=atan(p.y,p.x);vec2 dr=normalize(p+1e-4)*vec2(1.,-1.);vec4 x=N(w*1.3),y=N(w*4.);vec3 br=vec3(.66,.42,.17),ve=vec3(.10,.30,.245);float pa=smoothstep(.40,.60,x.b*.7+y.b*.3+(k>.72?.10:0.));float h=k<.22?sin(k/.22*3.14):k<.72?.55:sin((k-.72)/.28*3.14)*.8;float sl=k<.22?cos(k/.22*3.14)*-1.:k>.72?cos((k-.72)/.28*3.14)*-1.:0.;s.al=mix(br,ve,pa)*(.35+.65*h)*(.75+.5*y.a);s.n=normalize(vec3(dr*sl*1.05+(y.rg-.5)*.25,1.));s.gloss=mix(1.1,.25,pa);
float c=floor(a/.7854)+.5,L=length(p)*uP.z;vec2 v=vec2((a-c*.7854)*L,(k-.47)*.19*(L>.7?1.:.55));float hx=max(abs(v.x),abs(v.x)*.5+abs(v.y)*.866)-(L>.7?.034:.018);if(hx<0.){s.al=mix(br,ve,pa*.7)*(length(v)<.014?.5:1.05);s.n=normalize(vec3(v*9.*smoothstep(-.012,0.,hx),1.));s.gloss=.9;}else s.al*=mix(.5,1.,smoothstep(0.,.016,hx));`,
    floor: `vec4 x=N(w*.35),y=N(w*1.1);vec2 q=rot(.06)*w;
/* sand has come in and lies in ripples; the deck shows through */
float rp=q.y*30.+x.b*9.+sin(q.x*2.1+x.a*4.)*1.6,ri=sin(rp);float sand=smoothstep(.34,.50,x.a*.6+y.b*.25+.16*exp(-w.y*1.2)+.02);float b=floor(w.x/.21),f=fract(w.x/.21),g;vec3 dk=drift(w,b+90.,g)*(.55+.4*hi(vec2(b,95.)));dk*=mix(.2,1.,smoothstep(.002,.010,min(f,1.-f)*.21));
vec3 sa=vec3(.42,.36,.255)*(.72+.20*ri+.25*N2(w*4.).b);s.al=mix(dk,sa,sand);s.n=normalize(mix(vec3(0.,1.,0.),vec3(.10*cos(rp)+(N2(w*3.).b-.5)*.35,1.,.62*cos(rp)+(N2(w*3.).a-.5)*.35),sand));s.gloss=mix(.45,.06,sand);
/* coins, a starfish, a plate that never broke */
for(int i=0;i<2;i++){vec2 gq=w/.17+float(i)*4.3,ci=floor(gq);float h=h1(ci+7.);if(h<.10*step(w.y,2.6)){vec2 v=(fract(gq)-.5-(h2(ci)-.5)*.5)*.17;float d=length(v)-.026;if(d<0.){s.al=vec3(.74,.50,.17)*(.7+.5*step(abs(length(v)-.019),.002)+.3*step(length(v),.010));s.n=normalize(vec3((h1(ci+2.)-.5)*.5+v.x*9.*smoothstep(-.008,0.,d),1.,(h1(ci+4.)-.5)*.5));s.gloss=1.4;s.mask=1.;s.id=fract(h*97.);}else s.al*=mix(.6,1.,smoothstep(0.,.016,d));}}
{vec2 v=rot(.5)*(w-vec2(-.72,1.28));float a=atan(v.x,v.y),l=length(v),n=1.2566,f2=abs(mod(a+n*.5,n)-n*.5),d=l-mix(.125,.036,smoothstep(0.,.62,f2));if(d<0.){s.al=mix(vec3(.62,.20,.09),vec3(.80,.42,.20),smoothstep(.10,.0,f2*l*6.))*(.7+.6*step(.6,N2(v*7.).b));s.n=normalize(vec3(v.x*4.,1.,v.y*4.));s.gloss=.2;}else s.al*=mix(.5,1.,smoothstep(0.,.03,d));}
{vec2 v=(w-vec2(.80,1.62))*vec2(1.,1.05);float l=length(v),d=l-.165;if(d<0.&&v.y+.3*v.x<.09){s.al=vec3(.56,.57,.53)*(.85+.2*y.b);float a=atan(v.x,v.y);if(abs(l-.150)<.0055||abs(l-.112)<.0022||(l<.145&&l>.117&&sin(a*22.)>.2)||l<.062&&N(v*3.).b>.5)s.al=vec3(.055,.11,.30);s.n=normalize(vec3(v.x*(l>.11?3.:0.),1.,v.y*(l>.11?3.:0.)));s.gloss=1.2;}else if(d<.03)s.al*=mix(.55,1.,smoothstep(0.,.03,d));}`,
    live: `
{float ca=caustic(w*(onWall?.50:.62)+vec2(0.,onWall?uTime*.02:0.),uTime*.42);vec3 sea=mix(vec3(.05,.42,.50),uHor*1.5,.45)*(.10+.75*uDay)+vec3(.008,.034,.042);s.al*=vec3(.72,1.02,1.03);add+=s.al*sea*ca*(onWall?1.25*(.20+.80*smoothstep(0.,2.8,w.y)):1.05);}
float px=uPix*uCam.z*.8;vec3 lc=uAmb*2.2+textureLod(uI0,uv,0.).rgb*1.1+vec3(.006,.016,.018);
if(onWall){if(s.mask>.85){float g=dot(wave,vec3(1.2));for(int n=0;n<uTugN;n++)g+=smoothstep(.07,.03,length((w-uTug[n].xy)*vec2(1.,.35)))*uTugA[n].x*.9;add+=s.al*g*2.4;}
  /* fish: one for every note, and two that follow it */
  for(int i=0;i<6;i++){float a=uNote[i].y;if(a<0.||a>4.5)continue;float rn=uNote[i].w,dir=rn>.5?1.:-1.,row=fract(rn*7.3);float cy=row>.42?mix(uP.y+.22,uP.y+.80,uNote[i].x):mix(.12,.40,uNote[i].x);
#if WIDE==1
    if(row<.70)cy=mix(.55,2.95,uNote[i].x);
#endif
    float X=(w.x*dir+uHalf*1.25+.3)-(a*.95+.35*(1.-exp(-a*2.2)))-(fract(rn*3.7)*uHalf*.9),Y=w.y-cy-.05*sin(a*1.6+rn*9.);if(abs(X+.20)>.52||abs(Y)>.20)continue;float al_=smoothstep(0.,.25,a)*smoothstep(4.5,3.3,a);vec3 co=pal(i+int(rn*5.));
    for(int j=0;j<3;j++){float fj=float(j),sc=j==0?1.35:.85;vec2 v=(vec2(X,Y)-vec2(j==0?0.:-.23-.09*fj,j==0?0.:j==1?.075:-.070))/sc;float wg=.012*sin(uTime*13.+fj*2.+rn*20.)*smoothstep(.06,-.09,v.x);v.y+=wg;float t=clamp((v.x+.062)/.128,0.,1.),bd=max(abs(v.y)-.033*pow(max(sin(pow(t,.72)*3.1416),0.),.75),abs(v.x-.002)-.064),tl=max(abs(v.y)-.034*clamp((-v.x-.050)/.042,0.,1.),max(v.x+.050,-v.x-.096+.022*(1.-abs(v.y)/.034))),fn=max(abs(v.x+.006+.35*(v.y-.03))-.020*(1.-(v.y-.02)/.030),max(v.y-.050,.018-v.y));float d=min(bd,min(tl,fn))*sc,m=smoothstep(px,-px,d)*al_;if(m<=0.)continue;
      float st=smoothstep(.0035,.001,abs(abs(v.x-.004)-.018))*step(bd,0.);vec3 c=mix(co,vec3(.9),.10)*(lc*1.6*(.6+9.*max(v.y,0.))+.14+.55*uNote[i].z*exp(-a*.9));c=mix(c,vec3(.75,.72,.60)*(lc*1.6+.08),st*.8);if(length(v-vec2(.044,.006))<.0045)c=vec3(.004);c*=mix(.45,1.,smoothstep(0.,-.006,d));s.al*=1.-m;add=mix(add,c,m);}}
  /* kelp: long frilled straps, three to a root, leaning with the swell and away from a hand */
  for(int i=0;i<6;i++){float fi=float(i),se=i%2==0?-1.:1.,j=floor(fi*.5),bx=se*(j<1.?1.07:j<2.?uHalf+.40:uHalf+1.62)+.06*sin(fi*5.),H=j<1.?.92:1.75+.5*fract(fi*.618);if(w.y>H||abs(w.x-bx)>.60)continue;float pu=0.;for(int n=0;n<4;n++){float a=uPk[n].w;if(a<0.||a>2.6)continue;float dx=bx-(uPk[n].x-uP.x);pu+=sign(dx)*.22*exp(-dx*dx*1.3)*sin(min(a*2.2,3.1416));}
    for(int k=0;k<3;k++){float fk=float(k),h_=H*(k==0?1.:k==1?.74:.55),t=w.y/h_;if(t>1.)continue;float sw=(.15*sin(uTime*.62+fi*1.9+fk*.8-t*2.2)+.05*sin(uTime*1.31+fi+fk*2.-t*4.)+pu)*t*t+(fk-1.)*.17*sin(t*1.5)+.030*sin(t*9.+fi+fk);
      float X=w.x-bx-sw,hw_=.050*pow(max(sin(clamp(t*.97+.03,0.,1.)*3.1416),0.),.45)*(1.-.45*t),fr=.0085*sin(w.y*62.+fi*3.+fk-uTime*.8)*smoothstep(0.,.1,t),d=abs(X)-hw_-fr*sign(X),m=smoothstep(px,-px,d);float sh=smoothstep(.045,0.,d)*(1.-m);s.al*=1.-.38*sh;add*=1.-.38*sh;if(m<=0.)continue;
      float u=X/max(hw_,.004);vec3 c=mix(vec3(.070,.085,.022),vec3(.36,.27,.060),.25+.5*t+.20*sin(w.y*62.+fi*3.+u*2.))*(.75+.35*u*(sw>0.?1.:-1.));c*=1.+.9*smoothstep(.16,.04,abs(u))-.35*smoothstep(.55,1.,abs(u));c+=vec3(.10,.09,.03)*smoothstep(.0,-.004,d)*smoothstep(-.010,-.004,d);float bl=length(vec2(abs(X)-hw_*.62,(fract(w.y/.15+fk*.3)-.5)*.15))-.0105;if(bl<0.)c=vec3(.42,.34,.10);
      s.al*=1.-m;add=mix(add,c*(lc*2.0+wave*1.8)*(1.+.5*uMus.w),m);}}
}else add+=s.al*s.mask*vec3(1.,.8,.4)*(uMus.z*.25+dot(wave,vec3(1.3)));`,
    things(x, y, onWall) { if (!onWall) return null; const T = viewTop(); for (let j = 0; j < 2; j++) { const v = y - (j ? .045 : T + .36), H = j ? .30 : .40; if (v < .01 || v > H) continue; const i = Math.floor(x / .128), h = hash2(i, j * 10 + 600), h2 = hash2(i, j * 10 + 601); if (h2 <= .13) return null; const ht = H * (.60 + .32 * ((h2 * 7) % 1)); if (v > ht + .04) return null; return { id: `b${j},${i}`, x: (i + .5) * .128, y: (j ? .045 : T + .36) + .012 + ht / 2, w: .055, h: ht / 2 + .012, note: 1 - ht / H + .5 * h, mode: 'pop', sound: 'crystal', stay: 1.5 }; } return null; } },

  /* DECK NINE. The night shift on a very old ship. The wall is a playing instrument: ten thousand keys, and the music moves across them as it is played */
  deck: { name: 'Deck nine', reverb: [2.2, 4200, .75], sound: ['concrete', 'concrete'], frameW: .20, lamps: [['world', 5], ['moon', 5], ['crystal', 5]], side: { shape: 'round', h: .86, gap: .66 }, skip: '(i)==0.&&(sd)>0.',
    common: PLACE_LIB + `
const float KX=.066,KY=.058;
float rbox(vec2 p,vec2 b,float r){return box2(p,b-r)-r;}
/* where the keys are: the desk under the window, the bank over it. gives the row, or -1 */
float bankRow(vec2 w,float T,out float y0){y0=.105;if(w.y>.105&&w.y<.105+KY*4.)return floor((w.y-.105)/KY);y0=T+.34;if(w.y>y0&&w.y<y0+KY*5.)return floor((w.y-y0)/KY)+10.;return -1.;}`,
    wall: `float W=uHalf,T=uP.y;vec4 x=N(w*.4),y=N(w*2.2);float y0,r=bankRow(w,T,y0);vec3 cream=vec3(.40,.365,.300),burnt=vec3(.52,.17,.045),slate=vec3(.075,.085,.105);
/* padded wall: quilted hide in long capsules */
vec2 ps=vec2(.74,.52),q=w-vec2(0.,.47);float ro=floor(q.y/ps.y);vec2 u=vec2(q.x+mod(ro,2.)*ps.x*.5,q.y);vec2 id=floor(u/ps),f=(fract(u/ps)-.5)*ps;float d=rbox(f,ps*.5-.012,.10);s.al=cream*(.72+.35*x.b)*(.93+.14*y.b);float pu=smoothstep(-.13,0.,d);vec2 nn=normalize(f/ps+1e-4)*pu*.95;s.n=normalize(vec3(nn+(N2(w*2.6).ba-.5)*.10,1.));s.gloss=.55;
if(d>0.){s.al=slate*.55;s.n=vec3(0.,0.,1.);s.gloss=.2;}else{float st=abs(d+.026);if(st<.0022&&fract((abs(f.x)>abs(f.y)*1.4?w.y:w.x)*52.)<.62)s.al*=1.45;s.al*=mix(.45,1.,smoothstep(0.,-.020,d));float ch=hi(id+80.);if(ch>.86)s.al*=burnt/cream*1.25;vec2 dm=vec2(abs(f.x)-.17,f.y);float bt=length(dm);if(bt<.055){s.al*=mix(.55,1.,smoothstep(.0,.055,bt));s.n=normalize(vec3(s.n.xy-dm*9.*smoothstep(.055,.01,bt),1.));if(bt<.011){s.al=burnt*1.1;s.n=normalize(vec3(dm*50.,1.));}}
  if(ch<.10&&f.y<-.05&&abs(f.x)<.2){vec2 c=vec2(f.x,f.y+.135)/.016;float gl=step(.45,hi(floor(c)+id*9.+300.))*step(abs(fract(c.x)-.5),.38)*step(abs(fract(c.y)-.5),.38)*step(abs(c.y),1.5)*step(abs(c.x),7.);s.al=mix(s.al,burnt*.8,gl*.8);}}
s.al*=1.-.30*smoothstep(.54,.70,N(vec2(w.x*.8,w.y*.16)).b);
/* stripe and pipe between wall and bank */
if(w.y>T+.18&&w.y<T+.70||w.y<.43){float base=w.y<.43?0.:T+.18,H=w.y<.43?.43:.52,v=w.y-base;s.al=slate*(.8+.5*x.b);s.n=normalize(vec3(0.,(v<.02?-.8:v>H-.02?.8:0.),1.));s.gloss=.75;
  if(v>H-.045&&v<H-.012){s.al=burnt*(.8+.4*x.b);s.n=normalize(vec3(0.,(v-H+.028)*34.,1.));}
  float pa=1.24,px_=(fract(w.x/pa+.5)-.5)*pa,pe=pa*.5-abs(px_);if(pe<.0035)s.al*=.25;vec2 sc=vec2(pe-.026,min(v-.022,H-.066-v));if(length(sc)<.0085){s.al=vec3(.42,.42,.44);s.n=normalize(vec3(sc*60.,1.));if(abs(sc.x+sc.y)<.0018)s.al*=.2;}
  if(r>-.5){float c=floor(w.x/KX);vec2 g=vec2((fract(w.x/KX)-.5)*KX,(fract((w.y-y0)/KY)-.5)*KY);float h=hi(vec2(c,r+700.)),kd=rbox(g,vec2(KX,KY)*.5-.0055,.008);bool gap=hi(vec2(floor(c/7.),floor(r/10.)+720.))<.16;
    if(gap){float gc=(floor(c/7.)+.5)*7.*KX,gy=y0+(r>9.?2.5:2.)*KY;vec2 e=vec2(w.x-gc,w.y-gy);float kn=hi(vec2(floor(c/7.),730.));if(kn<.5){for(int i=0;i<2;i++){vec2 z=e-vec2((float(i)-.5)*.205,0.);float l=length(z),R=.086;if(l<R){float a=atan(z.x,z.y);s.al=vec3(.030,.032,.034);s.gloss=1.6;if(l>R-.012){s.al=vec3(.46,.45,.43);s.n=normalize(vec3(z/R*(l>R-.006?.9:-.9),.8));}else if(abs(a)<2.3){float ti=abs(fract(a*4.7)-.5);if(l>.056&&l<.068&&ti>.40)s.al=vec3(.70,.66,.52);if(l>.050&&l<.053||(l>.056&&l<.068&&a>1.45))s.al=a>1.45?burnt*1.3:vec3(.70,.66,.52);}
          float na=-1.2+2.2*hi(vec2(c*0.+floor(c/7.),float(i)+740.));vec2 nd=vec2(sin(na),cos(na));if(abs(dot(z,vec2(nd.y,-nd.x)))<.0032&&dot(z,nd)>0.&&l<.060)s.al=vec3(.85,.20,.05);if(l<.012)s.al=vec3(.25);}}}
      else{for(int i=0;i<5;i++){vec2 z=e-vec2((float(i)-2.)*.082,0.);if(abs(z.x)<.0055&&abs(z.y)<KY*1.75)s.al=vec3(.012);float ky=(hi(vec2(floor(c/7.),float(i)+750.))-.5)*KY*2.4;float kk=rbox(z-vec2(0.,ky),vec2(.024,.016),.006);if(kk<0.){s.al=i==2?burnt:vec3(.44,.42,.38);s.n=normalize(vec3(0.,(z.y-ky)*50.,1.));if(abs(z.y-ky)<.0022)s.al=vec3(.03);s.gloss=.6;}else if(kk<.008)s.al*=.5;}}}
    else if(kd<0.){vec3 pc=pal(int(h*5.99));s.al=mix(mix(vec3(.30,.29,.27),pc,.62),vec3(dot(pc,vec3(.33))),.12)*(.40+.25*h);float ed_=smoothstep(-.010,0.,kd);s.n=normalize(vec3(normalize(g+1e-4)*ed_*1.0,1.));s.al*=1.+.35*smoothstep(.0,.02,g.y);s.gloss=1.1;s.mask=1.;s.id=h;}else s.al*=.35;}
}
#if WIDE==1
/* a round screen, watching the dark */
{float X0=W+FRAME+.05+uSd.w*.5;vec2 v=w-vec2(X0,uSd.z);float l=length(v);if(l<.60){if(l>.47){float t=(l-.47)/.13;s.al=cream*1.05*(.8+.3*x.b);s.n=normalize(vec3(v/l*(t<.3?-1.:t>.75?1.:0.)*.9,1.));s.gloss=.9;float a=atan(v.y,v.x),b=(fract(a*1.2732)-.5)*l*.7854;if(length(vec2(b,l-.545))<.013){s.al=vec3(.38);}if(t<.12)s.al=vec3(.02);s.mask=0.;}else{s.al=vec3(.006,.016,.012);s.n=normalize(vec3(v*.6,1.));s.gloss=1.5;s.mask=.55;}}else s.al*=mix(.45,1.,smoothstep(.60,.70,l));}
#endif`,
    frame: `/* a port: rubber, a machined ring, and an orange collar with its warnings worn half away */
float a=atan(p.y,p.x),L=length(p)*uP.z;vec2 dr=normalize(p+1e-4)*vec2(1.,-1.);vec4 x=N(w*1.2);
if(k<.16){s.al=vec3(.020)*(.7+.6*x.b);float q=k/.16;s.n=normalize(vec3(dr*(q*2.-1.)*1.2,.7));s.gloss=.45;}
else if(k<.46){float q=(k-.16)/.30;s.al=vec3(.44,.44,.46)*(.72+.35*N(vec2(a*1.6,k*.4)).b);s.n=normalize(vec3(dr*(q<.12?-1.:q>.88?1.:.0),.9));s.gloss=1.3;float b=(fract(a*3.8197)-.5)/3.8197*L;float rr=length(vec2(b,(q-.5)*.060));if(rr<.017){s.al=vec3(.30,.30,.32);s.n=normalize(vec3(b*30.,(q-.5)*2.,1.));float hx=max(abs(b),abs(b)*.5+abs((q-.5)*.060)*.866);if(hx<.0075)s.al=vec3(.02);}else if(rr<.021)s.al*=.4;}
else{float q=(k-.46)/.54;s.al=vec3(.50,.155,.040)*(.72+.42*x.b);float wr=smoothstep(.58,.72,N(w*2.1).b);s.al=mix(s.al,vec3(.33,.30,.27),wr*.7);s.n=normalize(vec3(dr*(q<.15?-.9:q>.85?.9:0.),1.));s.gloss=.6;float ha=fract(a*.6366+.25);if(ha<.22&&q>.28&&q<.72){float st=fract(a*L*9.+q*1.2);s.al=mix(s.al,st<.5?vec3(.62,.56,.42):vec3(.03),.8*(1.-wr));}}
s.al*=mix(.5,1.,smoothstep(0.,.05,abs(k-.16)))*mix(.5,1.,smoothstep(0.,.04,abs(k-.46)));`,
    floor: `vec4 x=N(w*.5);vec2 q=w/vec2(.62,.62);vec2 id=floor(q),f=(fract(q)-.5)*.62;float m=.31-max(abs(f.x),abs(f.y));s.al=vec3(.085,.088,.098)*(.7+.5*x.b);s.gloss=1.05;s.n=vec3(0.,1.,0.);vec2 st=fract(w/.062)-.5;float l=length(st);if(m>.03&&hi(id+vec2(33.,44.))>.22){if(l<.30){s.al*=1.35;s.n=normalize(vec3(st.x*smoothstep(.12,.30,l)*2.2,1.,st.y*smoothstep(.12,.30,l)*2.2));}}else if(m>.03){float sl=abs(fract(w.y/.044)-.5);s.al=sl<.20?vec3(.006):vec3(.16,.16,.17);s.n=normalize(vec3(0.,1.,(fract(w.y/.044)-.5)*1.5));}else if(m<.004)s.al*=.2;else{s.al=vec3(.14,.14,.15)*(.8+.4*x.b);if(length(vec2(abs(f.x)-.295,abs(f.y)-.295))<.007)s.al*=2.2;}
/* wayfinding: lines let into the floor */
float ln=min(abs(w.y-.40),abs(w.y-.445));float tr=abs(w.x-.0);if(ln<.010){s.al=vec3(.30,.28,.24);s.mask=1.;s.id=w.y>.42?.75:.25;s.gloss=1.4;}s.al*=1.-.35*smoothstep(.55,.72,N(w*.33+.2).b);`,
    live: `
if(onWall){if(s.mask>.85){float y0,r=bankRow(w,uP.y,y0),c=floor(w.x/KX),hx=(c+.5)*KX,cp=fract(hx/2.6+.5),rw=r>9.?r-10.:r,h=s.id,g=0.;
    for(int i=0;i<6;i++){float a=uNote[i].y;if(a<0.)continue;float dx=abs(cp-uNote[i].x);dx=min(dx,1.-dx)*2.6/KX;float ht=uNote[i].z*5.4*exp(-a*1.5)-dx*1.15;g+=smoothstep(-.4,.5,ht-rw)*exp(-a*.55);float ru=abs(dx-a*9.);g+=.40*smoothstep(1.2,.2,ru)*exp(-a*1.9)*step(rw,1.5+h*2.);}
    float id_=step(.90,h1(vec2(c,r)+floor(uTime*.22+h*3.)))*.30*(.6+.4*sin(uTime*2.+h*40.));float tch=0.;for(int n=0;n<uTugN;n++)tch+=smoothstep(.05,.03,length(w-uTug[n].xy))*uTugA[n].x;
    vec3 pc=pal(int(h*5.99));pc=pc/max(max(pc.r,pc.g),max(pc.b,.1));vec2 e=vec2((fract(w.x/KX)-.5),(fract((w.y-y0)/KY)-.5));float bl=1.-.55*dot(e,e)*4.;add+=pow(pc+.03,vec3(1.3))*bl*(min(g,1.5)*1.25+id_+tch*1.7+dot(wave,vec3(1.1)));}
#if WIDE==1
  else if(s.mask>.4&&s.mask<.7){float X0=uHalf+FRAME+.05+uSd.w*.5;vec2 v=w-vec2(X0,uSd.z);float l=length(v),a=atan(v.y,v.x),px=.0016;if(l<.47){vec3 ph=vec3(.16,1.,.52);float sw=fract((-a-uTime*.55)/6.2832),g=.030*step(fract(w.y*170.),.6);for(int i=1;i<5;i++)g=max(g,.20*smoothstep(.0028,.0008,abs(l-.11*float(i))));g=max(g,.10*smoothstep(.0025,.0008,min(abs(v.x),abs(v.y))));g+=.42*pow(1.-sw,9.);add+=ph*g*.65;
      for(int i=0;i<4;i++){float fi=float(i),R=.11*(fi+1.),t=uTime*(.33/(fi+1.))+fi*2.1;vec2 c=vec2(cos(t),sin(t))*R;float d=length(v-c);add+=mix(ph,pal(i),.6)*(1.2*smoothstep(.013+.003*fi,.011+.003*fi,d));}
      for(int i=0;i<6;i++){float na=uNote[i].y;if(na<0.)continue;float an=uNote[i].w*6.283;vec2 c=vec2(cos(an),sin(an))*(.08+.36*uNote[i].x);float d=length(v-c);add+=vec3(.9,1.,.55)*uNote[i].z*exp(-na*.8)*(1.3*smoothstep(.009,.006,d)+.5*smoothstep(.004,.0,abs(d-na*.10)));}
      add+=vec3(1.)*.022*smoothstep(.25,.0,length((v-vec2(-.16,.20))*vec2(1.,1.8)));}}
#endif
  else add+=s.al*wave*.8;}
else if(s.mask>.85){float d=s.id>.5?1.:-1.,p=fract(w.x*.5*d-uTime*.16);vec3 pc=s.id>.5?vec3(1.,.42,.10):vec3(.25,.70,1.);add+=pc*(.16+.10*uMus.w+.75*pow(p,14.)*(.5+uMus.x)+dot(wave,vec3(1.)));}
else add+=s.al*wave*.9;`,
    things(x, y, onWall) { if (!onWall) return null; const T = viewTop(), KX = .066, KY = .058; let r = -1, y0 = .105; if (y > .105 && y < .105 + KY * 4) r = Math.floor((y - .105) / KY); else { y0 = T + .34; if (y > y0 && y < y0 + KY * 5) r = Math.floor((y - y0) / KY) + 10; } if (r < 0) return null; const c = Math.floor(x / KX); if (hash2(Math.floor(c / 7), Math.floor(r / 10) + 720) < .16) return null; const cx = (c + .5) * KX; return { id: `k${c},${r}`, x: cx, y: y0 + ((r % 10) + .5) * KY, w: KX / 2, h: KY / 2, note: ((cx / 2.6 + .5) % 1 + 1) % 1, mode: 'press', sound: 'crystal', stay: .9 }; } },

});
/* windows that have found a better home in the new places: room, view, hour */
const MOVES = { nighttrain: ['sleeper', 'cosmos', 22.5], nearlyhome: ['sleeper', 'storm', 22.8], onewindow: ['sleeper', 'city', 2.4], ringroad: ['sleeper', 'storm', 19.6], caravan: ['sleeper', 'desert', 19.3], leviathan: ['wreck', 'reef', 1.5], chest: ['wreck', 'sea', 9.6], sub: ['wreck', 'reef', 12], below: ['wreck', 'reef', 15], bayking: ['wreck', 'storm', 16], orrery: ['clockwork', 'cosmos', 22], hourglass: ['clockwork', 'desert', 17.5], bluebox: ['clockwork', 'cosmos', 20], impossible: ['clockwork', 'desert', 16], watch: ['clockwork', 'city', 22.5], pawn: ['ballroom', 'autumn', 19.8], hallway: ['ballroom', 'storm', 3], curtain: ['ballroom', 'storm', 1], hillhouse: ['ballroom', 'autumn', 22], teethwood: ['ballroom', 'winter', 20.4], jazzage: ['ballroom', 'city', 21.4], kite: ['theatre', 'garden', 11], bigwheel: ['theatre', 'sea', 20.8], harlequin: ['theatre', 'city', 19.6], encore: ['theatre', 'city', 22.4], greatwave: ['theatre', 'sea', 10], grin: ['theatre', 'garden', 21.6], spaceman: ['deck', 'cosmos', 2], paledot: ['deck', 'cosmos', 3.4], slab: ['deck', 'cosmos', 5.6], duel: ['deck', 'cosmos', 4], twinsuns: ['deck', 'desert', 19], dominion: ['deck', 'cosmos', 18], stones: ['deck', 'cosmos', 6], prism: ['glassworks', 'cosmos', 12], quarry: ['glassworks', 'autumn', 13.5], potions: ['glassworks', 'storm', 20], geode: ['glassworks', 'falls', 2], gem: ['glassworks', 'cosmos', 3], tulip: ['glassworks', 'garden', 15.8] };
