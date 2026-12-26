/* The rooms. Each one describes its wall, frame and floor as materials (painted once, see room.js), and what stirs in it (live, every frame).
   See BRIEF.md for the full contract. */
/* What the painters share. Everything here runs once per scene, or not at all if a room does not call it. */
const KIT = `
float kBox(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float kSeg(vec2 p,vec2 a,vec2 b){vec2 e=b-a;return length(p-a-e*clamp(dot(p-a,e)/dot(e,e),0.,1.));}
float kEll(vec2 p,vec2 r){float k=length(p/r);return (k-1.)*min(r.x,r.y);}
/* soft edge about d=0, w metres wide: 1 inside */
float kIn(float d,float w){return smoothstep(w,-w,d);}
/* metres outside the edge of the glass, whatever shape the window is */
float kWin(vec2 w){vec2 p=toP(vec3(w.x+uP.x,w.y,0.)),e=clamp(p,vec2(-.48),vec2(uA+.48,1.48));return (texture(uE,(e+.5)/vec2(uA+1.,2.)).r+length(p-e))*uP.z;}
vec2 kWinN(vec2 w){float e=.02;return normalize(vec2(kWin(w+vec2(e,0.))-kWin(w-vec2(e,0.)),kWin(w+vec2(0.,e))-kWin(w-vec2(0.,e)))+1e-5);}
bool kRound(){return uA>.99&&uA<1.01&&texture(uE,vec2(.5)/vec2(uA+1.,2.)).r>.1;}
/* how far round the outline you are, in metres clockwise from the top, so ornament can march along any window. kLap: half the whole way round */
float kRun2(vec2 v,float A,float P,bool rnd,out float lap){float h=A*P*.5,C=.3927,sg=v.x<0.?-1.:1.,ax=abs(v.x),lo=-v.y-P*.5,up,s;
  if(rnd){lap=3.14159*h;return atan(v.x,v.y)*h;}
  if(A>.735&&A<.745){lap=3.14159*h*1.17;return atan(v.x/h,v.y/(P*.5))*h*1.17;}
  if(A>1.15&&A<1.16){float e=.57735*P,n=floor(atan(v.x,v.y)/1.0472+.5),a=n*1.0472;lap=3.*e;return n*e+dot(v,vec2(cos(a),-sin(a)));}
  if(A>.595&&A<.605){up=2.0944*h;s=P*.5-1.7321*h;if(v.y>s)return lap=up+s+P*.5+C+h,sg*(1.0472-atan(v.y-s,ax+h))*2.*h;}
  else if(A>.695&&A<.705){up=1.5708*h;s=P*.5-h;if(v.y>s)return lap=up+s+P*.5+C+h,atan(v.x,v.y-s)*h;}
  else{up=h+C;s=P*.5;if(v.y>s)return lap=up+s+P*.5+C+h,ax<h?v.x:sg*(h+atan(ax-h,v.y-s)*.25);}
  lap=up+s+P*.5+C+h;if(lo<0.)return sg*(up+s-v.y);if(ax>h)return sg*(up+s+P*.5+atan(lo,ax-h)*.25);return sg*(up+s+P*.5+C+h-ax);}
float kLap;
float kRun(vec2 p,vec2 w){bool sd=abs(w.x)>uHalf+FRAME+.01&&WIDE==1&&length(p)<1.2;float A=sd?uSd.x*2./uSd.y:uA,P=sd?uSd.y:uP.z;return kRun2(vec2(p.x,-p.y)*P,A,P,A>.99&&A<1.01&&(sd||kRound()),kLap);}
/* the same for any point of the wall, always about the main window */
float kRunW(vec2 w){return kRun2(vec2(w.x,w.y-uP.y+uP.z*.5),uA,uP.z,kRound(),kLap);}
/* the width of a cell near c metres that fits a whole number of times round */
float kCell(float c){return kLap/max(1.,floor(kLap/c+.5));}
/* how near the finger is, fading over r metres */
float kTouch(vec2 w,float plane,float r){float m=0.;for(int i=0;i<uTugN;i++){if(uTugA[i].z!=plane)continue;m=max(m,uTugA[i].x*(1.-length(w-uTug[i].xy)/r));}return max(m,0.);}
/* the finger is on this spot (0..1) */
float kHeld(vec2 w,float plane){float m=0.;for(int i=0;i<uTugN;i++){if(uTugA[i].z!=plane)continue;vec2 v=abs(w-uTug[i].xy)-uTug[i].zw;if(max(v.x,v.y)<0.)m=max(m,uTugA[i].x);}return m;}
`;
const STONE = `
/* courses of cut stone: shade, with a bevelled normal */
vec3 stone(vec2 w,vec2 sz,float rough,out vec3 n,out float id){float r=floor(w.y/sz.y);vec2 u=vec2(w.x/sz.x+mod(r,2.)*.5+h1(vec2(r,3.))*.22,w.y/sz.y),f=abs(fract(u)-.5)*sz,c=floor(u);id=h1(c+.7);float j=min(sz.x*.5-f.x,sz.y*.5-f.y);vec4 x=N(w*.55+h1(c)),y=N2(w*.8);vec2 bv=(fract(u)-.5)*smoothstep(.035,.0,j)*2.;n=normalize(vec3((y.ba-.5)*rough+(x.rg-.5)*.5+bv*.8,1.));return vec3((.60+.55*x.b)*(.80+.34*id)*mix(.34,1.,smoothstep(.003,.016,j)));}`;
/* a moulded frame: how many rolls across it */
const MOULD = (col, rolls) => `float a=k*3.14159*${rolls.toFixed(1)},pr=abs(sin(a));s.al=${col}*(.50+.75*pr);s.n=normalize(vec3(normalize(p+1e-4)*vec2(1.,-1.)*cos(a)*.9,1.));s.gloss=.3;`;
/* where the glass is, for things(): half width, top, bottom, height, all in metres and in step with uHalf and uP in the painters */
const glassAt = () => { const a = Render.g.A, P = Math.min(2.4, 2.9 / a); return { a, P, half: a * P / 2, top: .46 + P, low: .46, shape: Render.edgeKey }; };
/* metres from the edge of the glass, the same as kWin() */
const winAt = (x, y) => { const g = glassAt(); return nearestOn(outline(g.shape), x / g.P + g.a / 2, (g.top - y) / g.P).d * g.P; };
/* a point on a track that follows the outline of the glass, off metres outside it; u runs 0 to 1 clockwise from the top. Lamps may ride it */
const tracks = {};
const ringAt = (u, off) => {
  const g = glassAt(), key = g.shape + g.a + ',' + off; let T = tracks[key];
  if (!T) { T = []; for (let i = 0; i < 360; i++) { const a = i / 360 * TAU, s = Math.sin(a), c = Math.cos(a); let lo = Math.min(g.half, g.P / 2) * .8, hi = 3; for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2, x = s * m, y = g.top - g.P / 2 + c * m, inside = inShape(outline(g.shape), x / g.P + g.a / 2, (g.top - y) / g.P); if (inside || winAt(x, y) < off) lo = m; else hi = m; } T.push([s * lo, g.top - g.P / 2 + c * lo]); } let d = 0; T = T.map((p, i) => { const q = T[(i + 1) % 360]; const o = [p[0], p[1], d]; d += Math.hypot(q[0] - p[0], q[1] - p[1]); return o; }); T.push([T[0][0], T[0][1], d]); tracks[key] = T; }
  const d = (u - Math.floor(u)) * T[360][2]; let i = 0, j = 360; while (j - i > 1) { const m = (i + j) >> 1; if (T[m][2] <= d) i = m; else j = m; } const k = (d - T[i][2]) / Math.max(1e-6, T[i + 1][2] - T[i][2]); return { x: T[i][0] + (T[i + 1][0] - T[i][0]) * k, y: T[i][1] + (T[i + 1][1] - T[i][1]) * k };
};
/* how far round the glass a point is, in metres: the same as kRunW() */
const runAt = (x, y) => {
  const g = glassAt(), h = g.half, P = g.P, C = .3927, vy = y - g.top + P / 2, sg = x < 0 ? -1 : 1, ax = Math.abs(x), lo = -vy - P / 2, at = Math.atan2; let up, s;
  if (g.shape === 'round') return at(x, vy) * h; if (g.shape === 'oval') return at(x / h, vy / (P / 2)) * h * 1.17;
  if (g.shape === 'hex') { const e = .57735 * P, n = Math.floor(at(x, vy) / 1.0472 + .5), a = n * 1.0472; return n * e + x * Math.cos(a) - vy * Math.sin(a); }
  if (g.shape === 'gothic') { up = 2.0944 * h; s = P / 2 - 1.7321 * h; if (vy > s) return sg * (1.0472 - at(vy - s, ax + h)) * 2 * h; }
  else if (g.shape === 'arch') { up = 1.5708 * h; s = P / 2 - h; if (vy > s) return at(x, vy - s) * h; }
  else { up = h + C; s = P / 2; if (vy > s) return ax < h ? x : sg * (h + at(ax - h, vy - s) * .25); }
  return lo < 0 ? sg * (up + s - vy) : ax > h ? sg * (up + s + P / 2 + at(lo, ax - h) * .25) : sg * (up + s + P / 2 + C + h - ax);
};
const ROOM_ART = {
  /* The chapel. One gilded vine is painted over the whole wall, and paints itself again each time you come; a bird sits in every curl of it and sings when its note is played */
  chapel: { name: 'Chapel', lamps: [['candle', 8], ['votive', 12], ['censer', 3], ['candelabra', 3]], side: { shape: 'gothic', h: 1.12, gap: .54 }, sound: ['stone', 'stone'], frameW: .20,
    common: KIT + STONE + `
const float SC=.62;
float chp_top(){return uP.y+FRAME+.02;}
/* which curl of the vine a point belongs to: xy its middle, zw its own numbers */
vec4 chp_curl(vec2 w){float y0=chp_top();float row=floor((w.y-y0)/SC),ox=.5;vec2 c=vec2((floor(w.x/SC+ox)-ox+.5)*SC,y0+(row+.5)*SC);return vec4(c,floor(w.x/SC+ox),row);}
/* a bird, looking right, about 1 long: x distance, y which part (0 body 1 wing 2 beak 3 eye 4 leg) */
vec2 chp_bird(vec2 p,float up){vec2 h=p-vec2(.21,.17+up*.05);float bd=kEll(rot(-.42)*(p-vec2(-.02,-.02)),vec2(.27,.155)),hd=length(h)-.105,tl=max(abs((rot(.36)*(p+vec2(.33,.15))).y)-.040-.10*max(0.,-(p.x+.36)),max(-p.x-.60,p.x+.18));vec2 r=vec2(min(min(bd,hd),tl),0.);
  float wg=kEll(rot(-.62)*(p-vec2(-.09,-.005)),vec2(.20,.085));if(wg<0.)r=vec2(max(r.x,-1.),1.);vec2 b=h-vec2(.085,.0);b=rot(-.5*up)*b;float bk=max(abs(b.y-.012*up)-.034*(1.-b.x/.13)-.0,max(-b.x,b.x-.13));if(bk<r.x)r=vec2(bk,2.);if(length(h-vec2(.030,.022))<.021)r=vec2(-.1,3.);
  float lg=min(kSeg(p,vec2(.0,-.15),vec2(.03,-.30)),kSeg(p,vec2(.07,-.13),vec2(.10,-.29)))-.010;if(lg<r.x)r=vec2(lg,4.);return r;}`,
    wall: `
vec4 x=N(w*.21),y2=N2(w*.6),f1=N(w*.83+x.rg*.2);float y0=chp_top(),d=kWin(w)-FRAME;
/* plaster gone the green of old copper, laid in day-long patches, worn through to the stone in places */
vec3 gr=mix(vec3(.022,.080,.088),vec3(.055,.150,.145),x.b*.65+f1.b*.45);s.al=gr;s.n=normalize(vec3((x.rg-.5)*.45+(f1.rg-.5)*.20+(y2.ba-.5)*.14,1.));s.gloss=.22;s.mask=0.;s.id=0.;
vec4 C=chp_curl(w);vec2 v=w-C.xy;float hnd=mod(C.z+C.w,2.)<.5?1.:-1.;vec2 q=vec2(v.x*hnd,v.y);float r=length(q),a=atan(q.y,q.x);
vec3 gold=vec3(.90,.595,.205)*(.62+.55*f1.b);float vn=9.,along=0.,lf=9.;vec2 ln=vec2(0.);
/* the stem comes in at the side of its square and winds in towards the bird */
{float turns=1.55,best=9.;for(float k=0.;k<2.;k++){float th=(3.1416-a)+6.2832*k;if(th>turns*6.2832)continue;float R=SC*.5-(SC*.5-.150)*pow(th/(turns*6.2832),.80);float dd=abs(r-R);if(dd<best){best=dd;along=th/(turns*6.2832);ln=(r-R)*q/max(r,.01);}}
 float th2=3.1416-a;vn=best-mix(.0125,.0055,along);
 /* leaves and tendrils thrown off on the outside of the curl; buds on the inside */
 for(int j=0;j<13;j++){float fj=float(j)+.5,t=fj/13.;float th=t*turns*6.2832,R=SC*.5-(SC*.5-.150)*pow(t,.80),an=3.1416-th;vec2 c=vec2(cos(an),sin(an))*R,o=normalize(c),tg=vec2(o.y,-o.x);float sd=mod(float(j),2.)<.5?1.:-1.;if(sd>0.&&R>SC*.5-.02)sd=-1.;vec2 dr=normalize(o*sd*.85+tg*.75);vec2 e=q-c;e=vec2(dot(e,vec2(-dr.y,dr.x)),dot(e,dr));float L=(sd>0.?.080:.070)*(1.15-.5*t);float yy=e.y/L;float lob=.36*L*sin(clamp(yy,0.,1.)*3.1416)*(.80+.28*abs(sin(yy*9.4)));float dd=max(abs(e.x-.10*L*sd*yy*yy)-lob,max(-e.y,e.y-L));if(dd<lf){lf=dd;if(dd<vn&&dd<.0){along=t;ln=vec2(e.x,0.)*.7;}}}}
/* corners between the curls: a rosette, and small stars of three dots */
vec2 cr=vec2(SC*.5)-abs(v);float ro=length(cr),ra=atan(cr.y,cr.x);float rs=ro-.050*(.72+.28*cos(ra*8.));float dt=9.;{vec2 g=w/.155;vec2 gi=floor(g),gf=(fract(g)-.5)*.155;for(int j=0;j<3;j++){float an=float(j)*2.0944+1.57;dt=min(dt,length(gf-vec2(cos(an),sin(an))*.0125)-.0052);}}
float ink=min(vn,lf);bool open_=d>.02;
if(open_&&w.y>.86){
  float shd=smoothstep(.022,.0,ink+.004);s.al*=1.-.40*shd;if(ink>.022&&rs>.02&&r>.17&&dt<0.){s.al=mix(s.al,gold*.62,.8);s.mask=.05;}
  if(rs<0.){s.al=ro<.014?vec3(.62,.12,.09):gold*(.75+.35*cos(ra*8.));s.mask=.93;s.id=.02;s.gloss=1.2;s.n=normalize(vec3(-cr*sign(v)*8.*step(.014,ro),1.));}
  if(ink<0.){bool leaf=lf<vn;vec3 lc=mix(vec3(.115,.205,.080),vec3(.40,.36,.12),along);s.al=leaf?mix(gold,lc*1.35,.42)*(.72+.50*smoothstep(0.,-.010,lf)):gold;if(abs(ink)<.0016)s.al*=.45;s.mask=.10+.80*along;s.id=.02;s.gloss=1.15;vec2 nn=ln*vec2(hnd,1.);s.n=normalize(vec3(nn*55.+(y2.rg-.5)*.4,1.));}
  /* the bird */
  if(r<.150){s.al=mix(s.al,gr*1.35,.6);float face=h1(C.zw+3.)<.5?1.:-1.;vec2 p=vec2(v.x*face,v.y+.012)/.235;vec2 B=chp_bird(p,h1(C.zw+8.)*.5);float bh=h1(C.zw+5.);if(B.x<.030)s.al*=mix(.55,1.,smoothstep(0.,.030,B.x));if(B.x<0.){vec3 bc=bh<.28?vec3(.62,.115,.070):bh<.52?vec3(.70,.64,.50):bh<.76?vec3(.075,.20,.42):vec3(.76,.45,.12);float br=smoothstep(.12,-.16,p.y+p.x*.3);s.al=mix(bc,mix(bc,vec3(.80,.66,.42),.62),br)*(.74+.4*f1.b);if(B.y>.5&&B.y<1.5){float ft=abs(fract((p.x*.8+p.y*1.1)*11.)-.5);s.al=bc*(.42+1.0*ft);if(ft<.10)s.al=gold;}if(B.y>1.5&&B.y<2.5||B.y>3.5)s.al=gold;if(B.y>2.5&&B.y<3.5)s.al=vec3(.015);if(abs(B.x)<.012&&B.y<.5)s.al*=.45;s.n=normalize(vec3(p.x*face*.9,p.y*1.2+.1,1.));s.gloss=.5;s.mask=.60;s.id=.10+.80*h1(C.zw+17.);}}
}
/* losses: the painted skin has come away and the wall shows through, with a lip of plaster round each */
{float ls=N(w*.37+5.).b*.55+N(w*1.35+2.).b*.32+N(w*4.1).b*.13,th=.655-.05*smoothstep(1.5,.7,w.y);float e=ls-th;if(e>0.){vec3 n_;float id_;vec3 st=vec3(.46,.37,.27)*stone(w,vec2(.50,.27),.8,n_,id_);s.al=mix(vec3(.50,.44,.35)*(.7+.4*f1.b),st*.8,smoothstep(.006,.020,e));s.al*=mix(.5,1.,smoothstep(0.,.018,e));s.n=n_;s.mask=0.;s.id=0.;s.gloss=.1;}else{float lip=smoothstep(-.010,0.,e);s.al=mix(s.al,vec3(.52,.47,.38),lip*.6);s.al*=1.-.18*smoothstep(-.07,-.01,e);}
 float ck=smoothstep(.006,.0015,abs(N(w*.31+f1.rg*.05).b-.47))*smoothstep(.4,.7,x.a);s.al*=1.-.55*ck;}
/* a painted band of waves between two red lines, and below it a cloth that was never there */
if(w.y<.90){float yb=w.y-.80;if(yb>0.){float t=w.x/.115,g=yb/.10;s.al=vec3(.30,.040,.032)*(.7+.5*f1.b);s.mask=0.;s.id=0.;float wv=.5+.24*sin(t*6.2832),e=abs(g-wv)-.075;vec2 sp=vec2((fract(t+.25)-.5)*.115,(g-.5)*.10);if(g>.14&&g<.86){s.al=vec3(.030,.055,.125)*(.7+.5*f1.b);if(e<0.||length(sp)<.0085||length(vec2((fract(t+.75)-.5)*.115,(g-.5)*.10))<.0085){s.al=gold;s.mask=.93;s.id=.02;s.gloss=1.1;}}else if(g>.10&&g<.90)s.al=vec3(.66,.58,.42)*(.7+.4*f1.b);}
 else{const float FD=.62;float fx=(fract(w.x/FD)-.5)*2.,sag=.075*(1.-fx*fx);float yy=.80-w.y-sag*1.0;/* folds hang from the pegs at either end of each swag */float fold=fx*fx*sign(fx),ph=(abs(fx)*5.2+.55*N(vec2(w.x*.7,w.y*.35)).b)*(1.+.25*yy);float fs=sin(ph*3.1416*1.35),fc=cos(ph*3.1416*1.35);
  if(yy<0.){s.al=vec3(.115,.062,.042)*(.7+.4*f1.b);if(length(vec2((1.-abs(fx))*FD*.5,w.y-.785))<.014){s.al=gold;s.gloss=1.2;s.mask=.93;s.id=.02;}}
  else{vec3 cl=vec3(.50,.415,.285);vec2 u=vec2(w.x+fs*.012,yy);vec2 g=u/.155;g.x+=mod(floor(g.y),2.)*.5;vec2 gi=floor(g),gf=(fract(g)-.5)*.155;float m1=abs(gf.x)+abs(gf.y);float rr=length(gf),ra2=atan(gf.y,gf.x);if(rr<.038*(.70+.30*cos(ra2*4.)))cl=vec3(.33,.065,.050);if(rr<.011)cl=gold;if(abs(m1-.0745)<.0035)cl=vec3(.060,.110,.150);
   float hm=w.y-.155-.012*fs;if(hm<.060&&hm>.0){cl=abs(hm-.030)<.022?vec3(.055,.095,.150):gold;if(abs(hm-.030)<.022&&abs(fract(w.x/.06)-.5)*2.+abs(hm-.030)/.022<1.)cl=vec3(.62,.52,.34);}if(hm<0.&&hm>-.045)cl=mix(vec3(.62,.44,.16),vec3(.25,.12,.06),step(.5,fract(w.x/.012)));
   s.al=cl*(.62+.42*fs+.10)*(.75+.4*f1.b)*mix(.45,1.,smoothstep(0.,.05,yy));s.n=normalize(vec3(fc*.55*sign(fx),0.,1.));if(hm<-.045){s.al=vec3(.095,.060,.045)*(.7+.5*f1.b);s.n=vec3(0,0,1);}s.mask=0.;s.id=0.;s.gloss=.08;}}}
/* a stone string runs round the opening where the painting stops */
if(d<.055){float t=kRunW(w),u=(d-.027)/.027;s.al=vec3(.60,.50,.37)*(.72+.4*f1.b);vec2 o=kWinN(w);s.n=normalize(vec3(o*u*1.1+(y2.ba-.5)*.2,.8));s.mask=0.;s.id=0.;s.gloss=.2;}
else if(w.y>.90)s.al*=mix(.50,1.,smoothstep(.055,.16,d));`,
    frame: `float r=k*FRAME,t=kRun(p,w),c=kCell(.21);bool sd=abs(w.x)>uHalf+FRAME+.01;vec2 o=sd?normalize(p*vec2(1.,-1.)+1e-4):kWinN(w),tg=vec2(o.y,-o.x);vec4 x=N(w*.6),y=N2(w*1.3);vec3 st=vec3(.66,.555,.415)*(.70+.5*x.b);s.gloss=.22;s.al=st;
/* carved: a rope, a hollow with a vine in it, a plain roll chipped by nine hundred years */
if(k<.20){float u=(k-.10)/.10,tw=fract(t/.052+u*.55)-.5;s.n=normalize(vec3(o*u*1.0+tg*tw*1.7,.8));s.al*=.55+.55*(1.-abs(tw)*1.5);}
else if(k<.70){float v=(r-.45*FRAME)/(.25*FRAME),i=floor(t/c),u=(fract(t/c)-.5)*c,sg=mod(i,2.)<.5?1.:-1.;float ry=r-.45*FRAME;float st_=abs(ry+sg*.018*cos(u/c*3.1416))-.0052;vec2 q=vec2(u,ry*sg-.012);float lr=length(q),la=atan(q.y,q.x),lf=lr-.043*(.62+.38*pow(abs(cos(la*2.5+.78)),.7));float br=9.;for(int j=0;j<3;j++)br=min(br,length(vec2(u+c*.34,-ry*sg-.004)-vec2(float(j)*.010-.010,float(j==1?1:0)*.012))-.0078);
 float D=min(min(st_,lf),br),ht=smoothstep(.003,-.010,D);s.al=mix(st*.34,st*1.08,ht);s.n=normalize(vec3(-o*v*.55*(1.-ht)+(o*(ry*sg-.012)*sg+tg*u)*16.*step(lf,.002)+(y.ba-.5)*.25,1.));if(br<0.){s.al=st*1.2;}
 /* a little of the old red is left at the bottom of the hollow */s.al=mix(s.al,vec3(.26,.045,.035)*(.6+.5*x.b),(1.-ht)*smoothstep(.40,.62,x.a)*.8);}
else{float u=(k-.85)/.15;float ch=smoothstep(.60,.68,N(w*1.6).b*.7+N(w*4.).b*.3);s.n=normalize(vec3(o*u*1.15*(1.-ch*.7)+(y.ba-.5)*(.2+ch),.8));s.al*=mix(1.,.78,ch);}
s.al*=mix(.42,1.,smoothstep(0.,.035,min(abs(k-.20),abs(k-.70))));`,
    floor: `
/* worn terracotta: tiles stamped with old patterns, slipped in cream, trodden bare down the middle */
const float T=.215;vec4 x=N(w*.42),y=N(w*1.3);vec2 g=w/T+vec2(.5,0.),i=floor(g),f=fract(g)-.5;float h=h1(i),mx=max(abs(f.x),abs(f.y));vec3 cl=mix(vec3(.155,.052,.030),vec3(.31,.120,.062),h*.6+x.b*.5),sl=vec3(.48,.385,.235);
vec2 q=f;float k=mod(i.x+i.y,2.),kind=mod(i.x*i.x+i.y*3.,3.);float D=9.;if(k<.5){/* four make a ring */vec2 c=f-.5*vec2(mod(i.x,2.)<.5?1.:-1.,mod(i.y,2.)<.5?1.:-1.);float l=length(c);D=min(abs(l-.62)-.045,abs(l-.40)-.030);D=min(D,l-.16);float a=atan(c.y,c.x);D=min(D,max(abs(fract(a/1.5708*3.)-.5)-.22,abs(l-.51)-.030));}
else if(kind<1.){/* lily */vec2 e=vec2(abs(q.x),q.y);D=kEll(e-vec2(0.,.10),vec2(.075,.24));D=min(D,abs(length(e-vec2(.20,.03))-.15)-.035+step(e.x,.05)*.2+step(.16,-e.y)*.2);D=min(D,kBox(e-vec2(0.,-.12),vec2(.20,.028)));D=min(D,kEll(e-vec2(0.,-.25),vec2(.055,.11)));}
else if(kind<2.){float l=length(q),a=atan(q.y,q.x);D=min(l-.20*(.6+.4*cos(a*8.)),abs(l-.34)-.030);}
else{vec2 e=abs(q);D=min(abs(e.x+e.y-.36)-.032,length(q)-.10);D=min(D,length(e-.36)-.055);}
float wr=smoothstep(.62,.40,x.b*.6+y.b*.4)*mix(.45,1.,smoothstep(.15,.8,abs(w.x)));s.al=mix(cl,sl,kIn(D,.022)*wr*.75)*(.74+.45*y.a);s.al*=mix(.30,1.,smoothstep(.5,.462,mx));float ch=step(.90,h1(i+9.))*step(.42,f.x+f.y*.6+.3*(y.b-.5));s.al*=1.-.45*ch;s.gloss=mix(.55,.95,smoothstep(.8,.1,abs(w.x)));s.n=normalize(vec3((h1(i+3.)-.5)*.045+(y.r-.5)*.05,1.,(h1(i+5.)-.5)*.045+(y.g-.5)*.05));`,
    live: `if(onWall&&s.id>.01){
  float m=s.mask;bool bird=s.id>.08;
  /* the vine is painted again as you arrive: curl after curl, stem first */
  if(uArr<8.){vec4 C=chp_curl(w);float at=.5+abs(C.x)*.55+max(C.y-uP.y,0.)*.6+max(uP.y-C.y,0.)*.7,t=(uArr-at)/1.7;float on=bird?smoothstep(.95,1.15,t):m>.92?smoothstep(.0,.2,t):smoothstep(m-.10,m-.16,t*1.05);if(!bird&&m<.92)add+=vec3(1.,.66,.24)*exp(-pow((t*1.05-m+.10)*16.,2.))*.55;s.al=mix(vec3(.036,.110,.112),s.al,on);m*=on;}
  if(bird){vec4 C=chp_curl(w);float g=0.,hs=(s.id-.10)/.80;for(int k=0;k<6;k++)if(uNote[k].y>=0.)g+=smoothstep(.13,.05,abs(hs-uNote[k].x))*uNote[k].z*(1.-exp(-uNote[k].y*16.))*exp(-uNote[k].y*1.25);
    float tc=kTouch(C.xy,0.,.34);add+=s.al*(g*2.1+tc*1.5+3.*dot(wave,vec3(.4)))*step(.3,m);}
  else if(m>.08){
    /* gold leaf: it kindles from the bird outward when the bird sings, and all along the way of a ripple */
    vec4 C=chp_curl(w);float hs=h1(C.zw+17.),g=0.,l=m>.92?1.:(m-.10)/.80;for(int k=0;k<6;k++)if(uNote[k].y>=0.){float t=uNote[k].y;g+=smoothstep(.13,.05,abs(hs-uNote[k].x))*uNote[k].z*exp(-t*.9)*exp(-pow((1.-l-t*.85)*2.6,2.));}
    add+=s.al*vec3(1.,.80,.46)*(g*1.9+uMus.w*.05+uDark*.030)+vec3(1.,.64,.22)*(wave*1.5+s.al*kTouch(w,0.,.34)*.7);}
}else if(onWall==false){add+=s.al*wave*.6;}`,
    play: 'wall',
    things(x, y, onWall) { if (!onWall) return null; const S = .62, g = glassAt(), y0 = g.top + .22; if (y < .80) { const i = Math.floor(x / .124); return { id: 'v' + i, x, y, w: .01, h: .01, note: .05 + .4 * hash2(i, 7), mode: 'sway', sound: 'paper', stay: .5 }; }
      const i = Math.floor(x / S + .5), j = Math.floor((y - y0) / S), cx = i * S, cy = y0 + (j + .5) * S, a = Math.atan2(y - cy, x - cx), near = Math.hypot(x - cx, y - cy) < .16; return { id: `${i},${j},${near ? 'b' : Math.floor(a / 1.0472)}`, x: near ? cx : x, y: near ? cy : y, w: .01, h: .01, note: Math.max(0, Math.min(1, .2 + .6 * hash2(i, j) + (near ? .2 : .06 * Math.floor(a / 1.0472)))), mode: 'sway', sound: near ? 'crystal' : 'stone', stay: 1 }; } },
  /* The cottage. Limewash painted all over with garden flowers, copper pans that swing and ring on their hooks, a fire, and a cat on the plate shelf who hears everything */
  cottage: { name: 'Cottage', lamps: [['candle', 5], ['oillamp', 4], ['lantern', 4], ['votive', 9]], side: { shape: 'tall', h: 1.02, gap: .44 }, skip: '(i)==0.&&(sd)<0.', sound: ['wood', 'wood'], frameW: .12,
    common: KIT + `
const float HK=.27;
float cot_shelf(){return uP.y+FRAME+.10;}
/* the height of the rail the pans hang from: over the plates above the window, lower at the sides */
float cot_rail(float x){return abs(x)>uHalf+FRAME+.16?uP.y+.02:uP.y+FRAME+.98;}
vec3 cot_lime(vec2 w){vec4 x=N(w*.37),b=N(vec2(w.x*.9+w.y*.35,w.y*2.6-w.x*.5));return vec3(.70,.625,.495)*(.70+.36*x.b+.14*b.b);}
vec3 cot_wood(vec2 w){vec4 g=N(vec2(w.x*.19+.03*N(w*vec2(.3,1.3)).a,w.y*2.2)),f=N(vec2(w.x*.6,w.y*9.));return mix(vec3(.075,.036,.018),vec3(.27,.145,.070),g.b*.7+f.b*.4)*(.75+.5*g.a);}
/* where the hearth stands, and where the cat lies */
vec2 cot_fire(){return vec2(-uHalf-FRAME-.72,0.);}
vec2 cot_cat(){return vec2(-uHalf*.34,cot_shelf());}`,
    wall: `
float d=kWin(w)-FRAME,sh=cot_shelf();vec4 x=N(w*.37),y=N2(w*.55),z=N(w*.95);s.mask=0.;s.id=0.;s.gloss=.08;
s.al=cot_lime(w);s.n=normalize(vec3((x.rg-.5)*.62+(z.rg-.5)*.34+(y.ba-.5)*.18,1.));
{float ck=smoothstep(.0045,.0010,abs(N(w*.27+z.rg*.06).b-.49))*smoothstep(.45,.7,x.a);s.al*=1.-.45*ck;}
/* folk flowers, painted straight on the wall with a good brush: a garland round the window, sprays in the open places */
for(int L=0;L<2;L++){float cw,i0;bool ring=L==0;vec2 c0;float t=0.;if(ring){if(d>.50||d<.0)continue;t=kRunW(w);cw=kCell(.30);i0=floor(t/cw);}else{if(d<.40||w.y<.62)continue;cw=.62;i0=floor(w.x/cw);}
  for(float j=-1.;j<1.5;j++)for(float m=ring?0.:-1.;m<(ring?.5:1.5);m++){float i=i0+j,rw=ring?0.:floor(w.y/cw)+m,h=h1(vec2(i,rw*3.+31.+float(L)*50.)),g=h1(vec2(i,rw*3.+37.+float(L)*50.));vec2 q;if(ring){float grow=kRound()?(uHalf+FRAME+d)/uHalf:1.;q=vec2((t-(i+.5)*cw)*grow,d-.185-.045*(mod(i,2.)*2.-1.));}else{if(h<.45)continue;vec2 c=vec2((i+.5+(g-.5)*.4),(rw+.5+(h-.7)*.6))*cw;if(kWin(c)<FRAME+.52||c.y<.85)continue;q=rot((g-.5)*1.6)*(w-c);}
    float big=ring?(mod(i,2.)<.5?1.:.68):.62,R=.092*big*(.9+.25*h),l=length(q),a=atan(q.y,q.x);vec3 col=h<.30?vec3(.50,.075,.060):h<.55?vec3(.075,.155,.36):h<.75?vec3(.60,.30,.070):vec3(.44,.13,.22),lf=mix(vec3(.050,.155,.075),vec3(.17,.27,.085),g);float ds=.80+.42*N(q*5.+h).b;
    /* stem and leaves, one stroke each, pressed then lifted */
    for(int k=0;k<6;k++){float fk=float(k),an=fk*1.0472+(ring?.2:.5)+g*.8;vec2 e=rot(an)*q;float L_=R*(1.75+.35*sin(fk*3.+h*9.)),yy=(e.y-R*.8)/(L_-R*.8);float dd=abs(e.x-.012*sin(yy*3.))-.0165*big*sin(pow(clamp(yy,0.,1.),.6)*3.1416);if(yy>0.&&yy<1.&&dd<0.)s.al=mix(s.al,lf*ds*(.75+.5*step(0.,e.x)),.92*smoothstep(0.,-.003,dd)),s.mask=.35;}
    if(ring){float sg=mod(i,2.)*2.-1.;vec2 e=q-vec2(cw*.5,-.0*sg);float st=abs(q.y+.05*sin(q.x/cw*3.1416)*0.);for(int k=0;k<5;k++){vec2 b=vec2(cw*.5+(float(k)-2.)*.013,.0+.024*sin(float(k)*1.9+h*7.)+.02*sg);if(length(q-b)<.0085)s.al=vec3(.50,.10,.065)*ds,s.mask=.4;}}
    /* petals: a ring of dabs, a ring of a paler colour over it, and a dotted heart */
    float n=h<.5?8.:6.,f=(fract(a/6.2832*n)-.5)/n*6.2832;vec2 pd=vec2(f*l,l-R*.70);float p1=length(pd*vec2(1.,.80))-R*.33,f2=(fract(a/6.2832*n+.5)-.5)/n*6.2832,p2=length(vec2(f2*l,l-R*.42)*vec2(1.,.85))-R*.20;
    if(p1<0.){s.al=col*ds*(.72+.55*clamp(-p1/(R*.33),0.,1.));s.mask=.5;}if(p2<0.){s.al=mix(col,vec3(.80,.70,.50),.62)*ds;s.mask=.5;}if(l<R*.30){s.al=vec3(.72,.44,.10)*ds;s.mask=.6;}if(l<R*.13)s.al=vec3(.13,.055,.035);
    for(float k=0.;k<8.;k++){vec2 b=vec2(cos(k*.7854),sin(k*.7854))*R*.215;if(length(q-b)<R*.035)s.al=vec3(.13,.055,.035);}
    if(ring&&abs(length(q)-R*1.18)<.0)s.al*=.9;}}
/* the plate shelf, with a rail to stop the plates sliding, and what is kept there */
{float yy=w.y-sh;if(yy<0.&&yy>-.036){s.al=cot_wood(w)*1.25;s.n=normalize(vec3(0.,yy>-.008?.7:yy<-.028?-.6:0.,1.));s.gloss=.45;s.mask=0.;}
 else if(yy<=-.036&&yy>-.16)s.al*=mix(.45,1.,smoothstep(-.036,-.15,yy));
 if(yy>=0.&&yy<.30){const float PW=.262;float i=floor(w.x/PW),X=w.x-(i+.5)*PW,h=h1(vec2(i,61.)),R=.098+.018*h;s.al*=mix(.60,1.,smoothstep(0.,.28,yy));bool cat=abs((i+.5)*PW-cot_cat().x)<.26;
  if(h<.80&&!cat){vec2 q=vec2(X,yy-R-.002);float l=length(q)/R,a=atan(q.y,q.x);s.al*=mix(.5,1.,smoothstep(-.01,.05,length(q-vec2(.012,-.012))-R));if(l<1.){vec3 gl=h<.42?vec3(.72,.70,.62):h<.62?vec3(.58,.35,.13):vec3(.15,.27,.30),bl=h<.42?vec3(.040,.095,.30):h<.62?vec3(.17,.055,.030):vec3(.72,.66,.48);s.al=gl*(.80+.25*x.b);float rim=abs(l-.90),pt=9.;
      if(rim<.035)s.al=bl;if(l<.80&&l>.68&&abs(fract(a/6.2832*18.)-.5)<.20+.2*(l-.68)/.12)s.al=bl;if(abs(l-.60)<.02)s.al=bl;
      /* a different picture on every plate */float w_=mod(i,3.);if(w_<0.)w_+=3.;vec2 e=q/R;if(w_<.5){float dd=min(length(e-vec2(.14,.02))-.15,length(e-vec2(.30,.17))-.085);dd=min(dd,max(abs(e.y-.02+.35*(e.x+.05))-.10*(e.x+.42)*-1.*step(e.x,0.)-.02,abs(e.x+.16)-.22));if(dd<0.)s.al=bl;}else if(w_<1.5){float r2=length(e),pa=r2-.36*(.55+.45*abs(cos(atan(e.y,e.x)*2.5)));if(pa<0.)s.al=mix(bl,gl,smoothstep(.0,.16,r2)*.35);if(r2<.07)s.al=gl;}else{float t1=max(abs(e.x)-.20*(.35-e.y)/.6,max(e.y-.35,-.25-e.y)),t2=max(abs(e.x)-.03,max(e.y+.20,-.42-e.y));if(min(t1,t2)<0.||abs(e.y+.42)<.02&&abs(e.x)<.38)s.al=bl;}
      s.n=normalize(vec3(q/R*(l>.62&&l<.72?-1.2:l>.95?.9:.18),1.));s.gloss=1.6;s.mask=.0;s.al*=mix(.82,1.,smoothstep(.0,.03,abs(l-.66)));}}
  else if(!cat){float H_=.17,W=.050+.026*sin(clamp(yy/H_,0.,1.)*2.7+.3);if(yy<H_&&abs(X)<W){float u=X/W;s.al=yy>H_-.028?vec3(.62,.58,.48):mix(vec3(.060,.14,.21),vec3(.12,.24,.31),x.b);if(abs(yy-.075)<.010)s.al=vec3(.66,.60,.48);s.n=normalize(vec3(u*.94,0.,sqrt(max(.06,1.-u*u))));s.gloss=1.6;s.mask=0.;}else if(abs(length(vec2(abs(X)-.068,(yy-.095)*.8))-.032)<.007&&abs(X)>.055){s.al=vec3(.09,.19,.26);s.gloss=1.6;s.mask=0.;}}
  if(abs(yy-.042)<.0055){s.al=cot_wood(w)*1.5;s.n=normalize(vec3(0.,(yy-.042)*120.,.8));s.gloss=.5;s.mask=0.;}}}
/* the iron rail with its hooks, and everything that hangs there */
{float HR=cot_rail(w.x),yy=HR-w.y;float side=step(uHalf+FRAME+.16,abs(w.x));vec2 F_=cot_fire();
 float i=floor(w.x/HK),X=w.x-(i+.5)*HK,k=hi(vec2(i,71.)),g=h1(vec2(i,73.));bool ok=!(WIDE==1&&abs((i+.5)*HK-F_.x)<.0);
 if(yy>-.012&&yy<.47&&ok){float hx=abs(X);
  /* soft shadow first */
  float D=9.,part=0.;vec2 q=vec2(X,-yy);float cy=.0;
  if(k<.30){/* saucepan */float R=.080+.018*g;cy=.20+R;D=length(q+vec2(0.,cy))-R;float hd=kBox(q+vec2(0.,.115),vec2(.0095,.088))-.003;part=D<hd?1.:2.;D=min(D,hd);}
  else if(k<.50){/* skillet */float R=.070+.012*g;cy=.235+R;D=length(q+vec2(0.,cy))-R;float hd=kBox(q+vec2(0.,.130),vec2(.0075,.105))-.004;part=D<hd?3.:4.;D=min(D,hd);}
  else if(k<.66){/* ladle */D=length((q+vec2(0.,.345))*vec2(1.,1.2))-.042;float hd=kBox(q+vec2(0.,.165),vec2(.0055,.145))-.002;part=1.;D=min(D,hd);}
  else if(k<.86){/* a bunch of herbs, tied and hung heads down */float e=q.y+.05;float wd=.012+.075*smoothstep(-.02,-.30,e)*(.8+.2*sin(X*160.+g*9.));D=max(abs(X)-wd,max(e,-e-.32-.03*sin(X*70.+g*5.)));part=5.;}
  else{/* a plait of onions */D=9.;for(int m=0;m<7;m++){float fm=float(m);vec2 c=vec2((mod(fm,2.)-.5)*.044*(m==6?0.:1.),-.085-.045*fm);D=min(D,length((q-c)*vec2(1.,.92))-.031);}D=min(D,abs(X)-.006+max(0.,-q.y-.1)*9.);part=6.;}
  float hook=abs(length(q+vec2(.0,.018))-.016)-.0032;
  s.al*=mix(.58,1.,smoothstep(-.02,.05,D+.012));
  if(D<0.){s.id=.55+.42*k;s.gloss=1.5;vec2 e=q+vec2(0.,cy);
   if(part<1.5||part>1.5&&part<2.5){float R=.080+.018*g,l=length(e)/R;vec4 p=N(w*1.7+g*5.);vec3 cu=mix(vec3(.50,.165,.065),vec3(.92,.42,.20),p.b);if(k>=.50){l=length((q+vec2(0.,.345))*vec2(1.,1.2))/.042;cu=mix(vec3(.55,.30,.09),vec3(.90,.60,.22),p.b);}
     if(part<1.5&&l<1.){s.al=cu*(.55+.55*(1.-l*l))*(.94+.12*sin(l*46.));s.n=normalize(vec3((k<.5?e/R:(q+vec2(0.,.345))/.042)*(l>.86?1.4:.35)+(N2(w*2.).rg-.5)*.45,1.));if(l>.90)s.al=cu*1.35;}else{s.al=k>=.5?cu:vec3(.075,.070,.075);s.n=normalize(vec3(X*90.,0.,.8));}}
   else if(part<4.5){float R=.070+.012*g,l=length(e)/R;s.al=vec3(.055,.052,.058)*(1.+.8*x.b);s.n=normalize(vec3(part<3.5?e/R*(l>.84?-1.4:.15):vec2(X*90.,0.),.9));if(part<3.5&&l>.84&&l<.90)s.al*=2.;s.gloss=1.1;}
   else if(part<5.5){float st=N(vec2(X*9.+g,q.y*.8)).b;vec3 hb=g<.4?mix(vec3(.17,.13,.27),vec3(.40,.32,.52),st):g<.7?mix(vec3(.13,.17,.07),vec3(.34,.37,.18),st):mix(vec3(.38,.20,.08),vec3(.62,.42,.20),st);float hd=smoothstep(-.16,-.24,q.y+.03*sin(X*120.));s.al=mix(mix(vec3(.16,.15,.07),vec3(.30,.27,.13),st),hb*(.6+.8*N2(w*4.).a),hd);if(abs(q.y+.082)<.010)s.al=vec3(.48,.10,.075);s.n=normalize(vec3(X*9.+(st-.5),0.,1.));s.gloss=.1;}
   else{float best=9.;vec2 bc=vec2(0.);for(int m=0;m<7;m++){float fm=float(m);vec2 c=vec2((mod(fm,2.)-.5)*.044*(m==6?0.:1.),-.085-.045*fm);float dd=length((q-c)*vec2(1.,.92));if(dd<.031){best=dd;bc=q-c;}}if(best<1.){float a=bc.x/.031;s.al=mix(vec3(.45,.20,.070),vec3(.74,.44,.18),.5+.5*cos(a*7.))*(.55+.5*sqrt(max(0.,1.-best*best/.00096)));s.n=normalize(vec3(bc*26.,.8));s.gloss=.9;}else{s.al=vec3(.40,.33,.18);s.gloss=.1;}}
   s.al*=mix(.55,1.,smoothstep(0.,-.006,D));s.mask=.0;}
  if(hook<0.){s.al=vec3(.055,.050,.055);s.n=normalize(vec3(0.,0.,1.));s.gloss=1.2;s.id=0.;}}
 if(abs(w.y-HR)<.0085){s.al=vec3(.060,.055,.060);s.n=normalize(vec3(0.,(w.y-HR)*90.,.7));s.gloss=1.4;s.id=0.;s.mask=0.;}}
/* panelling below, painted the blue of old cupboards, a heart cut in each board */
if(w.y<.56){float b=floor(w.x/.205),f=(fract(w.x/.205)-.5)*.205;vec4 g=N(vec2(w.x*1.7+b*.3,w.y*.22));vec3 pt=mix(vec3(.060,.150,.180),vec3(.115,.235,.255),g.b)*(.86+.22*h1(vec2(b,3.)));float wr=smoothstep(.60,.70,N(w*1.9).b*.55+N(w*5.).b*.25+.30*smoothstep(.20,.0,w.y));s.al=mix(pt,cot_wood(w.yx)*1.35,wr);s.n=normalize(vec3((abs(f)>.090?sign(f)*.9:0.)+(g.r-.5)*.25,0.,1.));s.al*=mix(.38,1.,smoothstep(.1025,.0965,abs(f)));s.gloss=.45;s.mask=0.;s.id=0.;
 vec2 q=vec2(abs(f),w.y-.375)/.036;float ht=length(q-vec2(.46,.32))-.62;ht=min(ht,max(q.x*.76+-q.y*.65-.90,q.y-.35+0.*q.x));ht=max(ht,q.x-1.2);if(ht<0.){s.al=vec3(.016,.010,.008);}else if(ht<.16)s.al*=1.35;
 if(w.y>.515){float v=(w.y-.537)/.022;s.al=mix(pt*1.25,cot_wood(w)*1.4,wr);s.n=normalize(vec3(0.,v*1.1,.8));}else s.al*=mix(.5,1.,smoothstep(0.,.05,.515-w.y));if(w.y<.085){s.al=mix(pt*.8,cot_wood(w)*1.2,wr);s.n=normalize(vec3(0.,w.y>.070?1.:0.,1.));}}
#if WIDE==1
{ /* the hearth: whitewashed brick, a crooked oak lintel, a black mouth. The fire itself is alive: see live */
  vec2 hp=w-cot_fire();const float HW=.55;float bd=max(abs(hp.x)-HW,hp.y-1.22);s.al*=mix(.50,1.,smoothstep(0.,.12,bd));if(bd<0.){s.mask=0.;s.id=0.;float mouth=max(abs(hp.x)-.365,hp.y-.70+.42*hp.x*hp.x);vec2 br=vec2(w.x/.205+mod(floor(hp.y/.075),2.)*.5,hp.y/.075),bi=floor(br),bf=abs(fract(br)-.5);
    float ar=mouth>0.&&mouth<.13&&hp.y>.42?1.:0.;if(ar>.5){br=vec2(atan(hp.x,hp.y-.05)*9.,(mouth-.0)/.13);bi=vec2(floor(br.x),77.);bf=vec2(abs(fract(br.x)-.5),abs(br.y-.5));}
    float jt=ar>.5?max(bf.x*1.0,bf.y):max(bf.x*1.05,bf.y);vec3 bk=mix(vec3(.30,.105,.060),vec3(.50,.23,.135),h1(bi));float lm=smoothstep(.38,.58,N(w*.9).b*.6+N(w*3.).b*.3+.25*h1(bi+4.)-.22*smoothstep(.5,.0,hp.y));s.al=mix(bk,vec3(.66,.60,.49),lm*.85)*(.75+.4*x.b)*mix(.45,1.,smoothstep(.5,.40,jt));s.n=normalize(vec3((h2(bi)-.5)*.4+(N2(w*1.3).ba-.5)*.4,1.));s.gloss=.08;
    s.al*=mix(1.,.30,smoothstep(.22,.0,mouth)*smoothstep(.55,.85,hp.y));
    if(mouth<0.){s.al=vec3(.050,.034,.028)*(.6+.8*N(vec2(hp.x*2.,hp.y*1.5)).b)*smoothstep(.0,-.10,mouth+.0);s.n=normalize(vec3(-hp.x*1.6,0.,1.));s.id=.45;
      /* the kettle on its crane, and logs on iron dogs */
      vec2 kq=hp-vec2(.02,.40);float kt=min(kEll(kq,vec2(.105,.085)),max(abs(kq.x)-.050,abs(kq.y-.080)-.012));kt=min(kt,max(abs(length(kq-vec2(0.,.06))-.098)-.006,-(kq.y-.06)));kt=min(kt,kSeg(kq,vec2(.08,.01),vec2(.155,.065))-.013);if(abs(kq.x)<.004&&kq.y>.155)kt=min(kt,-.001);if(kt<0.){s.al=vec3(.045,.040,.042)*(1.+1.2*x.b);s.n=normalize(vec3(kq*8.,.8));s.gloss=1.4;s.id=.44;}
      for(int m=0;m<4;m++){float fm=float(m);vec2 c=vec2((fm-1.5)*.125+(m==3?-.18:0.),m==3?.155:.075);float ld=length(hp-c)-.052;if(ld<0.){float rr=length(hp-c);s.al=mix(vec3(.36,.20,.09),vec3(.14,.065,.03),step(.040,rr))*(.7+.4*sin(rr*380.));s.n=vec3(0,0,1);s.id=.46;}}
      if(hp.y<.028){s.al=vec3(.10,.09,.085);s.id=.45;}}
    float lt=abs(hp.y-1.02-.012*sin(hp.x*4.))-.065;if(lt<0.){s.al=cot_wood(w*vec2(1.,.8)+3.)*1.15;s.n=normalize(vec3(0.,(hp.y-1.02)*9.,1.));s.gloss=.5;}
    if(hp.y>1.165){s.al=cot_wood(w+7.)*1.4;s.n=normalize(vec3(0.,hp.y>1.205?.8:0.,1.));s.gloss=.5;}else if(hp.y>1.085)s.al*=mix(.4,1.,smoothstep(0.,.07,1.165-hp.y));}
  /* on the mantel: a clock that keeps time, two brass candlesticks */
  vec2 m=hp-vec2(.05,1.22);if(m.y>=0.&&m.y<.36&&abs(m.x)<.55){float ck=length(m-vec2(0.,.165))-.115,bs=max(abs(m.x)-.16+.35*max(0.,m.y-.02),max(m.y-.10,-m.y));if(min(ck,bs)<.05)s.al*=mix(.55,1.,smoothstep(0.,.05,min(ck,bs)));if(bs<0.){s.al=cot_wood(w*1.3)*1.7;s.n=normalize(vec3(m.x*3.,.3,1.));s.gloss=.8;}if(ck<0.){float l=length(m-vec2(0.,.165)),a=atan(m.x,m.y-.165);s.al=l>.098?vec3(.80,.52,.19):vec3(.74,.68,.54);s.n=normalize(vec3((m-vec2(0.,.165))*(l>.098?9.:1.),1.));s.gloss=1.5;if(l<.092&&l>.074&&abs(fract(a/6.2832*12.+.5)-.5)<.10)s.al=vec3(.06,.04,.03);s.id=0.;}
    float bc=abs(abs(m.x+.05)-.38),bw=m.y<.018?.040:m.y<.13?.0095+.009*sin(m.y*110.):.017;if(m.y<.145&&bc<bw){s.al=vec3(.80,.52,.19);s.n=normalize(vec3((abs(m.x+.05)-.38)/bw*sign(m.x+.05),0.,.7));s.gloss=1.6;}}
}
#endif`,
    frame: `float r=k*FRAME,t=kRun(p,w);bool sd=abs(w.x)>uHalf+FRAME+.01;vec2 o=sd?normalize(p*vec2(1.,-1.)+1e-4):kWinN(w),tg=vec2(o.y,-o.x);vec4 x=N(w*.7);vec3 pt=vec3(.110,.255,.285)*(.75+.45*x.b);float wr=smoothstep(.60,.69,N(w*2.3).b*.6+N(w*6.).b*.25+.10*step(.9,k));
float a=k<.22?(k/.22-.5)*2.:k>.86?(k-.93)/.07:0.;s.al=mix(pt,cot_wood(vec2(t,r*2.))*1.5,wr);s.n=normalize(vec3(o*a*1.0,1.));s.gloss=.6;s.al*=mix(.5,1.,smoothstep(0.,.03,min(abs(k-.22),abs(k-.86))));
/* a running tulip, painted by the same hand as the wall */
if(k>.22&&k<.86){float c=kCell(.17),i=floor(t/c),sg=mod(i,2.)*2.-1.;vec2 q=vec2((fract(t/c)-.5)*c,(r-.54*FRAME));float st=abs(q.y-.012*sin(t/c*3.1416))-.0024;vec3 cr=vec3(.68,.58,.40)*(.85+.3*x.b);if(st<0.)s.al=cr*vec3(.6,.8,.5);vec2 e=vec2(q.x,q.y*sg);float td=max(length(e-vec2(0.,-.002))-.0155,-(e.y+.0135-.55*abs(abs(e.x)-.0075)));if(td<0.){s.al=mod(i,4.)<1.5?vec3(.52,.095,.070):cr;s.mask=.4;}for(int j=0;j<2;j++){float s_=float(j)*2.-1.;vec2 b=rot(s_*.9)*(q-vec2(s_*.030,.008*s_));if(kEll(b,vec2(.0045,.013))<0.)s.al=vec3(.22,.36,.16);}}`,
    floor: `
const float FW=.20;float b=floor(w.x/FW),f=fract(w.x/FW);vec4 g=N(vec2(w.x*1.6+h1(vec2(b,1.)),w.y*.16+h1(vec2(b,7.)))),x=N(w*.4);s.al=mix(vec3(.105,.050,.024),vec3(.32,.175,.085),g.b)*(.74+.42*h1(vec2(b,2.)))*mix(.30,1.,smoothstep(.002,.011,(.5-abs(f-.5))*FW));s.gloss=.80;s.n=normalize(vec3((g.r-.5)*.08,1.,(x.g-.5)*.04));float jt=abs(mod(w.y+h1(vec2(b,5.))*1.9,1.9)-.95);if(jt<.0035)s.al*=.35;
/* a braided rag rug, made from old shirts */
vec2 e=w-vec2(0.,1.78);const vec2 hs=vec2(.74,.0);float r=length(vec2(max(abs(e.x)-hs.x,0.),e.y)),an=e.x>hs.x?atan(e.y,e.x-hs.x):e.x<-hs.x?atan(e.y,e.x+hs.x):0.,al_=abs(e.x)<hs.x?e.x*sign(e.y):an*r+hs.x;if(r<.93)s.al*=mix(.5,1.,smoothstep(.86,.93,r));if(r<.88){float k=r/.044,i=floor(k),v=fract(k)-.5,h=h1(vec2(i,3.)),h2_=h1(vec2(i,8.));float tw=fract(al_/.050+(v+.5)*.9*(mod(i,2.)*2.-1.));vec3 a=h<.22?vec3(.34,.070,.055):h<.42?vec3(.52,.44,.31):h<.62?vec3(.070,.140,.22):h<.80?vec3(.46,.27,.085):vec3(.10,.19,.13),c=h2_<.4?vec3(.52,.45,.33):h2_<.7?a*.5:vec3(.24,.10,.12);float sd=step(.5,tw);s.al=mix(a,c,sd)*(.62+.5*N2(w*2.4).a)*(.62+.42*(1.-4.*v*v));float cr=abs(fract(tw*2.)-.5);s.al*=mix(.55,1.,smoothstep(.5,.36,cr));s.gloss=.03;s.n=normalize(vec3((x.r-.5)*.1,1.,v*.7));}`,
    live: `if(onWall){
  /* the pans: each hangs from its own hook, and swings and rings */
  float HR=cot_rail(w.x),yy=HR-w.y,sh=cot_shelf(),px=uPix*2.4;
  if(yy>.0&&yy<.50&&(s.id<.4||s.id>.5)){float i=floor(w.x/HK),k=hi(vec2(i,71.));vec2 P_=vec2((i+.5)*HK,HR);float an=.010*sin(uTime*.9+i*2.3),gl=0.;for(int n=0;n<6;n++){float t=uNote[n].y;if(t<0.||t>5.)continue;float it=mod(floor(uNote[n].x*11.99)+floor(uNote[n].w*2.)*0.,12.);if(abs(mod(i+48.,12.)-it)<.5){an+=.15*uNote[n].z*sin(t*5.2)*exp(-t*.75);gl+=uNote[n].z*exp(-t*1.6);}}
    for(int n=0;n<uTugN;n++)if(uTugA[n].z<.5&&abs(uTug[n].x-P_.x)<HK*.5&&uTug[n].y>HR-.52&&uTug[n].y<HR+.05){an+=.22*uTugA[n].x*sin(uTugA[n].y*7.);gl+=uTugA[n].x*.7;}an+=.12*dot(wave,vec3(.4))*sin(uTime*6.+i);
    vec2 v=P_+rot(an)*(w-P_);Surf z=grab(q+vec3(v-w,0.),true);if(z.id>.5){z.n.xy=transpose(rot(an))*z.n.xy;s=z;if(k<.66){float sw=exp(-pow((dot(v-P_,vec2(.8,.5))+.10-.5*an+.05*sin(uTime*.4+i))*13.,2.));add+=s.al*vec3(1.,.72,.45)*(gl*1.3*sw+gl*.25+.10*sw*uDark);}else add+=s.al*gl*.35;}else if(s.id>.5){s.al=cot_lime(w)*.80;s.n=vec3(0,0,1);s.gloss=.05;s.mask=0.;s.id=0.;}}
  add+=s.al*s.mask*wave*2.6;
  /* the cat. Asleep, mostly: she breathes, her tail keeps time, one ear turns; a high note or a touch opens her eyes */
  {vec2 c=(w-cot_cat())/1.12;if(abs(c.x)<.30&&c.y<.26&&c.y>-.27){float br=.006*sin(uTime*1.5),D=9.;vec2 b=c-vec2(.035,.062);D=kEll(b,vec2(.165,.072+br));D=min(D,kEll(c-vec2(.115,.060),vec2(.085,.066+br*.6)));vec2 h=c-vec2(-.135,.098+.004*sin(uTime*1.5-.6));float hd=length(h*vec2(1.,1.10))-.058;D=min(D,hd);float ert=.18*uMus.z+.10*step(.86,fract(uTime*.13));for(int n=0;n<2;n++){float sg=float(n)*2.-1.;vec2 e=rot(sg*(.22+(n==1?ert:0.)))*(h-vec2(sg*.034,.040));D=min(D,max(abs(e.x)-.0215*(1.-e.y/.050),-e.y));}
     D=min(D,kSeg(c,vec2(-.165,.014),vec2(-.09,.012))-.0145);D=max(D,-c.y);
     vec2 t0=vec2(.175,.022);float beat=sin(uTime*1.25)*(.55+.5*uMus.x),tl=9.;vec2 pv=t0;for(int n=1;n<8;n++){float u=float(n)/7.;vec2 pt=t0+vec2(.055*sin(u*1.6)+.055*beat*u*u,.010-.215*u*u+.030*sin(u*3.1)-.0*u)+vec2(.028*sin(u*4.+uTime*1.25)*u,.055*pow(u,6.));tl=min(tl,kSeg(c,pv,pt)-(.0135-.003*u));pv=pt;}D=min(D,tl);
     float sd=smoothstep(.05,-.01,D-.004)*step(-.2,c.y);s.al*=1.-.35*sd*step(0.,D);float a=smoothstep(px*.5,-px*.5,D);if(a>0.){vec3 fur=vec3(.017,.015,.019)+vec3(.045,.036,.030)*smoothstep(-.028,.0,D)*(.6+.6*N2(w*3.).a);vec3 em=vec3(0);float aw=clamp(uMus.z*1.2+kTouch(cot_cat(),0.,.55)*1.6+step(.94,fract(uTime*.041))-.15,0.,1.);for(int n=0;n<2;n++){vec2 e=h-vec2((float(n)*2.-1.)*.0225-.004,.004);float op=.0012+.0092*aw,ed=length(vec2(e.x,e.y*.0105/op))-.0105;float ea=smoothstep(px*.4,-px*.4,ed);vec3 ey=abs(e.x)<.0022+.002*(1.-aw)&&aw>.3?vec3(.01):vec3(.62,.66,.12);fur=mix(fur,mix(vec3(.10,.08,.05),ey,aw),ea);em+=ey*ea*aw*(.16+.35*uDark);}
       if(length((h-vec2(-.004,-.016))*vec2(1.,1.5))<.0052)fur=vec3(.16,.07,.065);s.al=mix(s.al,fur,a);s.n=normalize(mix(s.n,vec3(c.x*2.,(c.y-.05)*7.,.8),a));s.gloss=mix(s.gloss,.35,a);s.mask*=1.-a;add=mix(add,em,a);}}}
#if WIDE==1
  /* fire: three tongues of it, fed by the low notes */
  {vec2 hp=w-cot_fire();float fl=.86+.09*sin(uTime*7.1)*sin(uTime*3.3)+.05*sin(uTime*13.)+.45*uMus.x,mouth=max(abs(hp.x)-.365,hp.y-.70+.42*hp.x*hp.x);
   if(mouth<0.&&(s.id>.40&&s.id<.47)){float ff=0.;for(int n=0;n<4;n++){float z=float(n),fx=hp.x+(z-1.5)*.115+.022*sin(uTime*2.1+z*2.)*hp.y*4.,nz=N(vec2(hp.x*.95+z*.31,hp.y*.55-uTime*(.40+.07*z))).b,n2=N(vec2(hp.x*2.3+z*.17,hp.y*1.1-uTime*.75)).b,hg=(.30+.09*sin(z*2.3+uTime*.7))*(.8+.35*fl);float u=clamp((hp.y-.09)/hg,0.,1.);ff=max(ff,smoothstep(.0,.055,(.072*sqrt(u*4.+.15)*(1.-u)-abs(fx+(nz-.5)*.16*u))+(n2-.5)*.05)*step(.07,hp.y)*(1.-u*.55));}
     float beh=s.id>.435&&s.id<.445?.25:1.;add+=mix(vec3(1.5,.22,.03),vec3(3.8,1.9,.55),smoothstep(.25,.85,ff))*ff*fl*beh;float em=smoothstep(.12,.02,hp.y)*N(vec2(hp.x*2.6,uTime*.05)).b;add+=vec3(1.1,.20,.03)*em*em*1.4*fl;}
   float fd=length(vec2(hp.x,(hp.y-.30)*.9));add+=s.al*vec3(1.,.40,.12)*.60*exp(-fd*1.75)*fl*(mouth<0.?.8:.35+.65*smoothstep(-.4,.6,dot(s.n,normalize(vec3(-hp.x,.3-hp.y,.35)))));
   vec2 m=hp-vec2(.05,1.385);float l=length(m);if(l<.095){float mn=uTime*.02,a1=-uTime*.10,a2=-uTime*.0083+2.;vec2 h1_=vec2(-sin(a1),cos(a1)),h2_=vec2(-sin(a2),cos(a2));float hh=min(kSeg(m,vec2(0.),h1_*.070)-.0022,kSeg(m,vec2(0.),h2_*.046)-.0034);s.al=mix(s.al,vec3(.05,.03,.025),smoothstep(px*.4,-px*.4,hh));}}
}else{float fl=.86+.09*sin(uTime*7.1)*sin(uTime*3.3)+.45*uMus.x;vec2 e=w-vec2(cot_fire().x,.0);add+=s.al*vec3(1.,.38,.11)*.75*fl*exp(-length(e*vec2(1.2,1.))*1.5);
#endif
}`,
    play: 'wall',
    things(x, y, onWall) { if (!onWall) return null; const g = glassAt(), HK = .27, out = Math.abs(x) > g.half + .28, HR = out ? g.top + .02 : g.top + 1.10, sh = g.top + .22, i = Math.floor(x / HK); if (y < HR + .04 && y > HR - .5) { const k = hash2(i, 71); return { id: 'k' + i + out, x: (i + .5) * HK, y: Math.min(HR, Math.max(HR - .5, y)), w: .01, h: .01, note: .25 + .7 * hash2(i, 72), mode: 'sway', sound: k < .66 ? 'crystal' : 'leaf', stay: 1.6 }; }
      if (y > sh - .04 && y < sh + .27) { const c = -g.half * .34; if (Math.abs(x - c) < .26) return { id: 'cat', x: c, y: sh, w: .01, h: .01, note: .1, mode: 'sway', sound: 'leaf', stay: 2.4 }; const j = Math.floor(x / .262); return { id: 'd' + j, x: (j + .5) * .262, y: sh + .11, w: .12, h: .11, note: .4 + .55 * hash2(j, 61), mode: 'press', sound: 'tile', stay: .7 }; }
      if (y < .54) { const j = Math.floor(x / .205); return { id: 'w' + j, x: (j + .5) * .205, y: .30, w: .1025, h: .215, note: .05 + .5 * hash2(j, 9), mode: 'press', sound: 'wood', stay: .6 }; } return null; } },
  /* The gallery. Board-marked concrete, and one installation: the whole wall strung like a harp, the window set into it. Run a finger along the strings; the band's own notes light them */
  gallery: { name: 'Gallery', lamps: [['lantern', 4], ['votive', 7], ['moon', 5]], side: { shape: 'tall', h: 1.15, gap: .5 }, sound: ['concrete', 'concrete'], frameW: .084, play: 'wall',
    common: KIT + `
const float GSP=.104,GRAIL=.105;
/* a harp's strings: every C is red and every F is blue, so a hand can find its place */
vec3 gal_col(float n){float m=mod(n,7.);return m<.5?vec3(.72,.13,.09):abs(m-3.)<.5?vec3(.13,.22,.55):vec3(.83,.62,.27);}`,
    wall: `
float d=kWin(w)-FRAME;vec4 x=N(w*.33),y=N(w*1.7);vec2 sp;float si,sdn;bool sw=sideAt(w,sp,si,sdn);float sD=sw?sideD(sp)*uSd.y-FRAME*.55:9.;
/* concrete cast against sawn boards: each plank left its grain, its width and its own shade of grey */
float pl=w.y/.146,pi=floor(pl),pf=fract(pl);vec4 gr=N(vec2(w.x*.31+hi(vec2(pi,3.))*7.,w.y*4.6)),g2=N(vec2(w.x*2.3+pi*.37,w.y*.9));
vec3 con=vec3(.43,.425,.42)*(.76+.20*x.b+.09*y.b)*(.89+.17*hi(vec2(pi,9.)))*(.93+.13*gr.b)*(.96+.07*g2.b);float seam=min(pf,1.-pf)*.146;con*=mix(.88,1.,smoothstep(.0,.008,seam));
vec2 g=abs(fract(w/vec2(1.46,1.168)+.5)-.5)*vec2(1.46,1.168);con*=mix(.68,1.,smoothstep(.002,.007,.73-g.x));float hole=length(g-vec2(.43,.33));con*=mix(.30,1.,smoothstep(.013,.019,hole))*(1.+.10*smoothstep(.030,.019,hole));
con*=1.-.16*smoothstep(.55,.0,w.y)*N(vec2(w.x*.7,.3)).b;      /* a little damp rising from the floor */
s.al=con;s.n=normalize(vec3((x.rg-.5)*.15+(gr.rg-.5)*.10+vec2(0.,(pf-.5)*smoothstep(.014,.0,seam)*1.4),1.));s.gloss=.15;s.mask=0.;s.id=0.;
/* the strings: brass, stood a finger's width off the wall, so each has its shadow beside it */
float n=floor(w.x/GSP),fx=(fract(w.x/GSP)-.5)*GSP,m7=mod(n,7.),th=m7<.5||abs(m7-3.)<.5?.0080:.0060+.0012*hi(vec2(n,2.));
if(w.y>GRAIL&&d>.014&&sD>.014){
  s.al*=1.-.50*smoothstep(.017,.003,abs(fx-.013))*smoothstep(.014,.05,min(d,sD));
  float st=smoothstep(th+.0016,th-.0008,abs(fx)),rd=clamp(fx/th,-1.,1.),tw=.9+.2*sin(w.y*240.+n*1.7);
  s.al=mix(s.al,gal_col(n)*(.62+.70*sqrt(1.-rd*rd))*tw,st);s.n=normalize(mix(s.n,vec3(rd*.9,0.,.45),st));s.gloss=mix(s.gloss,1.,st);s.mask=smoothstep(.034,.004,abs(fx));s.id=(m7+.5)/8.;}
/* the rail they are pinned to, and a dark skirting under it */
float ry=w.y-GRAIL;if(abs(ry)<.024&&sD>.0){float k=ry/.024;s.al=vec3(.80,.58,.24)*(.42+.80*(1.-k*k))*(.88+.24*x.a);s.n=normalize(vec3(0.,k*.9,.55));s.gloss=.95;s.mask=0.;
  float pin=length(vec2(fx,ry));s.al=mix(s.al,vec3(.95,.80,.45),smoothstep(.0085,.0060,pin));s.al=mix(s.al,vec3(.16,.11,.05),smoothstep(.0040,.0028,pin));}
if(w.y<GRAIL-.024){s.al=vec3(.085,.085,.095)*(.8+.4*x.b);s.n=vec3(0.,0.,1.);s.gloss=.5;s.mask=0.;}
/* the label every gallery hangs beside the work */
{vec2 q=w-vec2(0.,uP.y-uP.z-FRAME-.118);float pb=kBox(q,vec2(.150,.044))-.005;if(pb<.012){s.al*=1.-.45*smoothstep(.012,.0,pb);}
 if(pb<0.){float ln=floor((q.y+.044)/.0215),inr=step(abs(fract((q.y+.044)/.0215)-.5),.15)*step(abs(q.x+.012*hi(vec2(ln,4.))),.118-.05*hi(vec2(ln,5.)))*step(.5,ln)*step(ln,2.5);
  s.al=vec3(.80,.585,.25)*(.72+.30*x.b+.25*smoothstep(-.010,0.,pb))*(1.-.55*inr);s.n=normalize(vec3((y.rg-.5)*.08,1.));s.gloss=.9;s.mask=0.;
  float sc=min(length(q-vec2(-.135,.030)),length(q-vec2(.135,.030)));s.al=mix(s.al,vec3(.25,.17,.07),smoothstep(.0065,.0045,sc));}}`,
    frame: `float pr=sin(k*3.14159);s.al=k<.17?vec3(.83,.61,.26)*(.55+.65*sin(k/.17*3.14159)):vec3(.085,.085,.095)*(.50+.95*pr);s.n=normalize(vec3(normalize(p+1e-4)*vec2(1.,-1.)*cos(k*3.14159)*.9,1.));s.gloss=k<.17?.95:.55;`,
    floor: `vec4 x=N(w*.45),y=N(w*1.9),z=N(w*.11);s.al=vec3(.40,.395,.39)*(.78+.24*x.b+.08*y.b)*(.9+.2*z.a);vec2 g=abs(fract(w/1.3+.5)-.5)*1.3;s.al*=mix(.50,1.,smoothstep(.003,.009,.65-max(g.x,g.y)));
float br=abs(w.y-.74),bm=smoothstep(.017,.013,br);s.al=mix(s.al,vec3(.80,.58,.24)*(.70+.40*x.a),bm);s.gloss=mix(1.15+.5*z.b,1.7,bm);s.n=normalize(vec3((x.r-.5)*.026,1.,(x.g-.5)*.026));s.id=bm;`,
    live: `if(onWall&&s.mask>.01){
  float n=floor(w.x/GSP);vec3 sc=gal_col(n),lit=uAmb*2.4+uSunC*.05+.03;
  add+=sc*s.mask*dot(wave,vec3(.5))*.8;
  /* plucked: a string moving too fast to see is a band of light */
  for(int i=0;i<uTugN;i++){if(uTugA[i].z!=0.)continue;float a=uTugA[i].x,dx=abs(w.x-uTug[i].x);if(a<.01||dx>.034)continue;float amp=.013*a*sin(3.1416*clamp((w.y-GRAIL)/4.4,0.,1.));add+=sc*lit*smoothstep(amp+.004,amp*.3,dx)*a*1.5;}
  /* the tune: the string for each note lights along its whole length, and a bead of light runs up it */
  float span=uHalf+.26;for(int i=0;i<6;i++){float g=noteGlow(i,1.5);if(g<.02)continue;float X=(floor((uNote[i].x*2.-1.)*span/GSP)+.5)*GSP,dx=abs(w.x-X);if(dx>.034)continue;float by=w.y-GRAIL-uNote[i].y*1.25;add+=sc*(lit*1.4+.09)*g*(smoothstep(.013,.002,dx)*.85+exp(-(dx*dx+by*by)*2000.)*2.2);}
}else if(!onWall&&s.id>.5)add+=vec3(.80,.58,.24)*dot(wave,vec3(.4))*.5;`,
    things(x, y, onWall) { if (!onWall || y < .135) return null; const i = Math.floor(x / .104), m = ((i % 7) + 7) % 7; return { id: 's' + i, x: (i + .5) * .104, y, w: .004, h: .004, note: (((i + 70) % 15) + .5) / 15, mode: 'press', sound: 'tile', stay: m === 0 || m === 3 ? 1.3 : .9 }; } },
  /* The organ. Its pipes crown the window and stand in a tower either side of it; every pipe can be played, and the ones the music plays breathe light */
  cathedral: { name: 'Cathedral', lamps: [['candle', 12, { row: true }], ['votive', 12], ['chandelier', 6], ['censer', 3]], side: { shape: 'gothic', h: 1.30, gap: .42 }, skip: '(i)==0.', sound: ['stone', 'stone'], frameW: .30,
    common: KIT + STONE + `
const float PW=.125;
/* foot and top of the pipe that stands at x, and how thick it is */
vec3 org_pipeAt(float i){float x=i*PW,a=abs(i),X=uHalf+FRAME,m=floor((X+.05)/PW),ft=1.04,tp;
  if(a<=m){float y=uP.y+1.1;for(int k=0;k<12;k++)y-=max(kWin(vec2(x,y))-FRAME-.115,0.)*.96;ft=max(y,1.04);tp=uP.y+FRAME+.415+(2.42-uP.z)*1.1+.34*pow(abs(cos(a/m*4.712)),1.4)+.05*step(a,.5);}
  else{float b=a-m-1.;tp=2.94-.105*abs(b-3.);}
  return vec3(ft,tp,PW*.5*(.80+.16*hi(vec2(a,5.))));}
float org_roll(float r,float c,float w){float k=(r-c)/w;return w*sqrt(max(0.,1.-k*k));}
vec3 org_flower(float t,float r){float n=floor(t/.19);vec2 q=vec2((fract(t/.19)-.5)*.19,r-.122);float l=length(q),a=atan(q.y,q.x),R=.040*(.74+.26*cos(a*5.+n));return vec3(l<R?.026*sqrt(max(0.,1.-l*l/R/R))*(1.-.75*exp(-l*l*9e3)):0.,step(l,R),n);}
float org_fh(float t,float r){float h=max(org_roll(r,.030,.026),0.);h+=-.030*sin(clamp((r-.066)/.112,0.,1.)*3.1416);h+=org_flower(t,r).x;h=max(h,org_roll(r,.200,.022));
  if(r>.236){float d=fract(t/.066)-.5;h=max(h,.030-abs(r-.268)*.75-abs(d)*.040);}return h;}
vec3 org_oak(vec2 w){vec4 g=N(vec2(w.x*2.3+.1*N(w*.7).a,w.y*.21)),f=N(vec2(w.x*9.,w.y*.7));return mix(vec3(.115,.052,.024),vec3(.30,.155,.070),g.b*.75+f.b*.35)*(.75+.5*g.a);}`,
    wall: `
float X=uHalf+FRAME,m=floor((X+.05)/PW),i=floor(w.x/PW+.5),a=abs(i);vec4 cl=N(w*.21);
/* limestone, tall courses, a blind arcade cut into it further along */
{float cs=floor(w.y/.82),lo=step(.36,fract(w.y/.82));vec2 sz=lo>.5?vec2(.78,.82*.64):vec2(.52,.82*.36),q=vec2(w.x+cs*.31+lo*.17,fract(w.y/.82)*.82-lo*.82*.36);s.al=vec3(.70,.62,.50)*stone(q+vec2(0.,(cs*2.+lo)*4.*sz.y),sz,.45,s.n,s.id)*(.66+.55*cl.b);
s.al=mix(s.al,s.al*vec3(1.12,.92,.74),step(.72,s.id));float tl=N(vec2(w.x*3.+w.y*3.,w.y*.4-w.x*.4)*(s.id>.5?vec2(1.,-1.):vec2(1.))).b;s.al*=.88+.24*tl;s.n=normalize(s.n+vec3((tl-.5)*.25,0.,0.));}s.id=0.;
if(a<=m+7.){
  vec3 P=org_pipeAt(i);float ed=(a<=m)?kWin(w)-FRAME:9.;
  /* the shadow the organ throws up the stone behind it */
  {float sh=0.;for(float k=-2.;k<2.5;k++){vec3 Q=org_pipeAt(i+k);sh+=smoothstep(.20,-.10,w.y-Q.y+.05*abs(k))*step(Q.x,w.y)*.2;}s.al*=1.-.62*sh;}
  if(w.y>P.x-.02){
    float r=P.z,u=(w.x-i*PW)/r,L=w.y-P.x,Ht=P.y-P.x,cap=r*.30*sqrt(max(0.,1.-u*u));
    if(L<Ht-.04&&w.y>P.x){s.al=vec3(.020,.013,.010);s.n=vec3(0,0,1);s.gloss=.0;}
    float rr=mix(.20,1.,smoothstep(-.02,.17,L));u/=rr;
    if(abs(u)<1.&&L>0.&&L<Ht+cap){
      float gp=mod(a,3.);bool gold=a<=m?gp<.5:mod(a-m-1.,2.)>.5;vec4 st=N(vec2(w.x*1.3+i*.37,w.y*.12)),ti=N(w*1.1+i*.13);
      s.al=(gold?vec3(.86,.55,.17):vec3(.72,.60,.44))*(.86+.44*st.b)*(.90+.3*ti.a);
      /* painted bands, as the Victorians did it: three stencils in turn */
      float k1=.36+.05*gp,b1=min(L-k1,k1+.20-L),b2=min(L-(Ht-.27),(Ht-.09)-L),b=max(b1,Ht>.62?b2:-1.);float ph=asin(clamp(u,-1.,1.))/3.1416;
      if(b>0.){vec3 gr=gp<.5?vec3(.20,.030,.028):gp<1.5?vec3(.018,.115,.120):vec3(.030,.045,.150),ink=vec3(.80,.56,.20);float v=(L-(b1>0.?k1:Ht-.27))/.045,d;
        if(gp<.5)d=abs(abs(fract(ph*2.+.5)-.5)*2.-abs(fract(v*.5)-.5)*2.)-.24;else if(gp<1.5){vec2 g=vec2(ph*3.,v),c=vec2(floor(g.y));g.x+=mod(c.x,2.)*.5;g=fract(g)-.5;d=length(g)-.26;d=max(d,-(length(g-vec2(.0,.14))-.17));}else d=abs(fract(ph*1.5+v*.5)-.5)-.16;
        s.al=mix(gr*(.8+.4*ti.b),ink,kIn(d,.07))*(.8+.3*st.b);if(b<.014)s.al=vec3(.84,.60,.22);if(b<.020&&b>.014)s.al*=.3;}
      s.n=normalize(vec3(u*.93,(ti.r-.5)*.10,sqrt(max(.03,1.-u*u*.88))));
      s.al*=(.50+.66*exp(-pow((u+.30)*2.6,2.)))*(1.-.50*smoothstep(.45,1.,abs(u)))+.10;
      /* the mouth: pressed-in lips, a gilded arch, a black slit */
      float my=L-.215;vec2 mq=vec2(u,my/r);if(L>.13&&L<.42){float og=mq.y-(1.32-1.5*abs(mq.x)-.35*mq.x*mq.x);if(mq.y>0.&&og<0.&&abs(mq.x)<.80){s.al*=1.22;s.n=normalize(vec3(mq.x*.18,-.34,1.));if(og>-.16)s.al=vec3(.95,.68,.26);}
        if(mq.y<0.&&mq.y>-.62&&abs(mq.x)<.80-.3*-mq.y){s.al*=.95;s.n=normalize(vec3(0.,.45,1.));}
        if(abs(mq.y+.02)<.13&&abs(mq.x)<.78)s.al=vec3(.010,.007,.006);}
      if(L>Ht-.016){s.al*=1.5;}if(L>Ht-.004){float in_=(L-Ht)/max(cap,.001);s.al=in_>0.&&abs(u)<.93?vec3(.015):s.al;}
      s.al*=mix(.35,1.,smoothstep(0.,.13,L));s.gloss=1.1;s.mask=.10+.90*clamp(L/Ht,0.,1.);
    }
  }
  /* the case: a carved rail that follows the window, and linenfold panels under the towers */
  float rl=a<=m?ed:w.y<1.04?1.04-w.y:9.;bool low=a>m;
  if(!low&&w.y<P.x&&ed>.115)rl=.115;
  if(rl<.13&&w.y<P.x+.02||low&&w.y<1.05){
    float t=low?w.x:kRunW(w),r=low?1.045-w.y:.115-rl;vec2 dr=low?vec2(0.,1.):kWinN(w);
    s.al=org_oak(low?w.yx:vec2(r*3.,t*.7));s.gloss=.55;s.n=vec3(0,0,1);s.mask=0.;
    if(r<.115){float h1_=org_roll(r,.018,.016),pr=(r-.018)/.016;if(abs(pr)<1.)s.n=normalize(vec3(-dr*pr,.5));else{vec2 q=vec2((fract(t/.105)-.5)*.105,r-.074);float lf=length(vec2(abs(q.x)-.022,q.y*.9-.6*abs(q.x)+.006))-.021,sd=length(q-vec2(0.,.016))-.011;float d=min(lf,sd);s.al=mix(s.al*.55,vec3(.80,.55,.19)*(.7+.5*N(w*3.).b),kIn(d,.002));s.n=normalize(vec3(clamp(-q*22.,-1.,1.)*step(d,0.),1.));s.mask=kIn(d,.002)*.9;s.id=1.;}}
    else{float px_=fract((abs(w.x)-X-.05)/.23)-.5,py=w.y;vec2 q=vec2(px_*.23,py-.47);float d=kBox(q,vec2(.092,.36));float fold=cos(q.x*3.1416/.034);s.n=normalize(vec3(d<0.?sin(q.x*3.1416/.034)*.8:-sign(q.x)*step(abs(q.y),abs(q.x)+.27)*.5*step(d,.012),d<0.?0.:0.,1.));float tip=.36-abs(q.y)-.030*(.5+.5*fold);if(d<0.)s.al*=tip>0.?(.70+.5*fold*.5+.25):.35;s.al*=mix(.30,1.,smoothstep(.0,.010,abs(d)));s.al*=.9;}
  }
}else{
  /* beyond the towers: a wall arcade of little pointed arches on slim shafts */
  float per=.40,c=(fract(w.x/per)-.5)*per;vec2 q=vec2(abs(c),w.y-.62);float R=per*.92,dA=q.y>0.?length(q+vec2(R-per*.5,0.))-R:q.x-per*.5;dA=max(dA,-w.y+.10);
  if(w.y<1.02&&w.y>.08){float in_=-dA-.028;if(in_>.0){s.al*=mix(.30,.62,smoothstep(0.,.10,in_));s.n=normalize(vec3(-sign(c)*smoothstep(.05,0.,in_)*.8,0.,1.));}else if(q.y>0.){float k=(dA+.014)/.014;s.n=normalize(vec3(normalize(q+vec2(R-per*.5,0.))*vec2(sign(c),1.)*clamp(k,-1.,1.),.7));s.al=vec3(.72,.65,.55)*(.8+.3*cl.b);}
    float cx=(per*.5-q.x)/.024;if(cx<1.&&q.y<.0){s.al=vec3(.16,.15,.17)*(.8+.6*N(w*2.).b);s.n=normalize(vec3(-sign(c)*cx*.9,0.,sqrt(max(.05,1.-cx*cx))));s.gloss=1.;if(q.y>-.07||w.y<.15){s.al=vec3(.74,.67,.56);s.gloss=.2;s.n=normalize(vec3(-sign(c)*cx*.7,sin(w.y*150.)*.4,1.));}}}
  if(abs(w.y-1.06)<.035){s.al=vec3(.74,.67,.56)*(.8+.3*cl.b);s.n=normalize(vec3(0.,cos((w.y-1.025)/.07*3.1416),.7));}
}
/* the organ case ends against a clustered pier: a big shaft between two slim dark ones, ringed, with a leafy capital */
{float x=abs(w.x)-(m+7.5)*PW-.13;s.al*=mix(1.,mix(.42,1.,smoothstep(.13,.30,abs(x))),step(abs(x),.30));if(abs(x)<.145){float u=x/.075,big=step(abs(u),1.);if(big<.5)u=(abs(x)-.110)/.035*sign(x);bool rg=abs(mod(w.y,1.04)-.02)<.030;vec4 q=N(vec2(w.x*1.4,w.y*.4));s.al=big>.5?vec3(.72,.64,.52)*(.72+.45*q.b):vec3(.115,.120,.135)*(.7+.8*q.b);if(rg)s.al=vec3(.74,.66,.54)*(.8+.3*q.b);s.n=normalize(vec3(u*.93*sign(w.x),rg?cos((mod(w.y,1.04)+.01)/.06*3.1416)*.8:0.,sqrt(max(.06,1.-u*u))));s.gloss=big>.5?.3:1.2;s.mask=0.;s.id=0.;s.al*=mix(.45,1.,smoothstep(1.,.72,abs(u)));
  float cy=w.y-2.74;if(cy>0.&&cy<.24){float lf=abs(fract(x/.062+(cy>.12?.5:0.))-.5),yy=fract(cy/.12);float e=lf*2.-(1.-yy*yy);s.al=vec3(.76,.68,.55)*(e<0.?.75+.4*yy:.35)*(.8+.3*q.b);s.n=normalize(vec3((fract(x/.062+(cy>.12?.5:0.))-.5)*1.6*sign(w.x),.5*yy,1.));s.gloss=.3;if(e<0.&&e>-.12){s.al=vec3(.82,.56,.20);s.mask=.7;s.id=1.;}}
  if(w.y>2.98){float v=(w.y-2.98)/.07;if(v<1.){s.al=vec3(.74,.66,.54);s.n=normalize(vec3(0.,cos(v*3.1416),.7));}}if(w.y<.16){s.al=vec3(.62,.55,.45)*(.7+.4*q.b);s.n=normalize(vec3(0.,cos(w.y/.16*9.4)*.8,1.));s.gloss=.3;}}}`,
    frame: `float r=k*FRAME,t=kRun(p,w),e=.0016;float h=org_fh(t,r),hr=(org_fh(t,r+e)-h)/e,ht=(org_fh(t+e,r)-h)/e;bool sd=abs(w.x)>uHalf+FRAME+.01;vec2 o=sd?normalize(p*vec2(1.,-1.)+1e-4):kWinN(w);
s.n=normalize(vec3(-o*hr-vec2(o.y,-o.x)*ht,1.));vec4 x=N(w*.6),y=N2(w*1.4);s.n=normalize(s.n+vec3((y.ba-.5)*.18,0.));s.al=vec3(.70,.63,.52)*(.72+.5*x.b)*(.62+.46*smoothstep(-.03,.02,h));s.gloss=.25;
/* old colour in the hollow: madder red, and gilded flowers */
vec3 f=org_flower(t,r);float hol=smoothstep(.070,.078,r)*smoothstep(.176,.168,r),wear=smoothstep(.30,.42,N(w*1.3).b);s.al=mix(s.al,(mod(f.z,2.)<.5?vec3(.27,.035,.030):vec3(.030,.060,.17))*(.7+.5*x.b)*mix(.4,1.,smoothstep(0.,.03,abs(r-.122))),hol*wear);
if(f.y>.5){s.al=vec3(.86,.60,.22)*(.55+.6*x.b)*(.6+18.*f.x);s.mask=.9;s.id=1.;s.gloss=.9;}`,
    floor: `
/* cut-marble pavement: porphyry discs caught in ribbons of small triangles */
float C=1.44;vec2 v=w-vec2(0.,1.30),id=floor(v/C+.5),f=v-id*C;float r=length(f),a=atan(f.y,f.x);vec4 x=N(w*.45),y=N(w*1.1+x.rg*.5);float vein=smoothstep(.055,0.,abs(y.b-.5));
vec3 wh=vec3(.44,.395,.32)*(.80+.3*x.b)-vein*.10,rd=vec3(.150,.026,.030)*(.7+.9*N2(w*1.2).b),gr=vec3(.022,.078,.060)*(.7+1.*N2(w*1.1).a),bk=vec3(.040,.034,.038)+vein*.05,gd=vec3(.42,.27,.09)*(.8+.4*y.a);
vec2 g=vec2(f.x+f.y,f.x-f.y)/.52,gi=floor(g),gf=abs(fract(g)-.5);float ck=mod(gi.x+gi.y,2.),j=max(gf.x,gf.y);s.al=ck<.5?wh*(.84+.2*h1(gi)):bk*1.15;if(ck>.5&&abs(j-.36)<.020)s.al=wh*.6;if(ck>.5&&j<.10)s.al=rd*1.3;s.al*=mix(.55,1.,smoothstep(.499,.493,j));
float cross_=min(abs(f.x),abs(f.y));if(cross_<.095){float t=abs(f.x)<abs(f.y)?f.y:f.x,k=(abs(f.x)<abs(f.y)?f.x:f.y);s.al=wh;if(abs(k)<.055){vec2 q=vec2(t/.055,k/.055+.5);float tr=step(abs(fract(q.x)-.5)*2.,fract(q.y));s.al=tr>.5?(mod(floor(q.x),2.)<.5?rd*1.3:gd):bk;}s.al*=mix(.5,1.,smoothstep(0.,.004,abs(abs(k)-.055)));}
if(r<.54){s.al=wh;if(r<.30)s.al=mod(id.x+id.y,2.)<.5?rd*1.25:gr*1.35;else if(r>.345&&r<.485){float n=30.,q=(a/6.2832+.5)*n,k=(r-.345)/.14,hh=fract(k*2.);float tr=step(abs(fract(q+floor(k*2.)*.5)-.5)*2.,hh);s.al=tr>.5?(mod(floor(q),3.)<.5?gd:mod(floor(q),3.)<1.5?rd*1.4:gr*1.5):wh*.85;s.al*=mix(.5,1.,smoothstep(0.,.03,min(hh,1.-hh)));}
 float e=min(min(abs(r-.30),abs(r-.345)),min(abs(r-.485),abs(r-.54)));s.al*=mix(.35,1.,smoothstep(0.,.005,e));}
s.gloss=1.45;s.n=normalize(vec3((x.r-.5)*.020+(h1(gi)-.5)*.010,1.,(x.g-.5)*.020+(h1(gi+9.)-.5)*.010));`,
    live: `if(onWall){
  float i=floor(w.x/PW+.5),h=h1(vec2(i,2.));
  if(s.id>.9){add+=s.mask*s.al*wave*5.;}
  else if(s.mask>.08){
    if(uArr<7.){float o=1.-smoothstep(0.,1.,(uArr-.7-1.5*h)/1.5);o*=o;vec3 q2=q+vec3(0.,o*1.3,0.);Surf z=grab(q2,true);if(o>.002){if(z.mask>.08&&z.id<.9&&matUV(q2).y<1.)s=z;else{s.al=vec3(.020,.013,.010);s.mask=0.;}}}
    float m=(s.mask-.10)/.90,X=uHalf*(WIDE==1?1.75:.98);vec3 g=vec3(0);
    for(int k=0;k<6;k++){float t=uNote[k].y;if(t<0.||floor((uNote[k].x*2.-1.)*X/PW+.5)!=i)continue;float up=m-t*1.5;g+=uNote[k].z*mix(uPal[k]*uPal[k],vec3(1.,.66,.28),.45)*(exp(-t*1.5)*(.10+1.5*exp(-m*9.))+.9*exp(-t*.9)*exp(-up*up*40.));}
    float f=kHeld(w,0.);g+=f*vec3(1.,.70,.34)*(.22+1.3*exp(-m*7.));
    add+=(s.al*2.2+.06)*g*step(.09,s.mask);
  }}`,
    play: 'wall',
    things(x, y, onWall) { if (!onWall) return null; const PW = .125, G = glassAt(), X = G.half + .30, top = G.top, m = Math.floor((X + .05) / PW), i = Math.round(x / PW), a = Math.abs(i); if (a > m + 7) return null; const foot = a > m ? 1.04 : Math.max(1.04, top - G.P / 2), tp = a > m ? 2.94 - .105 * Math.abs(a - m - 4) : top + .715 + (2.42 - G.P) * 1.1 + .34 * Math.abs(Math.cos(a / m * 4.712)) ** 1.4; if (y < foot || y > tp + .05) return null; return { id: 'p' + i, x: i * PW, y: (foot + tp) / 2, w: PW * .5, h: (tp - foot) / 2, note: .5 + .5 * i / (m + 7), mode: 'sway', sound: 'stone', stay: .9 }; } },
  /* The library. No two books alike; they arrive by sliding up into their places, and the ones the music knows show their gold */
  library: { name: 'Library', lamps: [['booklamp', 4], ['candle', 5], ['oillamp', 5], ['candelabra', 3]], side: { shape: 'tall', h: .9, gap: .3 }, skip: 'true', sound: ['book', 'wood'], frameW: .19,
    common: KIT + `
const float SH=.37,BAY=.92,SLOT=.0922;
vec3 lib_leather(float h){return h<.16?vec3(.30,.042,.040):h<.30?vec3(.045,.145,.105):h<.45?vec3(.050,.080,.205):h<.60?vec3(.33,.19,.085):h<.72?vec3(.165,.055,.125):h<.82?vec3(.52,.42,.26):h<.91?vec3(.050,.045,.048):vec3(.06,.20,.24);}
vec3 lib_oak(vec2 w){vec4 g=N(vec2(w.x*.22+.02*N(w*vec2(.3,1.3)).a,w.y*2.4)),f=N(vec2(w.x*.6,w.y*9.));return mix(vec3(.085,.036,.016),vec3(.265,.130,.056),g.b*.72+f.b*.38)*(.75+.5*g.a);}
/* one slot of a shelf holds two or three standing books, or a pile lying flat. (slot along the wall, shelf) and where in it 0..1.
   Gives: left edge, right edge, height, a number of its own. things() repeats this exactly */
vec4 lib_book(float i,float r,float f,out float kind){float h=hi(vec2(i,r*7.+1.)),g=hi(vec2(i,r*7.+2.)),t=.205+.095*hi(vec2(floor(i/3.),r*7.+3.));kind=0.;
  if(h<.38){float a=.40+.22*g;return f<a?vec4(0.,a,t+.020*g,g):vec4(a,1.,t-.030*h*2.,fract(g*7.+.3));}
  if(h<.80){float a=.27+.10*g,b=.62+.12*h;return f<a?vec4(0.,a,t-.012,fract(g*5.)):f<b?vec4(a,b,t+.018*g,fract(g*11.+.2)):vec4(b,1.,t-.035*g,fract(g*17.+.6));}
  if(h<.93){return vec4(0.,1.,t-.02,fract(g*3.+.1));}
  kind=1.;return vec4(0.,1.,.10+.07*g,g);}`,
    wall: `
float r=floor(w.y/SH),y=w.y-r*SH-.030,bx=w.x+.46,b=floor(bx/BAY),x_=bx-b*BAY;bool post=x_<.045||x_>BAY-.045;float top=uP.y;
if(y<0.||post){
  /* shelves with a beaded lip; posts reeded and pinned with brass */
  if(post){float px=(x_<.045?x_:x_-BAY)/.045;s.al=lib_oak(w.yx*1.1+b)*1.15;float rd=fract(px*1.5+.25)-.5;s.n=normalize(vec3(abs(px)<.92?rd*1.7:sign(px)*1.4,0.,.8));s.al*=mix(.45,1.,smoothstep(.5,.34,abs(rd)));
    vec2 c=vec2(px*.045,mod(w.y,SH)-.015);if(abs(c.y)<.026){s.al=lib_oak(w*1.1)*1.2;s.n=normalize(vec3(0.,c.y*18.,.8));float q=length(c)-.010;if(q<0.){s.al=vec3(.85,.56,.20);s.n=normalize(vec3(c*70.,1.));s.gloss=1.6;s.mask=.0;}else s.al*=mix(.5,1.,smoothstep(0.,.006,q));}
  }else{float k=(y+.030)/.030;s.al=lib_oak(w*1.1+r*.37)*mix(.75,1.35,k);s.n=normalize(vec3(0.,cos(k*3.1416)*-.9+ (k>.62?.5:0.),1.));if(abs(k-.60)<.05)s.al*=.4;float wn=N(w*vec2(1.2,.3)+r).b;s.al*=mix(1.,1.5,smoothstep(.60,.75,wn)*step(.62,k));}
  s.gloss=max(s.gloss,.55);
}else{
  float sx=(x_-.045)/.0922;float i=min(floor(sx),8.),f=sx-i;i+=b*9.;float kind;vec4 B=lib_book(i,r,f,kind);float W=(B.y-B.x)*SLOT*.5,x=(f-(B.x+B.y)*.5)*SLOT,h=B.w;
  s.al=vec3(.020,.012,.009)*(1.+3.*smoothstep(.10,.0,y));s.n=vec3(0,0,1);
  if(kind<.5){
    /* the last book in some rows leans on its neighbour */
    float set_=hi(vec2(i*3.+floor(B.x*9.),r+90.)),T=B.z;W-=.0012+.0012*set_;
    if(y<T&&abs(x)<W){
      float u=x/W,v=y/T,g=h1(vec2(i+floor(B.x*7.)*.37,r+.5));vec3 L=lib_leather(g);vec4 lt=N(w*2.1+g*7.),fb=N2(w*2.6+g);bool cloth=h1(vec2(g,3.))>.62;
      s.al=L*(.92+.6*lt.b)*(cloth?.86+.28*fb.a:1.);s.gloss=cloth?.12:.55;s.id=.02+.96*h;
      s.n=normalize(vec3(u*(1.15-.35*step(.030,W)),0.,.72)+vec3((fb.ba-.5)*.22,0.));
      /* raised cords, with blind tooling between them */
      float n=4.+floor(3.*h1(vec2(g,5.))),cd=abs(fract(v*n+.02)-.5);float rb=smoothstep(.43,.475,cd);if(!cloth){s.n=normalize(s.n+vec3(0.,sign(fract(v*n+.02)-.5)*rb*-1.1,0.));s.al*=1.+.28*rb;s.al*=mix(.62,1.,smoothstep(.0,.05,abs(cd-.41)));}
      float gd=0.,style=h1(vec2(g,9.));vec3 au=vec3(.98,.66,.20)*(.75+.45*lt.a);float eu=1.-abs(u);
      if(!cloth)gd=max(gd,smoothstep(.018,.008,abs(cd-.395))*step(.10,eu));gd=max(gd,smoothstep(.007,.003,abs(v-.045))+smoothstep(.007,.003,abs(v-.955)));
      /* the title on a label of another leather, in letters too small to read */
      float ly=cloth?.72:(floor(n*.72)+.48)/n,lh=.40/n;if(abs(v-ly)<lh&&style>.25){float q=lh-abs(v-ly);s.al=mix(lib_leather(fract(g*3.7+.2))*.8,vec3(.10,.03,.02),.3)*(.8+.4*lt.b);if(q<.008||eu<.12)gd=1.;else{vec2 tq=vec2(x/.0040,(v-ly)*T/.0105);float row=floor(tq.y+.5),lk=h1(vec2(floor(tq.x),row+g*50.));gd=max(gd,step(.30,lk)*step(abs(fract(tq.y+.5)-.5),.30)*step(abs(row),1.)*step(.24+.2*h1(vec2(row,g)),eu)*.95);}}
      /* a small device stamped in each empty panel */
      if(!cloth&&style>.45){vec2 q=vec2(x,(fract(v*n+.02)-.5)*T/n);float dd=style>.8?abs(q.x)+abs(q.y)-.0058:style>.62?max(abs(q.x),abs(q.y))*.5+(abs(q.x)+abs(q.y))*.5-.0052:abs(length(q)-.0052)-.0012;if(abs(v-ly)>lh+.02)gd=max(gd,smoothstep(.0010,-.0010,dd));}
      if(cloth&&style>.5)gd=max(gd,smoothstep(.004,.001,abs(abs(v-.5)-.40))+smoothstep(.0030,.0010,abs(abs(x)-W*.62))*step(abs(v-.36),.16));
      gd=min(gd,1.)*smoothstep(.12,.42,lt.b+.25);s.al=mix(s.al,au,gd);s.mask=gd;s.gloss=mix(s.gloss,1.3,gd);
      /* rubbed corners, a torn headcap, dust along the top */
      float wr=smoothstep(.10,.0,min(v,1.-v)*T/.10+(lt.a-.4)*.6)+smoothstep(.10,.0,eu)*.35;s.al=mix(s.al,s.al*1.7+vec3(.045,.032,.020),wr*.45);
      s.al*=mix(.30,1.,smoothstep(0.,.0035,W-abs(x)))*(.72+.28*set_)*mix(.62,1.,smoothstep(.0,.05,y+.02));if(T-y<.004)s.al*=1.5;
    }else if(y<T+.02)s.al*=.6;
  }else{
    /* a pile lying flat, and something kept on top of it */
    float T=B.z,n=3.,k=floor(y/T*n),v=fract(y/T*n),q=h1(vec2(i,k+r*5.)),W2=SLOT*(.47-.09*q),xx=x-(h1(vec2(i+4.,k+r))-.5)*.010;
    if(y<T&&abs(xx)<W2){vec3 L=lib_leather(fract(q*3.1));bool pg=v>.17&&v<.83&&q>.45;s.al=pg?vec3(.60,.52,.38)*(.62+.35*N(vec2(w.x*.5,w.y*22.)).b):L*(.8+.4*N(w*2.).b);s.n=normalize(vec3(0.,pg?0.:(v-.5)*1.6,1.));if(!pg&&q<=.45){float gd=step(abs(abs(xx)-.024),.0014)+step(abs(xx),.013)*step(abs(v-.5),.12);s.al=mix(s.al,vec3(.9,.6,.2),min(gd,1.));s.mask=min(gd,1.);}s.al*=mix(.4,1.,smoothstep(.0,.10,min(v,1.-v)));s.id=.02+.96*q;s.gloss=.4;}
    float o=y-T;if(o>0.){float wh=h1(vec2(i,r+60.));
      if(wh<.30){/* a glass paperweight */vec2 c=vec2(x,o-.026);float l=length(c)/.027;if(l<1.){vec3 N_=vec3(c/.027,sqrt(1.-l*l));vec4 sw=N(c*9.+N_.xy*.5);s.al=mix(vec3(.05,.22,.30),vec3(.75,.35,.25),smoothstep(.4,.6,sw.b))*(.35+.6*N_.z);s.n=N_;s.gloss=2.0-.1;}}
      else if(wh<.60){/* an hour-glass */float a=abs(o-.055),hw=.008+.30*max(a-.004,0.);hw=min(hw,.020);if(o<.112&&a>.048){if(abs(x)<.027){s.al=vec3(.80,.52,.18);s.n=normalize(vec3(0.,(a-.052)*60.*sign(o-.055),1.));s.gloss=1.5;}}else if(o<.11&&abs(x)<hw){bool sd=o<.055?o<.030-abs(x)*.5:o<.075&&abs(x)<hw-.002;s.al=sd?vec3(.85,.50,.18):vec3(.20,.26,.26)*(.5+.9*pow(abs(x)/hw,3.));s.n=normalize(vec3(x/hw,0.,.6));s.gloss=1.8;}if(o<.11&&abs(abs(x)-.0235)<.0018)s.al=vec3(.70,.45,.16);}
      else if(wh<.66){/* a small brass moon on a stand */vec2 c=vec2(x,o-.068);float l=length(c),m=max(l-.036,-(length(c-vec2(.018,.008))-.030));if(m<0.){s.al=vec3(.92,.64,.24);s.n=normalize(vec3(c*24.,1.));s.gloss=1.6;s.mask=.7;s.id=.5;}if(o<.034&&abs(x)<.0022||o<.006&&abs(x)<.020)s.al=vec3(.65,.42,.15);}
      else if(wh<.90){/* a trailing plant in a jar */if(o<.036&&abs(x)<.022-.10*abs(o-.018)){s.al=vec3(.36,.15,.08)*(1.-abs(x)*18.);s.n=normalize(vec3(x*40.,0.,1.));}for(int k2=0;k2<9;k2++){float a=float(k2);vec2 c=vec2((h1(vec2(a,i))-.5)*.080,o-.040-.030*h1(vec2(a,i+3.)));vec2 q2=rot(a*1.7)*(vec2(x,0.)-vec2(c.x,-c.y));float d=length(q2*vec2(1.9,1.))-.014;if(d<0.){s.al=mix(vec3(.05,.17,.06),vec3(.14,.33,.10),h1(vec2(a,9.)))*(.7+smoothstep(.0,.0025,abs(q2.x)));s.n=normalize(vec3(q2*30.,1.));}}}
    }
  }
  /* depth of the shelf: dark at the back and under the board above, lit on the lip */
  s.al*=mix(.38,1.,smoothstep(0.,.055,SH-.030-y))*mix(.55,1.,smoothstep(0.,.016,min(x_-.045,BAY-.045-x_)));
}
#if WIDE==1
{ /* the ladder, on its brass rail */
  float lx=w.x+uHalf+FRAME+.62,ry=2.28;float rl=abs(w.y-ry);if(rl<.013){s.al=vec3(.80,.52,.18);s.n=normalize(vec3(0.,(w.y-ry)*60.,.8));s.gloss=1.6;s.mask=0.;}else if(w.y<ry)s.al*=mix(.55,1.,smoothstep(0.,.035,ry-.013-w.y));
  float ly=w.y,hw=.185+.012*(ry-ly),sd=abs(abs(lx)-hw);if(ly<ry+.10){float rg=abs(mod(ly+.02,.285)-.1425)-.1225;if(abs(lx-.05)<hw&&ly>.0)s.al*=mix(.62,1.,smoothstep(-.005,.030,min(abs(abs(lx-.03)-hw)-.02,.1425-.0-abs(mod(ly+.045,.285)-.1425)+.02)));
    if(sd<.021){s.al=lib_oak(w.yx*1.3+4.)*1.9;s.n=normalize(vec3((abs(lx)-hw)*sign(lx)*55.,0.,1.));s.gloss=.8;s.mask=0.;}
    else if(abs(lx)<hw&&.1425-abs(mod(ly+.02,.285)-.1425)<.017){float v=mod(ly+.02+.1425,.285)-.1425;s.al=lib_oak(w*1.3)*(1.7-.5*smoothstep(.12,.0,abs(lx)));s.n=normalize(vec3(0.,v*70.,1.));s.gloss=.9;s.mask=0.;}
    if(abs(ly-ry-.02)<.05&&sd<.030){s.al=vec3(.72,.46,.16);s.n=normalize(vec3((abs(lx)-hw)*sign(lx)*40.,(ly-ry-.02)*20.,1.));s.gloss=1.5;}}
}
{ /* a round niche for the great globe: the globe itself turns, see live */
  vec2 c=w-vec2(uHalf+FRAME+.74,1.62);float l=length(c);if(l<.47){float k=(l-.385)/.085;if(l>.385){s.al=lib_oak(vec2(atan(c.y,c.x)*.4,l*2.))*1.35;s.n=normalize(vec3(c/l*cos(k*3.1416*1.0)*-1.2,1.));s.gloss=.7;s.mask=0.;if(abs(k-.5)<.08){s.al=vec3(.85,.56,.2);s.gloss=1.5;}}else{s.al=vec3(.030,.018,.012)*(1.+1.5*l);s.n=vec3(-c*1.8,1.);s.n=normalize(s.n);s.mask=0.;s.gloss=0.;
    vec2 f=c+vec2(0.,.30);if(f.y<.02&&f.y>-.09&&abs(f.x)<.13-.9*abs(f.y+.02)+.03){s.al=lib_oak(c*2.)*1.6;s.n=normalize(vec3(c.x*4.,.4,1.));}s.id=0.;}}
}
#endif`,
    frame: `float r=k*FRAME,t=kRun(p,w),c=kCell(.13);bool sd=false;vec2 o=kWinN(w);s.al=lib_oak(vec2(t,r*1.3))*1.35;s.gloss=.75;
float a=0.;if(k<.16)a=(k/.16-.5)*2.;else if(k<.74){/* carved running oak leaf in a hollow */vec2 q=vec2((fract(t/c)-.5)*c,r-.45*FRAME);float sg_=mod(floor(t/c),2.)<.5?1.:-1.;q.y*=sg_;float st=abs(q.y+.016*cos(q.x/c*6.2832*.5*2.))-.0045;vec2 e=rot(.75)*(q-vec2(.004,.012));float lf=length(e*vec2(1.,2.0))-.040*(.80+.20*cos(e.x*170.));float ac=length(q-vec2(-.035,-.022))-.012;float d=min(min(st,lf),ac);float ht=smoothstep(.004,-.012,d);s.al*=mix(.42,1.25,ht);s.n=normalize(vec3(-o*(k-.45)*1.0+vec2(clamp(-q.x*20.,-1.,1.),q.y*18.)*step(d,.002)*.6,1.));if(ac<0.){s.al=vec3(.88,.58,.20)*(1.-20.*max(0.,ac+.010));s.gloss=1.4;s.mask=.6;s.id=.5;}if(lf<0.&&abs(e.y)<.0016)s.al*=.5;a=9.;}
else a=((k-.74)/.26-.5)*2.;if(a<5.){s.n=normalize(vec3(o*a*1.1,.8));s.al*=mix(.5,1.,smoothstep(1.,.75,abs(a)));}`,
    floor: `
vec4 x=N(w*.45);vec2 u=w/.115;float r=floor(u.y),q=mod(r,2.);vec2 g=q<.5?vec2(u.x+u.y,u.y):vec2(u.x-u.y,u.y);float i=floor(g.x*.7),f=fract(g.x*.7);vec4 g_=N(vec2(g.x*.23+i*.31,w.y*.5+i*.17));s.al=mix(vec3(.115,.050,.022),vec3(.30,.150,.070),g_.b)*(.72+.45*h1(vec2(i,r)))*mix(.42,1.,smoothstep(.0,.05,min(f,1.-f)))*mix(.6,1.,smoothstep(.0,.05,fract(u.y)));s.gloss=.9;s.n=normalize(vec3((g_.r-.5)*.06,1.,(h1(vec2(i,r))-.5)*.03));
/* a worn Persian rug */
vec2 c=w-vec2(0.,1.62),hs=vec2(1.62,.92);float d=min(hs.x-abs(c.x),hs.y-abs(c.y));if(d>-.055){if(d<0.){if(hs.y-abs(c.y)>0.&&abs(fract(c.y/.022)-.5)<.30+.1*x.b&&abs(c.x)<hs.x+.05){s.al=vec3(.42,.36,.26)*(.6+.5*x.b);s.gloss=0.;}else s.al*=.55;}
 else{vec2 wv=vec2(c.x/.0085,c.y/.0085);vec2 cq=(floor(wv)+.5)*.0085;float D=min(hs.x-abs(cq.x),hs.y-abs(cq.y));vec3 md=vec3(.205,.052,.045),nv=vec3(.030,.042,.110),cr=vec3(.46,.37,.23),tl=vec3(.045,.140,.135);vec3 C=md;
  if(D<.03)C=nv;else if(D<.05)C=cr;else if(D<.24){float al_=hs.x-abs(cq.x)<hs.y-abs(cq.y)?cq.y:cq.x;vec2 e=vec2(abs(fract(al_/.20)-.5)*.20,D-.145);float ro=length(e)-.045*(1.+.22*cos(atan(e.y,e.x)*8.)),ro2=length(e-vec2(.10,0.))-.020;C=nv;if(ro<0.)C=ro<-.018?cr:vec3(.36,.10,.05);if(ro2<0.)C=tl*1.4;if(abs(e.y-.022*cos(al_/.20*6.2832))<.005)C=cr*.8;}else if(D<.26)C=cr;else if(D<.285)C=tl;
  else{vec2 e=abs(cq);float me=e.x/.78+e.y/.42;if(me<1.){C=nv;float st=fract(me*4.);if(st<.12)C=cr;float fl=cos(atan(cq.y*1.8,cq.x)*8.);if(me<.42+.08*fl)C=vec3(.36,.10,.05);if(me<.27+.06*fl)C=cr;if(me<.14)C=tl*1.3;}else{vec2 g2=cq/.17;g2.x+=mod(floor(g2.y),2.)*.5;vec2 e2=fract(g2)-.5;float m=length(e2)-.20*(1.+.3*cos(atan(e2.y,e2.x)*5.));if(m<0.)C=m<-.10?cr:mix(tl,nv,h1(floor(g2)));if(abs(me-1.06)<.02)C=cr;}}
  s.al=(C*.92+.022)*(.72+.6*N(cq*.8).b)*(.80+.30*h1(floor(wv)))*mix(.7,1.,abs(fract(wv.y)-.5)*2.);s.al=mix(s.al,s.al*1.6+.03,smoothstep(.55,.8,x.a)*.4);s.gloss=.0;s.n=normalize(vec3((x.r-.5)*.15,1.,(x.g-.5)*.15));}}
 else s.al*=mix(.55,1.,smoothstep(-.055,-.13,d));`,
    live: `if(onWall){
  if(uArr<7.&&s.id>.015&&s.mask<.95){float o=1.-smoothstep(0.,1.,(uArr-.5-2.2*fract(s.id*7.3+floor(w.x/.46)*.37))/.9);if(o>.002){Surf z=grab(q+vec3(0.,o*.36,0.),true);float y=mod(w.y,SH);if(z.id>.015&&y+o*.36<SH)s=z;else{s.al=vec3(.020,.012,.009);s.mask=0.;}}}
  float g=0.;if(s.mask>.05){for(int k=0;k<6;k++)if(uNote[k].y>=0.)g+=smoothstep(.10,.03,abs(s.id-uNote[k].x))*uNote[k].z*(1.-exp(-uNote[k].y*14.))*exp(-uNote[k].y*.9);}
  add+=s.mask*vec3(1.,.62,.20)*(wave*2.6+g*1.3+uMus.w*.05+.25*kTouch(w,0.,.3));add+=s.al*g*.8*step(.05,s.mask);
#if WIDE==1
  {vec2 c=(w-vec2(uHalf+FRAME+.74,1.62))/.285;float l=dot(c,c);if(l<1.){vec3 N_=vec3(c,sqrt(1.-l)),P_=N_;P_.xy=rot(.41)*P_.xy;float sp=0.;for(int i=0;i<uTugN;i++)if(uTugA[i].z==0.&&abs(uTug[i].x-uHalf-FRAME-.74)<.04&&abs(uTug[i].y-1.62)<.04){float u=clamp(uTugA[i].y/3.4,0.,1.);sp=6.2832*3.*(1.-pow(1.-u,3.));}float lon=atan(P_.x,P_.z)+uTime*.10-sp,lat=asin(P_.y);vec2 m=vec2(lon*.318,lat*.55);float ln=N(m*.62+vec2(0.,.2)).b*.72+N(m*2.1).b*.30;bool land=ln>.545;s.al=land?mix(vec3(.50,.36,.16),vec3(.26,.27,.12),smoothstep(.56,.70,ln)):vec3(.050,.115,.135)*(1.-.5*smoothstep(.40,.53,ln));s.al=mix(s.al,vec3(.46,.33,.15),smoothstep(.010,.004,abs(ln-.545)));float gr=min(abs(fract(lon*1.9099)-.5)*cos(lat),abs(fract(lat*1.9099)-.5));s.al=mix(s.al,vec3(.55,.40,.18),smoothstep(.022,.008,gr)*.45);s.n=N_;s.gloss=1.6;s.al*=(.55+.75*N_.z)*1.5;s.mask=0.;}
   vec2 a=rot(.41)*c;float me=abs(length(a*vec2(1.,1.))-1.10);if(me<.045&&a.x>-.35){s.al=vec3(.85,.55,.18);s.gloss=1.6;s.n=normalize(vec3(c*(length(c)-1.10)*14.,1.));}if(abs(a.x)<.02&&abs(abs(a.y)-1.06)<.09)s.al=vec3(.85,.55,.18);}
#endif
}`,
    play: 'wall', spin() { return [glassAt().half + .93, 1.62]; },
    things(x, y, onWall) { if (!onWall) return null; const SH = .37, BAY = .92, SL = .0922, r = Math.floor(y / SH), fy = y - r * SH - .03, bx = x + .46, b = Math.floor(bx / BAY), px = bx - b * BAY; const g = glassAt(); if (Render.wideOf === 'library' && Math.hypot(x - g.half - .93, y - 1.62) < .44) return { id: 'globe', x: g.half + .93, y: 1.62, w: .01, h: .01, note: .25 + .5 * Math.random(), mode: 'press', sound: 'wood', stay: 3.4, spin: true }; if (fy < 0 || px < .045 || px > BAY - .045) return null;
      const sx = (px - .045) / SL, i0 = Math.min(Math.floor(sx), 8), f = sx - i0, i = i0 + b * 9, h = hash2(i, r * 7 + 1), q = hash2(i, r * 7 + 2), t = .205 + .095 * hash2(Math.floor(i / 3), r * 7 + 3); let L = 0, R = 1, T = t; if (h < .38) { const a = .40 + .22 * q; f < a ? (R = a, T = t + .02 * q) : (L = a, T = t - .06 * h); } else if (h < .80) { const a = .27 + .10 * q, c = .62 + .12 * h; f < a ? (R = a, T = t - .012) : f < c ? (L = a, R = c, T = t + .018 * q) : (L = c, T = t - .035 * q); } else if (h < .93) T = t - .02; else T = .10 + .07 * q; if (fy > T + .03) return null;
      return { id: `${r},${i},${L.toFixed(1)}`, x: b * BAY - .46 + .045 + (i0 + (L + R) / 2) * SL, y: r * SH + .03 + T / 2, w: (R - L) * SL / 2, h: T / 2, note: Math.min(1, y / 3.4) * .5 + hash2(i * 3 + Math.round(L * 9), r) * .5, mode: 'pull', sound: 'book' }; } },
  /* The bath house. A wall of hand-set tesserae with a gold shoal in it: the fish are made of the tiles themselves, and swim from tile to tile */
  bath: { name: 'Bath house', lamps: [['raft', 7], ['jelly', 5], ['paperboat', 6]], water: true, side: { shape: 'round', h: .82, gap: .34 }, sound: ['tile', 'splash'], frameW: .24,
    common: KIT + `
const float T=.037;
/* which tile of the open wall or the wave a point is in: the painter and the fish must agree */
vec2 bath_tile(vec2 w,float cr){vec2 u=w.y<cr?vec2(w.x,w.y-cr*.5-.205)/T:w/T;return u+(N(w*1.3).rg-.5)*.30;}
/* a fish, nose to the right, about 1 long: distance, and where along it you are */
float bath_fish(vec2 p,float wag){p.y+=wag*(p.x-.2)*(p.x-.2)*.5;float x=(p.x-.12)/.40,b=abs(p.y)-.205*(1.-x*x)*(1.+.25*x);b=max(b,abs(p.x-.12)-.40);
  float u=-p.x-.20,tl=max(max(abs(p.y)-.055-u*.85,-u-.10),u-.16-abs(p.y)*.75);float v=p.x-.10,fn=max(max(.12-p.y,p.y-.20-.25*(.12-v)),abs(v)-.17+max(p.y-.12,0.)*.5);return min(min(b,tl),fn);}
/* the great wave: height of its crest line at x, and the scale pattern inside it */
float bath_swell(float x){return .82+.16*sin(x*1.9+.6)+.07*sin(x*4.3+2.);}`,
    wall: `
vec2 id,f;float h,sz=T;vec4 cl=N(w*.23);float top=uP.y+FRAME;
/* tesserae follow the wave below, and run in rings round the window above, so the wall flows round the glass */
float d=kWin(w)-FRAME,cr=bath_swell(w.x);bool low=w.y<cr;vec2 u;
float ring=smoothstep(.75,.35,d);
u=bath_tile(w,cr);if(!low&&d<.42){float b=floor(d/T);u=vec2(kRunW(w)*(kRound()?1.+(FRAME+b*T)/uHalf:1.)/T,d/T)+vec2(h1(vec2(b,8.)),0.);}id=floor(u);f=abs(fract(u)-.5);h=h1(id+(low?0.:d<.42?70.:140.));vec2 jit=(h2(id+5.)-.5);
/* night-blue vault above, deep sea-greens in the wave */
vec3 deep=mix(vec3(.012,.045,.115),vec3(.020,.110,.190),h*.7+cl.b*.5),gold=vec3(.92,.62,.18)*(.55+.75*h1(id+9.));
s.al=deep*(.7+.8*h*h);s.gloss=.9;s.mask=0.;
if(!low&&d>.42){vec2 g=id/13.,gi=floor(g);vec2 c=floor((gi+.25+.5*h2(gi))*13.),q=abs(id-c);float big=step(.70,h1(gi+6.)),l=q.x+q.y;if(h1(gi+4.)>.30&&(big>.5?min(q.x,q.y)<.5&&l<3.5||l<2.5&&max(q.x,q.y)<1.5:l<1.5)){s.al=l<.5?vec3(.85,.82,.70):gold;s.mask=.55;s.gloss=1.3;}else if(h1(id+88.)>.986){s.al=gold*.8;s.mask=.4;}}
if(!low&&d<.42){float b=id.y;if(b<1.)s.al=vec3(.70,.66,.55)*(.7+.4*h);else if(b<2.||b>7.5&&b<8.5)s.al=gold,s.mask=.55,s.gloss=1.3;else if(b>6.5){}else{float z=abs(fract((id.x+.5)/12.)-.5)*12.;float k=abs(z-3.)-(b-2.)*.9;s.al=k<0.?mix(vec3(.05,.30,.30),vec3(.12,.46,.42),h):deep;if(abs(k)<.55)s.al=vec3(.72,.70,.58)*(.65+.5*h);if(b>5.5)s.al=vec3(.72,.70,.58)*(.65+.5*h);}}
if(low){
  /* scales in the wave, rimmed with white glass; a gold line along the crest */
  float dp=cr-w.y;vec2 g=vec2(w.x/.30,dp/.15);float r_=floor(g.y);vec4 best=vec4(9);for(float k=-1.;k<1.5;k++){float rr=r_+k;vec2 c=vec2((floor(g.x+.5*mod(rr,2.))+.5-.5*mod(rr,2.)),rr);vec2 q=(vec2(w.x/.30,dp/.15)-c)*vec2(.30,.15);float l=length(q);if(l<.165&&q.y>-.02){best=vec4(l/.165,c,1.);break;}}
  float k=best.x,sh=h1(best.yz+2.);vec3 a=mix(vec3(.010,.10,.145),vec3(.030,.26,.27),sh),b=mix(vec3(.05,.36,.34),vec3(.16,.50,.42),sh);
  if(best.w<2.){float ii=floor(k*5.);s.al=ii>3.5?vec3(.66,.70,.62):ii<1.?vec3(.78,.50,.16):mix(a,b,ii/3.);s.al*=.60+.70*h;if(ii<1.){s.mask=.55;s.gloss=1.3;}}
  if(dp<.10){float ii=floor(dp/T);s.al=ii<1.?gold:vec3(.74,.74,.64)*(.6+.5*h);if(ii<1.){s.mask=.55;s.gloss=1.3;}}
}
/* every tile set by hand: its own tilt, rounded edge, a chip here and there, dark grout */
float e=max(f.x,f.y);vec2 sg_=sign(fract(u)-.5);s.n=normalize(vec3(jit*.42+vec2(f.x>f.y?sg_.x:0.,f.x>f.y?0.:sg_.y)*smoothstep(.34,.45,e)*.8,1.));
float chip=step(.94,h1(id+31.))*step(.55,fract(u.x)+fract(u.y)-.6);s.al*=mix(1.,.45,chip);
float gr=smoothstep(.462,.425,e);s.al=mix(vec3(.050,.055,.055),s.al,gr);s.mask*=gr;s.gloss*=gr;
/* damp and lime creeping up from the water */
float dm=smoothstep(.55,.05,w.y+(cl.a-.5)*.5);s.al*=1.-.45*dm;s.id=h;`,
    frame: `float r=k*FRAME,t=kRun(p,w);vec2 g=vec2(t,r)/.0335;g.y=r/.0343;vec2 id=floor(g),f=abs(fract(g)-.5);float h=h1(id),b=id.y;vec2 o=abs(w.x)>uHalf+FRAME+.01?normalize(p*vec2(1.,-1.)+1e-4):kWinN(w);
/* a rounded bolster of gold with a running wave of lapis and white */
float ph=(t/.40)*6.2832,wv=3.4+1.5*sin((id.x+.5)*.0335/.40*6.2832),dd=b+.5-wv;vec3 gd=vec3(.95,.65,.20)*(.50+.75*h);s.al=gd;s.mask=.55;s.gloss=1.4;
if(b>.5&&b<6.5){if(dd<-.5){s.al=mix(vec3(.02,.05,.20),vec3(.04,.12,.34),h);s.mask=0.;}else if(dd<.6){s.al=vec3(.80,.78,.68)*(.6+.5*h);s.mask=0.;}}
float a=(k-.5)*2.;s.n=normalize(vec3(o*a*.75+(h2(id)-.5)*.40,1.));float gr=smoothstep(.47,.42,max(f.x,f.y));s.al=mix(vec3(.05),s.al,gr);s.mask*=gr;s.gloss*=gr;`,
    floor: `
/* what lies under the water: worn turquoise tiles going down in shallow steps, and a mosaic sun */
float st=floor(w.y/.85),e=fract(w.y/.85);vec2 t=w/.155,f=abs(fract(t)-.5);float h=h1(floor(t));vec4 x=N(w*.4);
s.al=mix(vec3(.030,.23,.27),vec3(.08,.42,.42),h*.6+x.b*.5)*mix(1.,.62,clamp(w.y/3.4,0.,1.));if(h1(floor(t)+7.)>.93)s.al*=vec3(1.9,1.4,1.15);s.al*=mix(.5,1.,smoothstep(.48,.42,max(f.x,f.y)));
s.al*=mix(.45,1.,smoothstep(0.,.10,e))*mix(1.5,1.,smoothstep(.0,.05,1.-e));
vec2 c=w-vec2(0.,1.75);float r=length(c),a=atan(c.y,c.x);if(r<.62){float ry=abs(fract(a/6.2832*16.)-.5)*2.,R=.40+.18*(1.-ry);vec2 ti=vec2(a*r,r)/.040;float hh=h1(floor(ti));if(r<R){s.al=mix(vec3(.62,.36,.08),vec3(.90,.62,.20),hh);if(r<.20)s.al=mix(vec3(.45,.14,.05),vec3(.75,.32,.10),hh);if(abs(r-.21)<.02)s.al=vec3(.65,.62,.50);}}
s.gloss=2.5;s.n=vec3(0,1,0);`,
    live: `if(onWall){
  if(w.y<1.8)add+=s.al*caustic(w*.50,uTime*.42)*(uSunC*.05+uAmb*.35+uDark*vec3(.02,.05,.06))*(1.8-w.y)*.6;
  float a=s.mask,h=s.id;add+=a*s.al*vec3(1.,.62,.20)*(.10+.10*sin(uTime*.8+h*60.)*step(.6,h));
  if(s.gloss>.3){
    /* the shoal. Each important note sends a fish through the wall; two old ones never leave. They turn whole tiles to gold, and never touch the glass */
    float cr=bath_swell(w.x);vec2 u_=bath_tile(w,cr),g=w+(floor(u_)+.5-u_)*T;float hit=0.,rim=0.;
    for(int k=0;k<5;k++){float ag,sp,sz,y,z=1.,dir;
      if(k<2){ag=uTime*(.11+.03*float(k))+float(k)*.47;y=k==0?uP.y+FRAME+.56:.42;sz=k==0?.80:.60;dir=k==0?1.:-1.;ag=fract(ag/3.)*6.6-3.3;}
      else{vec4 n=uNote[(k-2)*2];if(n.y<0.||n.y>6.)continue;dir=n.w>.5?1.:-1.;ag=-1.5+n.w*1.2+n.y*.75;y=mix(uP.y+FRAME+.30,uP.y+FRAME+1.15,n.x);sz=.42+.22*n.w;z=n.z*smoothstep(6.,3.5,n.y)*smoothstep(0.,.25,n.y);}
      vec2 c=vec2(ag*dir,y+.05*sin(ag*3.+float(k)));vec2 v=(g-c)*vec2(dir,1.)/sz;if(abs(v.x)>.75||abs(v.y)>.42)continue;
      float d=bath_fish(v,.7*sin(uTime*2.6-v.x*4.+float(k)*2.));if(d<0.){hit=max(hit,z);rim=max(rim,z*smoothstep(-.12,-.03,d));if(length(v-vec2(.36,.04))<.040)hit=0.;}}
    if(hit>.01){float tw=.75+.45*sin(uTime*1.7+h*40.);vec3 gd=mix(vec3(1.,.46,.07),vec3(1.,.74,.30),rim)*(.50+.7*h);s.al=mix(s.al,gd,hit);s.n=normalize(vec3((fract(h*vec2(13.,29.))-.5)*.5,1.));add+=gd*hit*tw*(.26+.10*uDark+.14*uMus.y);}
    /* a ripple tips the tiles over one after another, and the gold among them flashes */
    float wv=dot(wave,vec3(.6));add+=(a*vec3(1.,.66,.22)*1.6+s.al*2.)*wave*step(.35,fract(h*17.+wv*3.));
    /* under a finger the tiles turn over to their gold side, the nearest first, and back again */
    float ph=kTouch(g,0.,.20);if(ph>.02){float tn=smoothstep(h*.55,h*.55+.18,ph);vec3 gd=vec3(1.,.66,.22)*(.55+.6*h);s.al=mix(s.al,gd,tn);add+=gd*tn*(.10+.25*ph);s.n=normalize(s.n+vec3(0.,sin(tn*3.1416)*1.2,0.));}
  }
}else{
  vec2 n=water(w,q);float fr=1.-exp(-w.y*3.);Surf z=grab(q+vec3(n.x,0.,n.y)*(.9+.5*fr),false);float ca=caustic(w*.40+n*.4,uTime*.42);s=z;s.n=normalize(vec3(n.x*1.15,1.,n.y*1.15));
  s.al*=.62+.85*ca;add+=z.al*ca*(uAmb*.6+uDark*vec3(.010,.035,.045));
  /* where water meets the wall: a bright wet line that rises and falls */
  float e=w.y-.022-.010*sin(w.x*5.+uTime*.9)+n.y*.05;s.al=mix(s.al,vec3(.55,.75,.72),smoothstep(.016,.0,abs(e))*.55);
}`,
    play: 'wall',
    things(x, y, onWall) { if (!onWall) return null; const t = .138, i = Math.floor(x / t), j = Math.floor(y / t); return { id: i + ',' + j, x: (i + .5) * t, y: (j + .5) * t, w: .01, h: .01, note: Math.min(1, y / 4) * .55 + .45 * hash2(i, j), mode: 'sway', sound: 'tile', stay: .7 }; } },
  /* The sea cave. The window has burst out of the rock in a crown of crystal; glow-worms hang from the roof; the water holds its own light */
  grotto: { name: 'Grotto', lamps: [['crystal', 7], ['jelly', 5], ['raft', 6], ['mushroom', 7], ['pearl', 5]], water: true, side: { shape: 'round', h: .80, gap: .62 }, sound: ['crystal', 'splash'], frameW: .10,
    common: KIT + `
/* the roof of the cave, lower towards the sides; and the length of the stone teeth that hang from it */
float grot_roof(float x){float a=abs(x);return uP.y+.92-.62*smoothstep(uHalf*.75,uHalf+2.2,a)+.09*sin(x*2.3+1.)+.05*sin(x*5.1);}
/* layered rock: broad ledges that overhang, split by joints, then grain */
float grot_fbm(vec2 w){vec4 a=N(w*.13),b=N(w*.41+a.rg*.12+.3);float y=w.y*2.1+w.x*.35+(a.b-.5)*3.2+(b.b-.5)*.7,k=floor(y),f=y-k,h=h1(vec2(k,floor(w.x*.9+h1(vec2(k,3.))*4.+(b.a-.5)*1.2)));float led=.17*h+.15*smoothstep(0.,.18,f)*(1.-.7*f);return led+a.b*.20+(1.-abs(b.b*2.-1.))*.07+N(w*1.35+b.rg*.08).b*.055;}
/* one crystal: across, along (0 base, len tip), half width. Gives the face you are on: x tint, y inside, z edge */
vec3 grot_gem(float x,float y,float len,float hw,float h){float tip=hw*(1.5+1.3*h),W=hw*min(1.,(len-y)/tip);float in_=W-abs(x);if(in_<0.||y>len)return vec3(0.,-1.,0.);float ridge=hw*(h*.9-.45)*min(1.,(len-y)/tip),face=x<ridge?0.:1.;float top=step(len-tip,y);float e=min(in_,min(abs(x-ridge),top>.5?1.:abs(y-(len-tip)+abs(x-ridge)*.35)));return vec3(face<.5?1.:.42+.2*h,1.,smoothstep(.0045,.0,e)+top*.0);}
vec3 grot_tint(float h){return h<.42?mix(vec3(.10,.52,.62),vec3(.28,.78,.74),h*2.4):h<.75?mix(vec3(.26,.16,.62),vec3(.50,.30,.78),(h-.42)*3.):mix(vec3(.62,.20,.46),vec3(.86,.46,.56),(h-.75)*4.);}`,
    wall: `
float e=.006,H0=grot_fbm(w),hx=(grot_fbm(w+vec2(e,0.))-H0)/e,hy=(grot_fbm(w+vec2(0.,e))-H0)/e;s.n=normalize(vec3(-vec2(hx,hy)*.42,1.));vec4 cl=N(w*.31),y2=N2(w*.7);
s.n=normalize(s.n+vec3((y2.ba-.5)*.22,0.));
vec3 rk=mix(vec3(.050,.085,.125),vec3(.30,.31,.36),clamp((H0-.16)*2.4,0.,1.));rk=mix(rk,vec3(.055,.13,.13),smoothstep(.55,.75,cl.a)*.6);
s.al=rk*(.55+.9*smoothstep(.16,.44,H0));s.gloss=.75;
float d=kWin(w)-FRAME;bool gem=false;float t=kRunW(w),grow=kRound()?(uHalf+FRAME+max(d,0.))/uHalf:1.;{vec2 k=abs(vec2(w.x,w.y-uP.y+uP.z*.5))-vec2(uHalf,uP.z*.5);if(!kRound()&&(uA<.61||uA>.65&&uA<.72)&&w.y>uP.y-uP.z*.5)k=vec2(-1.);if(min(k.x,k.y)>0.&&(uA<.72||uA<1.01&&uA>.9||uA>1.3))grow=(d+FRAME)/.25;}
/* hollow of the geode: agate rings, then the crown of crystals */
if(d<.62){float ag=d+(cl.b-.5)*.05+(N(w*.9).b-.5)*.05;float rim=.13;if(ag<rim){float bnd=ag/.016,k=floor(bnd);vec3 a=mix(vec3(.10,.20,.27),vec3(.55,.62,.62),h1(vec2(k,3.)));if(mod(k,5.)<1.)a=vec3(.42,.20,.30);s.al=a*(.6+.4*fract(bnd))*(.7+.5*cl.b);s.gloss=1.2;s.n=normalize(vec3((y2.ba-.5)*.1,1.));}
  s.al*=mix(.32,1.,smoothstep(.10,.50,d));
  for(int L=0;L<4;L++){float z=float(L),cw=kCell(L<1?.150:L<2?.105:L<3?.125:.070);for(float j=-1.;j<1.5;j++){float i=floor(t/cw)+j,h=h1(vec2(i,z*7.+1.)),g=h1(vec2(i,z*3.+5.));if(h<(L==0?.45:.16))continue;float tc=(i+.5+(g-.5)*.7)*cw,len=(L<1?.30+.30*g:L<2?.16+.26*g:L<3?.08+.17*g:.04+.07*g),hw=(L<1?.040:L<2?.030:L<3?.034:.017)*(.7+.6*h);float x=(t-tc)*grow-(g-.5)*.9*(d-.02),y=d+.015;if(y<0.)continue;
    /* shadow of each crystal on what is behind it */
    float sh=max(abs(x-.012)-hw,y-len);if(!gem||true)s.al*=mix(.50,1.,smoothstep(-.012,.030,sh));
    vec3 G=grot_gem(x,y,len,hw,h);if(G.y<0.)continue;float al_=clamp(y/len,0.,1.),q=fract(h*7.3+g);vec3 T=grot_tint(q);float cloud=N(vec2(x*2.+h,y*.8+g)).b;
    s.al=T*G.x*(.22+.75*al_*al_+.35*cloud)+G.z*vec3(.42,.48,.50);s.n=normalize(vec3((G.x>.9?-.62:.55)+(h-.5)*.3,(g-.5)*.5,.75));if(kRound()){vec2 o=normalize(w-vec2(0.,uP.y-uP.z*.5));s.n.xy=normalize(vec3(o.y,-o.x,0.)).xy*s.n.x+o*s.n.y;}
    s.gloss=2.0-.1;s.mask=.12+.86*al_;s.id=q;gem=true;}}}
/* small clusters growing out of the open rock */
if(!gem)for(int k=0;k<2;k++){vec2 g=w/1.25+vec2(.3,.1)+float(k)*vec2(.47,.38),i=floor(g);float h=h1(i+11.+float(k)*5.);if(h<.42)continue;vec2 c=(i+vec2(.3+.4*h1(i+2.),.3+.4*h1(i+6.))-vec2(.3,.1)-float(k)*vec2(.47,.38))*1.25;float S=1.+1.1*h1(i+21.);if(kWin(c)<FRAME+.62||c.y<.1)continue;vec2 v=w-c;float l=length(v);if(l>.30*S)continue;s.al*=mix(.25,1.,smoothstep(.03*S,.17*S,l+(cl.b-.5)*.1));v/=S;
  for(int j=0;j<9;j++){float f=mod(float(j)*2.,9.)*.75,a=(f-3.)*.42+(h-.5)*1.2+.25*sin(f*5.+h*30.),L=(.10+.13*h1(i+f+3.))*(1.1-.16*abs(f-3.));vec2 u=rot(a)*v;u.y+=.02;if(u.y<0.)continue;vec3 G=grot_gem(u.x,u.y,L,.016+.010*h1(i+f),h1(i+f+9.));if(G.y<0.)continue;float q=fract(h*7.+f*.05),al_=u.y/L;s.al=grot_tint(q)*G.x*(.25+.85*al_*al_)+G.z*vec3(.4,.46,.48);s.n=normalize(vec3(G.x>.9?-.6:.55,.3,.8));s.gloss=1.9;s.mask=.12+.86*al_;s.id=q;}}
/* the roof, and the stone teeth that drip from it */
float rf=grot_roof(w.x);{float far=smoothstep(.0,.45,rf-w.y);s.al*=mix(.45,1.,far);}
for(int L=0;L<3;L++){float z=float(L),cw=.21-.05*z,i0=floor(w.x/cw+z*.4);for(float j=-1.;j<1.5;j++){float i=i0+j,h=h1(vec2(i,z+41.)),g=h1(vec2(i,z+47.));float xc=(i+.5+(g-.5)*.6-z*.4)*cw,len=(.10+.42*h*h)*(1.-.2*z),R=grot_roof(xc),y=R-w.y;float x=w.x-xc+.012*sin(w.y*9.+h*20.),k=clamp(1.-y/len,0.,1.),W=(.030+.05*g)*(.16+.84*pow(k,1.3))+smoothstep(.06,-.05,y)*.06;
  if(y<len){float sh=abs(x-.03)-W;s.al*=mix(.55,1.,smoothstep(-.01,.04,sh));}
  if(y<len&&abs(x)<W&&w.y<R+.02){float u=x/W;float rb=.5+.5*sin(y*70.+h*9.+2.*N(w*1.5).b*6.);s.al=mix(vec3(.10,.11,.14),vec3(.40,.38,.38),cl.b*.6+rb*.28)*(.35+.75*sqrt(1.-u*u))*(.65+.5*g);s.n=normalize(vec3(u*.95,-.20+(rb-.5)*.3,sqrt(max(.05,1.-u*u))));s.gloss=1.1;s.mask=0.;}}}
if(w.y>rf){float k=smoothstep(0.,.35,w.y-rf);s.al=rk*(.75-.55*k)*(.6+1.*H0);s.n=normalize(vec3(-vec2(hx,hy)*.7+vec2(0.,-.7),1.));s.mask=0.;s.gloss=.7;}
/* the tide has polished the foot of the wall and left it dark and wet */
float td=smoothstep(.30,.12,w.y+(cl.b-.5)*.12);s.al*=mix(vec3(1.),vec3(.42,.52,.55),td);s.gloss+=td*.6;`,
    frame: `float r=k*FRAME;vec4 x=N(w*.9),y=N2(w*1.6);float b=(r+(x.b-.5)*.03)/.0125,i=floor(b);vec3 a=mix(vec3(.13,.22,.30),vec3(.62,.68,.66),h1(vec2(i,7.)));if(mod(i,4.)<1.)a=vec3(.36,.17,.32);s.al=a*(.62+.45*fract(b))*(.7+.5*x.a);bool sd=abs(w.x)>uHalf+FRAME+.01;vec2 o=sd?normalize(p*vec2(1.,-1.)+1e-4):kWinN(w);s.n=normalize(vec3(-o*cos(k*3.1416)*-.8+(y.ba-.5)*.25,1.));s.gloss=1.5;`,
    floor: `
/* under the water: rounded stones, pale sand between them, falling away into the dark */
vec4 x=N(w*.33);float best=9.,sec=9.;vec2 bi=vec2(0);vec2 g=w/.30+(x.rg-.5)*1.2;vec2 gi=floor(g);for(float a=-1.;a<1.5;a++)for(float b=-1.;b<1.5;b++){vec2 c=gi+vec2(a,b);vec2 o=c+.5+(h2(c)-.5)*.75;float dd=length(g-o)/(.65+.5*h1(c+3.));if(dd<best){sec=best;best=dd;bi=c;}else if(dd<sec)sec=dd;}
float sz=smoothstep(.03,.26,sec-best),h=h1(bi+4.),keep=step(.30,h);vec3 sand=vec3(.20,.36,.36)*(.7+.6*N2(w*1.4).b),st=mix(vec3(.05,.12,.15),vec3(.22,.30,.32),h1(bi+8.));s.al=mix(sand*.55,st*(.45+.75*sz)*(.8+.4*N(w*1.6).b),sz*keep);
s.al*=mix(1.,.40,smoothstep(.5,3.2,w.y+(x.a-.5)*.8));{vec2 pg=w/.055,pi_=floor(pg);float ph=h1(pi_);s.mask=ph>.72?smoothstep(.16+.14*h1(pi_+2.),.02,length(fract(pg)-.3-.4*h2(pi_+3.))):0.;s.id=h1(pi_+5.);}s.gloss=2.7;s.n=vec3(0,1,0);`,
    live: `if(onWall){
  if(w.y<1.5){float ca=caustic(w*vec2(.55,.75)+vec2(0.,uTime*.02),uTime*.4);add+=s.al*vec3(.10,.75,1.)*(.10+1.1*ca)*exp(-w.y*2.4)*mix(1.,.5,uDark);}
#if WIDE==1
  /* a thread of water falling down the rock on the right */
  {float x=w.x-uHalf-1.92-.035*sin(w.y*2.3),rf_=grot_roof(w.x);if(abs(x)<.26&&w.y<rf_){float sp=w.y+uTime*1.5,wd=.045+.05*smoothstep(1.9,.2,w.y);vec4 A=N(vec2(x*2.6+.03*sin(w.y*5.),sp*.13)),B=N(vec2(x*6.+.3,sp*.24+uTime*.12));float st=A.b*.62+B.b*.55,ed=abs(x+(A.a-.5)*.05)/wd,a=smoothstep(1.35,.35,ed)*smoothstep(.42,.80,st+.12*(1.-ed));float ft=smoothstep(.22,.0,w.y+(B.b-.5)*.16)*smoothstep(.25,.05,abs(x));a=max(a,ft*.8);s.al=mix(s.al,vec3(.55,.74,.78),a*.85);s.n=normalize(vec3((A.r-.5)*2.,(B.g-.5),1.));s.mask*=1.-a;add+=vec3(.05,.34,.42)*a*(.06+uAmb*.9+.03*st);}}
#endif
  float m=s.mask;if(m>.10){float along=(m-.12)/.86,g=0.;for(int k=0;k<6;k++){float t=uNote[k].y;if(t<0.)continue;g+=smoothstep(.070,.025,abs(s.id-uNote[k].x))*uNote[k].z*(1.-exp(-t*18.))*exp(-t*1.05)*(.35+1.2*exp(-pow((along-t*1.4)*2.2,2.)));}
    float br=.5+.5*sin(uTime*.45+s.id*40.),tc=kTouch(w,0.,.24);vec3 c=s.al*1.2+grot_tint(s.id)*.25;
    add+=c*(g*1.5+tc*2.2+uDark*(.10+.16*br)*(.4+along)+uMus.w*.06);add+=c*wave*(1.2+3.*along);}
  /* glow-worms: threads of slow beads under the roof. They wake with the high notes */
  float rf=grot_roof(w.x),y=rf-w.y;if(y>.02&&y<.55&&uDark+uMus.z>.02&&m<.05){float cw=.058,i=floor(w.x/cw),h=h1(vec2(i,71.));if(h>.34){float len=.08+.40*h1(vec2(i,73.)),x=w.x-(i+.5+(h-.6)*.5)*cw-.006*sin(uTime*.7+y*7.+i);if(y<len){float px=uPix*2.,bd=fract(y/.030+h*7.)-.5,rr=.0016+.0030*(1.-y/len),dd=length(vec2(x,bd*.030));float on=.35+.65*sin(uTime*.6+h*50.+y*4.);on=max(on,0.)*uDark*.8+uMus.z*step(.5,fract(h*13.+uNote[0].w))*1.2;add+=vec3(.12,.85,.80)*on*(smoothstep(rr+px,rr-px*.3,dd)*1.1+.10*smoothstep(px*1.4,0.,abs(x))+.035*exp(-dd*dd*9e3));}}}
}else{
  vec2 n=water(w,q);Surf z=grab(q+vec3(n.x,0.,n.y)*1.3,false);float ca=caustic(w*.34+n*.5,uTime*.36);s=z;s.n=normalize(vec3(n.x*1.25,1.,n.y*1.25));
  /* the light comes in under the rock, so the water itself is blue */
  vec3 deep=vec3(.006,.115,.165);s.al=mix(z.al,deep,.45)*(.7+1.0*ca);float lg=exp(-w.y*.55)*exp(-w.x*w.x*.10)*mix(1.,.42,uDark);add+=(vec3(.002,.085,.150)*(.75+.5*n.y*6.)+vec3(.02,.55,.62)*(z.al*.6+.09)*ca*2.2)*lg*(.8+.5*uMus.x);
  /* sea-sparkle: stirred water lights up, in specks that wheel with the current */
  float st=dot(wave,vec3(.7));add+=vec3(.10,.95,.80)*(z.mask*(.16*uDark*max(0.,sin(uTime*.8+z.id*44.))+st*2.2)+st*.10)*(.35+.65*uDark);
  float e=w.y-.030-.014*sin(w.x*4.+uTime*.8)-.008*sin(w.x*11.-uTime*1.1);s.al=mix(s.al,vec3(.50,.72,.72),smoothstep(.022,.0,abs(e))*.5);
#if WIDE==1
  {vec2 v=w-vec2(uHalf+1.90,.10);float l=length(v);if(l<.75){float rg=sin(l*46.-uTime*6.)*exp(-l*5.);s.n=normalize(s.n+vec3(v.x,0.,v.y)/max(l,.02)*rg*.25);float fm=smoothstep(.24,.05,l+(N(w*1.4+vec2(0.,uTime*.05)).b-.5)*.25);s.al=mix(s.al,vec3(.55,.74,.76),fm*.7);}}
#endif
}`,
    play: 'wall',
    things(x, y, onWall) { if (!onWall) return null; const d = winAt(x, y); if (d > .72) return null; const t = runAt(x, y), i = Math.round(t / .11); return { id: 'g' + i, x, y, w: .01, h: .01, note: .15 + .8 * hash2(i, 5), mode: 'sway', sound: 'crystal', stay: .9 }; } },
  /* The glasshouse. Everything grows in while you watch, base to tip; the flowers open a little wider for every note, and there are butterflies on the panes */
  greenhouse: { name: 'Glasshouse', lamps: [['flower', 7], ['fireflies', 5], ['lantern', 4], ['bulb', 9], ['mushroom', 6]], side: { shape: 'gothic', h: 1.0, gap: .46 }, sound: ['leaf', 'stone'], frameW: .09,
    common: KIT + `
/* one leaf, base at the origin, growing up +y to length 1. x: distance (inside < 0), y: along, z: which half and how folded */
vec3 grn_leaf(vec2 p,float kind){float y=clamp(p.y,0.,1.),s=sin(3.1416*pow(y,.72)),w=.34*s;
  if(kind<.30){w=.46*pow(max(0.,sin(3.1416*pow(y,.55))),.8);float nt=abs(fract(y*6.+abs(p.x)*1.7)-.5);w*=1.-.62*smoothstep(.30,.48,nt)*smoothstep(.10,.24,abs(p.x))*step(.12,y);}
  else if(kind<.46){float t=abs(fract(y*13.)-.5)*2.;w=.30*s*(1.-t*.80)+.012;}
  else if(kind<.62){w=.13*s;}
  float d=abs(p.x)-w;d=max(d,max(-p.y,p.y-1.));if(p.y<0.&&p.y>-.25)d=min(d,abs(p.x)-.012);return vec3(d,p.y,p.x/max(w,.02));}
/* where the resting butterflies sit */
vec3 grn_fly(float k){return k<.5?vec3(.40*uHalf,uP.y+FRAME+.42,.10):k<1.5?vec3(-uHalf-FRAME-.60,uP.y-.10,-.35):vec3(uHalf+FRAME+.62,.86,.5);}`,
    wall: `
float d=kWin(w)-FRAME,top=uP.y+FRAME;vec4 cl=N(w*.23);s.id=0.;s.gloss=.4;
/* ironwork: glazing bars that rise and arch over, slim columns with scrolled brackets, a pierced frieze */
float P=.62,cx=(fract(w.x/P+.5)-.5)*P,ci=floor(w.x/P+.5),sp=abs(ci*P)>uHalf+FRAME+.12?1.98:top+.34,yy=w.y-sp;float bar=abs(abs(cx)-P*.5);
float ar=yy>0.?abs(length(vec2(abs(cx)-0.,yy))-P*.5):9.,ar2=yy>0.?abs(length(vec2(abs(cx)-P*.5,yy))-P*.5):9.;float hz=min(abs(w.y-.56),abs(w.y-1.42));hz=min(hz,abs(yy+.02));
float col=abs(abs(cx)-P*.5)-.020,thin=min(min(yy<0.?abs(cx)-.006:9.,hz-.007),min(ar,ar2)-.010);
vec2 br=vec2(P*.5-abs(cx),sp-.02-w.y);float scr=9.;if(br.y>0.&&br.y<.26){vec2 c=br-vec2(.085,.075);float a=atan(c.y,c.x),l=length(c);scr=abs(l-.050-.0028*(a+3.14))-.0055;scr=min(scr,kSeg(br,vec2(.02,.22),vec2(.085,.13))-.0055);scr=min(scr,abs(length(br-vec2(.045,.175))-.020)-.0045);}
float iron=min(min(col,thin),scr);
/* the panes: old glass, green at the edges, wet with breath, with the garden's shadow on them */
float ed=max(0.,min(min(bar-.02,yy<0.?abs(cx):9.),hz));float mist=.50+.42*cl.b+.22*(N2(w*.9).b-.5);vec2 sh1=w*vec2(1.,.8)+N(w*.5).rg*.12;float shd=smoothstep(.45,.62,N(sh1*.33+.2).b)*smoothstep(3.2,.6,w.y+cl.a);
s.mask=clamp(mist*(1.-.55*shd)*mix(.45,1.,smoothstep(.0,.07,ed)),0.,1.);s.al=mix(vec3(.10,.16,.12),vec3(.20,.24,.21),cl.a);s.n=normalize(vec3((N(w*.8).rg-.5)*.25,1.));
{vec2 dr=vec2(w.x/.045,w.y*.8);float di=floor(dr.x);float run=h1(vec2(di,3.)),y0=fract(w.y*.31+run);if(run>.62&&abs(fract(dr.x)-.5)<.07&&y0<.6)s.mask=min(1.,s.mask+.22*(1.-y0/.6));}
if(iron<.006)s.mask*=.35;if(iron<0.){float k=clamp(-iron/.02,0.,1.);vec4 rs=N(w*1.9);vec3 pt=mix(vec3(.25,.40,.35),vec3(.42,.55,.48),rs.b);pt=mix(pt,vec3(.20,.075,.030),smoothstep(.62,.74,rs.b*.6+N(w*4.).b*.4)*.8);s.al=pt*(.55+.6*k);s.n=normalize(vec3(col<0.?vec2((abs(cx)-P*.5)*sign(cx)*45.,0.):ar<.012?normalize(vec2(cx,yy))*(length(vec2(cx,yy))-P*.5)*80.:vec2(0.),.8));if(hz<.008)s.n=normalize(vec3(0.,.6,.8));s.mask=0.;s.gloss=.6;}
/* terracotta along the foot of the glass */
{float c=.40,i=floor(w.x/c+.25),x=w.x-(i+.25)*c,h=h1(vec2(i,77.)),H_=.17+.10*h,W=.085+.035*h;float wd=W*(.74+.26*w.y/H_);if(w.y<H_+.03&&h>.18){bool rim=w.y>H_-.028;if(rim)wd=W*1.12;s.al*=mix(.35,1.,smoothstep(-.01,.05,abs(x-.02)-wd));s.mask*=mix(.3,1.,smoothstep(-.01,.05,abs(x)-wd));if(abs(x)<wd&&w.y<H_){float u=x/wd;vec4 q=N(w*1.1+h);s.al=mix(vec3(.30,.115,.055),vec3(.52,.24,.13),q.b)*(rim?1.15:1.)*mix(1.,.55,step(abs(w.y-H_+.034),.007));s.al=mix(s.al,vec3(.50,.50,.42),smoothstep(.60,.75,N(w*.9+4.).b)*.5);s.al=mix(s.al,vec3(.08,.15,.05),smoothstep(.55,.72,q.a)*smoothstep(.12,.0,w.y)*.7);s.n=normalize(vec3(u*.95,0.,sqrt(max(.05,1.-u*u))));s.mask=0.;s.gloss=.1;s.id=0.;}}}
/* foliage, back to front */
for(int L=0;L<6;L++){float z=float(L),sc=L<1?.42:L<2?.30:L<3?.34:L<4?.22:L<5?.17:.13;vec2 g=w/sc+vec2(z*3.7,z*1.9),i0=floor(g);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 i=i0+vec2(float(a),float(b));vec2 r1=h2(i+z*9.),r2=h2(i+z*5.+3.);vec2 c=(i+.5+(r1-.5)*.8-vec2(z*3.7,z*1.9))*sc;float dc=kWin(c)-FRAME;
    /* where things grow: up from the pots, along the arch of the window, down from the roof, and up some of the columns */
    float grow=max(max(1.05-c.y*1.15,(L>1?1.02-abs(dc-.13)*3.6:.62-abs(dc-.25)*2.))+ (N(c*.3+z*.2).b-.5)*1.4,(.30-abs(c.y-top-.95))*2.+(r2.x-.5)*.9);grow=max(grow,.85-abs(abs(fract(c.x/P+.5)-.5)*P-P*.5)*7.-step(h1(vec2(floor(c.x/P),4.)),.45)*2.);
    if(grow<.42+.40*r1.y||dc<-.02&&L<3)continue;float ang=(r2.y-.5)*2.4;if(c.y>top+.45)ang+=3.1416;else if(dc<.4){vec2 o=kWinN(c);ang=atan(o.x,o.y)+(r2.y-.5)*1.9;}
    vec2 v=w-c;float size=sc*(.95+.65*r1.x);vec2 q=rot(ang)*v/size;q.y+=.35;q.x+=.22*(r1.y-.5)*q.y*q.y;if(abs(q.x)>.6||q.y>1.1||q.y<-.3)continue;float kind=fract(r2.x*3.7+z*.21);if(L>3)kind=.5+.5*kind;
    vec3 lf=grn_leaf(q,kind);float px=.006/size;float shd2=grn_leaf(q+rot(ang)*vec2(-.012,.030)/size,kind).x;float dk=smoothstep(.05,-.02,shd2);s.al*=1.-.55*dk;if(s.id<.05)s.mask*=1.-.60*dk;
    if(lf.x<0.){float y=lf.y,sd=lf.z;vec3 g1=mix(vec3(.020,.100,.040),vec3(.105,.255,.060),fract(r1.x*7.));if(r2.x>.80)g1=mix(vec3(.13,.05,.08),vec3(.10,.20,.14),y);if(kind>.46&&kind<.62)g1=mix(g1,vec3(.22,.34,.22),.5);
      float vein=smoothstep(.10,.0,abs(fract(y*7.-abs(sd)*1.3)-.5)-.41)*step(.62,kind),mid=smoothstep(.022,.006,abs(q.x));s.al=g1*(.62+.55*z/5.)*(.78+.45*N(q*.7+r1).b)*(sd>0.?1.18:.80);s.al+=g1*vein*.35+vec3(.10,.15,.05)*mid*.8;if(r1.y>.90)s.al=mix(s.al,vec3(.42,.42,.24),smoothstep(.55,.9,abs(sd)));
      s.al*=mix(.62,1.,smoothstep(0.,-.04,lf.x));vec2 nn=vec2(sd>0.?.55:-.55,.28-.75*y);nn=transpose(rot(ang))*nn;s.n=normalize(vec3(nn,.75));s.gloss=.62;s.id=.14+.26*fract(r1.x*3.+r2.y);s.mask=.04+.92*clamp(y,0.,1.);}
  }}
/* wistaria from the roof */
{float cw=.235;for(float j=-1.;j<1.5;j++){float i=floor(w.x/cw)+j,h=h1(vec2(i,131.)),g=h1(vec2(i,137.));if(h<.22)continue;float xc=(i+.5+(g-.5)*.5)*cw,Y0=top+.80+.30*g,ln=.30+.34*h,y=Y0-w.y,x=w.x-xc-.03*sin(y*5.+h*9.);if(abs(x)<.10&&y>-.5&&y<0.&&abs(x)<.004){s.al=vec3(.10,.09,.04);s.id=.2;s.mask=.2;}if(y<0.||y>ln||abs(x)>.09)continue;float k=y/ln,env=.066*pow(1.-k,.55)*smoothstep(-.05,.16,k)+.004;
    for(int m=0;m<2;m++){vec2 u=vec2(x,y)/.030+vec2(float(m)*.5,float(m)*.5),ii=floor(u);vec2 rr=h2(ii+i*7.+float(m)*3.),c=(ii+.5+(rr-.5)*.5-float(m)*.5)*.030;if(abs(c.x)>env)continue;vec2 e=(vec2(x,y)-c)/.0165;float l=length(e*vec2(1.,.85+.3*step(0.,e.y)));if(l<1.){vec3 pc=mix(vec3(.30,.17,.62),vec3(.66,.52,.86),rr.x*.6+k*.25);s.al=mix(vec3(.72,.70,.55),pc,smoothstep(.12,.42,l))*(.50+.60*sqrt(1.-l*l))*(.75+.4*(1.-abs(c.x)/env));s.n=normalize(vec3(e.x,-e.y,.8));s.id=.54+.44*h;s.mask=.05;s.gloss=.1;}}}}
/* the big flowers that ring the window. Painted wide open: live closes them */
{float t=kRunW(w),cw=kCell(.36);for(float j=-1.;j<1.5;j++){float i=floor(t/cw)+j,h=h1(vec2(i,91.)),g=h1(vec2(i,97.));if(h<.12)continue;float grow=kRound()?(uHalf+FRAME+max(d,0.))/uHalf:1.;vec2 v=vec2((t-(i+.5+(g-.5)*.5)*cw)*grow,d-.05-.16*h);if(d<-.0)continue;float R=.078+.050*g,l=length(v)/R;if(l>1.35)continue;s.al*=mix(.45,1.,smoothstep(.85,1.35,length(v-vec2(.010,-.014))/R));float n_=h>.60?6.:5.,a=atan(v.y,v.x)+g*6.;
    float f1=fract(a/6.2832*n_)-.5,pt=cos(f1*3.1416),edge=.55+.45*pow(pt,.7)-.07*smoothstep(.10,.0,abs(f1))*step(5.5,n_)*0.;if(l<edge){vec3 pc=h<.35?vec3(.86,.60,.62):h<.60?vec3(.84,.34,.16):h<.82?vec3(.88,.80,.62):vec3(.62,.10,.22);float vn=abs(sin(f1*32.));s.al=pc*(.52+.52*l)*(.86+.14*vn)*mix(.62,1.,smoothstep(.0,.10,.5-abs(f1)));s.al=mix(s.al,pc*pc*.55,smoothstep(.42,.10,l));if(l<.15)s.al=vec3(.92,.66,.14)*(.6+.5*h1(floor(v/.004)));if(l<.30&&l>.15&&abs(f1)<.045)s.al=vec3(.95,.82,.45);s.n=normalize(vec3(v/R*(1.1-1.6*l)+vec2(-v.y,v.x)/R*f1*1.3,.8));s.id=.52+.46*g;s.mask=clamp(l,.02,1.);s.gloss=.15;}}}`,
    frame: `float r=k*FRAME;vec4 x=N(w*1.5);bool sd=abs(w.x)>uHalf+FRAME+.01;vec2 o=sd?normalize(p*vec2(1.,-1.)+1e-4):kWinN(w);float t=kRun(p,w),c=kCell(.115);vec3 pt=mix(vec3(.22,.38,.33),vec3(.40,.54,.47),x.b);pt=mix(pt,vec3(.20,.075,.030),smoothstep(.60,.74,x.b*.5+N(w*4.).b*.5));float a=k<.40?(k/.40-.5)*2.:k>.72?((k-.86)/.14):9.;s.al=pt;if(a<5.){s.n=normalize(vec3(o*a*1.2,.8));s.al*=mix(.5,1.1,sqrt(max(0.,1.-a*a)));}else{vec2 q=vec2((fract(t/c)-.5)*c,r-.56*FRAME);float bl=length(q)-.0085;s.al*=.40;if(bl<0.){s.al=pt*1.2;s.n=normalize(vec3(q*90.,1.));}}s.gloss=.7;`,
    floor: `
vec2 u=w/vec2(.58,.42);u.x+=mod(floor(u.y),2.)*.42+h1(vec2(floor(u.y),2.))*.2;vec4 x=N(w*.37);u+=(x.rg-.5)*.10;vec2 id=floor(u),f=abs(fract(u)-.5)*vec2(.58,.42);float j=min(.29-f.x,.21-f.y)+(N(w*2.).b-.5)*.018,h=h1(id);vec4 y=N(w*1.3+h);
s.al=mix(vec3(.19,.20,.17),vec3(.42,.41,.34),y.b)*(.72+.42*h);s.n=normalize(vec3((y.r-.5)*.16+(h-.5)*.05,1.,(y.g-.5)*.16));s.gloss=.35;
float ms=smoothstep(.040,.006,j+(x.b-.5)*.07),pd=smoothstep(.56,.62,N(w*.29+.2).b)*(1.-ms*.6);s.al=mix(s.al,mix(vec3(.045,.13,.030),vec3(.16,.28,.06),N2(w*2.2).b),ms);s.al*=mix(1.,.42,pd);s.gloss=mix(s.gloss,1.9,pd);s.n=normalize(mix(s.n,vec3(0.,1.,0.),pd));
/* fallen petals and small leaves */
for(int L=0;L<2;L++){vec2 g=w/.17+float(L)*4.3,i=floor(g);vec2 a=h2(i+float(L)*7.);if(h1(i+3.)<.55-.25*smoothstep(1.6,.2,w.y))continue;vec2 q=rot(a.x*6.3)*((fract(g)-.25-.5*a)*.17);float d=length(q*vec2(1.8,1.))-.016-.010*a.y;s.al*=mix(.55,1.,smoothstep(-.004,.014,d));if(d<0.){s.al=a.y<.4?vec3(.70,.42,.46):a.y<.7?vec3(.52,.42,.70):vec3(.16,.26,.07);s.al*=.7+12.*abs(q.x);s.gloss=.1;s.n=normalize(vec3(q.x*20.,1.,q.y*10.));}}`,
    live: `if(onWall){
  /* a draught: whole sprays lean together, more where a finger has just been */
  float tc=kTouch(w,0.,.34),sw=(N(w*.13+vec2(uTime*.021,uTime*.009)).b-.5),wv=dot(wave,vec3(.5));vec2 off=vec2(sw*.050+tc*.030*sin(uTime*8.+w.y*6.)+wv*.05,sw*.014)*smoothstep(-.1,1.,abs(w.y-1.1)*.5+.35);
  Surf z=grab(q+vec3(off,0.),true);if(z.id>.08||s.id>.08)s=z;
  float m=s.mask,lf=smoothstep(.05,.12,s.id)*step(s.id,.47);bool fl=s.id>.5;float grown=1.;
  vec3 sk=skyglow(w.y)*.9+uSunC*.055+uDark*vec3(.012,.018,.030);
  if(uArr<9.&&s.id>.08){float at=1.+abs(w.x)*.35+w.y*.55+s.id*2.6+(fl?1.3:0.);grown=smoothstep(at,at+1.5,uArr);if(fl&&m<.06?grown<.5:m>grown*1.02){s.al=vec3(.12,.17,.14);s.mask=m=.62;lf=0.;fl=false;s.n=vec3(0,0,1);s.id=0.;}}
  if(s.id<.08){vec3 rd=normalize(q-uCam);vec2 sp=(rd.xy/-rd.z-uMap.xy)*uMap.z+vec2(0,uMap.w)+(s.n.xy)*.05;vec3 v=seen(sp,4.6)*.9+seen(sp,2.6)*.35;add+=mix(sk*.35,v,.72)*m*m*(.80+.30*N(w*.21+vec2(uTime*.004,0.)).b);}
  else if(lf>.5)add+=s.al*sk*(.65+.5*m);
  if(fl){float g=0.,pt=(s.id-.52)/.46;for(int k=0;k<6;k++)if(uNote[k].y>=0.)g+=smoothstep(.24,.08,abs(pt-uNote[k].x))*uNote[k].z*(1.-exp(-uNote[k].y*7.))*exp(-uNote[k].y*.75);g=min(g+tc+wv*1.5,1.4);
    if(m>.06){float open=(.60+.12*sin(uTime*.3+pt*30.)+.42*min(g,1.))*grown;float e=smoothstep(open+.05,open-.03,m);vec3 cup=mix(s.al,s.al*vec3(.55,.62,.40),smoothstep(open-.30,open,m)*(1.-min(g,1.)));s.al=mix(vec3(.035,.10,.035),cup,e);add+=s.al*(sk*.7+g*vec3(.55,.42,.30))*e;}
    else add+=s.al*(sk*1.1+g*vec3(.75,.55,.75));}
  /* butterflies: they open and close, and startle open on a strong note */
  for(int k=0;k<(WIDE==1?3:1);k++){vec3 F=grn_fly(float(k));vec2 v=rot(F.z)*(w-F.xy);float R=.155;if(abs(v.x)>R||abs(v.y)>R)continue;float fk=float(k),nt=noteGlow(k,1.6),fp=abs(cos(uTime*(.55+.2*fk)+fk*2.+sin(uTime*.31+fk)*1.5+nt*5.));fp=mix(fp,1.,wv);fp=.16+.84*fp;vec2 u=vec2(abs(v.x)/(R*fp),v.y/R);
    float up=length((rot(-.55)*(u-vec2(.42,.26)))*vec2(1.,1.65))-.50,lo=length((u-vec2(.32,-.36))*vec2(1.,.92))-.33;float dd=min(up,lo)*R,px=uPix*2.5,a=smoothstep(px*.5,-px*.5,dd);if(a>0.){float rim=smoothstep(-.17,-.05,min(up,lo)),vn=smoothstep(.05,.0,abs(fract(atan(u.y+.02,u.x)*3.)-.5)-.44);vec3 c=mix(vec3(.02,.20,.62),vec3(.16,.62,.92),u.x+.2*u.y);c=mix(c,vec3(.012,.012,.020),max(rim,vn*.6));if(length(fract(u*vec2(7.,5.))-.5)<.16&&rim>.7)c=vec3(.75,.80,.85);s.al=mix(s.al,c,a);add=mix(add,c*(sk*1.2+uDark*.10+nt*.5)*(.6+.5*fp),a);s.n=normalize(vec3(sign(v.x)*(1.-fp)*1.2,0.,1.));}
    float bd=length(vec2(v.x*3.4,v.y))-.036;float ba=smoothstep(px,-px,bd);s.al=mix(s.al,vec3(.02,.016,.014),ba);add*=1.-ba;}
}`,
    play: 'wall',
    things(x, y, onWall) { if (!onWall) return null; const g = glassAt(), d = winAt(x, y); if (d > .62 && y > 1.2 && y < g.top + .45) return null; const c = .20, i = Math.floor(x / c), j = Math.floor(y / c); return { id: i + ',' + j, x, y, w: .01, h: .01, note: Math.min(1, y / 4) * .45 + .5 * hash2(i, j), mode: 'sway', sound: 'leaf', stay: .8 }; } },
  /* The observatory. An engraved star map wheels round the glass; the notes of the tune join up into constellations nobody has named yet */
  observatory: { name: 'Observatory', lamps: [['planet', 6], ['moon', 5], ['world', 5], ['candle', 6]], side: { shape: 'round', h: .74, gap: .74 }, skip: '(i)==0.', sound: ['crystal', 'wood'], frameW: .17,
    common: KIT + `
const float ORB1=.30,ORB2=.46;
vec2 obs_mid(){return vec2(0.,uP.y-uP.z*.5);}
/* where a note's star stands: low notes to the left, high to the right, in an arch over the window */
vec2 obs_star(vec4 n){float a=(n.x-.5)*(WIDE==1?3.0:1.02),o=(WIDE==1?.66:.60)+.34*fract(n.w*5.3);return obs_mid()+vec2(sin(a)*(max(uHalf,uP.z*.42)+o),cos(a)*(uP.z*.5+o));}
vec3 obs_brass(vec2 w){vec4 x=N(w*1.3);return vec3(.84,.545,.215)*(.62+.55*x.b)*(.86+.28*N(w*vec2(5.,.6)).b);}`,
    wall: `
vec2 C=obs_mid(),v=w-C;float r=length(v),an=atan(v.x,v.y),d=kWin(w)-0.;vec4 x=N(w*.27),y=N(w*.9+x.rg*.2);
/* deep lacquered plaster, mottled like an old globe, with a river of silver leaf across it */
s.al=mix(vec3(.010,.022,.075),vec3(.028,.060,.165),x.b*.7+y.b*.4);s.n=normalize(vec3((x.rg-.5)*.16+(N2(w*.7).ba-.5)*.07,1.));s.gloss=.85;s.mask=0.;s.id=h1(floor(w/.02));
float mw=abs(dot(v,normalize(vec2(-.42,.9)))-.95-.25*(x.a-.5))+(.5-y.b)*.5;float lk=N(w*2.3).b*.6+N(w*5.1).b*.4,mk=smoothstep(.55,.0,mw)*lk;s.al+=vec3(.035,.050,.095)*mk;{vec2 sp=floor(w/.011);if(h1(sp)<.10*mk*mk*2.4)s.al+=vec3(.20,.21,.25)*h1(sp+3.);}
float g=0.;/* engraving, in brass */
{float t=.0022,rr=max(r,.01);
  float ring=min(abs(fract(r/.42+.13)-.5)*.42,9.);g=max(g,smoothstep(t*1.6,t*.3,ring)*.55);
  float mer=abs(fract(an/6.2832*24.)-.5);mer=(.5-mer)/24.*6.2832*r;g=max(g,smoothstep(t*1.4,t*.3,mer)*.40);
  /* the ecliptic: a tilted circle, ticked by the degree */
  vec2 e=v-vec2(.55,.30);float er=length(e),ea=atan(e.y,e.x)/6.2832,eb=abs(er-1.92);g=max(g,smoothstep(t*1.6,t*.4,min(eb,abs(er-1.985))));if(er>1.92&&er<1.985){float tk=abs(fract(ea*120.)-.5),t5=abs(fract(ea*24.)-.5);if(tk>.5-.0016/6.2832*120.&&er<1.94||t5>.5-.0026/6.2832*24.)g=1.;}}
/* stars: inlaid, each with its own number of points; brighter ones joined by engraved lines, as on the old charts */
for(int L=0;L<3;L++){float z=float(L),sc=L<1?.44:L<2?.23:.105;vec2 u=w/sc+z*3.3,i0=floor(u);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 i=i0+vec2(float(a),float(b)),h=h2(i+z*11.);if(h.x<(L<1?.12:.40))continue;vec2 c=(i+.2+.6*h2(i+z*5.+2.)-z*3.3)*sc,q=w-c;float R=(L<1?.042:L<2?.016:.0055)*(.6+.8*h.y),l=length(q),n=L<1?(h.y>.5?8.:6.):4.,aa=atan(q.x,q.y)+h.x*(L<1?.0:3.);
    if(L<1){vec2 i2=i+vec2(1.,h.x>.55?0.:h.y>.4?1.:-1.);vec2 hh=h2(i2);if(h.y>.30&&hh.x>.12){vec2 c2=(i2+.2+.6*h2(i2+2.))*sc;float lg=length(c2-c);vec2 dr=(c2-c)/lg;float al_=dot(q,dr);if(al_>.05&&al_<lg-.05)g=max(g,smoothstep(.0030,.0008,abs(dot(q,vec2(-dr.y,dr.x))))*.9);}}
    if(l>R*2.6)continue;float f=abs(fract(aa/6.2832*n)-.5)*2.,edge=R*mix(.30,1.,pow(f,2.4));float in_=edge-l;float hal=L<1?abs(l-R*1.55):9.;if(hal<.0016)g=1.;if(in_>0.){float side=sign(fract(aa/6.2832*n)-.5);s.al=vec3(.98,.80,.46)*(side>0.?1.:.62);s.n=normalize(vec3(q/R*.9+vec2(q.y,-q.x)/max(l,.001)*side*.5,.8));s.gloss=1.5;s.mask=L<1?1.:L<2?.8:.6;s.id=fract(h.x*7.+h.y*3.);g=0.;}}}
if(s.mask<.05){s.al=mix(s.al,obs_brass(w)*.9,min(g,1.)*.85);s.gloss=mix(s.gloss,1.4,g);s.mask=min(g,1.)*.30;}
/* the two tracks the planets ride: raised brass rails with a toothed edge */
for(int k=0;k<2;k++){float o=k<1?ORB1:ORB2,e=d-o;s.al*=mix(1.,.55,smoothstep(.040,.0,e)*step(0.,e)*.0+smoothstep(.045,.010,abs(e+.010))*.8);float t=kRunW(w),c=kCell(.030),th=abs(fract(t/c)-.5)*2.;float out_=.010+(k<1?.0075*smoothstep(.35,.65,th):0.);if(e>-.010&&e<out_){vec2 n=kWinN(w);s.al=obs_brass(w)*1.1;float q=e/.010;s.n=normalize(vec3(n*clamp(q,-1.,1.)*1.1,.8));s.gloss=1.6;s.mask=.22;if(k>0){float c2=kCell(.26);float nb=abs(fract(t/c2)-.5)*c2;if(length(vec2(nb,e))<.0)s.al*=.2;}}
  if(k>0){float c2=kCell(.42),i=floor(t/c2);vec2 q=vec2((fract(t/c2)-.5)*c2,e);float l=length(q);if(l<.019){s.al=obs_brass(w)*1.2;vec2 n=kWinN(w);s.n=normalize(vec3((n*q.y+vec2(n.y,-n.x)*q.x)*46.,.8));s.gloss=1.6;s.mask=.22;if(abs(q.x+q.y)<.0022)s.al*=.25;}}}
#if WIDE==1
if(w.x<0.){ /* the astrolabe. Its inner plate turns: see live */
  vec2 c=w-vec2(-uHalf-FRAME-.80,1.74);float l=length(c),a=atan(c.x,c.y);if(l<.60)s.al*=mix(.40,1.,smoothstep(.50,.62,length(c-vec2(.015,-.03))));if(l<.52){s.mask=.22;s.al=obs_brass(w);s.gloss=1.5;s.n=vec3(0,0,1);
    if(l>.44){float tk=abs(fract(a/6.2832*72.)-.5),t2=abs(fract(a/6.2832*12.)-.5);if(l>.49){s.n=normalize(vec3(c/l*(l-.505)*90.,1.));}else{if(tk>.44&&l>.472||t2>.485)s.al*=.18;if(abs(l-.445)<.004)s.al*=.25;/* hours, as small raised dots counted out */float hr=mod(floor(a/6.2832*12.+12.),12.);float q=(fract(a/6.2832*12.)-.5)*6.2832/12.*.458,nn=mod(hr,4.)+1.;float dt=9.;for(float j=0.;j<4.;j++)if(j<nn)dt=min(dt,length(vec2(q-(j-(nn-1.)*.5)*.015,l-.460)));if(dt<.0048)s.al=vec3(.05,.07,.16);}}
    else{/* the plate: blue enamel under an open web of brass, spokes, circles off their centre, flame-shaped pointers */
      float wb=9.;wb=min(wb,abs(l-.43)-.010);vec2 e=c-vec2(0.,.12);wb=min(wb,abs(length(e)-.27)-.013);wb=min(wb,abs(length(c+vec2(0.,.03))-.16)-.006);wb=min(wb,max(abs(c.x)-.008,l-.43));wb=min(wb,max(abs(c.y+.03)-.006,l-.43));for(int j=0;j<9;j++){float fj=float(j),aa=fj*.6981+.3;vec2 b=vec2(sin(aa),cos(aa))*(.20+.13*h1(vec2(fj,4.)));vec2 q=rot(aa+1.9)*(c-b);float fl=max(abs(q.x+.012*sin(q.y*40.))-.012*(1.-q.y/.095),max(-q.y,q.y-.095));wb=min(wb,fl);}wb=min(wb,l-.022);
      if(wb<0.){s.al=obs_brass(w)*1.15;s.n=normalize(vec3((N(w*2.).rg-.5)*.3,1.));s.al*=mix(1.35,1.,smoothstep(0.,-.004,wb));}else{s.al=mix(vec3(.010,.050,.150),vec3(.020,.095,.200),N(c*2.).b);float ar=min(abs(fract(length(c-vec2(0.,.55))/.09)-.5)*.09,abs(fract(length(c+vec2(0.,.62))/.11)-.5)*.11);s.al=mix(s.al,obs_brass(w)*.6,smoothstep(.0022,.0008,ar));s.al*=mix(.45,1.,smoothstep(0.,.018,wb));s.mask=.05;}}}
  if(length(c-vec2(0.,.60))<.05&&abs(length(c-vec2(0.,.60))-.040)<.009){s.al=obs_brass(w);s.gloss=1.5;}if(abs(c.x)<.006&&c.y>.64){s.al=obs_brass(w)*.8;}
}else{ /* the great refractor, on its oak tripod, looking up at the window */
  vec2 b=vec2(uHalf+FRAME+.98,1.20),c=w-b;vec2 ax=normalize(vec2(-.62,.78));float al_=dot(c,ax),ac=dot(c,vec2(ax.y,-ax.x));
  vec2 cs=c-vec2(.05,-.07);float ls=9.;for(int j=0;j<3;j++){float fj=float(j)-1.;vec2 ft=vec2(fj*.36,-1.18);ls=min(ls,kSeg(cs,vec2(fj*.03,-.05),ft)-.016);}s.al*=mix(.48,1.,smoothstep(0.,.05,min(ls,max(abs(dot(cs,vec2(ax.y,-ax.x)))-.07,abs(dot(cs,ax))-.80))));
  for(int j=0;j<3;j++){float fj=float(j)-1.;vec2 ft=vec2(fj*.36,-1.18),fr=vec2(fj*.03,-.05);float dd=kSeg(c,fr,ft)-.017;if(dd<0.){vec4 gx=N(vec2(c.x*2.+fj,c.y*.4));s.al=mix(vec3(.10,.045,.020),vec3(.30,.16,.07),gx.b);vec2 dr=normalize(ft-fr);s.n=normalize(vec3(vec2(-dr.y,dr.x)*dot(c-fr,vec2(-dr.y,dr.x))*50.,.8));s.gloss=.8;s.mask=0.;if(c.y<-1.10||abs(c.y+.55)<.018){s.al=obs_brass(w);s.gloss=1.5;}}}
  float R=al_>.40?.092:al_>-.30?.070:al_>-.52?.050:.030;if(al_>.72)R=.106;if(al_>-.70&&al_<.80&&abs(ac)<R){float u=ac/R;bool br=al_>.70||abs(al_-.40)<.022||abs(al_+.30)<.022||abs(al_-.05)<.014||al_<-.52||abs(al_+.50)<.016;s.al=br?obs_brass(w)*1.1:mix(vec3(.020,.060,.055),vec3(.045,.130,.110),N(vec2(al_*.5,ac*3.)).b);s.n=normalize(vec3(vec2(ax.y,-ax.x)*u,sqrt(max(.05,1.-u*u))));s.gloss=1.6;s.mask=0.;}
  float ls2=kSeg(c,vec2(0.),vec2(.0,-.16))-.030;if(ls2<0.||length(c)<.055){s.al=obs_brass(w);s.n=normalize(vec3(c*14.,1.));s.gloss=1.6;s.mask=0.;}
}
#endif`,
    frame: `
/* moons round the window, waxing and waning, in enamel on brass */
float r=k*FRAME,t=kRun(p,w),c=kCell(.165);bool sd=abs(w.x)>uHalf+FRAME+.01;vec2 o=sd?normalize(p*vec2(1.,-1.)+1e-4):kWinN(w);s.al=obs_brass(w);s.gloss=1.5;s.mask=.22;float a=k<.17?(k/.17-.5)*2.:k>.80?((k-.90)/.10):9.;
if(a<5.){s.n=normalize(vec3(o*a*1.1,.8));s.al*=mix(.45,1.05,sqrt(max(0.,1.-a*a)));if(k>.80){float nr=abs(fract(t/.0145)-.5);s.al*=mix(.55,1.,smoothstep(.10,.30,nr));}}
else{float b=(k-.485)/.315;s.al=mix(vec3(.012,.030,.095),vec3(.024,.055,.145),N(w*2.).b);s.gloss=1.8;s.n=normalize(vec3((N(w).rg-.5)*.12,1.));s.mask=.02;float n=floor(kLap*2./c+.5),i=mod(floor(t/c)+n,n);vec2 q=vec2((fract(t/c)-.5)*c,r-.485*FRAME);float R=.034,l=length(q);float ph=i/n*6.2832;
  if(l<R+.005&&l>R){s.al=obs_brass(w);s.gloss=1.6;s.mask=.22;}if(l<R){float ys=sqrt(max(0.,R*R-q.y*q.y)),tx=cos(ph)*ys;bool lit=ph<3.1416?q.x>tx:q.x<-tx;float cr=N(q*9.+i*.1).b;s.al=lit?vec3(.92,.84,.66)*(.62+.55*cr):vec3(.030,.040,.085);s.n=normalize(vec3((o*q.y+vec2(o.y,-o.x)*q.x)/R*.8,.8));s.mask=lit?.9:.03;s.id=i/n;}
  else{vec2 e=vec2(abs(q.x)-c*.5,q.y);if(length(e)<.0065){s.al=obs_brass(w)*1.2;s.mask=.3;}else if(abs(abs(e.y)-.024)<.0022&&abs(e.x)<.02){s.al=obs_brass(w);s.mask=.22;}}}`,
    floor: `
/* ebony boards, and a wind rose let into them in brass, bone and blue */
float b=floor(w.x/.15);vec4 g_=N(vec2(w.x*1.9+h1(vec2(b,1.)),w.y*.2+h1(vec2(b,7.)))),x=N(w*.4);s.al=mix(vec3(.022,.017,.024),vec3(.085,.058,.062),g_.b)*(.75+.5*h1(vec2(b,2.)))*mix(.4,1.,smoothstep(.003,.012,.075-abs(fract(w.x/.15)-.5)*.15));s.gloss=1.35;s.n=normalize(vec3((g_.r-.5)*.03,1.,(x.g-.5)*.02));
vec2 v=w-vec2(0.,1.60);float r=length(v),a=atan(v.x,-v.y);vec3 br=vec3(.62,.40,.15)*(.75+.4*x.b),bone=vec3(.50,.44,.33)*(.8+.3*g_.b),bl=vec3(.020,.050,.150),al_=s.al;float m=0.;
if(r<1.02){if(r>.90){float n=fract(a/6.2832*32.);al_=r>.93&&r<.99?(mod(floor(a/6.2832*32.),2.)<.5?bone:bl):br;}else if(r>.80&&r<.815||r>.60&&r<.610)al_=br;
  for(int k=0;k<3;k++){float n=k==0?16.:k==1?8.:4.,R=k==0?.60:k==1?.74:.90,off=k==2?0.:.5;float u=a/6.2832*n+(k==0?0.:k==1?.0:0.);if(k==0)u+=.5;if(k==1){u=a/6.2832*4.+.5;n=4.;}float f=fract(u+.5)-.5,aa=f/n*6.2832;vec2 q=vec2(sin(aa),cos(aa))*r;float hw=k==0?.045:k==1?.075:.10,base=k==0?.20:k==1?.17:.14;float e=q.y>base?hw*(R-q.y)/(R-base):hw*q.y/base;if(abs(q.x)<e){bool rt=q.x>0.;al_=k==1?(rt?bl*1.4:bone*.9):k==0?(rt?br*.55:br):(rt?vec3(.26,.035,.030):bone);if(e-abs(q.x)<.005)al_=br;}}
  if(r<.10)al_=r<.075?bl:br;if(r<.045)al_=bone;}
/* the meridian: a brass line from the window straight across the floor, with the sun's days marked on it */
if(abs(w.x)<.006&&r>1.02)al_=br;if(r>1.02&&abs(w.x)<.05&&abs(fract(w.y/.14)-.5)>.485)al_=br;
if(al_!=s.al){s.al=al_;s.gloss=1.5;}`,
    live: `if(onWall){
#if WIDE==1
  {vec2 A_=vec2(-uHalf-FRAME-.80,1.74),c=w-A_;if(dot(c,c)<.1892){float a=uTime*.045+uMus.x*.02;Surf z=grab(vec3(A_+rot(a)*c+vec2(uP.x,0.),0.),true);z.n.xy=transpose(rot(a))*z.n.xy;s=z;}}
#endif
  float m=s.mask;
  if(m>.45){float tw=.62+.38*sin(uTime*(.5+1.1*s.id)+s.id*40.);float up=uArr<9.?smoothstep(0.,.5,uArr-1.-4.5*s.id):1.,fl=uArr<9.?exp(-pow((uArr-1.3-4.5*s.id)*3.,2.))*1.6:0.;add+=vec3(1.,.80,.46)*(m*m*(.04+.30*uDark)*tw*up+m*fl*.5+m*.9*kTouch(w,0.,.32));}
  add+=vec3(1.,.70,.32)*m*wave*(m>.45?3.2:1.3);
  /* the tune draws its own constellation: each note is a star, joined to the one before it */
  float px=uPix*3.;
  for(int k=0;k<6;k++){float t=uNote[k].y;if(t<0.)continue;float life=uNote[k].z*smoothstep(8.,5.,t)*exp(-t*.18);if(life<.01)continue;vec2 c=obs_star(uNote[k]),v=w-c;float l=length(v);
    if(k<5&&uNote[k+1].y>0.){vec2 c0=obs_star(uNote[k+1]),e=c-c0;float L=length(e);if(L>.05&&L<3.2){vec2 dr=e/L;float a=dot(w-c0,dr),run=L*smoothstep(0.,.55,t);if(a>.045&&a<run-.045*step(.5,t)){float h=abs(dot(w-c0,vec2(-dr.y,dr.x)));add+=vec3(1.,.74,.36)*smoothstep(.0030+px*.6,.0,h)*life*.8;}}}
    if(l<.12){float an=atan(v.x,v.y)+uNote[k].w*3.+t*.12,f=abs(fract(an/6.2832*6.)-.5)*2.,R=.052*(.7+.5*life)*(1.+1.2*exp(-t*5.));float e=R*mix(.28,1.,f*f*f);add+=(vec3(1.,.84,.54)*smoothstep(px*.6,-px*.6,l-e)*1.5+mix(uPal[k]*uPal[k],vec3(1.,.7,.3),.4)*exp(-l*l*900.)*.30)*life;}}
}`,
    play: 'wall',
    things(x, y, onWall) { if (!onWall) return null; const c = .17, i = Math.floor(x / c), j = Math.floor(y / c), d = winAt(x, y), rail = d < .54; if (rail) { const k = Math.round(runAt(x, y) / .12); return { id: 'r' + k, x, y, w: .01, h: .01, note: .1 + .8 * (((k * 5) % 11 + 11) % 11) / 11, mode: 'sway', sound: 'crystal', stay: .7 }; } return { id: i + ',' + j, x, y, w: .01, h: .01, note: .3 + .65 * hash2(i, j), mode: 'sway', sound: 'crystal', stay: 1 }; } },
  /* The teahouse. Everything outside is a shadow on the paper: bamboo, a fox who walks the beam, and a crane for every note that matters */
  teahouse: { name: 'Teahouse', lamps: [['lantern', 4], ['oillamp', 5], ['fireflies', 4]], side: { shape: 'round', h: .84, gap: .62 }, skip: '(i)==0.&&(sd)>0.', sound: ['paper', 'wood'], frameW: .11,
    common: KIT + `
const float CW=.33975,CH=.415;
float tea_beam(){return uP.y+FRAME+.13;}
vec3 tea_cedar(vec2 w){vec4 g=N(vec2(w.x*.20+.03*N(w*vec2(.3,1.6)).a,w.y*2.8)),f=N(vec2(w.x*.7,w.y*11.));return mix(vec3(.050,.022,.012),vec3(.205,.100,.048),g.b*.65+f.b*.45)*(.75+.5*g.a);}
/* hemp-leaf fretwork: distance to the nearest sliver of wood */
float tea_asa(vec2 p,float S){const float R3=1.7320508;p/=S;vec2 q=vec2(p.x+p.y/R3,p.y*2./R3);vec2 f=fract(q);bool up=f.x+f.y<1.;vec2 a=up?f:1.-f;vec3 b=vec3(1.-a.x-a.y,a.x,a.y);vec2 P=vec2(a.x-a.y*.5+a.y,a.y*R3*.5),A=vec2(0.),B=vec2(1.,0.),C=vec2(.5,R3*.5),M=vec2(.5,R3/6.);float d=min(b.x,min(b.y,b.z))*R3*.5;d=min(d,min(kSeg(P,A,M),min(kSeg(P,B,M),kSeg(P,C,M))));return d*S;}`,
    wall: `
float d=kWin(w)-FRAME,X=uHalf+FRAME,bm=tea_beam(),a=abs(w.x);vec4 x=N(w*.31),fb=N2(w*1.7);s.id=0.;s.gloss=.05;
/* posts: the first pair stand clear of the window, the rest a bay apart */
float px=(a-X-.13);float bay=mod(px,1.464),bi=floor(px/1.464);bool post=px>0.&&bay<.105;float pu=(bay-.0525)/.0525;
bool tr=w.y>bm+.13&&w.y<bm+.50,hiB=w.y>bm+.50&&w.y<bm+.60,loB=w.y>bm&&w.y<bm+.13,dado=w.y<.33;
/* paper: long fibres, patched here and there with a cut-paper blossom */
vec3 pp=vec3(.86,.81,.70)*(.82+.18*x.b);float fi=N(vec2(w.x*2.1+w.y*.7,w.y*3.1-w.x*.4)).b;pp*=.93+.14*fi;s.al=pp;s.mask=.72+.22*x.b+.10*(fi-.5);s.n=normalize(vec3((fb.ba-.5)*.10,1.));
float ox=px>0.?bay-.105:w.x,oy=w.y-.33;if(w.y>bm+.60)oy=w.y-bm-.60;float cx=(fract(ox/CW)-.5)*CW,cy=(fract(oy/CH)-.5)*CH;if(px<0.)cx=(fract(w.x/CW+.5)-.5)*CW;
{vec2 ci=vec2(floor(ox/CW)+bi*8.+(w.x<0.?90.:0.),floor(oy/CH)+(w.y>bm?40.:0.));float h=h1(ci);if(h>.90&&!tr){vec2 q=vec2(cx,cy)-(h2(ci+3.)-.5)*.08;float l=length(q),an=atan(q.y,q.x);if(l<.036*(.72+.28*abs(cos(an*2.5))))s.mask*=.68;}}
float la=min(CW*.5-abs(cx),CH*.5-abs(cy))-.0065;float ao=smoothstep(0.,.030,la);s.al*=mix(.55,1.,ao);s.mask*=mix(.62,1.,ao);
if(la<0.&&!tr){float hz=step(CH*.5-abs(cy),CW*.5-abs(cx));s.al=tea_cedar(hz>.5?w:w.yx)*1.35;s.mask=0.;s.gloss=.4;s.n=normalize(vec3(hz>.5?vec2(0.,sign(cy)*.35):vec2(sign(cx)*.35,0.),1.));}
/* the transom: a panel of hemp-leaf fretwork, with a plain round moon left open in it */
if(tr){vec2 q=vec2(w.x,w.y-bm-.315);float e=.185-abs(q.y);float mo=length(q-vec2(uHalf*.36,0.))-.105;float an_=tea_asa(q+vec2(.0,.052),.118)-.0042;float dd=mo>0.?an_:9.;dd=min(dd,abs(mo)-.008);dd=min(dd,e-.012);s.al=pp;s.mask=(mo<0.?.98:.80)*mix(.60,1.,smoothstep(0.,.018,dd));s.id=mo<0.?.9:0.;if(dd<0.){s.al=tea_cedar(w)*1.5;s.mask=0.;s.id=0.;s.gloss=.4;vec2 g=vec2(tea_asa(q+vec2(.002,.052),.118)-tea_asa(q+vec2(-.002,.052),.118),tea_asa(q+vec2(0.,.054),.118)-tea_asa(q+vec2(0.,.050),.118));s.n=normalize(vec3(g*180.,1.));}}
/* beams, squared by hand with an adze */
if(loB||hiB){float y0=loB?bm:bm+.50,h_=loB?.13:.10,v=(w.y-y0)/h_;s.al=tea_cedar(w*vec2(1.,1.)+y0)*1.15;vec2 az=vec2(w.x/.085,v*2.2);az.x+=mod(floor(az.y),2.)*.5+h1(vec2(floor(az.y),y0))*.4;vec2 f=fract(az)-.5;s.n=normalize(vec3(f.x*.5,f.y*.35+(v>.9?.8:v<.1?-.8:0.),1.));s.al*=.86+.26*(1.-2.*length(f*.7));if(abs(v-.5)>.46)s.al*=1.5;s.mask=0.;s.id=0.;s.gloss=.6;
  /* an iron nail cover where each post meets it */
  if(px>0.&&loB){vec2 q=vec2(bay-.0525,w.y-y0-h_*.5);float l=length(q),an=atan(q.y,q.x);float R=.030*(.88+.12*cos(an*6.));if(l<R){s.al=vec3(.060,.055,.060)*(1.2-.5*l/R);s.n=normalize(vec3(q*42.,1.));s.gloss=1.3;}else s.al*=mix(.5,1.,smoothstep(R,R+.014,l));}}
else if(w.y<bm){s.al*=mix(.45,1.,smoothstep(.0,.11,bm-w.y));s.mask*=mix(.7,1.,smoothstep(.0,.09,bm-w.y));}
/* the dado: gold leaf squares gone brown at the edges, with pines painted over them */
if(dado){vec2 g=w/.112,gi=floor(g),f=abs(fract(g)-.5);float h=h1(gi);s.al=vec3(.58,.375,.125)*(.55+.45*x.b+.16*h)*mix(.78,1.,smoothstep(.5,.455,max(f.x,f.y)));s.al=mix(s.al,vec3(.20,.10,.045),smoothstep(.55,.80,N(w*.8+3.).b)*.7);s.gloss=.95;s.mask=0.;s.id=.5;s.n=normalize(vec3((N2(w*1.1).rg-.5)*.28,1.));
  for(int k=0;k<3;k++){float z=float(k);vec2 u=vec2(w.x/(.62-.1*z)+z*.37,0.);float i=floor(u.x),hh=h1(vec2(i,z+20.));vec2 c=vec2((i+.5+(hh-.5)*.5-z*.37)*(.62-.1*z),.10+.13*h1(vec2(i,z+30.)));vec2 q=(w-c)/vec2(1.9,1.);float l=length(q),R=.062+.030*hh;float fan=l-R*(.86+.14*sin(atan(q.y,q.x)*26.));if(q.y>-.018&&fan<0.){s.al=mix(vec3(.018,.060,.040),vec3(.070,.165,.075),clamp(q.y/R,0.,1.))*(.75+.45*abs(sin(atan(q.y,q.x)*26.)));s.gloss=.3;}else if(abs(w.x-c.x-.02*sin(w.y*22.))<.012&&w.y<c.y-.015){s.al=vec3(.085,.040,.022);s.gloss=.3;}}
  if(w.y>.295){s.al=tea_cedar(w)*1.25;s.n=normalize(vec3(0.,(w.y-.3125)*30.,.8));s.gloss=.5;s.id=0.;}if(w.y<.035){s.al=tea_cedar(w)*.8;s.n=normalize(vec3(0.,.5,1.));s.id=0.;}}
if(post&&!loB&&!hiB){s.al=tea_cedar(w.yx*vec2(1.,1.)+bi*2.)*1.25;s.n=normalize(vec3(pow(abs(pu),3.)*sign(pu)*1.4,0.,1.));s.mask=0.;s.id=0.;s.gloss=.55;vec2 kn=vec2(pu*.05,mod(w.y+bi*.7,1.1)-.55);float kd=length(kn*vec2(1.,.55));s.al*=mix(.5,1.,smoothstep(.006,.020,kd));}
else if(px>0.){float e=min(bay-.105,1.464-bay);s.al*=mix(.55,1.,smoothstep(0.,.05,e));s.mask*=mix(.6,1.,smoothstep(0.,.05,e));}
else if(px>-.12&&!loB&&!hiB){s.mask*=mix(.6,1.,smoothstep(0.,.05,-px));s.al*=mix(.55,1.,smoothstep(0.,.05,-px));}
#if WIDE==1
/* the alcove: a hanging scroll and one branch in a jar */
{float ax=w.x-X-.13-.105;if(ax>0.&&ax<1.359&&w.y<bm){vec2 c=vec2(ax-.68,w.y);s.mask=0.;s.id=0.;s.gloss=.1;
  s.al=mix(vec3(.30,.255,.150),vec3(.46,.39,.24),x.b)*(.9+.2*fb.a);s.n=normalize(vec3((x.rg-.5)*.3+(fb.ba-.5)*.25,1.));s.al*=mix(.35,1.,smoothstep(0.,.20,min(ax,1.359-ax)))*mix(.40,1.,smoothstep(0.,.30,bm-w.y));
  if(w.y<.20){s.al=tea_cedar(w)*1.7;s.gloss=1.1;s.n=vec3(0,0,1);if(w.y>.175)s.n=normalize(vec3(0.,.6,.8));if(w.y>.20-.006)s.al*=1.4;}
  vec2 q=c-vec2(-.13,1.50);float sh=kBox(q-vec2(.012,-.02),vec2(.235,.60));s.al*=mix(.5,1.,smoothstep(-.01,.05,sh));float o=kBox(q,vec2(.235,.60));if(o<0.){vec4 si=N2(w*2.6);s.al=mix(vec3(.055,.095,.105),vec3(.105,.165,.170),step(.5,fract((q.x+q.y)*18.))*.4+si.a*.5);s.n=vec3(0,0,1);float in_=kBox(q-vec2(0.,.02),vec2(.185,.42));if(in_<0.){vec2 p_=q-vec2(0.,.02);s.al=vec3(.62,.56,.43)*(.84+.22*N(w*.9).b);
      /* ink: a red sun, three ranges of hills, a little boat, a signature */
      if(length(p_-vec2(.065,.20))<.052)s.al=mix(vec3(.52,.075,.045),s.al,.12+.25*N(w*2.).b);for(int k=0;k<3;k++){float z=float(k),rd=-.02-.11*z+.13*N(vec2(p_.x*.55+z*.37,.3+z*.2)).b-.06+.05*N(vec2(p_.x*2.2,z*.4)).b;float dp=rd+.07-p_.y;if(dp>0.)s.al=mix(s.al,vec3(.045,.050,.058)*(1.+z*.1),exp(-dp*(17.-4.*z))*(.55+.18*z));}
      if(kEll(p_-vec2(-.07,-.285),vec2(.035,.006))<0.||kSeg(p_,vec2(-.075,-.28),vec2(-.066,-.235))<.0014)s.al=vec3(.03);if(kBox(p_-vec2(.145,-.355),vec2(.012,.016))<0.)s.al=vec3(.50,.06,.04);float wr=kSeg(p_,vec2(.146,-.32),vec2(.144,-.20));if(wr<.004&&N(p_*vec2(3.,6.)).b>.42)s.al=vec3(.03);}
    if(abs(abs(q.y)-.592)<.010){s.al=vec3(.055,.030,.020);s.n=normalize(vec3(0.,.3,1.));}}
  if(abs(q.y+.595)<.013&&abs(q.x)<.262){s.al=vec3(.060,.030,.020);s.gloss=1.;s.n=normalize(vec3(0.,(q.y+.595)*70.,.8));}
  vec2 j=c-vec2(.36,.20);float jr=.060+.050*sin(clamp(j.y/.24,0.,1.)*2.6+.35);if(j.y>.20)jr=.034;if(j.y>0.&&j.y<.235&&abs(j.x)<jr){float u=j.x/jr;vec4 gl=N(w*1.3+2.);s.al=mix(vec3(.050,.140,.125),vec3(.20,.31,.25),gl.b);float drp=.13+.05*sin(j.x*38.)+.03*sin(j.x*81.);if(j.y>drp)s.al=vec3(.40,.38,.30)*(.8+.3*gl.a);s.n=normalize(vec3(u*.95,.1,sqrt(max(.05,1.-u*u))));s.gloss=1.7;}
  else{vec2 b=c-vec2(.36,.42);float br=9.;br=min(br,kSeg(b,vec2(0.),vec2(-.06,.26))-.0065);br=min(br,kSeg(b,vec2(-.06,.26),vec2(.05,.52))-.0050);br=min(br,kSeg(b,vec2(-.035,.15),vec2(-.20,.36))-.0040);br=min(br,kSeg(b,vec2(.05,.52),vec2(-.02,.74))-.0032);br=min(br,kSeg(b,vec2(.0,.40),vec2(.17,.50))-.0034);if(br<0.){s.al=vec3(.085,.050,.040);s.n=normalize(vec3(.3,.3,1.));}
    for(int k=0;k<15;k++){float f=float(k),t=h1(vec2(f,2.));vec2 e=k<5?mix(vec2(-.06,.26),vec2(.05,.52),t):k<9?mix(vec2(-.035,.15),vec2(-.20,.36),t):k<12?mix(vec2(.05,.52),vec2(-.02,.74),t):mix(vec2(.0,.40),vec2(.17,.50),t);vec2 v=b-e-(h2(vec2(f,8.))-.5)*.03;float l=length(v),an=atan(v.y,v.x)+f,R=.021*(.75+.25*abs(cos(an*2.5)))*(.6+.6*h1(vec2(f,4.)));if(l<R){s.al=l<.004?vec3(.75,.50,.12):mix(vec3(.72,.30,.36),vec3(.85,.62,.62),l/R);s.n=normalize(vec3(v*25.,1.));}}}
}}
#endif`,
    frame: `float r=k*FRAME,t=kRun(p,w);bool sd=abs(w.x)>uHalf+FRAME+.01;vec2 o=sd?normalize(p*vec2(1.,-1.)+1e-4):kWinN(w);s.al=tea_cedar(vec2(t,r*1.2+3.))*1.55;s.gloss=.75;float a=k<.30?(k/.30-.5)*2.:k<.42?9.:(k-.71)/.29;if(a>5.){s.al*=.30;s.n=vec3(0,0,1);}else{s.n=normalize(vec3(o*a*a*a*1.1,1.));float c=kCell(.62);float jt=abs(fract(t/c)-.5)*c;s.al*=mix(1.,.45,smoothstep(.0035,.001,jt)*step(.42,k));vec2 q=vec2(jt-.035,r-.71*FRAME);if(k>.42&&length(q)<.0075){s.al=vec3(.055,.028,.016);}}`,
    floor: `
vec2 sz=vec2(1.08,.54),u=w/sz+vec2(.5,-.02);u.x+=mod(floor(u.y),2.)*.5;vec2 id=floor(u),f=abs(fract(u)-.5)*sz;float ed=sz.y*.5-f.y;vec4 y=N(vec2(w.x*2.1,w.y*.5)),x=N(w*.4);
/* rush matting: each stalk catches the light, pressed by feet in the middle */
float st=w.y/.0085,sh=abs(fract(st)-.5)*2.,wf=fract(w.x/.030+mod(floor(st),2.)*.5);s.al=mix(vec3(.245,.235,.115),vec3(.43,.385,.205),y.b*.6+h1(vec2(floor(st),id.x))*.4)*(.72+.32*sh)*(.92+.10*smoothstep(.0,.2,wf))*(.86+.24*h1(id));s.al*=1.+.18*(x.a-.5);s.gloss=.24;s.n=normalize(vec3((y.r-.5)*.06,1.,(fract(st)-.5)*.30));
if(ed<.034){vec2 q=vec2(fract(w.x/.068)-.5,(ed-.017)/.034);float dm=abs(q.x)+abs(q.y)*.9;s.al=mix(vec3(.026,.042,.070),vec3(.33,.245,.110),smoothstep(.36,.30,abs(dm-.12)+.18))*(.8+.3*sh);s.al*=mix(.5,1.,smoothstep(0.,.004,abs(ed-.034)));}
s.al*=mix(.45,1.,smoothstep(0.,.007,min(ed,sz.x*.5-f.x)));
/* the sunken hearth: raked ash, and charcoal still alive in the middle */
vec2 c=w-vec2(0.,1.62);float b=max(abs(c.x),abs(c.y));if(b<.36){if(b>.30){s.al=vec3(.030,.020,.018)*(.8+.4*x.b);s.gloss=.9;s.n=normalize(vec3(abs(c.x)>abs(c.y)?sign(c.x)*.12:0.,1.,abs(c.x)>abs(c.y)?0.:sign(c.y)*.12));}else{float l=length(c);float rk=sin((l+.012*sin(atan(c.y,c.x)*5.))*150.);s.al=vec3(.40,.375,.345)*(.62+.3*N(w*1.8).b)*(.80+.20*rk);s.n=normalize(vec3(c.x/max(l,.01)*rk*.35,1.,c.y/max(l,.01)*rk*.35));s.gloss=0.;s.al*=mix(.35,1.,smoothstep(.30,.22,b));
  for(int k=0;k<7;k++){float fk=float(k),an=fk*.897+.4;vec2 e=vec2(cos(an),sin(an))*(k==6?0.:.062);vec2 q=rot(an+.8+fk)*(c-e);float dd=kBox(q,vec2(.040,.017))-.007;if(dd<0.){float cr=N(q*4.+fk).b;s.al=mix(vec3(.030,.026,.026),vec3(.30,.27,.25),smoothstep(.50,.72,cr));s.n=normalize(vec3(q.x*12.,1.,q.y*30.));s.mask=.35+.65*smoothstep(-.001,-.014,dd)*(1.-smoothstep(.45,.7,cr));s.id=h1(vec2(fk,3.));}}}}`,
    live: `if(onWall){
  float m=s.mask;
  if(m>.02){
    vec3 sk=skyglow(w.y)*.62+uSunC*.075;float lm=dot(sk,vec3(.35,.45,.2));sk=mix(sk,lm*vec3(1.22,1.,.70),.72)*mix(1.25,.75,uDark)+uDark*vec3(.36,.158,.036)*(.45+.75*N(vec2(w.x*.12+.3,w.y*.10)).b)*exp(-.10*max(w.y-1.2,0.));float shade=0.,bm=tea_beam(),px=uPix*3.;
    /* bamboo outside, in two distances; it bends with the wind and with a ripple */
    float gust=N(vec2(uTime*.013,.4)).b-.5,wv=dot(wave,vec3(.45));
    for(int k=0;k<(WIDE==1?6:3);k++){float z=float(k),far=mod(z,2.),X=(WIDE==1?(z-2.5)*1.02+.31*sin(z*5.):(z-1.)*.92+.22);float sw=(gust*.22+.020*sin(uTime*.55+z*2.)+wv*.10*sign(w.x-X))*(.4+.3*w.y),bx=w.x-X-sw*w.y*.5;if(abs(bx)>.42)continue;float bl=.004+.010*far+px*.5;
      float W=.017-.005*far,nd=abs(fract(w.y*2.1+z*.37)-.5);float dk=smoothstep(W+bl,W-bl,abs(bx))*(1.-.35*smoothstep(.485,.497,nd));
      float yy=w.y*1.55+z*.63,i=floor(yy),h=h1(vec2(i,z+3.));vec2 u=vec2(bx*(h>.5?1.:-1.),(fract(yy)-.35)/1.55);if(h>.16&&u.x>-.02)for(int j=0;j<4;j++){float a=-.95+.50*float(j)+(h-.5)*.7+sw*2.2+.05*sin(uTime*1.7+float(j)*2.+i);vec2 l=rot(-a)*(u-vec2(.035+.02*float(j),.012*float(j)));float t=l.x/(.21+.07*h);if(t>0.&&t<1.)dk=max(dk,smoothstep(bl,-bl,abs(l.y)-.019*sin(pow(t,.7)*3.1416)));}
      shade=max(shade,dk*(.84-.34*far));}
    /* the moon in the transom shines a little more than the rest */
    float moon=step(.7,s.id);
    /* the fox. She crosses the beam, sits, looks about, and goes on; a note pricks her ears */
    float ph=fract(uTime*.021+.10),go=ph<.38?ph/.38*.5:ph<.62?.5:.5+(ph-.62)/.38*.5,sit=smoothstep(.37,.41,ph)*smoothstep(.63,.59,ph);float span=WIDE==1?3.6:1.9;vec2 f=(w-vec2(mix(-span,span,go)-.10,bm+.605))/.33;
    if(abs(f.x)<1.6&&f.y>-.05&&f.y<1.5){float st=uTime*5.4,bl=px/.33+.012;float bob=.018*abs(sin(st))*(1.-sit);vec2 b=f-vec2(0.,bob);
      vec2 hip=vec2(-.40,mix(.44,.21,sit)),sh=vec2(.22,mix(.47,.52,sit)),hd=sh+vec2(mix(.27,.13,sit),mix(.17,.30,sit));float D=9.;{vec2 e=sh-hip;float t=clamp(dot(b-hip,e)/dot(e,e),0.,1.);D=length(b-hip-e*t)-mix(.150,.125,t)-.03*sit*(1.-t);}
      D=min(D,kSeg(b,sh,hd)-.080);vec2 h=b-hd;float hl=clamp(h.x/.26,0.,1.);D=min(D,length(h-vec2(clamp(h.x,0.,.25),-.10*hl))-mix(.098,.016,hl));float ear=.03*uMus.y;for(int k=0;k<2;k++){vec2 e=h-vec2(-.055+.085*float(k),.055);float eh=.165+ear;D=min(D,max(abs(e.x+.015*e.y)-.050*(1.-e.y/eh),-e.y));}
      for(int k=0;k<4;k++){float fk=float(k),fr=step(1.5,fk),pz=st+fk*3.1416+fr*1.2;vec2 a=mix(hip+vec2(-.02,-.05),sh+vec2(.03,-.05),fr);vec2 e=vec2(a.x+.15*sin(pz)*(1.-sit)+sit*(fr>.5?.06:.17),.02+.055*max(0.,cos(pz))*(1.-sit));vec2 kn=mix(a,e,.5)+vec2(fr>.5?.02:-.045,0.);D=min(D,min(kSeg(b,a,kn)-.040,kSeg(b,kn,e)-.022));}
      vec2 tr=b-hip-vec2(-.10,.02);float ta=.12*sin(uTime*1.3);vec2 te=mix(vec2(-.62,-.06+ta*.6),vec2(-.20,-.15+ta*.3),sit);float t=clamp(dot(tr,te)/dot(te,te),0.,1.);D=min(D,length(tr-te*t+vec2(0.,.10*sin(t*3.1416)*(1.-sit)))-(.030+.095*sin(pow(t,1.4)*2.75)));
      shade=max(shade,.90*smoothstep(bl,-bl,D));}
    /* cranes: one for each note of the tune, crossing on slow wings */
    for(int k=0;k<4;k++){float t=uNote[k].y;if(t<0.||t>7.)continue;float dr=uNote[k].w>.5?1.:-1.,sc=.27+.14*fract(uNote[k].w*7.);vec2 c=vec2(dr*(-.75+t*.36+(uNote[k].w-.5)*(WIDE==1?3.4:.7)),bm+.62+.75*uNote[k].x+.05*t);vec2 v=(w-c)*vec2(dr,1.)/sc;if(abs(v.x)>1.25||abs(v.y)>1.)continue;float fl=sin(t*4.2+uNote[k].w*6.),bl=px/sc+.02;
      float D=kSeg(v,vec2(-.30,0.),vec2(.18,.02))-.062;D=min(D,kSeg(v,vec2(.18,.02),vec2(.62,.13))-.022);D=min(D,kSeg(v,vec2(.62,.13),vec2(.80,.105))-.010);D=min(D,kSeg(v,vec2(-.30,0.),vec2(-.92,-.05))-.013);
      vec2 wt=vec2(-.16,.62*fl),wm=vec2(.12,.36*fl+.10);float tt=clamp(v.y/(.62*fl+.001),0.,1.);D=min(D,min(kSeg(v,vec2(.02,.02),wm)-.085*(1.-.3*tt),kSeg(v,wm,wt)-.060*(1.2-tt)));vec2 u=vec2(v.x+.18,v.y);D=min(D,min(kSeg(u,vec2(.02,.02),wm*.9)-.05,kSeg(u,wm*.9,wt*.9)-.03));
      shade=max(shade,.86*uNote[k].z*smoothstep(0.,.5,t)*smoothstep(7.,5.,t)*smoothstep(bl,-bl,D));}
    vec3 lit=sk*(1.-min(shade*1.06,.94))*(1.+moon*.6);
    /* whoever is behind the paper lifts a lamp where you touch it */
    float tc=kTouch(w,0.,.42);lit+=vec3(1.,.55,.22)*tc*.55*(1.-shade*.7);
    add+=lit*s.al*m*1.15+s.al*m*wave*.8;s.al*=.30*(1.-.5*shade);
  }else if(s.id>.4)add+=s.al*wave*2.;
}else if(s.mask>.3){float e=max((s.mask-.35)/.65,0.),br=.55+.25*sin(uTime*.7+s.id*30.)+.20*sin(uTime*2.3+s.id*70.)+.7*uMus.x;add+=vec3(1.5,.30,.045)*e*e*br;}`,
    play: 'wall',
    things(x, y, onWall) { if (!onWall || y < .33) return null; const i = Math.floor(x / .17), j = Math.floor(y / .21); return { id: i + ',' + j, x, y, w: .01, h: .01, note: Math.min(1, y / 4) * .5 + .5 * hash2(i, j), mode: 'sway', sound: (i + j) % 3 ? 'paper' : 'wood', stay: .8 }; } },
  /* The attic. A toy train runs its shelf over the window, the chalk drawings never quite hold still, and the hopscotch remembers its tune */
  attic: { name: 'Attic', lamps: [['bulb', 9], ['oillamp', 5], ['fireflies', 5], ['world', 4], ['candle', 5]], side: { shape: 'tall', h: .92, gap: .56 }, sound: ['wood', 'wood'], frameW: .12,
    common: KIT + `
const float CELL=.60;
float att_rail(){return uP.y+FRAME+.050;}
vec3 att_wood(vec2 w,float h){vec4 g=N(vec2(w.x*2.1+h,w.y*.13+h*7.)),f=N(vec2(w.x*7.+h,w.y*.5));return mix(vec3(.105,.062,.038),vec3(.36,.225,.135),g.b*.7+f.b*.4)*(.72+.5*h);}
/* chalk drawings, each about 1 across. Returns the distance to the nearest line */
float att_kid(vec2 p,float k){float d=9.;
  if(k<1.){/* rocket */d=min(d,abs(max(kEll(p-vec2(0.,.03),vec2(.13,.36)),-(p.y+.22))));d=min(d,abs(length(p-vec2(0.,.12))-.055));d=min(d,min(kSeg(vec2(abs(p.x),p.y),vec2(.115,-.05),vec2(.23,-.27)),kSeg(vec2(abs(p.x),p.y),vec2(.23,-.27),vec2(.095,-.20))));d=min(d,min(kSeg(p,vec2(-.05,-.27),vec2(-.07,-.42)),min(kSeg(p,vec2(0.,-.27),vec2(0.,-.47)),kSeg(p,vec2(.05,-.27),vec2(.07,-.42)))));}
  else if(k<2.){/* whale */d=abs(max(length(p*vec2(.78,1.15)-vec2(-.03,0.))-.25,-(p.y+.17)));d=min(d,min(kSeg(p,vec2(.27,.05),vec2(.42,.22)),kSeg(p,vec2(.27,-.10),vec2(.42,.22))));d=min(d,min(kSeg(p,vec2(.42,.22),vec2(.33,.29)),kSeg(p,vec2(.42,.22),vec2(.50,.27))));d=min(d,length(p-vec2(-.20,.03))-.008);d=min(d,abs(length((p-vec2(-.20,-.05))*vec2(1.,1.3))-.06)+step(-.05,p.y)*.1);d=min(d,min(kSeg(p,vec2(-.06,.25),vec2(-.06,.36)),min(abs(length(p-vec2(-.12,.36))-.06)+step(p.y,.36)*.1,abs(length(p-vec2(0.,.36))-.06)+step(p.y,.36)*.1)));}
  else if(k<3.){/* house, with smoke */d=abs(kBox(p-vec2(0.,-.14),vec2(.21,.17)));d=min(d,min(kSeg(vec2(abs(p.x),p.y),vec2(.27,.01),vec2(0.,.24)),kSeg(vec2(abs(p.x),p.y),vec2(.27,.01),vec2(.21,.01))));d=min(d,abs(kBox(p-vec2(.09,-.21),vec2(.045,.095))));d=min(d,abs(kBox(p-vec2(-.09,-.10),vec2(.055,.05))));d=min(d,min(kSeg(p,vec2(-.09,-.15),vec2(-.09,-.05)),kSeg(p,vec2(-.145,-.10),vec2(-.035,-.10))));d=min(d,abs(length(p-vec2(.17,.27))-.035));d=min(d,abs(length(p-vec2(.23,.35))-.050));d=min(d,kSeg(p,vec2(.14,.12),vec2(.14,.22)));}
  else if(k<4.){/* sun with a face */float l=length(p),a=atan(p.y,p.x);d=abs(l-.17);float f=abs(fract(a/6.2832*11.)-.5)/11.*6.2832*l;d=min(d,max(f,max(.22-l,l-.35-.05*sin(a*5.))));d=min(d,length(vec2(abs(p.x)-.06,p.y-.04))-.010);d=min(d,abs(length(p)-.095)+step(-.035,p.y)*.1);}
  else if(k<5.){/* cat */d=abs(length(p-vec2(0.,.13))-.14);d=min(d,min(kSeg(vec2(abs(p.x),p.y),vec2(.125,.19),vec2(.13,.36)),kSeg(vec2(abs(p.x),p.y),vec2(.13,.36),vec2(.035,.265))));d=min(d,abs(max(kEll(p-vec2(0.,-.20),vec2(.17,.22)),p.y)));d=min(d,length(vec2(abs(p.x)-.05,p.y-.16))-.010);d=min(d,min(kSeg(vec2(abs(p.x),p.y),vec2(.03,.095),vec2(.20,.125)),kSeg(vec2(abs(p.x),p.y),vec2(.03,.085),vec2(.20,.06))));d=min(d,abs(length(p-vec2(.25,-.26))-.10)+step(p.x,.25)*step(-.26,p.y)*.1);}
  else if(k<6.){/* somebody with a balloon */d=abs(length(p-vec2(-.13,.08))-.075);d=min(d,kSeg(p,vec2(-.13,.005),vec2(-.13,-.22)));d=min(d,min(kSeg(p,vec2(-.13,-.22),vec2(-.20,-.42)),kSeg(p,vec2(-.13,-.22),vec2(-.05,-.42))));d=min(d,min(kSeg(p,vec2(-.13,-.06),vec2(-.25,-.16)),kSeg(p,vec2(-.13,-.06),vec2(.03,.04))));d=min(d,kSeg(p,vec2(.03,.04),vec2(.13,.20)));d=min(d,abs(kEll(p-vec2(.17,.32),vec2(.095,.125))));}
  else if(k<7.){/* moon and stars */float l=length(p);d=abs(max(l-.24,-(length(p-vec2(.12,.07))-.21)));for(int j=0;j<3;j++){vec2 c=j==0?vec2(.10,.10):j==1?vec2(.28,-.12):vec2(.25,.29);vec2 q=p-c;float r=j==0?.075:.055;d=min(d,min(kSeg(q,vec2(0.,-r),vec2(0.,r)),min(kSeg(q,vec2(-r*.87,-r*.5),vec2(r*.87,r*.5)),kSeg(q,vec2(-r*.87,r*.5),vec2(r*.87,-r*.5)))));}}
  else if(k<8.){/* a boat */d=min(kSeg(p,vec2(-.30,-.12),vec2(.30,-.12)),kSeg(vec2(abs(p.x),p.y),vec2(.30,-.12),vec2(.17,-.27)));d=min(d,kSeg(p,vec2(-.17,-.27),vec2(.17,-.27)));d=min(d,kSeg(p,vec2(0.,-.12),vec2(0.,.34)));d=min(d,min(kSeg(p,vec2(.02,.32),vec2(.23,-.05)),kSeg(p,vec2(.23,-.05),vec2(.02,-.05))));d=min(d,min(kSeg(p,vec2(-.02,.24),vec2(-.17,-.05)),kSeg(p,vec2(-.17,-.05),vec2(-.02,-.05))));d=min(d,max(abs(p.y+.33-.022*sin(p.x*26.)),abs(p.x)-.40));}
  else{/* a long-necked dinosaur */d=abs(min(kEll(p-vec2(.03,-.10),vec2(.20,.13)),min(kSeg(p,vec2(-.12,-.05),vec2(-.24,.25))-.040,min(kSeg(p,vec2(-.24,.25),vec2(-.31,.25))-.045,min(kSeg(p,vec2(.18,-.11),vec2(.40,-.20))-.022,min(kSeg(p,vec2(-.07,-.18),vec2(-.07,-.33))-.032,kSeg(p,vec2(.12,-.18),vec2(.12,-.33))-.032))))));d=min(d,length(p-vec2(-.27,.265))-.009);for(int j=0;j<3;j++){float x=-.06+.09*float(j);d=min(d,min(kSeg(p,vec2(x,.02),vec2(x+.035,.085)),kSeg(p,vec2(x+.035,.085),vec2(x+.07,.02))));}}
  return d;}
/* the squares of the hopscotch: middle and half size of square i (0 to 9) */
vec3 att_hop(float i){float z=3.05;if(i<2.5)return vec3(0.,z-.33*i,.16);if(i<4.5)return vec3(i<3.5?-.165:.165,z-.99,.16);if(i<5.5)return vec3(0.,z-1.32,.16);if(i<7.5)return vec3(i<6.5?-.165:.165,z-1.65,.16);if(i<8.5)return vec3(0.,z-1.98,.16);return vec3(0.,z-2.33,.19);}`,
    wall: `
const float BW=.168;float b=floor(w.x/BW),fx=fract(w.x/BW),h=h1(vec2(b,1.)),rl=att_rail();vec4 x=N(w*.42);s.mask=0.;s.id=0.;
/* rough boards, each its own width of shadow, knots, and daylight in the cracks */
s.al=att_wood(w,h);float g_=N(vec2(w.x*2.1+h,w.y*.13+h*7.)).r-.5;s.n=normalize(vec3(g_*.7+(fx-.5)*.35,0.,1.));s.gloss=.12;
for(int k=0;k<2;k++){vec2 kn=vec2(fx-.3-.4*h1(vec2(b,4.+float(k))),(fract(w.y*.55+h1(vec2(b,9.+float(k))))-.5));kn=vec2(kn.x*BW,kn.y/.55);float kd=length(kn*vec2(1.,.55));if(kd<.06){s.al*=mix(.38,1.,smoothstep(.008,.030,kd))*(1.-.18*sin(kd*420.)*exp(-kd*40.));s.n=normalize(s.n+vec3(kn*8.*smoothstep(.04,.0,kd),0.));}}
float ck=min(fx,1.-fx)*BW,wd=.0022+.0040*pow(N(vec2(b*.13+step(.5,fx)*.13,w.y*.11)).b,3.);s.al*=mix(.30,1.,smoothstep(wd,wd+.010,ck));if(ck<wd){s.al=vec3(.012);s.mask=.30*step(.55,N(vec2(b*.31+step(.5,fx)*.31,w.y*.07)).a);s.id=.02;}
{vec2 nl=vec2((abs(fx-.5)-.32)*BW,mod(w.y+.1*h,.92)-.46);float l=length(nl);if(l<.0065){s.al=vec3(.055,.050,.055);s.n=normalize(vec3(nl*120.,1.));s.gloss=1.;}else s.al*=mix(.55,1.,smoothstep(.006,.022,l+abs(min(nl.y,0.))*.2));}
/* somebody drew all over it */
{vec2 g=(w-vec2(0.,rl+.34))/CELL;float row=floor(g.y);g.x+=mod(row,2.)*.5;vec2 ci=vec2(floor(g.x),row),c=vec2(ci.x+.5-mod(row,2.)*.5,row+.5)*CELL+vec2(0.,rl+.34);float r1=h1(ci+7.),r2=h1(ci+13.);c+=(vec2(r1,r2)-.5)*.09;
 if((w.y>rl+.30||w.y<rl-.05)&&kWin(c)>FRAME+.24&&c.y>.62&&(c.y>rl+.30||c.y<rl-.40)){float kind=mod(ci.x*4.+ci.y*7.+2.+floor(r1*2.)*3.,9.);kind=mod(kind+9.,9.);float S=.43+.10*r2;vec2 q=rot((r1-.5)*.34)*(w-c)/S;if(max(abs(q.x),abs(q.y))<.56){vec2 wb=(N(q*.9+r1).rg-.5)*.030;float d=att_kid(q+wb,kind)*S;float ch=N2(w*3.1).a*.6+N(vec2(w.x*7.,w.y*3.)).b*.6;float ln=smoothstep(.0062,.0018,abs(d)-.0015)*smoothstep(.34,.62,ch+.10);ln=max(ln,.16*smoothstep(.022,.0,abs(d))*ch);vec3 cc=r2<.45?vec3(.80,.78,.72):r2<.62?vec3(.80,.62,.25):r2<.80?vec3(.42,.62,.72):vec3(.80,.44,.44);s.al=mix(s.al,cc,ln);s.mask=max(s.mask*step(ln,.05),ln*.98);s.id=.10+.85*fract(kind/9.+r2*.09);s.n=normalize(mix(s.n,vec3(0,0,1),ln*.5));}}}
/* the roof comes down on both sides on heavy rafters */
{float ap=uP.y+1.62,sl=.80,q=(ap-w.y-abs(w.x)*sl)*.781;if(q<.0){s.al*=.30;s.mask=0.;}
 if(q>-.02&&q<.17){float u=(q-.075)/.095,al_=abs(w.x)*.781+(ap-w.y)*.62;s.al=att_wood(vec2(q*1.4+3.,al_*1.3),.8+.2*sign(w.x))*1.05;s.n=normalize(vec3(vec2(sign(w.x)*.62,.78)*-u*.9*step(.6,abs(u)),1.));s.mask=0.;s.id=0.;s.gloss=.25;s.al*=mix(1.,.5,smoothstep(.86,1.,abs(u)));}
 else if(q>=.17)s.al*=mix(.42,1.,smoothstep(.17,.30,q));}
/* the shelf, its brackets, and the little railway laid along it */
{float y=w.y-rl;if(y<0.&&y>-.030){s.al=att_wood(vec2(y*3.+7.,w.x),.9)*1.1;s.n=normalize(vec3(0.,y>-.006?.8:0.,1.));s.mask=0.;s.id=0.;s.gloss=.3;if(y>-.0045)s.al*=1.5;}
 else if(y<=-.030){float sh=smoothstep(-.17,-.03,y);s.al*=1.-.62*sh;float bx_=mod(w.x,.76)-.38,by=-y-.03;if(by<.10&&abs(bx_)<.017){s.al=att_wood(w.yx*2.,.5)*.8;s.n=normalize(vec3(bx_*40.,0.,1.));s.mask=0.;s.id=0.;}}
 else if(y<.014){float tie=abs(fract(w.x/.036)-.5);if(y<.0065){if(tie<.27)s.al=vec3(.16,.085,.045);else s.al*=.35;}else{s.al=vec3(.44,.42,.40);s.n=normalize(vec3(0.,.7,.7));s.gloss=1.5;}s.mask=0.;s.id=0.;}
 else if(y<.20)s.al*=mix(.66,1.,smoothstep(0.,.20,y));}
/* left against the wall: trunks, hat boxes, a teddy bear, a drum */
{const float cw=.56;float i=floor(w.x/cw),h_=h1(vec2(i,51.)),k=h1(vec2(i,57.)),xc=(i+.5+(k-.5)*.2)*cw,H_=0.,W=0.;float X=w.x-xc,y=w.y;
 if(h_<.34){W=.215;H_=.30;}else if(h_<.60){W=.13;H_=.235;}else if(h_<.80){W=.12;H_=.30;}else{W=.10;H_=.19;}
 if(y<H_+.25)s.al*=mix(.40,1.,smoothstep(-.02,.09,kBox(vec2(X-.015,y-H_*.5),vec2(W,H_*.5))));
 if(abs(X)<W&&y<H_){float u=X/W;vec4 t=N(w*1.7+h_*9.),t2=N2(w*2.2);s.mask=0.;s.id=0.;s.n=vec3(0,0,1);
  if(h_<.34){vec3 L=k<.5?vec3(.075,.125,.115):vec3(.215,.085,.045);s.al=L*(.7+.6*t.b);float sl_=abs(abs(X)-.115);bool lid=y>H_-.092;s.n=normalize(vec3((t2.rg-.5)*.3+vec2(0.,lid?(y-H_+.046)*8.:0.),1.));s.gloss=.4;if(sl_<.016){s.al=vec3(.33,.185,.085)*(.7+.5*t.b);if(abs(fract(y/.034)-.5)<.12&&sl_<.005)s.al=vec3(.85,.58,.22);}if(abs(y-H_+.092)<.005)s.al*=.25;vec2 lk=vec2(X,y-H_+.095);if(kBox(lk,vec2(.022,.026))<0.){s.al=vec3(.80,.53,.20)*(.8+.4*t.a);s.n=normalize(vec3(lk*22.,1.));s.gloss=1.5;if(length(lk+vec2(0.,.004))<.006)s.al=vec3(.02);}vec2 cr=vec2(W-abs(X),min(y,H_-y));if(max(cr.x,cr.y)<.040||min(cr.x,cr.y)<.008){s.al=vec3(.74,.48,.18)*(.7+.5*t.a);s.gloss=1.4;}
   /* luggage labels */vec2 lb=rot((k-.5)*.6)*(vec2(X,y)-vec2(-.055+.1*k,.085));if(kBox(lb,vec2(.040,.026))<0.){s.al=mix(vec3(.62,.54,.38),k<.3?vec3(.55,.15,.10):vec3(.10,.25,.38),step(abs(lb.y),.009))*(.75+.4*t.b);}}
  else if(h_<.60){float ly=y<.13?0.:1.;float yy=ly<.5?y/.13:(y-.13)/.105;float w2=ly<.5?1.:.86;u/=w2;if(abs(u)<1.){vec3 a=ly<.5?vec3(.46,.40,.30):vec3(.33,.12,.15),b2=ly<.5?vec3(.13,.20,.24):vec3(.62,.52,.38);float st=step(.5,fract(asin(clamp(u,-1.,1.))*4.));s.al=mix(a,b2,st*(yy<.70?1.:0.))*(.72+.45*t.b);if(yy>.72)s.al*=1.15;if(abs(yy-.71)<.03)s.al*=.35;s.n=normalize(vec3(u*.93,0.,sqrt(max(.06,1.-u*u))));s.gloss=.2;}else s.al*=.7;}
  else if(h_<.80){vec2 p=vec2(X,y);float D=9.;D=min(D,kEll(p-vec2(0.,.095),vec2(.066,.080)));float hd=length(p-vec2(.006,.205))-.054;D=min(D,hd);D=min(D,length(vec2(abs(p.x-.006)-.044,p.y-.250))-.020);D=min(D,kSeg(vec2(abs(p.x),p.y),vec2(.045,.135),vec2(.088,.075))-.022);D=min(D,kSeg(vec2(abs(p.x),p.y),vec2(.035,.035),vec2(.082,.026))-.027);if(D<0.){vec3 fr=vec3(.34,.20,.095)*(.65+.7*t2.a);float mz=kEll(p-vec2(.006,.190),vec2(.024,.019));if(mz<0.)fr=vec3(.50,.36,.21);if(length(vec2(abs(p.x-.006)-.020,p.y-.215))<.0052)fr=vec3(.01);if(length((p-vec2(.006,.199))*vec2(1.,1.5))<.0065)fr=vec3(.02);if(length(vec2(abs(p.x)-.090,p.y-.026))<.017)fr=vec3(.50,.36,.21);if(kSeg(vec2(abs(p.x-.006),p.y),vec2(.0,.152),vec2(.030,.150))<.011)fr=vec3(.42,.055,.050);if(abs(p.x-.002)<.0012&&p.y<.15&&p.y>.03)fr*=.5;s.al=fr*mix(.5,1.,smoothstep(0.,-.018,D));s.n=normalize(vec3((t2.ba-.5)*.7+vec2(p.x*9.,(p.y-.12)*3.),1.));s.gloss=0.;}}
  else{float yy=y/H_;s.al=yy<.13||yy>.87?vec3(.40,.055,.045):vec3(.055,.095,.215);s.al*=.75+.4*t.b;float zz=abs(fract(asin(clamp(u,-1.,1.))*2.2)-.5)*2.;if(yy>.13&&yy<.87&&abs((yy-.13)/.74-zz)<.055)s.al=vec3(.72,.64,.48);s.n=normalize(vec3(u*.93,0.,sqrt(max(.06,1.-u*u))));s.gloss=.7;if(yy>.97)s.al=vec3(.70,.64,.50);}
 }}`,
    frame: `float r=k*FRAME,t=kRun(p,w);bool sd=abs(w.x)>uHalf+FRAME+.01;vec2 o=sd?normalize(p*vec2(1.,-1.)+1e-4):kWinN(w);vec4 x=N(w*.6);
/* old white paint, crazed and flaking off pine */
vec3 pine=att_wood(vec2(r*2.+4.,t*.9),.9)*1.1,pt=vec3(.56,.53,.45)*(.78+.32*x.b);float fl=N(w*2.7).b*.45+N(w*.8+.3).b*.30+N(w*6.3).b*.25,m=smoothstep(.565,.585,fl+.08*k-.03);float cr=smoothstep(.02,.0,abs(N(w*5.1+3.).b-.5))*.4;s.al=mix(pt*(1.-cr),pine,m);float a=k<.45?(k/.45-.5)*2.:(k-.725)/.275;s.n=normalize(vec3(o*a*a*a*1.3+vec2((N(w*1.5+.004).b-N(w*1.5).b)*4.),1.));s.al*=mix(.45,1.,smoothstep(0.,.05,abs(k-.45)));s.gloss=mix(.45,.1,m);`,
    floor: `
const float FW=.225;float b=floor(w.x/FW),f=fract(w.x/FW);vec4 g_=N(vec2(w.x*1.5+h1(vec2(b,1.)),w.y*.15+h1(vec2(b,7.)))),x=N(w*.4);s.al=mix(vec3(.075,.046,.030),vec3(.255,.165,.100),g_.b)*(.70+.45*h1(vec2(b,2.)))*mix(.28,1.,smoothstep(.002,.012,(.5-abs(f-.5))*FW));s.gloss=.45;s.n=normalize(vec3((g_.r-.5)*.10,1.,(x.g-.5)*.03));
float jt=abs(mod(w.y+h1(vec2(b,5.))*1.7,1.7)-.85);if(jt<.004)s.al*=.35;if(length(vec2((abs(f-.5)-.36)*FW,abs(jt)-.03))<.006){s.al=vec3(.05);s.gloss=1.;}
/* hopscotch, in chalk, scuffed by shoes */
float D=9.,id=-1.;for(int k=0;k<10;k++){vec3 H_=att_hop(float(k));vec2 q=w-H_.xy;float e=k==9?max(length(q)-H_.z,-q.y-.02):kBox(q,vec2(H_.z));D=min(D,abs(e));if(e<0.){id=float(k);
   vec2 n=q/.075;float d=9.;if(k==0)d=min(kSeg(n,vec2(0.,1.),vec2(0.,-1.)),kSeg(n,vec2(0.,-1.),vec2(-.35,-.6)));
   else if(k<9){bool s0=!(k==3),s1=!(k==4||k==5),s2=!(k==1),s3=!(k==3||k==6),s4=(k==1||k==5||k==7),s5=!(k==1||k==2||k==6),s6=!(k==6);n.y=-n.y;if(s0)d=min(d,kSeg(n,vec2(-.5,1.),vec2(.5,1.)));if(s1)d=min(d,kSeg(n,vec2(.5,1.),vec2(.5,0.)));if(s2)d=min(d,kSeg(n,vec2(.5,0.),vec2(.45,-1.)));if(s3)d=min(d,kSeg(n,vec2(-.5,-1.),vec2(.45,-1.)));if(s4)d=min(d,kSeg(n,vec2(-.5,0.),vec2(-.5,-1.)));if(s5)d=min(d,kSeg(n,vec2(-.5,1.),vec2(-.5,0.)));if(s6)d=min(d,kSeg(n,vec2(-.5,0.),vec2(.5,0.)));}
   else{for(int j=0;j<3;j++){float a=float(j)*1.0472+.52;d=min(d,kSeg(n,vec2(cos(a),sin(a))*1.1,-vec2(cos(a),sin(a))*1.1));}}
   D=min(D,d*.075);}}
float ch=N2(w*2.7).a*.55+N(w*3.7).b*.65,wr=smoothstep(.30,.62,x.b+.22);float ln=smoothstep(.0105,.004,D)*smoothstep(.30,.60,ch+.12)*mix(.40,1.,wr);s.al=mix(s.al,vec3(.74,.72,.66),ln*.85);s.mask=ln;s.id=id<0.?0.:(id+.5)/10.;s.gloss*=1.-.7*ln;`,
    live: `if(onWall){
  /* the drawings are redrawn a few times a second, never the same line twice */
  float tk=floor(uTime*4.);{vec2 g=(w-vec2(0.,att_rail()+.34))/CELL;float row=floor(g.y);g.x+=mod(row,2.)*.5;vec2 ci=vec2(floor(g.x),row);float hp=0.;for(int k=0;k<5;k++)if(uNote[k].y>=0.&&uNote[k].y<1.2){float me=h1(ci+floor(uNote[k].x*7.));hp+=step(.66,me)*uNote[k].z*abs(sin(uNote[k].y*7.))*exp(-uNote[k].y*3.2);}
    float tc=0.;for(int i=0;i<uTugN;i++){vec2 e=(uTug[i].xy-vec2(0.,att_rail()+.34))/CELL;e.x+=mod(floor(e.y),2.)*.5;if(uTugA[i].z<.5&&floor(e)==ci)tc=max(tc,uTugA[i].x);}
    vec2 of=(N(w*.8+vec2(tk*.37,tk*.61)).rg-.5)*.012;of.y-=hp*.055+tc*.035*abs(sin(uTime*9.));Surf z=grab(q+vec3(of,0.),true);
    /* only the chalk moves: the boards under it stay where they are */
    if(z.id>.08){float r2=h1(ci+13.);vec3 cc=r2<.45?vec3(.80,.78,.72):r2<.62?vec3(.80,.62,.25):r2<.80?vec3(.42,.62,.72):vec3(.80,.44,.44);if(s.id>.08){float m=s.mask;vec3 bg=mix(clamp((s.al-cc*m)/max(1.-m,.3),0.,1.),vec3(.20,.125,.075),smoothstep(.35,.8,m));s.al=mix(bg,cc,z.mask);s.mask=z.mask;}else if(s.id<.01){s.al=mix(s.al,cc,smoothstep(.05,.5,z.mask)*z.mask);s.mask=z.mask;s.id=z.id;}}
    if(s.id>.08){float t=uArr<8.?smoothstep(.8+2.*fract(s.id*5.),2.4+2.*fract(s.id*5.),uArr+(w.x-floor(w.x/CELL)*CELL)):1.;add+=s.al*s.mask*(.05+.10*uDark+hp*1.6+tc*1.1+3.5*dot(wave,vec3(.4)));if(t<1.){s.al=mix(vec3(.10,.062,.040),s.al,t);add*=t;}}}
  /* daylight in the cracks */
  if(s.id>.005&&s.id<.06)add+=skyglow(w.y)*s.mask*1.6*(1.-uDark*.7);
  /* the train */
  float y=(w.y-att_rail()-.013)/1.4;
  if(y>-.004&&y<.30){float span=WIDE==1?11.:6.4,X=(mod(uTime*.26+3.4,span)-span*.32-w.x)/1.4,px=uPix*1.8;y+=.0012*sin(uTime*11.+w.x*7.);
    /* its shadow on the wall behind */
    if(X>-.03&&X<1.62&&y<.17)s.al*=.62;
    float car=floor((X+.005)/.200),u=car*.200+.0975-X;vec3 c=vec3(0),n_=vec3(0,0,1),em=vec3(0);float d=9.;
    if(X>-.05&&car>=0.&&car<8.){
      if(car<1.){/* engine, facing the way it goes: boiler, cab, funnel, dome, lamp */u=-u;float bo=kBox(vec2(u+.030,y-.068),vec2(.058,.026))-.004,cb=kBox(vec2(u-.050,y-.083),vec2(.030,.050))-.002,rf=kBox(vec2(u-.050,y-.137),vec2(.038,.004)),fn=max(abs(u+.064)-.010-.10*max(y-.118,0.),max(.09-y,y-.142)),dm=kEll(vec2(u+.018,y-.097),vec2(.014,.016)),ft=kBox(vec2(u,y-.036),vec2(.088,.008)),bf=length(vec2(u+.094,y-.040))-.008;d=min(min(min(bo,cb),min(rf,fn)),min(min(dm,ft),bf));c=vec3(.33,.045,.040);n_=normalize(vec3(0.,(y-.068)*22.,.8));if(cb<0.){n_=vec3(0,0,1);if(kBox(vec2(u-.050,y-.103),vec2(.015,.014))<0.){c=vec3(.05);em=vec3(1.,.58,.22)*(.22+.5*uDark);}}if(rf<0.||fn<0.||ft<0.)c=vec3(.035,.032,.036);if(dm<0.||bf<0.||abs(u+.075)<.004&&bo<0.||abs(u)<.003&&bo<0.)c=vec3(.85,.57,.20);
        float lp=length(vec2(u+.096,y-.074))-.010;if(lp<px){d=min(d,lp);if(lp<0.){c=vec3(.9,.7,.35);em=vec3(1.4,.95,.45)*(.5+uDark);}}}
      else{/* carriages in the window's own colours; a note lights whoever is riding in it */vec3 P=uPal[int(mod(car,6.))];P*=P;P=mix(P,vec3(dot(P,vec3(.4))),.25);float bd=kBox(vec2(u,y-.074),vec2(.084,.040))-.003,rf=max(kEll(vec2(u,y-.114),vec2(.092,.016)),.112-y),ft=kBox(vec2(u,y-.032),vec2(.086,.005)),lk=kBox(vec2(u-.094,y-.036),vec2(.010,.002));d=min(min(bd,rf),min(ft,lk));c=P*.62+.02;if(rf<0.)c=vec3(.42,.38,.30),n_=normalize(vec3(0.,.6,.8));if(ft<0.||lk<0.)c=vec3(.035);if(abs(y-.060)<.0022&&bd<0.)c=vec3(.80,.55,.20);
        float wx=(fract((u+.075)/.050)-.5)*.050,wi=kBox(vec2(wx,y-.086),vec2(.016,.014));if(wi<0.&&abs(u)<.075){c=vec3(.03);float nt=0.;for(int k=0;k<6;k++)if(uNote[k].y>=0.&&floor(uNote[k].x*6.99)+1.==car)nt+=uNote[k].z*exp(-uNote[k].y*1.3);em=vec3(1.,.62,.26)*(.10+.42*uDark+nt*1.6);if(abs(wx)<.0016)em*=.2;}}
      /* wheels, with a spoke to see them turn */
      float nw=car<1.?3.:2.,wr=car<1.?.021:.016;for(float j=0.;j<3.;j++){if(j>=nw)break;float wx=car<1.?-.058+j*.050:-.050+j*.100;vec2 v=vec2(u-wx,y-wr);float l=length(v)-wr;if(l<px){d=min(d,l);if(l<0.){vec2 e=rot(uTime*.186/wr)*v;c=min(abs(e.x),abs(e.y))<.0022||l>-.004?vec3(.60,.42,.17):vec3(.045);if(l<-wr+.004)c=vec3(.8,.5,.2);em=vec3(0);n_=vec3(0,0,1);}}}
      float a=smoothstep(px*.5,-px*.5,d);s.al=mix(s.al,c,a);s.n=normalize(mix(s.n,n_,a));add=mix(add,em,a);s.gloss=mix(s.gloss,1.1,a);}
    /* chalk smoke */
    for(int k=0;k<4;k++){float t=fract(uTime*.55+float(k)*.25),r=.012+.030*t;vec2 v=vec2(X-.034-.22*t,y-.155-.10*t-.02*sin(t*5.+float(k)));float l=abs(length(v+(N(w*1.4+tk*.31).rg-.5)*.012)-r);float a=smoothstep(.0026+px*.5,.0,l)*smoothstep(1.,.5,t)*smoothstep(0.,.1,t)*.7;s.al=mix(s.al,vec3(.74,.72,.66),a);add+=a*vec3(.05);}}
}else if(s.id>.01||s.mask>.05){
  /* each note hops to its square */
  float g=0.,me=floor(s.id*10.);for(int k=0;k<6;k++)if(uNote[k].y>=0.)g+=step(abs(floor(uNote[k].x*9.99)-me),.5)*uNote[k].z*exp(-uNote[k].y*1.5);for(int i=0;i<uTugN;i++)if(uTugA[i].z>.5&&length(uTug[i].xy-att_hop(me).xy)<.02)g+=uTugA[i].x;
  add+=s.al*g*(.10+1.7*s.mask)*vec3(1.,.86,.62)+s.mask*s.al*(wave*3.+.05);}`,
    play: 'wall floor',
    things(x, y, onWall) {
      if (!onWall) { for (let i = 0; i < 10; i++) { const z = 3.05, H = i < 3 ? [0, z - .33 * i] : i < 5 ? [i < 4 ? -.165 : .165, z - .99] : i < 6 ? [0, z - 1.32] : i < 8 ? [i < 7 ? -.165 : .165, z - 1.65] : i < 9 ? [0, z - 1.98] : [0, z - 2.33]; if (Math.max(Math.abs(x - H[0]), Math.abs(y - H[1])) < .17) return { id: 'h' + i, x: H[0], y: H[1], w: .01, h: .01, note: .1 + i * .085, mode: 'sway', sound: 'wood', stay: .7 }; } return null; }
      const C = .60, rl = glassAt().top + .12 + .050, gy = (y - rl - .34) / C, row = Math.floor(gy), gx = x / C + (((row % 2) + 2) % 2) * .5, i = Math.floor(gx); if (y > rl - .02 && y < rl + .2) return { id: 't' + Math.round(x / .2), x, y, w: .01, h: .01, note: .35 + .5 * hash2(Math.round(x / .2), 3), mode: 'sway', sound: 'wood', stay: .5 }; if (y < .5) return { id: 'b' + Math.floor(x / .28), x, y, w: .01, h: .01, note: .5 * hash2(Math.floor(x / .28), 9), mode: 'sway', sound: 'wood', stay: .5 };
      return { id: `${i},${row}`, x, y, w: .01, h: .01, note: .15 + .75 * hash2(i, row), mode: 'sway', sound: 'paper', stay: 1.1 }; } },
  open: { name: 'Open air', open: true, lamps: [['lantern', 5, { sky: true }]] },
};
