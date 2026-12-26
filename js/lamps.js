/* Light sources. Each one describes how it looks (draw), where a set of them stands (place), how it makes its entrance (enter), and what it sounds like.
   Distances are metres; the wall is z = 0 and z grows towards the viewer; y = 0 is the floor.
   Every kind arrives by a small impossible event of its own, and takes light in a way that only it could. */
const LAMP_LIB = `
/* kin: the light its lit neighbours lend a lamp. rimL: what falls from the window behind and catches the edges */
vec3 kin=vec3(0),rimL=vec3(0);
float cv(float d,float px){return clamp(.5-d/(px*1.5),0.,1.);}
float sbox(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float sseg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;p-=a;return length(p-d*clamp(dot(p,d)/max(dot(d,d),1e-7),0.,1.));}
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
/* how far from the edge of a circle that lies flat: K is how much we look down on it */
float ell(vec2 e,float r,float K){vec2 q=vec2(e.x,e.y/K);float l=length(q);return (l-r)*l/max(length(vec2(q.x,q.y/K)),1e-5);}
/* overshoots, comes back, settles */
float pop(float t){return t<=0.?0.:t>=1.?1.:1.-exp(-5.*t)*cos(t*11.)*(1.-t);}
float arc01(float x){return sqrt(max(0.,1.-x*x));}
/* anything turned on a lathe, seen from the front: u runs -1 to 1 across it, up is how much the surface faces the ceiling */
vec3 turned(vec3 al,float u,float up,float gloss,vec3 body){float z=arc01(u);return al*((body+kin)*(.30+.80*z+.45*up)+rimL*(.10+1.2*pow(abs(u),4.)+.5*max(up,0.)))+gloss*(body+kin+rimL*.5)*(pow(max(0.,1.-abs(u+.38)*3.4),2.)*1.1+.35*pow(max(0.,1.-abs(u-.72)*7.),2.));}
/* polished metal is mostly what it reflects: dark, a hard band of light, dark again */
vec3 metal(vec3 al,float u,float up,float on,vec3 G,vec3 body){float a=smoothstep(.34,.0,abs(u+.40)),b=smoothstep(.16,.0,abs(u-.60)),k=pow(abs(u),7.);vec3 E=(body+kin)*1.5+rimL*.8;return al*(E*(.16+.95*a+.45*b+.85*max(up,0.)+.5*k)+rimL*(.9*k+.6*max(up,0.))+min(on,1.7)*G*(.03+.42*a*a+.16*b+.18*max(up,0.)));}
/* a flame: blue at the root, dark round the wick, white at the heart, amber skin. H: its height */
void flame(vec2 e,float H,float on,float z,float r,float px,float soft,inout vec3 c){
  if(on<.07){c+=vec3(1.6,.25,.04)*on*9.*cv(length(e)-H*.05,px);return;}
  float L=H*smoothstep(.0,.5,on)*(.92+.10*sin(uTime*7.+r*30.))*(1.+.60*z),y=e.y/L;if(y<-.08||y>1.1)return;
  float sw=(.10*sin(uTime*2.1+r*40.)+.05*sin(uTime*5.3+r*17.)+.22*z*sin(uTime*13.+r*9.))*y*y,x=abs(e.x/L-sw),yy=clamp(y,.0,1.),fw=.40*pow(yy+.012,.52)*pow(1.-yy,.80);
  float m=cv((x-fw)*L,px*(1.+soft*3.));if(m<=0.)return;float in_=smoothstep(1.,.25,x/max(fw,.001)+.35*yy);
  vec3 f=mix(vec3(2.5,.78,.10),vec3(4.6,3.0,1.25),in_);f=mix(f,vec3(1.3,.50,.16),smoothstep(.20,.05,abs(yy-.13))*smoothstep(.09,.02,x)*.75);f=mix(f,vec3(.10,.22,.70),smoothstep(.10,.0,yy)*.8);c=mix(c,f*min(on,1.6),m*.97);}
/* a short plain candle: e from the middle of its top, len long */
void stub(vec2 e,float w,float len,float on,vec3 G,float z,float r,vec3 body,float px,float soft,inout vec3 c){
  float K=.24,u=e.x/w,b=cv(max(abs(e.x)-w,max(e.y,-e.y-len-K*w*arc01(u))),px);if(b>0.){float run=9.;for(int j=0;j<2;j++){float a=fract(r*7.3+float(j)*.447)*1.7-.85;run=min(run,sseg(e,vec2(a*w,-w*.1),vec2(a*w,-len*(.3+.5*fract(r*3.+float(j)*.61))))-w*.17);}float lm=smoothstep(w*.08,-w*.08,run);
    c=mix(c,turned(vec3(.93,.83,.66),clamp(u,-1.,1.),.1+.2*lm,.1+.3*lm,body)+min(on,1.7)*mix(1.,.72,lm)*(vec3(1.05,.52,.15)*exp(e.y/(w*1.1))*(.45+.55*arc01(u))+vec3(.34,.125,.03)*(.3+.7*arc01(u))),b);}
  float tp=ell(e,w,K),mt=cv(tp,px);if(mt>0.)c=mix(c,mix(vec3(.95,.86,.70)*((body+kin)*1.35+rimL*.9)+min(on,1.7)*vec3(1.2,.62,.2),vec3(.70,.55,.34)*(body+kin)+min(on,1.7)*mix(vec3(1.5,.70,.20),vec3(2.4,1.35,.5),exp(-abs(u)*2.4)),smoothstep(-w*.04,-w*.12,tp)),mt);
  c=mix(c,vec3(.018,.014,.012),cv(sseg(e,vec2(0.),vec2(w*.10,w*.45))-max(w*.05,px*.4),px)*(1.-soft));flame(e-vec2(w*.05,w*.24),w*3.1,on,z,r,px,soft,c);}
`;
/* the start of every kind's strings: gathers light from the neighbours, and sets each lamp down with a shadow of its own. r: how wide a foot it has */
const FOOT = (r, more = '') => `kin=vec3(0);for(int i=0;i<uN;i++)kin+=uCC[i]*min(uC[i].w,1.3);kin*=.15/float(max(uN,1));rimL=mean()*(mix(uHor,uZen,.4)*2.2+uSunC*.14);
  if(soft<.5&&rd.y<0.){vec3 g=ro+rd*far;if(g.y<.01){float k=1.;for(int i=0;i<uN;i++){vec2 d=(g.xz-uC[i].xz)/(uCS[i].x*${r.toFixed(2)});k*=1.-.66*exp(-dot(d,d))*uCS[i].y*smoothstep(1.1,.35,uC[i].y);}c*=k;}}
  ${more}`;
const WARM = [1, .47, .15];
const mixN = (a, b, t) => a + (b - a) * t, ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, part = (e, a, b) => ease((e - a) / (b - a));
/* past its mark, back, and still */
const spring = (t, bounce = 1) => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-5.2 * t) * Math.cos(t * 10.5 * bounce) * (1 - t);
/* one of the window's own colours, made bright enough to be a light */
const glassTint = (k, white = .10) => { const p = typeof Render !== 'undefined' && Render.pal, a = [0, 1, 2].map(i => p ? p[(k % 6) * 3 + i] ** 2 : .7), m = Math.max(...a, .02), g = (a[0] + a[1] + a[2]) / 3 / m; return a.map(v => Math.pow(v / m, g > .75 ? 1 : 1.25) * (1 - white) + white); };

/* the highest point in the picture at depth z, for things that hang; and half the width of the window. Remembered per window, so that looking closer moves nothing */
const topSeen = {}; const skyline = z => { const r = typeof Render !== 'undefined' && Render.ref; if (!r) return topSeen.y || 3.7; const k = [r.key.split(',')[0].split(':')[1], Render.F.w, Render.F.h, Render.g.A].join(); if (topSeen.k !== k && topSeen.r !== r) Object.assign(topSeen, { k, r, D: r.cam[2], a: r.cam[1], b: r.shift[1] + 1 / (r.focal[1] * (r.pad ? r.pad[1] : 1.18)) }); return topSeen.y = topSeen.a + topSeen.b * (topSeen.D - z); };
/* for kinds that move as one: the average of everybody's entrance, so a wheel stays a wheel */
const troupe = {}; const together = (kind, k, n, e) => { const T = troupe[kind] ??= []; T.length = n; T[k] = e; let a = 0; for (let i = 0; i < n; i++) a += T[i] ?? 0; return a / n; };
/* clear wall above the glass, in metres. Tall windows on a phone leave next to none, and then hanging lamps must live somewhere else */
const headroom = () => { const a = typeof Render !== 'undefined' && Render.g ? Render.g.A : 1; return skyline(0) - .46 - Math.min(2.4, 2.9 / a); };
const winHalf = () => { const a = typeof Render !== 'undefined' && Render.g ? Render.g.A : 1; return a * Math.min(2.4, 2.9 / a) / 2; };

/* CANDLE: a pillar of wax that has burned and run. It arrives backwards: a cooled pool on the floor draws itself together, the runs climb, and a whole candle stands up out of it */
const PILLAR = `
  float K=.27,rb=w*2.1,by=h.y-K*rb,tall=max(P.y-K*rb,.001),g=s.y,u=e.x/w,cu=arc01(u);
  float pud=w*(1.35+.30*s.w)+w*1.75*smoothstep(0.,.18,g)*(1.-smoothstep(.25,.95,g)),wob=1.+.10*sin(atan(by*3.7,e.x)*3.+s.w*30.)+.05*sin(atan(by*3.7,e.x)*7.+s.w*11.);
  if(soft<.5){float d=ell(vec2(e.x,by),pud*wob,.19);float m=cv(d,px)*smoothstep(0.,.1,g);if(m>0.){float ed=smoothstep(-w*.14,0.,d);vec3 wx=vec3(.90,.80,.62)*((body+kin)*(.75+.5*ed*step(0.,by))+rimL*(.25+.8*ed*step(0.,by)))+min(on,1.4)*vec3(.55,.22,.06)*.35;c=mix(c,wx*mix(1.,.45,smoothstep(w*1.35,w*.9,abs(e.x))*step(by,w*.3)),m);}}
  float bulge=w*(1.-g)*.55*exp(-by/(w*.9)),r=w+bulge+w*.05*sin(by*31.+s.w*20.);
  float d=max(abs(e.x)-r,max(-by-K*r*arc01(e.x/r),e.y-K*r*arc01(e.x/r)));float lump=0.,run=9.;
  for(int j=0;j<4;j++){float q=float(j),a=fract(s.w*7.3+q*.377)*2.-1.,xx=a*w*1.02,rw=w*(.15+.09*fract(s.w*5.+q*.61)),ln=tall*(.22+.62*fract(s.w*3.1+q*.73))*(1.+(1.-g)*2.);vec2 v=vec2(e.x-xx,e.y);float k=sseg(v,vec2(0.,-rw),vec2(0.,-ln))-rw*(.72+.5*smoothstep(-ln+rw*3.,-ln,v.y));if(by<0.)k=9.;run=min(run,k);}
  d=smn(d,max(run,e.y-K*w*.5),w*.12);float m=cv(d,px);
  if(m>0.){lump=smoothstep(w*.10,-w*.06,run);float edge=smoothstep(.0,-w*.13,run)*lump;
    vec3 al=vec3(.93,.83,.66)*(.93+.12*N(vec2(e.x*2.+s.w,by*1.3)).b);vec3 wx=turned(al,clamp(u*.96,-1.,1.),.12+.30*lump*(1.-edge),.10+.25*lump,body)*mix(1.,.80,lump*edge*step(0.,u));float dr=mix(1.,.62+.55*(1.-edge),lump)*mix(1.,.72,smoothstep(w*.10,.0,run)*(1.-lump));
    wx+=min(on,1.7)*dr*(vec3(1.05,.52,.15)*exp(e.y/(w*1.3))*(.45+.55*cu)+vec3(.40,.145,.035)*exp(e.y/(w*4.))*(.35+.65*cu)+vec3(.05,.02,.006));c=mix(c,wx,m);}
  float tp=ell(e,w,K),mt=cv(tp,px);if(mt>0.&&soft<.5){float in_=smoothstep(-w*.04,-w*.11,tp);vec3 lip=vec3(.95,.86,.70)*((body+kin)*1.35+rimL*.9)+min(on,1.7)*vec3(1.2,.55,.17);vec3 pool=vec3(.70,.55,.34)*(body+kin+rimL*.4)+min(on,1.7)*mix(vec3(1.5,.70,.20),vec3(2.4,1.35,.5),exp(-abs(u)*2.4));c=mix(c,mix(lip,pool,in_),mt*smoothstep(.2,.6,g));}
  float wk=smoothstep(.55,.9,g);c=mix(c,vec3(.018,.014,.012),cv(sseg(e,vec2(0.),vec2(w*.10,w*.42)*wk)-max(w*.045,px*.4),px)*wk*(1.-soft));
  flame(e-vec2(w*.05,w*.24),w*2.5,on,s.z,s.w,px,soft,c);`;
const pillarIn = (p, e) => { const g = part(e, .16, 1); p.y = mixN(p.w * .6, p.y, g * g * .25 + spring(g, .55) * .75); };

const LAMP_ART = {
  candle: { n: 7, sound: 'candle', smoke: true, rise: 2.3, light: [.26, 0, 1.4], halo: [.0010, .0040], reach: [3.6, 3.6, 99], common: LAMP_LIB, links: FOOT(2.6), draw: PILLAR, colour: () => WARM,
    place(k, n, c) { const a = Math.abs(c.u) * 2; return c.o.row ? { x: c.u * 2 * c.hw * .97 + (c.r - .5) * .03, y: .20 + .26 * a + .04 * c.s, z: .34, w: .044 + .012 * c.s } : { x: Math.sign(c.u || 1) * Math.pow(a, .86) * c.hw * .93 + (c.r - .5) * .09, y: .15 + .17 * a + .16 * c.s, z: k % 2 ? .50 + .2 * c.r : .30, w: .054 + .030 * c.r }; }, enter: pillarIn },

  /* VOTIVE: cups blown from the window's own glass, on iron prickets. Each begins as a molten gather, swells with a breath, opens at the lip, and cools from orange into its colour */
  votive: { n: 7, sound: 'candle', smoke: true, rise: 3.0, light: [.19, 0, .2], halo: [.0011, .0060], reach: [3.2, 3.4, 99], common: LAMP_LIB, links: FOOT(1.5), colour: k => glassTint(k * 5 + (k >> 1)),
    draw: `
  float K=.25,g=s.y,hot=1.-smoothstep(.55,.95,g),blow=smoothstep(.12,.62,g),op=smoothstep(.62,.95,g),up=h.y;vec3 iron=vec3(.085,.075,.075);
  /* the iron: three feet, a twisted stem, a ring to sit in */
  if(soft<.5||h.y<P.y){float st=P.y-w*1.12,tw=.5+.5*sin(h.y*170.+e.x*160.);float d=max(abs(e.x)-w*.13,max(-up+.03,h.y-st));
    d=min(d,sseg(vec2(abs(e.x),h.y),vec2(0.,.075),vec2(w*.95,.012))-w*.10);d=min(d,length(vec2(e.x,h.y-st*.55))-w*.24);d=min(d,length(vec2(abs(e.x)-w*.95,h.y-.014))-w*.15);
    vec2 q=vec2(e.x,h.y-st-w*.03);d=min(d,max(length(vec2(q.x,q.y/K))-w*.82,-q.y*3.-w*.32));d=max(d,-h.y);float m=cv(d,px);if(m>0.)c=mix(c,turned(iron*(.7+.7*tw),clamp(e.x/(w*.16),-1.,1.)*step(h.y,st-.004),.3,.10,body+kin)+min(on,1.5)*G*.05*exp((h.y-P.y)/(w*1.2)),m);}
  /* the glass */
  float sz=mix(.34,1.,blow)*(1.+.05*sin(uTime*9.+s.w*20.)*hot*blow),yb=-1.12*w,H=1.95*w*mix(.62*sz/.62,1.,blow)*mix(.8,1.,sz),t=(e.y-yb)/H,tt=clamp(t,0.,1.);
  float rr=sz*w*mix(sqrt(max(0.,1.-pow(2.*tt-1.,2.))),pow(max(0.,1.-pow(1.-min(tt/.62,1.),2.4)),.5)*(1.-.13*sin(clamp((tt-.5)/.5,0.,1.)*3.6)),op);
  float d=max(abs(e.x)-rr,max(yb-e.y,e.y-yb-H)),m=cv(d,px);
  if(m>0.){float u=clamp(e.x/max(rr,1e-4),-1.,1.),z=arc01(u);vec2 q=vec2(asin(u)*2.9,t*4.6);q=vec2(q.x+q.y,q.x-q.y)*.5;vec2 f=fract(q)-.5;float hob=(1.-smoothstep(.0,.62,length(f)))*op*smoothstep(.02,.2,tt)*smoothstep(.98,.72,tt),gr=dot(f,vec2(-.5,.6))*op;
    vec3 T=pow(G,vec3(1.+1.6*(1.-z)));vec3 gl=c*T*.55+T*(rimL*(.5+1.5*tt)+(body+kin)*1.1)*(.45+.55*hob+.5*max(gr,0.));
    float fl=min(on,1.8)*exp(-dot(e/w-vec2(0.,-.15),e/w-vec2(0.,-.15))*.85);gl+=min(on,1.8)*T*(.42+.55*hob)+fl*mix(G,vec3(1.,.72,.35),.42)*(1.15+.9*hob)*z;
    float lq=yb+H*.42;gl*=mix(1.,.82,smoothstep(px,-px,abs(e.y-lq)-w*.02)*op);
    vec3 mol=mix(vec3(1.9,.20,.015),vec3(2.7,.82,.07),z*(1.-blow*.5))*(.75+.25*N(vec2(u*.2+s.w,tt*.3-uTime*.05)).b);gl=mix(gl,mol*mix(.35,1.,hot),hot);
    gl+=(body*1.6+kin*.8+rimL+min(on,1.)*G*.22)*(pow(max(0.,1.-abs(u+.52)*6.),2.)*.9+pow(max(0.,1.-abs(u-.66)*9.),2.)*.5)*smoothstep(.05,.3,tt);c=mix(c,gl,m);}
  /* the open lip, and the flame that lives in it */
  if(op>.02){float wd=sz*w*1.0*op;vec2 q=vec2(e.x,(e.y-yb-H)/K);float rg=ell(vec2(e.x,e.y-yb-H),wd,K);float in_=cv(rg,px);if(in_>0.){c=mix(c,c*.72+G*(min(on,1.5)*.55+.4*dot(body,vec3(.33))),in_*op*.85*step(0.,q.y+wd));}
    float lip=cv(abs(rg)-max(w*.045,px*.55),px);c=mix(c,(G*.6+.4)*(body*2.4+kin*1.6+rimL*2.+min(on,1.6)*.95+hot*vec3(1.4,.4,.08)),lip*op);}
  flame(e-vec2(0.,-w*.36),w*1.55,on*op,s.z,s.w,px,soft,c);`,
    place(k, n, c) { const a = Math.abs(c.u) * 2; return { x: Math.sign(c.u || 1) * Math.pow(a, .9) * c.hw * .92 + (c.r - .5) * .05, y: [.17, .27, .21, .33, .19, .30][(k * 2 + (n > 8 ? 1 : 0)) % 6] + .06 * a, z: k % 2 ? .46 : .30, w: .082 }; },
    enter(p, e) { p.y = mixN(p.w * 1.3, p.y, spring(part(e, 0, .62), .5)); } },

  /* RAFT: a stub of candle in a turned brass saucer. A glimmer far down, growing; then it breaches, streaming water, falls back and rides its own rings */
  raft: { n: 7, sound: 'candle', smoke: true, afloat: true, rise: 2.4, light: [.26, 0, 1.4], halo: [.0010, .0040], reach: [4.4, 5, 5], common: LAMP_LIB,
    links: FOOT(2.6, `if(soft<.5&&rd.y<0.){vec3 g=ro+rd*far;if(g.y<.01)for(int i=0;i<uN;i++){float dp=-uC[i].y;if(dp<.0)continue;vec2 d=g.xz-uC[i].xz;d+=(N(g.xz*.9+uTime*.05).rg-.5)*.35*dp;float s2=.0016+dp*dp*.10,l=dot(d,d*vec2(1.,.55));c+=uCC[i]*(.10+.75*uCS[i].y)*(exp(-l/s2)*.9+exp(-l/(s2*7.))*.18)*smoothstep(.55,.2,dp);}}`),
    colour: () => WARM, draw: `
  float K=.26,wet=smoothstep(.42,.56,s.y)*(1.-smoothstep(.80,1.,s.y)),u=e.x/w,yw=h.y;vec3 br=vec3(.80,.50,.19);
  float sy=e.y+w*1.05,R=w*1.95,d=ell(vec2(e.x,sy),R,K);
  {float bw=R*(.62+.38*smoothstep(-w*.75,-w*.05,sy)),b=max(abs(e.x)-bw,max(sy,-sy-w*.62-K*bw*.6*arc01(e.x/bw))),m=cv(b,px)*step(0.,yw);if(m>0.)c=mix(c,metal(br*(.8+.4*smoothstep(-w*.2,-w*.12,sy)),clamp(e.x/bw,-1.,1.),-.1,on*.4,G,body),m);}
  float m=cv(d,px)*step(0.,yw);if(m>0.){float rim=smoothstep(-w*.20,-w*.02,d);vec3 a=br*((body+kin)*(.55+1.1*rim*step(0.,sy)+.4*rim)+rimL*(.4+1.2*rim))+min(on,1.6)*br*vec3(1.,.8,.6)*(.55*exp(-length(vec2(e.x,sy/K))/(w*1.3))+.35*rim*step(0.,sy)+.05);c=mix(c,a,m);}
  float tp=ell(e,w,K),bd=max(abs(e.x)-w,max(e.y,-e.y-w*1.05-K*w*arc01(u)));float b=cv(bd,px)*step(0.,yw);
  if(b>0.){float run=9.;for(int j=0;j<3;j++){float a=fract(s.w*7.3+float(j)*.377)*1.8-.9;run=min(run,sseg(e,vec2(a*w,-w*.1),vec2(a*w,-w*(.35+.5*fract(s.w*3.+float(j)*.61))))-w*.13);}float lm=smoothstep(w*.06,-w*.06,run);
    vec3 wx=turned(vec3(.93,.83,.66),clamp(u,-1.,1.),.1+.2*lm,.1+.3*lm,body)+min(on,1.7)*mix(1.,.72,lm)*(vec3(1.05,.52,.15)*exp(e.y/(w*.9))*(.45+.55*arc01(u))+vec3(.36,.13,.032)*(.3+.7*arc01(u)));c=mix(c,wx,b);}
  float mt=cv(tp,px)*step(0.,yw);if(mt>0.){float in_=smoothstep(-w*.04,-w*.11,tp);c=mix(c,mix(vec3(.95,.86,.70)*((body+kin)*1.35+rimL*.9)+min(on,1.7)*vec3(1.2,.62,.2),vec3(.70,.55,.34)*(body+kin)+min(on,1.7)*mix(vec3(1.5,.70,.20),vec3(2.4,1.35,.5),exp(-abs(u)*2.4)),in_),mt);}
  /* water sheeting off the saucer as it comes up */
  if(wet>0.&&yw>0.){for(int j=0;j<9;j++){float q=float(j)+.5,x=(q/4.5-1.)*R*1.02,fl=fract(s.y*5.5+h1(vec2(q,s.w*50.))),y=-w*1.1-K*R*arc01(x/R)*.9-fl*fl*w*3.2;vec2 v=vec2(e.x-x*(1.+fl*.25),e.y-y);float dr=length(v*vec2(1.,.38))-w*.085*(1.-fl*.4);c=mix(c,c*.45+rimL*2.4+(body+kin)*2.2+min(on,1.)*G*.5+vec3(.02,.03,.035),cv(dr,px)*wet*.9);}}
  c=mix(c,vec3(.018,.014,.012),cv(sseg(e,vec2(0.),vec2(w*.10,w*.40))-max(w*.045,px*.4),px)*step(0.,yw)*(1.-soft));
  if(yw>0.)flame(e-vec2(w*.05,w*.22),w*2.7,on,s.z,s.w,px,soft,c);`,
    place(k, n, c) { const q = ((k * .618 + c.s * .06) % 1) - .5; return { x: q * 1.78 * c.hw + .05 * Math.sin(c.t * .13 + k), y: .078 + .007 * Math.sin(c.t * .9 + k * 2), z: .42 + 2.0 * (k + .3 + .4 * c.r) / n + .05 * Math.cos(c.t * .11 + k * 2), w: .056 }; },
    enter(p, e) { p.y += e < .45 ? -.60 + .52 * ease(e / .45) : -.08 * (1 - ease((e - .45) / .07)) + .17 * Math.exp(-(e - .45) * 4.6) * Math.sin(Math.min(1, (e - .45) / .09) * 1.5708) * Math.cos((e - .45) * 17) * (1 - ease((e - .8) / .2)); } },

  /* LANTERN: bamboo hoops and paper. It falls folded, flat as a plate, rocking like a leaf; touches down; and springs open like a concertina */
  lantern: { n: 5, sound: 'paper', rise: 2.5, light: [.17, 0, 0], halo: [.0020, .016], reach: [1.35, 2.5, 99], common: LAMP_LIB, links: FOOT(1.15), colour: k => [[1.1, .60, .24], [1.15, .50, .20], [1.1, .70, .34]][k % 3],
    draw: `
  float op=smoothstep(.40,.80,s.y)+.10*sin(s.y*26.)*smoothstep(.45,.6,s.y)*(1.-smoothstep(.75,1.,s.y)),Hh=w*mix(.10,1.26,op)*(1.+.04*s.z),tilt=(1.-op)*.32*sin(s.y*22.+s.w*6.);e.y+=e.x*tilt;
  float yb=-w*1.30,cy=yb+Hh+w*.05,y=(e.y-cy)/Hh,ry=clamp(y,-1.,1.),r=w*(.50+.50*pow(max(0.,1.-pow(abs(ry),2.4)),.55)),u=e.x/r,z=arc01(u);
  float d=max(abs(e.x)-r,abs(e.y-cy)-Hh+.18*w*(1.-z)*.5),m=cv(d,px);
  if(m>0.){float yy=ry*5.5-(1.-z)*.55*(ry+.15),rb=abs(fract(yy)-.5),puff=1.-pow(abs(fract(yy+.5)-.5)*2.,2.);
    vec3 pa=turned(vec3(.86,.78,.62),u,.25*(fract(yy+.5)-.5),.0,body);vec2 fl=vec2(e.x,e.y-yb-w*.42)/w;float hot=exp(-dot(fl,fl)*1.9);
    float lit_=(.30+.42*z)*(.72+.38*puff)*(.86+.24*N(vec2(u*.35+s.w,ry*.4)).b);pa+=min(on,1.9)*G*(lit_*1.25+hot*1.25*z);
    /* brushwork: three strokes and a seal */
    vec2 b=vec2(asin(clamp(u,-1.,1.))*.62+(s.w-.5)*.5,ry);float bw=9.;for(int j=0;j<3;j++){float q=float(j);vec2 a0=vec2(-.16+.13*q,.50-.20*q),a1=a0+vec2(.30-.10*q,-.42+.05*q);float tq=clamp(dot(b-a0,a1-a0)/dot(a1-a0,a1-a0),0.,1.);bw=min(bw,length(b-mix(a0,a1,tq)-vec2(0.,.05*sin(tq*3.1)))-.050*sin(tq*2.6+.35));}
    pa*=mix(1.,.20,smoothstep(.02,-.02,bw)*op);float sl=max(abs(b.x-.26),abs(b.y+.46))-.055;pa=mix(pa,vec3(.55,.05,.03)*(dot(body+kin,vec3(.5))+min(on,1.5)*.9),smoothstep(.015,-.015,sl)*op);
    pa*=mix(.42,1.,smoothstep(.0,.13,rb));c=mix(c,pa,m);}
  /* lacquered hoops, a brass pin, a wire handle, and three small feet */
  for(int j=0;j<2;j++){float sg=float(j)*2.-1.;vec2 v=vec2(e.x,e.y-cy-sg*Hh);float hb=sbox(v+vec2(0.,-.02*w*sg),vec2(w*.53,w*.085),w*.03),hm=cv(hb,px);vec3 lq=turned(vec3(.055,.030,.026),clamp(e.x/(w*.53),-1.,1.),.4*sg,.22,body)+min(on,1.6)*G*.10;lq=mix(lq,vec3(.85,.55,.20)*((body+kin)*1.5+rimL+min(on,1.6)*.22),smoothstep(px,-px,abs(v.y-.02*w*sg)-w*.018));c=mix(c,lq,hm);}
  {float t=e.y-yb;float tv=smoothstep(w*1.6,w*3.2,P.y);if(tv>0.)c=mix(c,vec3(.55,.07,.04)*((body+kin)*1.4+min(on,1.5)*.25),cv(max(abs(e.x-.03*w*sin(uTime*1.3+t*20.))-w*.05*(1.-t/(w*1.1)*.6),max(t,-t-w*1.0)),px)*tv);}
  {vec2 v=vec2(abs(e.x)-w*.40,h.y-w*.035);c=mix(c,vec3(.05,.03,.025)*(body*3.+min(on,1.5)*.3),cv(sbox(v,vec2(w*.07,w*.06),w*.02),px));
    float ha=abs(length(vec2(e.x,(e.y-cy-Hh)*mix(3.,1.05,op)))-w*.42)-w*.022;c=mix(c,vec3(.10,.075,.05)*(body*3.+kin*2.+rimL+min(on,1.5)*.25),cv(max(ha,cy+Hh-e.y),px)*(1.-soft));}`,
    place(k, n, c) { const w = .125 + .045 * c.s; return c.o.sky ? { x: c.u * 2 * c.hw * .92, y: .62 + .20 * c.r + .035 * Math.sin(c.t * .5 + k * 1.9), z: .35 + .5 * c.s, w: w * .8 } : { x: c.u * 2 * c.hw * .90 + (c.r - .5) * .10, y: w * 1.38, z: k % 2 ? .52 : .32, w }; },
    enter(p, e, k, c) { const f = 1 - ease(e / .42); if (c.o.sky) { p.y -= (1 - ease(e)) * 2.2; return; } p.x += Math.sin(e * 17 + k * 2) * .16 * f; p.y += f * 1.9 * (1 + .10 * Math.sin(e * 34 + k * 2)); } },

  /* BULB: a festoon. The whole string lies in a heap on the floor, is hauled up past the window hand over hand, and snaps taut */
  bulb: { n: 9, spread: 2.6, sound: 'bulb', inOrder: true, high: true, rise: 2.2, light: [.17, 0, 0], halo: [.0007, .0034], reach: [1.5, 2.6, 1.7], common: LAMP_LIB, colour: () => [1.1, .62, .25],
    links: FOOT(1.2, `if(soft<.5){for(int i=-1;i<uN;i++){vec3 a=uC[max(i,0)].xyz,b=uC[min(i+1,uN-1)].xyz;float ww=uCS[max(i,0)].x;a.y+=ww*1.95;b.y+=ww*1.95;if(i<0)a=b+vec3(-1.6,.55,0.);if(i==uN-1)b=a+vec3(1.6,.55,0.);float t=(a.z-ro.z)/rd.z;if(t<0.||t>far)continue;vec3 h=ro+rd*t;float dx=b.x-a.x,u=(h.x-a.x)/dx;if(u<0.||u>1.)continue;float sg=i<0||i==uN-1?.06:.16*abs(dx)+.05,y=mix(a.y,b.y,u)-sg*2.2*u*(1.-u),sl=(b.y-a.y)/dx-sg*2.2*(1.-2.*u)/dx,d=abs(h.y-y)/sqrt(1.+sl*sl),px=t*uPix,q=(h.y-y)/.0085;float m=cv(d-.0085,px);if(m>0.){float tw=.5+.5*sin(h.x*420.+q*2.2);vec3 cl=vec3(.10,.075,.055)*(.35+.65*tw)*(uAmb*2.2+kin*1.5+rimL)*(.6+.6*clamp(q,-1.,1.));c=mix(c,cl,m);}}}`),
    draw: `
  /* swing with its string */
  float an=.10*sin(uTime*.9+P.x*2.)+.45*(1.-s.y)*sin(s.y*20.+s.w*6.)+.10*s.z*sin(uTime*16.);vec2 q=rot(an)*(e-vec2(0.,w*1.95))+vec2(0.,w*1.95);q/=w;float pw=px/w;
  float l=length(q),gd=l-1.;{float t=clamp((q.y-.35)/1.05,0.,1.);gd=smn(gd,max(abs(q.x)-mix(.92,.42,t*t*(3.-2.*t)),max(.35-q.y,q.y-1.38)),.18);}
  float m=cv(gd,pw);if(m>0.){float ed=smoothstep(-.42,0.,gd);vec3 T=mix(vec3(.96,.90,.80),vec3(.80,.52,.24),ed*.75);vec3 gl=c*T*.75+(body+kin+rimL)*(.10+.55*ed*ed);
    float f=9.;for(int j=0;j<4;j++){float x=(float(j)-1.5)*.19,sg=j%2==0?1.:-1.;f=min(f,sseg(q,vec2(x-.095,-.42*sg),vec2(x+.095,.38*sg)));}f=min(f,sseg(vec2(abs(q.x),q.y),vec2(.37,.30),vec2(.14,1.)));
    gl=mix(gl,vec3(.16,.09,.05)*(body*3.+.15),cv(f-.035,pw)*(1.-min(on,1.)));
    gl+=min(on,1.9)*(vec3(4.6,2.5,.75)*smoothstep(.13+pw,.0,f)+G*(1.5*exp(-f*4.5)+.34+.30*ed));
    gl+=(body+kin+rimL+.02)*(1.6*pow(max(0.,1.-length((q-vec2(-.42,.38))*vec2(1.6,1.))*2.2),2.)+.5*smoothstep(.10,.0,abs(gd+.14))*smoothstep(-.2,.8,-q.y+q.x*.6));c=mix(c,gl,m);}
  float cp=sbox(q-vec2(0.,1.62),vec2(.40,.33),.10),cm=cv(cp,pw);if(cm>0.){float th=.5+.5*sin(q.y*24.+q.x*1.2);c=mix(c,turned(vec3(.62,.40,.16)*(.45+.65*th),clamp(q.x/.40,-1.,1.),th*.3-.1,.4,body)+min(on,1.5)*vec3(.55,.28,.08)*(.25+.5*th)*smoothstep(2.,1.1,q.y),cm);}
  c=mix(c,turned(vec3(.05,.045,.045),clamp(q.x/.36,-1.,1.),.4,.2,body),cv(sbox(q-vec2(0.,2.02),vec2(.34,.17),.12),pw));`,
    place(k, n, c) { const T = skyline(.2), v = Math.abs(c.u) * 2, W = winHalf(); if (c.open && c.rx > W + .75) return { x: (c.u < 0 ? -1 : 1) * (W + .24 + v * (Math.min(c.rx - .12, W + 1.5) - W - .24)), y: .34 + .10 * Math.sin(v * 5 + k) + .012 * Math.sin(c.t * .7 + k), z: .20, w: .050 };   /* out in the open on a wide screen there is no wall to hang from and the window fills the height: stand either side of it */
      const x = c.u * 2 * c.hw * 1.02, out = Math.max(0, Math.abs(x) - W * .8), dip = c.hw > W * 1.3 ? .34 * Math.sin(Math.min(1, out / 1.6) * Math.PI) ** 2 + .10 * ease(out / .5) - .12 : .30 * Math.sin(v * Math.PI) ** 2 + .10 * (1 - v); return { x, y: (c.hw <= W * 1.3 && headroom() < .55 ? .215 - .035 * Math.sin(v * Math.PI) ** 2 - .02 * (1 - v) : Math.min(T - .30, 3.52) - dip) + .012 * Math.sin(c.t * .7 + k), z: .20, w: .050 }; },
    enter(p, e, k, c) { const n = Math.round((k + .5) / (c.u + .5)), v = Math.max(0, Math.min(1, together('bulb', k, n, e) * 1.45 - .45 * k / n)), g = part(v, .05, .70), hop = Math.exp(-Math.max(0, v - .7) * 9) * Math.sin(Math.max(0, v - .7) * 30) * .20 * (1 - ease((v - .85) / .15)); p.y = mixN(.07, p.y, g) - hop; p.x *= mixN(.42, 1, g); p.x += Math.sin(k * 2.4) * .12 * (1 - g); } },

  /* CRYSTAL: the floor cracks and a cluster shoulders up through it, shard after shard, each one ringing a little past its length. Light climbs from the root to the tips */
  crystal: { n: 5, sound: 'crystal', rise: 2.0, light: [.17, 0, .2], halo: [.0016, .014], reach: [2.9, 4.4, 99], common: LAMP_LIB, links: FOOT(1.5), colour: k => glassTint(k * 5 + 1, .04),
    draw: `
  vec2 b=vec2(e.x,h.y-w*.18);float g=s.y;
  for(int j=0;j<5;j++){int k=j<4?(j%2==0?j/2:4-j/2):2;float q=float(k)-2.,rn=fract(s.w*9.1+q*.371),gr=pop(clamp(g*1.75-.16*float(j)-.05,0.,1.));if(gr<=0.)continue;float L=w*(4.4-1.05*abs(q)+2.0*(rn-.5))*gr,ww=w*(.62-.11*abs(q)+.16*(rn-.5))*(.45+.55*gr);
    vec2 v=rot(-q*.25-(rn-.5)*.42-(s.w-.5)*.35)*(b-vec2(q*w*.30,0.));float tx=(rn-.5)*ww*.9,W=ww*(.70+.30*clamp(v.y/L,0.,1.)),d=max(abs(v.x)-W,v.y-L+abs(v.x-tx)*1.55);d=max(d,-b.y);float m=cv(d,px);if(m<=0.)continue;
    float y=clamp(v.y/L,0.,1.),tip=smoothstep(L-ww*1.7,L,v.y),r1=mix(-.36,tx/ww,tip)*W,r2=mix(.42,tx/ww,tip)*W,fc=v.x<r1?.78:v.x<r2?1.30:.42;float rid=min(abs(v.x-r1),abs(v.x-r2));
    float cl=smoothstep(-.12,.12,min(on,1.3)*1.25-y),vn=N(vec2(v.x/ww*.12+rn,v.y*1.4+rn*3.)).b,fr=smoothstep(.05,.0,abs(fract(v.y/w*.55+v.x/ww*.35+rn)-.5))*step(.35,rn);
    vec3 T=pow(G,vec3(1.25))+.015,cc=c*T*.45+T*((body+kin)*(.65+.5*vn)+rimL*(.25+.9*y))*fc;
    cc+=min(on,1.9)*cl*pow(T,vec3(1.35))*fc*(.16+1.15*exp(-y*3.4)+.50*vn*vn+.50*fr)+cl*min(on,1.6)*mix(T,vec3(1.),.45)*exp(-abs(v.x-mix(r1,r2,.5))/(ww*.13))*pow(1.-y,2.)*1.1;
    cc+=(T*.5+.5)*(body*1.6+kin+rimL*1.3+min(on,1.7)*cl*T*.9)*smoothstep(max(w*.035,px),.0,rid)*.75;cc+=(T*.4+.6)*(body+rimL+min(on,1.5)*cl*T*.45)*smoothstep(-w*.07,0.,d)*.8;c=mix(c,cc,m);}
  /* the broken floor round its foot */
  for(int j=0;j<7;j++){float q=float(j),rn=fract(s.w*5.7+q*.531),x=(q-3.)*w*.52+(rn-.5)*w*.3,sz=w*(.17+.20*rn)*smoothstep(0.,.12,g);vec2 v=rot(rn*5.+(1.-smoothstep(.0,.35,g))*3.)*(vec2(e.x-x,h.y-sz*.55-w*.55*sin(clamp(g*3.4-rn*.3,0.,1.)*3.1416)*(.4+rn)));float d=sbox(v,vec2(sz,sz*.72),sz*.12);float m=cv(d,px)*step(0.,h.y);c=mix(c,vec3(.20,.17,.16)*((body+kin)*(.7+.8*step(0.,v.y+v.x*.4))+rimL*.5)+min(on,1.5)*G*.16*step(v.y,v.x),m);}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2, w = .066 + .040 * c.s; return { x: Math.sign(c.u || 1) * Math.pow(a, .88) * c.hw * .90, y: w * 1.5, z: k % 2 ? .55 : .32, w }; }, enter() {} },

  /* FLOWER: a fiddlehead pushes up, uncurls, swells to a bud. It opens when it is lit, and shuts again when it is put out */
  flower: { n: 5, sound: 'flower', rise: 2.4, light: [.17, 0, .3], halo: [.0014, .010], reach: [3.3, 3.6, 99], common: LAMP_LIB, links: FOOT(1.1), colour: k => glassTint(k * 5 + 2, .10),
    draw: `
  float g=s.y,un=1.-smoothstep(.40,.78,g),bud=smoothstep(.52,.92,g),op=clamp(on*1.05,0.,1.)*(1.+.10*s.z);vec3 gr=vec3(.10,.25,.075);
  /* stem and leaves */
  float T=clamp(h.y/max(P.y,.01),0.,1.),sx=w*.55*sin(T*3.1416*1.6+s.w*6.)*(1.-T)*T*3.,st=abs(e.x-sx)-w*mix(.17,.10,T);
  if(soft<.5){for(int j=0;j<2;j++){float sg=float(j)*2.-1.,at=P.y*(.20+.17*float(j)),lf=smoothstep(.45+.1*float(j),.85,g);if(lf<=0.)continue;vec2 v=rot(sg*(1.25-.75*lf))*vec2(e.x-sx,h.y-at);v.x+=sg*v.y*v.y*2.2;float L=w*3.0*lf,t=clamp(v.y/L,0.,1.),d=max(abs(v.x)-w*.56*lf*pow(max(sin(t*3.1416),0.),.8)*(1.15-.5*t),max(-v.y,v.y-L)),m=cv(d,px);if(m>0.){float ve=smoothstep(w*.05,.0,abs(v.x))+.5*smoothstep(.10,.0,abs(fract(t*6.-abs(v.x)/w*1.4)-.5)-.36)*0.;c=mix(c,turned(gr*(1.+.7*ve)*(.7+.6*t),clamp(v.x*sg/(w*.7),-1.,1.),.35,.08,body)+min(on,1.6)*G*gr*(.5+2.2*t),m);}}
    float m=cv(max(st,max(e.y,-h.y)),px);if(m>0.)c=mix(c,turned(gr*1.15,clamp((e.x-sx)/(w*.15),-1.,1.),.1,.12,body)+min(on,1.6)*G*gr*.9*exp(e.y/(w*2.)),m);}
  /* the curl it grows from */
  if(un>.02){float R=w*(.40+1.05*un);vec2 v=e-vec2(R*.86,0.);float l=length(v),a=atan(-v.y,-v.x)/6.2832,p_=R*.40,tn=l/p_-a,k=abs(fract(tn+.02)-.5)*p_,th=w*(.10+.20*clamp(l/R,0.,1.)),d=max(k-th,l-R*(1.02+a*.0)-th*.3);d=max(d,w*.10-l);float m=cv(d,px)*step(0.,h.y);c=mix(c,turned(gr*(1.6+.6*sin(a*150.)),clamp((fract(tn+.02)-.5)*p_/th,-1.,1.),.35,.18,body)+rimL*gr*2.,m*smoothstep(0.,.06,g)*smoothstep(.02,.18,un));}
  /* petals: five behind, four in front */
  if(bud>0.)for(int j=0;j<9;j++){bool fr=j>4;float q=fr?float(j-5)-1.5:(j==4?0.:(float(j/2)-2.)*(j%2==0?1.:-1.)),sp=fr?.50:.62,a=q*sp*mix(.07,1.,op)+.04*sin(uTime*1.1+float(j)+s.w*9.)*op;vec2 v=rot(-a)*(e+vec2(0.,w*.45));float L=w*(fr?mix(2.15,1.45,op):2.75)*bud,t=clamp(v.y/L,0.,1.);float hw_=w*(fr?.66:.74)*bud*pow(max(sin(3.1416*pow(t,.78)),0.),.85)*mix(.62,1.,op),d=max(abs(v.x)-hw_,max(-v.y,v.y-L)),m=cv(d,px);if(m<=0.)continue;
    float x=clamp(v.x/max(hw_,1e-3),-1.,1.),vein=smoothstep(.16,.0,abs(fract(x*3.5)-.5)-.36);vec3 al=mix(pow(G,vec3(1.5)),mix(G,vec3(1.),.45),smoothstep(.05,.95,t));al=mix(al,gr*1.6,smoothstep(.28,.0,t)*(1.-op*.8));
    vec3 pc=al*((body+kin)*(.55+.55*t+.35*(1.-abs(x)))+rimL*(.3+.9*t))*(fr?1.12:.85);pc+=min(on,1.8)*pow(al,vec3(1.3))*((fr?.34:.42)+1.0*exp(-t*2.6)+.20*vein)*(.72+.28*(1.-x*x));pc*=mix(.55,1.,smoothstep(0.,-w*.10,d));pc+=(al*.5+.4)*(body*.9+rimL*.8+min(on,1.6)*G*.30)*smoothstep(-w*.055,0.,d)*.8;c=mix(c,pc,m);}
  /* the gold at its heart */
  if(op>.25)for(int j=0;j<6;j++){float q=float(j)-2.5;vec2 t=vec2(q*w*.17,w*(.42-.045*q*q+.10*s.z*sin(uTime*14.+q)));float d=min(length(e-t)-w*.095,sseg(e,vec2(q*w*.05,-w*.4),t)-w*.025);c=mix(c,vec3(1.,.72,.25)*((body+kin)*1.5+min(on,1.8)*1.9),cv(d,px)*smoothstep(.25,.7,op));}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2; return { x: Math.sign(c.u || 1) * Math.pow(a, .9) * c.hw * .90 + (c.r - .5) * .08, y: .19 + .16 * c.s + .08 * a, z: k % 2 ? .55 : .33, w: .058 + .012 * c.r }; },
    enter(p, e, k) { const g = part(e, 0, .85); p.x += Math.sin(g * 7 + k) * .05 * (1 - g); p.y = mixN(.03, p.y, g); } },

  /* WORLD: grains of dust fall together out of the dark until there is a planet. Lighting one is a sunrise */
  world: { n: 5, sound: 'world', rise: 2.8, light: [.16, 0, 0], halo: [.0007, .010], reach: [5.6, 4.2, 4.2], common: LAMP_LIB, links: FOOT(.8), colour: k => [[1.1, .62, .35], [.45, .72, 1.15], [1.05, .85, .50], [.95, .45, .40], [.50, .95, .85], [.78, .60, 1.15]][k % 6],
    draw: `
  float g=s.y,R=w*smoothstep(.22,.86,g)*(1.+.03*s.z),l=length(e),kd=fract(s.w*7.7);bool rg=kd>.58;float day=clamp(on,0.,1.);
  /* dust, falling inward on widening turns */
  if(g<.97){float f=1.-smoothstep(.15,.92,g);for(int j=0;j<11;j++){float q=float(j),rn=h1(vec2(q,s.w*40.)),rr=w*(.55+4.4*f*(.35+.65*rn)),a=rn*40.+f*f*(7.+5.*rn)+uTime*.6;vec2 pt=vec2(cos(a),sin(a)*.36)*rr;pt=rot(.35)*pt;vec2 vel=e-pt;float d;if(sin(a)>0.&&length(pt)<R)continue;d=length(vel);float dr=w*(.05+.10*rn)*(.4+.6*f);c+=mix(G,vec3(1.,.62,.30),rn)*(.35+1.3*f)*exp(-d*d/(dr*dr+px*px*1.6))*smoothstep(0.,.12,g)*smoothstep(.97,.85,g);}}
  vec2 rq=rot(-.42)*e;float rl=length(rq*vec2(1.,3.5)),rm=0.;vec3 rc=vec3(0);if(rg&&R>w*.5){float x=(rl/R-1.38)/.85;rm=cv(abs(rl-R*1.78)*.45-R*.19,px)*smoothstep(.6,1.,g)*(1.-.75*smoothstep(.06,.0,abs(x-.62)));float sh=mix(1.,.12,smoothstep(R*1.05,R*.75,abs(rq.x-R*.25))*step(0.,rq.y));rc=mix(vec3(.85,.72,.50),G,.35)*(.55+.55*sin(x*26.)*sin(x*11.+1.))*((body+kin)*1.2+rimL+day*min(on,1.6)*1.1*sh);}
  if(rm>0.&&rq.y>0.)c=mix(c,rc,rm);
  float m=cv(l-R,px);if(m>0.&&R>px){vec3 n=vec3(e/R,arc01(l/R));vec2 tl=rot(-.42)*n.xy;float lon=atan(tl.x,n.z)*.159+uTime*.010+s.w,la=tl.y;vec3 al;float sea=0.,cl=0.;vec4 a=N(vec2(lon*1.0,la*.33+s.w)),a2=N(vec2(lon*2.7,la*.8+s.w*3.));
    if(rg){float bd=la*5.2+(a2.b-.5)*.7+s.w*4.;al=mix(mix(G,vec3(1.,.93,.80),.45),pow(G,vec3(1.7))*.75,smoothstep(.30,.70,.5+.5*sin(bd*2.)))*(.85+.3*a2.b);al=mix(al,vec3(.9,.35,.15),smoothstep(.13,.05,length(vec2((fract(lon*1.)-.5)*3.1,la+.30)*vec2(1.,1.9))));}
    else if(kd>.26){float ld=smoothstep(.49,.54,a.b*.7+a2.b*.3);sea=1.-ld;al=mix(mix(vec3(.02,.10,.26),G*.45,.35),mix(vec3(.18,.36,.10),vec3(.62,.46,.24),smoothstep(.4,.65,a2.a)),ld);cl=smoothstep(.52,.72,N(vec2(lon*1.7+uTime*.006,la*.9+s.w*7.)).b);al=mix(al,vec3(.95),smoothstep(.80,.88,abs(la)+a2.b*.1));al=mix(al,vec3(.93,.95,1.),cl*.85);}
    else{al=mix(G*.55,mix(G,vec3(1.),.35),a.b*.6+a2.b*.4);vec2 cc=vec2(lon*9.,la*4.5),ci=floor(cc);float cr=h1(ci+s.w),cd=length((fract(cc)-.5-(h2(ci)-.5)*.4)*vec2(1.,1.))/(.18+.24*cr);if(cr>.35)al*=mix(1.,.62,smoothstep(1.,.75,cd))*(1.+.7*smoothstep(.16,.0,abs(cd-1.)));}
    vec3 L=normalize(mix(vec3(-.80,.30,-.62),vec3(-.52,.50,.70),smoothstep(0.,1.,day)));float dl=dot(n,L),lt=smoothstep(-.10,.55,dl),term=smoothstep(.22,.0,abs(dl))*day;
    vec3 pc=al*((body+kin)*(.35+.4*n.z)+rimL*(.15+.6*max(n.y,0.)))+al*lt*(.08+min(on,1.9)*1.15)+al*vec3(1.,.42,.18)*term*.5+sea*(1.-cl)*pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.),24.)*on*1.4;
    if(kd>.26&&!rg)pc+=vec3(1.4,.85,.3)*step(.80,N2(vec2(lon*6.,la*2.2)).b)*(1.-sea)*(1.-cl)*smoothstep(.05,-.15,dl)*.55;
    pc+=mix(G,vec3(.6,.8,1.),.35)*pow(1.-n.z,2.6)*(.10+rimL+lt*min(on,1.8)*.95);float ho=1.-smoothstep(.45,.95,g);pc=mix(pc,mix(vec3(.10,.035,.03),vec3(2.4,.62,.07),smoothstep(.56,.40,abs(a.b-.5)*2.+a2.b*.5))*(.35+.8*n.z),ho);c=mix(c,pc,m);}
  c+=G*min(on,1.6)*.30*exp(-max(l-R,0.)/(w*.16))*step(R,l)*smoothstep(.8,1.,g);
  if(rm>0.&&rq.y<=0.)c=mix(c,rc,rm);`,
    place(k, n, c) { const a = Math.abs(c.u) * 2, w = .085 + .055 * c.s; return { x: c.u * 2 * c.hw * .86 + .02 * Math.sin(c.t * .19 + k * 2), y: w * 1.25 + .06 + .20 * a * c.r + .012 * Math.sin(c.t * .6 + k * 1.7), z: k % 2 ? .50 : .32, w }; }, enter() {} },

  /* CHANDELIER: a forged wheel comes down out of the dark on its chain, spinning, and winds itself still. On a wide screen there are two, one either side */
  chandelier: { n: 8, sound: 'candle', smoke: true, high: true, rise: 2.8, light: [.24, 0, 1.4], halo: [.0008, .0036], reach: [3.4, 6, 9], common: LAMP_LIB, colour: () => WARM,
    links: FOOT(1., `
  {vec3 A=vec3(0),B_=vec3(0);float nA=0.,nB=0.,mn=9.;for(int i=0;i<uN;i++){vec3 q=uC[i].xyz-vec3(uP.x,uCS[i].x*2.55,0.);mn=min(mn,abs(q.x));if(q.x<0.){A+=q;nA+=1.;}else{B_+=q;nB+=1.;}}bool two=mn>.75;if(!two){A+=B_;nA+=nB;}
  for(int g=0;g<(two?2:1);g++){vec3 ce=g==0?A/max(nA,1.):B_/max(nB,1.);ce.x+=uP.x;int f=0;float R=0.;for(int i=0;i<uN;i++){if(two&&(uC[i].x-uP.x<0.)!=(g==0))continue;R=length(uC[i].xz-ce.xz);break;}
    float tc=(ce.z-ro.z)/rd.z;vec3 hc=ro+rd*tc;if(tc<0.||abs(hc.x-ce.x)>R*1.25||hc.y<ce.y-R*.5-.1)continue;float px=tc*uPix,up_=smoothstep(.25,1.4,ce.y),top=ce.y+R*mix(.10,.72,up_);vec3 ir=vec3(.115,.095,.085),li=uAmb*2.2+kin*2.4+rimL;
    /* chains: one to the ceiling, four to the rim */
    for(int j=0;j<5;j++){vec2 a=vec2(ce.x,top),b;if(j<4){float an=uTime*.0+.7854+float(j)*1.5708;b=vec2(ce.x+cos(an)*R*.98,ce.y+.02+sin(an)*R*.16);}else{if(up_<.02)continue;b=vec2(ce.x,top+6.);}vec2 v=b-a;float L=length(v),t=dot(hc.xy-a,v)/L;if(t<0.||t>L)continue;float s_=(hc.x-a.x)*v.y/L-(hc.y-a.y)*v.x/L,lk=fract(t/.052),sd=mod(floor(t/.052),2.),d=sd<.5?abs(sbox(vec2(s_,(lk-.5)*.052),vec2(.013,.031),.012))-.0040:abs(s_)-.0045;c=mix(c,ir*li*(1.1+.9*sd),cv(d,px));}
    {float d=length((hc.xy-vec2(ce.x,top))*vec2(1.,.8))-.032;c=mix(c,turned(ir*1.6,clamp((hc.x-ce.x)/.032,-1.,1.),.3,.2,li*.5),cv(d,px));}
    /* the wheel: a real hoop, far side first */
    vec2 o2=ro.xz-ce.xz;float qa=dot(rd.xz,rd.xz),qb=dot(o2,rd.xz),qc=dot(o2,o2)-R*R,ds=qb*qb-qa*qc;if(ds>0.){ds=sqrt(ds);for(int j=0;j<2;j++){float t=(-qb+(j==0?ds:-ds))/qa;if(t<0.||t>far)continue;vec3 h=ro+rd*t;float y=h.y-ce.y,hb=.034+R*.012,d=abs(y)-hb;float m=cv(d,px);if(m<=0.)continue;vec2 r2=(h.xz-ce.xz)/R;float an=atan(r2.y,r2.x)*R/.10,face=j==0?.45:1.;vec2 u=vec2(fract(an)-.5,y/hb);float cut=smoothstep(.05,-.05,abs(length(u*vec2(1.6,.95))-.42)-.09)+smoothstep(.04,-.02,length(vec2(abs(u.x)-.5,u.y))-.11);float bev=smoothstep(.72,.95,abs(u.y));
      vec3 cc=ir*li*face*(.75+.9*bev+.5*max(0.,r2.y)*step(.5,float(j)))+vec3(.75,.46,.17)*cut*(uAmb*1.2+kin*1.6+rimL*.6)*face;c=mix(c,cc,m);}}
  }}`),
    draw: `
  float len=w*1.7;vec2 b=e+vec2(0.,len+w*.30);vec3 ir=vec3(.115,.095,.085);
  c=mix(c,turned(ir,clamp(e.x/(w*.2),-1.,1.),.2,.15,body)+min(on,1.5)*G*.02,cv(max(abs(e.x)-w*.20,max(b.y,-b.y-w*.85)),px));
  float dd=max(abs(b.x)-w*1.75*(1.-.55*smoothstep(0.,-w*.55,b.y)),max(b.y,-b.y-w*.55));c=mix(c,metal(vec3(.80,.47,.15),clamp(b.x/(w*1.7),-1.,1.),.1,on,G,body),cv(dd,px));
  stub(e,w,len,on,G,s.z,s.w,body,px,soft,c);`,
    place(k, n, c) { const W = winHalf(), two = c.hw > W * 1.42, T = skyline(1.2), m = two ? (k % 2 ? n >> 1 : n + 1 >> 1) : n, j = two ? k >> 1 : k, low = !two && headroom() < .62, R = two ? .40 : low ? Math.min(.52, c.hw * .5) : Math.min(.44, c.hw * .40), Y = two ? Math.min(T - R * .72 - .14, 2.75) : low ? .085 : Math.min(skyline(.94) - .25, 3.45), g = this.fall ?? 1, a = (j + .5) / m * Math.PI * 2 + (1 - g) * (1 - g) * 7 + .05 * Math.sin(c.t * .23) ; return { x: (two ? (k % 2 ? 1 : -1) * Math.min(W + .30 + R, Math.max(W + .2, c.hw - R * .4)) : 0) + Math.cos(a) * R, y: Y + (two ? .036 : .032) * 2.55, z: (two ? .92 : low ? .74 : .50) + Math.sin(a) * R, w: two ? .036 : .032 }; },
    enter(p, e, k, c) { const n = Math.round((k + .5) / (c.u + .5)), g = this.fall = together('chandelier', k, n, e); p.y += (1 - (p.y < .4 ? 1 - Math.pow(1 - g, 2) : spring(Math.min(1, g * 1.05), .75))) * (p.y < .4 ? 4 : 2.2); } },

  /* OILLAMP: it puts itself together. Foot, then font, then burner, and last the chimney comes down over the wick with a clink */
  oillamp: { n: 5, sound: 'candle', smoke: true, rise: 2.4, light: [.24, 0, .2], halo: [.0012, .0060], reach: [1.7, 9, 99], common: LAMP_LIB, links: FOOT(1.3), colour: () => [1, .50, .17],
    draw: `
  float g=s.y,Y=h.y/w,X=e.x/w,pw=px/w,K=.25;vec3 brs=vec3(.80,.47,.15);vec3 F=uPal[i%6];F*=F;F=mix(F/max(max(F.r,F.g),max(F.b,.05)),vec3(1.),.08);
  #define PART(t0) (Y-9.*pow(1.-clamp((g-t0)/.26,0.,1.),2.)+(g>t0+.26?.0:0.)-.18*exp(-max(g-t0-.26,0.)*16.)*sin(max(g-t0-.26,0.)*40.)*step(t0+.26,g))
  /* foot and stem */
  {float y=PART(.0)-.22,r=y<.30?mix(1.05,.55,smoothstep(.0,.30,y)):mix(.55,.17,smoothstep(.30,.52,y));r=y<.05?1.05:r;r+=.16*exp(-pow((y-.72)*9.,2.));float d=max(abs(X)-r,max(y-1.05,-y-K*r*arc01(X/r)*.8));float m=cv(d,pw);if(m>0.){float gv=smoothstep(.04,.0,abs(y-.05))+smoothstep(.03,.0,abs(y-.32));c=mix(c,metal(brs*(1.-.75*gv),clamp(X/r,-1.,1.),y<.32?.55*smoothstep(.0,.25,y):.0,on,G,body),m);}}
  /* the font: cut glass, half full */
  {float y=PART(.18)-1.72,r=.92*sqrt(max(0.,1.-pow(abs(y)/.62,2.3))),d=max(abs(X)-r,abs(y)-.62);float m=cv(d*.8,pw);if(m>0.){float u=clamp(X/max(r,.01),-1.,1.),z=arc01(u),as=asin(u)*2.2,ct=abs(fract(as)-.5)*2.,oil=smoothstep(.06,-.06,y-.10+.02*sin(uTime*2.+X*3.)*s.z);vec3 T=pow(F,vec3(1.+1.3*(1.-z)));vec3 gc=c*T*.35+T*((body+kin)*(.55+.6*ct)+rimL*(.5+.5*(1.-z)))*(1.-.25*oil)+min(on,1.8)*T*vec3(1.,.72,.42)*(.05+.55*smoothstep(-.7,.62,y)*(.30+.70*ct)+.10*oil);
      gc+=(body*1.5+kin+rimL+min(on,1.5)*.10)*(pow(max(0.,1.-abs(u+.50)*5.),2.)+.5*smoothstep(.12,.0,1.-ct)*z*.5);c=mix(c,gc,m);}}
  /* burner, gallery and the little wheel that lifts the wick */
  {float y=PART(.36)-2.42,r=mix(.34,.52,smoothstep(-.12,.10,y));float d=max(abs(X)-r,abs(y)-.20);d=min(d,max(abs(y+.02)-.05,abs(X-.62)-.26));d=min(d,length(vec2(X-.90,(y+.02)))-.14);float m=cv(d,pw);if(m>0.){float kn=.6+.4*sin(X*44.);c=mix(c,metal(brs*mix(1.,kn,step(.02,y)),clamp(X/r,-1.,1.),.35*step(.0,y),on*1.6,G,body),m);}
    c=mix(c,vec3(.75,.68,.55)*(body+kin),cv(max(abs(X)-.16,abs(y-.25)-.07),pw));}
  flame((e-vec2(0.,w*.05))*vec2(.72,1.),w*1.25,on*smoothstep(.8,.95,g),s.z*.7,s.w,px,soft,c);
  /* chimney */
  {float y=PART(.60)-2.58,H=2.55,t=clamp(y/H,0.,1.),r=.36+.30*exp(-pow((t-.27)*5.2,2.))-.05*smoothstep(.5,.85,t)+.05*smoothstep(.93,1.,t),d=max(abs(X)-r,max(-y,y-H)),m=cv(d,pw);if(m>0.){float u=clamp(X/r,-1.,1.),ed=pow(abs(u),6.);vec3 gc=c*mix(vec3(.96),vec3(.66,.72,.70),ed);gc+=(body+kin+rimL)*(.05+.55*ed)+min(on,1.8)*vec3(1.,.55,.20)*(.05+.40*ed*exp(-pow((t-.25)*2.6,2.))+.10*exp(-t*3.));gc+=(body*1.4+kin+rimL*1.2+min(on,1.5)*vec3(.35,.22,.10))*(pow(max(0.,1.-abs(u+.55)*8.),2.)*smoothstep(.0,.1,t)*smoothstep(1.,.8,t)+.5*pow(max(0.,1.-abs(u-.62)*12.),2.));c=mix(c,gc,m);}
    float rg=ell(vec2(X,y-H),.36,.20);c=mix(c,(body+kin+rimL)*1.3+min(on,1.6)*vec3(.40,.24,.11)+.01,cv(abs(rg)-max(.025,pw*.5),pw)*.85);}
  #undef PART`,
    place(k, n, c) { const a = Math.abs(c.u) * 2, w = .072 + .014 * c.r; return { x: Math.sign(c.u || 1) * Math.pow(a, .9) * c.hw * .90, y: w * 2.72, z: k % 2 ? .52 : .31, w }; }, enter() {} },

  /* FIREFLIES: they are there first, wandering loose above the floor. A jam jar comes sliding in, tips back, scoops them up; and the lid spins on */
  fireflies: { n: 4, sound: 'flower', rise: 3.0, light: [.105, 0, 0], halo: [.0004, .012], reach: [9, 6, 99], common: LAMP_LIB, links: FOOT(1.2), colour: k => [[.75, 1.05, .30], [.95, 1.0, .32], [.55, 1.05, .42]][k % 3],
    draw: `
  float g=s.y,sl=smoothstep(.12,.72,g),dir=i%2==0?-1.:1.,tl=(1.-sl)*.62*dir+.20*exp(-max(g-.70,0.)*13.)*sin(max(g-.70,0.)*42.)*step(.70,g);vec2 b=rot(-tl)*(e+vec2(0.,w*1.18))-vec2(0.,w*1.18);
  float bd=sbox(b+vec2(0.,w*.06),vec2(w*.94,w*1.10),w*.36),nk=sbox(b-vec2(0.,w*1.10),vec2(w*.70,w*.24),w*.05);float d=smn(bd,nk,w*.16),m=cv(d,px)*step(0.,h.y);bool near_=length(e)<w*2.6;
  if(near_&&m>0.){float u=clamp(b.x/(w*.94),-1.,1.),ed=smoothstep(-w*.22,0.,d);c=c*mix(vec3(.93,.96,.93),vec3(.55,.68,.62),ed)+(body+kin)*(.07+.55*ed*ed)+rimL*(.05+.6*ed*ed);
    /* what they were given to live on: grass, a twig */
    float gs=9.;for(int j=0;j<5;j++){float q=float(j)-2.;gs=min(gs,sseg(b,vec2(q*w*.26,-w*1.12),vec2(q*w*.33+w*.20*sin(q*3.+s.w*9.),-w*(.15+.35*fract(q*.37+s.w))))-w*.035*(1.3+(b.y/w)*.6));}c=mix(c,vec3(.10,.24,.06)*(body*2.+kin*1.6+rimL)+min(on,1.7)*G*.20,cv(gs,px)*m);
    c+=min(on,1.8)*pow(G,vec3(2.))*(.03+.11*exp(-dot(b,b)/(w*w*.7)));}
  for(int j=0;j<6;j++){float q=float(j),r1=fract(s.w*13.+q*.618),r2=fract(s.w*7.+q*.427),T=uTime*(.35+.3*r1)*(1.+.0*s.z)+r2*20.;vec2 in_=vec2(sin(T*1.3+q)*.62,sin(T*1.7+q*2.)*.66+.02)*w*(1.+.12*s.z*sin(uTime*21.+q)),out_=vec2((r1-.5)*13.,(r2)*5.4+.2)*w+vec2(sin(T*2.),cos(T*1.6))*w*1.1;float into=smoothstep(.34+.22*r1,.62+.20*r1,g);vec2 at=mix(out_-vec2(dir*-1.*0.,0.),in_,into);if(into<1.)at.x-=(1.-sl)*dir*w*16.*0.;
    vec2 v=e-at;v+=vec2((1.-sl)*(1.-into)*dir*w*13.,0.);float bl=.45+.55*pow(.5+.5*sin(uTime*(1.1+r1)+q*2.4),2.),lt=mix((1.-into)*.8,1.,clamp(on,0.,1.))*bl*smoothstep(0.,.1,g)+min(on,2.)*.25;float l=length(v);
    if(near_&&into>.9){float wg=length(vec2(abs(v.x)-w*.06,v.y-w*.05)*vec2(1.,1.7))-w*.055;c=mix(c,vec3(.05,.04,.03)+G*lt*.3,cv(min(wg,length(v*vec2(1.6,1.))-w*.055),px)*.8);}
    c+=G*lt*(3.4*cv(l-w*.062,px)+.55*exp(-l*l/(w*w*.035))+.06*exp(-l/(w*.4)));}
  if(near_){float u=clamp(b.x/(w*.94),-1.,1.);c+=m*(body*1.8+kin+rimL*1.3+min(on,1.5)*G*.10+.006)*(1.1*pow(max(0.,1.-abs(u+.62)*7.),2.)*smoothstep(-w*1.0,-w*.7,b.y)*smoothstep(w*.95,w*.6,b.y)+.45*pow(max(0.,1.-abs(u-.74)*11.),2.));
    float ld=smoothstep(.72,.95,g);if(ld>0.){vec2 v=b-vec2(0.,w*(1.36+(1.-ld)*2.6));float dl=sbox(v,vec2(w*.78,w*.17),w*.05),ml=cv(dl,px);if(ml>0.){float kn=.65+.35*sin((v.x/w)*34.+(1.-ld)*40.);c=mix(c,turned(vec3(.50,.47,.42)*mix(kn,1.15,smoothstep(w*.08,w*.12,v.y)),clamp(v.x/(w*.78),-1.,1.),.2+.8*smoothstep(w*.10,w*.17,v.y),.4,body)+min(on,1.6)*G*.07*kn,ml);}}}`,
    place(k, n, c) { const w = .098 + .022 * c.s; return { x: c.u * 2 * c.hw * .82 + (c.r - .5) * .12, y: w * 1.24, z: k % 2 ? .52 : .33, w }; }, enter(p, e, k) { p.x -= (k % 2 ? 1 : -1) * -1 * -1 * (1 - part(e, .12, .72)) * p.w * 13; } },

  /* MUSHROOM: the floor bulges, crumbs roll off, and a button comes up. Then the cap flops open like an umbrella */
  mushroom: { n: 5, sound: 'flower', rise: 2.2, light: [.17, 0, -.2], halo: [.0010, .012], reach: [2.5, 3.0, 99], common: LAMP_LIB, links: FOOT(1.3), colour: k => glassTint(k * 5 + 1, .06),
    draw: `
  float g=s.y;
  for(int j=0;j<3;j++){float q=j==0?-1.:j==1?1.:0.,sz=j==2?1.:.42+.20*fract(s.w*7.+float(j)*.4),dl=j==2?0.:.16+.1*float(j),gr=pop(clamp((g-dl)*1.5,0.,1.)),op=pop(clamp((g-dl-.34)*1.9,0.,1.));if(gr<=0.)continue;float W=w*sz,x0=q*w*(.92+.2*s.w),H=max((j==2?P.y:P.y*(.30+.16*fract(s.w*3.+q)))*gr,.002);vec2 b=vec2(e.x-x0,h.y);
    float bx=W*.30*sin(clamp(b.y/H,0.,1.)*2.6+s.w*6.+q)*(1.-b.y/H);float sw=W*(.17+.12*pow(clamp(1.-b.y/H,0.,1.),2.));float ds=max(abs(b.x-bx)-sw,max(-b.y,b.y-H)),m=cv(ds,px);
    if(m>0.){float u=clamp((b.x-bx)/sw,-1.,1.),fb=.85+.3*sin(u*9.+b.y*20.);vec3 sc=turned(vec3(.80,.76,.66)*fb,u,.0,.05,body)*mix(.45,1.,smoothstep(0.,W*.6,b.y))+min(on,1.8)*mix(G,vec3(1.),.25)*(.18+1.0*smoothstep(H*.35,H,b.y))*(.5+.5*arc01(u));c=mix(c,sc,m);}
    /* the cap: gills below, a dome above */
    float cw=W*mix(.46,1.28,op)*(1.+.05*s.z),ch=W*mix(.78,.80,op);vec2 v=b-vec2(0.,H-W*.10);float ul=length(vec2(v.x,v.y/.20))-cw*.99;float mg=cv(ell(v,cw*.99,.17),px)*op;if(mg>0.){float gl=.55+.45*sin(v.x/cw*46.);c=mix(c,mix(G,vec3(1.),.3)*((body+kin)*.5+min(on,1.8)*(.55+.75*gl)*exp(-abs(v.x)/cw*.8)),mg);}
    float un=v.y/ch,rr=cw*pow(max(0.,1.-pow(max(un,0.),1.9)),.55)*(1.-.10*smoothstep(.12,-.05,un)),dc=max(abs(v.x)-rr,max(-v.y-W*.16*(1.-pow(abs(v.x/cw),2.))*mix(1.,-.1,op),v.y-ch)),mc=cv(dc*.9,px);
    if(mc>0.){float u=clamp(v.x/max(rr,1e-4),-1.,1.),z=arc01(u);vec3 T=mix(G,vec3(1.),.06);float ribs=.5+.5*sin(asin(u)*15.);vec3 cc=turned(pow(T,vec3(1.35))*.62,u,.75*max(un,0.)+.1,.30,body);
      float th=mix(1.25,.42,smoothstep(0.,.95,un));cc+=min(on,1.9)*pow(T,vec3(1.7))*(th*(.40+.60*ribs*smoothstep(.75,.0,un))+.10);
      for(int a=0;a<6;a++){float qa=float(a),ax=(fract(s.w*5.3+qa*.618+q*.2)*2.-1.)*.82,ay=.16+.62*fract(s.w*8.1+qa*.377);vec2 t=vec2((u-ax)*z*1.0*cw,(un-ay)*ch);float sr=W*(.085+.075*fract(qa*.71+s.w))*(1.-.35*ay),k=cv(length(t*vec2(1.,1.15))-sr,px);cc=mix(cc,mix(vec3(.96,.92,.84),T,.30)*((body+kin)*1.15+rimL*.8+min(on,1.8)*.72),k);}
      cc+=T*(rimL+min(on,1.6)*.35)*smoothstep(-W*.10,0.,dc)*.8;c=mix(c,cc,mc);}}
  /* crumbs of earth pushed aside */
  for(int j=0;j<8;j++){float q=float(j),rn=fract(s.w*5.7+q*.531),x=(q-3.5)*w*.42+(rn-.5)*w*.3,t=clamp(g*2.6-rn*.35,0.,1.),sz=w*(.07+.10*rn)*smoothstep(0.,.10,g);vec2 v=vec2(e.x-x*(.5+.5*t),h.y-sz*.6-w*.55*sin(t*3.1416)*(.3+rn));c=mix(c,vec3(.12,.075,.045)*((body+kin)*(.9+v.y/sz*.5)+rimL*.5)+min(on,1.5)*G*.05,cv(length(v*vec2(1.,1.25))-sz,px)*step(0.,h.y));}
  /* spores, on a strong note */
  if(s.z>.05)for(int j=0;j<5;j++){float q=float(j),r1=fract(s.w*3.+q*.618);vec2 at=vec2((r1-.5)*2.2*w+.2*w*sin(uTime*2.+q),w*(.4+(1.-s.z)*(1.4+r1)));c+=G*1.6*s.z*cv(length(e-at)-w*.045,px);}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2; return { x: Math.sign(c.u || 1) * Math.pow(a, .9) * c.hw * .86, y: .15 + .13 * c.s + .05 * a, z: k % 2 ? .54 : .32, w: .085 + .030 * c.r }; }, enter() {} },

  /* JELLY: they swim up through the floor, a stroke and a glide at a time, and go on breathing */
  jelly: { n: 5, sound: 'flower', rise: 3.4, light: [.15, 0, 0], halo: [.0011, .016], reach: [1.9, 1.6, 5.2], common: LAMP_LIB, links: FOOT(.9), colour: k => [[.35, .75, 1.15], [.95, .50, 1.05], [.35, 1.0, .85], [1.1, .60, .55], [.60, .55, 1.2]][k * 2 % 5],
    draw: `
  float ph=uTime*(1.05+.25*s.w)+s.w*20.,sq=pow(.5+.5*sin(ph),2.)*(1.+.5*s.z),W=w*(1.08-.24*sq),H=w*(.92+.20*sq);if(h.y<0.)return;vec3 T=mix(G,vec3(1.),.08);float glow_=.10+min(on,1.9);
  /* trailing threads, then the frilled arms */
  for(int j=0;j<7;j++){float q=float(j)-3.,t=clamp(-e.y/w,0.,5.),L=3.1+1.7*fract(s.w*5.+q*.37);float x=q*W*.27*(1.-.05*t)+w*(.16+.05*t)*sin(t*1.5-ph*1.0+q*.8+s.w*7.)*smoothstep(0.,1.4,t);float d=abs(e.x-x)-w*.020*(1.-t/L*.6),m=cv(max(d,max(e.y,-e.y-L*w)),px);float bd=.45+.55*smoothstep(.55,1.,sin(t*7.-ph*2.));c+=T*(body*.8+kin*.6+rimL*.6+glow_*.30*bd)*m*(1.-t/L)*1.2;}
  for(int j=0;j<3;j++){float q=float(j)-1.,t=clamp(-e.y/w,0.,3.),L=2.1+.5*fract(s.w*3.+q*.4),x=q*W*.24+w*.13*sin(t*2.1-ph+q*2.)*t*.6,fr=w*(.17-.05*t)*(1.+.5*sin(t*15.-ph*2.+q));float d=max(abs(e.x-x)-fr,max(e.y-w*.1,-e.y-L*w)),m=cv(d,px);if(m>0.){float ed=smoothstep(-w*.06,0.,d);c=mix(c,c*.6+mix(T,vec3(1.),.35)*(body+kin*.7+rimL*.5+glow_*(.16+.42*ed)),m*(.80-.22*t));}}
  /* the bell */
  float y=e.y/H,rr=W*(y>0.?pow(max(0.,1.-y*y),.46):1.-.10*y*y*9.*.3),lob=w*.055*(.5+.5*cos(e.x/W*19.)),d=max(abs(e.x)-rr,max(e.y-H,-e.y-w*.24*arc01(e.x/W)-lob)),m=cv(d*.9,px);
  if(m>0.){float u=clamp(e.x/max(rr,1e-4),-1.,1.),z=arc01(u),ed=smoothstep(-w*.24,0.,d),rib=pow(.5+.5*cos(asin(u)*8.+3.14),6.)*smoothstep(-.15,.25,y);vec3 bc=c*mix(vec3(1.),T,.55)*.62+T*(body+kin)*(.35+.6*ed)+rimL*T*(.3+.9*ed*max(y+.3,0.));
    vec2 ov=vec2(abs(u)*z,y-.30);float org=max(smoothstep(.05,.0,abs(length((ov-vec2(.13,-.02))*vec2(1.25,1.))-.115)-.028)*step(-.10,ov.y),smoothstep(.05,.0,abs(length((ov-vec2(.40,.0))*vec2(1.7,1.))-.115)-.028)*step(-.10,ov.y));
    bc+=glow_*(T*(.12+.75*ed*ed+.30*rib)+mix(T,vec3(1.,.9,.8),.4)*org*.85+T*.55*exp(-dot(ov,ov)*5.));bc+=glow_*mix(T,vec3(1.),.5)*.7*smoothstep(w*.075,.0,abs(e.y+w*.17*arc01(e.x/W)))*(.55+.45*cos(e.x/W*19.));
    bc+=(body+kin*.6+rimL*1.4+.004+min(on,1.5)*T*.10)*1.1*pow(max(0.,1.-length((vec2(u,y)-vec2(-.42,.55))*vec2(1.3,1.9))*1.7),2.);c=mix(c,bc,m);}`,
    place(k, n, c) { const W = winHalf(), x = c.u * 2 * c.hw * .90, out = Math.abs(x) - W - .22, w = .085 + .035 * c.s; return { x: x + .05 * Math.sin(c.t * .17 + k * 2), y: .36 + .10 * c.r + (out > 0 ? .5 + 1.5 * c.s : 0) + .035 * Math.sin(c.t * (1.05 + .25 * c.r) * .5 + k), z: k % 2 ? .62 : .34, w }; },
    enter(p, e, k) { const s = e * 3, st = Math.min(1, (Math.floor(s) + ease((s % 1) * 1.7)) / 3); p.y = mixN(-p.w * 1.4, p.y, st); p.x += Math.sin(e * 5 + k) * .10 * (1 - e); } },

  /* CENSER: it swings in out of the dark on a long chain, in great slow arcs that die away. Coals wake behind the piercings */
  censer: { n: 3, sound: 'candle', smoke: true, high: true, rise: 3.4, light: [.24, 0, 0], halo: [.0014, .010], reach: [3.4, 99, 2.2], common: LAMP_LIB, links: FOOT(1.), colour: () => [1.1, .42, .12],
    draw: `
  float A=(P.y<.5?1.-smoothstep(.9,1.,s.y):1.)*(.055+1.15*pow(1.-s.y,1.4))*sin(uTime*1.55+s.w*6.2832);if(abs(e.x)>w*2.4&&s.y>.999&&e.y<w*8.)return;vec2 b=rot(-A)*e;float Y=b.y/w,X=b.x/w,pw=px/w;vec3 gd=vec3(.78,.46,.14);
  /* chain, ring, and the three it hangs by */
  if(Y>3.2){if(P.y<.5&&s.y>.97)return;float t=b.y/(w*.42),lk=fract(t)-.5,sd=mod(floor(t),2.),d=sd<.5?abs(sbox(vec2(b.x,lk*w*.42),vec2(w*.10,w*.25),w*.09))-w*.035:abs(b.x)-w*.04;c=mix(c,gd*((body+kin)*(1.+.9*sd)+rimL)+min(on,1.5)*gd*G*.10*exp(-(Y-3.2)*.3),cv(d,px));}
  else if(Y>.3){for(int j=0;j<3;j++){float q=float(j)-1.;float d=sseg(vec2(X,Y),vec2(q*.86,.42),vec2(q*.10,3.2)),t=fract(Y*3.3+q*.3)-.5;c=mix(c,gd*((body+kin)*(1.+1.2*step(0.,t))+rimL)+min(on,1.5)*gd*G*.22*exp(-(Y-.4)),cv(d-.045-.025*smoothstep(.1,.3,abs(t)),pw));}
    c=mix(c,gd*(body*1.8+kin*2.+rimL),cv(abs(length(vec2(X,Y-3.2))-.20)-.05,pw));}
  float r=Y>.42?.90*sqrt(max(0.,1.-pow((Y-.42)/1.05,2.)))*(1.-.18*smoothstep(.6,1.1,Y)):Y>.22?1.02:Y>-1.05?.96*sqrt(max(0.,1.-pow((Y-.22)/1.30,2.))):.20+.38*smoothstep(-1.08,-1.42,Y);
  float d=max(abs(X)-r,max(Y-1.46,-Y-1.44));d=min(d,length(vec2(X,Y-1.60))-.17);float m=cv(d*.9,pw);
  if(m>0.){float u=clamp(X/max(r,.05),-1.,1.),as=asin(u);vec3 mt=metal(gd,u,Y>.42?.35:Y>.22?.6:-.1,on*.35,G,body);mt*=1.-.6*(smoothstep(.05,.0,abs(Y-.22))+smoothstep(.05,.0,abs(Y-.42)));
    /* pierced work: gothic lights above, roundels below, coals behind */
    vec2 q=vec2(fract(as*2.23+.5)-.5,Y);float wn=Y>.42?max(abs(q.x)-.27,length(vec2(abs(q.x)+.18,max(q.y-.72,0.)))-.46):9.;wn=max(wn,.55-Y);wn=max(wn,Y-1.14);float ho=length(vec2((fract(as*3.18)-.5)*.72,Y+.12))-.15;ho=min(ho,length(vec2((fract(as*3.18+.5)-.5)*.72,Y+.52))-.10);float cut=smoothstep(.04,-.02,min(wn,ho));
    float cl=N(vec2(as*.35+s.w,Y*.4-uTime*.03)).b;vec3 co=mix(vec3(.9,.10,.01),vec3(3.2,1.5,.35),smoothstep(.38,.70,cl))*(.35+.65*arc01(u))*min(on,1.9)+vec3(.02,.012,.01);mt=mix(mt,co,cut);mt+=G*gd*min(on,1.6)*.45*smoothstep(.16,.0,abs(min(wn,ho)-.03))*(1.-cut);c=mix(c,mt,m);}
  /* a thread of incense */
  if(on>.1&&soft<.5){float t=e.y/w-1.7;if(t>0.&&t<9.){float x=.55*sin(t*.9-uTime*1.1+s.w*9.)*min(t*.35,1.)+.25*sin(t*2.1-uTime*1.7)*min(t*.2,1.)-A*3.*min(t*.4,1.),wd=.05+.10*t;c+=(rimL*.5+kin*.35+body*.6)*min(on,1.)*.30*exp(-pow((e.x/w-x)/wd,2.))/(1.+t*.55)*smoothstep(9.,4.,t)*smoothstep(0.,.5,t);}}`,
    place(k, n, c) { const W = winHalf(), T = skyline(.5), wide = c.hw > W * 1.42, sd = k % 2 ? 1 : -1; if (!wide && headroom() < .55) return { x: (k - (n - 1) / 2) / Math.max(1, n - 1) * 2 * c.hw * .78, y: .118 * 1.46, z: k % 2 ? .62 : .36, w: .118, top: T + .4 }; return wide ? { x: sd * Math.min(W + .42 + .62 * (k >> 1), c.hw * 1.02), y: Math.min(T - .75, 2.62) - .34 * (k >> 1), z: .5, w: .130, top: T + .4 } : { x: k === 1 ? 0 : (k ? 1 : -1) * c.hw * .80, y: k === 1 ? Math.min(T - .34, 3.42) : Math.min(T - .62, 3.08), z: .5, w: .118, top: T + .4 }; },
    enter(p, e, k, c) { const L = (p.top - p.y) * mixN(.35, 1, ease(e * 1.7)), still = p.y < .5 ? 1 - part(e, .9, 1) : 1, A = still * (.055 + 1.15 * Math.pow(1 - e, 1.4)) * Math.sin(c.t * 1.55 + c.s * TAU); p.y = p.top - L * Math.cos(A); p.x += L * Math.sin(A) * (Math.abs(p.x) < .1 ? .6 : 1); } },

  /* MOON: moonrise, seven times over. They come up amber and huge from below the edge of the floor, and pale as they climb; lighting one lets it wax */
  moon: { n: 5, sound: 'world', inOrder: true, rise: 3.0, light: [.13, 0, 0], halo: [.0007, .014], reach: [2.4, 2.4, 99], common: LAMP_LIB, links: FOOT(.9), colour: () => [.92, .95, 1.10],
    draw: `
  float R=w*(1.+.55*(1.-s.y))*(1.+.025*s.z),l=length(e);float m=cv(l-R,px)*step(0.,h.y);vec3 am=mix(vec3(1.25,.52,.16),vec3(1.),smoothstep(.35,1.,s.y));
  if(m>0.){vec3 n=vec3(e/R,arc01(l/R));vec2 q=rot(.35)*n.xy/(1.+n.z*.55)+s.w*0.;vec4 a=N(q*.42+vec2(.31,.17)),b2=N(q*1.5+.4);float sea=smoothstep(.50,.60,a.b*.75+b2.b*.25)*(1.-.4*smoothstep(-.1,.7,-q.y));float v=.86+.22*b2.b-.40*sea;vec2 sl=(b2.rg-.5)*.5;
    for(int j=0;j<2;j++){float f=j==0?3.6:7.5;vec2 g=q*f+float(j)*3.3,ci=floor(g);float cr=h1(ci+2.);if(cr<.45)continue;vec2 of=(h2(ci+5.)-.5)*.45,cd=fract(g)-.5-of;float rr=.12+.20*fract(cr*7.),dd=length(cd)/rr;sl+=cd/rr*smoothstep(1.15,.8,dd)*.65/(1.+float(j)*.5);v+=.16*smoothstep(.22,.0,abs(dd-1.05))-.10*smoothstep(1.,.6,dd);if(j==0&&cr>.90)v+=.22*smoothstep(3.6,1.,dd)*pow(.5+.5*sin(atan(cd.y,cd.x)*11.+cr*9.),3.);}
    /* the terminator sweeps across as it is lit */
    float full=(P.x-uP.x)/max(uHalf,.6),ang=mix(mix(full*.4,sign(full+.001)*2.45,smoothstep(.5,1.,s.y)),clamp(full*1.35,-2.3,2.3),clamp(on,0.,1.));vec3 L=normalize(vec3(sin(ang),.16,cos(ang)));vec3 nn=normalize(n+vec3(sl,0.)*.55);float dl=smoothstep(-.03,.34,dot(nn,L))*smoothstep(-.12,.10,dot(n,L));
    vec3 mc=v*vec3(.80,.80,.84)*((body+kin)*(.40+.35*n.z)+rimL*.5)+v*am*vec3(.98,.96,.92)*dl*(.10+min(on,1.8)*.52+.75*(1.-smoothstep(.45,1.,s.y)))*(.70+.40*n.z);mc+=vec3(.5,.6,.9)*pow(1.-n.z,3.)*(.05+rimL*.5);c=mix(c,mc,m);}
  /* the finest gold ring round it, like a setting */
  float rg=abs(l-R*1.16)-max(w*.018,px*.4);c=mix(c,vec3(.80,.50,.18)*((body+kin)*1.6+rimL*1.5+min(on,1.6)*.40*(.5+.5*e.y/R)),cv(rg,px)*smoothstep(.82,1.,s.y)*step(0.,h.y));float bd=length(e-vec2(0.,R*1.16))-w*.055;c=mix(c,vec3(.95,.66,.28)*((body+kin)*2.+rimL*2.+min(on,1.6)*.7),cv(bd,px)*smoothstep(.85,1.,s.y));`,
    place(k, n, c) { const a = Math.abs(c.u) * 2; return { x: c.u * 2 * c.hw * .90, y: .20 + .17 * a * a + .010 * Math.sin(c.t * .5 + k * 1.3), z: .40, w: .088 + .030 * (1 - a) }; }, enter(p, e) { p.y = mixN(-p.w * 1.8, p.y, 1 - Math.pow(1 - e, 1.6)); } },

  /* PAPERBOAT: a sheet of music comes down on the air, lands on the water, and folds itself into a boat around a stub of candle */
  paperboat: { n: 6, sound: 'paper', smoke: true, afloat: true, rise: 3.2, light: [.22, 0, .3], halo: [.0010, .006], reach: [2.5, 2.3, 3], common: LAMP_LIB + `
float tri2(vec2 p,vec2 a,vec2 b,vec2 c_,vec2 d_){vec2 e0=b-a,e1=c_-b,e2=d_-c_,e3=a-d_;float s_=1.;vec4 o=vec4(e0.x*(p.y-a.y)-e0.y*(p.x-a.x),e1.x*(p.y-b.y)-e1.y*(p.x-b.x),e2.x*(p.y-c_.y)-e2.y*(p.x-c_.x),e3.x*(p.y-d_.y)-e3.y*(p.x-d_.x))/max(vec4(length(e0),length(e1),length(e2),length(e3)),vec4(1e-3));return -min(min(o.x,o.y),min(o.z,o.w));}
/* ruled staves with notes on them */
float score(vec2 q,float r){float y=q.y*2.6,l=floor(y),f=fract(y);float st=0.;for(int i=0;i<5;i++)st=max(st,smoothstep(.022,.0,abs(f-.28-.11*float(i))));float x=q.x*5.+l*.37,xi=floor(x),h=fract(sin(xi*12.7+l*5.1+r*9.)*437.5);vec2 nt=vec2(fract(x)-.5,f-.28-.055*floor(h*8.));float n=smoothstep(.02,-.02,length(nt*vec2(.55,1.)*mat2(.95,.3,-.3,.95))-.065)+smoothstep(.03,.0,abs(nt.x-.11))*step(0.,nt.y)*step(nt.y,.30);return max(st*.45,n*step(.25,h));}`,
    links: FOOT(1.5), colour: () => WARM,
    draw: `
  float g=s.y,fd=smoothstep(.52,.88,g),fl=1.-smoothstep(.0,.50,g),yw=h.y;vec2 q=rot((1.-fd)*.5*sin(g*15.+s.w*6.)*fl+.045*sin(uTime*.8+s.w*20.)*fd)*(e+vec2(0.,w*.5))/w;float pw=px/w;q.y/=mix(.55+.40*abs(sin(g*12.+s.w*3.)),1.,smoothstep(.45,.6,g));
  vec3 pp=vec3(.92,.87,.74);float gl=min(on,1.8);
  /* the peak behind, the flame, then the hull in front */
  float dS=tri2(q,mix(vec2(-1.1,.0),vec2(-.78,.10),fd),mix(vec2(1.1,.0),vec2(.78,.10),fd),mix(vec2(1.1,.85),vec2(.03,1.42),fd),mix(vec2(-1.1,.85),vec2(-.03,1.42),fd)),mS=cv(dS,pw)*step(0.,yw);
  if(mS>0.){float cr=smoothstep(.10,.0,abs(q.x))*fd,sd=q.x<0.?1.:mix(1.,.72,fd);vec3 a=pp*((body+kin)*(1.05*sd)+rimL*.9*sd)*(1.-.62*score(q*.9+.3,s.w));a+=gl*vec3(1.3,.66,.24)*exp(-dot(q-vec2(0.,.25),q-vec2(0.,.25))*1.5)*(1.-.35*score(q*.9+.3,s.w))*fd;a*=1.-.28*cr;c=mix(c,a,mS);}
  if(fd>.3&&yw>0.)stub(e+vec2(0.,w*.18-w*.32*(fd-1.)),w*.20,w*.30,on*step(.9,fd),G,s.z,s.w,body,px,soft,c);
  float dH=tri2(q,mix(vec2(-1.1,-.85),vec2(-.92,-.52),fd),mix(vec2(1.1,-.85),vec2(.92,-.52),fd),mix(vec2(1.1,.0),vec2(1.62,.44),fd),mix(vec2(-1.1,.0),vec2(-1.62,.44),fd)),lip=.10*fd*smoothstep(1.6,.2,abs(q.x));dH=max(dH,q.y-.44+lip*2.6*fd-.0);float mH=cv(dH,pw)*step(0.,yw);
  if(mH>0.){float ty=(q.y+.52)/.96,fa=mix(1.,abs(q.x)>.72*(1.-ty*.2)+.35?.70:1.,fd);vec3 a=pp*((body+kin)*(.62+.5*ty)*fa+rimL*(.35+.6*ty)*fa)*(1.-.66*score(q*.9+vec2(.3,-.2),s.w));a+=gl*vec3(1.2,.52,.15)*(.10+.95*exp(-dot((q-vec2(0.,.35))*vec2(.85,1.3),(q-vec2(0.,.35))*vec2(.85,1.3))*1.25))*fa*(1.-.40*score(q*.9+vec2(.3,-.2),s.w));a*=1.-.25*smoothstep(.05,.0,abs(abs(q.x)-.35-.72*(1.-ty*.2)))*fd;a+=pp*(rimL+gl*.25*G)*smoothstep(-.07,0.,dH)*.6;a=mix(a,a*vec3(.55,.62,.68),smoothstep(-.28,-.42,q.y)*fd);c=mix(c,a,mH);}`,
    place(k, n, c) { const q = ((k * .618 + .3 + c.s * .06) % 1) - .5; return { x: q * 1.74 * c.hw + .07 * Math.sin(c.t * .11 + k * 2), y: .125 + .008 * Math.sin(c.t * .9 + k * 2), z: .42 + 1.8 * (k + .3 + .4 * c.r) / n + .05 * Math.cos(c.t * .09 + k), w: .125 }; },
    enter(p, e, k) { const f = 1 - ease(e / .50); p.y += f * 2.1; p.x += Math.sin(e * 15 + k * 2) * .30 * f; if (e > .5) p.y -= .05 * Math.exp(-(e - .5) * 14) * Math.sin((e - .5) * 34); } },

  /* CANDELABRA: brought in from the wings at a walking pace, by nobody. Whoever it is sets it down and lets go */
  candelabra: { n: 3, sound: 'candle', smoke: true, rise: 4.2, light: [.34, 0, .8], halo: [.0012, .0050], reach: [5.6, 4.2, 99], common: LAMP_LIB, links: FOOT(2.0), colour: () => WARM,
    draw: `
  float g=s.y,wk=1.-smoothstep(.72,.86,g),air=P.y-w*11.2;vec2 b=rot(.05*wk*sin(uTime*5.5+s.w*9.))*vec2(e.x,e.y+w*11.2)/w;float X=b.x,Y=b.y,pw=px/w,ax=abs(X);vec3 sv=vec3(.60,.58,.56);
  /* foot, stem and its turnings */
  float r=Y<.5?2.3-1.1*smoothstep(.12,.5,Y):Y<1.6?mix(1.2,.34,smoothstep(.5,1.5,Y)):.28;r+=.42*exp(-pow((Y-3.1)*1.6,2.))+.26*exp(-pow((Y-2.1)*3.4,2.))+.38*exp(-pow((Y-6.0)*2.,2.))+.18*exp(-pow((Y-4.4)*3.,2.));float d=max(ax-r,max(Y-8.0,-Y-.22*arc01(X/2.3)*2.3));
  /* the arms: an S each side */
  float an=9.;{vec2 q=vec2(ax,Y);float a1=length(q-vec2(1.55,5.9));an=abs(a1-1.35);an=q.y>5.9+.25?9.:an;an=min(an,sseg(q,vec2(2.92,5.95),vec2(3.15,6.7)));float cu=abs(length(q-vec2(1.62,5.55))-.62);an=min(an,(q.y<5.6||q.x<1.5)?cu+.04:9.);an-=.17;}
  float D=min(d,an);float m=cv(D,pw);if(m>0.){float u=d<an?clamp(X/r,-1.,1.):clamp(an/.17+.3,-1.,1.);float gv=smoothstep(.06,.0,abs(Y-.5))+smoothstep(.06,.0,abs(Y-1.62))+smoothstep(.06,.0,abs(Y-2.6))+smoothstep(.06,.0,abs(Y-6.6));c=mix(c,metal(sv*(1.-.7*gv)*(.80+.35*N(b*.13).b),u,Y<.5?.7:.1,on*1.5,G,body),m);}
  for(int j=0;j<3;j++){float q=float(j)-1.,top=j==1?8.0:6.9;vec2 v=vec2(X-q*3.15,Y-top);float cp=max(abs(v.x)-(1.05-.45*smoothstep(.1,-.42,v.y)),max(v.y-.10,-v.y-.45));c=mix(c,metal(sv,clamp(v.x,-1.,1.),.2,on*1.4,G,body),cv(cp,pw));
    float ln=(j==1?3.2:2.7)*(.72+.35*fract(s.w*5.+q*.37));stub(vec2(v.x,v.y-ln)*w,w*.62,ln*w,on*(j==1?1.:.92),G,s.z*(j==1?1.:.6),fract(s.w+q*.31),body,px,soft,c);}`,
    place(k, n, c) { const W = winHalf(), a = Math.abs(c.u) * 2, w = .034 + .004 * c.s; return { x: Math.sign(c.u || .01) * (a < .1 ? 0 : Math.pow(a, .7) * c.hw * .86), y: w * 11.2, z: a < .1 ? .62 : .36, w }; },
    enter(p, e, k, c) { const g = Math.min(1, e / .74), q = 1 - g * (2 - g) * .5 - g * .5, sd = Math.abs(p.x) < .05 ? (k % 2 ? 1 : -1) : Math.sign(p.x), up = 1 - ease((e - .72) / .16); p.x += sd * q * (c.hw * 1.15 + .5); p.y += up * (.26 + .028 * Math.abs(Math.sin(c.t * 2.75 + c.s * 9))) - .012 * Math.sin(ease((e - .86) / .1) * Math.PI); } },

  /* PEARL: the sand stirs, and an oyster works its way out of it and coughs up a bubble. It opens when it is lit */
  pearl: { n: 5, sound: 'crystal', rise: 2.6, light: [.16, 0, .2], halo: [.0010, .010], reach: [1.9, 2.6, 99], common: LAMP_LIB, links: FOOT(1.7), colour: k => [[1.0, .86, .82], [.82, .92, 1.05], [1.0, .80, .95], [.86, 1.0, .92]][k % 4],
    draw: `
  float g=s.y,up_=pop(clamp(g*1.35-.12,0.,1.)),op=mix(.10,1.,clamp(on*1.05,0.,1.))*(1.+.12*s.z)*smoothstep(.5,.9,g);float X=e.x/w,Y=(h.y-w*.10)/w+(1.-up_)*1.1,pw=px/w,jig=.03*sin(g*70.)*step(g,.9)*step(.02,g);X+=jig;
  float an=atan(X,max(Y+.12,.001)),rib=.5+.5*cos(an*17.);
  /* lid: the shell seen from inside, tipping back as it opens */
  {float hh=mix(.34,1.42,op),fy=(Y-.34)/hh,rr=length(vec2(X/1.22,fy)),al=atan(X/1.22,fy+.14),rb=.5+.5*cos(al*17.),d=(rr-1.-.045*rb)*min(hh,1.),m=cv(max(d,-(Y-.30)),pw)*step(0.,h.y);if(m>0.){vec3 na=.62+.22*rainbow(rr*1.4+al*.35+s.w+N(vec2(al*.2,rr*.4)).b*.6);na*=mix(.70,1.08,rb*smoothstep(.2,1.,rr));vec3 o_=turned(vec3(.34,.30,.33)*(.6+.6*rb),X/1.3,.3,.05,body);
      vec3 in_=na*((body+kin)*(.8+.4*fy)+rimL*.5)+min(on,1.8)*G*na*(.10+.55*exp(-dot(vec2(X,Y-.62),vec2(X,Y-.62))*1.1));in_=mix(in_,o_+min(on,1.6)*G*.12,smoothstep(.90,.96,rr));c=mix(c,in_,m);}}
  /* the pearl */
  {vec2 v=vec2(X,Y-.52-.05*op);float R=.36,l=length(v),m=cv(l-R,pw)*step(0.,h.y)*smoothstep(.15,.5,op);if(m>0.){vec3 n=vec3(v/R,arc01(l/R));vec3 ir=.80+.20*rainbow(n.y*.5+n.x*.3+n.z*.7+uTime*.03);vec3 pc=G*ir*((body+kin)*(.5+.7*n.z+.4*n.y)+rimL*(.4+.8*max(n.y,0.)))+min(on,1.9)*G*ir*(.50+.80*pow(n.z,1.5))+(body*2.+rimL+min(on,1.6)*.75+.01)*pow(max(dot(n,normalize(vec3(-.45,.6,.66))),0.),24.);c=mix(c,pc,m);}}
  /* lower shell, and barnacles on it */
  {float yy=(Y+.02)/.52,rx=1.26*sqrt(max(0.,1.-pow(max(-yy+.0,0.)*0.+clamp(1.-(yy+.1)/1.1,0.,1.),2.4))),fl=.05*cos(asin(clamp(X/1.26,-1.,1.))*13.),d=max(abs(X)-rx,max(-Y-.06,Y-.44-fl)),m=cv(d*.9,pw)*step(0.,h.y);if(m>0.){float u=clamp(X/max(rx,.05),-1.,1.),rb=.5+.5*cos(asin(u)*13.);vec3 a=turned(vec3(.36,.32,.35)*(.55+.65*rb)*(.8+.5*N(vec2(u*.3+s.w,Y*.4)).b)*mix(1.,.6,smoothstep(.1,.0,abs(fract(Y*5.+.08*rb)-.5)-.36)),u,.25,.06,body)+min(on,1.7)*G*(.05+.55*smoothstep(.20,.48,Y-fl)*rb)*op;a=mix(a,vec3(.72,.68,.64)*((body+kin)*1.2+rimL+min(on,1.6)*G*.5*op),smoothstep(-.09,-.03,Y-.44-fl));c=mix(c,a,m);}}
  /* sand sliding off it, and the bubble */
  {float sd=ell(vec2(e.x,h.y-w*.12),w*(1.25+.5*sin(clamp(g*1.4,0.,1.)*3.1416)),.17)+w*.05*sin(e.x*70.+s.w*20.);c=mix(c,vec3(.62,.50,.34)*(.8+.3*N2(e*3.).b)*((body+kin)*.9+rimL*.4)+min(on,1.5)*G*.10,cv(sd,px)*step(0.,h.y)*smoothstep(.0,.08,g)*.92);}
  for(int j=0;j<3;j++){float q=float(j),t=clamp(max((g-.62-.07*q)*3.2,s.z>.02?(1.-s.z)*1.1-.1*q:-1.),0.,1.);if(t<=0.||t>=1.)continue;vec2 v=e-vec2(w*(.25*sin(t*9.+q*2.)+.2*(q-1.)),w*(-.2+2.4*t));float l=length(v)-w*(.13-.03*q);c+=(rimL*2.+body*2.+kin+min(on,1.5)*G*.5)*(cv(abs(l)-px*.5,px)*.7+.12*cv(l,px))*sin(t*3.14);}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2, w = .115 + .035 * c.r; return { x: Math.sign(c.u || .01) * Math.pow(a, .92) * c.hw * .88, y: w * .85, z: k % 2 ? .62 : .36, w }; }, enter() {} },

  /* FOOTLIGHT: small traps open in the boards and brass fans spread, rib by rib, each in front of its own flame */
  footlight: { n: 7, sound: 'bulb', inOrder: true, rise: 1.8, light: [.20, 0, .3], halo: [.0010, .0070], reach: [1.7, 1.9, 99], common: LAMP_LIB, links: FOOT(1.5), colour: () => [1.05, .60, .24],
    draw: `
  float g=s.y,rs=smoothstep(.12,.45,g),op=pop(clamp((g-.42)*1.9,0.,1.));float X=e.x/w,Y=(h.y-w*.16)/w,pw=px/w;vec3 br=vec3(.82,.49,.16);
  /* the trap, its lid thrown back */
  {float d=ell(vec2(X,Y+.02),1.15*smoothstep(0.,.12,g),.13);c=mix(c,vec3(.008),cv(d,pw)*step(0.,h.y));}
  float yb=mix(-1.7,.16,rs);vec2 v=vec2(X,Y-yb);float l=length(v),an=atan(v.x,v.y),sp=mix(.10,1.32,op),ra=an/sp;
  if(abs(ra)<1.12&&l<1.62&&h.y>0.){float k=ra*4.5,f=fract(k)-.5,ci=(floor(k)+.5)/4.5,R=1.42-.10*abs(f)*abs(f)*4.+.0*ci,rw=sp/4.5*l,d=max(l-R,(abs(ra)-1.)*sp*l);float m=cv(d,pw);if(m>0.){float cv_=cos(f*3.1416),ed=smoothstep(.10,.03,abs(abs(f)-.5)*rw*2.);
      vec3 a=br*((body+kin)*(.35+.9*cv_*(f<0.?1.2:.7))+rimL*(.25+.8*smoothstep(1.,1.42,l)));a+=min(on,1.9)*br*vec3(1.35,1.,.75)*(.05+1.15*exp(-pow((l-.55)*1.7,2.)))*(.15+.85*cv_);a*=1.-.86*ed;a+=br*(kin+body+rimL+min(on,1.6)*.5)*smoothstep(-.09,-.02,d)*.8;c=mix(c,a,m);}}
  /* burner and flame */
  c=mix(c,metal(br*.8,clamp(v.x/.20,-1.,1.),.2,on,G,body),cv(max(abs(v.x)-.20+.06*smoothstep(.0,.3,v.y),max(v.y-.34,-v.y-1.8)),pw)*step(0.,h.y));
  flame(vec2(v.x,v.y-.36)*w,w*1.05,on*step(.6,op),s.z,s.w,px,soft,c);
  /* a low guard rail in front, polished by hands */
  {float d=sseg(vec2(X,Y),vec2(-1.25,.04),vec2(1.25,.04))-.085;c=mix(c,metal(br,clamp((Y-.04)/.085,-1.,1.)*-.9,.3,on*.6,G,body),cv(d,pw)*step(0.,h.y)*smoothstep(.1,.3,g));}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2; return { x: c.u * 2 * c.hw * .95, y: .115, z: .34 + .10 * (1 - a * a), w: .105 }; }, enter() {} },

  /* PLANET: small enamelled worlds that ride the brass rings of the observatory. They swing round from behind the foot of the window and slow into their places */
  planet: { n: 6, sound: 'world', rise: 3.6, light: [.15, 0, 0], halo: [.0007, .008], reach: [2.7, 2.7, 2.7], common: LAMP_LIB, links: FOOT(.1), colour: k => [[1.1, .60, .30], [.42, .72, 1.15], [1.1, .82, .45], [.45, 1.0, .80], [1.0, .42, .38], [.75, .58, 1.15]][k % 6],
    draw: `
  float l=length(e),R=w*(1.+.04*s.z);int ty=i%3;vec3 br=vec3(.85,.58,.24);vec2 out_=normalize(P.xy-vec2(uP.x,uP.y-uP.z*.5)),tg=vec2(out_.y,-out_.x);
  /* the collar that grips the ring, and an arm with a counterweight */
  {vec2 v=vec2(dot(e,tg),dot(e,out_))/w;float pw=px/w,d=sbox(v,vec2(1.42,.16),.10);d=min(d,sbox(vec2(abs(v.x)-1.42,v.y),vec2(.13,.27),.08));d=min(d,sseg(v,vec2(0.,.9),vec2(0.,1.85))-.055);d=min(d,length(v-vec2(0.,2.02))-.20);c=mix(c,metal(br,clamp(v.y*2.5,-1.,1.)*-.8,.25,on,G,body*1.4),cv(d,pw));}
  vec2 rq=rot(-.38)*e;float rl=length(rq*vec2(1.,3.3)),rm=0.;vec3 rc=vec3(0);if(ty==0){rm=cv(abs(rl-R*1.72)*.5-R*.13,px);rc=metal(mix(br,G,.25),.35-.8*(rl/R-1.72)*2.,.2,on,vec3(1.),body*1.5);if(rq.y>0.)c=mix(c,rc,rm);}
  float m=cv(l-R,px);if(m>0.){vec3 n=vec3(e/R,arc01(l/R));vec2 t=rot(-.38)*n.xy;float lo=asin(clamp(t.x/max(arc01(t.y),.02),-1.,1.))+uTime*.05+s.w*6.,la=t.y;vec4 a=N(vec2(lo*.16,la*.35+s.w));float ln=9.;vec3 al;
    if(ty==0){float b=la*4.2;al=mix(G,pow(G,vec3(2.)),step(.5,fract(b)));ln=abs(fract(b+.5)-.5)/4.2;}else if(ty==1){float b=la*3.+.35*sin(lo*3.+la*4.);al=mix(mix(G,vec3(1.,.95,.85),.55),pow(G,vec3(1.8)),step(.5,fract(b)));ln=min(abs(fract(b)-.5),.5-abs(fract(b)-.5))/3.4;}else{float b=a.b;al=mix(pow(G,vec3(2.2)),mix(G,vec3(1.,.95,.8),.35),smoothstep(.50,.515,b));ln=abs(b-.508)*1.3;}
    vec3 L=normalize(vec3(-.45,.55,.70));vec3 pc=al*((body+kin)*(.35+.9*max(dot(n,L),0.))+rimL*(.3+.7*max(n.y,0.)))+min(on,1.9)*pow(al,vec3(1.25))*(.45+.85*pow(n.z,1.4));pc=mix(pc,br*((body+kin)*1.2+rimL+min(on,1.6)*.55),smoothstep(.030,.012,ln));
    pc+=(body*2.+kin+rimL*1.4+min(on,1.5)*.35)*pow(max(dot(n,normalize(vec3(-.42,.52,.74))),0.),40.);pc*=mix(1.,.45,smoothstep(.85,1.,l/R));c=mix(c,pc,m);}
  if(ty==0&&rq.y<=0.)c=mix(c,rc,rm);
  if(ty==2){float a=uTime*.7+s.w*9.;vec2 v=e-vec2(cos(a)*1.65,sin(a)*.62)*w;if(sin(a)<0.||l>R){vec2 k=v/(w*.24);float z=arc01(length(k));c=mix(c,vec3(.80,.78,.74)*((body+kin)*(.4+z)+rimL+min(on,1.7)*G*(.3+.5*z)),cv(length(v)-w*.24,px));}}`,
    place(k, n, c) { const W = winHalf(), wide = c.hw > W + .30, P = Math.min(2.4, 2.9 / (W * 2 / Math.min(2.4, 2.9)) || 2.4), off = k % 2 ? .46 : .30, dr = c.t * .0011 * (k % 2 ? 1 : 1.6), at = wide ? (k + .5) / n + dr : (k % 3 === 2 ? .5 + .14 * Math.sin(k * 2.2 + c.t * .017) : -.165 + .33 * ((k * .618 + .2 + c.t * .0016) % 1)); return { at, off, x: 0, y: 0, z: .06, w: .062 + .020 * c.r }; },
    enter(p, e, k) { const g = 1 - Math.pow(1 - e, 2.4), sd = k % 2 ? 1 : -1, from = p.at + sd * ((((.5 - p.at) * sd) % 1 + 1) % 1), u = ((mixN(from, p.at, g)) % 1 + 1) % 1, q = typeof ringAt === 'function' ? ringAt(u, p.off) : { x: Math.sin(u * TAU) * (winHalf() + p.off), y: 1.66 + Math.cos(u * TAU) * (1.2 + p.off) }; p.x = q.x; p.y = q.y; } },

  /* BOOKLAMP: an untidy pile of old books drops into place one after another, and a reading lamp unfolds on top of it */
  booklamp: { n: 3, sound: 'bulb', rise: 3.0, light: [.26, 0, -.3], halo: [.0010, .0070], reach: [2.4, 8, 99], common: LAMP_LIB, links: FOOT(1.9), colour: () => [1.05, .62, .24],
    draw: `
  float g=s.y,pw=px/w,X=e.x/w,Yf=h.y/w-.18,Hk=2.25+1.05*fract(s.w*7.3),st=P.y/w-Hk+.17-.18,nb=max(floor(st/.40+.5),2.),bh=st/nb,on1=min(on,1.8),ls=st;vec3 ivory=vec3(.80,.72,.56);
  /* books */
  for(float j=0.;j<6.;j++){if(j>=nb)break;float r1=fract(s.w*11.+j*.618),r2=fract(s.w*5.+j*.377),ar=clamp((g-.02-j*.40/nb)*6.5,0.,1.),dy=pow(1.-ar,2.)*7.;if(ar<=0.)continue;float hw_=1.30+.42*r1,cx=(r2-.5)*.50,y=Yf-j*bh-dy;vec2 v=vec2(X-cx,y-bh*.5);float t=bh*.5*(.93+.07*r1),d=sbox(v,vec2(hw_,t),.05),m=cv(d,pw);if(m<=0.)continue;bool sp=r1>.42;float fl=r2<.5?-1.:1.;
    vec3 le=r1<.25?vec3(.34,.05,.05):r1<.5?vec3(.05,.17,.13):r1<.75?vec3(.07,.10,.24):vec3(.36,.22,.10);float u=v.x*fl/hw_,k=v.y/t;vec3 a;
    if(sp){float gd=max(smoothstep(.030,.012,abs(abs(u)-.80)),smoothstep(.022,.008,abs(abs(u)-.72)));vec2 ti=vec2(u*hw_/.10,k);gd=max(gd,step(abs(u),.44)*step(abs(k),.32)*step(.35,h1(vec2(floor(ti.x),j+floor(s.w*90.))))*step(abs(fract(ti.x)-.5),.34));float hub=smoothstep(.05,.02,abs(abs(u)-.55));a=turned(le*(1.+.6*hub),0.,k*.9,.0,body)*(1.-.35*k*k)+rimL*le*max(k,0.)*1.5+on1*G*le*(.25+.9*max(k,0.))*(1.-j/nb*.0)*1.2;a=mix(a,vec3(.95,.66,.22)*((body+kin)*1.3+rimL+on1*.42),gd);}
    else{float cov=step(.70,abs(k))+step(.93,abs(u));float pg=.78+.25*sin(v.y/bh*70.+sin(u*9.)*.6);a=cov>.5?turned(le,0.,k*.8,.0,body)+on1*G*le*(.2+.8*max(k,0.)):ivory*pg*((body+kin)*(.75+.3*k)+rimL*.4)+on1*G*ivory*pg*(.10+.18*(j+1.)/nb);}
    a*=mix(.35,1.,smoothstep(0.,.10,-d))*mix(.55,1.,smoothstep(-1.,-.4,k));c=mix(c,a,m);if(j==floor(nb*.5)){float rx=cx-fl*hw_*.55,rb=max(abs(X-rx-.06*sin(y*7.))-.07,max(y-bh*.4,-y-.55+.1*abs(X-rx)));c=mix(c,vec3(.55,.05,.06)*((body+kin)*1.3+rimL+on1*G*.5),cv(rb,pw)*step(0.,h.y));}}
  /* the lamp */
  float lg=clamp((g-.50)/.45,0.,1.);if(lg>0.){float Y=Yf-st-pow(1.-clamp(lg*3.,0.,1.),2.)*5.,tl=pop(clamp(lg*1.6-.35,0.,1.)),sh=pop(clamp(lg*1.7-.70,0.,1.)),H=mix(.5,Hk,tl),kd=fract(s.w*13.7);vec3 br=vec3(.82,.52,.18);
    float r=Y<.30?mix(.80,.30,smoothstep(.02,.28,Y)):.085+.07*exp(-pow((Y-H*.5)*6.,2.));float d=max(abs(X)-r,max(Y-H,-Y-.10*arc01(X/.8)));c=mix(c,metal(br,clamp(X/r,-1.,1.),Y<.3?.5:.0,on*1.3,G,body),cv(d,pw));
    c+=on1*vec3(4.2,2.6,1.1)*cv(length(vec2(X,Y-H+.12))-.17,pw)*step(.5,sh);
    vec2 v=rot((fract(s.w*5.3)-.5)*.62*sh)*vec2(X,Y-H);bool cone=kd>.60;float sw=(cone?1.28:1.62)*sh,sy=clamp((v.y+.16)/.98,0.,1.),rr=(cone?sw*mix(1.,.46,sy):sw*pow(max(0.,1.-pow(sy,2.1)),.62))+.12*step(sy,.999)*sh;d=max(abs(v.x)-rr,max(-v.y-.16,v.y-.82));float m=cv(d*.9,pw)*smoothstep(.02,.1,sh);if(m>0.){float u=clamp(v.x/max(rr,.05),-1.,1.),z=arc01(u);vec3 gg=kd<.60?vec3(.03,.30,.12):kd<.80?vec3(.62,.40,.17):vec3(.42,.055,.045);if(cone)gg*=.80+.35*abs(fract(asin(u)*4.2)-.5)*2.;vec3 a=turned(gg,u,.6*sy,.55,body)+on1*(gg*vec3(1.3,1.15,.8)*(.25+1.1*exp(-sy*3.0))*(.35+.65*z)+vec3(.95,.72,.30)*exp(-sy*11.)*.7);c=mix(c,a,m);}
    {float ld=ell(v+vec2(0.,.16),sw+.10*sh,.13);c=mix(c,on1*vec3(2.6,1.65,.75)*exp(-abs(X)*.7)+vec3(.80,.75,.62)*(body+kin)*.7,cv(ld,pw)*step(v.y,-.16+.02));c=mix(c,metal(br,clamp(X/max(sw,.1),-1.,1.),.4,on*1.4,G,body),cv(abs(ld)-.045,pw)*step(v.y,-.10));}
    c=mix(c,metal(br,clamp(X/.14,-1.,1.),.4,on,G,body),cv(length(v-vec2(0.,.90))-.13,pw)*smoothstep(.3,.6,sh));
    {vec2 q=vec2(X-.62*sh,v.y+.16);float t=clamp(-q.y/.85,0.,1.);c=mix(c,br*((body+kin)*1.6+rimL+on1*.5),cv(max(min(abs(q.x-.03*sin(uTime*1.7+t*3.))-.022,length(q+vec2(0.,.90))-.065),max(q.y,-q.y-1.)),pw)*step(.8,sh));}}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2, w = .080 + .010 * c.r, nb = 2 + Math.floor(c.s * 3.5); return { x: Math.sign(c.u || .01) * (a < .1 ? .02 : Math.pow(a, .75) * c.hw * .84), y: w * (2.26 + 1.05 * ((c.s * 7.3) % 1) + nb * .42), z: a < .1 ? .55 : .36, w }; }, enter() {} }
};
/* nothing a lamp draws may ever spoil the picture round it */
for (const L of Object.values(LAMP_ART)) L.draw = 'vec3 c0_=c;' + L.draw + '\nif(!(dot(c,c)<1e8))c=c0_;';
