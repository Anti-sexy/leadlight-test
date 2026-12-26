/* WebGL 2 renderer. Colours are linear light until the last pass. */
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
const QUAD = HEAD + `out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;

const PANEL = `
uniform sampler2D uD,uL,uG,uN1,uN2;
uniform float uA,uLW,uBW,uFoil,uInk,uMoreInk,uPx,uSheet,uSnap,uTime;uniform vec3 uMetal;uniform float uShine,uBare,uMode;
const float FAR=.09;
int labelAt(vec2 p){if(p.x<0.||p.y<0.||p.x>=uA||p.y>=1.)return 0;vec2 t=texelFetch(uL,ivec2(p/vec2(uA,1.)*vec2(textureSize(uL,0))),0).rg*255.;return int(t.r+.5)+256*int(t.g+.5);}
vec4 dist(vec2 p){return texture(uD,p/vec2(uA,1.))*FAR+length(max(max(-p,p-vec2(uA,1.)),0.));}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
/* signed distance to the metal: negative inside */
float metal(vec2 p,int id){vec4 d=dist(p);float e=min(id==0?1.:d.r-uLW,d.g-uBW);if(id!=0)e=smin(e,d.b-FAR*.5,uLW*1.1);return e;}

struct Glass{vec3 T;vec2 n;float milk;float iri;float state;float dim;float lit;};
vec2 cell2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
Glass glassAt(vec2 p,int id,float edge){
  vec4 g0=texelFetch(uG,ivec2(id,0),0),g1=texelFetch(uG,ivec2(id,1),0),g2=texelFetch(uG,ivec2(id,2),0),g3=texelFetch(uG,ivec2(id,3),0),g4=texelFetch(uG,ivec2(id,4),0);
  float c=cos(g0.a),s=sin(g0.a);mat2 R=mat2(c,-s,s,c);vec2 u=R*p+vec2(3.7,1.9)*g1.a;
  vec4 a=texture(uN1,u*1.1),f=texture(uN1,u*vec2(3.1,2.7)+.3);
  vec2 n=(a.rg-.5)*g2.x*1.1+(f.rg-.5)*g2.x*.18;
  n+=(texture(uN2,u*2.6).rg-.5)*g2.y*1.5;
  vec4 r=texture(uN1,u*vec2(.55,4.6)+(a.ba-.5)*.10);n+=(r.rg-.5)*vec2(.18,1.)*g2.z*2.1;
  n+=(texture(uN2,u*4.4).ba-.5)*g2.w*1.35;
  float thick=1.+(a.b-.5)*.55+(r.a-.5)*.5*g2.z;
  float w=texture(uN1,u*vec2(.42,1.35)+(texture(uN1,u*.6).ba-.5)*.38).b,w2=texture(uN1,u*vec2(.9,3.4)+(a.ab-.5)*.3+.5).b;
  float k=smoothstep(.36,.68,w*.72+w2*.3)*g3.y;
  vec3 T=mix(pow(g0.rgb,vec3(thick)),g1.rgb,clamp(k,0.,1.));
  if(g3.x>0.)for(int i=0;i<2;i++){                       // bubbles, stretched along the draw of the sheet
    vec2 q=u*vec2(17.,30.)*(1.+float(i)*.9),b=floor(q),h=cell2(b+float(i)*31.);if(h.x<.42){vec2 e=(fract(q)-.5-(h-.5)*.5)/(.10+.17*h.y);float l=dot(e,e);if(l<1.){n+=e*g3.x*.55*l;T*=1.-.34*g3.x*smoothstep(.35,1.,l);T+=.10*(1.-l)*g3.x;}}}
  n=n*R;
  if(g4.x>0.){float e=.0015;int j=id;vec2 g=vec2(metal(p+vec2(e,0),j)-metal(p-vec2(e,0),j),metal(p+vec2(0,e),j)-metal(p-vec2(0,e),j))/(2.*e);float b=1.-smoothstep(.019,.0205,edge);n+=g*b*.62;T*=1.+.10*b;}
  return Glass(T,n,g3.z,g3.w+g4.x*.45*(1.-smoothstep(.019,.0205,edge)),g4.y,g4.z,g4.w);
}
vec3 rainbow(float t){return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67)));}
vec3 studio(vec3 n){float y=-n.y;return vec3(.05)+vec3(.55,.57,.6)*smoothstep(-.1,.9,y)+vec3(1.5,1.45,1.35)*pow(max(dot(n,normalize(vec3(-.45,-.62,.64))),0.),26.)+vec3(.35,.3,.26)*pow(max(dot(n,normalize(vec3(.7,.3,.6))),0.),9.);}
/* lead came is a low flat-backed bar; copper foil carries a round bead of solder */
vec3 metalCol(vec2 p,int id,float e){
  float h=.0016;vec2 g=vec2(metal(p+vec2(h,0),id)-metal(p-vec2(h,0),id),metal(p+vec2(0,h),id)-metal(p-vec2(0,h),id))/(2.*h);
  float w=mix(uLW,uBW,step(dist(p).g,uBW)),x=clamp(1.+e/w,0.,1.);
  float bl=dist(p).b-FAR*.5,solder=max(uFoil,smoothstep(uLW*.35,-uLW*.2,bl));
  vec4 q=texture(uN2,p*3.1),q2=texture(uN1,p*2.3);
  vec2 sl=g*mix(pow(x,3.4)*1.15,x*x*1.05,solder)+(q.ba-.5)*mix(.34,.10,solder)+(q2.rg-.5)*mix(.18,.34,solder);
  vec3 N=normalize(vec3(sl,1.-.55*x));
  vec3 base=mix(uMetal,mix(vec3(.62,.64,.66),uMetal,uBare),solder);
  vec3 c=base*studio(N)*mix(.9,1.35,solder*uShine)*(.82+.36*q2.b);
  return c*mix(.5,1.,smoothstep(0.,-w*.35,e));
}
`;
/* Looking through to the outside, which is painted once per frame into its own texture and blurred by mip level. */
const SEEN = `
uniform sampler2D uO;uniform vec4 uBox,uMap;uniform vec3 uZen,uHor,uSunC,uSunD;uniform vec4 uPul[8];uniform float uWet,uFrost;
vec3 seen(vec2 p,float lod){return textureLod(uO,(p-uBox.xy)/uBox.zw*.5+.5,lod).rgb;}
/* a touched piece flares, and a ring of light runs out across its neighbours */
vec3 pulse(vec2 p,int id,vec3 T){vec3 c=vec3(0);for(int i=0;i<8;i++){vec4 u=uPul[i];if(u.z<0.||u.z>2.6)continue;bool soft=fract(u.w)>.2;if(id>0&&int(u.w)==id)c+=(T+.05)*exp(-u.z*3.)*(soft?.85:2.);if(soft)continue;float d=length(p-u.xy);float r=(d-u.z*.72)*(9.-u.z*1.5);c+=(T+.02)*exp(-r*r)*exp(-u.z*2.8)*.42;}return c;}
/* weather on the pane: rain runs down it, frost creeps in from the lead */
vec2 rain(vec2 p,float t){vec2 n=vec2(0);for(int k=0;k<2;k++){float s=k==0?17.:29.;vec2 g=vec2(p.x*s,p.y*s*.32);float c=floor(g.x),h=fract(sin(c*91.7+float(k)*7.)*43758.5);g.y-=t*(.25+.5*h)*(1.+.3*sin(t*.7+h*9.))+h*9.;float r=floor(g.y),q=fract(sin((c*13.1+r*7.7))*43758.5);vec2 f=vec2(fract(g.x)-.5-(q-.5)*.5,fract(g.y)-.5);if(q>.45){vec2 e=f*vec2(1.,3.2);float l=length(e);n+=e*smoothstep(.24,.0,l)*9.;n.x+=f.x*smoothstep(.10,.0,abs(f.x))*step(f.y,0.)*3.*smoothstep(-.5,0.,f.y);}}return n*.22;}
`;
const SRC = {
  /* distance to nearest line / border / joint, one capsule per segment, keeping the minimum */
  seg: [HEAD + `layout(location=0)in vec2 aQ;layout(location=1)in vec4 aS;layout(location=2)in vec2 aK;uniform float uA;out vec2 vP;flat out vec4 vS;flat out vec2 vK;
void main(){vec2 a=aS.xy,b=aS.zw,d=b-a;float l=length(d);d=l>1e-6?d/l:vec2(1,0);vec2 n=vec2(-d.y,d.x);float r=.09+max(aK.y,0.);vec2 p=mix(a-d*r,b+d*r,aQ.x)+n*(aQ.y*2.-1.)*r;vP=p;vS=aS;vK=aK;gl_Position=vec4(p/vec2(uA,1.)*2.-1.,0,1);}`,
  HEAD + `in vec2 vP;flat in vec4 vS;flat in vec2 vK;out vec4 o;void main(){vec2 d=vS.zw-vS.xy,q=vP-vS.xy;float l=dot(d,d);q-=d*clamp(l>1e-9?dot(q,d)/l:0.,0.,1.);float v=length(q);o=vec4(1);if(vK.x<.5)o.r=v/.09;else if(vK.x<1.5)o.g=v/.09;else o.b=(v-vK.y)/.09+.5;}`],

  /* close view: the bench, the light table, or the finished panel held up to the view */
  panel: [QUAD, HEAD + PANEL + SEEN + `in vec2 uv;out vec4 o;uniform vec2 uOrg,uRes;uniform float uScale;
float N1g(vec2 q){return texture(uN1,q).b;}
vec3 bench(vec2 q){vec4 g=texture(uN1,q*vec2(.16,1.5)),h=texture(uN1,q*vec2(.5,6.)+.4);float pl=abs(fract(q.y*1.9+.2)-.5);vec3 c=mix(vec3(.052,.030,.021),vec3(.105,.062,.040),g.b*.8+h.b*.35-.1);return c*mix(.45,1.,smoothstep(.003,.012,pl))*.8;}
vec3 table(vec2 q){return vec3(1.02,1.0,.95)*(.80+.30*smoothstep(-.2,1.,texture(uN1,q*.45+.1).b)+.16*sin(q.x*9.+q.y*4.));}
void main(){
  vec2 px=vec2(uv.x,1.-uv.y)*uRes,p=(px-uOrg)/uScale,q=px/min(uRes.x,uRes.y);
  int id=labelAt(p);bool sheet=uSheet>.5;vec3 bg;vec2 sp=(p-vec2(uA*.5,.5))*vec2(1.12,-1.12)+vec2(0.,.16);
  if(uMode>1.5)bg=seen(sp,1.6)*.72;else{bg=bench(q);vec2 c=(p-vec2(uA*.5,.5))/vec2(max(uA,.7),1.);bg*=1.+1.6*exp(-dot(c,c)*3.);float gb=smoothstep(.40,.62,N1g(q*.42+vec2(sin(uTime*.5)*.012,uTime*.003)));bg*=.82+.55*gb*smoothstep(1.3,.1,length(q-vec2(.3,.25)));}
  vec4 dd=dist(p);
  if(sheet){                                       // cutting bench: a whole sheet, then the piece alone
    int me=int(uSheet+.5);Glass g=glassAt(p,me,1.);bool in_=id==me||uSnap<0.;
    vec3 c=g.T*table(p+g.n*.12)*(1.+dot(g.n,vec2(-.5,-.75))*1.5);c=mix(c,g.T*.85+.03,g.milk*.86);c+=g.iri*rainbow(g.n.x*1.3+g.n.y+p.x*1.6+p.y*.9)*.22;
    c+=pow(max(dot(normalize(vec3(g.n*1.5,1.)),normalize(vec3(-.3,-.4,.86))),0.),60.)*.22;
    o=vec4(in_?c:mix(c*.62,bg,uSnap),1);return;}
  float e=metal(p,id);
  if(id==0&&e>uPx){                                // beyond the panel
    if(uMode<.5){vec2 c=abs(p-vec2(uA*.5,.5))-vec2(uA*.5,.5)-.03;float r=max(c.x,c.y);if(r<0.){vec2 gr=abs(fract(p*20.+.5)-.5)/20.;float l=1.-smoothstep(uPx*.6,uPx*1.6,min(gr.x,gr.y));bg=vec3(.70,.66,.57)*(.92+.14*texture(uN1,p*2.).b)*(1.-l*.07);}else bg*=mix(.45,1.,smoothstep(0.,.03,r));}
    else bg*=mix(.35,1.,smoothstep(0.,.05,e));
    o=vec4(bg,1);return;}
  vec3 c;
  if(id==0)c=bg;else{
    Glass g=glassAt(p,id,e);
    vec3 paper=vec3(.80,.765,.68)*(.93+.12*texture(uN1,p*2.).b);
    if(uMode<.5){vec2 gr=abs(fract(p*20.+.5)-.5)/20.;paper*=1.-.07*(1.-smoothstep(uPx*.6,uPx*1.6,min(gr.x,gr.y)));}
    if(g.state<.5){c=uMode>1.5?mix(seen(sp,.6),vec3(.62,.60,.56)*(.25+dot(uHor,vec3(.25))),.35):paper*(uMode<.5?1.:.78);c+=pulse(p,id,vec3(.4))*.4;}
    else{
      vec3 back;if(uMode>1.5){vec2 of=g.n*vec2(.20,-.20);float l=.7+4.*g.milk;back=g.iri>.04?vec3(seen(sp+of*.82,l).r,seen(sp+of,l).g,seen(sp+of*1.2,l).b):seen(sp+of,l);back=back*1.5+seen(sp,6.)*.30;}else back=table(p+g.n*.12);
      c=g.T*back;float lum=uMode>1.5?dot(seen(sp,5.),vec3(.33))*1.1+dot(mix(uHor,uZen,.4),vec3(.33))*.6+.05*uSunC.r:.92;
      c*=1.+dot(g.n,vec2(-.5,-.75))*(uMode>1.5?.9:1.5);
      c=mix(c,(g.T*.92+.02)*lum*(1.+dot(g.n,vec2(-.3,-.5))*.6),g.milk*.86);
      float film=g.n.x*1.3+g.n.y*.9+p.x*1.5+p.y*.8+uTime*.02;c+=g.iri*(rainbow(film)*.30+rainbow(film*1.7+.4)*c*.55)*(uMode>1.5?.5*lum:.75);
      c+=pow(max(dot(normalize(vec3(g.n*1.6,1.)),normalize(vec3(-.30,-.42,.86))),0.),70.)*(uMode>1.5?.10:.26);
      if(uMode<.5)c=mix(paper,c,.62);
      if(g.dim>.5){float s=smoothstep(.42,.5,abs(fract((p.x+p.y)*34.)-.5));vec3 y=mix(c*.42,vec3(dot(c,vec3(.33)))*.42,.45);c=mix(y,y*1.7+.02,s*.6);}
      c+=g.lit*(.10+.08*sin(uTime*5.))*vec3(1.,.96,.85);c+=pulse(p,id,g.T)*.75;
    }
    c*=mix(1.,mix(.42,1.,smoothstep(0.,.013,e)),1.-uInk);
  }
  if(uInk>.5){float d=min(id==0?1.:dd.r,dd.g*1.),w=max(.0019,uPx*.85),l=smoothstep(w+uPx,w-uPx*.3,d);c=mix(c,vec3(.045,.035,.075),l*.94);}
  else{float m=smoothstep(uPx*.75,-uPx*.75,e);if(m>0.){vec3 k=metalCol(p,id,e);if(uMode>1.5)k*=.16+.30*dot(uHor,vec3(.2));c=mix(c,k,m);}}
  o=vec4(c,1);}`],

  /* the panel boiled down to textures, so the room can shine light through it cheaply */
  bake: [QUAD, HEAD + PANEL + `in vec2 uv;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;
void main(){vec2 p=vec2(uv.x*uA,uv.y);int id=labelAt(p);float e=metal(p,id);o0=vec4(0);o1=vec4(.5,.5,0,0);o2=vec4(0);if(id==0&&e>uPx)return;
  float m=id==0?1.:smoothstep(uPx,-uPx,e);vec3 T=vec3(.86,.85,.8);vec2 n=vec2(0);float milk=.9,iri=0.;
  if(id!=0){Glass g=glassAt(p,id,e);if(g.state>.5){T=g.T;n=g.n;milk=g.milk;iri=g.iri;T*=mix(.45,1.,smoothstep(0.,.012,e));}}
  o0=vec4(sqrt(clamp(T,0.,1.))*(1.-m),1);o1=vec4(clamp(n*.5+.5,0.,1.),milk,iri);o2=vec4(m>0.?sqrt(clamp(metalCol(p,id,e),0.,1.)):vec3(0),m);}`],

  blur: [QUAD, HEAD + `in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec3 uK;void main(){vec3 c=vec3(0);float s=0.;for(int i=-4;i<=4;i++){float w=exp(-float(i*i)*.11);vec3 x=texture(uT,uv+uK.xy*float(i)).rgb;if(uK.z>0.)x=min(max(x-uK.z,0.),5.);c+=x*w;s+=w;}o=vec4(c/s,1);}`],
  out: [QUAD, HEAD + `in vec2 uv;out vec4 o;uniform sampler2D uT,uB;uniform vec3 uK;uniform float uAA;vec3 bl;float vg;
vec3 T(vec2 p){vec3 c=(textureLod(uT,p,0.).rgb+bl)*uK.y*vg;float m=max(c.r,max(c.g,c.b));if(m>.72){float k=.72+.28*(1.-exp(-(m-.72)/.55));vec3 d=c*k/m;c=mix(d,vec3(k),clamp((m-1.4)*.16,0.,.85));}return pow(max(c,0.),vec3(1./2.2));}
void main(){bl=texture(uB,uv).rgb*uK.x;vec2 q=uv-.5;vg=1.-dot(q,q)*uK.z;vec3 c=T(uv);
  if(uAA>.5){vec2 px=1./vec2(textureSize(uT,0));const vec3 L=vec3(.3,.59,.11);float m=dot(c,L),a=dot(T(uv+px*vec2(-1,-1)),L),b=dot(T(uv+px*vec2(1,-1)),L),d=dot(T(uv+px*vec2(-1,1)),L),e=dot(T(uv+px),L),lo=min(m,min(min(a,b),min(d,e))),hi=max(m,max(max(a,b),max(d,e)));
    if(hi-lo>max(.035,hi*.10)){vec2 g=vec2((d+e)-(a+b),(a+d)-(b+e));g=vec2(g.x,g.y);float r=max((a+b+d+e)*.03125,.0078),k=1./(min(abs(g.x),abs(g.y))+r);g=clamp(g*k,-6.,6.)*px;vec3 A=.5*(T(uv+g*(-1./6.))+T(uv+g*(1./6.))),B=A*.5+.25*(T(uv-g*.5)+T(uv+g*.5));float lb=dot(B,L);c=lb<lo||lb>hi?A:B;}}
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)*.010;o=vec4(c,1);}`]
};
for (const k in SCENE_SRC) SRC['scene_' + k] = [QUAD, HEAD + sceneSource(k)];
const Render = {
  fine: 1024, haze: .3, arrive: 99, way: [0, .5, .5],
  P: {}, q: 1, ready: false, baked: false, dpr: 1, half: false,
  init(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return false;
    this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.P = {}; this.soon = {};
    this.blank = gl.createVertexArray(); this.noise(); this.segInit();
    this.gt = this.tex(gl.RGBA32F, 1024, 6, gl.NEAREST); this.gd = new Float32Array(1024 * 6 * 4);
    this.ready = true; this.F = null; return true;
  },
  /* programs are compiled the first time they are used, or started ahead of time and collected here */
  soon: {},
  start(k) { const gl = this.gl, p = gl.createProgram(), hs = (SRC[k] || (SRC[k] = roomSource(k))).map((t, i) => { const h = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(h, t); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); return { p, hs }; },
  prog(k) {
    const have = this.P[k]; if (have) { have.at = this.stamp = (this.stamp | 0) + 1; return have; } const gl = this.gl, { p, hs } = this.soon[k] || this.start(k); delete this.soon[k];
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(k + ': ' + hs.map(h => gl.getShaderInfoLog(h)).join('\n') + gl.getProgramInfoLog(p));
    for (const h of hs) { gl.detachShader(p, h); gl.deleteShader(h); } const loc = {}, made = this.P[k] = { p, at: this.stamp = (this.stamp | 0) + 1, u: n => n in loc ? loc[n] : loc[n] = gl.getUniformLocation(p, n) }; this.tidy(); return made;
  },
  /* a long evening passes through many rooms: keep the programs of the last few and let the rest go, so an old phone does not run out of memory */
  tidy() { const ks = Object.keys(this.P).filter(k => k.includes(':')); if (ks.length <= 36) return; ks.sort((a, b) => this.P[a].at - this.P[b].at); for (const k of ks.slice(0, ks.length - 28)) { this.gl.deleteProgram(this.P[k].p); delete this.P[k]; delete SRC[k]; }
  },
  tex(fmt, w, h, filter, levels = 1, wrap) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap || gl.CLAMP_TO_EDGE); t.w = w; t.h = h; return t;
  },
  fbo(...ts) { const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); if (ts.length > 1) gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; },
  /* Tileable noise. N1: slope xy, soft clouds, broad swell. N2: hammered dimples xy, fine pebble xy. */
  noise() {
    const n = 512, gl = this.gl; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const val = f => { const g = Float32Array.from({ length: f * f }, rnd); return (x, y) => { const X = x * f / n, Y = y * f / n, i = X | 0, j = Y | 0; let a = X - i, b = Y - j; a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10); const i1 = (i + 1) % f, j1 = (j + 1) % f, p = g[j * f + i], q = g[j * f + i1], r = g[j1 * f + i], s = g[j1 * f + i1]; return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b; }; };
    const sum = (fs, w) => { const o = new Float32Array(n * n), F = fs.map(val); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { let v = 0; for (let k = 0; k < F.length; k++) v += F[k](x, y) * w[k]; o[i] = v; } let a = 9, b = -9; for (const v of o) { if (v < a) a = v; if (v > b) b = v; } for (let i = 0; i < o.length; i++) o[i] = (o[i] - a) / (b - a); return o; };
    const cloud = sum([4, 8, 16, 32, 64, 128], [1, .6, .34, .18, .09, .045]), swell = sum([5, 9, 18], [1, .5, .16]), peb = sum([64, 110, 170], [1, .8, .5]);
    const M = 22, pts = Array.from({ length: M * M }, (_, i) => [(i % M + .5 + (rnd() - .5) * .62) * n / M, ((i / M | 0) + .5 + (rnd() - .5) * .62) * n / M]), ham = new Float32Array(n * n);
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { let d1 = 1e9, d2 = 1e9; const X = x * M / n | 0, Y = y * M / n | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = pts[((Y + b + M) % M) * M + (X + a + M) % M]; let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } const e = Math.sqrt(d2) - Math.sqrt(d1); ham[i] = 1 - Math.exp(-e * .16) - d1 * .0012; }
    const slope = (h, k) => (x, y) => [(h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * k, (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * k];
    const pack = (a, b) => { const o = new Uint8Array(n * n * 4); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const p = a(x, y), q = b(x, y); o[i] = p[0]; o[i + 1] = p[1]; o[i + 2] = q[0]; o[i + 3] = q[1]; } return o; };
    const s8 = v => Math.max(0, Math.min(255, 127.5 + v * 127.5)), sw = slope(swell, 11), hm = slope(ham, 1.9), pb = slope(peb, 2.7);
    const up = d => { const t = this.tex(gl.RGBA8, n, n, gl.LINEAR, 10, gl.REPEAT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); return t; };
    this.n1 = up(pack((x, y) => sw(x, y).map(s8), (x, y) => [cloud[y * n + x] * 255, swell[y * n + x] * 255])); this.n2 = up(pack((x, y) => hm(x, y).map(s8), (x, y) => pb(x, y).map(s8)));
  },
  segInit() {
    const gl = this.gl; this.sv = gl.createVertexArray(); gl.bindVertexArray(this.sv); const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.sb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.sb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 24, 16); gl.vertexAttribDivisor(2, 1); gl.bindVertexArray(null);
  },
  /* upload a new set of pieces */
  setGeometry(g, shape, side) {
    const gl = this.gl, big = matchMedia('(pointer: coarse)').matches ? 1100 : 1400, S = big / Math.max(1, g.A), w = Math.round(g.A * S), h = Math.round(S);
    for (const t of [this.dt, this.lt]) if (t) gl.deleteTexture(t); if (this.df) gl.deleteFramebuffer(this.df);
    this.dt = this.tex(this.half ? gl.RGBA16F : gl.RGBA8, w, h, gl.LINEAR); this.df = this.fbo(this.dt);
    const lab = new Uint8Array(g.W * g.H * 4), ax = g.pieces.map(p => p ? Math.max(0, Math.min(255, p.x / g.A * 255)) : 0), ay = g.pieces.map(p => p ? Math.max(0, Math.min(255, p.y * 255)) : 0); for (let i = 0; i < g.lab.length; i++) { const l = g.lab[i]; lab[i * 4] = l & 255; lab[i * 4 + 1] = l >> 8; lab[i * 4 + 2] = ax[l] || 0; lab[i * 4 + 3] = ay[l] || 0; }
    this.lt = this.tex(gl.RGBA8, g.W, g.H, gl.NEAREST); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, g.W, g.H, gl.RGBA, gl.UNSIGNED_BYTE, lab);
    if (!side) { this.edge = this.edgeOf(shape, g.A); this.edgeKey = shape; this.edges(); }
    this.g = g; const o = []; const add = (p, k) => { for (let i = 0; i + 3 < p.length; i += 2) o.push(p[i], p[i + 1], p[i + 2], p[i + 3], k, 0); };
    for (const l of g.lines) add(l.p, 0); add(outline(shape), 1); this.segs = o; this.setJoints(g.joints);
  },
  /* how far every point of the wall is from the opening, for frames and spilled light: red for the window, green for its companions */
  edgeOf(shape, a) { const eo = outline(shape), en = 192, ed = new Float32Array(en * en); for (let y = 0; y < en; y++) for (let x = 0; x < en; x++) ed[y * en + x] = nearestOn(eo, (x + .5) / en * (a + 1) - .5, (y + .5) / en * 2 - .5).d; return ed; },
  edges() { const gl = this.gl, n = 192, d = new Float32Array(n * n * 2); for (let i = 0; i < n * n; i++) { d[i * 2] = this.edge[i]; d[i * 2 + 1] = this.sideEdge ? this.sideEdge[i] : 9; } if (!this.et) this.et = this.tex(gl.RG16F, n, n, gl.LINEAR); gl.bindTexture(gl.TEXTURE_2D, this.et); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, n, gl.RG, gl.FLOAT, d); },
  setJoints(js) {
    const gl = this.gl, o = this.segs.slice(); for (const j of js) if (j.r > 0) o.push(j.x, j.y, j.x, j.y, 2, j.r);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.df); gl.viewport(0, 0, this.dt.w, this.dt.h); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); const seg = this.prog('seg'); gl.useProgram(seg.p); gl.uniform1f(seg.u('uA'), this.g.A);
    gl.bindVertexArray(this.sv); gl.bindBuffer(gl.ARRAY_BUFFER, this.sb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(o), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.blendEquation(gl.MIN); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, o.length / 6); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.bindVertexArray(null); this.baked = false;
  },
  putGlass(id, g, flags = {}) {
    const d = this.gd, w = 1024 * 4, set = (r, ...v) => v.forEach((x, i) => d[r * w + id * 4 + i] = x);
    if (!g) { set(4, 0, 0, 0, flags.lit ? 1 : 0); return; }
    const t = TEXTURES[g.t] || TEXTURES.cathedral;
    set(0, ...lin(hexRgb(g.c)).map(v => Math.max(.004, v)), g.a || 0); set(1, ...lin(hexRgb(secondColour(g))), g.k || 0); set(2, t.w || 0, t.h || 0, t.r || 0, t.g || 0); set(3, t.s || 0, t.k || 0, t.o || 0, t.i || 0); set(4, t.b || 0, 1, flags.dim ? 1 : 0, flags.lit ? 1 : 0);
  },
  flushGlass() { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.gt); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 6, gl.RGBA, gl.FLOAT, this.gd); this.baked = false; },
  size(w, h) {
    const gl = this.gl; if (this.F && this.F.w === w && this.F.h === h) return; this.cv.width = w; this.cv.height = h;
    if (this.F) { for (const x of this.F.all) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } gl.deleteTexture(this.F.g0); gl.deleteTexture(this.F.g1); gl.deleteFramebuffer(this.F.gf); }
    const mk = (a, b) => { const t = this.tex(this.half ? gl.RGBA16F : gl.RGBA8, Math.max(2, a), Math.max(2, b), gl.LINEAR); return { t, f: this.fbo(t), w: t.w, h: t.h }; };
    const q = () => mk(w >> 2, h >> 2), e = () => mk(w >> 4, h >> 4), res = mk(w, h), a = q(), b = q(), a2 = q(), b2 = q(), c = e(), d = e(); const g0 = this.tex(this.half ? gl.RGBA16F : gl.RGBA8, a.w, a.h, gl.LINEAR), g1 = this.tex(gl.RGBA8, a.w, a.h, gl.LINEAR); this.F = { w, h, res, a, b, a2, b2, c, d, g0, g1, gf: this.fbo(g0, g1), all: [res, a, b, a2, b2, c, d] };
  },
  use(k) { const P = this.prog(k); this.gl.useProgram(P.p); this.gl.bindVertexArray(this.blank); this.unit = 0; return P.u; },
  bind(u, name, t) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + this.unit); gl.bindTexture(t.arr ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, t); gl.uniform1i(u(name), this.unit++); gl.activeTexture(gl.TEXTURE0); },
  panelUniforms(u, o) {
    const gl = this.gl; this.bind(u, 'uD', this.dt); this.bind(u, 'uL', this.lt); this.bind(u, 'uG', this.gt); this.bind(u, 'uN1', this.n1); this.bind(u, 'uN2', this.n2);
    gl.uniform1f(u('uA'), this.g.A); gl.uniform1f(u('uLW'), o.lw); gl.uniform1f(u('uBW'), o.bw); gl.uniform1f(u('uFoil'), o.foil ? 1 : 0); gl.uniform3fv(u('uMetal'), o.metal); gl.uniform1f(u('uShine'), o.shine); gl.uniform1f(u('uBare'), o.bare); gl.uniform1f(u('uTime'), o.time || 0);
  },
  sky(u, s) {
    const gl = this.gl; this.lastSky = s; for (const [k, v] of [['uZen', s.zen], ['uHor', s.hor], ['uSunC', s.sun], ['uSunD', s.dir]]) gl.uniform3fv(u(k), v);
    this.bind(u, 'uO', this.O.t); gl.uniform4fv(u('uBox'), this.box); gl.uniform4fv(u('uPul[0]'), this.pulses);
  },
  pulses: new Float32Array(32).fill(-1), tap: [0, 0, -1, 0], pokes: new Float32Array(16).fill(-1), pokeCol: new Float32Array(12), lampCol: new Float32Array(48), candles: new Float32Array(64), radii: new Float32Array(16), lamps: 0, pal: new Float32Array(18).fill(.5),
  /* paint the outside. box: centre and half-size of the part that will be looked at */
  scenery(view, s, box, time, w, h) {
    const gl = this.gl, k = Math.min(1, (this.sharp > 1 ? 1300 : 900) / Math.max(w, h)); w = Math.max(16, Math.round(w * k / 16) * 16); h = Math.max(16, Math.round(h * k / 16) * 16);
    if (!this.O || this.O.w !== w || this.O.h !== h) { if (this.O) { gl.deleteTexture(this.O.t); gl.deleteFramebuffer(this.O.f); } const t = this.tex(this.half ? gl.RGBA16F : gl.RGBA8, w, h, gl.LINEAR, Math.floor(Math.log2(Math.max(w, h))) + 1); this.O = { t, f: this.fbo(t), w, h }; }
    this.box = box; const u = this.use('scene_' + view); this.bind(u, 'uN1', this.n1); this.bind(u, 'uN2', this.n2);
    for (const [n, v] of [['uZen', s.zen], ['uHor', s.hor], ['uDisc', s.disc], ['uLit', s.lit]]) gl.uniform3fv(u(n), v); gl.uniform4fv(u('uOrb'), s.orb); gl.uniform4fv(u('uBox'), box); gl.uniform4fv(u('uTap'), this.tap); gl.uniform1f(u('uT'), time); gl.uniform1f(u('uNight'), s.night); gl.uniform1f(u('uFlash'), s.flash || 0); gl.uniform1f(u('uSeed'), s.seed || .3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.O.f); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, this.O.t); gl.generateMipmap(gl.TEXTURE_2D);
  },
  /* o: org [x,y] and scale in device pixels, mode 0 draw / 1 table / 2 held to the light */
  drawPanel(o) {
    const gl = this.gl, w = this.F.w, h = this.F.h;
    if (o.mode > 1) { const k = 1.12, x0 = (-o.org[0] / o.scale - this.g.A / 2) * k, x1 = ((w - o.org[0]) / o.scale - this.g.A / 2) * k, y0 = .16 - ((h - o.org[1]) / o.scale - .5) * k, y1 = .16 - (-o.org[1] / o.scale - .5) * k, m = .16; this.scenery(o.view, o.sky, [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + m, (y1 - y0) / 2 + m], o.time, w, h); }
    else if (!this.O) this.scenery('garden', o.sky, [0, .16, .5, .5], 0, 64, 64);
    const u = this.use('panel'); this.panelUniforms(u, o); this.sky(u, o.sky);
    gl.uniform2f(u('uOrg'), ...o.org); gl.uniform2f(u('uRes'), w, h); gl.uniform1f(u('uScale'), o.scale); gl.uniform1f(u('uPx'), 1 / o.scale); gl.uniform1f(u('uMode'), o.mode); gl.uniform1f(u('uInk'), o.ink ? 1 : 0); gl.uniform1f(u('uSheet'), o.sheet || 0); gl.uniform1f(u('uSnap'), o.snap || 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.res.f); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); this.finish(o.mode > 1 ? [.08 + .20 * this.haze, 1.05, .30] : [.08, 1, .30], o.mode > 1 ? .8 : .95);
  },
  /* small previews of real glass, painted into 2D canvases */
  swatches(list, n = 88) {
    const gl = this.gl; if (!this.sw || this.sw.w !== n) { this.sw = this.tex(gl.RGBA8, n, n, gl.LINEAR); this.swf = this.fbo(this.sw); }
    const o = { lw: .001, bw: .001, foil: 0, metal: [0, 0, 0], shine: 1, bare: 1 }, px = new Uint8Array(n * n * 4), sky = this.lastSky; if (!this.g || !sky) return;
    for (const [cv, g] of list) {
      this.putGlass(1023, { ...g, k: .3 }); const keep = this.baked; this.flushGlass(); this.baked = keep; const u = this.use('panel'); this.panelUniforms(u, o); this.sky(u, sky);
      gl.uniform2f(u('uOrg'), -40, -90); gl.uniform2f(u('uRes'), n, n); gl.uniform1f(u('uScale'), g.t === 'bevel' ? 260 : 300); gl.uniform1f(u('uPx'), 1 / 300); gl.uniform1f(u('uMode'), 1); gl.uniform1f(u('uInk'), 0); gl.uniform1f(u('uSheet'), 1023); gl.uniform1f(u('uSnap'), -1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.swf); gl.viewport(0, 0, n, n); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px);
      cv.width = cv.height = n; const c = cv.getContext('2d'), im = c.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (y * n + x) * 4, b = ((n - 1 - y) * n + x) * 4; for (let k = 0; k < 3; k++) im.data[a + k] = 255 * (px[b + k] / 255) ** .4545; im.data[a + 3] = 255; } c.putImageData(im, 0, 0);
    }
  },
  blur(s, d, x, y, t) { const gl = this.gl, u = this.use('blur'); this.bind(u, 'uT', s.t); gl.uniform3f(u('uK'), x, y, t); gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); gl.drawArrays(gl.TRIANGLES, 0, 3); },
  finish(k, th) {
    const gl = this.gl, F = this.F, pass = (...a) => this.blur(...a);
    pass(F.res, F.a, 1 / F.a.w, 0, th); pass(F.a, F.b, 0, 1.2 / F.a.h, 0); pass(F.b, F.c, .8 / F.c.w, 0, 0); pass(F.c, F.d, 0, 1.2 / F.c.h, 0); pass(F.d, F.c, 1.6 / F.c.w, 0, 0); pass(F.c, F.d, 0, 1.6 / F.c.h, 0);
    const u = this.use('out'); this.bind(u, 'uT', F.res.t); this.bind(u, 'uB', F.d.t); gl.uniform3f(u('uK'), ...k); gl.uniform1f(u('uAA'), 1); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, F.w, F.h); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
};
