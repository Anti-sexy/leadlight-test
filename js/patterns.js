/* Starter patterns. Each gives a frame shape, lines, and a rule that picks glass from where a piece sits. */
const L = (...p) => ({ p, s: 'none' });
const with_ = (s, l) => ({ ...l, s });
const Bz = (...v) => {                     // chain of cubic curves: x,y, then c1,c2,end for each
  const o = [v[0], v[1]];
  for (let i = 0; i + 7 < v.length; i += 6) for (let k = 1; k <= 16; k++) { const t = k / 16, u = 1 - t; o.push(...[0, 1].map(a => u * u * u * v[i + a] + 3 * u * u * t * v[i + 2 + a] + 3 * u * t * t * v[i + 4 + a] + t * t * t * v[i + 6 + a])); }
  return { p: o, s: 'none' };
};
const Ci = (x, y, r) => ({ p: circlePts(x, y, r), s: 'none' });
const Ar = (x, y, r, a, b) => ({ p: arcPts(x, y, r, a * Math.PI / 180, b * Math.PI / 180), s: 'none' });
const pol = (r, deg, cx = .5, cy = .5) => [cx + Math.sin(deg * Math.PI / 180) * r, cy - Math.cos(deg * Math.PI / 180) * r];
const pick = (list, i) => list[((Math.floor(i) % list.length) + list.length) % list.length];
const inset = (shape, k, cy = .53) => { const A = aspect(shape), p = outline(shape); return { p: p.map((v, i) => i % 2 ? cy + (v - cy) * k : A / 2 + (v - A / 2) * (1 - (1 - k) * .62 / A)), s: 'none' }; };
const inBox = (p, x0, y0, x1, y1) => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1;

const PATTERNS = {
  rose: { name: 'Rose window', shape: 'round',
    lines: () => [Ci(.5, .5, .085), Ci(.5, .5, .15), Ci(.5, .5, .33), Ci(.5, .5, .43),
      with_('k6', L(...pol(.085, 0), ...pol(.15, 0))), with_('k6', L(...pol(.33, 0), ...pol(.43, 0))),
      with_('k6', Bz(...pol(.15, 0), ...pol(.21, 1), ...pol(.27, 6), ...pol(.33, 15))),
      with_('k6', Bz(...pol(.15, 15), ...pol(.2, 14), ...pol(.24, 9), ...pol(.262, 6.4))),
      with_('k6', Ci(...pol(.38, 15), .036)), with_('k12', L(...pol(.43, 7.5), ...pol(.5, 7.5)))],
    paint: p => { const x = p.x - .5, y = p.y - .5, r = Math.hypot(x, y), a = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 30, side = Math.min(a, 30 - a);
      if (r < .085) return 'amber.opal'; if (r < .15) return Math.floor((Math.atan2(x, -y) * 180 / Math.PI + 360) / 30) % 2 ? 'ruby.antique' : 'tangerine.antique';
      if (r < .33) return side < 7 && r > .25 ? 'sky.wispy' : side < 7 ? 'cobalt.antique' : r < .24 ? 'violet.streaky' : 'cranberry.hammered';
      if (r < .43) return p.r > .025 && Math.abs(r - .38) < .012 && side > 9 ? 'lemon.hammered' : 'cobalt.hammered';
      return side < 6 || side > 9 ? pick(['ruby.antique', 'midnight.antique'], (Math.atan2(x, -y) * 180 / Math.PI + 367.5) / 15) : 'emerald.antique'; } },

  sunrise: { name: 'Sunrise', shape: 'arch',
    lines: () => { const o = [Ar(.35, .6, .12, 180, 360), Ar(.35, .6, .205, 180, 360), L(0, .6, .7, .6)];
      for (let i = 1; i < 10; i++) { const a = 180 + i * 18, c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); o.push(L(.35 + c * .205, .6 + s * .205, .35 + c * .8, .6 + s * .8)); if (i % 2) o.push(L(.35 + c * .12, .6 + s * .12, .35 + c * .205, .6 + s * .205)); }
      o.push(Bz(0, .7, .12, .62, .2, .63, .3, .7, .42, .78, .55, .66, .7, .67), Bz(0, .82, .15, .74, .3, .78, .42, .84, .55, .9, .62, .8, .7, .79),
        Bz(.3, .7, .36, .76, .22, .77, .27, .787), Bz(.42, .84, .3, .9, .5, .93, .4, 1), Bz(.21, .772, .1, .85, .2, .92, .12, 1), L(.35, .6, .35, .725)); return o; },
    paint: p => { const x = p.x - .35, y = p.y - .6, r = Math.hypot(x, y); if (y < 0) { if (r < .12) return 'lemon.opal'; const i = Math.floor((Math.atan2(y, x) * 180 / Math.PI + 180) / 18); return r < .205 ? 'tangerine.streaky' : pick(['coral.ripple', 'champagne.wispy', 'rose.ripple', 'amber.wispy'], i); }
      if (p.y < .7) return p.x < .35 ? 'periwinkle.wispy' : 'lavender.wispy'; if (p.y < .8) return pick(['sage.antique', 'spring.hammered'], p.x * 6); return p.x > .14 && p.x < .4 ? 'aqua.water' : p.x < .14 ? 'emerald.granite' : 'bottle.antique'; } },

  tulip: { name: 'Tulip', shape: 'gothic',
    lines: () => [inset('gothic', .88),
      Bz(.3, .5, .2, .5, .165, .42, .185, .3, .22, .33, .235, .35, .247, .372), with_('none', Bz(.3, .5, .4, .5, .435, .42, .415, .3, .38, .33, .365, .35, .353, .372)),
      Bz(.247, .372, .255, .3, .28, .26, .3, .235, .32, .26, .345, .3, .353, .372), Bz(.247, .372, .25, .43, .27, .48, .3, .5), Bz(.353, .372, .35, .43, .33, .48, .3, .5),
      Bz(.291, .5, .287, .65, .287, .8, .289, .935), Bz(.309, .5, .313, .65, .313, .8, .311, .935),
      Bz(.288, .86, .2, .82, .13, .72, .12, .57, .2, .63, .27, .72, .288, .8), Bz(.312, .8, .4, .76, .46, .67, .475, .52, .39, .57, .33, .66, .312, .73),
      L(.12, .57, .037, .53), L(.475, .52, .563, .5), L(.185, .3, .063, .28), L(.415, .3, .537, .28), L(.3, .235, .3, .068), Bz(.18, .42, .12, .44, .08, .42, .037, .4), Bz(.42, .42, .48, .44, .52, .42, .563, .4),
      Bz(.16, .74, .11, .77, .08, .78, .037, .77), Bz(.44, .7, .5, .73, .53, .74, .563, .73),
      L(0, .52, .037, .52), L(.6, .52, .563, .52), L(0, .76, .037, .76), L(.6, .76, .563, .76), L(.3, 0, .3, .068), L(.3, 1, .3, .935), L(.07, .18, .1, .21), L(.53, .18, .5, .21)],
    paint: p => { const edge = nearestOn(inset('gothic', .88).p, p.x, p.y).d < .04 && (p.r < .021); if (edge) return p.y > .93 || p.y < .25 ? 'amethyst.antique' : pick(['violet.antique', 'plum.hammered'], p.y * 4);
      if (inBox(p, .16, .3, .3, .5) && p.x < .26 && p.y > .32 && p.x > .185) return 'cranberry.streaky'; if (inBox(p, .34, .32, .42, .5)) return 'cranberry.streaky'; if (inBox(p, .25, .24, .35, .5)) return 'coral.streaky';
      if (Math.abs(p.x - .3) < .012) return 'spring.antique'; if (inBox(p, .16, .6, .29, .86) && nearestOn([.12, .57, .2, .68, .288, .83], p.x, p.y).d < .03) return 'emerald.streaky'; if (inBox(p, .31, .56, .47, .8) && nearestOn([.475, .52, .39, .65, .312, .77], p.x, p.y).d < .03) return 'emerald.streaky';
      return p.y < .3 ? 'champagne.wispy' : p.y < .45 ? 'sky.wispy' : p.y < .75 ? 'aqua.wispy' : 'sage.wispy'; } },

  prairie: { name: 'Prairie', shape: 'tall',
    lines: () => { const m = l => with_('m', l), o = [];
      for (const x of [.055, .11, .2]) o.push(m(L(x, 0, x, 1)));
      for (const y of [.06, .16, .84, .94]) o.push(m(L(0, y, .33, y)));
      o.push(m(L(.2, .16, .33, .29)), m(L(.2, .24, .33, .37)), m(L(.11, .15, .2, .24)), m(L(.2, .7, .33, .57)), m(L(.2, .78, .33, .65)), m(L(.11, .79, .2, .7)),
        m(L(.055, .3, .2, .3)), m(L(.055, .36, .2, .36)), m(L(.055, .6, .2, .6)), m(L(.055, .66, .2, .66)), L(.33, .37, .33, .57), m(L(.2, .47, .33, .47)),
        m(L(.27, .23, .27, .16)), m(L(.27, .71, .27, .84)), m(L(0, .5, .055, .5)), L(.33, 0, .33, .06), L(.33, 1, .33, .94)); return o; },
    paint: p => { const x = Math.min(p.x, .66 - p.x), y = Math.min(p.y, 1 - p.y); if (p.area < .0022) return pick(['ruby.opal', 'amber.opal', 'emerald.opal'], x * 23 + y * 9); if (x < .055) return y < .06 ? 'ruby.opal' : y < .16 ? 'emerald.opal' : 'champagne.hammered';
      if (inBox({ x, y }, .055, .3, .11, .36) || inBox({ x, y }, .055, .34, .11, .4)) return 'amber.iridescent'; if (inBox({ x, y }, .11, .3, .2, .36) || inBox({ x, y }, .11, .34, .2, .4)) return 'emerald.iridescent'; if (y < .16) return pick(['amber.opal', 'clear.ripple', 'honey.opal'], x * 13);
      const k = Math.abs((p.y < .5 ? p.y : 1 - p.y) - x); return x > .2 && p.r < .035 && y > .2 && y < .4 ? 'amber.iridescent' : x > .2 && y > .4 ? 'clear.bevel' : 'clear.seedy'; } },

  moon: { name: 'Moon and waves', shape: 'round',
    lines: () => { const o = [Ci(.44, .33, .185), Bz(.507, .157, .39, .19, .37, .4, .551, .478)];
      const w = (y, h, ph) => { const v = [0, y]; for (let i = 0; i < 4; i++) { const x = i * .25, s = (i + ph) % 2 ? -1 : 1; v.push(x + .08, y - h * s, x + .17, y - h * s, x + .25, y); } return Bz(...v); };
      o.push(w(.6, .06, 0), w(.68, .07, 1), w(.76, .06, 0), w(.86, .06, 1));
      o.push(Bz(.12, .565, .2, .6, .16, .66, .12, .728), Bz(.37, .641, .42, .68, .36, .7, .39, .63), Bz(.62, .557, .7, .6, .66, .66, .62, .733), Bz(.37, .628, .3, .7, .42, .74, .36, .8), Bz(.87, .728, .8, .76, .9, .8, .86, .815), Bz(.5, .76, .46, .8, .52, .84, .5, .86), L(.25, .86, .28, 1), L(.62, .817, .7, .98), L(.2, .715, .13, .84), L(.75, .68, .72, .802));
      for (const [x, y, r] of [[.77, .2, .032], [.84, .42, .024], [.16, .42, .022]]) o.push(L(x, y - r * 1.5, x + r, y, x, y + r * 1.5, x - r, y, x, y - r * 1.5));
      o.push(L(.77, .152, .74, .0), L(.802, .2, .95, .2), L(.77, .248, .84, .384), L(.738, .2, .6, .24), L(.864, .42, 1, .42), L(.84, .456, .83, .575), L(.816, .42, .604, .415), L(.16, .387, .1, .2), L(.182, .42, .28, .42), L(.138, .42, 0, .42), L(.16, .453, .16, .56), L(.44, .515, .44, .63), L(.44, .145, .42, 0)); return o; },
    paint: p => { if (p.area < .0032 && p.y < .5 && p.r > .012 && p.r < .027 && (Math.hypot(p.x - .77, p.y - .2) < .02 || Math.hypot(p.x - .84, p.y - .42) < .02 || Math.hypot(p.x - .16, p.y - .42) < .02)) return 'lemon.opal';
      const d = Math.hypot(p.x - .44, p.y - .33); if (d < .185) return p.x < .42 ? 'champagne.opal' : 'midnight.antique';
      if (p.y < .6) return pick(['cobalt.streaky', 'midnight.antique', 'violet.streaky', 'cobalt.antique'], p.x * 5 + p.y * 7); return pick(['teal.water', 'cerulean.water', 'aqua.wispy', 'cobalt.water', 'sea.ripple'], p.x * 6 + p.y * 17); } },

  fish: { name: 'Fish', shape: 'wide',
    lines: () => [Bz(.28, .52, .42, .26, .78, .26, 1.0, .5), Bz(.28, .52, .42, .78, .78, .76, 1.0, .5), Bz(1.0, .5, 1.08, .42, 1.14, .32, 1.25, .28, 1.2, .42, 1.2, .58, 1.25, .73, 1.14, .68, 1.08, .59, 1.0, .5),
      Ci(.385, .49, .026), Bz(.47, .355, .54, .44, .54, .58, .47, .68), Bz(.6, .322, .67, .42, .67, .6, .6, .71), Bz(.73, .325, .8, .43, .8, .57, .73, .705), Bz(.86, .378, .91, .45, .91, .56, .86, .635), Bz(.52, .5, .7, .46, .85, .48, 1.0, .5), Bz(1.0, .5, 1.1, .5, 1.17, .5, 1.21, .5),
      Bz(.52, .338, .6, .16, .74, .16, .84, .24, .8, .27, .79, .32, .79, .345), Bz(.56, .705, .6, .84, .7, .86, .75, .84, .72, .78, .71, .74, .72, .708), L(.68, .19, .66, .314), L(.411, .49, .52, .5), L(.28, .52, .359, .492),
      Bz(0, .2, .2, .1, .35, .3, .52, .338), Bz(.84, .24, 1.0, .1, 1.2, .2, 1.45, .12), Bz(1.25, .28, 1.33, .33, 1.4, .3, 1.45, .32), Bz(0, .5, .12, .42, .2, .56, .28, .52), Bz(1.21, .5, 1.3, .46, 1.38, .54, 1.45, .5), Bz(1.25, .73, 1.32, .68, 1.4, .76, 1.45, .7), Bz(0, .8, .2, .7, .4, .86, .56, .705), Bz(.75, .84, .95, .95, 1.1, .75, 1.25, .73),
      L(.68, .19, .7, 0), L(.33, .27, .36, 0), L(1.05, .165, 1.02, 0), L(.36, .77, .3, 1), L(.95, .875, .98, 1), L(.66, .845, .63, 1), Ci(.16, .33, .035), Ci(.22, .22, .02), Ci(.12, .635, .025), Bz(.16, .295, .17, .26, .19, .25, .204, .232), L(.16, .365, .14, .49), L(.125, .33, 0, .34), L(.12, .61, .12, .49), L(.13, .66, .15, .755), L(.24, .22, .36, .27), L(.215, .2, .2, .17)],
    paint: p => { if (Math.hypot(p.x - .385, p.y - .49) < .02) return 'midnight.opal'; for (const [x, y, r] of [[.16, .33, .03], [.22, .22, .016], [.12, .635, .02]]) if (Math.hypot(p.x - x, p.y - y) < r) return 'clear.seedy';
      const up = .5 - .24 * Math.sin(Math.max(0, Math.min(1, (p.x - .28) / .72)) * Math.PI) ** .8, lo = 1.02 - up; if (p.x > .28 && p.x < 1 && p.y > up - .01 && p.y < lo + .01) return p.x < .5 ? 'tangerine.streaky' : p.y < .5 ? pick(['ruby.iridescent', 'coral.iridescent', 'tangerine.iridescent', 'amber.iridescent'], (p.x - .5) * 8) : pick(['amber.iridescent', 'lemon.iridescent', 'champagne.iridescent', 'lemon.iridescent'], (p.x - .5) * 8);
      if (inBox(p, 1.02, .3, 1.22, .7)) return 'ruby.streaky'; if (inBox(p, .55, .18, .8, .33) || inBox(p, .58, .7, .74, .84)) return 'coral.ripple'; return pick(['teal.water', 'sea.water', 'aqua.wispy', 'cerulean.water', 'teal.ripple'], p.x * 5 + p.y * 8); } },

  peaks: { name: 'Mountain lake', shape: 'tall',
    lines: () => [L(0, .5, .13, .34, .2, .42, .37, .2, .52, .4, .57, .35, .66, .44), L(.29, .304, .33, .33, .36, .3, .4, .345, .447, .303), L(.094, .385, .13, .41, .164, .379), L(0, .62, .66, .62), L(.37, .2, .39, .4, .34, .5, .38, .62), L(.13, .34, .11, .5, .16, .62), L(.57, .35, .55, .5, .6, .62),
      Ci(.5, .15, .062), L(.5, .088, .52, 0), L(.438, .15, .33, .12, 0, .16), L(.562, .15, .66, .13), L(.33, .12, .3, 0), L(.5, .212, .5, .373), L(.12, .145, .13, .34),
      L(.13, .56, .2, .69, .165, .69, .235, .8, .19, .8, .27, .92, 0, .92), L(.13, .56, .06, .69, .095, .69, .025, .8, .07, .8, 0, .9), L(.13, .56, .13, .92), L(.115, .92, .115, 1), L(.145, .92, .145, 1), L(.095, .69, .165, .69), L(.07, .8, .19, .8),
      Bz(.182, .655, .35, .64, .5, .7, .66, .67), Bz(.21, .76, .35, .74, .5, .8, .66, .76), Bz(.245, .88, .4, .84, .55, .9, .66, .86), L(.27, .92, .45, 1), L(.4, .665, .43, .765), L(.5, .782, .46, .865)],
    paint: p => { if (Math.hypot(p.x - .5, p.y - .15) < .05) return 'lemon.opal'; if (p.y > .56 && p.x < .27 && (p.x > .115 && p.x < .145 && p.y > .92)) return 'umber.granite'; const w = .02 + (p.y - .56) * .36; if (p.y > .57 && p.y < .92 && Math.abs(p.x - .13) < w) return p.x < .13 ? 'bottle.granite' : 'emerald.granite'; if (p.y > .92 && p.x < .4) return 'spring.hammered';
      if (p.y > .62) return pick(['teal.water', 'aqua.water', 'cerulean.water', 'sky.water'], p.y * 14 + p.x * 3); const ridge = p.x < .13 ? .5 - p.x * 1.23 : p.x < .2 ? .34 + (p.x - .13) * 1.14 : p.x < .37 ? .42 - (p.x - .2) * 1.29 : p.x < .52 ? .2 + (p.x - .37) * 1.33 : p.x < .57 ? .4 - (p.x - .52) : .35 + (p.x - .57);
      if (p.y > ridge) return p.y < .34 && p.x > .28 || p.y < .39 && p.x < .17 && p.r < .03 ? 'milk.opal' : pick(['periwinkle.streaky', 'violet.antique', 'lavender.streaky', 'plum.antique'], p.x * 7); return p.y < .14 ? pick(['rose.wispy', 'coral.wispy'], p.x * 4) : 'blush.wispy'; } },

  butterfly: { name: 'Butterfly', shape: 'square',
    lines: () => { const m = l => with_('m', l); return [m(Bz(.5, .28, .478, .31, .478, .36, .484, .4, .472, .5, .478, .62, .5, .72)), L(.484, .4, .516, .4),
      m(Bz(.483, .39, .4, .2, .22, .1, .1, .15, .08, .3, .16, .46, .476, .5)), m(Bz(.476, .5, .3, .52, .2, .6, .2, .72, .24, .86, .4, .84, .49, .67)),
      m(Bz(.476, .47, .38, .36, .3, .3, .24, .27, .19, .24, .15, .2, .1, .15)), m(Bz(.3, .3, .24, .36, .2, .4, .185, .425)), m(Bz(.36, .345, .34, .4, .33, .44, .32, .477)), m(Bz(.33, .315, .33, .25, .32, .22, .29, .178)), m(Bz(.44, .43, .43, .37, .42, .32, .4, .262)),
      m(Ci(.31, .69, .05)), m(L(.474, .56, .352, .664)), m(Bz(.268, .718, .25, .74, .24, .77, .232, .79)), m(Bz(.34, .73, .37, .76, .39, .78, .395, .803)), m(Bz(.27, .66, .25, .64, .235, .62, .226, .615)),
      m(Bz(.492, .3, .46, .2, .42, .1, .4, 0)), m(L(.1, .15, 0, .1)), m(L(.13, .4, 0, .42)), m(Bz(.2, .72, .12, .74, .06, .72, 0, .74)), m(L(.28, .825, .22, 1)), L(.5, .72, .5, 1), m(L(.25, .137, .22, 0)), m(L(.27, .54, .18, .52, 0, .6))]; },
    paint: p => { const x = Math.min(p.x, 1 - p.x), y = p.y; if (x > .47 && y > .28 && y < .72) return y < .4 ? 'umber.antique' : 'honey.streaky'; if (Math.hypot(x - .31, y - .69) < .04) return 'lemon.opal';
      const up = y < .5 && x > .095 && nearestOn([.12, .18, .48, .47], x, y).d < .135 && !(x > .4 && y < .28) && !(x < .14 && y > .38) && !(x > .27 && y < .15), low = y > .5 && x > .2 && Math.hypot(x - .34, y - .67) < .165 && !(x > .44 && y > .72);
      if (up) return y < .8 * x + .08 && x > .2 || y < .19 ? pick(['cobalt.iridescent', 'cerulean.iridescent', 'violet.iridescent'], x * 9) : pick(['aqua.streaky', 'sky.streaky', 'cerulean.streaky'], x * 9); if (low) return pick(['tangerine.streaky', 'coral.streaky', 'amber.streaky'], x * 14 + y * 5);
      return y < .3 ? pick(['champagne.wispy', 'blush.wispy'], x * 8) : y < .6 ? 'champagne.wispy' : pick(['sage.wispy', 'spring.wispy'], x * 7); } },

  quarry: { name: 'Diamond lattice', shape: 'gothic',
    lines: () => { const i = inset('gothic', .87), o = [i], inn = i.p, s = .1255;
      const seg = (x0, y0, x1, y1) => { let run = null; for (let k = 0; k <= 400; k++) { const t = k / 400, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, on = inShape(inn, x, y); if (on && !run) run = [x, y]; if (!on && run) { o.push(L(...run, x, y)); run = null; } } };
      for (let k = -9; k < 14; k++) { seg(.3 + k * s - .8, -.27, .3 + k * s + .8, 1.33 + .8); seg(.3 + k * s + .8, -.27, .3 + k * s - .8, 1.33 + .8); }
      for (const y of [.62, .74, .86]) o.push(L(0, y, .041, y), L(.6, y, .559, y)); o.push(L(.3, 0, .3, .072), L(.15, .938, .15, 1), L(.3, .938, .3, 1), L(.45, .938, .45, 1), L(.05, .27, .09, .3), L(.55, .27, .51, .3), L(0, .5, .041, .5), L(.6, .5, .559, .5), L(.15, .11, .18, .15), L(.45, .11, .42, .15)); return o; },
    paint: p => { if (nearestOn(outline('gothic'), p.x, p.y).d < .03) return pick(['ruby.antique', 'cobalt.antique'], p.x * 5 + p.y * 8); const c = Math.round((p.x - .3) / .06275), r = Math.round(p.y / .0785); return (c * 3 + r * 5) % 7 === 0 ? 'amber.antique' : (c + r * 2) % 5 === 0 ? 'sage.seedy' : (c * 2 + r) % 9 === 4 ? 'rose.antique' : pick(['clear.seedy', 'champagne.seedy', 'clear.antique'], c + r * 2); } },

  comb: { name: 'Honeycomb', shape: 'hex',
    lines: () => { const o = [], r = .1, cx = .57735, h = r * Math.sqrt(3), edge = outline('hex');
      for (let q = -5; q <= 5; q++) for (let k = -6; k <= 6; k++) { const x = cx + q * r * 1.5, y = .5 + (k + (q & 1) / 2) * h; for (let e = 0; e < 3; e++) { const a = e * Math.PI / 3, b = (e + 1) * Math.PI / 3, x0 = x + Math.cos(a) * r, y0 = y + Math.sin(a) * r, x1 = x + Math.cos(b) * r, y1 = y + Math.sin(b) * r; if (inShape(edge, x0, y0) || inShape(edge, x1, y1)) o.push(L(x0, y0, x1, y1)); } }
      const e = l => o.push(l); e(Bz(.555, .455, .53, .48, .53, .53, .577, .565, .625, .53, .625, .48, .6, .455, .585, .44, .57, .44, .555, .455)); e(L(.537, .492, .618, .492)); e(L(.538, .525, .616, .525)); return o; },
    paint: p => { const d = Math.hypot(p.x - .577, p.y - .5); if (d < .06 && p.r < .03) return p.y > .492 && p.y < .525 ? 'umber.opal' : 'lemon.opal'; if (d < .1) return 'sky.wispy'; const n = Math.round(p.x * 41 + p.y * 67); return d > .42 ? pick(['umber.antique', 'honey.antique'], n) : pick(['amber.antique', 'honey.streaky', 'lemon.hammered', 'champagne.seedy', 'tangerine.antique', 'amber.water', 'honey.hammered'], n); } },

  boat: { name: 'Sailing home', shape: 'round',
    lines: () => [L(.52, .12, .52, .66), Bz(.52, .12, .66, .26, .76, .44, .78, .61), L(.78, .61, .52, .61), Bz(.52, .18, .44, .32, .34, .46, .27, .59), L(.27, .59, .52, .61), L(.27, .66, .83, .66, .74, .76, .36, .76, .27, .66), Bz(.52, .3, .58, .3, .63, .3, .682, .318), Bz(.52, .45, .6, .45, .68, .45, .752, .47), Bz(.52, .4, .47, .4, .42, .41, .387, .43), L(.307, .71, .787, .71),
      Ci(.24, .27, .075), Bz(0, .6, .1, .57, .2, .57, .27, .59), Bz(.78, .61, .86, .58, .93, .58, 1, .6), L(.27, .59, .27, .66), L(.8, .61, .83, .66), Bz(0, .72, .1, .68, .2, .7, .307, .71), Bz(.787, .71, .86, .68, .93, .7, 1, .72), Bz(.1, .8, .2, .75, .28, .8, .36, .76), Bz(.36, .76, .5, .84, .65, .8, .74, .76), Bz(.74, .76, .8, .8, .85, .78, .91, .79), Bz(.17, .88, .35, .84, .5, .92, .84, .87), L(.45, .79, .43, .87), L(.66, .79, .7, .89),
      L(.24, .195, .28, 0), L(.165, .27, 0, .3), Bz(.302, .312, .34, .34, .38, .36, .43, .335), L(.24, .345, .2, .575), Bz(.52, .12, .53, .08, .51, .04, .52, 0), Bz(.655, .27, .75, .22, .85, .28, .97, .27), Bz(.757, .48, .84, .44, .92, .46, 1, .44), L(.8, .245, .77, .02)],
    paint: p => { if (Math.hypot(p.x - .24, p.y - .27) < .06) return 'lemon.opal'; if (p.y > .66 && p.y < .76 && p.x > .3 && p.x < .8) return p.y < .71 ? 'ruby.antique' : 'umber.streaky'; if (p.y < .61 && p.x > .52 && nearestOn([.52, .2, .52, .61], p.x, p.y).d < .24 && p.x - .52 < (p.y - .12) * .56) return pick(['milk.opal', 'champagne.opal', 'milk.opal'], p.y * 6); if (p.y < .61 && p.x < .52 && .52 - p.x < (p.y - .18) * .62) return p.y < .4 ? 'coral.opal' : 'ruby.opal';
      return p.y < .59 ? pick(['sky.wispy', 'aqua.wispy', 'periwinkle.wispy', 'sky.streaky'], p.x * 5 + p.y * 3) : pick(['cobalt.water', 'teal.water', 'cerulean.water', 'sea.water'], p.x * 5 + p.y * 13); } },

  mushroom: { name: 'Toadstool', shape: 'oval',
    lines: () => [Bz(.1, .5, .12, .28, .25, .18, .37, .18, .49, .18, .62, .28, .64, .5), Bz(.1, .5, .25, .45, .5, .45, .64, .5), Bz(.1, .5, .22, .58, .52, .58, .64, .5), Ci(.37, .27, .042), Ci(.23, .36, .036), Ci(.5, .37, .04), Bz(.3, .553, .31, .65, .3, .75, .27, .85), Bz(.44, .553, .43, .65, .44, .75, .47, .85), Bz(.302, .62, .34, .65, .4, .65, .436, .62), L(.37, .463, .37, .56), L(.24, .474, .265, .545), L(.5, .474, .475, .545),
      Bz(.03, .74, .15, .8, .25, .86, .37, .85, .5, .86, .6, .8, .71, .74), L(.37, .312, .37, .463), L(.328, .275, .26, .34), L(.41, .28, .467, .345), L(.23, .396, .22, .468), L(.52, .404, .53, .473), Bz(.194, .36, .17, .36, .15, .36, .128, .365), L(.54, .37, .614, .37), L(.37, .228, .37, 0), L(.2, .245, .1, .1), L(.54, .245, .64, .1), L(.1, .5, 0, .46), L(.64, .5, .74, .46), Bz(.295, .7, .2, .66, .1, .68, .015, .62), Bz(.438, .7, .54, .66, .64, .68, .725, .62), L(.2, .823, .17, .93), L(.37, .85, .37, 1), L(.54, .823, .57, .93), Bz(.12, .787, .14, .74, .13, .7, .1, .672)],
    paint: p => { for (const [x, y] of [[.37, .27], [.23, .36], [.5, .37]]) if (Math.hypot(p.x - x, p.y - y) < .03) return 'milk.opal'; if (p.y < .48 && p.y > .18 && ((p.x - .37) / .27) ** 2 + ((p.y - .5) / .32) ** 2 < 1) return pick(['ruby.streaky', 'ruby.antique', 'coral.streaky'], p.x * 9 + p.y * 5); if (p.y < .57 && p.y > .455 && p.x > .13 && p.x < .61) return pick(['blush.wispy', 'champagne.wispy'], p.x * 9); if (p.y > .55 && p.y < .855 && p.x > .29 && p.x < .45) return p.y < .64 ? 'champagne.opal' : 'milk.wispy';
      return p.y > .8 ? pick(['emerald.streaky', 'spring.hammered', 'bottle.streaky'], p.x * 6) : p.y > .6 ? pick(['sage.wispy', 'lime.wispy'], p.x * 6) : pick(['cerulean.streaky', 'periwinkle.wispy', 'sky.wispy', 'cobalt.streaky'], p.x * 4 + p.y * 5); } }
};

function fromPattern(key, res = 900) {
  const t = PATTERNS[key], w = blank(t.shape, t.name), g = (w.lines = t.lines().map(l => ({ p: l.p.map(v => +v.toFixed(4)), s: l.s })), t.clean || joinEnds(w), partition(w, res));
  w.glass = g.pieces.slice(1).map((p, i) => ({ x: p.x, y: p.y, ...sheet(t.paint(p), 0), k: (i * 37 % 91) / 91, ar: p.area })).sort((a, b) => a.ar - b.ar).map(({ ar, ...a }) => a);   // big panes last, so they win any overlap
  return w;
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const blank = (shape, name = 'Untitled window') => ({ v: 1, id: newId(), name, shape, lines: [], glass: [], solder: [], came: 'lead', width: .5, patina: 'antique', room: 'chapel', outside: 'garden', hour: 10, job: null, at: Date.now() });

/* Commissions. Every line of the brief is something the workshop can check. */
const need = {
  shape: s => ({ text: `${SHAPES[s].name} frame`, ok: w => w.shape === s }),
  pieces: n => ({ text: `At least ${n} pieces`, ok: (w, s) => s.n >= n, now: s => `${s.n}` }),
  most: n => ({ text: `No more than ${n} pieces`, ok: (w, s) => s.n >= 3 && s.n <= n, now: s => `${s.n}` }),
  hue: (h, pc) => ({ text: `${pc}% or more ${h === 'clear' ? 'clear or white' : h} glass`, ok: (w, s) => (s.hue[h] || 0) >= pc / 100, now: s => `${Math.round((s.hue[h] || 0) * 100)}%` }),
  some: h => ({ text: `A touch of ${h}`, ok: (w, s) => (s.hue[h] || 0) > .01, now: s => `${Math.round((s.hue[h] || 0) * 100)}%` }),
  kinds: n => ({ text: `${n} different textures`, ok: (w, s) => s.tex.size >= n, now: s => `${s.tex.size}` }),
  tex: t => ({ text: `Some ${TEXTURES[t].name.toLowerCase()} glass`, ok: (w, s) => s.tex.has(t) }),
  cost: n => ({ text: `Glass cost under £${n}`, ok: (w, s) => s.full && s.cost <= n, now: s => `£${Math.round(s.cost)}` }),
  sym: () => ({ text: 'A symmetrical pattern', ok: w => w.lines.some(l => l.s !== 'none') }),
  came: c => ({ text: c === 'foil' ? 'Joined with copper foil' : 'Joined with lead came', ok: w => w.came === c })
};
const JOBS = [
  { id: 'pantry', name: 'A pantry light', who: 'A baker', brief: 'Something small and sunny for a dark pantry. Nothing fussy.', shape: 'square', asks: [need.pieces(8), need.hue('gold', 40)] },
  { id: 'porch', name: 'Porch panel', who: 'New homeowners', brief: 'We want colour by the front door, but people should still see who is knocking.', shape: 'tall', asks: [need.shape('tall'), need.pieces(12), need.hue('clear', 40), need.some('red')] },
  { id: 'pond', name: 'The still pond', who: 'A swimming club', brief: 'Cool water for the changing-room corridor. Make it move.', shape: 'wide', asks: [need.shape('wide'), need.hue('blue', 45), need.tex('water'), need.kinds(3)] },
  { id: 'budget', name: 'School hall', who: 'A primary school', brief: 'The children picked bright colours. The bursar picked the budget.', shape: 'arch', asks: [need.pieces(15), need.cost(45), need.some('red'), need.some('blue'), need.some('green')] },
  { id: 'chapel', name: 'Side chapel', who: 'A country church', brief: 'A pointed window in the old manner. Deep reds and blues, held in lead.', shape: 'gothic', asks: [need.shape('gothic'), need.came('lead'), need.sym(), need.hue('red', 20), need.hue('blue', 20)] },
  { id: 'florist', name: 'Shopfront flower', who: 'A florist', brief: 'One bloom, any kind, with plenty of leaf around it.', shape: 'oval', asks: [need.pieces(18), need.hue('green', 30), need.some('purple'), need.came('foil')] },
  { id: 'minimal', name: 'Less is more', who: 'An architect', brief: 'Very few pieces. Every one has to earn its place. Bevels, please.', shape: 'hex', asks: [need.most(9), need.tex('bevel'), need.hue('clear', 50)] },
  { id: 'dusk', name: 'Last light', who: 'A night nurse', brief: 'I sleep in the day. Give me a window that looks like evening.', shape: 'round', asks: [need.hue('purple', 35), need.some('gold'), need.tex('iridescent'), need.pieces(16)] },
  { id: 'library', name: 'Library rose', who: 'A town library', brief: 'A proper rose window over the reading room, the kind people stop under.', shape: 'round', asks: [need.shape('round'), need.sym(), need.pieces(60), need.kinds(4)] },
  { id: 'master', name: 'Masterpiece', who: 'The glaziers’ guild', brief: 'Show us everything you know.', shape: 'gothic', asks: [need.pieces(80), need.kinds(8), need.some('red'), need.some('gold'), need.some('green'), need.some('blue'), need.some('purple')] }
];
const RANKS = [[0, 'Apprentice'], [4, 'Cutter'], [9, 'Journeyman'], [16, 'Glazier'], [23, 'Senior glazier'], [30, 'Master glazier']];
