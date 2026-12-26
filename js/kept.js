/* Originals the person chose over a redraw, with one real fault fixed and nothing else changed. */
{
const { P, po, el, at, star, reg, arc, wedge, ring, bar, move, mirror, spin, F, K, two, cut2, rays, bands, ang, dist, lv } = Art, seq = n => Array.from({ length: n }, (_, i) => i), INK = '#1a1622.antique';
addDesigns({
  /* the diver was lost against the dark water behind him on a phone: that one pane is a shade lighter */
  leviathan: { name: 'It was already looking', shape: 'tall', kind: 'nod', at: ['bath', 'reef', 1.5], bg: q => q.y < 22 ? 'teal.water' : q.y < 48 ? '#2468d2.water' : 'midnight.water',
    items: () => { const sk = P('M68 6 C40 14 22 34 16 58 C12 76 14 90 18 102 L68 102 Z'); return [K(P('M-2 22 Q20 26 50 20')), K(P('M-2 48 Q12 52 30 47')), K(P('M-2 78 Q8 81 20 78')), F(sk, q => q.x > 52 && q.y < 30 ? '#0f1330.antique' : pick(['#0f1330.antique', '#141a3c.antique'], q.y / 26)), K(P('M8 70 Q24 74 30 88 L32 104'), sk), K(P('M20 40 Q34 38 48 22 L70 20'), sk), F(P('M22 62 C32 40 54 34 72 40 L72 86 C52 92 34 84 22 62 Z'), '#0b0e24.antique'), F(P('M28 62 C36 47 54 42 72 46 L72 80 C54 84 38 78 28 62 Z'), q => q.x < 40 ? 'honey.streaky' : 'amber.streaky'), F(el(58, 63, 14.6), q => pick(['tangerine.streaky', 'amber.opal'], ang(q, 58, 63) / 45)), rays(58, 63, 8, 0, 14.6, 10), F(P('M58 46 Q63.6 63 58 80 Q52.4 63 58 46 Z'), INK), F(po(12, 36, 26, 56, 32, 48), 'champagne.wispy'), F(P('M6 32 C5 28 9 26 12 28 L14 33 L10 40 L8 47 L5.4 46.4 L6.6 40 L3 46 L.8 44.6 Z'), INK), F(el(11.4, 26, 3), INK), F(el(13.4, 35.4, 1.9), 'lemon.opal'), F(el(9, 14, 1.9), 'aqua.opal'), F(el(13, 6, 1.5), 'aqua.opal')]; } },
});
}
/* Originals the person chose, with one fault put right in each and nothing else changed */
{
const { P, po, el, at, star, reg, arc, wedge, ring, bar, move, mirror, spin, F, K, two, cut2, rays, bands, ang, dist, lv } = Art, INK = '#1a1622.antique';
const rib = (pts, w0, w1 = w0, wm = (w0 + w1) / 2) => { const c = P(`M${pts[0]} ${pts[1]} R${pts.slice(2).join(' ')}`), n = c.length / 2, l = [], r = []; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = c[b * 2] - c[a * 2], dy = c[b * 2 + 1] - c[a * 2 + 1], m = Math.hypot(dx, dy) || 1, t = i / (n - 1), w = ((1 - t) * (1 - t) * w0 + 2 * t * (1 - t) * (2 * wm - (w0 + w1) / 2) + t * t * w1) / 2; l.push(c[i * 2] - dy / m * w, c[i * 2 + 1] + dx / m * w); r.unshift(c[i * 2] + dy / m * w, c[i * 2 + 1] - dx / m * w); } return po(...l, ...r); };
addDesigns({
  laser: { name: 'Nobody breathe', shape: 'wide', kind: 'nod', at: ['gallery', 'city', 2], bg: q => q.x < 60 ? '#12152e.antique' : q.x < 108 ? '#1f3c8a.antique' : '#171233.antique',
    items: () => [K([58, -2, 50, 102]), K([112, -2, 124, 102]), F(po(76, -2, 96, -2, 108, 88, 66, 88), 'violet.antique'), [[-2, 34, 147, 60], [-2, 92, 147, 30], [20, -2, 50, 102], [146, 6, 104, 102]].map(l => F(bar(...l, 3.4), 'ruby.opal')), F(po(78, 78, 95, 78, 97, 102, 76, 102), 'smoke.antique'), F(po(76, 74.6, 97, 74.6, 97, 79, 76, 79), 'milk.opal'), F(po(80.6, 65.4, 84, 61.6, 90, 61.6, 93, 65.4, 86.8, 74.6), q => q.x < 87 ? 'aqua.bevel' : 'clear.bevel'), K([86.8, 61, 86.8, 75], po(80.6, 65.4, 84, 61.6, 90, 61.6, 93, 65.4, 86.8, 74.6)), F(bar(84, -2, 84, 28, 1.5), INK), F(P('M60 25 C68 23 78 24 90 26 C95 27 98 30 98 34 C94 35 88 34 84 33 C76 33 68 31 61 30 Z'), INK), F(po(62, 24.6, 52, 18, 50, 20.4, 60, 30), INK), F(el(101, 36, 4.2), INK), F(rib([90, 31, 94, 42, 89, 53], 3.2, 2.4), INK), F(rib([88, 31, 85, 42, 85.6, 53], 3.2, 2.4), INK)] }
});
Object.assign(SETS, {
  drop: { at: ['bath', 'storm', 21.5], mood: 'night', lamps: .2, motif: '7--5------4-----5--4------2-----' }
});
}
