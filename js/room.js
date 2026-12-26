/* The room engine. Rooms (rooms.js, rooms2.js) and lamps (lamps.js) only describe themselves; everything here is shared.
   Each frame costs little because the materials of wall, frame and floor are painted ONCE, finely and with real antialiasing, into two textures (pass "mat"),
   the light of the lamps is gathered at quarter size (pass "glow"), and the full-size pass only has to light what is already painted. */
const ROOM_LIB = `
#define N(q) texture(uN1,q)
#define N2(q) texture(uN2,q)
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
/* exact: hash2(a,b) in JavaScript gives the same number */
float hi(vec2 c){ivec2 v=ivec2(floor(c+.5));uint h=(uint(v.x)*0x9E3779B1u)^(uint(v.y)*0x85EBCA77u);h^=h>>15;h*=0x2C1B3C6Du;h^=h>>12;return float(h&0xFFFFu)/65535.;}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.31));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 rainbow(float t){return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67)));}
float caustic(vec2 p,float t){p=mod(p*3.2,6.2832)-250.;vec2 i=p;float c=1.;for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(p.x/(sin(i.x+k)/.005),p.y/(cos(i.y+k)/.005)));}c=1.17-pow(c/4.,1.4);return pow(abs(c),8.);}
struct Surf{vec3 al;vec3 n;float gloss;float mask;float id;};
`;
const ROOM_HEAD = `uniform sampler2D uN1,uN2,uE,uL,uRay,uM0,uM1,uI0,uI1;uniform highp sampler2DArray uB,uS;uniform float uTime,uA,uLod,uDark,uDay,uDap,uCau,uArr,uPix,uHalf;uniform int uN,uTugN,uTaps,uLite;
uniform vec4 uC[16],uCS[16],uPk[4],uTug[16],uTugA[16],uNote[6],uMus,uSd,uP;uniform vec3 uCC[16],uPkC[4],uPal[6],uArrM,uCam,uAmb,uRC;uniform vec2 uShift,uF,uRes,uRS,uRF;` + SEEN + `in vec2 uv;
vec2 toP(vec3 q){return vec2((q.x-uP.x)/uP.z+uA*.5,(uP.y-q.y)/uP.z);}
vec3 thru(vec2 p,float lod){if(p.x<-.02||p.y<-.02||p.x>uA+.02||p.y>1.02)return vec3(0);vec3 t=textureLod(uB,vec3(p/vec2(uA,1.),0.),lod).rgb;return t*t;}
float turn(vec2 a){return uArrM.x<.5?length(a-uArrM.yz)/.9:uArrM.x<1.5?1.-a.y:uArrM.x<2.5?a.x/uA:fract(sin(dot(a,vec2(91.7,47.3)))*4375.85);}
float came(vec2 a){return uArr>30.?1.:smoothstep(0.,.85,uArr-.45-turn(a)*2.6);}
vec3 mean(){vec3 t=textureLod(uB,vec3(.5,.5,0.),20.).rgb;return t*t*1.5+.006;}
vec3 look(){return normalize(vec3((uv*2.-1.)/uF+uShift,-1.));}
float H(){return uHalf;}
/* the companion windows further along the wall. uSd: half width, height, centre height, pitch. Gives which one, and where in it */
#ifndef SIDE_SKIP
#define SIDE_SKIP(i,sd) false
#endif
bool sideAt(vec2 w,out vec2 p,out float i,out float sd){
#if WIDE==1
  float u=abs(w.x)-uHalf-FRAME-.05;i=floor(u/uSd.w);sd=sign(w.x);p=vec2(9);if(u<0.||i>5.||SIDE_SKIP(i,sd))return false;p=vec2((u-(i+.5)*uSd.w)*sd/uSd.y+uSd.x/uSd.y,(uSd.z+uSd.y*.5-w.y)/uSd.y);return true;
#else
  p=vec2(9);i=0.;sd=1.;return false;
#endif
}
float sideD(vec2 p){float a=uSd.x*2./uSd.y;vec2 e=clamp(p,vec2(-.48),vec2(a+.48,1.48));return texture(uE,(e+.5)/vec2(a+1.,2.)).g+length(p-e);}
vec3 sideThru(vec2 w,float lod){vec2 p;float i,sd;if(!sideAt(w,p,i,sd))return vec3(0);float a=uSd.x*2./uSd.y;if(p.x<0.||p.y<0.||p.x>a||p.y>1.)return vec3(0);vec3 t=textureLod(uS,vec3(p/vec2(a,1.),3.*mod(i,2.)),lod).rgb;return t*t*(uArr>30.?1.:smoothstep(0.,1.,uArr-2.6-i*.35-p.y*.5));}
`;
/* the painter: what every point of wall and floor is made of. Runs only when the room, the window or the framing changes */
const MAT_MAIN = `
uniform int uSub;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
void paint(vec3 rd,out vec3 al,out vec3 nn,out vec3 more){
  float tw=-uCam.z/rd.z,tf=rd.y<-1e-4?-uCam.y/rd.y:1e3;vec3 q=uCam+rd*min(tw,tf);Surf s;s.al=vec3(.5);s.gloss=.2;s.mask=0.;s.id=0.;
  if(tw<=tf){s.n=vec3(0,0,1);vec2 p=toP(q),eb=clamp(p,vec2(-.48),vec2(uA+.48,1.48));float d=(texture(uE,(eb+.5)/vec2(uA+1.,2.)).r+length(p-eb))*uP.z,ao=1.;vec2 w=vec2(q.x-uP.x,q.y);
    vec2 sp;float i,sd;bool sw=sideAt(w,sp,i,sd);float sD=sw?sideD(sp)*uSd.y:9.;float FS=FRAME*.55;
    if(d<uP.w*uP.z){s.al=vec3(.05);s.gloss=.5;}
    else if(d<FRAME)frame((d-uP.w*uP.z)/(FRAME-uP.w*uP.z),p-vec2(uA*.5,.5),w,s);
    else if(sD<.012){s.al=vec3(.05);}
    else if(sD<FS)frame((sD-.012)/(FS-.012),sp-vec2(uSd.x/uSd.y,.5),w,s);
    else{wall(w,s);ao=mix(.38,1.,smoothstep(FRAME,FRAME+.09,d))*mix(.5,1.,smoothstep(FS,FS+.06,sD));}
    s.al*=ao*mix(.45,1.,smoothstep(0.,.22,q.y));nn=vec3(s.n.xy,0.);
  }else{s.n=vec3(0,1,0);ground(vec2(q.x-uP.x,q.z),s);s.al*=mix(.32,1.,smoothstep(0.,.45,q.z));nn=vec3(s.n.xz,0.);}
  al=clamp(s.al,0.,1.);more=vec3(s.mask,s.gloss,s.id);
}
void main(){vec4 A=vec4(0),B=vec4(0);vec3 al,n,m;for(int k=0;k<uSub;k++){vec2 j=uSub==1?vec2(0):vec2(k==0||k==3?-.125:.125,0.)*(k<2?1.:3.)+vec2(0.,k==0?-.375:k==1?.375:k==2?-.125:.125);
    paint(normalize(vec3(((uv+j/uRes)*2.-1.)/uF+uShift,-1.)),al,n,m);A+=vec4(sqrt(al),m.x);B+=vec4(n.xy*.5+.5,m.y*.25,m.z);}
  o0=A/float(uSub);o1=B/float(uSub);}`;
/* lamp light on every surface, and the direction most of it comes from */
const GLOW_MAIN = `layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
void main(){vec3 rd=look();float tw=-uCam.z/rd.z,tf=rd.y<-1e-4?-uCam.y/rd.y:1e3;vec3 q=uCam+rd*min(tw,tf),n=tw<=tf?vec3(0,0,1):vec3(0,1,0),c=vec3(0),D=vec3(0);float W=0.;
  for(int i=0;i<uN;i++){vec3 L=uC[i].xyz+vec3(0.,LAMP_Y*uCS[i].x,.03)-q;float l2=dot(L,L),l=sqrt(l2);vec3 k=uCC[i]*uC[i].w*(.22+.78*max(dot(n,L)/l,0.))/(l2+.05);c+=k;float w=k.r+k.g+k.b;D+=L/l*w;W+=w;}
  o0=vec4(c*LAMP_GLOW/sqrt(float(max(uN,1))),1);o1=vec4(D/max(W,1e-4)*.5+.5,1);}`;
/* shafts of coloured light, and the soft halo round each lamp, both at quarter size */
const SHAFT_MAIN = `out vec4 o;uniform float uOpen,uHaze;void main(){vec3 rd=look(),ray=vec3(0);float tw=-uCam.z/rd.z,tf=rd.y<-1e-4&&uOpen<.5?-uCam.y/rd.y:1e3,far=min(min(tw,tf),9.),N_=26.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(uHaze>.01)for(float i=0.;i<N_;i++){vec3 z=uCam+rd*far*(i+j)/N_;if(z.z<.02)continue;float t=z.z/max(uSunD.z,.05);vec2 p=toP(z-uSunD*t);vec3 s=thru(p,clamp(log2(1.+t*.011*uLod)+1.6,0.,8.));if(s.x+s.y+s.z<=0.)continue;float k=.45+1.1*texture(uN1,p*vec2(.55,.16)+vec2(uTime*.006,uTime*.002)).b*texture(uN1,z.xy*.30+vec2(z.z*.3-uTime*.006,uTime*.004)).a*1.6;if(uDap>0.)k*=mix(1.,.3+1.4*smoothstep(.38,.58,texture(uN1,p*.55+vec2(sin(uTime*.6)*.02+uTime*.004,sin(uTime*.43)*.015)).b),uDap*.7);ray+=s*k*exp(-z.z*.10);}
  vec3 c=ray/N_*far*uSunC*mix(.085,.045,uOpen)*uHaze;
  for(int i=0;i<uN;i++){vec3 P=uC[i].xyz+vec3(0.,LAMP_Y*uCS[i].x,0.);float t=(P.z-uCam.z)/rd.z;if(t<0.||t>min(tw,tf)+.3)continue;vec2 e=(uCam+rd*t).xy-P.xy;c+=uC[i].w*uCC[i]*LAMP_HALO.x/(dot(e,e)+LAMP_HALO.y);}
  o=vec4(c,1);}`;
/* the picture itself */
const LIT_MAIN = `out vec4 o;
vec3 wave=vec3(0);      // the light of any ripple passing this point, for live() to play with
vec2 matUV(vec3 q){vec3 d=q-uRC;return(d.xy/-d.z-uRS)*uRF*.5+.5;}
Surf grab(vec3 q,bool onWall){vec2 u=matUV(q);vec4 a=texture(uM0,u),b=texture(uM1,u);Surf s;s.al=a.rgb*a.rgb;s.mask=a.a;vec2 n=b.rg*2.-1.;float z=sqrt(max(.04,1.-dot(n,n)));s.n=onWall?vec3(n,z):vec3(n.x,z,n.y);s.gloss=b.b*4.;s.id=b.a;return s;}
/* light on the view outside, for walls that let some through */
vec3 skyglow(float y){return mix(uHor,uZen,clamp(y*.30,0.,1.));}
/* recent notes: x pitch 0 to 1, y age in seconds, z strength, w a random number of its own */
float noteGlow(int i,float fall){return uNote[i].y<0.?0.:uNote[i].z*exp(-uNote[i].y*fall);}
int labelAt(vec2 p,out vec2 mid){mid=p;if(p.x<0.||p.y<0.||p.x>=uA||p.y>=1.)return 0;vec4 t=texelFetch(uL,ivec2(p/vec2(uA,1.)*vec2(textureSize(uL,0))),0);mid=t.ba*vec2(uA,1.);return int(t.r*255.+.5)+256*int(t.g*255.+.5);}
/* a ripple is a breath of light that travels over the surface: it catches the relief, then fades. No drawn ring. */
vec3 ripple(vec3 q,vec3 n){vec3 c=vec3(0);for(int i=0;i<4;i++){float a=uPk[i].w;if(a<0.||a>3.)continue;vec3 v=q-uPk[i].xyz;float d=length(v),x=d-a*1.25;if(x>.12)continue;float W=smoothstep(.12,-.10,x)*exp(min(x,0.)*3.4)*exp(-a*1.35)*smoothstep(0.,.14,a)/(1.+d*.35);c+=uPkC[i]*W*(.24+2.1*pow(max(dot(n,-v/max(d,.05)),0.),1.5));}return c;}
vec3 waveOnly(vec3 q){vec3 c=vec3(0);for(int i=0;i<4;i++){float a=uPk[i].w;if(a<0.||a>3.)continue;float d=length(q-uPk[i].xyz),x=d-a*1.25;c+=uPkC[i]*smoothstep(.12,-.10,x)*exp(min(x,0.)*3.4)*exp(-a*1.35)*smoothstep(0.,.14,a)/(1.+d*.35);}return c;}
/* one pane of glass with its lead, for the main window and its companions alike */
vec3 pane(highp sampler2DArray B,float lay,vec2 u,vec2 p,float lod,vec2 sp,float d,vec3 rd,vec3 q,vec3 sky,vec3 bounce,vec3 lamp,int id,vec2 mid,out float cov){
  vec4 a=textureLod(B,vec3(u,lay),lod);cov=smoothstep(.30,.70,a.a);if(cov<=0.)return vec3(0);vec4 g=textureLod(B,vec3(u,lay+1.),lod),b2=textureLod(B,vec3(u,lay+2.),lod);vec2 n=(g.rg-.5)*2.;vec3 T=a.rgb/max(1.-b2.a,.05);T*=T;T=min(T,1.);
  if(uWet>0.)n+=rain(p,uTime)*uWet;float fr=uFrost*smoothstep(.17,.0,d+(N(p*1.7).b-.5)*.22+(texture(uN2,p*3.).b-.5)*.05),mk=max(g.b,fr*.62);vec2 of=n*vec2(.20,-.20);vec3 v;
  if(g.a>.04)v=vec3(seen(sp+of*.82,1.+3.*mk).r,seen(sp+of,1.+3.*mk).g,seen(sp+of*1.2,1.+3.*mk).b);else v=seen(sp+of,.7+4.*mk);
  vec3 lum=seen(sp+of*.4,6.)*.8+sky*.60+uSunC*.17;v=mix(v,vec3(dot(v,vec3(.30,.52,.18))),.30);vec3 c=T*(v*1.55+lum*.46);c=mix(c,(T*.95+.015)*lum*(1.+dot(n,vec2(-.3,-.5))*.5),g.b*.80);c=mix(c,mix(T,vec3(1.),.45)*lum*.95,fr*.55);
  {vec3 nl=lamp*.30+uAmb*.55;nl=mix(vec3(dot(nl,vec3(.30,.55,.15))),nl,.22);c+=T*nl*uDark*(.55+.45*g.b);}   /* at night the lamps in the room find the colour in the face of the glass, so a window is never just a dark hole. Nearly white light: the palette is the window, and night should dim it, not tint it */
  c*=1.+dot(n,vec2(-.45,-.7))*.55;c+=g.a*rainbow(n.x+n.y+p.x*1.5+p.y+rd.x*2.+uTime*.02)*.13*sky;
  if(id>0)c+=pulse(p,id,T)*(.25+.45*dot(sky,vec3(.5))+uDark*.25);c+=T*wave*1.5;
  float l=uArr>30.?1.:lay<.5&&id>=0?came(mid):smoothstep(0.,1.,uArr-2.6-p.y*.6);c=c*mix(.05,1.,l)+T*l*(1.-l)*1.1*(.3+dot(sky,vec3(.6)));
  vec3 k=b2.rgb/max(b2.a,.05);k*=k;return mix(c,k*(uAmb*.6+bounce*.20+lamp*.8+wave*.6),b2.a);}
/* the picture the sun throws on the floor softens with distance; leaves and water move across it */
vec3 pool(vec3 q){
  float t=q.z/max(uSunD.z,.05);vec2 p=toP(q-uSunD*t);vec3 S=vec3(0);
#if WIDE==1
  {vec3 w=q-uSunD*t;S=sideThru(vec2(w.x-uP.x,w.y),clamp(log2(1.+t*1.6),0.,5.))*.95;}
#endif
  if(p.x<-.1||p.y<-.1||p.x>uA+.1||p.y>1.1)return S;float r=(.0022+t*.0030)/uP.z;vec3 c=vec3(0);float lod=max(0.,log2(r*uLod*uP.z*.62));
  float nt=float(uTaps);for(int i=0;i<uTaps;i++){float a=float(i)*2.39996;c+=thru(p+vec2(cos(a),sin(a))*r*sqrt((float(i)+.5)/nt)*1.6,lod+(10.-nt)*.12);}c/=nt;   /* fewer, softer samples when the device is short of breath */
  if(uDap>0.){vec2 w=p*.55+vec2(sin(uTime*.6)*.02+uTime*.004,sin(uTime*.43)*.015);float l=N(w).b*.65+N(w*2.3+.4+sin(uTime*.9)*.008).b*.35;c*=mix(1.,.35+1.25*smoothstep(.36,.60,l),uDap);}
  if(uCau>0.)c*=1.+uCau*(caustic(p*1.3,uTime*.55)*1.7-.35);vec2 mid;int id=labelAt(p,mid);
  return S+(c+pulse(p,id,c)*.35)*came(mid);}
/* still water: drift, a drop now and then, rings round anything afloat, and the push of a passing ripple. Returns the tilt of the surface */
vec2 water(vec2 w,vec3 q){vec4 a=N(w*.32+vec2(uTime*.013,uTime*.009)),b=N(w*.85-vec2(uTime*.021,-uTime*.017));vec2 s=(a.rg-.5)*.10+(b.rg-.5)*.07;for(int i=0;i<2;i++){float k=float(i),ph=fract(uTime*.21+k*.5),cy=floor(uTime*.21+k*.5);vec2 e=w-vec2((h1(vec2(cy,k))-.5)*2.*uHalf,.6+2.2*h1(vec2(k,cy)));float l=length(e);s+=e/max(l,.01)*sin((l-ph*1.5)*42.)*exp(-pow((l-ph*1.5)*7.,2.))*.09*(1.-ph);}
  for(int u=0;u<4;u++){float t=uPk[u].w;if(t<0.||t>3.)continue;vec3 v=q-uPk[u].xyz;float l=length(v.xz),k=length(v)-t*1.25;s+=v.xz/max(l,.01)*sin(k*34.)*exp(-k*k*20.)*.085*exp(-t*1.3);}
  for(int u=0;u<uN;u++){vec2 e=w-vec2(uC[u].x-uP.x,uC[u].z);float l=length(e);if(l<.6)s+=e/max(l,.01)*sin(l*70.-uTime*5.)*exp(-l*13.)*.035;}return s;}
#if LAMPN>0
void lampOne(int i,vec3 P,float on,vec3 G,vec4 s,vec2 e,vec3 h,vec3 body,float px,float soft,inout vec3 c){float w=s.x;
LAMP_BODY
}
void lamps(vec3 ro,vec3 rd,float far,float soft,inout vec3 c){
LAMP_LINKS
  for(int i=0;i<uN;i++){vec3 P=uC[i].xyz;float t=(P.z-ro.z)/rd.z;if(t<0.||t>far)continue;vec3 h=ro+rd*t;vec2 e=h.xy-P.xy;vec4 s=uCS[i];if(abs(e.x)>LAMP_REACH.x*s.x||e.y>LAMP_REACH.y*s.x||e.y<-LAMP_REACH.z*s.x&&LAMP_REACH.z<90.)continue;lampOne(i,P,uC[i].w,uCC[i],s,e,h,uAmb*1.2+uDay*.05,t*uPix,soft,c);}}
#else
void lamps(vec3 ro,vec3 rd,float far,float soft,inout vec3 c){}
#endif
LIVE
/* things a finger has moved: slid out, pushed in or set swaying. Shifts the point that is looked up, and shades round it */
void tugs(inout vec2 w,float plane,out float shade,out float lift){shade=1.;lift=0.;for(int i=0;i<uTugN;i++){if(uTugA[i].z!=plane)continue;float a=uTugA[i].x;vec2 c=uTug[i].xy,h=uTug[i].zw,v=w-c;
    if(uTugA[i].w<.5){vec2 g=h*(1.+.16*a);v.y+=h.y*.10*a;if(abs(v.x)<g.x&&abs(v.y)<g.y){w=c+v/(1.+.16*a);lift=a;shade=1.+.30*a*smoothstep(-1.,1.,v.y/g.y);return;}vec2 o_=max(abs(v-vec2(.012,-.02)*a)-g,0.);shade*=1.-.55*a*smoothstep(.05,.0,length(o_));}
    else if(uTugA[i].w<1.5){if(abs(v.x)<h.x&&abs(v.y)<h.y){vec2 g=h*(1.-.07*a);if(abs(v.x)>g.x||abs(v.y)>g.y){shade=.25;return;}w=c+v/(1.-.07*a);shade=1.-.22*a;lift=-a;return;}}
    else if(uTugA[i].w>2.5){vec2 e=v/h;float r2=dot(e,e);if(r2<1.){float f=(1.-r2)*(1.-r2);w=c+v/(1.+.24*a*f);lift=max(lift,a*f);shade=max(shade,1.+.25*a*f);}}   /* pop: a thing with no straight edges swells towards you, and the wall round it stays put */
    else{float e=abs(v.x)/(h.x*1.6);if(e<1.&&abs(v.y)<h.y){float f=(1.-e*e)*(1.-e*e)*smoothstep(-1.,-.78,v.y/h.y)*smoothstep(1.,.9,v.y/h.y);w.x+=a*h.x*.5*sin(uTugA[i].y*7.)*(v.y/h.y*.5-.5)*f;lift=max(lift,a*.3*f);}}}}   /* a sway fades out towards the edges of its patch, so the wall round the thing does not jump */
void main(){
  vec3 rd=look();float tw=-uCam.z/rd.z,tf=rd.y<-1e-4?-uCam.y/rd.y:1e3;
#if OPEN==1
  tf=1e3;
#endif
  float t=min(tw,tf);vec3 q=uCam+rd*t,c,av=mean(),sky=mix(uHor,uZen,.4),irr=textureLod(uI0,uv,0.).rgb,dir=textureLod(uI1,uv,0.).xyz*2.-1.;
  vec3 spot=vec3(uP.x,uP.y-uP.z*.55,0.);spot+=uSunD*(spot.y/max(-uSunD.y,.1));vec3 bounce=av*uSunC*uA*uP.z*uP.z*.17;float ar=uArr>30.?1.:smoothstep(.6,3.2,uArr);bounce*=ar;av*=mix(.12,1.,ar);
  if(tw<=tf){
    vec2 p=toP(q);
#if OPEN==1
    p.x+=.010*sin(uTime*.55)*(p.y+.25);
#endif
    vec2 sp=(rd.xy/-rd.z-uMap.xy)*uMap.z+vec2(0,uMap.w);bool in_=p.x>0.&&p.y>0.&&p.x<uA&&p.y<1.;
    vec2 eb=clamp(p,vec2(-.48),vec2(uA+.48,1.48));float d=texture(uE,(eb+.5)/vec2(uA+1.,2.)).r+length(p-eb),cov=0.;vec3 G=vec3(0);float lod=max(0.,log2(t*uPix*uLod));wave=waveOnly(q);
    if(in_){vec2 mid;int id=labelAt(p,mid);G=pane(uB,0.,p/vec2(uA,1.),p,lod,sp,d,rd,q,sky,bounce,irr,id,mid,cov);}
#if WIDE==1
    else{vec2 s2;float i,sd;if(sideAt(vec2(q.x-uP.x,q.y),s2,i,sd)){float a=uSd.x*2./uSd.y;if(s2.x>0.&&s2.y>0.&&s2.x<a&&s2.y<1.)G=pane(uS,3.*mod(i,2.),s2/vec2(a,1.),s2,max(0.,log2(t*uPix*float(textureSize(uS,0).y)/uSd.y)),sp,sideD(s2),rd,q,sky,bounce,irr,-1-int(i),s2,cov);}}
#endif
#if OPEN==1
    {c=seen(sp,.8);c*=mix(.80,1.,smoothstep(0.,.10,d));float ch=min(abs(p.x-uA*.22),abs(p.x-uA*.78)),lk=abs(fract(p.y*30.)-.5);if(p.y<.5&&ch<.0052){float m=smoothstep(.0052,.0036,ch)*(1.-smoothstep(.0022,.0012,ch)*step(lk,.30));c=mix(c,vec3(.22,.20,.17)*(sky*.8+uSunC*.12+.02),m);}
     float k=uPix*t/uP.z,o1_=smoothstep(uP.w+.016+k,uP.w+.016-k,d);c=mix(c,vec3(.30,.27,.23)*(sky*.6+uSunC*.10+.015)*(.35+1.1*sin(clamp((d-uP.w)/.016,0.,1.)*3.14)),o1_);c=mix(c,vec3(.03)*(sky+.1),smoothstep(uP.w+k,uP.w-k,d));}
#else
    if(cov<1.){vec2 w=vec2(q.x-uP.x,q.y);float sh,li;tugs(w,0.,sh,li);Surf s=grab(vec3(w.x+uP.x,w.y,0.),true);vec3 add=vec3(0);live(q,true,s,add);
      vec3 L=spot-q;float l2=dot(L,L);vec3 ld=L/sqrt(l2);float df=dot(s.n,dir),d0=max(dir.z,.12);vec3 lamp=irr*clamp(mix(1.,max(df,0.)/d0,.75),0.,2.6);
      c=s.al*(uAmb*(.62+.38*s.n.y+.25*s.n.x*-sign(uSunD.x))+bounce*max(dot(s.n,ld)*.75+.25,0.)*max(-ld.y,.05)*1.7/(l2*.5+.55)+lamp);
      c+=s.al*av*sky*(.16*exp(-d*uP.z*2.6)+.10*exp(-d*uP.z*.9))*(.5+.5*s.n.z);if(s.gloss>.6){vec3 hv=normalize(dir-rd);c+=irr*pow(max(dot(s.n,hv),0.),40.)*(s.gloss-.6)*.35;}
      c=(c+s.al*ripple(q,s.n)*(1.+li))*sh+add;}
#endif
    c=mix(c,G,cov);
  }else{
    wave=waveOnly(q);vec2 w=vec2(q.x-uP.x,q.z);float sh,li;tugs(w,1.,sh,li);Surf s=grab(vec3(w.x+uP.x,0.,w.y),false);vec3 add=vec3(0);live(q,false,s,add);float wet=step(2.,s.gloss);
    vec3 L=vec3(uP.x,uP.y-uP.z*.5,0.)-q;float l2=dot(L,L);float df=dot(s.n,dir),d0=max(dir.y,.12);vec3 lamp=irr*clamp(mix(1.,max(df,0.)/d0,.6),0.,2.2);
    c=s.al*(uAmb*.9+av*sky*uA*uP.z*uP.z*1.25*max(L.y,0.)*max(-L.z,0.)/(l2*l2+.6)+lamp+ripple(q,s.n)*(1.-.5*wet));
    c+=(s.al+wet*.10)*pool(q+s.n*vec3(.10,0.,.10))*uSunC*max(-uSunD.y,0.)*(1.95-.5*wet);
    if(s.gloss>.05){vec3 rr=reflect(rd,s.n);rr.y=abs(rr.y);if(rr.z<-1e-3){vec3 h=q-rr*(q.z/rr.z);float fz=(.05+.75*pow(1.-max(dot(-rd,s.n),0.),4.))*s.gloss;vec2 p=toP(h);vec3 rf=thru(p,s.gloss>1.?1.6:2.6)*(sky*1.9+uSunC*.18);vec2 pd=max(max(-p,p-vec2(uA,1.)),0.);if(p.y>1.02||p.x<0.||p.x>uA){rf+=uAmb*.30+av*sky*.25*exp(-length(pd)*3.);
#if WIDE==1
        rf+=sideThru(vec2(h.x-uP.x,h.y),2.)*sky*1.7;
#endif
        }if(s.gloss>.3&&uLite<2)lamps(q,rr,1e3,1.,rf);c+=min(rf,vec3(6.))*fz;}}
    c=c*sh+add;
  }
  lamps(uCam,rd,t,0.,c);c+=textureLod(uRay,uv,0.).rgb;o=vec4(clamp(c,0.,20.),1);}`;

/* the same random number here and in the painters, for anything a finger must find where it was painted */
const hash2 = (a, b) => { let h = Math.imul(Math.floor(a + .5), 0x9E3779B1) ^ Math.imul(Math.floor(b + .5), 0x85EBCA77); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h & 0xFFFF) / 65535; };
const roomArt = k => ROOM_ART[k] || ROOM_ART.chapel, lampArt = k => LAMP_ART[k] || LAMP_ART.candle;
/* put a program together from its parts, the first time it is wanted. Names look like lit:library:candle:1 */
function roomSource(name) {
  const [pass, room, lamp, wide] = name.split(':'), R = roomArt(room), L = lampArt(lamp), f = v => { const s = String(+v); return /[.e]/.test(s) ? s : s + '.'; }, open = !!R.open;
  const defs = `#define WIDE ${+wide && !open && R.side ? 1 : 0}\n#define OPEN ${open ? 1 : 0}\n#define LAMPN ${lamp ? 1 : 0}\n#define FRAME ${f(R.frameW || .1)}\n#define LAMP_Y ${f((L.light || [])[2] || 0)}\n#define LAMP_GLOW ${f((L.light || [])[0] ?? .2)}\n#define LAMP_HALO vec2(${f((L.halo || [])[0] ?? .0009)},${f((L.halo || [])[1] ?? .002)})\n#define LAMP_REACH vec3(${(L.reach || [6, 8, 99]).map(f)})\n${R.skip ? `#define SIDE_SKIP(i,sd) (${R.skip})\n` : ''}`;
  const own = (R.common || '') + '\n', nothing = 'void wall(vec2 w,inout Surf s){}void ground(vec2 w,inout Surf s){}void frame(float k,vec2 p,vec2 w,inout Surf s){}\n';
  const live = `void live(vec3 q,bool onWall,inout Surf s,inout vec3 add){vec2 w=onWall?vec2(q.x-uP.x,q.y):vec2(q.x-uP.x,q.z);\n${open ? '' : R.live || ''}\n}`;
  const body = pass === 'mat' ? own + (open ? nothing : `void wall(vec2 w,inout Surf s){\n${R.wall}\n}\nvoid ground(vec2 w,inout Surf s){\n${R.floor}\n}\nvoid frame(float k,vec2 p,vec2 w,inout Surf s){\n${R.frame}\n}\n`) + MAT_MAIN : pass === 'glow' ? GLOW_MAIN : pass === 'shaft' ? SHAFT_MAIN : (L.common || '') + '\n' + own + LIT_MAIN.replace('LAMP_BODY', () => L.draw).replace('LAMP_LINKS', () => L.links || '').replace('LIVE', () => live);
  return [QUAD, HEAD + defs + ROOM_HEAD + ROOM_LIB + body];
}
/* some windows have found a better home since they were first hung */
if (typeof MOVES !== 'undefined') for (const k in MOVES) if (SETS[k] && ROOM_ART[MOVES[k][0]]) SETS[k].at = MOVES[k];
const ROOMS = Object.fromEntries(Object.entries(ROOM_ART).map(([k, r]) => [k, r.name]));
Object.assign(Render, {
  tugs: [], notes: new Float32Array(24).fill(-1), mus: [0, 0, 0, 0], lampStat: new Float32Array(64), sideArt: null, ref: null, sharp: 1, moving: 0,
  tex3(w, h, n) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); const lv = Math.floor(Math.log2(Math.max(w, h))) + 1; gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, gl.RGBA8, w, h, n); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.CLAMP_TO_EDGE); t.w = w; t.h = h; t.arr = true; t.fs = Array.from({ length: n / 3 }, (_, i) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); for (let k = 0; k < 3; k++) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, t, 0, i * 3 + k); gl.drawBuffers([0, 1, 2].map(k => gl.COLOR_ATTACHMENT0 + k)); return f; }); return t; },
  drop3(t) { if (!t) return; t.fs.forEach(f => this.gl.deleteFramebuffer(f)); this.gl.deleteTexture(t); },
  press(t, i, o) { const gl = this.gl, u = this.use('bake'); this.panelUniforms(u, o); gl.uniform1f(u('uPx'), 1 / t.h); gl.uniform1f(u('uMode'), 2); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fs[i]); gl.viewport(0, 0, t.w, t.h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); },
  bake(o) { const S = this.fine / Math.max(1, this.g.A), w = Math.round(this.g.A * S), h = Math.round(S); if (!this.B || this.B.w !== w || this.B.h !== h) { this.drop3(this.B); this.B = this.tex3(w, h, 3); } this.press(this.B, 0, o); this.baked = true; },
  /* Companion windows are real panels: cut, glazed and leaded by the same code as the one you made, in its colours. list: [{g, shape, key}] twice */
  setSides(list, key) {
    if (!list) { this.sideKey = ''; return; } if (this.sideKey === key) return; this.sideKey = key; const keep = { dt: this.dt, df: this.df, lt: this.lt, g: this.g, gd: this.gd, segs: this.segs, edge: this.edge }, a = list[0].g.A, h = 768, w = Math.round(h * a);
    if (!this.S || this.S.w !== w) { this.drop3(this.S); this.S = this.tex3(w, h, 6); }
    list.forEach((c, i) => { this.dt = this.df = this.lt = null; this.gd = new Float32Array(1024 * 6 * 4); this.setGeometry(c.g, c.shape, true); for (const p of c.g.pieces) if (p) this.putGlass(p.id, p.glass); for (const j of c.g.joints) j.r = c.metal.lw * 1.6; this.setJoints(c.g.joints); this.flushGlass(); this.press(this.S, i, { ...c.metal, time: 0 }); this.gl.deleteTexture(this.dt); this.gl.deleteTexture(this.lt); this.gl.deleteFramebuffer(this.df); });
    Object.assign(this, keep); this.sideEdge = this.edgeOf(list[0].shape, a); this.edges(); this.flushGlass(); this.sideA = a; this.ref = null;
  },
  names(room, lamp, wide) { const w = wide ? 1 : 0; return ['mat', 'glow', 'shaft', 'lit'].map(p => `${p}:${room}:${lamp}:${w}`); },
  /* get a room's programs compiling ahead of time, without waiting for them */
  prepare(room, lamp, wide, view) { const gl = this.gl; if (!this.ready) return; this.par ??= gl.getExtension('KHR_parallel_shader_compile'); for (const n of [...this.names(room, lamp, wide), 'scene_' + view]) if (!this.P[n] && !this.soon[n]) this.soon[n] = this.start(n); gl.flush(); },
  prepared(room, lamp, wide, view) { return this.ready && [...this.names(room, lamp, wide), 'scene_' + view].every(n => this.P[n] || this.soon[n] && (!this.par || this.gl.getProgramParameter(this.soon[n].p, this.par.COMPLETION_STATUS_KHR))); },
  isWide(o) { const far = Math.max(...[-1, 1].map(e => Math.abs((e / o.focal[0] + o.shift[0]) * o.cam[2] + o.cam[0] - o.pan[0]))); return !!roomArt(o.room).side && far > this.g.A * o.pan[2] / 2 + .26; },
  /* o: cam, shift, focal, pan [centre x, top y, height, bw], room, lamp, view, map [x, y, zoom, lift], amb [rgb], expo, sky, time, side [half width, height, centre y, pitch], plus the metal */
  drawRoom(o) {
    { const px = o.pan[2] * o.focal[1] * this.F.h / 2 / o.cam[2], want = px > 1500 ? 2048 : px > 820 ? 1500 : 1024; if (want > this.fine || want < this.fine && px < 600) { this.fine = want; this.baked = false; } } if (!this.baked) this.bake(o);
    const gl = this.gl, F = this.F, [cx, cy, zoom, lift] = o.map, V = VIEWS[o.view], R = roomArt(o.room), open = !!R.open, wide = !open && !!this.S && this.sideKey && (this.isWide(o) || this.wideOf === o.room); this.wideOf = wide ? o.room : ''; const nm = this.names(o.room, o.lamp, wide);
    const all = open || wide, half = all ? [1 / o.focal[0], 1 / o.focal[1]] : [this.g.A * o.pan[2] / 2 / o.cam[2], o.pan[2] / 2 / o.cam[2]], mid = all ? o.shift : [(o.pan[0] - o.cam[0]) / o.cam[2], (o.pan[1] - o.pan[2] / 2 - o.cam[1]) / o.cam[2]], m = .14;
    const lo = [0, 1].map(i => Math.max(mid[i] - half[i], o.shift[i] - 1 / o.focal[i]) - m / zoom), hi = [0, 1].map(i => Math.min(mid[i] + half[i], o.shift[i] + 1 / o.focal[i]) + m / zoom); if (wide) lo[1] = Math.max(lo[1], (-.1 - o.cam[1]) / o.cam[2] - m / zoom); const seen = [0, 1].map(i => Math.max(.05, (hi[i] - lo[i]) / 2)), at = [0, 1].map(i => (hi[i] + lo[i]) / 2);
    { const sk = [o.view, o.room, F.w, F.h, Math.round(zoom * 20)].join(), box = [(at[0] - cx) * zoom, (at[1] - cy) * zoom + lift, seen[0] * zoom, seen[1] * zoom], fits = this.box && this.skyKey === sk && !o.sky.flash && [0, 1].every(i => Math.abs(box[i] - this.box[i]) + box[i + 2] <= this.box[i + 2] + .002);
      // paint a little more sky than is in view, so that most frames can use the last one
      const Lt = this.lite | 0, tn = this.skyTurn = (this.skyTurn | 0) + 1, pk = nm.join() + F.w + ',' + F.h; if (this.passKey !== pk) { this.passKey = pk; this.fresh = 3; } const whole = this.fresh > 0 || !Lt; if (this.fresh > 0) this.fresh--; this.turnAll = whole; if (!fits || tn % (Lt ? 3 : 2) === 0 || !this.O) { this.skyKey = sk; this.scenery(o.view, o.sky, [box[0], box[1], box[2] * 1.06, box[3] * 1.04], o.time, F.w * seen[0] * o.focal[0] * (open ? 1 : .7), F.h * seen[1] * o.focal[1] * (open ? 1 : .7)); } }
    const base = (u, c) => { this.bind(u, 'uN1', this.n1); this.bind(u, 'uN2', this.n2); this.bind(u, 'uE', this.et); gl.uniform1f(u('uTime'), o.time); gl.uniform1f(u('uA'), this.g.A); gl.uniform1f(u('uHalf'), this.g.A * o.pan[2] / 2); gl.uniform1i(u('uTaps'), [10, 6, 4][this.lite | 0]); gl.uniform1i(u('uLite'), this.lite | 0); gl.uniform3fv(u('uCam'), c.cam); gl.uniform2fv(u('uShift'), c.shift); gl.uniform2fv(u('uF'), c.focal); gl.uniform4fv(u('uP'), o.pan); gl.uniform4fv(u('uSd'), o.side || [.3, 1, 2, 1.1]); };
    if (!open) this.material(o, nm[0], base, wide);
    const lampsU = u => { gl.uniform1i(u('uN'), this.lamps); gl.uniform4fv(u('uC[0]'), this.candles); gl.uniform4fv(u('uCS[0]'), this.lampStat); gl.uniform3fv(u('uCC[0]'), this.lampCol); gl.uniform1f(u('uDark'), o.sky.dark); };
    let u; const whole = this.turnAll, tn = this.skyTurn;      // a device that is struggling gets the lamps' glow and the sunbeams on alternate frames: both change slowly
    if (whole || tn % 2 === 0) { u = this.use(nm[1]); base(u, o); lampsU(u); gl.bindFramebuffer(gl.FRAMEBUFFER, F.gf); gl.viewport(0, 0, F.g0.w, F.g0.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    const day = u => { this.bind(u, 'uB', this.B); this.sky(u, o.sky); gl.uniform1f(u('uLod'), this.B.h / o.pan[2]); gl.uniform1f(u('uDap'), (V.dapple || 0) * o.sky.day); gl.uniform1f(u('uCau'), V.caustic || 0); gl.uniform1f(u('uArr'), this.arrive); gl.uniform3fv(u('uArrM'), this.way); };
    if (whole || tn % 2 === 1) { u = this.use(nm[2]); base(u, o); lampsU(u); day(u); gl.uniform1f(u('uOpen'), open ? 1 : 0); gl.uniform1f(u('uHaze'), this.haze * (this.arrive > 30 ? 1 : Math.max(0, Math.min(1, (this.arrive - 1.5) / 2.5)))); gl.bindFramebuffer(gl.FRAMEBUFFER, F.a2.f); gl.viewport(0, 0, F.a2.w, F.a2.h); gl.drawArrays(gl.TRIANGLES, 0, 3); this.blur(F.a2, F.b, 1 / F.a2.w, 0, 0); this.blur(F.b, F.b2, 0, 1 / F.a2.h, 0); }
    u = this.use(nm[3]); base(u, o); lampsU(u); day(u); this.bind(u, 'uL', this.lt); this.bind(u, 'uRay', F.b2.t); this.bind(u, 'uI0', F.g0); this.bind(u, 'uI1', F.g1); if (wide) this.bind(u, 'uS', this.S);
    if (!open) { const r = this.ref; this.bind(u, 'uM0', this.M.t0); this.bind(u, 'uM1', this.M.t1); gl.uniform3fv(u('uRC'), r.cam); gl.uniform2fv(u('uRS'), r.shift); gl.uniform2fv(u('uRF'), r.focal); }
    gl.uniform1f(u('uPix'), 2 / (o.focal[1] * F.h)); gl.uniform2f(u('uRes'), F.w, F.h); gl.uniform3fv(u('uAmb'), o.amb); gl.uniform1f(u('uDay'), o.sky.day); gl.uniform1f(u('uWet'), V.wet || 0); gl.uniform1f(u('uFrost'), V.frost || 0); gl.uniform4fv(u('uMap'), o.map); gl.uniform4fv(u('uPk[0]'), this.pokes); gl.uniform3fv(u('uPkC[0]'), this.pokeCol); gl.uniform3fv(u('uPal[0]'), this.pal); gl.uniform4fv(u('uNote[0]'), this.notes); gl.uniform4fv(u('uMus'), this.mus);
    const T = this.tugs.slice(0, 16); gl.uniform1i(u('uTugN'), T.length); if (T.length) { gl.uniform4fv(u('uTug[0]'), T.flatMap(t => [t.x, t.y, t.w, t.h])); gl.uniform4fv(u('uTugA[0]'), T.flatMap(t => [t.a, t.age, t.plane, t.mode])); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.res.f); gl.viewport(0, 0, F.w, F.h); gl.drawArrays(gl.TRIANGLES, 0, 3); this.finish([.10 + .30 * this.haze, o.expo, .50], .9);
  },
  /* repaint the materials when the room or window changes, or when the framing has outgrown what was painted: roughly while moving, finely at rest */
  material(o, name, base, wide) {
    const v = o.rest || o;                                                    // the view at rest: no sway, no opening zoom
    const gl = this.gl, F = this.F, r = this.ref, key = [name, this.g.A, this.edgeKey, this.sideKey, F.w, F.h, o.pan, o.side].join(), k = r && r.key === key ? v.focal[0] / r.zoomed : 0, out = r && k ? Math.max(Math.abs(v.shift[0] - r.base[0]), Math.abs(v.shift[1] - r.base[1])) * v.focal[1] : 9, stale = !k || k > 1.12 || k < .90 || out > .10, now = performance.now();
    if (!stale && (r.fine || o.busy || now - r.at < 320)) return; const sub = !k || !stale ? 4 : 1, pad = [1.34, 1.12], max = gl.getParameter(gl.MAX_TEXTURE_SIZE), W = Math.min(max, Math.round(F.w * pad[0])), H = Math.min(max, Math.round(F.h * pad[1]));
    if (!this.M || this.M.w !== W || this.M.h !== H) { if (this.M) { gl.deleteTexture(this.M.t0); gl.deleteTexture(this.M.t1); gl.deleteFramebuffer(this.M.f); } const t0 = this.tex(gl.RGBA8, W, H, gl.LINEAR), t1 = this.tex(gl.RGBA8, W, H, gl.LINEAR); this.M = { t0, t1, w: W, h: H, f: this.fbo(t0, t1) }; }
    const c = { cam: v.cam.slice(), shift: v.shift.slice(), focal: v.focal.map((f, i) => f / pad[i]) }; this.ref = { ...c, pad, key, zoomed: v.focal[0], base: v.shift.slice(), at: now, fine: sub > 1 };
    const u = this.use(name); base(u, c); gl.uniform1i(u('uSub'), sub); gl.uniform2f(u('uRes'), W, H); gl.uniform3fv(u('uPal[0]'), this.pal); gl.bindFramebuffer(gl.FRAMEBUFFER, this.M.f); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); this.painted = (this.painted || 0) + 1;
  }
});
