/* More lights. Same rules as lamps.js: each arrives by a small impossible event of its own, and does something only it could do when a strong note lands.
   Kinds that stand are drawn in units of w measured from their own foot (Y), so that they also work in the open air, where there is no floor to measure from. */
const LAMP_MORE = LAMP_LIB + `
/* one of the window's own colours, as paint */
vec3 glassAlb(int i){vec3 f=uPal[i%6];f*=f;return mix(f/max(max(f.r,f.g),max(f.b,.05)),vec3(1.),.05);}
/* let go at a from height H, lands at b, two small bounces */
float drop(float g,float a,float b,float H){float t=clamp((g-a)/(b-a),0.,1.),k=max(g-b,0.);return H*(1.-t*t)+.55*abs(sin(min(k*22.,6.2832)))*exp(-k*17.)*step(b,g);}
`;
/* on a big screen the name of the piece takes up a corner and lamps keep clear of it; people in front of it need not */
const broad = c => 1.12 + .22 * part(c.hw, 1.25, 1.5);
/* people in front of us stand below the edge of the picture, so only their arms are seen. The engine has pulled z in to where the floor leaves the screen (zb); two fifths of the way from there to the eye, the ray through that edge is .6 m up. The last term keeps them from sliding sideways as the view sways. Returns how much smaller things must be there to look the same size */
const infront = (p, k, c) => { if (c.open) { p.x *= broad(c) / 1.12; p.y -= p.w * 1.35; p.w *= .80; return 1; } const zb = p.z - (k % 3) * .05 + .12, f = (c.D - zb) * .6 / (c.D - .5); p.z = zb + (c.D - zb) * .4; p.y = .6; p.x = p.x * f * broad(c) + .19 * Math.sin(c.t * .10) * p.z / c.D; p.w *= f; return f; };
/* the neon signs: each is two tubes, and each tube one or more strokes. Bent here, once, into short straight pieces for the shader */
const TUBES = (() => {
  const arc = (x, y, r, a, b, n = 40, ry = r, tilt = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n, u = r * Math.cos(t), v = ry * Math.sin(t); return [x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt)]; });
  const bend = (...P) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let k = 0; k < 12; k++) { const t = k / 12; o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } return [...o, P[P.length - 1]]; };
  const heart = k => Array.from({ length: 61 }, (_, i) => { const a = i / 60 * Math.PI * 2 + Math.PI, s = Math.sin(a); return [k * 1.0 * s ** 3, k * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15.5 + .08]; });
  const star = (x, y, r, q) => Array.from({ length: 11 }, (_, i) => { const a = i / 10 * Math.PI * 2, d = i % 2 ? r * q : r; return [x + d * Math.sin(a), y + d * Math.cos(a)]; });
  const cx = .10, cy = .36, frond = (dx, dy, lift) => bend([cx, cy], [cx + dx * .52, cy + dy * .5 + lift], [cx + dx, cy + dy]);
  const signs = [
    [[heart(1)], [heart(.62)]],
    [[bend([-.16, -1], [-.10, -.55], [.02, -.05], [cx, cy])], [frond(-.98, -.30, .30), frond(-.62, .30, .20), frond(.10, .62, .12), frond(.74, .30, .20), frond(.92, -.34, .30)]],
    [[[[.24, 1.02], [-.52, -.06], [-.02, -.06], [-.24, -1.02], [.54, .22], [.04, .22], [.24, 1.02]]], [arc(0, 0, 1.22, 1.2, 1.2 + Math.PI * 2 - .7, 60)]],
    [[[...arc(0, 0, .98, .4444 + .8895, .4444 + Math.PI * 2 - .8895, 50), ...arc(.42 * 1.0316, .2 * 1.0316, .7737, .4444 - 1.392, .4444 + 1.392 - Math.PI * 2, 40)]], [star(.62, .34, .36, .45)]],
    [[arc(0, 0, .72, 1.9, 1.9 + Math.PI * 2, 60)], [arc(0, 0, 1.30, Math.PI * .84, Math.PI * 2.16, 50, .36, .38)]],
    [[arc(-.52, -.66, .27, 0, Math.PI * 2, 24, .20, .3).concat([[-.26, -.58], [-.26, .66]]), arc(.60, -.44, .27, 0, Math.PI * 2, 24, .20, .3).concat([[.86, -.36], [.86, .90]])], [[[-.26, .66], [.86, .90]], [[-.26, .38], [.86, .62]]]],
    [[[[-.56, .30], [-.42, -.86], [.42, -.86], [.56, .30], [-.56, .30]]], [bend([-.56, .30], [-.60, .52], [-.34, .66], [-.10, .80], [.16, .74], [.36, .64], [.60, .52], [.56, .30]), [[.14, .76], [.40, 1.26], [.66, 1.26]]]],
    [[[[0, -.98], [0, -.12], [-.92, .82], [.92, .82], [0, -.12]], [[-.46, -.98], [.46, -.98]]], [[[-.42, .22], [.86, 1.24]], arc(.10, .60, .17, 0, Math.PI * 2, 16)]],
    [[bend([-.98, .10], [-.90, .62], [-.35, .92], [.30, .74], [.58, .16], [.58, -.40]), [[.12, -.34], [.58, -.98], [1.04, -.34]]], [star(-.18, .02, .46, .42)]]
  ];
  const cut = (paths, n) => { const len = paths.map(p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0)), all = len.reduce((a, b) => a + b), out = []; let left = n;
    paths.forEach((p, k) => { const last = k === paths.length - 1, m = last ? left : Math.max(1, Math.round(n * len[k] / all)); left -= m;
      const at = s => { let d = s * len[k]; for (let i = 1; ; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= l + 1e-9 || i === p.length - 1) { const f = Math.min(1, d / (l || 1)); return [0, 1].map(j => p[i - 1][j] + (p[i][j] - p[i - 1][j]) * f); } d -= l; } };
      /* things with corners keep them: a whole number of pieces to each side */
      const c = p.length < 13, pts = Array.from({ length: m + 1 }, (_, i) => { if (!c) return at(i / m); const g = i * (p.length - 1) / m; if (m < p.length - 1) return at(i / m); const per = Math.floor(m / (p.length - 1)), a = Math.min(p.length - 2, Math.floor(i / per)), f = Math.min(1, (i - a * per) / (a === p.length - 2 ? m - a * per : per)); return [0, 1].map(j => p[a][j] + (p[a + 1][j] - p[a][j]) * f); }); /* the fifth number is how far the curve bows away from the straight piece, so that a circle of a dozen pieces is still a circle */
      for (let i = 0; i < m; i++) { const [x, y] = pts[i], dx = pts[i + 1][0] - x || 1e-4, dy = pts[i + 1][1] - y, h = at((i + .5) / m); out.push([x, y, dx, dy, c ? 0 : ((h[1] - y) * dx - (h[0] - x) * dy) / Math.hypot(dx, dy)]); } }); return out; };
  const glsl = (name, n, w) => { const all = signs.flatMap(s => cut(s[w], n)), N = all.length; return `const vec4 ${name}[${N}]=vec4[${N}](${all.map(v => `vec4(${v.slice(0, 4).map(x => x.toFixed(4)).join()})`).join()});\nconst float ${name}S[${N}]=float[${N}](${all.map(v => v[4].toFixed(4)).join()});\n`; };
  return { n: signs.length, code: glsl('NEA', 16, 0) + glsl('NEB', 12, 1) };
})();
const LAMPS_2 = {
  /* EGGS: a clutch of dragon eggs comes rolling in from the wings and rocks to rest. Lit, the shell cracks and somebody looks out; on a strong note the lid jumps */
  eggs: { n: 4, sound: 'crystal', rise: 3.0, light: [.21, 0, .4], halo: [.0010, .012], reach: [2.3, 3.6, 99], common: LAMP_MORE + `
vec2 eggW(vec2 q){float t=q.y/1.28;return vec2(q.x/(1.-.17*t),t);}
float eggD(vec2 q){return (length(eggW(q))-1.)*.98;}
vec3 eggSkin(vec2 q,float on,vec3 G,vec3 body,float sd){vec2 a=eggW(q);float zz=sqrt(max(0.,1.-dot(a,a)));vec3 n=vec3(a,zz);vec2 p=vec2(atan(n.x,n.z)*2.5+20.,asin(clamp(a.y,-1.,1.))*3.7+20.);float ry=floor(p.y),ed=0.,up=0.,id=0.,dx=0.;
  for(int j=0;j<3;j++){float r=ry-1.+float(j),dy=p.y-r,o=mod(r,2.)*.5,cx=floor(p.x-o)+.5+o,x=p.x-cx,k=.60*(1.-pow(max(dy,0.)/1.62,2.2))-abs(x);if(k>0.||j==2){ed=k;up=dy;id=h1(vec2(cx,r)+sd);dx=x;break;}}
  float dome=smoothstep(0.,.20,ed),lit_=dot(normalize(n+vec3(dx*.9,.35-up*.45,0.)),normalize(vec3(-.35,.65,.65)));vec3 al=mix(pow(G,vec3(1.5))*.34,G*.62,id*.7)+.015;
  vec3 c=al*((body+kin)*(.35+1.2*max(lit_,0.))+rimL*(.25+1.1*max(n.y,0.)))*(.35+.65*dome);c+=(body*1.3+kin+rimL*1.2)*(.25+.5*G)*pow(max(lit_,0.),14.)*dome;
/* light soaks through the shell from inside: strongest by the crack */
  c+=min(on,1.9)*al*vec3(2.1,.95,.42)*(.22+.95*smoothstep(-1.,.45,a.y))*(.55+.45*dome)*(.4+.6*zz);return c*mix(.45,1.,smoothstep(0.,.45,zz));}`,
    links: FOOT(1.5), colour: k => { const g = glassTint(k * 5 + 1, .05); return [g[0] * .45 + .60, g[1] * .45 + .24, g[2] * .45 + .05]; },
    draw: `
  float g=s.y,pw=px/w,sg=P.x-uP.x>-.03?1.:-1.,r1=1.-smoothstep(0.,.74,g),an=-sg*28.*r1*r1*(1.3-.3*r1)+.42*sin((g-.60)*34.)*exp(-(g-.60)*13.)*step(.60,g);vec3 T=glassAlb(i);vec2 q=rot(an)*(e/w);
  float op=smoothstep(.0,.95,on)*step(.75,g)*(.75+.75*s.z),D=eggD(q);
  if(D<.9){float jag=.30+.12*(abs(fract(q.x*1.9+s.w)-.5)*2.-.5)+.05*sin(q.x*17.+s.w*30.);
  /* inside, and somebody in there */
  if(op>.03){float m=cv(max(D+.06,abs(q.y-.42-.3*op)-.16-.55*op),pw);if(m>0.){float ed=smoothstep(-.30,-.02,D);vec3 in_=mix(vec3(.10,.028,.012),vec3(3.2,1.25,.26),ed*ed)*min(on,1.7)+T*.03;
    float bl=smoothstep(.02,.06,abs(fract(uTime*.19+s.w*3.)-.5)),lk=.07*sin(uTime*.6+s.w*8.);vec2 ey=vec2(abs(q.x-lk)-.27,(q.y-.50-.10*op)/max(bl,.08));in_=mix(in_,vec3(2.6,1.7,.28)*(.4+.6*min(on,1.3)),cv(length(ey*vec2(1.,1.12))-.17,pw));in_=mix(in_,vec3(.01),cv(length((ey-vec2(sign(q.x-lk)*-.02,0.))*vec2(2.7,.92))-.13,pw)*bl);c=mix(c,in_,m);}}
  {float m=cv(max(D,q.y-jag),pw);if(m>0.){vec3 k=eggSkin(q,on,T,body,s.w*7.);k+=vec3(3.,1.1,.2)*min(on,1.8)*op*smoothstep(-.12,0.,q.y-jag)*.5;c=mix(c,k,m);}}
  /* the lid, tipped back */
  {float sd=s.w>.5?1.:-1.;vec2 v=rot(.36*op*sd)*(q-vec2(.20*sd*op,.66*op*(1.+.05*sin(uTime*2.+s.w*9.))));float jg=.30+.12*(abs(fract(v.x*1.9+s.w)-.5)*2.-.5)+.05*sin(v.x*17.+s.w*30.),m=cv(max(eggD(v),jg-v.y),pw);if(m>0.){vec3 k=eggSkin(v,on*.8,T,body,s.w*7.);k+=vec3(3.,1.2,.25)*min(on,1.8)*op*smoothstep(.13,0.,v.y-jg)*.5;c=mix(c,k,m);}}}
  if(s.z>.05)for(int j=0;j<4;j++){float r2=fract(s.w*7.+float(j)*.618),u=1.-s.z;vec2 at=vec2((r2-.5)*1.5+.3*sin(u*9.+r2*20.),.7+u*(1.6+r2));c+=vec3(3.,1.,.2)*cv(length(e/w-at)-.045,pw)*s.z;}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2, w = .160 + .036 * c.r; return { x: (Math.sign(c.u || 1) * Math.pow(a, .9) * c.hw * .84) + (c.r - .5) * .05, y: w * 1.30, z: k % 2 ? .56 : .36, w }; },
    enter(p, e, k, c) { const r = 1 - part(e, 0, .74), a = 28 * r * r * (1.3 - .3 * r), co = Math.cos(a), si = Math.sin(a); p.x += (c.u < -.01 ? -1 : 1) * a * p.w * 1.1; p.y = p.w * (Math.sqrt(1.63 * co * co + si * si) + .02); } },

  /* BRAZIER: three swords fall out of the dark and stand quivering in the floor; a basket of coals lands on their hilts, and catches */
  brazier: { n: 4, sound: 'candle', smoke: true, rise: 3.2, light: [.32, 0, 1.2], halo: [.0012, .009], reach: [2.7, 14, 99], common: LAMP_MORE, links: FOOT(1.7), colour: () => [1.1, .46, .13],
    draw: `
  float g=s.y,pw=px/w,X=e.x/w,Y=e.y/w+3.7;if(g>.75&&Y>8.5)return;vec3 iron=vec3(.10,.085,.08),st=vec3(.62,.64,.70);
  for(int j=0;j<3;j++){float q=j==0?0.:j==1?-1.:1.,t0=.02+.13*float(j==0?1:j==1?0:2),k=max(g-t0-.16,0.),tt=clamp((g-t0)/.16,0.,1.);if(g<t0)continue;
    vec2 v=vec2(X-q*1.30,Y-13.*(1.-tt*tt)+.12);v=rot(q*.40+.10*sin(k*90.)*exp(-k*11.))*v;float hw_=mix(.05,.25,smoothstep(0.,.75,v.y)),d=max(abs(v.x)-hw_,max(-v.y,v.y-3.15)),m=cv(d,pw)*step(0.,Y);
    if(m>0.){float u=v.x/hw_,fu=smoothstep(.34,.24,abs(u))*step(.7,v.y),face=v.x*(q+.3)<0.?1.25:.55;vec3 a=st*((body+kin)*(.35+.85*face)+rimL*(.4+.8*face))+min(on,1.8)*vec3(1.2,.55,.18)*st*face*(.12+.8*exp((v.y-3.1)*1.1));a*=mix(1.,.55,fu);a+=(body+kin+rimL+min(on,1.6)*vec3(.6,.28,.09)*smoothstep(.0,3.,v.y))*smoothstep(.10,.0,abs(abs(u)-.93))*.8;c=mix(c,a*(j==0?.6:1.),m);}
    vec2 vg=v-vec2(0.,3.25);float dg=sbox(vg-vec2(0.,.10*vg.x*vg.x),vec2(.78,.10),.06);dg=min(dg,length(vec2(abs(vg.x)-.80,vg.y-.07))-.15);c=mix(c,metal(vec3(.80,.52,.20),clamp(vg.y*7.,-1.,1.)*-.7,.3,on,G,body),cv(dg,pw)*step(0.,Y));
    float dh=max(abs(v.x)-.115,abs(v.y-3.78)-.46);c=mix(c,turned(vec3(.16,.05,.04)*(.7+.5*sin(v.y*40.+v.x*9.)),clamp(v.x/.115,-1.,1.),.1,.1,body)+min(on,1.6)*G*.05,cv(dh,pw)*step(0.,Y));c=mix(c,metal(vec3(.80,.52,.20),clamp(v.x/.2,-1.,1.),.3,on,G,body),cv(length(v-vec2(0.,4.34))-.20,pw)*step(0.,Y));}
  if(g<.5)return;float y=Y-3.35-drop(g,.50,.68,11.);
  /* coals, heaped */
  {float d=max(length(vec2(X*.62,(y-.98)*1.35))-.92,.95-y);float m=cv(d,pw);if(m>0.){vec2 cq=vec2(X*2.2,y*2.8),ci=floor(cq),cf=fract(cq)-.5;float md=9.,m2=9.,id=0.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 o=vec2(a,b),pp=o+(h2(ci+o)-.5)*.8;float l=length(cf-pp);if(l<md){m2=md;md=l;id=h1(ci+o+3.);}else m2=min(m2,l);}float ge=smoothstep(.02,.22,m2-md),ho=.45+.55*sin(uTime*(1.+id)+id*20.);
    c=mix(c,vec3(.05,.042,.045)*((body+kin)*2.+rimL)*(.4+ge)+min(on,1.9)*(mix(vec3(3.2,1.05,.14),vec3(.75,.10,.01)*(.5+.9*ho),ge)),m);}}
  float fl=on*smoothstep(.68,.74,g);
  /* one fire made of five tongues: red at the skin, orange, and straw at the heart */
  if(fl>.05&&y>.6&&y<6.){float L=min(fl*1.6,1.)*(1.+.40*s.z),d=9.;for(int j=0;j<5;j++){float q=float(j)-2.,rr=fract(s.w*3.+float(j)*.618),H=(2.5-.52*abs(q)+.5*rr)*L*(.88+.14*sin(uTime*(5.+3.*rr)+rr*20.)),t=clamp((y-.85)/H,0.,1.),xx=X-q*.44-(.20*sin(uTime*(2.3+rr)+rr*9.-t*3.)+.12*q)*t*t*1.5;d=smn(d,max((abs(xx)-.44*pow(1.-t,.75)*(.55+.9*t*(1.-t)*2.))*.9,y-.85-H),.16);}
    float m=cv(d,pw*(1.+soft*3.));if(m>0.){float k=clamp(-d/.34,0.,1.),up=clamp((y-1.)/2.4,0.,1.);vec3 f=mix(vec3(2.1,.30,.02),vec3(3.0,.95,.10),smoothstep(0.,.35,k));f=mix(f,vec3(3.9,2.35,.62),smoothstep(.30,.95,k)*(1.-.55*up));c=mix(c,f*(.72+.28*min(fl,1.6)),m*.96);}}
  /* the basket: straps and two hoops, the fire showing between */
  {float ty=clamp(y/1.05,0.,1.),R=mix(.62,1.42,pow(ty,.6)),u=clamp(X/R,-1.,1.),as=asin(u),body_=max(abs(X)-R,max(-y,y-1.10)),strap=abs(fract(as*1.75+.5)-.5)*R/1.75*max(arc01(u),.25)-.10,hoop=min(abs(y-1.02)-.14,min(abs(y-.52)-.06,abs(y-.05)-.10)),d=max(body_,min(strap,hoop));
    c=mix(c,vec3(.010,.008,.008)+min(on,1.8)*vec3(1.6,.36,.04)*(.35+.9*N(vec2(as*.4+s.w,y*.4-uTime*.04)).b*ty),cv(body_,pw)*.92);
    float m=cv(d,pw);if(m>0.){vec3 a=turned(iron*(.8+.5*N(vec2(as,y)*.7).b),u,.35*smoothstep(.98,1.12,y),.22,body);a+=min(on,1.8)*vec3(1.2,.40,.08)*iron*(.8+3.*smoothstep(.85,1.1,y));a+=min(on,1.7)*vec3(1.4,.42,.07)*.35*smoothstep(-.06,.0,min(strap,hoop));c=mix(c,a,m);}
    float cr=max(abs(fract(as*1.75)-.5)*R*.57*max(arc01(u),.3)-.17+(y-1.1)*.42,max(1.08-y,abs(X)-R));c=mix(c,turned(iron,u,.3,.3,body)+min(on,1.8)*vec3(1.2,.40,.08)*.12,cv(cr,pw)*step(y,1.6));}
  for(int j=0;j<6;j++){float r2=fract(s.w*7.+float(j)*.618),t=fract(uTime*(.22+.2*r2)+r2*5.);vec2 at=vec2((r2-.5)*1.4+.35*sin(t*8.+r2*20.),1.7+t*(3.2+s.z*1.4));c+=vec3(3.2,1.1,.2)*cv(length(vec2(X,y)-at)-.05*(1.-t*.5),pw)*(1.-t)*min(fl,1.)*step(r2,.35+s.z);}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2, w = .080 + .008 * c.r; return { x: Math.sign(c.u || .01) * Math.pow(a, .8) * c.hw * .86, y: w * 3.7, z: k % 2 ? .62 : .44, w }; }, enter() {} },

  /* LAVALAMP: the wax turns up on its own, oozing out of the floor and drifting about in the air; then a base, a glass and a cap come and catch it. A strong note makes it swell */
  lavalamp: { n: 5, sound: 'flower', rise: 3.8, light: [.20, 0, .4], halo: [.0010, .012], reach: [2.6, 9, 99], common: LAMP_MORE, links: FOOT(1.4), colour: k => glassTint(k * 5 + 2, .05),
    draw: `
  float g=s.y,pw=px/w,X=e.x/w,Y=e.y/w+3.2,free=1.-smoothstep(.50,.72,g),ab=.12+.88*smoothstep(0.,1.,min(on,1.));vec3 wx=G,lq=pow(G.brg*.55+G*.45,vec3(1.5))*.8+.02,mt=vec3(.72,.62,.50);
  float yg=Y-drop(g,.52,.72,8.),t=clamp((yg-1.55)/4.0,0.,1.),R=mix(1.10,.66,t)*(1.+.05*sin(t*3.14)),dg=max(abs(X)-R,max(1.55-yg,yg-5.6)),mg=cv(dg,pw)*step(.52,g),u=clamp(X/R,-1.,1.),z=arc01(u);
  if(mg>0.){vec3 T=pow(lq/max(max(lq.r,lq.g),lq.b),vec3(.6+.8*(1.-z)));c=mix(c,c*T*.25+T*((body+kin)*.35+rimL*.35)+min(on,1.8)*T*(.10+1.25*exp(-t*2.6)+.12*z),mg);}
  /* the wax: a pool, and drops that leave it and come home */
  if(Y<7.5&&abs(X)<2.4){float d=g>.5?length(vec2(X,(Y-1.50-.12*ab)*1.7))-mix(.92,.5,free):9.;
  for(int j=0;j<5;j++){float q=float(j),r1=fract(s.w*7.+q*.618),r2=fract(s.w*13.+q*.377),ph=uTime*(.13+.11*r1)+r2*6.28,hh=.5-.5*cos(ph),yy=mix(1.75+.12*q,2.0+hh*3.1,smoothstep(.12,1.,ab));yy=mix(yy,mix(-1.,1.4+4.*r2+.4*sin(uTime+q),smoothstep(.02+.06*q,.36+.05*q,g)),free);float xx=mix(sin(ph*1.7+q*2.)*.30,(r1-.5)*3.2+.3*sin(uTime*1.3+q*2.),free),rr=(.30+.26*r1)*(1.+.35*s.z)*mix(1.,.9,hh);vec2 v=vec2(X-xx,Y-yy);v.y*=1.-.22*sin(uTime*.9+q*2.);d=smn(d,length(v)-rr,.55);}
  float m=cv(d,pw)*step(0.,Y)*mix(1.,cv(dg+.08,pw),step(.70,g));
  if(m>0.){float dp=clamp(-d/.55,0.,1.),up=1.-clamp((Y-1.5)/4.,0.,1.);vec3 a=wx*((body+kin)*(.45+.6*dp)+rimL*(.35+.5*(1.-dp)))+min(on,1.9)*mix(wx,vec3(1.,.85,.55),.18*up)*(.42+.55*dp+.9*up*up)+free*wx*.18;a+=(body+kin*.8+rimL+min(on,1.5)*wx*.25)*smoothstep(.30,.0,abs(d+.16))*.35;c=mix(c,a,m);}}
  if(mg>0.)c+=mg*(body*1.6+kin+rimL*1.2+min(on,1.5)*G*.14)*(pow(max(0.,1.-abs(u+.60)*7.),2.)*.9+pow(max(0.,1.-abs(u-.78)*10.),2.)*.4)*smoothstep(.0,.08,t)*smoothstep(1.,.9,t);
  /* base: two spun cones, waist to waist */
  if(g>.3){float yb=Y+(1.-smoothstep(.34,.50,g))*2.4,rb=yb<.72?mix(1.22,.60,smoothstep(0.,.72,yb)):mix(.60,1.17,smoothstep(.72,1.60,yb)),mb=cv(max(abs(X)-rb,max(yb-1.68,-yb-.12*arc01(X/1.22))),pw)*step(-.12,Y);if(mb>0.){float gv=smoothstep(.05,.0,abs(yb-.72))+smoothstep(.04,.0,abs(yb-1.55)),ho=length(vec2(fract(asin(clamp(X/rb,-1.,1.))*2.55)-.5,(yb-1.18)*1.6))-.17;vec3 a=metal(mt*(1.-.7*gv),clamp(X/rb,-1.,1.),yb<.72?.45:-.15,on*.8,G,body);a=mix(a,min(on,1.8)*mix(G,vec3(1.,.8,.5),.4)*1.5+.01,smoothstep(.05,-.03,ho));c=mix(c,a,mb);}}
  if(g>.72){float yc=Y-drop(g,.72,.86,9.)-5.52,rc=mix(.74,.44,clamp(yc/1.15,0.,1.)),dc=max(abs(X)-rc,max(-yc,yc-1.15-.06*arc01(X/.44)));c=mix(c,metal(mt*(1.-.6*smoothstep(.05,.0,abs(yc-.12))),clamp(X/rc,-1.,1.),.2,on*.5,G,body),cv(dc,pw));}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2, w = .068 + .012 * c.r; return { x: Math.sign(c.u || 1) * Math.pow(a, .9) * c.hw * .88, y: w * 3.2, z: k % 2 ? .52 : .34, w }; }, enter() {} },

  ...(() => {
    /* somebody in front of us, seen from behind, with an arm up. v is measured in head-widths from the middle of the head; A: how far the arm is raised; hold: 0 a lighter, 1 a telephone, 2 a glow stick */
    const PEOPLE = LAMP_MORE + `
/* leaning on a neighbour; sitting on somebody's shoulders */
float pLean=0.,pOff=0.,pPiv=9.;bool pSit=false;
vec2 pplHand(float r,float sx,float A,out vec2 S_,out vec2 E_){float b=fract(r*11.3),a1=mix(.12,2.92-.62*b,A),a2=mix(.05,3.32+.42*b,A);S_=vec2(sx*1.72,-2.55);E_=S_+2.9*vec2(sx*sin(a1),-cos(a1));return E_+3.0*vec2(sx*sin(a2),-cos(a2));}
void person(vec2 v,float r,float A,int hold,vec3 cloth,vec3 T,vec3 G,float on,float z,float far_,vec3 body,float w,float px,float soft,inout vec3 c){
  float pw=px/w,t=uTime*(1.45+.2*fract(r*6.1))+r*9.,sx=fract(r*3.7)>.5?1.:-1.,le=pLean+.045*sin(t)+.012*sin(t*.53+r*20.);v.y-=.18*abs(sin(t))+1.10*z;v=rot(le)*(v+vec2(0.,pPiv))-vec2(0.,pPiv);
  vec2 S_,E_,H=pplHand(r,sx,A,S_,E_);float hk=fract((r+pOff)*8.3),dim=mix(1.,.55,far_);vec3 li=body*.42+kin*.12,rim=rimL*1.5+body*.5+kin*.25;
  vec3 skin=mix(vec3(.30,.155,.095),vec3(.80,.52,.37),fract((r+pOff)*5.9)),hair=hk<.30?vec3(.045,.032,.030):hk<.55?vec3(.16,.075,.035):hk<.72?vec3(.36,.13,.045):hk<.88?vec3(.62,.43,.20):mix(T,vec3(.5),.3)*.7;
  float lm=min(on,1.8),near_=lm*exp(-length(v-H-vec2(0.,.6))*.34);vec3 warm=G*near_;
  /* shoulders and back */
  {float y=-v.y-1.55,sh=2.28*(1.-exp(-max(y,0.)*2.1))+.30,d=max(abs(v.x)-(pSit?min(sh,2.1-.42*smoothstep(.5,2.1,y)+.30*smoothstep(2.3,3.3,y)):sh),-y);d*=.8;if(pSit)d=max(d,length(max(vec2(abs(v.x)-1.0,y-3.0),0.))-.85);float m=cv(d,pw);if(m>0.){float u=clamp(v.x/max(sh,.1),-1.,1.),ed=smoothstep(-.34,0.,d);vec3 a=cloth*dim*(li*(.45+.55*arc01(u))+rim*.30*exp(-max(y,0.)*1.4)+warm*(.30+.55*exp(-max(y,0.)*.8)));if(pSit){float bl=smoothstep(2.35,2.40,y);a=mix(a,vec3(.10,.16,.30)*(li*(.5+.5*arc01(u))+rim*.2+warm*.3),bl);a*=1.-.5*smoothstep(.07,.0,abs(y-2.38));}
      a*=1.-.22*smoothstep(.10,.0,abs(v.x+.10*sin(v.y*1.3)))*smoothstep(.6,2.,y);a+=(rim*1.15+warm*.45)*ed*ed*exp(-max(y,0.)*.8)*(cloth*.8+.16);
      a*=mix(1.,.62,smoothstep(.10,.03,abs(length(v-vec2(0.,-1.05))-.92))*step(0.,y));c=mix(c,a,m);}}
  /* the arm: sleeve to the elbow or past it, then skin */
  {vec2 ab=E_-S_;float tu=clamp(dot(v-S_,ab)/dot(ab,ab),0.,1.),tf=clamp(dot(v-E_,H-E_)/dot(H-E_,H-E_),0.,1.),du=length(v-S_-ab*tu)-mix(.60,.43,tu),df=length(v-E_-(H-E_)*tf)-mix(.43,.26,smoothstep(.1,1.,tf))-.05*sin(tf*3.1),sl=mix(.45,1.7,fract(r*13.1)),d=smn(du,df,.12);float m=cv(d,pw);
    if(m>0.){bool fo=df<du;float al=fo?1.+tf:tu;bool cl=al<sl;vec2 ax=normalize(fo?H-E_:ab);float u=clamp(dot(v-(fo?E_:S_),vec2(ax.y,-ax.x))/.42,-1.,1.);vec3 b=cl?cloth:skin;vec3 a=b*dim*(li*(.40+.65*arc01(u))+rim*.12+warm*(.60+.5*arc01(u)));a*=1.-.38*smoothstep(.07,.0,abs(al-sl));/* a wristband */if(fo&&!cl&&fract(r*23.)>.4){float wb=smoothstep(.055,.035,abs(tf-.80));a=mix(a,mix(T,vec3(1.),.1)*(li+rim+warm*1.2)*(.5+.5*arc01(u)),wb);}a+=(rim*.8+warm*.4)*smoothstep(-.14,0.,d)*(b*.8+.10);c=mix(c,a,m);}}
  /* neck and head: only ever the back of it. Nine ways to wear your hair */
  {float d=max(abs(v.x)-.44-.10*smoothstep(-1.2,-1.8,v.y),max(v.y+.5,-1.95-v.y));vec3 a=skin*dim*(li*.45+rim*.25+warm*.5);c=mix(c,a,cv(d,pw));}
  if(v.y>-3.8&&v.y<2.2&&abs(v.x)<2.1){vec2 h=rot(-le*2.4)*v;float st=floor(fract((r+pOff)*17.7)*8.999),l=length(h*vec2(1.07,.90))-1.02,d=l,hat=9.;
    if(st<.5||st==4.||st==5.||st>6.5){float er=length((vec2(abs(h.x),h.y)-vec2(1.0,-.18))*vec2(1.3,.85))-.22;c=mix(c,skin*dim*(li*.6+rim*.6+warm*.6),cv(er,pw));d=max(l,-h.y-.92+.10*sin(h.x*3.));}
    else if(st<1.5)d=smn(l,sbox(h+vec2(0.,.55),vec2(1.13,1.05),.42),.25);
    else if(st<2.5)d=min(max(l,-h.y-.90),length(h-vec2(.06,1.30))-.50);
    else if(st<3.5)d=length(h-vec2(0.,.16))-1.52-.05*sin(atan(h.y,h.x)*17.)-.03*sin(atan(h.y,h.x)*31.+1.);
    if(st==5.){hat=max(l-.10,-h.y+.02);hat=min(hat,sbox(h-vec2(0.,.10),vec2(1.16,.24),.14));hat=min(hat,length(h-vec2(0.,1.40))-.34);}
    if(st==4.){float ty=clamp(-(h.y-.35)/2.4,0.,1.),xx=h.x-.34*sin(t-ty*1.4)*ty;d=min(d,max(abs(xx)-.34*sin(3.14*min(ty*.86+.14,1.))-.04,max(h.y-.42,-h.y-2.05)));}
    if(st==6.)d=smn(l,sbox(h+vec2(0.,1.35),vec2(1.12,1.75),.75),.2);
    bool bald=st==7.;if(st==8.){/* a cap, worn backwards or not, with its little gap and strap */hat=max(length(h*vec2(1.02,.92)-vec2(0.,.08))-1.10,-h.y-.02);hat=max(hat,-(length((h-vec2(0.,.06))*vec2(1.,1.25))-.40));hat=min(hat,sbox(h-vec2(0.,.07),vec2(.52,.075),.05));}
    float m=cv(d*.95,pw);if(m>0.){if(bald){hair=skin*1.0;}float fib=.5+.5*sin(atan(h.x,h.y+2.6)*13.+r*9.);fib=smoothstep(.25,.75,fib);vec3 a=hair*dim*(li*(.7+.4*h.y)+rim*.14+warm*.7)*(bald?1.:.90+.16*fib);float sh=exp(-pow((length(h-vec2(0.,-.9))-1.45)*3.2,2.));a+=(hair*.9+.05)*(rim+li*.4+warm*.6)*sh*(bald?.25:.30+.35*fib);a+=(rim*1.35+warm*.55)*smoothstep(-.24,-.02,d)*smoothstep(-.9,.5,h.y)*(hair*.8+.17);c=mix(c,a,m);}
    if(hat<9.){float mh=cv(hat,pw);if(mh>0.){vec3 k=mix(T,vec3(.8),.15)*.5;bool br=abs(h.y-.10)<.25;float kn=st==8.?.95-.35*smoothstep(.06,.0,abs(abs(h.x)-.50*arc01(h.y/1.25)))+.0:.75+.25*sin(h.x*(br?26.:17.)/max(arc01(h.x/1.3),.35));vec3 a=k*kn*(br?1.25:1.)*dim*(li*(.7+.4*h.y)+rim*.18+warm);a+=(rim*1.2+warm*.5)*smoothstep(-.22,0.,hat)*smoothstep(-.3,.8,h.y)*(k+.1);c=mix(c,a,mh);}}}
  if(A<.25)return;
  /* what they hold, and the hand round it */
  vec2 b=rot(sx*.10+.10*sin(t+1.)-le)*(v-H);if(dot(b,b)>12.)return;
  if(hold==1){float fl=smoothstep(.18,.42,z)*step(.35,fract(r*31.+floor(uTime*.7)*.37));vec2 q=b-vec2(0.,.62);float d=sbox(q,vec2(.60,1.08),.15),m=cv(d,pw);if(m>0.){vec3 a=vec3(.020)*(body*3.+1.)+(rim+li)*smoothstep(-.09,-.01,d)*.35;float sc=cv(sbox(q,vec2(.52,1.0),.10),pw);
      /* on every screen the window, a little differently framed */
      vec2 u=vec2(uA*.5+(q.x/.52+.5*(r-.5))*min(uA,.72)*.5,.5-q.y*.44-.06*(fract(r*7.)-.5));vec3 pic=thru(clamp(u,vec2(.01),vec2(uA-.01,.99)),clamp(log2(pw*170.),2.,5.));pic=pic*1.25+vec3(.10,.11,.14);a=mix(a,mix(vec3(.012,.014,.019)*(body*3.+1.)+rim*.05,pic*lm*(1.1)+vec3(1.6,1.7,1.9)*fl*.35,smoothstep(.04,.5,on)),sc);c=mix(c,a,m);
      c=mix(c,vec3(3.4,3.5,3.8),cv(length(q-vec2(.36,1.02))-.13*fl*step(.05,fl),pw)*step(.05,fl));}
      c+=vec3(1.,1.05,1.2)*fl*.5*exp(-length(q-vec2(.36,1.02))*2.6);}
  else if(hold==0){c=mix(c,metal(mix(vec3(.75,.72,.68),T,.35),clamp(b.x/.19,-1.,1.),.2,on,G,body),cv(sbox(b-vec2(0.,.22),vec2(.19,.40),.05),pw));flame((b-vec2(0.,.66))*w,w*1.75,on,z*.6,r,px,soft,c);}
  else{vec2 q=rot(-.30*sx+.28*sin(uTime*3.1+r*9.))*b;float d=sseg(q,vec2(0.,-.1),vec2(0.,2.1))-.155,zz=arc01(clamp(q.x/.155,-1.,1.));c=mix(c,c*T*.3+T*(li+rim)*.6+lm*mix(G,vec3(1.),.42*zz*zz)*(1.1+.8*zz),cv(d,pw));c+=G*lm*.16*exp(-max(d,0.)*3.2);}
  {float sd=9.;vec2 q=b*vec2(sx,1.);vec3 a=vec3(0);float up=0.;for(int j=0;j<4;j++){float fj=float(j),y=.10-.20*fj;vec2 p0=vec2(-.46,y-.02),p1=vec2(hold==1?-.30:.30,y+.03);float d=sseg(q,p0,p1)-.125;if(d<sd){sd=d;up=(q.y-y)/.125;}}float th=sseg(q,vec2(.50,-.42),vec2(hold==1?.56:.16,.22))-.135,pm=sbox(q+vec2(0.,.42),vec2(.44,.34),.22);
    {float mp=cv(pm,pw);c=mix(c,skin*dim*(li*.6+rim*.4+warm*.75),mp*(hold==1?step(b.y,-.40):1.));}float m=cv(sd,pw);c=mix(c,skin*dim*(li*(.6+.3*up)+rim*(.4+.3*up)+warm*(.95+.35*up))*mix(.6,1.,smoothstep(0.,-.05,sd)),m);c=mix(c,skin*dim*(li*.8+rim*.5+warm*1.2)*mix(.6,1.,smoothstep(0.,-.06,th)),cv(th,pw));}
}`;
    /* two lean on each other, and one has been given the best seat in the house */
    const POSED = g => g.replaceAll('HAND', 'pplHand(s.w,sx,1.,ps_,pe_)').replace('float sx=', 'float pw_=px/w;vec2 ps_,pe_;float sx=').replaceAll('POST', `if(pSit){/* whoever is carrying them: head between the knees, a leg over each shoulder */pSit=false;pPiv=9.;pOff=.29;vec2 u=v+vec2(0.,5.4);person(u,s.w,0.,1,mix(glassAlb(i+1),vec3(.3),.5)*.34+.015,glassAlb(i),G,on*.25,s.z,0.,body,w,px,soft,c);pOff=0.;float t=uTime*(1.45+.2*fract(s.w*6.1))+s.w*9.,le=.045*sin(t)+.012*sin(t*.53+s.w*20.);u.y-=.18*abs(sin(t))+1.10*s.z;u=rot(le)*(u+vec2(0.,9.))-vec2(0.,9.);u.x=abs(u.x);vec3 li=body*.42+kin*.12,rm=rimL*1.5+body*.5+kin*.25;float d=sseg(u,vec2(1.12,.55),vec2(1.50,-1.35))-mix(.56,.46,clamp(-u.y*.6+.3,0.,1.)),m=cv(d,pw_);if(m>0.){float z=clamp(-d/.5,0.,1.);bool kn=u.y<-.75;vec3 k=kn?mix(vec3(.30,.155,.095),vec3(.80,.52,.37),fract(s.w*5.9)):vec3(.10,.16,.30);vec3 a=k*(li*(.45+.6*z)+rm*.2+min(on,1.8)*G*.05);a*=1.-.4*smoothstep(.06,.0,abs(u.y+.75));a+=rm*.5*smoothstep(-.14,0.,d)*(k*.8+.1);a*=mix(.7,1.,smoothstep(0.,-.06,d));c=mix(c,a,m);}}`).replace('POSE', `if(i==1)pLean=-.06;if(i==2)pLean=.055;if(i%5==3){pSit=true;pPiv=14.4;}`);
    /* the rows nearer the stage go in first, all of them, so nobody at the back ever stands in front of somebody at the front */
    const BEHIND = g => `if(soft<.5)for(int i=0;i<uN;i++){vec3 P=uC[i].xyz,G=uCC[i],body=uAmb*1.2+uDay*.05;float t=(P.z-ro.z)/rd.z,on=uC[i].w;if(t<0.||t>far)continue;vec4 s=uCS[i];float w=s.x,px=t*uPix;vec2 e=(ro+rd*t).xy-P.xy;if(abs(e.x)>8.5*w||e.y>7.5*w)continue;vec2 ps_,pe_;float sx=fract(s.w*3.7)>.5?1.:-1.;vec2 v=e/w+pplHand(s.w,sx,1.,ps_,pe_);c=mix(c,vec3(.012,.010,.015)*(1.+body*4.),cv(sbox(v+vec2(0.,i%5==3?17.9:14.2),vec2(3.5,12.),1.),px/w));\n${g}}`;
    const handAt = r => { const f = v => v % 1, b = f(r * 11.3), a1 = 2.92 - .62 * b, a2 = 3.32 + .42 * b, sx = f(r * 3.7) > .5 ? 1 : -1; return [sx * (1.72 + 2.9 * Math.sin(a1) + 3 * Math.sin(a2)), -2.55 - 2.9 * Math.cos(a1) - 3 * Math.cos(a2)]; };
    /* a place in the row, uneven, with every hand inside the picture */
    const stand = (k, n, c) => { const w = Math.max(.066, Math.min(.105, c.hw * 2 * broad(c) / n / 4.0)), lim = c.hw * .86, x = c.u * 2 * c.hw * 1.10 + (handAt(c.s)[0] + (k === 1 ? -.2 : k === 2 ? .1 : (c.r - .5) * .5)) * w / broad(c); return { x: Math.max(-lim, Math.min(lim, x)), y: -9, z: c.open ? .6 : 99, w }; };
    /* they stroll in from both sides in step with nobody, find their places, and up go the arms. p is where the light will be: the hand */
    const stroll = (p, e, k, c, up) => { const g = part(e, 0, .62), f = infront(p, k, c), [, hy] = handAt(c.s), h = (((c.s * 7.7) % 1) - .5) * 1.1; p.x += (c.u < 0 ? -1 : 1) * (1 - g) * f * 1.7; p.y += p.w * (up + hy + h + (k % 5 === 3 ? 3.7 : 0) + .22 * Math.abs(Math.sin(g * 15 + k * 2)) * (1 - g) * 4); };
    return {
  /* CROWD: the people in front of us at a concert, from behind: hair, shoulders, one arm up. Lighters, telephones, glow sticks. They sway together, and on a strong note they all reach */
  crowd: { n: 5, spread: 2.8, sound: 'bulb', rise: 2.8, light: [.10, 0, .8], halo: [.0002, .004], reach: [6.4, 4.2, 99], common: PEOPLE, links: FOOT(.1, BEHIND(`for(int j=0;j<2;j++){float r=fract(s.w*(4.3+2.1*float(j))+.31*float(j)),k=.68;vec2 u=(v+vec2(0.,i%5==3?3.7:0.)-vec2((float(j)-.5)*2.3+(r-.5)*.8,1.75+.8*r))/k;if(u.y>2.2||abs(u.x)>3.)continue;person(u,r,.05,1,mix(glassAlb(i+j+3),vec3(.25),.5)*.30+.015,glassAlb(i+j),G,on*.5,s.z,1.,body,w*k,px,soft,c);}`)), colour: k => [[.86, .94, 1.1], [1, .50, .17], glassTint(k * 2 + 1, .04)][[0, 1, 2, 0, 1, 0, 2][k % 7]],
    draw: POSED(`
  float sx=fract(s.w*3.7)>.5?1.:-1.,A=smoothstep(.58,.96,s.y)*(mix(.86,1.,min(on,1.))+.03*s.z);int kd=i%7,hold=kd==1||kd==4?0:kd==2||kd==6?2:1;vec2 v=e/w+HAND;
  POSE
  person(v,s.w,A,hold,mix(glassAlb(i+int(s.w*5.)),vec3(.30),.45)*.42+.02,glassAlb(i+2),G,on,s.z,0.,body,w,px,soft,c);pLean=0.;POST`),
    place: stand,
    enter(p, e, k, c) { stroll(p, e, k, c, .2); } },

  /* PHONES: everybody is filming. One screen comes on, then the ones round it, until the whole floor holds up the same window; a strong note sets off the flashes */
  phones: { n: 5, spread: 2.8, sound: 'world', rise: 2.8, light: [.11, 0, .8], halo: [.0002, .005], reach: [6.4, 6.2, 99], common: PEOPLE, links: FOOT(.1, BEHIND(`for(int j=0;j<2;j++){float r=fract(s.w*(4.3+2.1*float(j))+.31*float(j)),k=.66,l2=smoothstep(.25+.35*r,.55+.35*r,on)*max(on,.6);vec2 u=(v+vec2(0.,i%5==3?3.7:0.)-vec2((float(j)-.5)*2.5+(r-.5)*.8,2.15+.9*r))/k;if(u.y>7.2||abs(u.x)>6.)continue;person(u,r,smoothstep(.50+.2*r,.80+.2*r,s.y)*(.94+.05*s.z),1,mix(glassAlb(i+j+3),vec3(.25),.5)*.30+.015,glassAlb(i+j),G,l2,s.z,1.,body,w*k,px,soft,c);}`)), colour: k => glassTint(k * 5 + 1, .55),
    draw: POSED(`
  float sx=fract(s.w*3.7)>.5?1.:-1.,A=smoothstep(.58,.96,s.y)*(mix(.86,1.,min(on,1.))+.03*s.z);vec2 v=e/w+HAND;
  POSE
  person(v,s.w,A,1,mix(glassAlb(i+int(s.w*5.)),vec3(.30),.45)*.42+.02,glassAlb(i+2),G,on,s.z,0.,body,w,px,soft,c);pLean=0.;POST`),
    place: stand,
    enter(p, e, k, c) { stroll(p, e, k, c, -.6); } } };
  })(),

  /* BALLOON: a heap of slack silk comes up over the edge, takes a breath, takes another, and is a hot-air balloon. The burner roars on a strong note and it lifts */
  balloon: { n: 4, spread: 2.3, sound: 'paper', rise: 3.6, light: [.16, 0, .2], halo: [.0011, .020], reach: [1.4, 1.6, 2.7], common: LAMP_MORE, links: FOOT(.8), colour: k => { const g = glassTint(k * 5 + 1, .12); return [g[0] * .7 + .32, g[1] * .7 + .16, g[2] * .7 + .05]; },
    draw: `
  float g=s.y,pw=px/w,fi=clamp(.16+.34*smoothstep(.12,.38,g)+.50*smoothstep(.46,.78,g)+.05*sin(g*40.)*(1.-g),0.,1.05);vec2 q=e/w-vec2(0.,.22*s.z);q=rot(.05*sin(uTime*.6+s.w*20.)+(1.-fi)*.9*(s.w>.5?1.:-1.))*q;q.x+=(1.-fi)*.22*sin(q.y*6.+uTime*3.);
  int b_=i+i/2;vec3 A=glassAlb(b_),B=glassAlb(b_+1),C=glassAlb(b_+3);float t=clamp((q.y+1.18)/2.2,0.,1.),R=(t<.42?mix(.17,.94,sin(t/.42*1.5708)):sqrt(max(0.,1.-pow((t-.42)/.58,2.2)))*.94)*mix(.30,1.,fi)*(1.+.02*s.z),d=max(abs(q.x)-R,abs(q.y+.08)-1.10),m=cv(d*.93,pw);
  if(q.y<-.9){for(int j=0;j<4;j++){float sx=(float(j)-1.5)/1.5;c=mix(c,vec3(.09,.06,.04)*(body*3.+kin*2.+rimL+min(on,1.6)*G*.8),cv(sseg(q,vec2(sx*.17*fi,-1.17),vec2(sx*.19,-1.66))-.012,pw)*(1.-soft));}
    vec2 b=q-vec2(0.,-1.80);float mb=cv(sbox(b,vec2(.215-.02*step(b.y,0.),.16),.05),pw);if(mb>0.){vec2 wv=vec2(b.x*22.,b.y*26.);float we=.6+.4*sin(wv.x*3.14+step(.5,fract(wv.y*.5))*3.14)*sin(wv.y*3.14);vec3 a=turned(vec3(.46,.27,.12)*we,clamp(b.x/.22,-1.,1.),.1,.05,body)+min(on,1.7)*G*vec3(.46,.27,.12)*we*.7*smoothstep(-.2,.16,b.y);a=mix(a,turned(vec3(.20,.07,.05),clamp(b.x/.22,-1.,1.),.4,.2,body)+min(on,1.6)*G*.08,smoothstep(.10,.12,b.y));c=mix(c,a,mb);}
    c=mix(c,metal(vec3(.7,.6,.5),clamp(q.x/.07,-1.,1.),.2,on,G,body),cv(sbox(q-vec2(0.,-1.50),vec2(.07,.045),.01),pw));}
  if(m>0.){float u=clamp(q.x/max(R,.02),-1.,1.),z=arc01(u),as=asin(u)/3.1416*8.+s.w*2.,go=floor(as),gf=abs(fract(as)-.5),k3=mod(go+floor((i%2==0?t*5.:t*2.)+(i%3==0?0.:gf*1.2)),3.);vec3 si=(k3<.5?A:k3<1.5?B:C)*.86+.06;float seam=smoothstep(.46,.49,gf);
    /* silk puckers between its tapes, and light comes through from the burner */
    float pk=1.-gf*gf*2.6,wr=(1.-fi)*(N(vec2(q*.8+s.w)).b-.5),gl=exp(-pow(max(t-.02,0.)*1.75,1.4));vec3 a=turned(si*(.80+.25*pk+wr*1.4),u,.55*(t-.45),.10,body)*mix(.8,1.05,pk);a+=min(on,1.9)*pow(si,vec3(1.35))*(.35+1.55*gl)*(.45+.55*z)*pk+min(on,1.7)*vec3(1.2,.55,.15)*si*exp(-t*9.)*.8;a*=1.-.55*seam;
    a=mix(a,mix(C,vec3(1.,.85,.5),.5)*((body+kin)*.9+rimL+min(on,1.8)*.7),smoothstep(.035,.028,abs(t-.30))*(1.-seam)*.8);a=mix(a,vec3(.05,.03,.02)+min(on,1.8)*vec3(1.4,.63,.17),smoothstep(.055,.03,t));c=mix(c,a,m);}
  flame((q-vec2(0.,-1.45))*w,w*(.36+.60*s.z),on,s.z*.5,s.w,px,soft,c);`,
    place(k, n, c) { const W = winHalf(), T = skyline(.4), wide = c.hw > W * 1.3, w = .175 + .045 * c.r, sd = k % 2 ? 1 : -1, j = k >> 1, dr = .05 * Math.sin(c.t * .13 + k * 2); return wide && k < n - (n % 2) ? { x: sd * Math.min(W + .36 + .62 * j, c.hw * 1.02) + dr, y: .75 + ((j * .618 + .2 * (k % 2) + .15) % 1) * Math.max(.6, Math.min(T, 3.6) - 1.3) + .05 * Math.sin(c.t * .33 + k), z: .25 + .3 * c.s, w } : { x: c.u * 2 * c.hw * .90 + dr * .4, y: (c.open ? .40 : .56) - w * .70 - .13 * ((k * .618 + .3 * c.s) % 1) + .02 * Math.sin(c.t * .4 + k * 2), z: .36 + .2 * (k % 2), w: w * .70 }; },
    enter(p, e, k, c) { const g = part(e, .05, .30) * .12 + part(e, .40, 1) * .88, low = c.open ? -.10 : p.w * .55; p.y = mixN(Math.min(low, p.y), p.y, g); if (c.open) p.y -= (1 - part(e, 0, .16)) * .7; } },

  /* DUCKS: held under and let go, one by one: each shoots out of the water like a cork, turns right over in the air, lands, and shakes itself. Awake when lit, asleep when not */
  ducks: { n: 4, sound: 'flower', afloat: true, rise: 2.6, light: [.17, 0, .2], halo: [.0009, .012], reach: [2.0, 2.3, 2.6], common: LAMP_MORE, links: FOOT(1.5), colour: (k, c) => k % 5 === 2 ? glassTint(1, .12) : [1.1, .78, .20],
    draw: `
  float g=s.y,pw=px/w,sd=i%2==0?1.:-1.,fl=smoothstep(.40,.70,g),sh=exp(-max(g-.76,0.)*16.)*step(.76,g),an=(1.-fl)*6.2832*step(.40,g)+.40*sin((g-.76)*80.)*sh+.05*sin(uTime*.9*1.3+s.w*20.);vec2 q=rot(an)*(e/w-vec2(0.,.16*s.z));q.x*=sd;float nod=.14*s.z,aw=smoothstep(.15,.6,on);
  #if OPEN==1
  float wl=1.;
  #else
  float wl=smoothstep(-px,px,h.y);
  #endif
  if(wl<=0.)return;vec3 T=G/max(max(G.r,G.g),G.b);
  /* body with its tail up, and a round head */
  float bd=length((q-vec2(-.10,-.22))/vec2(1.02,.66))-1.;bd*=.70;float tl=sseg(q,vec2(-.78,-.05),vec2(-1.12,.34))-mix(.26,.05,clamp((q.y+.05)/.42,0.,1.));bd=smn(bd,tl,.30);
  vec2 hq=q-vec2(.46,.74+nod);float hd=length(hq*vec2(1.,1.04))-.52,d=smn(bd,hd,.26);d=max(d,-q.y-.80);
  /* beak behind the cheek: two halves, open on a loud note */
  {vec2 b=hq-vec2(.44,-.10);float op=.05+.42*s.z;for(int j=0;j<2;j++){float sg=float(j)*2.-1.;vec2 v=rot(-sg*op*.8-.10)*b;float k=length((v-vec2(.12,sg*.045))/vec2(.34,.105))-1.;k*=.105;float m=cv(k,pw)*wl;c=mix(c,vec3(1.,.36,.05)*((body+kin)*(.75+.35*sg)+rimL*(.5+.4*sg))+min(on,1.8)*vec3(1.5,.45,.05)*(.62+.2*sg),m);}}
  float m=cv(d,pw)*wl;if(m>0.){float dp=clamp(-d/.42,0.,1.),rnd_=sqrt(1.-(1.-dp)*(1.-dp));bool inh=hd<bd;vec2 cn=inh?hq/.52:(q-vec2(-.10,-.22))/vec2(1.02,.66);vec3 n=normalize(vec3(cn*(1.-.25*dp),.35+rnd_));float up=n.y;
    vec3 al=pow(T,vec3(1.15)),a=al*((body+kin)*(.50+.45*up+.30*n.z)+rimL*(.30+.9*max(up,0.)));
    /* the lamp is inside: thin rubber glows most where it is thinnest in front of it */
    a+=min(on,1.9)*al*(.42+.95*exp(-dot(q-vec2(.05,.05),q-vec2(.05,.05))*.85)+.30*(1.-rnd_))*vec3(1.05,.95,.80);
    /* the wing, pressed in the mould */
    vec2 wq=rot(-.22)*(q-vec2(-.28,-.16));float wg=length(wq/vec2(.52,.30))-1.+.25*smoothstep(0.,-.5,wq.x)*0.;wg=max(wg,-9.)*.30;a*=1.-.38*smoothstep(.055,.0,abs(wg))*smoothstep(-.35,.1,-wq.y+.12);a*=1.+.10*smoothstep(.02,-.05,wg);
    a*=mix(.62,1.,smoothstep(0.,.12,-d));a+=(body*1.6+kin+rimL*1.3+min(on,1.5)*.16)*(pow(max(0.,1.-length((hq-vec2(-.16,.24))*vec2(2.4,3.4))),2.)+.6*pow(max(0.,1.-length((q-vec2(-.50,.14))*vec2(1.5,4.))),2.));
    /* rosy cheek; an eye that shuts when it sleeps */
    a=mix(a,a*vec3(1.05,.62,.50),.55*smoothstep(.13,.04,length(hq-vec2(.17,-.16))));vec2 ey=hq-vec2(.20,.10);float bk=min(aw,smoothstep(.015,.05,abs(fract(uTime*.17+s.w*5.)-.5)));float eo=length(ey/vec2(.095,max(.125*bk,.001)))-1.;a=mix(a,vec3(.012),cv(eo*.09*max(bk,.1),pw)*step(.12,bk));a=mix(a,vec3(1.)*(body*2.+min(on,1.4)*.9+.05),cv(length(ey-vec2(-.028,.045))-.034,pw)*step(.6,bk));
    float ls=max(abs(length(ey-vec2(0.,.05))-.10)-.018,ey.y-.0);a=mix(a,vec3(.05,.03,.01),cv(ls,pw)*(1.-step(.12,bk)));c=mix(c,a,m);}
  /* the water it brought up with it */
  float wet=smoothstep(.40,.46,g)*(1.-smoothstep(.84,1.,g));if(wet>0.)for(int j=0;j<8;j++){float fj=float(j),r1=h1(vec2(fj,s.w*50.)),t=clamp((g-.42-.05*r1)*2.3,0.,1.);vec2 at=vec2((r1-.5)*4.2*t,-.6+2.6*t*(1.-t)*(1.+r1)*1.6-1.2*t);c=mix(c,c*.5+rimL*2.2+(body+kin)*2.+vec3(.02,.03,.035),cv(length((e/w-at)*vec2(1.,.75))-.085*(1.-.5*t),pw)*wet*wl*.9);}`,
    place(k, n, c) { const q = ((k * .618 + .22 + c.s * .06) % 1) - .5, w = .122 + .022 * c.r; return { x: (c.open ? c.u * 1.8 : q * 1.72) * c.hw + .06 * Math.sin(c.t * .13 + k * 2), y: c.open ? .02 + .10 * c.r + .018 * Math.sin(c.t * 1.1 + k * 2) : w * .52 + .008 * Math.sin(c.t * .9 + k * 2), z: c.open ? .5 + .2 * (k % 2) : .42 + 1.7 * (k + .3 + .4 * c.r) / n + .05 * Math.cos(c.t * .09 + k), w: c.open ? w * .88 : w }; },
    enter(p, e) { const t = Math.max(0, Math.min(1, (e - .42) / .34)); if (e < .42) p.y += -.62 + .46 * ease(e / .42); else if (e < .76) p.y += mixN(-.16, 0, t) + 1.55 * t * (1 - t); else p.y += -.07 * Math.exp(-(e - .76) * 12) * Math.sin((e - .76) * 40); } },

  /* NEON: a bead of molten glass draws each sign in the air in one stroke. Lit, the first tube stutters, thinks about it and catches; then the second */
  neon: { n: 3, sound: 'bulb', inOrder: true, rise: 3.4, light: [.20, 0, 0], halo: [.0012, .020], reach: [1.55, 1.6, 99], common: LAMP_MORE + TUBES.code,
    links: FOOT(.8), colour: k => { const p = typeof Render !== 'undefined' && Render.pal, sh = p ? (k + Math.floor(p[0] * 31 + p[8] * 17)) % TUBES.n : k % TUBES.n; return [[1.2, .16, .30], [1.1, .60, .16], [1.15, .82, .16], [.36, .55, 1.25], [.95, .35, 1.15], [.25, 1.0, .80], [1.2, .30, .50], [.30, .85, 1.2], [1.2, .28, .14]][sh]; },
    draw: `
  int sh=(i+int(uPal[0].r*31.+uPal[2].b*17.))%${TUBES.n};float g=s.y,pw=px/w;vec2 q=e/w;float Y=q.y+2.05,st=smoothstep(0.,.20,g);vec3 T=G/max(max(G.r,G.g),G.b),T2=sh==0?vec3(1.,.50,.70):sh==1?vec3(.20,1.,.55):sh==2?vec3(.95,.25,.85):sh==3?vec3(1.,.85,.40):sh==4?vec3(.35,.90,1.):sh==5?vec3(1.,.50,.20):sh==6?vec3(.45,.95,.95):sh==7?vec3(.75,1.,.25):vec3(1.,.80,.30);vec3 ir=vec3(.06,.055,.06);
  float ca=s.z>.55?step(.42,h1(vec2(floor(uTime*21.),float(i)))):1.,cb=s.z>.52?0.:1.,A_=min(on,1.9)*ca*(1.+.5*s.z),B_=min(on,1.9)*cb*smoothstep(.35,.9,on)*(1.+.5*s.z);
  /* a plain stand: post, foot, and the two arms that hold the glass */
  if(Y<1.35*st+.0){float d=max(abs(q.x)-.045,max(-Y,Y-1.35*st));d=min(d,max(abs(q.x)-.46+.30*smoothstep(.02,.12,Y),max(Y-.13,-Y-.03)));c=mix(c,turned(ir*1.5,clamp(q.x/(Y<.12?.46:.045),-1.,1.),Y<.13&&Y>.05?.8:.1,.25,body)+(A_*T+B_*T2)*(.03+.16*exp(-(1.35-Y)*1.6)),cv(d,pw));}
  float R=length(q);if(R>1.70)return;
  /* the tubes */
  /* nearest piece by squared distance */
  float da=9.,ta=0.,db=9.,tb=0.;for(int j=sh*16,e_=j+16,k=j;j<e_;j++){vec4 S_=NEA[j];vec2 v=S_.zw,u=q-S_.xy;float t=clamp(dot(u,v)/dot(v,v),0.,.9990);u-=v*t;float d=dot(u,u);if(d<da){da=d;ta=float(j-k)+t;}}
  for(int j=sh*12,e_=j+12,k=j;j<e_;j++){vec4 S_=NEB[j];vec2 v=S_.zw,u=q-S_.xy;float t=clamp(dot(u,v)/dot(v,v),0.,.9990);u-=v*t;float d=dot(u,u);if(d<db){db=d;tb=float(j-k)+t;}}
  {int j=sh*16+min(int(ta),15);vec4 S_=NEA[j];float t=clamp(ta-float(j-sh*16),0.,1.);da=length(q-S_.xy-S_.zw*t-normalize(vec2(-S_.w,S_.z))*NEAS[j]*4.*t*(1.-t));j=sh*12+min(int(tb),11);S_=NEB[j];t=clamp(tb-float(j-sh*12),0.,1.);db=length(q-S_.xy-S_.zw*t-normalize(vec2(-S_.w,S_.z))*NEBS[j]*4.*t*(1.-t));}
  ta/=16.;tb/=12.;
  float ga=smoothstep(.16,.66,g),gb=smoothstep(.60,.94,g),r=.058;
  for(int j=0;j<2;j++){float d=j==0?db:da,t=j==0?tb:ta,gg=j==0?gb:ga,L=j==0?B_:A_;vec3 K=j==0?T2:T;float in_=step(t,gg)*step(.001,gg),m=cv(d-r,pw)*in_,z=arc01(clamp(d/r,0.,1.));
    /* what it throws on the air close by, kept short */
    c+=K*L*(.30*exp(-d*9.)+.10*exp(-d*3.4))*in_*(1.-soft*.5)*(1.-smoothstep(1.25,1.69,R));
    if(m>0.){float hot=exp(-max(gg-t,0.)*(j==0?9.:7.))*step(gg,.9995);vec3 a=c*.35+mix(vec3(.80,.80,.78),K,.30)*((body+kin)*(.35+.6*z)+rimL*(.5+.4*(1.-z)));a+=(body+kin+rimL)*.8*smoothstep(.45,.0,abs(d/r-.45))*.5;a=mix(a,K*1.3+vec3(1.5)*z*z*z,min(L,1.))+K*max(L-1.,0.)*.8;a=mix(a,mix(vec3(2.2,.45,.04),vec3(3.6,2.0,.7),hot*z),hot);c=mix(c,a,m);}
    /* the working end: a drop of white-hot glass */
    if(gg>.001&&gg<.999){int ix=j==0?sh*12+int(gg*12.):sh*16+int(gg*16.);vec4 S_=j==0?NEB[ix]:NEA[ix];vec2 tp=S_.xy+S_.zw*fract(gg*(j==0?12.:16.));float l=length(q-tp);c=mix(c,vec3(4.,2.6,1.1),cv(l-.095,pw));c+=vec3(1.5,.55,.10)*exp(-l*8.);}
    /* black painted ends */
    {vec2 a0=j==0?NEB[sh*12].xy:NEA[sh*16].xy;c=mix(c,ir*(body*3.+kin*2.+rimL+.1),cv(length(q-a0)-.085,pw)*step(.02,gg));}}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2, w = .165 + .012 * c.r; return { x: c.u * 2 * c.hw * .86, y: w * 2.05, z: k % 2 ? .34 : .50, w }; }, enter() {} },

  /* TELLY: old sets on splayed legs come trotting in from the wings, stop, and put their ears up. Lit: a dot, a line, a picture. Their programmes are snow, the band as coloured bars, a very slow game, and the window itself */
  telly: { n: 3, sound: 'bulb', rise: 3.4, light: [.19, 0, 0], halo: [.0010, .020], reach: [2.0, 3.0, 99], common: LAMP_MORE, links: FOOT(1.8), colour: (k, c) => [[.62, .82, 1.15], [1.05, .82, .60], [.70, 1.0, .85], [.95, .70, 1.05]][k % 4],
    draw: `
  float g=s.y,pw=px/w,wk=1.-smoothstep(.60,.70,g),st=g*62.+s.w*9.,sd=1.;vec2 q=e/w;float bob=wk*.07*abs(sin(st));q.y-=bob+.05*s.z;q=rot(wk*.07*sin(st)+.16*sin((g-.64)*50.)*exp(-(g-.64)*20.)*step(.64,g))*q;float Y=e.y/w+1.58;
  float kd=fract(s.w*7.7);vec3 cs=kd<.5?vec3(.40,.20,.085):glassAlb(i+1)*.55+.03,br=vec3(.82,.60,.32);
  /* legs that walk */
  for(int j=0;j<4;j++){float fj=float(j),sg=j%2==0?-1.:1.,bk=j<2?1.:0.,ph=st+(j==0||j==3?0.:3.1416);vec2 a=vec2(sg*(.92-.12*bk),-.82),b=vec2(sg*(1.14-.22*bk)+wk*.30*sin(ph),-1.53+.10*bk+wk*.17*max(0.,cos(ph)));float t=clamp((a.y-q.y)/.72,0.,1.),d=sseg(q,a,b)-mix(.085,.045,t);c=mix(c,turned(vec3(.34,.18,.08)*(bk>.5?.45:1.),clamp((q.x-mix(a.x,b.x,t))/.08,-1.,1.),.1,.2,body)+min(on,1.6)*G*.02,cv(d,pw));c=mix(c,br*((body+kin)*(1.2-.6*bk)+rimL),cv(sseg(q,mix(a,b,.86),b)-.052,pw));}
  /* ears */
  {float up_=pop(clamp((g-.70)*4.,0.,1.));if(g>.7)for(int j=0;j<2;j++){float sg=float(j)*2.-1.,an=sg*(.50+.10*sin(uTime*1.1+s.w*8.+sg)+.16*s.z*sin(uTime*30.));vec2 b=vec2(0.,.90)+vec2(sin(an),cos(an))*1.45*up_;c=mix(c,vec3(.70,.70,.72)*((body+kin)*1.5+rimL*1.2+min(on,1.5)*G*.05),cv(sseg(q,vec2(0.,.90),b)-max(.026,pw*.6),pw)*(1.-soft));c=mix(c,metal(br,0.,.5,on,G,body),cv(length(q-b)-.075,pw));}
    c=mix(c,turned(vec3(.05),clamp(q.x/.24,-1.,1.),.5,.3,body),cv(max(length((q-vec2(0.,.86))*vec2(1.,1.2))-.24,.86-q.y),pw));}
  /* the case */
  float bx=sbox(q,vec2(1.32,.90),.20),m=cv(bx,pw);if(m<=0.)return;
  {float gr=N(vec2(q.x*.12+s.w,q.y*1.5)).b,ed=smoothstep(-.13,0.,bx);vec2 nn=normalize(vec2(max(abs(q.x)-1.12,0.)*sign(q.x),max(abs(q.y)-.70,0.)*sign(q.y))+1e-4);vec3 al=cs*(kd<.5?.65+.75*gr:.95+.1*gr);vec3 a=al*((body+kin)*(.75+.35*q.y)+rimL*(.3+.5*max(q.y,0.)));a+=(body*1.4+kin+rimL*1.4)*(cs+.08)*ed*max(nn.y*.8-nn.x*.35+.15,0.)*1.1;a*=1.-.35*ed*max(-nn.y,0.);
  /* gilt line, speaker, two knobs */
  float gl=abs(sbox(q,vec2(1.22,.80),.14))-.018;a=mix(a,br*((body+kin)*1.3+rimL+min(on,1.6)*G*.06),cv(gl,pw));
  if(q.x>.72){float sl=max(abs(fract((q.y+.62)*7.5)-.5)/7.5-.030,max(abs(q.x-.96)-.17,abs(q.y+.36)-.27));a=mix(a,vec3(.012),cv(sl,pw));for(int j=0;j<2;j++){vec2 v=q-vec2(.96,.50-.36*float(j));float l=length(v)-.125;a=mix(a,a*.35,cv(l-.03,pw*2.));a=mix(a,metal(br,clamp(v.x/.13,-1.,1.),.3+.3*v.y/.13,on,G,body),cv(l,pw));vec2 r_=rot(uTime*.0+s.w*9.+float(j)*2.+3.*s.z)*v;a=mix(a,vec3(.03),cv(max(abs(r_.x)-.016,abs(r_.y-.05)-.055),pw));}}
  /* the tube, bulging out of its bezel */
  vec2 v=q-vec2(-.26,.02);vec2 bv=v/(1.+.06*dot(v,v));float tb=sbox(bv,vec2(.80,.62),.26);a=mix(a,vec3(.020)*(body*3.+kin+1.)+br*.25*(body+kin+rimL)*smoothstep(.0,.05,tb-.04),cv(tb-.075,pw));float ms=cv(tb,pw);
  if(ms>0.){float L=min(on,1.8),hx=smoothstep(.05,.45,on),hy=mix(.012,1.,smoothstep(.45,.95,on));vec2 u=v/vec2(.80,.62);float tear=s.z*.35*sin(floor(u.y*9.+uTime*30.)*12.9);u.x+=tear*.5;vec2 k=u/vec2(max(hx,.01),hy);float ch=mod(float(i)+floor(uTime/11.+s.w*.12)+floor(uPal[0].g*9.),4.);vec3 pic;
    if(ch<.5){float n=h1(floor(k*vec2(46.,38.))+floor(uTime*18.)*.37),n2=h1(vec2(floor(k.y*19.),floor(uTime*12.)));pic=vec3(.55,.68,.85)*(.18+1.05*n*n)*(.75+.5*n2);}
    else if(ch<1.5){float x=(k.x*.5+.5)*6.,b_=clamp(floor(x),0.,5.),f=fract(x),hh=.22+.70*clamp(.15+uMus.w*.3+.6*(b_<2.?uMus.x:b_<4.?uMus.y:uMus.z)*(.6+.4*sin(uTime*(3.+b_)+b_*2.))+.35*s.z,0.,1.);vec3 bc=uPal[int(b_)];bc=bc*bc;bc=mix(bc/max(max(bc.r,bc.g),max(bc.b,.05)),vec3(1.),.10);float yy=k.y*.5+.5,cell=smoothstep(.02,.10,abs(fract(yy*10.)-.5)-.0)*step(.08,f)*step(f,.92);pic=mix(vec3(.02,.03,.07),bc*1.15,step(yy,hh)*smoothstep(.0,.12,min(fract(yy*10.),1.-fract(yy*10.)))*step(.08,f)*step(f,.92));}
    else if(ch<2.5){float bxx=abs(fract(uTime*.13+s.w)*2.-1.)*1.5-.75,by=abs(fract(uTime*.171+s.w*3.)*2.-1.)*1.5-.75;float d=max(abs(k.x-bxx)*.8,abs(k.y-by)*.62)-.055;d=min(d,max(abs(k.x+.86)*.8-.03,abs(k.y-by*.8)*.62-.15));d=min(d,max(abs(k.x-.86)*.8-.03,abs(k.y-by*.7-.08)*.62-.15));d=min(d,max(abs(k.x)*.8-.012,abs(fract(k.y*4.)-.5)*.155-.04));pic=mix(vec3(.02,.09,.07),vec3(.65,1.15,.85),cv(d,pw));}
    else pic=thru(vec2(uA*.5+k.x*min(uA,1.25)*.5,.5-k.y*min(1./uA*1.25,1.)*.5),2.5)*(uDay*1.0+.9)*mix(vec3(1.),vec3(.75,.95,1.15),.4)+.04;
    float lim=max(abs(k.x),abs(k.y));pic*=.82+.18*sin(v.y*w/max(px,.0009)*.0+v.y*150.)*smoothstep(.012,.006,pw);pic*=1.-.35*dot(u,u)*.6;pic=mix(vec3(1.6,1.8,2.1)*(1.2-.6*hy),pic*1.15,smoothstep(.6,1.,hy))*step(lim,1.)*step(.05,on)*hx;
    vec3 off=vec3(.022,.027,.026)*(body*3.+kin*2.+rimL+.5);a=mix(a,off+pic*L*(1.+.25*s.z),ms);a+=ms*(body*1.2+kin*.5+rimL*1.1+.01)*(.55*pow(max(0.,1.-length((v-vec2(-.42,.34))*vec2(1.5,3.2))),1.5)+.25*smoothstep(-.05,0.,tb)*max(v.y,0.));}
  c=mix(c,a,m);}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2, w = (.148 + .022 * c.r) * (c.open ? .76 : 1); return { x: Math.sign(c.u || .01) * (a < .1 ? .02 : Math.pow(a, .85) * c.hw * (c.open ? .88 : .80)), y: w * 1.58, z: a < .1 ? .60 : .40, w }; },
    enter(p, e, k, c) { const g = Math.min(1, e / .66), far = 1 - g * (1.35 - .35 * g); p.x += (c.u < -.01 ? -1 : c.u > .01 ? 1 : k % 2 ? 1 : -1) * Math.max(0, far) * (c.hw * 1.1 + .6); } },

  /* MILKSHAKE: a tall glass comes sliding along the floor and stops exactly there. It is filled from nowhere, piped with cream, given a straw; and last the cherry drops, which is the lamp */
  milkshake: { n: 4, sound: 'crystal', rise: 4.0, light: [.18, 0, 1.2], halo: [.0009, .010], reach: [1.9, 45, 99], common: LAMP_MORE, links: FOOT(1.1), colour: k => [[1.15, .34, .36], [1.1, .42, .30], [1.15, .30, .48]][k % 3],
    draw: `
  float g=s.y,pw=px/w,ti=.22*exp(-max(g-.24,0.)*22.)*sin((g-.24)*60.)*step(.24,g)-.12*(1.-smoothstep(.14,.25,g));ti*=P.x-uP.x>-.03?-1.:1.;vec2 q=rot(ti)*vec2(e.x/w,e.y/w+2.5);float X=q.x,Y=q.y;if(abs(X)>1.7||g>.9&&Y>6.4)return;
  float kd=mod(float(i)+floor(uPal[1].g*9.),4.);vec3 mk=kd<.5?vec3(1.,.50,.60):kd<1.5?vec3(.55,.92,.70):kd<2.5?vec3(1.,.86,.58):vec3(.62,.36,.22),cr=vec3(1.,.95,.86);float L=min(on,1.9);
  /* foot and stem */
  {float r=Y<.62?mix(.80,.17,pow(clamp((Y-.08)/.5,0.,1.),.55)):mix(.17,.40,smoothstep(.62,.95,Y));r=Y<.08?.80:r;r+=.10*exp(-pow((Y-.66)*9.,2.));float d=max(abs(X)-r,max(Y-.95,-Y-.05)),m=cv(d,pw);if(m>0.){float u=clamp(X/r,-1.,1.),ed=pow(abs(u),4.);c=mix(c,c*.75+(body+kin+rimL)*(.10+.6*ed)+L*mk*(.10+.35*ed)*smoothstep(-.2,.95,Y)+(body*1.4+kin+rimL)*pow(max(0.,1.-abs(u+.45)*5.),2.)*.7,m);}}
  /* straw, behind the rim, in front of the cream */
  float sy=drop(g,.74,.86,6.);
  /* the glass, and what is poured into it */
  float t=clamp((Y-.85)/2.55,0.,1.),R=mix(.44,.90,pow(t,.85))+.05*smoothstep(.93,1.,t),dg=max(abs(X)-R,max(.85-Y,Y-3.40)),mg=cv(dg,pw),u=clamp(X/R,-1.,1.),z=arc01(u);float fill=smoothstep(.28,.60,g),lv=.95+2.38*fill;
  if(g>.27&&g<.62){float d=abs(X-.03*sin(Y*5.+uTime*12.))-.085,up_=mix(46.,lv,smoothstep(.57,.62,g)),dn=mix(46.,lv,smoothstep(.27,.31,g));if(Y>dn&&Y<46.)c=mix(c,mk*((body+kin)*1.1+rimL+.05),cv(d,pw)*(1.-smoothstep(.57,.62,g)*step(up_,Y)));}
  if(mg>0.){float fl_=abs(fract(asin(u)*2.55+.5)-.5)*2.;vec3 gl=c*.80+(body+kin+rimL)*(.05+.35*pow(abs(u),5.));float sf=Y-lv-.03*sin(X*9.+uTime*9.)*(1.-smoothstep(.6,.7,g));vec3 sk=mk*((body+kin)*(.50+.55*z)+rimL*(.35+.5*(1.-z)))*(.86+.16*fl_)+L*mk*vec3(1.,.72,.66)*(.12+.62*pow(t,1.6))*(.55+.45*z)*(.85+.2*fl_);
      sk*=.93+.12*N(vec2(u*.25+s.w,Y*.16-uTime*.004)).b;for(int j=0;j<4;j++){float r1=fract(s.w*7.+float(j)*.618),tb=fract(uTime*(.10+.1*r1)+r1*7.);vec2 bp=vec2((r1-.5)*.9,1.0+2.2*tb);sk+=(mk*.5+.3)*(body+kin+rimL+L*.25)*cv(abs(length(vec2(X,Y)-bp)-.05)-.012,pw)*.6;}
      gl=mix(gl,sk,cv(sf,pw)*step(.28,g));gl+=(body*1.7+kin+rimL*1.3+L*.05)*(pow(max(0.,1.-abs(u+.56)*7.),2.)*.85+pow(max(0.,1.-abs(u-.72)*11.),2.)*.4);c=mix(c,gl,mg);}
  /* cream, piped in one long turn: three coils and a peak */
  float cs=smoothstep(.58,.78,g);if(cs>0.&&Y>3.){float D=9.;vec3 a=vec3(0);for(int j=0;j<4;j++){float fj=float(j),on_=clamp(cs*4.-fj,0.,1.);if(on_<=0.)continue;float rr=(.86-.22*fj),hh=.27-.025*fj;vec2 v=rot(.10*(j%2==0?1.:-1.))*(vec2(X,Y)-vec2(mix(-rr,0.,on_)*.5,3.44+.36*fj));vec2 b=v/vec2(rr*on_+.02,hh);float d=(length(b)-1.)*hh,m=cv(d,pw);if(m>0.){float zz=sqrt(max(0.,1.-dot(b,b))),fo=.5+.5*sin(b.x*6.+b.y*2.6+fj*2.);vec3 k=cr*((body+kin)*(.55+.40*b.y+.25*zz)+rimL*(.35+.65*max(b.y,0.)))*(.84+.18*fo)+L*G*mix(vec3(1.),cr,.5)*(.10+.17*fj)*(.75+.35*b.y)*(.8+.25*fo);k*=mix(.72,1.,smoothstep(0.,.10,-d));c=mix(c,k,m);}}}
  /* the straw */
  if(g>.73){vec2 a=vec2(.30,2.9+sy),b=vec2(.98,5.35+sy),v=normalize(b-a),o=vec2(X,Y)-a;float al=dot(o,v),ac=o.x*v.y-o.y*v.x,d=max(abs(ac)-.095,max(3.62-Y+max(.0,.55-X)*.9*step(sy,.01),al-length(b-a)));float m=cv(d,pw);if(m>0.){float st=smoothstep(-.06,.06,abs(fract(al*2.1+ac*1.6)-.5)-.25);c=mix(c,turned(mix(vec3(.93,.90,.84),vec3(.80,.06,.09),st),clamp(ac/.095,-1.,1.),.2,.2,body)+L*G*.10,m);}}
  /* the cherry */
  if(g>.86){vec2 v=vec2(X+.05,Y-5.02-drop(g,.86,.96,5.)-.35*s.z);float l=length(v*vec2(1.,1.06))-.34;float sk=abs(length(v-vec2(-.42,.30))-.52)-.026;sk=max(sk,max(-v.x-.0-.02,.28-v.y));c=mix(c,vec3(.20,.30,.07)*((body+kin)*1.6+rimL+L*.6),cv(max(sk,v.y-.82),pw));float m=cv(l,pw);if(m>0.){vec2 b=v/.34;float zz=sqrt(max(0.,1.-min(dot(b,b),1.)));vec3 k=vec3(.55,.015,.04)*((body+kin)*(.5+.6*zz)+rimL*.7)+L*vec3(1.9,.10,.13)*(.45+.75*zz)+L*vec3(1.4,.75,.45)*pow(zz,5.)*.75;k+=(body*2.+kin+rimL*2.+.04+L*.35)*pow(max(0.,1.-length((b-vec2(-.36,.38))*vec2(1.7,2.3))),1.5);c=mix(c,k,m);}
    if(m<1.)c+=vec3(1.5,.10,.14)*L*.34*exp(-max(l,0.)*7.);}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2, w = .094 + .008 * c.r; return { x: Math.sign(c.u || 1) * Math.pow(a, .9) * c.hw * .84, y: w * 2.5, z: k % 2 ? .54 : .36, w }; },
    enter(p, e, k, c) { const t = Math.min(1, e / .24); p.x += (c.u < -.01 ? -1 : 1) * Math.pow(1 - t, 1.7) * 3.4; } },

  /* TORCH: a child's torch comes somersaulting in with its beam sweeping the room, lands on its end, and the bump puts it out. Then it clicks on, and throws its disc up the wall */
  torch: { n: 3, sound: 'bulb', rise: 3.0, light: [.17, 0, 6.], halo: [.0005, .010], reach: [5, 7, 99], common: LAMP_MORE,
    links: FOOT(1.2, `if(soft<.5){vec3 g=ro+rd*far;vec2 tp=toP(g);float off=tp.x>0.&&tp.x<uA&&tp.y>0.&&tp.y<1.?1.-smoothstep(.2,.6,textureLod(uB,vec3(tp/vec2(uA,1.),0.),1.).a):1.;if(g.z<.12&&g.y>.02&&off>0.)for(int i=0;i<uN;i++){float ln=smoothstep(.93,.97,uCS[i].y),L=min(uC[i].w,1.9)*ln;if(L<.03)continue;float w=uCS[i].x;vec2 v=(g.xy-uC[i].xy-vec2(${'sin(uTime*.23+uCS[i].w*9.)'}*.10,w*10.5))/vec2(w*4.6,w*5.4);float l=length(v),d=(1.-smoothstep(.93,1.03,l))*(.55+.45*(1.-smoothstep(.3,.95,l)))+.35*(1.-smoothstep(.0,.10,abs(l-.93)));c+=(c*1.6+uCC[i]*.035)*uCC[i]*d*L*off*.60;}}`),
    colour: () => [1.05, .88, .58],
    draw: `
  float g=s.y,pw=px/w,sg=P.x-uP.x>-.03?1.:-1.,t=clamp(g/.62,0.,1.),an=sg*12.566*(1.-t)*(1.-.25*t)-sg*.20*sin((g-.62)*42.)*exp(-(g-.62)*13.)*step(.62,g);vec2 q=rot(an)*(e/w);float X=q.x,Y=q.y;vec3 T=glassAlb(i+1),hs=T*.62+.02;
  float fly=smoothstep(.0,.06,g)*(1.-smoothstep(.60,.64,g))*(.75+.25*step(.3,h1(vec2(floor(uTime*18.),s.w)))),L=max(min(on,1.9)*smoothstep(.9,1.,g),fly);
  /* the beam, thin as breath */
  if(Y>2.2&&Y<6.&&soft<.5){float al=Y-2.2,wd=1.05+al*.36,b=(1.-smoothstep(.55,1.,abs(X)/wd))*pow(1.-al/3.8,1.6)*smoothstep(0.,.2,al);c+=G*L*b*(fly>.02?.30:.15);}
  if(abs(X)>1.5||abs(Y)>3.1)return;
  /* body: tail cap, ribbed barrel, a collar, the flared head and its rubber lip */
  float r=Y<-2.05?.78-.10*smoothstep(-2.3,-2.6,Y):Y<.55?.66:Y<1.45?mix(.66,1.14,smoothstep(.55,1.45,Y)):Y<1.95?1.14:1.22;float d=max(abs(X)-r,max(Y-2.25,-Y-2.55-.16*arc01(X/.7))),m=cv(d,pw);
  if(m>0.){float u=clamp(X/r,-1.,1.),as=asin(u);bool rb=Y<-2.05||Y>1.95;float up=Y>.55&&Y<1.45?-.35:0.;vec3 al=rb?vec3(.045,.042,.048):hs;float gv=0.;if(Y>-1.75&&Y<.25){float f=abs(fract(as*2.4)-.5);al*=.72+.5*smoothstep(.10,.32,f);}if(rb)al*=.7+.6*step(.5,fract(as*4.));gv=smoothstep(.05,.0,abs(Y+2.05))+smoothstep(.05,.0,abs(Y-.55))+smoothstep(.05,.0,abs(Y-1.95))+smoothstep(.04,.0,abs(Y-1.45));
    vec3 a=turned(al*(1.-.55*min(gv,1.)),u,up,rb?.12:.38,body);a+=min(L,1.8)*G*al*(.10+.9*smoothstep(1.4,2.25,Y));
    /* its switch */
    float sl=sbox(vec2(X-.12,Y+.55),vec2(.20,.46),.18);a=mix(a,vec3(.02),cv(sl,pw));float kb=sbox(vec2(X-.12,Y+.72-.36*smoothstep(.0,.5,on)*step(.9,g)),vec2(.15,.20),.12);a=mix(a,vec3(.82,.80,.74)*((body+kin)*1.2+rimL)+min(L,1.6)*G*.08,cv(kb,pw));c=mix(c,a,m);}
  /* the lens */
  float le=ell(vec2(X,Y-2.25),1.20,.24),ml=cv(le,pw);if(ml>0.){float l=clamp(1.+le/1.2,0.,1.);vec3 a=mix(vec3(.55,.60,.62)*((body+kin)*(.5+.6*sin(l*14.)*.4)+rimL*1.2),vec3(.045)*(body*3.+kin*2.+rimL*2.),smoothstep(-.20,-.12,le));a+=L*mix(G*1.5,vec3(3.4,3.1,2.4),exp(-l*2.6))*smoothstep(-.10,-.18,le);c=mix(c,a,ml);}`,
    place(k, n, c) { const a = Math.abs(c.u) * 2, w = .066 + .006 * c.r; return { x: Math.sign(c.u || .01) * (a < .1 ? .02 : Math.pow(a, .85) * c.hw * .80), y: w * 2.66, z: a < .1 ? .60 : .42, w }; },
    enter(p, e, k, c) { const t = Math.min(1, e / .62), h = t * 3; p.x += (c.u < -.01 ? -1 : 1) * (1 - t) * 2.3; p.y += e < .62 ? [.55, .42, .26][Math.min(2, Math.floor(h))] * 4 * (h % 1) * (1 - h % 1) + p.w * .3 * (1 - t) : 0; } },

};
/* nothing a lamp draws may ever spoil the picture round it */
for (const L of Object.values(LAMPS_2)) L.draw = 'vec3 c0_=c;' + L.draw + '\nif(!(dot(c,c)<1e8))c=c0_;';
Object.assign(LAMP_ART, LAMPS_2);
