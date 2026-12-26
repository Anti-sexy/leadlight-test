/* Where the newer windows hang, now that there are newer places for them. Read after every room and view is known. */
Object.assign(MOVES, {
  s_whitetree: ['open', 'crag', 21.5], g_mirror: ['open', 'palms', 19.3], g_postcards: ['gallery', 'palms', 18.8], g_broom: ['attic', 'rails', 7.4],
});
delete MOVES.g_powerup;   // stays out in the storm

/* Earlier windows given newer homes, from the art director's before-and-after trials */
for (const k of ['geode']) delete MOVES[k];   // redrawn windows whose own new pairing must win over an older move
Object.assign(MOVES, {
  dragoneye: ['dragonhall', 'crag', 21],   // the eye now belongs to the dragon wrapped round it
  bonfire: ['dragonhall', 'crag', 22],   // was nearly black in the chapel; reads and burns here
  natural: ['dragonhall', 'storm', 20],   // the die and the dragon
  neon: ['arcade', 'palms', 21],   // carpet, bulb wall, neon signs
  onemorego: ['arcade', 'city', 20.4],   // he is standing in it
  coin: ['arcade', 'city', 21],   // its own creatures on the wall
  blocks: ['arcade', 'palms', 20.4],   // one telly plays the window itself
  quilt: ['fort', 'garden', 23],   // patchwork frame round a patchwork hill
  snail: ['fort', 'cul', 20.6],   // was lost in the dark greenhouse
  hibernate: ['fort', 'winter', 22],   // asleep in a blanket den
  loops: ['open', 'palms', 19.4],   // a pier ride over a palm beach at sunset
  bigwheel: ['open', 'palms', 21],   // fairground by the bay, neon beneath
  foxfire: ['open', 'crag', 23],   // snow, moon and a dragon passing; the cottage was black
  spaceman: ['open', 'moon', 12],   // Earth over his shoulder, footprints below
  umbrella: ['open', 'rails', 21],   // stars on strings under a real starry sea; the attic planks fought it
  boat: ['open', 'rails', 16],   // a sunny boat out on calm water, not in a dark chapel
  gem: ['dragonhall', 'cosmos', 3],   // treasure on the hoard
  whale: ['open', 'rails', 22],   // the grotto swallowed it; here it sleeps under a real moon and stars
  phoenix: ['dragonhall', 'desert', 19.9],   // fire bird, firelight, gold; the votives turned the cathedral pink
  geode: ['glassworks', 'falls', 17],   // its new hour is ignored without this: an older MOVES line in rooms2.js still sends it to 2
});

/* The newer lights, in the rooms they suit: [kind, how many] */
const MORE_LAMPS = {
  open: [['balloon', 4], ['brazier', 4], ['neon', 3], ['telly', 3], ['ducks', 4]], cathedral: [['brazier', 4], ['eggs', 4]], chapel: [['brazier', 4], ['eggs', 4]], clockwork: [['brazier', 4]], grotto: [['eggs', 4]],
  gallery: [['neon', 3], ['telly', 3], ['lavalamp', 4], ['crowd', 5], ['phones', 5]], attic: [['telly', 3], ['lavalamp', 4], ['torch', 3]], cottage: [['lavalamp', 4], ['telly', 3]], theatre: [['neon', 3], ['crowd', 5], ['phones', 5]], glassworks: [['neon', 3], ['lavalamp', 5]],
  bath: [['ducks', 4]], deck: [['telly', 3]], arcade: [['crowd', 5], ['phones', 5]],
};
for (const r in MORE_LAMPS) if (ROOM_ART[r]) for (const l of MORE_LAMPS[r]) if (LAMP_ART[l[0]] && !ROOM_ART[r].lamps.some(x => x[0] === l[0])) ROOM_ART[r].lamps.push(r === 'open' ? [l[0], l[1], { sky: true }] : l);

/* Out in the open air a light has to suit what it is standing in */
const OPEN_LIGHTS = {
  sea: ['lantern', 'ducks', 'balloon'], rails: ['lantern', 'ducks', 'balloon'], storm: ['lantern', 'brazier'], falls: ['lantern', 'ducks', 'fireflies', 'balloon'], reef: ['lantern', 'crystal'],
  crag: ['brazier', 'lantern'], winter: ['brazier', 'lantern'], desert: ['brazier', 'lantern', 'balloon'], palms: ['neon', 'balloon', 'lantern', 'telly'], city: ['neon', 'telly', 'lantern', 'balloon'],
  cul: ['lantern', 'fireflies', 'telly', 'balloon'], garden: ['lantern', 'fireflies', 'balloon'], autumn: ['lantern', 'fireflies', 'brazier'], blossom: ['lantern', 'balloon', 'fireflies'],
  moon: ['world', 'crystal'], cosmos: ['world', 'crystal', 'lantern', 'balloon'],
};

/* A few windows ask for a light of their own, wherever they hang */
const LIGHT_FOR = { encore: 'crowd', greatwave: 'bulb', g_bus: 'bulb', reflection: 'moon', m_dress: 'milkshake', m_ducks: 'ducks', m_worth: 'ducks', g_powerup: 'brazier', bonfire: 'brazier', s_throne: 'eggs', dragoneye: 'eggs', m_lava: 'lavalamp', blocks: 'telly', s_cow: 'telly', g_handheld: 'telly' };

/* Lights that only make sense after dark: by day a window gets one of its room's others. Judged by the window's own hour, so a light never swaps mid-evening */
const NIGHT_LIGHTS = ['neon', 'crowd'];

/* From the art director's photographs of every window in its own room: six went too dark at their hour, and one had been hung in the wrong room */
Object.assign(MOVES, {
  swirl: ['cottage', 'garden', 20], jellyfish: ['grotto', 'reef', 15], onecandle: ['chapel', 'winter', 17.5],
  curtain: ['ballroom', 'storm', 19], hallway: ['ballroom', 'storm', 18.5], lamp: ['cottage', 'winter', 21],
});
delete MOVES.lattice;   // a leaded window breaking into birds does not belong over neon: back to its chapel
