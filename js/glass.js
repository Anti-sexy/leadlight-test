/* Glass catalogue. A sheet is a texture (how the surface bends and scatters light) in a colour (what it lets through). */
const COLOURS = [
  ['Ruby', '#c4122e'], ['Garnet', '#7d0f22'], ['Cranberry', '#d8336b'], ['Rose', '#ee7f9d'], ['Blush', '#f8c3c0'], ['Coral', '#ff6f52'],
  ['Tangerine', '#ff8420'], ['Amber', '#f2a216'], ['Honey', '#d9861c'], ['Lemon', '#ffdc3d'], ['Champagne', '#f7e3b0'], ['Umber', '#8a4a1c'],
  ['Lime', '#b4d334'], ['Spring', '#6fbf44'], ['Emerald', '#0f8f4e'], ['Bottle', '#0d5237'], ['Sage', '#9dbf98'], ['Sea', '#3fb79a'],
  ['Teal', '#0b8088'], ['Aqua', '#6fd3d8'], ['Sky', '#8cc9f0'], ['Cerulean', '#2590d6'], ['Cobalt', '#1546b8'], ['Midnight', '#141f66'],
  ['Periwinkle', '#7f8fe6'], ['Lavender', '#c0a8ea'], ['Violet', '#6b2fb3'], ['Amethyst', '#9b3fa8'], ['Plum', '#571a4f'], ['Smoke', '#7c8087'],
  ['Milk', '#f3efe6'], ['Clear', '#eaf5f0']
];
const HEX = Object.fromEntries(COLOURS.map(([n, h]) => [n.toLowerCase(), h]));

/* w wave, h hammer, r ripple, g grain, s seeds, k streak, o milkiness, i iridescence, b bevel; price per square foot */
const TEXTURES = {
  cathedral:  { name: 'Cathedral',   w: .30, price: 9,  note: 'Smooth, clear and bright' },
  antique:    { name: 'Antique',     w: .85, s: .35, k: .12, price: 24, note: 'Mouth-blown, gently uneven' },
  hammered:   { name: 'Hammered',    w: .15, h: 1, price: 11, note: 'Rolled over small dimples' },
  ripple:     { name: 'Ripple',      w: .1, r: 1.05, price: 14, note: 'Tight waves along the grain' },
  water:      { name: 'Waterglass',  w: 1.9, price: 15, note: 'Broad rolling swells' },
  granite:    { name: 'Granite',     w: .2, g: 1, price: 10, note: 'Fine pebbled surface' },
  seedy:      { name: 'Seedy',       w: .4, s: 1, price: 13, note: 'Full of trapped bubbles' },
  streaky:    { name: 'Streaky',     w: .5, k: 1, two: 'hue', price: 19, note: 'Two colours swirled together' },
  wispy:      { name: 'Wispy',       w: .4, k: .8, o: .42, two: 'white', price: 17, note: 'Drifts of white cloud' },
  opal:       { name: 'Opalescent',  w: .3, k: .4, o: .88, two: 'white', price: 18, note: 'Milky, glows all over' },
  iridescent: { name: 'Iridescent',  w: .7, i: 1, price: 28, note: 'Oil-on-water rainbow skin' },
  bevel:      { name: 'Bevelled',    w: .06, b: 1, price: 32, note: 'Cut edges that split light' }
};

const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const rgbHex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const lin = c => c.map(v => v ** 2.2);
function hsl(hex) {
  const [r, g, b] = hexRgb(hex), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2;
  const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
}
function fromHsl(h, s, l) {
  h = ((h % 360) + 360) % 360; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return rgbHex([f(0), f(8), f(4)]);
}
function secondColour(g) {
  const two = (TEXTURES[g.t] || {}).two;
  if (two === 'white') return '#f7f3ea';
  const [h, s, l] = hsl(g.c);
  if (two === 'hue') return fromHsl(h + (h > 40 && h < 200 ? 42 : -38), Math.min(1, s * 1.05), Math.min(.8, l + .2));
  return fromHsl(h, s, l * .82);
}
function family(hex) {
  const [h, s, l] = hsl(hex);
  if (s < .22 || l > .9) return 'clear';
  return h < 18 || h >= 330 ? 'red' : h < 68 ? 'gold' : h < 168 ? 'green' : h < 246 ? 'blue' : 'purple';
}
const colourName = hex => (COLOURS.find(c => c[1] === hex) || ['Custom'])[0];
/* 'ruby.hammered' -> a sheet of glass */
const sheet = (s, a = 0) => { const [c, t = 'cathedral'] = s.split('.'); return { t, c: HEX[c] || c, a, k: 0 }; };
