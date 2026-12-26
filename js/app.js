{
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion: reduce)'), ov = $('ov'), ink = ov.getContext('2d'), space = $('space');
const STAGES = [['draw', 'Draw'], ['glass', 'Glass'], ['cut', 'Cut'], ['solder', 'Solder'], ['light', 'Light']];
const S = { stage: 'home', work: null, g: null, tool: 'pen', sym: 'none', grid: false, twin: true, pickUp: false, sheet: { t: 'antique', c: '#1546b8', a: 0 }, undo: [], redo: [], view: { s: 400, x: 0, y: 0 }, loose: [], bench: null, zoom: 1, off: [0, 0], ins: null, hour: 10, vel: 0, run: false, can: [], canKey: '', tapped: null, pokes: [], motes: [], moteKey: '', night: { mins: 0, left: 0, every: 12, dim: .45, next: 0, on: false, sun: true, lamps: true, music: true, fade: true, clock: true, wake: '', moods: ['night', 'tender', 'sacred', 'wonder', 'deep', 'cosmic', 'nostalgic'], shuffle: true, ears: 'all', mins: 30 }, pref: { haze: .3, detail: 'auto', buzz: true, every: 18, h24: false, v: 3 }, came: -99, calmT: 0, lastTouch: -99, tugs: [], tones: [], mus: [0, 0, 0, 0], queue: [], panes: {}, deck: [], intro: 0, dial: 0, flash: 0, seed: .3, bolt: 5, pul: [], fx: [], hand: null, tab: 'room', bare: false, show: null, time: 20, dirty: true, stats: null, touched: false };
const A = () => aspect(S.work.shape);
let hintT = 0;
const hint = (t, ms = 0) => { $('hint').textContent = t; clearTimeout(hintT); if (ms) hintT = setTimeout(() => $('hint').textContent = tip(), ms); };

/* ================= saving: this device at once, the account when it is reachable ================= */
const Store = {
  works: {}, stars: {}, col: null, state: 'device', timer: 0, queue: new Map(), busy: false,
  readLocal() { try { const d = JSON.parse(localStorage.getItem('leadlight')) || {}; this.works = d.works || {}; this.stars = d.stars || {}; Sound.muted = !!d.muted; Sound.musicOn = !d.quiet; Object.assign(S.pref, d.pref || {}); if (!d.pref || (d.pref.v || 0) < 2) { S.pref.v = 2; if (S.pref.every === 30) S.pref.every = 18; } if (S.pref.v < 3) { S.pref.v = 3; S.pref.detail = { high: 'quality', low: 'performance' }[S.pref.detail] || 'auto'; } Object.assign(Sound.vol, d.vol || {}); const N = d.night || {}; for (const k of ['every', 'dim', 'sun', 'lamps', 'music', 'fade', 'clock', 'wake', 'ears', 'mins', 'shuffle']) if (k in N) S.night[k] = N[k]; if (Array.isArray(N.moods)) { const m = N.moods.filter(k => SCORE[k]); if (m.length) S.night.moods = m; } Render.haze = S.pref.haze; } catch (e) {} },
  writeLocal() { try { localStorage.setItem('leadlight', JSON.stringify({ works: this.works, stars: this.stars, muted: Sound.muted, quiet: !Sound.musicOn, pref: S.pref, vol: Sound.vol, night: S.night })); } catch (e) {} },
  put(w) { this.works[w.id] = JSON.parse(JSON.stringify(w)); this.writeLocal(); this.push(w.id, { json: JSON.stringify(w), at: w.at }); },
  drop(id) { delete this.works[id]; this.writeLocal(); this.push(id, null); },
  star(job, n) { this.stars[job] = Math.max(this.stars[job] || 0, n); this.writeLocal(); this.push('progress', { json: JSON.stringify(this.stars), at: Date.now() }); },
  push(id, doc) { this.queue.set(id, doc); clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 1500); },
  async flush() {
    if (!this.col || this.busy) return; this.busy = true;
    for (const [id, doc] of [...this.queue]) { this.queue.delete(id); try { const d = this.col.doc(id); await (doc ? d.set(doc) : d.delete()); this.state = 'account'; } catch (e) { this.state = 'device'; if (!this.queue.has(id)) this.queue.set(id, doc); break; } }
    this.busy = false; if (this.queue.size && this.state === 'account') this.flush();
  },
  async connect() {
    try {
      if (!window.claude || !claude.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
      const id = await user.id(); if (!id) return; this.col = db.collection('data/users/' + id); const snap = await this.col.get();
      const seen = new Set();
      for (const d of snap.docs) { const v = d.data(); seen.add(d.id); try { const j = JSON.parse(v.json); if (d.id === 'progress') { for (const k in j) this.stars[k] = Math.max(this.stars[k] || 0, +j[k] || 0); } else if (valid(j) && (!this.works[d.id] || this.works[d.id].at < v.at) && !(this.queue.has(d.id) && !this.queue.get(d.id))) this.works[d.id] = j; } catch (e) {} }
      if (!(snap.metadata && snap.metadata.fromCache)) for (const k in this.works) if (!seen.has(k) || this.works[k].at > (snap.docs.find(d => d.id === k).data().at || 0)) this.push(k, { json: JSON.stringify(this.works[k]), at: this.works[k].at });
      this.state = 'account'; this.writeLocal(); this.flush(); frontCounts();
    } catch (e) { this.state = 'device'; }
  }
};
const valid = w => w && SHAPES[w.shape] && Array.isArray(w.lines) && Array.isArray(w.glass) && w.lines.every(l => Array.isArray(l.p) && l.p.every(Number.isFinite) && (l.s in SYMMETRY));
let saveT = 0;
function touch() { S.touched = true; S.work.at = Date.now(); clearTimeout(saveT); saveT = setTimeout(saveNow, 700); }
function saveNow() { clearTimeout(saveT); if (S.touched && S.work && (S.work.lines.length || S.work.glass.length)) { Store.put(S.work); S.touched = false; } }

/* ================= from lines to pieces ================= */
function rebuild(carry) {
  const w = S.work, old = carry ? S.g : null, g = S.g = partition(w);
  for (const a of w.glass) { const id = pieceAt(g, a.x, a.y); if (id) g.pieces[id].glass = { ...a }; }
  for (let i = 1; i < g.pieces.length; i++) {
    const p = g.pieces[i];
    if (!p.glass && old) { const o = old.pieces[pieceAt(old, p.x, p.y)]; if (o && o.glass) p.glass = { ...o.glass, q: 0 }; }
    if (p.glass && p.glass.ar && Math.abs(p.glass.ar - p.area) > p.area * .05) p.glass.q = 0;
  }
  for (const j of g.joints) { const s = w.solder.find(s => Math.hypot(s.x - j.x, s.y - j.y) < .012); if (s) j.q = s.q; }
  Render.setGeometry(g, w.shape); S.loose = looseEnds(w, g.lines); keep(); refresh();
}
function keep() {                          // write piece and joint state back into the saved window
  const w = S.work, r = v => +v.toFixed(4);
  w.glass = S.g.pieces.filter(p => p && p.glass).sort((a, b) => a.area - b.area).map(p => ({ x: r(p.x), y: r(p.y), t: p.glass.t, c: p.glass.c, a: r(p.glass.a || 0), k: r(p.glass.k || 0), q: r(p.glass.q || 0), ar: +p.area.toFixed(6) }));
  w.solder = S.g.joints.filter(j => j.q).map(j => ({ x: r(j.x), y: r(j.y), q: r(j.q) }));
}
function refresh() {                       // piece looks, joints and counts for the current step
  const st = S.stage, g = S.g;
  for (let i = 1; i < g.pieces.length; i++) { const p = g.pieces[i]; Render.putGlass(i, p.glass, { dim: st === 'cut' && !(p.glass && p.glass.q) }); }
  Render.flushGlass(); S.panes = {}; const a = A(), notes = []; for (const p of g.pieces) if (p && p.glass) { const [h, sat, l] = hsl(p.glass.c), i = Math.round(((h + 20) % 360) / 360 * 9) + (p.area > .018 ? -5 : p.area < .0035 ? 5 : 0) + (sat < .22 ? (l > .5 ? 4 : -3) : 0); notes.push(S.panes[p.id] = { id: p.id, x: p.x, y: p.y, note: clamp(i, -5, 14), pan: clamp((p.x / a - .5) * 1.5, -.8, .8), tex: p.glass.t, area: p.area }); }
  S.motePal = [...new Set(Object.values(S.panes).sort((x, y) => y.area - x.area).map(q => g.pieces[q.id].glass.c))].slice(0, 6); { const p = S.motePal.length ? S.motePal : ['#ffd9a0']; for (let i = 0; i < 6; i++) Render.pal.set(lin(hexRgb(p[i % p.length])).map(v => Math.sqrt(Math.max(.02, v))), i * 3); } Sound.tune.panes = notes.sort((x, y) => y.area - x.area).slice(0, 36).sort((x, y) => x.x - y.x); joints(); S.stats = stats(); S.dirty = true; if (inRoom()) company();
}
function metalSpec() {
  const w = S.work, foil = w.came === 'foil', lw = foil ? .0024 + .0042 * w.width : .0036 + .0062 * w.width;
  const done = S.stage !== 'solder' && S.stage !== 'cut' || (S.g.joints.length && S.g.joints.every(j => j.q)), M = { bright: [.52, .54, .57], antique: [.20, .205, .215], black: [.035, .034, .04], copper: [.58, .235, .11] };
  return { lw, bw: lw * (foil ? 1.7 : 1.9), foil: foil && done, metal: done ? M[w.patina] : foil ? M.copper : [.27, .28, .30], shine: w.patina === 'black' ? .8 : 1.1, bare: done ? 1 : 0 };
}
function joints() {
  const m = metalSpec(), full = m.lw * (S.work.came === 'foil' ? 1.35 : 1.75), show = S.stage === 'cut' ? 0 : S.stage === 'solder' ? 1 : 2;
  for (const j of S.g.joints) j.r = show === 2 ? full : show ? full * (j.q ? 1 : (j.heat || 0) * .9) : 0;
  Render.setJoints(S.g.joints); S.dirty = true;
}
function stats() {
  const ps = S.g.pieces.slice(1), s = { n: ps.length, glazed: 0, cut: 0, hue: {}, tex: new Set(), cost: 0 }; let area = 0, q = 0;
  for (const p of ps) { area += p.area; if (!p.glass) continue; s.glazed++; const f = family(p.glass.c); s.hue[f] = (s.hue[f] || 0) + p.area; s.tex.add(p.glass.t); s.cost += p.area * 4 * TEXTURES[p.glass.t].price; if (p.glass.q) { s.cut++; q += p.glass.q; } }
  for (const k in s.hue) s.hue[k] /= area || 1;
  const js = S.g.joints; s.joints = js.length; s.soldered = js.filter(j => j.q).length; s.full = s.n > 0 && s.glazed === s.n;
  s.done = s.full && s.cut === s.n && s.soldered === s.joints; s.craft = (q / (s.n || 1) + (js.length ? js.reduce((a, j) => a + j.q, 0) / js.length : 1)) / 2; return s;
}

/* ================= history ================= */
const snap = () => { const { lines, glass, solder, came, width, patina } = S.work; return JSON.stringify({ lines, glass, solder, came, width, patina }); };
let marks = 0, marksAtTouch = 0;
function mark() { marks++; S.undo.push(snap()); if (S.undo.length > 60) S.undo.shift(); S.redo.length = 0; touch(); buttons(); }
function step(from, to) { if (!from.length || S.bench) return; to.push(snap()); Object.assign(S.work, JSON.parse(from.pop())); S.pending = null; rebuild(false); touch(); dock(); buttons(); }
const buttons = () => { $('undo').disabled = !S.undo.length; $('redo').disabled = !S.redo.length; };

/* ================= view ================= */
const box = () => ({ w: space.clientWidth, h: space.clientHeight });
function fit() { const { w, h } = box(), a = A(), m = S.stage === 'draw' ? 24 : 10, s = Math.min((w - m * 2) / a, (h - m * 2 - 34) / 1); S.view = { s, x: (w - a * s) / 2, y: (h - s - 32) / 2 }; S.zoom = 1; S.off = [0, 0]; S.dirty = true; }
const toPanel = (x, y) => [(x - S.view.x) / S.view.s, (y - S.view.y) / S.view.s], toScreen = (x, y) => [x * S.view.s + S.view.x, y * S.view.s + S.view.y];

const inRoom = () => S.stage === 'home' || S.stage === 'light' || S.stage === 'night';
function skyAt(hour) {
  const v = S.work.outside, s = skyFor(hour ?? (inRoom() ? S.hour : 10.4), S.work.season || 0, v, S.time, S.flash); s.flash = S.flash; s.seed = S.seed; return s;
}
function sizeCanvas(dpr) { const { w, h } = box(); if (!w || !h) return false; Render.size(Math.max(2, Math.round(w * dpr)), Math.max(2, Math.round(h * dpr))); const d = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * d), H = Math.round(h * d); if (ov.width !== W || ov.height !== H) { ov.width = W; ov.height = H; } ink.setTransform(d, 0, 0, d, 0, 0); ink.clearRect(0, 0, w, h); Render.dpr = dpr; return true; }

/* The camera looks square at the wall and slides its lens, so the window stays true and its panes can be touched.
   ins: how much of each edge the controls cover, in pixels. */
function roomFrame(w, h, ins, zoom, off, sway) {
  const a = A(), room = S.work.room, open = room === 'open', P = Math.min(2.4, 2.9 / a), sill = open ? 1 : .46, cy = sill + P / 2, W = w - ins.l - ins.r, H = h - ins.t - ins.b;
  // a larger screen steps back and shows more of the room instead of only enlarging the window
  const big = clamp((Math.min(w, h) - 480) / 300, 0, 1), broad = W > H * 1.1, mixf = (a, b) => a + (b - a) * big;
  let k0 = Math.min(W * (open ? mixf(.84, broad ? .62 : .76) : mixf(.91, broad ? .58 : .84)) / (a * P), H * (open ? mixf(.76, .68) : broad ? mixf(.70, .60) : mixf(.80, .60)) / P), D = clamp(1.7 * h / (2 * k0), 3.4, 8), py = ins.t + H * (open ? .45 : broad ? .43 : mixf(.46, .44)) + off[1];
  // the lamps stand on the floor in front of the wall, so keep a strip of floor in view above whatever covers the bottom
  if (!open && zoom <= 1.02) for (let i = 0; i < 14; i++) { const feet = py + (cy - 1.5) * k0 + 1.5 * k0 * D / (D - .95); if (feet < h - ins.b - 10) break; if (py - P * k0 / 2 > ins.t + 14) py -= 6; else k0 *= .965; }
  const k = k0 * zoom, px = ins.l + W / 2 + off[0];
  const fx = 2 * k * D / w, fy = 2 * k * D / h, cam = [sway[0], 1.5 + sway[1], D], shift = [-cam[0] / D - (px / w * 2 - 1) / fx, (cy - cam[1]) / D - (1 - 2 * py / h) / fy];
  const m = metalSpec(), half = Math.max(a, 1) * P / 2 / D, mapZoom = open ? .74 / (Math.max(w, h) / 2 / k0 / D) : .54 / half;
  return { view: { s: k * P, x: px - a * k * P / 2, y: py - k * P / 2 }, o: { ...m, cam, shift, focal: [fx, fy], pan: [0, cy + P / 2, P, m.bw], room, view: S.work.outside, map: [0, (cy - 1.5) / D, mapZoom, .16] } };
}
function insets(w, h) {
  if (S.stage === 'night') { const wide = w > h * 1.15; return wide ? { l: 0, t: 0, r: w * (S.night.on ? .26 : .40), b: 0 } : { l: 0, t: 0, r: 0, b: h * (S.night.on ? .19 : .44) }; }
  if (S.stage === 'home') { const f = $('frontUi').getBoundingClientRect(), b = space.getBoundingClientRect(); return w > h * 1.15 ? { l: 0, t: 0, r: 0, b: 0, tag: $('take').getBoundingClientRect().right - f.left } : { l: 0, t: 6, r: 0, b: Math.max(0, b.bottom - f.top - 8) }; }
  if (S.bare) return { l: 0, t: 0, r: 0, b: 0 }; const wide = $('dock').offsetWidth < w - 40; return wide ? { l: 0, t: 54, r: $('dock').offsetWidth, b: 0 } : { l: 0, t: 50, r: 0, b: $('dock').offsetHeight + $('stages').offsetHeight };
}
/* how finely to draw. Automatic goes by the device: a phone, a tablet and a computer each get what they can carry, and it eases off if frames run late */
/* ================= pace: keeps the picture smooth on whatever is running it =================
   Each step down gives up a little sharpness or a little finery; the last ones halve the pictures a second, which a slow scene hardly shows.
   A device with room to spare is tried once at a sharper picture, and keeps it if it holds. What a device settles on is remembered.
   [sharpness, left out (1: lamp glow and sunbeams on alternate frames, softer floor light. 2: also no lamps mirrored in the floor), frames per picture] */
const PACE = [[1, 0, 1], [.85, 0, 1], [.72, 0, 1], [.72, 1, 1], [.61, 1, 1], [.52, 1, 1], [.52, 2, 1], [.52, 2, 2], [.44, 2, 2]], BOOST = { phone: [3, 2.8e6], tablet: [2.5, 5e6], desk: [2.5, 8e6] };
const Pace = {
  lv: 0, rate: 1, avg: 17, last: 0, drops: 0, upAt: 0, drew: 0, boost: 0, want: false, shown: 0, count: 0, fps: 0, gpu: '', base: 16.7, probing: false, probed: 0, gaps: [], seen: 0,
  start() { try { const gl = Render.gl, x = gl.getExtension('WEBGL_debug_renderer_info'); this.gpu = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) {} const k = S.pref.pace; if (k && k.d === this.who()) { this.lv = clamp(k.lv | 0, 0, PACE.length - 1); this.boost = k.b | 0; } else { this.lv = this.guess(); this.boost = 0; } this.apply(); },
  who() { return [device(), screen.width, screen.height].join(); },
  /* a first guess for a device never seen before, from the little a browser will say about it. The measuring below soon corrects it either way */
  guess() { const mem = navigator.deviceMemory || 0, cores = navigator.hardwareConcurrency || 0, touch = matchMedia('(pointer: coarse)').matches; let lv = 0; if (/Mali-(4|T[678])|Adreno \(TM\) [345]\d\d\b|PowerVR (SGX|Rogue G6)|VideoCore|HD Graphics [2345]\d{3}\b/i.test(this.gpu)) lv = 3; if (mem && mem <= 2 || touch && cores && cores <= 4) lv = Math.max(lv, 2); if (mem && mem <= 1) lv = 4; return lv; },
  auto() { return S.pref.detail === 'auto' && !window.STEADY; },   // STEADY: set by the test tools, which need the same picture every time
  apply() { const [q, lite, rate] = this.auto() ? PACE[this.lv] : [1, S.pref.detail === 'performance' ? 1 : 0, 1]; Render.q = q; Render.lite = lite; this.rate = rate; S.dirty = true; },
  keep() { S.pref.pace = { d: this.who(), lv: this.lv, b: this.boost }; Store.writeLocal(); },
  /* how long the last picture really took: the wait from the frame it was drawn in to the next one the screen offered */
  tick(now) {
    if (this.probing) { if (this.seen) this.gaps.push(now - this.seen); this.seen = now; this.drew = 0; if (this.gaps.length < 4) return true; this.base = clamp(Math.min(...this.gaps.slice(1)), 4, 60); this.probing = false; this.probed = now; }   // a few frames with nothing drawn show how often this screen offers a frame at all
    if (this.drew) { const c = now - this.drew; this.drew = 0; if (c > 0 && c < 260 && !document.hidden) this.avg += (c - this.avg) * .06; } if (now - this.shown > 1000) { this.fps = Math.round(this.count * 1000 / (now - this.shown)); this.count = 0; this.shown = now; const e = document.getElementById('pace'); if (e) e.textContent = this.say(); } },
  judge(now) {
    if (!this.auto()) return; if (now - (S.sceneAt || 0) < 2600) { this.avg = Math.min(this.avg, 17); if (this.want && this.boost === 0) { this.want = false; this.boost = 1; this.last = now; this.keep(); } return; }
    const T = Math.max(this.rate > 1 ? 34 : 21, this.base * 1.3), since = now - this.last;
    if (this.avg > T + 6 && since > 2200) {
      if (!this.probed || now - this.probed > 30000) { this.probing = true; this.gaps = []; this.seen = 0; return; }     // slow: but is it us, or does this screen (or a power-saving browser) simply offer fewer frames? Look before giving anything up
      if (this.boost > 0) this.boost = -1; else if (this.lv < PACE.length - 1) { this.lv = Math.min(PACE.length - 1, this.lv + (this.avg > T * 2.2 ? 3 : this.avg > T * 1.5 ? 2 : 1)); this.drops++; this.upAt = now + Math.min(120000, 14000 * this.drops); } else return; this.last = now; this.avg = 17; this.apply(); this.keep(); }
    else if (this.avg < Math.max(18.5, this.base * 1.12) && since > 6000) { if (this.lv > 0) { if (now > this.upAt) { this.lv--; this.last = now; this.avg = 17; this.apply(); this.keep(); } } else if (!this.boost && !this.drops && since > 25000 && BOOST[device()]) this.want = true; }
  },
  say() { const [q, lite, rate] = PACE[this.lv], px = Render.F ? Render.F.w + ' × ' + Render.F.h : ''; return `${this.fps} pictures a second (screen offers ${Math.round(1000 / this.base)}), ${px}` + (this.auto() ? `, step ${this.lv} of ${PACE.length - 1}` + (this.boost > 0 ? ', extra sharp' : '') : '') + (this.gpu ? `. ${this.gpu.replace(/^ANGLE \(|\)$/g, '').slice(0, 60)}` : ''); },
};
const DEVICE = { phone: [2, 1.7e6], tablet: [2, 3.3e6], desk: [2, 5e6], quality: [3, 8e6], performance: [1.3, 9e5] };
const device = () => S.pref.detail !== 'auto' && DEVICE[S.pref.detail] ? S.pref.detail : !matchMedia('(pointer: coarse)').matches ? 'desk' : Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet';
function sharpness() { const d = device(), up = Pace.boost > 0 && Pace.auto() && BOOST[d], [top, px] = up || DEVICE[d], area = Math.max(1, space.clientWidth * space.clientHeight); Render.sharp = d === 'phone' && !up || d === 'performance' ? 1 : 2; return Math.min(Math.max(devicePixelRatio || 1, d === 'quality' ? 1.5 : 1), top, Math.sqrt(px / area)); }
function draw() {
  if (!Render.ready || Render.gl.isContextLost() || !S.g) return;
  const room = inRoom(), native = devicePixelRatio || 1, live = S.stage === 'glass'; if (!sizeCanvas(room ? sharpness() * Render.q : Math.min(native, 2) * (live ? Math.max(.6, Render.q) : 1))) return;
  const { w, h } = box(), sky = skyAt(), still = calm.matches; S.sky = sky;
  for (let i = 0; i < 8; i++) { const p = S.pul[i]; Render.pulses.set(p && Number.isFinite(p.x + p.y + p.t + +p.id) ? [p.x, p.y, S.time - p.t, p.id + (p.soft ? .4 : .02)] : [0, 0, -1, 0], i * 4); }
  const age = e => e && S.time - e.t < 2.6 ? [e.x, e.y, S.time - e.t, e.k] : [0, 0, -1, 0]; Render.tap = age(S.tapped); S.pokes = S.pokes.filter(e => S.time - e.t < 2.6).slice(0, 4); { const n = S.pokes.filter(e => S.time - e.t < 1.1).length; for (const e of S.pokes) if (e.k === undefined) e.k = n > 1 ? 1 / (.4 + .6 * n) : 1; }      // quick taps share the light rather than adding it up
    for (let i = 0; i < 4; i++) { const e = S.pokes[i]; Render.pokes.set(e ? [e.x, e.y, e.z, S.time - e.t] : [0, 0, 0, -1], i * 4); Render.pokeCol.set(e ? e.c.map(v => v * (e.k ??= 1)) : [0, 0, 0], i * 3); }
  if (room) {
    const goal = insets(w, h); if (!S.ins) S.ins = goal; else for (const k in goal) S.ins[k] += (goal[k] - S.ins[k]) * (still ? 1 : .12);
    const sway = still ? [0, 0] : [Math.sin(S.time * .10) * .22, Math.sin(S.time * .073) * .06], f = roomFrame(w, h, S.ins, S.zoom * (1 + .35 * S.intro * S.intro), S.off, sway), rest = roomFrame(w, h, S.ins, S.zoom, S.off, [0, 0]).o; f.o.rest = { cam: rest.cam, shift: rest.shift, focal: rest.focal }; f.o.busy = fingers.size > 0 || S.time - (S.wheelAt || -9) < .4; S.view = f.view; S.fr = { ...f.o, w, h }; wicks(f.o, w, h, S.ins); felt();
    Render.arrive = S.time - S.came < 30 && S.came > 0 ? S.time - S.came : 99; Render.drawRoom({ ...f.o, ...light(sky), sky, time: S.time, lamp: lampsOf()[0], side: sideOf(f.o) });
    motes(w, h); dial(w, h);
  } else {
    const d = Render.dpr, v = S.view;
    Render.drawPanel({ ...metalSpec(), sky, view: S.work.outside, time: S.time, org: [v.x * d, v.y * d], scale: v.s * d, mode: live && !S.table ? 2 : S.stage === 'draw' ? 0 : 1, ink: S.stage === 'draw', sheet: S.bench ? S.bench.id : 0, snap: S.bench ? S.bench.snap : 0 });
    overlay();
  }
  sparks();
}
const light = sky => ({ amb: [0, 1, 2].map(i => ((sky.zen[i] + sky.hor[i]) * .28 + sky.zen.concat(sky.hor).reduce((a, b) => a + b) / 6 * [.52, .44, .35][i]) * .27 + [.016, .017, .024][i] + sky.dark * ([.010, .012, .024][i] + (roomArt(S.work.room).night || 0) * [.85, .95, 1.25][i]) + S.flash * .10), expo: 1.12 + sky.dark * .55 });

/* The path of the sun and moon, shown only while you are moving them. */
function dial(w, h) {
  if (S.dial <= .01) return; const c = ink, i = S.ins, W = w - i.l - i.r, cx = i.l + W / 2, R = Math.min(W / 2 - 36, 250), H = Math.min(74, h * .14), y0 = i.t + H + 34, n = S.hour, day = n >= 6 && n < 20, f = day ? (n - 6) / 14 : ((n + 4) % 24) / 10, at = t => [cx - Math.cos(t * Math.PI) * R, y0 - Math.sin(t * Math.PI) * H];
  c.save(); c.globalAlpha = Math.min(1, S.dial); c.shadowColor = '#0d0710'; c.shadowBlur = 9;
  c.strokeStyle = '#f7eedfb0'; c.lineWidth = 2; c.beginPath(); for (let k = 0; k <= 48; k++) c.lineTo(...at(k / 48)); c.stroke(); const hrs = day ? 14 : 10; c.fillStyle = '#f7eedf'; for (let k = 0; k <= hrs; k++) { const [x, y] = at(k / hrs); c.beginPath(); c.arc(x, y, k % 7 ? 1.6 : 2.6, 0, 7); c.fill(); }
  const [x, y] = at(f), sun = S.sky.disc, warm = `rgb(255,${190 + 50 * Math.min(1, sun[2]) | 0},${90 + 120 * Math.min(1, sun[2]) | 0})`, halo = c.createRadialGradient(x, y, 2, x, y, 46); halo.addColorStop(0, day ? warm : '#cfdcff'); halo.addColorStop(1, '#0000'); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= .6; c.fillStyle = halo; c.fillRect(x - 46, y - 46, 92, 92); c.globalAlpha = Math.min(1, S.dial); c.globalCompositeOperation = 'source-over';
  if (day) { c.fillStyle = warm; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.strokeStyle = warm; c.lineWidth = 2.5; c.lineCap = 'round'; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + S.time * .3; c.beginPath(); c.moveTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15); c.lineTo(x + Math.cos(a) * (k % 2 ? 18 : 21), y + Math.sin(a) * (k % 2 ? 18 : 21)); c.stroke(); } }
  else { c.fillStyle = '#eef2ff'; c.beginPath(); c.arc(x, y, 13, -1.9, 1.24, false); c.arc(x - 6, y - 2, 11.5, .95, -1.55, true); c.fill(); }
  c.font = '400 25px Federo, serif'; const tw = c.measureText(clock(n)).width + 30; c.shadowBlur = 0; c.fillStyle = '#211720d9'; c.beginPath(); c.roundRect(cx - tw / 2, y0 - 24, tw, 38, 10); c.fill(); c.fillStyle = '#f7eedf'; c.textAlign = 'center'; c.fillText(clock(n), cx, y0 + 3); c.restore();
}

/* ================= sparks, chips and glints, in screen pixels ================= */
function burst(kind, x, y, n, colour, speed = 160) { if (calm.matches) n = Math.min(n, 3); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (.25 + Math.random()); S.fx.push({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === 'glint' ? 0 : speed * .45), t: 0, life: (kind === 'shard' ? 1.1 : kind === 'glint' ? .9 : .5) * (.6 + Math.random() * .7), c: colour, r: Math.random() * 6, w: (Math.random() - .5) * 14, s: kind === 'shard' ? 4 + Math.random() * 10 : 1.4 + Math.random() * 2.2 }); } if (S.fx.length > 260) S.fx.splice(0, S.fx.length - 260); }
function sparks() {
  const c = ink; if (!S.fx.length) return; c.save(); for (const f of S.fx) {
    if (f.t < 0) continue; const k = 1 - f.t / f.life; c.globalAlpha = Math.max(0, k); c.globalCompositeOperation = 'lighter';
    if (f.kind === 'smoke') { const u = 1 - k, R = f.s * (1 + u * 2.3), x = f.x + Math.sin(f.t * 3.4 + f.r) * 7 * u, g = c.createRadialGradient(x, f.y, 0, x, f.y, R); g.addColorStop(0, `rgba(228,222,216,${.40 * k})`); g.addColorStop(1, 'rgba(228,222,216,0)'); c.globalAlpha = Math.min(1, u * 8); c.globalCompositeOperation = 'source-over'; c.fillStyle = g; c.fillRect(x - R, f.y - R, R * 2, R * 2); continue; }
    if (f.kind === 'spark') { c.strokeStyle = f.c; c.lineWidth = f.s; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - f.vx * .035, f.y - f.vy * .035); c.stroke(); }
    else if (f.kind === 'shard') { c.globalCompositeOperation = 'source-over'; c.save(); c.translate(f.x, f.y); c.rotate(f.r); c.scale(1, .35 + .65 * Math.abs(Math.sin(f.r * 1.7))); c.fillStyle = f.c; c.beginPath(); c.moveTo(-f.s, -f.s * .4); c.lineTo(f.s * .9, -f.s * .6); c.lineTo(f.s * .1, f.s); c.fill(); c.strokeStyle = '#fffc'; c.lineWidth = 1; c.stroke(); c.restore(); }
    else { const s = f.s * 4.5 * Math.sin(Math.min(1, (1 - k) * 1.6) * Math.PI * .9 + .2); c.fillStyle = f.c; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i % 2 ? s * .16 : s; c.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r); } c.fill(); }
  } c.restore();
}
/* ================= candles: each can be lit or put out by hand, and minds itself at dusk and dawn ================= */
const frac = v => v - Math.floor(v), rnd = (a, b) => frac(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453), CRYSTAL = [[.25, .95, 1.05], [.70, .42, 1.15], [1.1, .45, .80], [.30, 1.0, .65], [.45, .62, 1.2], [1.1, .75, .35], [.85, .40, 1.05]], FLOWER = [[1.1, .50, .62], [1.15, .85, .40], [.80, .55, 1.1], [1.1, .68, .45], [.55, .85, 1.1], [1.1, .42, .75]], WORLD = [[1.1, .62, .35], [.45, .72, 1.15], [1.05, .85, .50], [.95, .42, .40], [.55, 1.0, .80], [.78, .60, 1.15]], CANDLE = [1, .47, .15];
/* a new window enters: the glass wakes pane by pane, then the lamps make their own entrance */
const enter = (panes = true) => { const c = S.time + .01; S.came = panes && !calm.matches ? c : -99; S.lampsFrom = calm.matches ? -99 : c + (panes ? .9 : .1); Render.way = [Math.random() * 4 | 0, A() * (.3 + .4 * Math.random()), .3 + .4 * Math.random()]; S.canKey = ''; if (panes) Sound.arrival(); };
const seedOf = id => { let h = 7; for (const c of id || 'x') h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
/* which of a room's light sources this window has */
/* a tall window on a phone leaves no wall above it, so nothing that hangs is hung there */
const lowHead = shape => { const { w, h } = box(); return w < h * .62 && !!SHAPES[shape] && SHAPES[shape].A <= .75; };
const lampsFor = (room, seed, shape, view, key) => { let l = roomArt(room).lamps; { const w = typeof LIGHT_FOR !== 'undefined' && LIGHT_FOR[key]; if (w && LAMP_ART[w]) return l.find(x => x[0] === w) || [w, Math.min(5, lampArt(w).n || 5), roomArt(room).open ? { sky: true } : undefined]; }   // a few windows ask for their own light
  if (roomArt(room).open && typeof OPEN_LIGHTS !== 'undefined' && OPEN_LIGHTS[view]) { const f = OPEN_LIGHTS[view].filter(k => LAMP_ART[k]).map(k => l.find(x => x[0] === k) || [k, Math.min(5, lampArt(k).n || 5), { sky: true }]); if (f.length) l = f; }   // out in the open a light has to suit what it stands in: no ducks on snow
  if (typeof NIGHT_LIGHTS !== 'undefined' && key && SETS[key]) { const h = SETS[key].at[2]; if (h > 6.5 && h < 18) { const f = l.filter(x => !NIGHT_LIGHTS.includes(x[0])); if (f.length) l = f; } }   // no neon at noon
  if (shape && lowHead(shape)) { const f = l.filter(x => !lampArt(x[0]).high); if (f.length) l = f; } return l[(seed >>> 9) % l.length]; }, lampsOf = () => lampsFor(S.work.room, S.seed0 || 0, S.work.shape, S.work.outside, S.work.set), afloat = () => !!lampArt(lampsOf()[0]).afloat;
const sideOf = o => { const s = roomArt(o.room).side; if (!s) return null; const a = SHAPES[s.shape].A; return [a * s.h / 2, s.h, o.pan[1] - o.pan[2] * .5, a * s.h + s.gap]; };
function company() {                              // glaze the windows either side, if this screen is wide enough to see them
  const s = roomArt(S.work.room).side, { w, h } = box(); if (!s || w / h < .62) { Render.setSides(null); return; } const v = S.seed0 || 0, m = metalSpec(), key = [s.shape, v & 1, S.motePal, m.metal].join(); if (Render.sideKey === key) return;
  try { Render.setSides([0, 1].map(i => ({ ...companion(s.shape + (i ^ v & 1 ? 'B' : 'A'), S.motePal), metal: m })), key); } catch (e) { console.error(e); Render.setSides(null); }
}
function wicks(o, W, H, ins) {                       // where the lamps stand, and how brightly each burns, for this frame
  const room = S.work.room, R = roomArt(room), [kind, n0, opt = {}] = lampsOf(), L = lampArt(kind), hw0 = A() * o.pan[2] / 2, D = o.cam[2], zoomed = Math.abs(S.zoom - 1) > .02;
  // how far left and right, and how near, is still inside the picture
  const edge = (X, z) => ((X / W * 2 - 1) / o.focal[0] + o.shift[0]) * (D - z) + o.cam[0], sy = (1 - 2 * (H - ins.b - 26) / H) / o.focal[1] + o.shift[1], nearest = R.open ? 9 : clamp(D - o.cam[1] / Math.max(.05, -sy), .35, 3.2); if (!zoomed || !S.reach) S.reach = { sy, x: Math.min(Math.abs(edge(ins.l + 14 + (ins.tag || 0), .6)), Math.abs(edge(W - ins.r - 14, .6))), z: nearest };
  const hw = Math.min(hw0 * (L.spread || (R.open ? 1.5 : 1.9)), Math.max(.5, S.reach.x - .06)), n = Math.round(clamp(n0 * clamp(hw / hw0, 1, 1.8), Math.min(n0, 16), 16)), key = [room, kind, n].join();
  if (S.canKey !== key) { const was = S.canKey.split(',').slice(0, 2).join() === room + ',' + kind && S.can.length ? S.can : null; S.canKey = key; S.lampsDone = was ? S.lampsDone : false; S.can = Array.from({ length: n }, (_, i) => ({ i, kind, on: null, lit: 0, man: true, auto: null, up: null, go: false, rise: Math.random() * 1.1 })); if (was) S.can.forEach((c, i) => { const q = was[i % was.length]; for (const k of ['on', 'lit', 'up', 'man', 'auto', 'go']) c[k] = q[k]; }); else S.queue = lineUp(S.can, L); }
  Render.candles.fill(0); for (const c of S.can) {
    const k = c.i, r = rnd(k, 3), s = rnd(k, 8), t = S.time, u = (k + .5) / n - .5, ctx = { u, r, s, t, hw, o: opt, D, open: !!R.open, rx: S.reach.x }, p = L.place(k, n, ctx), col = L.colour(k, ctx); if (R.stand) R.stand(p, ctx);
    if (R.open) p.y = Math.max(p.y, S.reach.sy * (D - p.z) + o.cam[1] + p.w * 1.15); else if (!L.high && p.z > Math.max(.24, S.reach.z - .12)) p.z = Math.max(.24, S.reach.z - .12) + (k % 3) * .05;
    // each kind makes its own entrance; see enter() in lamps.js
    if (c.up === null) c.up = S.time < (S.lampsFrom ?? -99) + 8 ? 0 : 1; const e = c.up * c.up * (3 - 2 * c.up); L.enter(p, e, k, ctx); if (c.dip > 0) { c.dip = Math.max(0, c.dip - (S.mdt || .016) * 1.1); p.y -= Math.sin(c.dip * Math.PI) * .10 * Math.cos(c.dip * 5); }
    Object.assign(c, p); c.pop = Math.max(0, (c.pop || 0) - (S.mdt || .016) * 1.7); c.beat = Math.max(0, (c.beat || 0) - (S.mdt || .016) * 2.2);
    const flick = L.smoke ? .82 + .18 * Math.sin(t * (9 + r * 5) + k * 4) * Math.sin(t * (5.3 + s * 3) + k) + .06 * Math.sin(t * 2.1 + k * 3) : .94 + .06 * Math.sin(t * 1.3 + k * 2), full = 1 + 1.0 * c.pop * c.pop + .45 * c.beat + .55 * (S.glow || 0), ember = c.on ? 0 : .045 * (.5 + .5 * Math.sin(t * 1.4 + k * 1.7)) * (c.up > .9 ? 1 : 0);
    Render.candles.set([p.x, p.y, p.z, Math.max(c.lit, ember) * full * (calm.matches ? 1 : flick)], k * 4); Render.lampStat.set([p.w, e, Math.max(c.pop, c.beat * .5), s], k * 4); Render.lampCol.set(col, k * 3);
  }
}
/* ---- lamps light in time with the music. Each scene draws lots for the order and the rhythm, so no two arrivals match ---- */
function lineUp(can, L) { const n = can.length, l = can.map(c => c.i), mid = (n - 1) / 2, d = Math.random(), o = L.inOrder ? (d < .5 ? l : l.reverse()) : d < .45 ? shuffle(l) : d < .62 ? l.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid)) : d < .75 ? l.sort((a, b) => Math.abs(b - mid) - Math.abs(a - mid)) : d < .88 ? l.sort((a, b) => a % 2 - b % 2 || a - b) : Math.random() < .5 ? l : l.reverse(); S.beatOf = Object.keys(RHYTHM)[Math.random() * Object.keys(RHYTHM).length | 0]; S.beats = 0; return o; }
/* how many lamps catch on this eighth. b: place in the bar, k: eighths since the first, tune: a melody note falls here */
const RHYTHM = {
  tune: (b, N, k, tune) => tune ? 1 : 0,
  walk: (b, N) => b % 2 ? 0 : 1,
  gallop: (b, N) => (N === 6 ? [1, 0, 1, 1, 0, 1] : [1, 0, 0, 1, 1, 0, 0, 1])[b],
  gather: (b, N, k) => k < N ? (b % 4 ? 0 : 1) : k < N * 1.5 ? (b % 2 ? 0 : 1) : 2,
  chords: (b, N, k, tune, n) => b === 0 || b === N / 2 ? Math.ceil(n / 3) : 0,
  scatter: () => Math.random() < .42 ? 1 : 0,
  clave: (b, N) => (N === 6 ? [1, 0, 1, 0, 1, 1] : [1, 0, 0, 1, 0, 0, 1, 0])[b],
  answer: (b, N, k) => (k / N | 0) % 2 ? (b % 2 ? 0 : 1) : tuneSeen(k)
};
const tuneSeen = k => k % 3 === 0 ? 1 : 0;
function beat(b, N, tune) {
  if (!inRoom() || !S.queue.length || S.stage === 'night') return; const since = S.time - (S.lampsFrom ?? -99); if (since < .9) return; const ready = S.queue.filter(i => S.can[i] && S.can[i].up > .9); if (!ready.length) return; const n = S.can.length; let k = RHYTHM[S.beatOf](b, N, S.beats++, tune, n); if (since > 4.2) k = Math.max(k, 1); if (since > 6) k = Math.max(k, Math.ceil(n / 5));
  ready.slice(0, k).forEach((i, j) => { S.queue.splice(S.queue.indexOf(i), 1); setTimeout(() => { if (S.can[i]) S.can[i].go = true; }, j * 48); });
}
let ownBeat = 0, ownB = 0; Sound.onBeat = (b, N, tune, wait) => { ownBeat = S.time + 1; setTimeout(() => eighth(b, N, tune), wait * 1000); };
/* notes worth seeing: a lamp leaps with the tune, and rooms do as they please with uNote and uMus (see room.js) */
Sound.onTone = (role, pitch, v, wait) => setTimeout(() => {
  if (!inRoom()) return; const i = { bass: 0, tune: 1, gem: 2 }[role]; S.mus[i] = Math.min(1.2, Math.max(S.mus[i], v)); if (role === 'bass') return; S.tones.unshift({ p: pitch, t: S.time, v: role === 'tune' ? v : v * .5, r: Math.random() }); S.tones.length = Math.min(6, S.tones.length);
  if (role === 'tune' && !S.queue.length) { const lit = S.can.filter(c => c.on).sort((a, b) => a.x - b.x); if (lit.length) lit[Math.min(lit.length - 1, Math.floor(pitch * lit.length))].beat = Math.min(1, v); }
}, wait * 1000);
function felt() { const d = S.mdt || .016; S.mus = [S.mus[0] * Math.exp(-d * 2.2), S.mus[1] * Math.exp(-d * 2.6), S.mus[2] * Math.exp(-d * 4), S.mus[3] + ((Sound.tune.cascade ? 1 : Sound.tune.energy * .6) - S.mus[3]) * Math.min(1, d * .8)]; Render.mus = S.mus; for (let i = 0; i < 6; i++) { const q = S.tones[i], a = q ? S.time - q.t : 99; Render.notes.set(a < 8 ? [q.p, a, q.v, q.r] : [0, -1, 0, 0], i * 4); }
  const gone = t => t.timed ? S.time - t.t > t.stay : t.rel || S.time - t.t > 14; for (const t of S.tugs) { t.age += d; t.a = clamp(t.a + (gone(t) ? -d * (t.timed ? 1.1 : 2.4) : d * 5.5), 0, 1); } S.tugs = S.tugs.filter(t => t.a > 0 || !gone(t)); Render.tugs = S.tugs.map(t => ({ ...t, a: t.a * t.a * (3 - 2 * t.a) })); }
/* something in the room, taken hold of by a finger: it moves, and it has a note of its own */
function thingAt(px, py, place) {
  const f = S.fr, R = roomArt(S.work.room); if (!f || !R.things) return null; const [sx, sy] = [(px / f.w * 2 - 1) / f.focal[0] + f.shift[0], (1 - py / f.h * 2) / f.focal[1] + f.shift[1]], y = f.cam[1] + sy * f.cam[2]; let x = f.cam[0] + sx * f.cam[2], wall = y > 0, yy = y; if (!wall) { const t = f.cam[1] / -sy; x = f.cam[0] + sx * t; yy = f.cam[2] - t; }
  if (wall) { const m = f.pan[2] / 2, dx = Math.abs(x) - A() * m, dy = Math.abs(y - (f.pan[1] - m)) - m; if (Math.max(dx, dy) < R.frameW) return null; } if (place) return (R.play || 'wall').includes(wall ? 'wall' : 'floor'); const q = R.things(x, yy, wall); return q ? { ...q, plane: wall ? 0 : 1, px, py } : null;
}
/* up to sixteen things stay moved at once. Ones the engine moved come back on a timer; ones a finger moved wait, then come back one to a beat (see letGo) */
function move(q, stay) { const old = S.tugs.find(t => t.id === q.id); if (old && S.time - old.t < .25 && !old.rel) return false; if (old) { old.t = S.time; old.rel = false; if (q.spin && old.age > q.stay) old.age = 0; } else { if (S.tugs.length >= 16) S.tugs.pop(); S.tugs.unshift({ id: q.id, x: q.x, y: q.y, w: q.w, h: q.h, plane: q.plane, mode: { pull: 0, press: 1, sway: 2, pop: 3 }[q.mode] || 0, stay: stay || q.stay || 1.5, timed: !!stay || !!q.spin, a: 0, age: 0, t: S.time, note: q.note, pan: clamp((q.px || 0) / S.fr.w * 2 - 1, -.8, .8) }); } return true; }
function letGo() { const held = S.tugs.filter(t => !t.timed && !t.rel); if (!held.length) return; const idle = S.time - (S.lastTug || -9) > .5; if (!idle && held.length < 12) return; for (let k = held.length > 13 ? 2 : 1; k > 0 && held.length; k--) { const t = held.pop(); if (S.time - t.t < .45) return; t.rel = true; Sound.thingBack(t.note, t.pan); } }
/* every eighth of the music, or of our own count when there is none */
function eighth(b, N, tune) { beat(b, N, tune); letGo(); if (b === 0) { S.bars = (S.bars || 0) + 1; if (S.pin && S.stage === 'home' && S.time - S.lastTouch > 5 && S.bars % 3 === 0 && !document.hidden && !dlg.open) selfPlay(); } }
/* a window that is being kept plays itself: every few bars something in the room takes a turn, in time with the band */
function selfPlay() {
  const f = S.fr; if (!f || !inRoom()) return; const d = Sound.near && Sound.live() ? 30000 / Sound.feel().bpm : 290, here = S.show, later = (i, go) => setTimeout(() => { if (S.show === here && S.pin && S.stage === 'home' && !document.hidden && S.time - S.lastTouch > 2) go(); }, i * d);
  const R = roomArt(S.work.room), P = Object.values(S.panes).sort((a, b) => a.x - b.x), acts = ['panes', 'lamps', 'ripple']; if (R.things) acts.push('things', 'things'); if (R.spin && Render.wideOf) acts.push('spin'); let act; do act = acts[Math.random() * acts.length | 0]; while (act === S.lastAct); S.lastAct = act;
  if (act === 'things') { const y0 = .2 + .5 * Math.random(), back = Math.random() < .5, n = 8; for (let i = 0; i < n; i++) later(i, () => { const x = f.w * ((back ? n - 1 - i : i) + .5) / n, q = thingAt(x, f.h * (y0 + .04 * Math.sin(i * 1.3))); if (q && move(q)) { S.lastTug = S.time; Sound.thing(q.sound, q.note, clamp(x / f.w * 2 - 1, -.8, .8), true); } }); }
  if (act === 'panes' && P.length) { const n = Math.min(8, P.length), back = Math.random() < .5; for (let i = 0; i < n; i++) later(i, () => { const q = P[Math.min(P.length - 1, Math.floor(((back ? n - 1 - i : i) + Math.random() * .9) / n * P.length))]; S.pul.unshift({ x: q.x, y: q.y, id: q.id, t: S.time }); S.pul.length = Math.min(8, S.pul.length); Sound.touchPane(q, .55); S.dirty = true; }); }
  if (act === 'lamps') S.can.slice().sort((a, b) => a.x - b.x).forEach((c, i, l) => { for (const k of [0, 8]) later(k + i * 6 / l.length, () => { c.beat = 1; }); });
  if (act === 'ripple' && P.length) { const q = P[Math.random() * P.length | 0]; S.pokes.unshift({ x: f.pan[0] + (q.x - A() / 2) * f.pan[2], y: f.pan[1] - q.y * f.pan[2], z: .01, t: S.time, c: tint() }); Sound.touchPane(q, .6); }
  if (act === 'spin') { const at = R.spin(); const q = at && thingAt(...project(at[0], at[1], 0)); if (q) takeHold(q, false); }
}
function takeHold(q, dragging) { if (!move(q)) return; S.lastTug = S.time; Sound.thing(q.sound, q.note, clamp(q.px / S.fr.w * 2 - 1, -.8, .8), dragging); buzz(5); if (q.spark) S.pokes.unshift({ x: q.x, y: q.plane ? 0 : q.y, z: q.plane ? q.y : .01, t: S.time, c: tint().map(v => v * .5) }); }
const project = (x, y, z) => { const f = S.fr, d = f.cam[2] - z; return [((x - f.cam[0]) / d - f.shift[0]) * f.focal[0] * f.w / 2 + f.w / 2, f.h / 2 - ((y - f.cam[1]) / d - f.shift[1]) * f.focal[1] * f.h / 2]; };
function mind(dt) {
  if (!S.fr || !S.sky || !S.canKey.startsWith(S.work.room + ',') || S.fr.room !== S.work.room) return; Render.lamps = S.can.length; S.glow = Math.max(0, (S.glow || 0) - dt * .75); const N = S.night, since = S.time - (S.lampsFrom ?? -99), timer = S.stage === 'night' && N.on;
  if (S.time > ownBeat && (ownB += dt) > .29) { ownB = 0; S.quietB = ((S.quietB ?? -1) + 1) % 8; eighth(S.quietB, 8, S.quietB % 3 === 0); }      // no music to follow: keep a beat of our own
  for (const c of S.can) {
    if (c.x == null) continue; let auto = true; if (S.stage === 'night') auto = N.on && N.mins && N.lamps ? N.left > 0 && (c.i * .618 + .2) % 1 < Math.min(1, N.left / (N.mins * 60) * 1.12) : N.rise > 0 || !(N.mins && N.left <= 0 && N.on);
    if (c.auto !== null && auto !== c.auto && (auto || timer)) c.man = null; c.auto = auto; const want = c.man ?? (timer ? auto : auto || !!c.on); if (c.on === null) { const skip = since > 12; c.on = skip && want; c.lit = c.on ? 1 : 0; if (skip) { c.up = 1; c.go = true; } } if (since < c.rise) continue;
    { const was = c.up; c.up = clamp(c.up + dt / (lampArt(c.kind).rise || 1.4), 0, 1); if (afloat() && was < .5 && c.up >= .5) { S.pokes.unshift({ x: c.x, y: 0, z: c.z, t: S.time, c: [.05, .08, .09] }); Sound.knock2(); } if (want && !c.on && c.up < .92) continue; }
    if (S.stage === 'night' || since > 8) { c.go = true; S.queue = S.queue.filter(i => i !== c.i); } if (want !== c.on && (c.go || !want)) strike(c, want); c.lit += ((c.on ? 1 : 0) - c.lit) * (1 - Math.exp(-dt * (c.on ? 7 : 9)));
  }
  // the moment the last one catches, or goes out
  if (S.can.length > 1) { const on = S.can.filter(c => c.on).length, all = on === S.can.length, none = on === 0; if (all && S.lampsDone !== 'all') { S.lampsDone = 'all'; if (S.time - (S.lampsFrom ?? -99) < 14 || S.byHand) setTimeout(() => { if (inRoom()) { S.glow = 1; Sound.allLit(true); buzz([8, 40, 14]); } }, 220); } else if (none && S.lampsDone !== 'none' && S.byHand) { S.lampsDone = 'none'; Sound.allLit(false); } else if (!all && !none) S.lampsDone = false; }
}
function strike(c, on) {
  c.on = on; c.pop = on ? 1 : 0; if (!on && afloat()) c.dip = 1; const order = S.can.filter(q => q.on).length - (on ? 1 : 0); const [x, y] = project(c.x, c.y + c.w * 1.4, c.z), pan = clamp(x / S.fr.w * 2 - 1, -.8, .8), col = Render.lampCol.slice(c.i * 3, c.i * 3 + 3), css = rgbHex([...col].map(v => Math.min(1, v * .85 + .15))); Sound.lamp(lampArt(c.kind).sound, on, pan, order); c.go = true;
  if (on) { if (lampArt(c.kind).smoke) burst('spark', x, y, 3, css, 45); S.pokes.unshift({ x: c.x, y: Math.max(.02, c.y), z: c.z, t: S.time, c: [...col].map(v => v * .22) }); }
  if (lampArt(c.kind).smoke) { const n = calm.matches ? 2 : on ? 6 : 13; for (let i = 0; i < n; i++) S.fx.push({ kind: 'smoke', x: x + (Math.random() - .5) * 4, y: y - 3, vx: (Math.random() - .5) * (on ? 34 : 9), vy: -(on ? 26 : 34) - Math.random() * 22, t: on ? 0 : -i * .075, life: on ? .8 + Math.random() * .4 : 1.5 + Math.random() * .7, c: '', r: Math.random() * 6, w: 0, s: on ? 5 + Math.random() * 5 : 3 + i * .35 }); }
}
/* the nearest lamp to a finger. The whole lamp counts, with room to spare, and a sunken one can be called up */
function lampAt(px, py) {
  const f = S.fr, m = S.view.s / f.pan[2]; let best = null, bd = 1; for (const c of S.can) { if (c.x == null || c.up !== null && c.up < .1) continue; const sunk = afloat() && c.up < .5, [x, y] = project(c.x, sunk ? .02 : c.y, c.z), foot = project(c.x, 0, c.z)[1], top = y - Math.max(24, c.w * m * 3.2) - 14, bot = Math.max(foot, y) + 20, half = Math.max(30, c.w * m * 1.8); if (lampArt(c.kind).high && py > y + 44) continue; const dx = (px - x) / half, dy = py < top ? (top - py) / 14 : py > bot ? (py - bot) / 14 : 0, d = Math.hypot(dx, dy * .9); if (d < bd) { bd = d; best = c; } } return best;
}
/* small things adrift in each room, in front of everything; a tap sends them scattering */
const MOTE = { chapel: ['gold', 5], cathedral: ['gold', 6], cottage: ['ember', 6], library: ['gold', 4], bath: ['gold', 0], gallery: ['gold', 0], open: ['seed', 4], grotto: ['fly', 8], greenhouse: ['petal', 5], observatory: ['star', 0], teahouse: ['petal', 5], attic: ['gold', 6] };
function motes(w, h) {
  const [kind, n] = MOTE[S.work.room] || ['gold', 4], c = ink, key = S.work.room; if (S.moteKey !== key) { S.moteKey = key; S.motes = Array.from({ length: calm.matches ? 0 : n }, () => ({ x: Math.random(), y: Math.random(), z: .4 + Math.random() * .8, a: Math.random() * 9, vx: 0, vy: 0, g: 'abcdefghklmnopqrstuvwxyz'[Math.random() * 24 | 0] })); }
  const cols = S.motePal || ['#ffe2a0']; c.save(); for (const [i, m] of S.motes.entries()) {
    const up = { ember: -.030, bubble: -.026, letter: -.010, petal: .028, seed: .006, star: .004, prism: -.006, gold: -.007, fly: 0 }[kind], d = S.mdt || .016; m.a += d; m.vx *= Math.exp(-d * 1.1); m.vy *= Math.exp(-d * 1.1); m.x += (m.vx + .010 * Math.sin(m.a * .5 + i * 2) + (kind === 'seed' ? .012 : 0)) * d * m.z; m.y += (m.vy + up + .008 * Math.cos(m.a * .37 + i)) * d * m.z; m.x = frac(m.x + 1); m.y = frac(m.y + 1);
    const x = m.x * w, y = m.y * h, fade = Math.min(1, Math.sin(m.y * Math.PI) * 2.4) * (.45 + .55 * Math.abs(Math.sin(m.a * .7 + i))) * (.35 + S.pref.haze), s = m.z * 2.8, col = cols[i % cols.length]; c.globalAlpha = fade * .85; c.globalCompositeOperation = 'lighter'; c.fillStyle = col;
    if (kind === 'letter') { c.globalCompositeOperation = 'source-over'; c.save(); c.translate(x, y); c.rotate(Math.sin(m.a * .6) * .7); c.font = `400 ${13 + 9 * m.z}px Federo, serif`; c.shadowColor = '#ffb95a'; c.shadowBlur = 9; c.fillStyle = '#ffe3ae'; c.fillText(m.g, 0, 0); c.restore(); }
    else if (kind === 'bubble') { c.strokeStyle = '#d9fbff'; c.lineWidth = 1.1; c.globalAlpha *= .6; c.beginPath(); c.arc(x, y, s * 1.7, 0, 7); c.stroke(); c.beginPath(); c.arc(x - s * .6, y - s * .6, s * .35, 0, 7); c.fillStyle = '#fff'; c.fill(); }
    else if (kind === 'petal') { c.globalCompositeOperation = 'source-over'; c.save(); c.translate(x, y); c.rotate(m.a * .8 + i); c.scale(1, .35 + .6 * Math.abs(Math.sin(m.a))); c.fillStyle = ['#f7b3c4', '#ffd9e2', '#f3cf8e'][i % 3]; c.beginPath(); c.ellipse(0, 0, s * 1.7, s, 0, 0, 7); c.fill(); c.restore(); }
    else if (kind === 'prism') { c.save(); c.translate(x, y); c.rotate(m.a * .4 + i); c.globalAlpha *= .5; c.fillRect(-s, -s, s * 2, s * 2); c.restore(); }
    else { const R = s * (kind === 'fly' ? 4.2 : 2.6), g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, kind === 'ember' ? '#ffd08a' : kind === 'fly' ? '#d6ffe9' : '#fff4d6'); g.addColorStop(.35, kind === 'ember' ? '#ff7a2a88' : kind === 'fly' ? '#4fffc088' : kind === 'star' ? '#b8ccff77' : '#ffd98a66'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); }
  } c.restore();
}
const scatter = (px, py, k = 1) => { for (const m of S.motes) { const dx = m.x - px / S.fr.w, dy = (m.y - py / S.fr.h) * S.fr.h / S.fr.w, d = Math.hypot(dx, dy) + .03; if (d < .42) { m.vx += dx / d * .30 * k * (1 - d / .42); m.vy += dy / d * .30 * k * (1 - d / .42); } } };
/* patience has its own rewards: with the big phrase, the room does something */
function happening(ms) {
  const f = S.fr; if (!f || !inRoom() || S.stage === 'night') return; const P = Object.values(S.panes), here = S.show, later = (t, go) => setTimeout(() => { if (inRoom() && S.show === here && !document.hidden) go(); }, t), eighth = ms / 64;
  // light rolls through the panes on the beat, along whichever way this window likes best
  const d = Math.random(), mid = A() / 2, by = d < .34 ? q => q.x : d < .67 ? q => -q.y : q => Math.hypot(q.x - mid, q.y - .5), roll = P.slice().sort((a, b) => by(a) - by(b)).filter((_, i, l) => l.length < 26 || i % Math.ceil(l.length / 26) === 0);
  for (let pass = 0; pass < 2; pass++) roll.forEach((q, i) => later(pass * eighth * 32 + i * eighth * 8 / roll.length, () => { S.pul.unshift({ x: q.x, y: q.y, id: q.id, t: S.time, soft: true }); S.pul.length = Math.min(8, S.pul.length); }));
  S.glow = 1; const g = P.length && S.g.pieces[P[Math.random() * P.length | 0].id]; S.pokes.unshift({ x: f.pan[0], y: f.pan[1] - f.pan[2] / 2, z: .01, t: S.time, c: g && g.glass ? hexRgb(g.glass.c).map(v => v * .5 + .08) : [.4, .3, .2] });
  // the lamps leap one after another, and whatever the room is made of joins in from one side to the other
  S.can.slice().sort((a, b) => a.x - b.x).forEach((c, i, l) => { for (const k of [0, 16, 32, 48]) later(k * eighth + i * eighth * 6 / l.length, () => { if (S.can.includes(c)) { if (!c.on) c.man = true; c.beat = 1; } }); });
  if (roomArt(S.work.room).things) for (let k = 0; k < 4; k++) for (let i = 0; i < 12; i++) later((k * 16 + i * .6) * eighth, () => { const right = k % 2, x = f.w * (right ? 1 - (i + .5) / 12 : (i + .5) / 12), q = thingAt(x, f.h * (.24 + .13 * k + .08 * Math.sin(i * 1.3 + k))); if (q) move(q, .7); });
  for (const m of S.motes) { m.vy -= .16 * Math.random() + .05; m.vx += (Math.random() - .5) * .14; }
}
Sound.onReward = happening;
/* everything else in view answers to a tap as well. x, y: pixels on the picture */
function poke(px, py) {
  const w = S.work, f = S.fr; if (!f) return; let best = null;
  scatter(px, py); const inside = (x, y) => inShape(outline(w.shape), x, y), [ux, uy] = [(px - S.view.x) / S.view.s, (py - S.view.y) / S.view.s], glass = inside(ux, uy); best = lampAt(px, py); if (best && !(glass && py < project(best.x, best.y, best.z)[1] - best.w * S.view.s / f.pan[2] * 4 - 30)) { best.man = !(best.man ?? best.on); if (!afloat() || best.up > .92) strike(best, best.man); buzz(8); return; }
  if (glass && touchPane(ux, uy, true)) return;
  const sx = (px / f.w * 2 - 1) / f.focal[0] + f.shift[0], sy = (1 - py / f.h * 2) / f.focal[1] + f.shift[1], pan = clamp(px / f.w * 2 - 1, -.8, .8); buzz(5);
  { const q = thingAt(px, py); if (q) { takeHold(q, false); return; } }
  if (roomArt(w.room).open) {
    const x = (sx - f.map[0]) * f.map[2], y = (sy - f.map[1]) * f.map[2] + f.map[3], o = S.sky.orb; if (w.outside !== 'reef' && Math.hypot(x - o[0], y - o[1]) < .10 && o[1] > -.03) { Sound.greetSun(); burst('glint', px, py, 14, '#ffe9b0', 170); return; } if (S.sky.night > .3 && w.outside !== 'cosmos' && w.outside !== 'reef' && Math.hypot(x - o[2], y - o[3]) < .11) { Sound.greetMoon(w.outside === 'winter' || w.outside === 'autumn'); burst('glint', px, py, 12, '#dfe8ff', 150); return; }
    if (w.outside === 'storm') { S.seed = clamp(x / .9 + .5, .02, .98); S.struck = S.time; S.bolt = 8 + Math.random() * 10; setTimeout(() => Sound.thunder(1), 160); return; } S.tapped = { x, y, t: S.time, k: Math.random() }; Sound.answer(w.outside, pan); return;
  }
  const wallY = f.cam[1] + sy * f.cam[2], [onWall, onFloor] = roomArt(w.room).sound || ['stone', 'stone'], sd = sideOf(f);
  if (sd && Render.wideOf) { const X = f.cam[0] + sx * f.cam[2], u = Math.abs(X) - A() * f.pan[2] / 2 - roomArt(w.room).frameW - .05, i = Math.floor(u / sd[3]), v = u - (i + .5) * sd[3]; if (u > 0 && Math.abs(v) < sd[0] && Math.abs(wallY - sd[2]) < sd[1] / 2) { const c = hexRgb(S.motePal[Math.random() * S.motePal.length | 0] || '#ffd9a0'); S.pokes.unshift({ x: X, y: wallY, z: .01, t: S.time, c: c.map(v => v * v * .7 + .06) }); Sound.touchPane({ id: 'side' + Math.round(X * 9), note: 2 + Math.round(clamp((wallY - sd[2]) * 7 + v * 5, -4, 8)), pan }, .9); return; } }
  if (wallY > 0) { S.pokes.unshift({ x: f.cam[0] + sx * f.cam[2], y: wallY, z: .01, t: S.time, c: tint() }); Sound.knock(onWall, pan); }
  else { const t = f.cam[1] / -sy; S.pokes.unshift({ x: f.cam[0] + sx * t, y: .0, z: f.cam[2] - t, t: S.time, c: tint() }); Sound.knock(onFloor, pan); }
}
/* ripples take their colour from the window */
const tint = () => { const P = Object.keys(S.panes), g = P.length && S.g.pieces[P[Math.random() * P.length | 0]]; return g && g.glass ? hexRgb(g.glass.c).map(v => v * .42 + .10) : [.45, .33, .18]; };
/* light runs out from a touched pane, and it sings */
function touchPane(x, y, sing, v = 1) { const id = pieceAt(S.g, x, y); if (!id) return 0; const p = S.g.pieces[id]; S.pul.unshift({ x, y, id, t: S.time }); S.pul.length = Math.min(8, S.pul.length); if (sing && S.panes[id]) { if (inRoom() && S.fr && p.glass) S.pokes.unshift({ x: S.fr.pan[0] + (x - A() / 2) * S.fr.pan[2], y: S.fr.pan[1] - y * S.fr.pan[2], z: .01, t: S.time, c: hexRgb(p.glass.c).map(v => v * v * .75 + .07) }); Sound.touchPane(S.panes[id], v); buzz(6); } S.dirty = true; return id; }
Sound.onNote = (pane, soft) => { if (!(inRoom() || S.stage === 'glass') || S.panes[pane.id] !== pane && !S.panes[pane.id]) return; const loud = S.pul.filter(p => !p.soft).length; S.pul.unshift({ x: pane.x, y: pane.y, id: pane.id, t: S.time, soft: soft || loud > 2 }); S.pul.length = Math.min(8, S.pul.length); S.dirty = true; };
const buzz = p => { try { if (S.pref.buzz && !Sound.muted && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
/* the picture on screen melts into the next one */
function melt(ms = 900) {
  if (!Render.ready || !S.g || !Render.F) return; const f = $('melt'), r = space.getBoundingClientRect(); try { S.fx.length = 0; draw(); f.width = Render.cv.width; f.height = Render.cv.height; f.getContext('2d').drawImage(Render.cv, 0, 0); } catch (e) { return; }
  f.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;transition:none;opacity:1`; f.getBoundingClientRect(); requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = `opacity ${calm.matches ? 200 : ms}ms ease-in-out`; f.style.opacity = 0; }));
}

/* ================= overlay marks ================= */
function path(p) { ink.beginPath(); for (let i = 0; i < p.length; i += 2) ink.lineTo(...toScreen(p[i], p[i + 1])); }
function overlay() {
  const pulse = calm.matches ? .6 : .5 + .5 * Math.sin(S.time * 4); ink.lineCap = ink.lineJoin = 'round';
  if (S.stage === 'draw') {
    const l = S.live || S.pending;
    if (S.sym !== 'none') { ink.strokeStyle = '#cf1f4566'; ink.lineWidth = 1; ink.setLineDash([5, 6]); const n = S.sym === 'm' ? 1 : +S.sym.slice(1), a = A(); for (let i = 0; i < (S.sym === 'm' ? 1 : n); i++) { const t = i / n * Math.PI * (S.sym[0] === 'r' ? 2 : 1), [cx, cy] = toScreen(a / 2, .5), R = S.view.s * .75; ink.beginPath(); ink.moveTo(cx - (S.sym[0] === 'r' ? 0 : Math.sin(t) * R), cy + (S.sym[0] === 'r' ? 0 : Math.cos(t) * R)); ink.lineTo(cx + Math.sin(t) * R, cy - Math.cos(t) * R); ink.stroke(); } ink.setLineDash([]); }
    if (l && l.p.length > 3) for (const m of symMaps(l.s, A())) { const q = []; for (let i = 0; i < l.p.length; i += 2) q.push(...m(l.p[i], l.p[i + 1])); path(q); ink.strokeStyle = '#cf1f45'; ink.lineWidth = 3; ink.stroke(); }
    if (S.pending) { const q = nearestMid(S.pending.p); ring(...toScreen(...q), 11, '#cf1f45', '#fff'); }
    if (S.sel != null && S.work.lines[S.sel]) { const p = S.work.lines[S.sel].p; path(p); ink.strokeStyle = '#cf1f45'; ink.lineWidth = 4; ink.stroke(); if (S.tool === 'move') { ring(...toScreen(p[0], p[1]), 9, '#fff', '#cf1f45'); ring(...toScreen(p[p.length - 2], p[p.length - 1]), 9, '#fff', '#cf1f45'); } }
    for (const e of S.loose) ring(...toScreen(e.x, e.y), 7 + pulse * 3, 'transparent', '#e2452f');
    if (S.snapAt) ring(...toScreen(...S.snapAt), 8, 'transparent', '#1f7a4d');
  }
  if (S.stage === 'cut' && !S.bench && S.trail && S.trail.length) {     // where the wheel has just been
    S.trail = S.trail.filter(q => S.time - q.t < .42); for (let i = 1; i < S.trail.length; i++) { const a = S.trail[i - 1], q = S.trail[i], k = 1 - (S.time - q.t) / .42; ink.strokeStyle = `rgba(255,243,210,${k * .9})`; ink.lineWidth = 1.5 + 4.5 * k; ink.beginPath(); ink.moveTo(...a.p); ink.lineTo(...q.p); ink.stroke(); } if (S.trail.length) S.dirty = true;
  }
  if (S.stage === 'solder') {
    for (const j of S.g.joints) if (!j.q) { const [x, y] = toScreen(j.x, j.y); ink.beginPath(); ink.arc(x, y, 9 + pulse * 2, 0, 7); ink.strokeStyle = '#fff'; ink.lineWidth = 2; ink.stroke(); if (j.heat) { ink.beginPath(); ink.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + Math.min(1, j.heat) * TAU); ink.strokeStyle = '#ffb347'; ink.lineWidth = 5; ink.stroke(); } }
    if (S.iron) { const [x, y] = S.iron; smoke(x, y); ink.save(); ink.translate(x, y); ink.rotate(.62); ink.fillStyle = '#c67a3b'; ink.beginPath(); ink.moveTo(0, 0); ink.lineTo(-6, 16); ink.lineTo(-6, 34); ink.lineTo(6, 34); ink.lineTo(6, 16); ink.fill(); ink.fillStyle = '#a9adb3'; ink.fillRect(-5, 34, 10, 46); ink.fillStyle = '#cf1f45'; ink.beginPath(); ink.roundRect(-9, 78, 18, 74, 8); ink.fill(); ink.fillStyle = '#fff5'; ink.fillRect(-5, 84, 3, 60); ink.restore(); }
  }
  const b = S.bench;
  if (b) {
    if (!b.snap) {
      ink.beginPath(); b.pts.forEach(p => ink.lineTo(...toScreen(...p))); ink.closePath(); ink.strokeStyle = '#0009'; ink.lineWidth = 5; ink.stroke(); ink.strokeStyle = '#fff'; ink.lineWidth = 2; ink.setLineDash([7, 7]); ink.stroke(); ink.setLineDash([]);
      ink.strokeStyle = '#ffcf4a'; ink.lineWidth = 4; const n = b.pts.length; ink.beginPath(); for (let i = 0; i < n; i++) if (b.hit[i] < 9 && b.hit[(i + 1) % n] < 9) { ink.moveTo(...toScreen(...b.pts[i])); ink.lineTo(...toScreen(...b.pts[(i + 1) % n])); } ink.stroke();
    } else { ink.beginPath(); b.pts.forEach(p => ink.lineTo(...toScreen(...p))); ink.closePath(); ink.strokeStyle = '#e9fff6cc'; ink.lineWidth = 2.5; ink.stroke(); for (const c of b.chips) { const [x, y] = toScreen(c.x, c.y); ink.fillStyle = '#eafff4aa'; ink.beginPath(); ink.moveTo(x, y); ink.lineTo(x + c.r, y + c.r * .4); ink.lineTo(x + c.r * .3, y + c.r); ink.fill(); } }
    if (b.at) { const [x, y] = b.at; ink.save(); ink.translate(x, y); ink.rotate(.5); ink.fillStyle = '#d9dcdf'; ink.beginPath(); ink.arc(0, 0, 6, 0, 7); ink.fill(); ink.fillStyle = '#555b61'; ink.beginPath(); ink.arc(0, 0, 2, 0, 7); ink.fill(); ink.fillStyle = '#b08d3c'; ink.beginPath(); ink.roundRect(-4, 6, 8, 20, 2); ink.fill(); ink.fillStyle = '#7a3b1e'; ink.beginPath(); ink.roundRect(-7, 24, 14, 74, 7); ink.fill(); ink.restore(); }
  }
}
const ring = (x, y, r, fill, line) => { ink.beginPath(); ink.arc(x, y, r, 0, 7); ink.fillStyle = fill; ink.fill(); ink.strokeStyle = line; ink.lineWidth = 3; ink.stroke(); };
function smoke(x, y) { if (calm.matches) return; for (let i = 0; i < 6; i++) { const t = (S.time * .7 + i / 6) % 1; ink.beginPath(); ink.arc(x + Math.sin(S.time * 2 + i * 2) * 10 * t, y - t * 90, 4 + t * 16, 0, 7); ink.fillStyle = `rgba(235,230,225,${.16 * (1 - t)})`; ink.fill(); } }
const nearestMid = p => { const i = (p.length >> 2) * 2; return [p[i], p[i + 1]]; };

/* ================= drawing lines ================= */
function snapPt(x, y, own) {
  const tol = 15 / S.view.s; let best = { d: tol };
  if (S.grid) { const q = [Math.round(x * 20) / 20, Math.round(y * 20) / 20]; x = q[0]; y = q[1]; }
  const edge = nearestOn(outline(S.work.shape), x, y); if (edge.d < best.d) best = edge;
  for (const l of S.g.lines) { if (own != null && l.src === own) continue; const p = l.p, n = p.length; for (const k of [0, n - 2]) { const d = Math.hypot(p[k] - x, p[k + 1] - y); if (d < tol && d < best.d + tol * .35 && !(best.end && best.d < d)) best = { d, x: p[k], y: p[k + 1], end: 1 }; } if (!best.end) { const q = nearestOn(p, x, y); if (q.d < best.d) best = q; } }
  if (S.sym !== 'none' && !best.end) { if (Math.hypot(x - A() / 2, y - .5) < tol) best = { x: A() / 2, y: .5 }; else if (best.x == null && S.sym[0] !== 'r' && Math.abs(x - A() / 2) < tol * .7) best = { x: A() / 2, y }; }
  S.snapAt = best.x != null ? [best.x, best.y] : null; return best.x != null ? [best.x, best.y] : [x, y];
}
function addLine(p, s = S.sym) { mark(); S.work.lines.push({ p: p.map(v => +v.toFixed(4)), s }); Sound.line(); rebuild(true); dock(); }
function lineNear(x, y) { let b = { d: 16 / S.view.s }, k = null; for (const l of S.g.lines) { const q = nearestOn(l.p, x, y); if (q.d < b.d) { b = q; k = l.src; } } return k; }
const quad = (a, m, b) => { const c = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2], o = []; for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; o.push(u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]); } return o; };
function settle() { if (!S.pending) return; const p = S.pending; S.pending = null; addLine(p.p, p.s); hint(tip()); }

const Draw = {
  down(x, y) {
    if (S.tool === 'curve' && S.pending) { this.bend = true; this.move(x, y); return; }
    if (S.tool === 'erase') { this.erased = false; this.erase(x, y); return; }
    if (S.tool === 'move') {
      S.sel = lineNear(x, y); if (S.sel == null) return; const l = S.work.lines[S.sel], A_ = A(); let back = null, d = 9;
      for (const m of symMaps(l.s, A_)) { const q = []; for (let i = 0; i < l.p.length; i += 2) q.push(...m(l.p[i], l.p[i + 1])); const n = nearestOn(q, x, y); if (n.d < d) { d = n.d; back = q; } }
      this.shown = back; const n = back.length, e0 = Math.hypot(back[0] - x, back[1] - y), e1 = Math.hypot(back[n - 2] - x, back[n - 1] - y), tol = 24 / S.view.s; this.grab = e0 < tol && e0 <= e1 ? 0 : e1 < tol ? 1 : 2; this.from = [x, y]; this.moved = false; return;
    }
    const q = S.tool === 'circle' && !S.grid ? snapPt(x, y) : snapPt(x, y); S.live = { p: [...q], s: S.sym }; this.a = q; this.raw = [...q]; S.hand = { kind: 'pencil', v: 0 };
  },
  move(x, y) {
    if (this.bend) { const p = S.pending.p, n = p.length; S.pending.p = quad([p[0], p[1]], [x, y], [p[n - 2], p[n - 1]]); return; }
    if (S.tool === 'erase') return this.erase(x, y);
    if (S.tool === 'move') {
      if (S.sel == null || !this.shown) return; if (!this.moved && Math.hypot(x - this.from[0], y - this.from[1]) < 5 / S.view.s) return; if (!this.moved) { mark(); this.moved = true; }
      const p = this.shown, n = p.length / 2, to = this.grab < 2 ? snapPt(x, y, S.sel) : [x, y], base = this.grab === 0 ? [p[0], p[1]] : this.grab === 1 ? [p[2 * n - 2], p[2 * n - 1]] : this.from, dx = to[0] - base[0], dy = to[1] - base[1], closed = Math.hypot(p[0] - p[2 * n - 2], p[1] - p[2 * n - 1]) < .004;
      S.work.lines[S.sel].p = p.map((v, i) => { const t = (i >> 1) / (n - 1), k = this.grab === 2 || closed ? 1 : this.grab ? t : 1 - t; return +(v + (i % 2 ? dy : dx) * k).toFixed(4); }); S.g.lines = expand(S.work); Render.setGeometry(S.g, S.work.shape); return;
    }
    if (!S.live) return; const q = snapPt(x, y);
    if (S.tool === 'pen') { const r = this.raw, n = r.length; if (Math.hypot(x - r[n - 2], y - r[n - 1]) > 2.5 / S.view.s) { r.push(x, y); S.live.p = r; } }
    else if (S.tool === 'circle') { const r = Math.hypot(q[0] - this.a[0], q[1] - this.a[1]); S.live.p = r > .008 ? circlePts(...this.a, r) : [...this.a]; }
    else S.live.p = [...this.a, ...q];
  },
  up() {
    S.hand = null; S.snapAt = null; if (this.bend) { this.bend = false; settle(); return; }
    if (S.tool === 'erase') { if (this.erased) { rebuild(true); dock(); } return; }
    if (S.tool === 'move') { this.shown = null; if (this.moved) { rebuild(true); dock(); } return; }
    const l = S.live; S.live = null; if (!l || l.p.length < 4) return;
    let p = l.p, len = 0; for (let i = 0; i + 3 < p.length; i += 2) len += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (len < .015) return;
    if (S.tool === 'pen') { const n = p.length; let e = snapPt(p[n - 2], p[n - 1]); if (len > .08 && Math.hypot(p[0] - p[n - 2], p[1] - p[n - 1]) < 22 / S.view.s) e = [p[0], p[1]]; S.snapAt = null; p = simplify(p, 1.8 / S.view.s); p[p.length - 2] = e[0]; p[p.length - 1] = e[1]; p = simplify(chaikin(p, 3), .0006); }
    if (S.tool === 'curve') { S.pending = { p, s: S.sym }; hint('Now drag the line to bend it'); return; }
    addLine(p);
  },
  erase(x, y) { const k = lineNear(x, y); if (k == null) return; if (!this.erased) { mark(); this.erased = true; } S.work.lines.splice(k, 1); S.g.lines = expand(S.work); Render.setGeometry(S.g, S.work.shape); Sound.line(); },
  cancel() { S.hand = null; S.live = null; this.bend = false; S.snapAt = null; this.shown = null; this.erased = false; }
};

/* ================= laying glass ================= */
const Glaze = {
  down(x, y) {
    const id = pieceAt(S.g, x, y), p = S.g.pieces[id]; this.on = null; if (!id) return;
    if (S.pickUp) { if (p.glass) { S.sheet = { t: p.glass.t, c: p.glass.c, a: p.glass.a || 0 }; S.pickUp = false; dock(); Sound.place(); hint(`Picked up ${colourName(S.sheet.c)} ${TEXTURES[S.sheet.t].name.toLowerCase()}`, 1600); } return; }
    mark(); this.on = new Set(); const same = p.glass && p.glass.t === S.sheet.t && p.glass.c === S.sheet.c;
    if (same) { const a = ((p.glass.a || 0) + Math.PI / 4) % Math.PI; S.sheet.a = a; this.turn = true; } this.lay(id, x, y); if (same) hint('Turned the grain', 1100); this.turn = false;
  },
  lay(id, x, y) { const p = S.g.pieces[id], ids = new Set([id]); if (S.twin && S.sym !== 'none') for (const m of symMaps(S.sym, A())) { const q = pieceAt(S.g, ...m(p.x, p.y)); if (q) ids.add(q); }
    for (const i of ids) { this.on.add(i); S.g.pieces[i].glass = { ...S.sheet, k: Math.random(), q: 0 }; } Sound.place(p.area); buzz(5); keep(); refresh(); live(); touchPane(x ?? p.x, y ?? p.y, true, .55); },
  move(x, y) { if (!this.on) return; const id = pieceAt(S.g, x, y); if (id && !this.on.has(id)) this.lay(id, x, y); }, up() { this.on = null; }, cancel() { this.on = null; }
};
function surprise() {
  mark(); const plan = [['ruby', 'cobalt', 'amber', 'champagne', 'emerald'], ['teal', 'aqua', 'sea', 'champagne', 'coral'], ['violet', 'lavender', 'cerulean', 'blush', 'midnight'], ['tangerine', 'lemon', 'garnet', 'honey', 'milk'], ['emerald', 'sage', 'spring', 'champagne', 'amber'], ['rose', 'cranberry', 'sky', 'milk', 'sage'], ['midnight', 'cobalt', 'sky', 'milk', 'lemon'], ['plum', 'amethyst', 'coral', 'honey', 'blush'], ['bottle', 'teal', 'umber', 'amber', 'milk']][Math.random() * 9 | 0].map(n => HEX[n]);
  const tx = Object.keys(TEXTURES).filter(t => t !== 'bevel').sort(() => Math.random() - .5).slice(0, 4), a = A(), memo = {}, seed = Math.random() * 99;
  for (const p of S.g.pieces) if (p) { const k = Math.round(Math.hypot(p.x - a / 2, p.y - .5) * 26) + '_' + Math.round(Math.sqrt(p.area) * 60), i = memo[k] = memo[k] ?? Math.abs(Math.round(Math.sin(seed + Object.keys(memo).length * 7.7) * 97)); p.glass = { t: tx[i % tx.length], c: plan[i % plan.length], a: 0, k: Math.random(), q: 0 }; }
  for (let i = 0; i < 5; i++) setTimeout(() => Sound.place(.004 + Math.random() * .03), i * 70); S.pul = [{ x: a / 2, y: .5, id: 0, t: S.time }]; keep(); refresh(); live();
}

/* ================= cutting ================= */
function openBench(id) {
  if (!S.g.pieces[id] || !S.g.pieces[id].glass) { hint('Lay glass on that piece first', 1800); return; }
  const c = contour(S.g, id), p = S.g.pieces[id], { w, h } = box(), bw = Math.max(p.x1 - p.x0, .03), bh = Math.max(p.y1 - p.y0, .03), s = Math.min((w - 90) / bw, (h - 130) / bh, 3200); S.view = { s, x: w / 2 - (p.x0 + p.x1) / 2 * s, y: h / 2 + 12 - (p.y0 + p.y1) / 2 * s };
  S.bench = { id, pts: c.pts, hit: new Float32Array(c.pts.length).fill(9), slips: 0, snap: 0, chips: [], at: null }; hint('Run the wheel all the way round the line'); dock(); S.dirty = true;
}
function closeBench() { S.bench = null; S.hand = null; fit(); refresh(); dock(); hint(tip()); }
const nextUncut = () => { let b = 0; for (const p of S.g.pieces) if (p && p.glass && !p.glass.q && (!b || p.y < S.g.pieces[b].y)) b = p.id; return b; };
const Cut = {
  down(x, y, e) {
    if (!S.bench) { const s = this.sw = { n: 0, ids: new Set(), at: [x, y], first: [x, y], far: 0, marked: false }; S.trail = [{ p: toScreen(x, y), t: S.time }]; clearTimeout(this.holdT); this.holdT = setTimeout(() => { if (this.sw === s && s.far < 12 / S.view.s && !S.bench) { this.sw = null; S.trail = []; const id = pieceAt(S.g, x, y); if (id) { buzz(14); openBench(id); } } }, 480); return; }
    if (S.bench.snap) return; this.last = null; this.on = true; this.move(x, y, e);
  },
  /* one piece comes free: a crack, a flash, a few chips, and the next note up the scale */
  slice(x, y, tap) {
    const s = this.sw, id = pieceAt(S.g, x, y); if (!id || s.ids.has(id)) return; s.ids.add(id); const pc = S.g.pieces[id]; if (!pc.glass) { if (tap) hint('Lay glass on that piece first', 1800); return; } if (pc.glass.q) { if (tap) hint('Already cut. Press and hold to cut it again by hand', 2200); return; }
    if (!s.marked) { mark(); s.marked = true; } pc.glass.q = .80 + .05 * Math.random(); Render.putGlass(id, pc.glass, { dim: false }); Render.flushGlass(); Sound.crack(pc.area, s.n++); buzz(8);
    burst('shard', ...toScreen(pc.x, pc.y), calm.matches ? 2 : 6, pc.glass.c + 'cc', 190); burst('spark', ...toScreen(x, y), 3, '#eafff8', 220); S.pul.unshift({ x: pc.x, y: pc.y, id, t: S.time }); S.pul.length = Math.min(8, S.pul.length); S.stats = stats(); const e = $('stat'); if (e) e.innerHTML = statLine(); S.dirty = true;
  },
  move(x, y) {
    if (!S.bench) { const s = this.sw; if (!s) return; s.far = Math.max(s.far, Math.hypot(x - s.first[0], y - s.first[1])); S.trail.push({ p: toScreen(x, y), t: S.time }); if (s.far > 12 / S.view.s) { const n = Math.max(1, Math.ceil(Math.hypot(x - s.at[0], y - s.at[1]) / .008)); for (let k = 0; k <= n; k++) this.slice(s.at[0] + (x - s.at[0]) * k / n, s.at[1] + (y - s.at[1]) * k / n); } s.at = [x, y]; S.dirty = true; return; }
    const b = S.bench; if (!b || !this.on || b.snap) return; const tol = 20 / S.view.s, from = this.last || [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - from[0], y - from[1]) / (.25 * tol))); let near = 9, np = null;
    for (let k = 1; k <= n; k++) { const X = from[0] + (x - from[0]) * k / n, Y = from[1] + (y - from[1]) * k / n; near = 9; b.pts.forEach((p, i) => { const d = Math.hypot(p[0] - X, p[1] - Y); if (d < near) { near = d; np = p; } if (d < tol) b.hit[i] = Math.min(b.hit[i], d / tol); }); }
    this.last = [x, y]; const on = near < tol; if (!on && !b.off) { b.slips++; } b.off = !on; b.at = toScreen(...(on ? [x + (np[0] - x) * .5, y + (np[1] - y) * .5] : [x, y])); if (on) { S.hand = S.hand || { kind: 'score', v: 0 }; if (Math.random() < .7) burst('spark', ...b.at, 2, Math.random() < .5 ? '#fff3d0' : S.g.pieces[b.id].glass.c, 120); } else S.hand = null;
    const cov = b.hit.reduce((a, v) => a + (v < 9), 0) / b.hit.length; if (cov > .975) this.snap(); S.dirty = true;
  },
  up() {
    clearTimeout(this.holdT); const s = this.sw; this.sw = null; if (s && !S.bench) { if (s.far <= 12 / S.view.s) { this.sw = s; this.slice(...s.first, true); this.sw = null; } if (s.n) { keep(); live(); dock(); const t = S.stats; if (t.cut === t.n) { hint('Every piece is cut. On to Solder', 3000); Sound.win(); } else if (s.n > 2) hint(`${s.n} pieces in one stroke`, 1500); } S.dirty = true; return; }
    this.on = false; if (S.bench) { S.bench.at = null; S.hand = null; if (!S.bench.snap && S.bench.hit.some(v => v < 9)) hint('Keep going until the gold line closes'); } S.dirty = true; }, cancel() { this.up(); },
  snap() {
    const b = S.bench; this.on = false; b.at = null; S.hand = null; const hit = b.hit.filter(v => v < 9), err = hit.reduce((a, v) => a + v, 0) / hit.length, q = clamp(1.05 - err * .55 - Math.max(0, b.slips - 1) * .02, .5, 1);
    mark(); const g = S.g.pieces[b.id].glass; g.q = q; keep(); S.stats = stats(); b.snap = .01; b.chips = b.pts.filter((_, i) => i % 4 === 0).map(p => ({ x: p[0], y: p[1], vx: (Math.random() - .5) * .25, vy: -Math.random() * .2, r: 3 + Math.random() * 7 })); const pc = S.g.pieces[b.id]; Sound.snap(pc.area); buzz([10, 40, 22]); for (let i = 0; i < b.pts.length; i += Math.max(1, b.pts.length / 26 | 0)) { const at = toScreen(...b.pts[i]); burst('shard', ...at, 2, pc.glass.c + 'cc', 210); burst('spark', ...at, 2, '#eafff8', 260); } hint(`${q > .93 ? 'Perfect break' : q > .8 ? 'Clean break' : 'Rough edge'}: ${Math.round(q * 100)}%`); dock();
  }
};
function autoCut() { if (S.bench) S.bench = null; mark(); for (const p of S.g.pieces) if (p && p.glass && !p.glass.q) p.glass.q = .8; keep(); fit(); refresh(); Sound.snap(); dock(); hint('The rest are cut, at 80%', 2200); }

/* ================= soldering ================= */
const Solder = {
  down(x, y, e) { this.on = true; this.n = 0; this.began = false; this.move(x, y, e); }, move(x, y) { if (!this.on) return; this.p = [x, y]; S.iron = toScreen(x, y); S.dirty = true; }, up() { this.on = false; S.iron = null; this.hot = null; S.hand = null; for (const j of S.g.joints) if (!j.q && j.heat) j.heat = 0; joints(); live(); }, cancel() { this.up(); },
  tick(dt) {
    if (!this.on || S.stage !== 'solder') return; const tol = 30 / S.view.s; let b = null, d = tol, warm = false, done = false;
    for (const j of S.g.joints) {
      const k = Math.hypot(j.x - this.p[0], j.y - this.p[1]); if (k < d) { d = k; b = j; } if (k >= tol || j.q) continue; warm = true; if (!this.began) { mark(); this.began = true; }
      j.heat = (j.heat || 0) + dt / .17; if (j.heat >= 1) { j.q = clamp(1.02 - k / tol * .3, .6, 1); j.heat = 0; done = true; Sound.bead(this.n++); buzz(8); burst('glint', ...toScreen(j.x, j.y), 5, '#ffe9c0', 70); }
    }
    S.hand = b ? { kind: 'sizzle', v: warm ? .75 : .45, hold: 1 } : null; if (b && S.iron && Math.random() < dt * 26) burst('spark', ...S.iron, 2, Math.random() < .5 ? '#ffd27a' : '#ff8a3a', 150);
    if (done) { keep(); S.stats = stats(); if (S.stats.soldered === S.stats.joints) { hint('Every joint is soldered. Hang it up', 3000); Sound.win(); refresh(); } live(); } if (warm || done) joints();
    // only an iron left sitting on a finished joint does any harm
    if (b && b.q && !warm) { this.over = (this.hot === b ? this.over || 0 : 0) + dt; if (this.over > 1.9 && b.q > .6) { b.q = .6; this.over = 0; Sound.bad(); hint('Too hot. That joint has gone lumpy', 1800); keep(); touch(); } } else this.over = 0; this.hot = b;
  }
};
function autoSolder() { mark(); for (const j of S.g.joints) if (!j.q) j.q = .8; keep(); refresh(); Sound.bead(); dock(); hint('Joints finished, at 80%', 2200); }

/* ================= hanging in the light ================= */
const Light = {
  down(x, y, e) { S.byHand = true; this.mode = null; const at = [x * S.view.s + S.view.x, y * S.view.s + S.view.y], l = S.fr && lampAt(...at); if (l && !inShape(outline(S.work.shape), x, y)) { this.mode = 'lamps'; this.to = !(l.man ?? l.on); this.did = new Set([l.i]); poke(...at); } else if (!l && S.fr && !inShape(outline(S.work.shape), x, y) && S.zoom >= .5) { if (thingAt(...at, true)) { const q = thingAt(...at); this.mode = 'play'; this.was = at; this.held_ = q && q.id; if (q) takeHold(q, false); else poke(...at); } } this.held = performance.now(); this.s = [e.clientX, e.clientY]; this.p = [x, y]; this.last = [e.clientX, e.clientY, performance.now()]; this.on = false; S.vel = 0; },
  move(x, y, e) {
    if (!this.s) return; const px = x * S.view.s + S.view.x, py = y * S.view.s + S.view.y; S.lastTouch = S.time;
    if (this.mode === 'lamps') { const l = lampAt(px, py); if (l && !this.did.has(l.i)) { this.did.add(l.i); if ((l.man ?? l.on) !== this.to) { l.man = this.to; strike(l, this.to); buzz(6); } } return; }
    if (this.mode === 'play') { const [ax, ay] = this.was, n = Math.max(1, Math.ceil(Math.hypot(px - ax, py - ay) / 6)); let left = 3; for (let i = 1; i <= n && left; i++) { const q = thingAt(ax + (px - ax) * i / n, ay + (py - ay) * i / n); if (q && q.id !== this.held_) { this.held_ = q.id; takeHold(q, true); left--; } } this.was = [px, py]; return; }
    if (this.mode === 'strum') { const id = pieceAt(S.g, x, y); if (id && id !== this.pane) { this.pane = id; touchPane(x, y, true, .8); } return; }
    if (S.stage === 'night') return; if (!this.on) { if (Math.hypot(e.clientX - this.s[0], e.clientY - this.s[1]) < 9) return; this.on = true; S.intro = 0; this.last = [e.clientX, e.clientY, performance.now()]; }
    const now = performance.now(), dx = e.clientX - this.last[0], dy = e.clientY - this.last[1], span = Math.min(space.clientWidth, 640) / 9, dt = Math.max(4, now - this.last[2]) / 1000; if (!dx && !dy) return;
    S.work.hour = wrap(S.work.hour + dx / span); S.work.season = clamp((S.work.season || 0) - dy / 260, -1, 1); S.vel += (dx / span / dt - S.vel) * .35; this.last = [e.clientX, e.clientY, now]; S.dial = 1.8; S.dirty = true;
  },
  up() { if (!this.s) return; if (this.mode) { this.s = null; this.on = false; this.mode = null; return; } if (!this.on) poke(this.p[0] * S.view.s + S.view.x, this.p[1] * S.view.s + S.view.y); else { if (performance.now() - this.last[2] > 90) S.vel = 0; S.vel = clamp(S.vel, -9, 9); if (S.stage === 'light') touch(); } this.s = null; this.on = false; },
  cancel() { this.s = null; this.on = false; },
  tick(dt) {
    if (this.s && !this.on && !this.mode && performance.now() - this.held > 260 && inShape(outline(S.work.shape), ...this.p)) { this.mode = 'strum'; this.pane = pieceAt(S.g, ...this.p); touchPane(...this.p, true); buzz(14); }
    const w = S.work, before = Math.floor(S.hour); if (!this.on) { if (S.stage === 'night') { w.hour = nightHour(); S.vel = 0; } const cruise = S.stage === 'home' ? S.show.speed : S.run ? .8 : 0; S.vel = cruise + (S.vel - cruise) * Math.exp(-dt * 1.5); if (Math.abs(S.vel) < .004) S.vel = 0; w.hour = wrap(w.hour + S.vel * dt); if (Math.abs(S.vel) > 1.1) S.dial = 1.4; }
    if (S.intro > 0) S.intro = Math.max(0, S.intro - dt / 3.4); const d = wrap(w.hour - S.hour + 12) - 12; S.hour = wrap(S.hour + d * (1 - Math.exp(-dt * (S.intro > 0 ? 1.3 : 8)))); if (S.dial > 0 && !this.on) S.dial = Math.max(0, S.dial - dt * 1.1);
    if (S.stage === 'light' && Math.floor(S.hour) !== before && (S.dial > 0 || S.run)) Sound.hour(Math.floor(S.hour));
    const qh = Math.floor(S.hour * 2); if (qh !== this.qh && (this.on || Math.abs(S.vel) > 1.1)) { const up = S.hour >= 6 && S.hour <= 20; Sound.glide(up ? .25 + .75 * Math.sin((S.hour - 6) / 14 * Math.PI) : .22 * Math.abs(Math.cos((S.hour + 4) % 24 / 10 * Math.PI)), S.sky ? clamp(S.sky.orb[0] * 1.6, -.8, .8) : 0); } this.qh = qh; const c = $('clock'); if (c && c.dataset.t !== clock(S.hour)) c.dataset.t = c.lastChild.textContent = clock(S.hour);
  }
};
const wrap = h => ((h % 24) + 24) % 24;
/* storms: a flash, then the thunder that belongs to it */
function weather(dt) {
  if (S.work.outside !== 'storm' || !(inRoom() || S.stage === 'glass')) { S.flash = 0; return; } S.bolt -= dt; if (S.bolt <= 0) { S.bolt = 9 + Math.random() * 13; S.struck = S.time; S.seed = Math.random(); const near = Math.random(); setTimeout(() => Sound.thunder(near), 300 + (1 - near) * 2400); }
  const t = S.time - (S.struck ?? -99); S.flash = calm.matches ? 0 : Math.min(.9, Math.exp(-t * 5) * .75 + (t > .22 ? Math.exp(-(t - .22) * 4) * .45 : 0)) * (S.stage === 'night' ? .22 : 1); if (S.flash < .004) S.flash = 0;
}
const clock = h => { const m = Math.round(h * 4) * 15, H = Math.floor(m / 60) % 24; return `${H % 12 || 12}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; };

/* ================= pointers: one finger works, two pan and zoom ================= */
const HANDS = { draw: Draw, glass: Glaze, cut: Cut, solder: Solder, light: Light, home: Light, night: Light }, fingers = new Map(); let pinch = null;
const at = e => { const b = space.getBoundingClientRect(); let y = e.clientY - b.top; if (e.pointerType === 'touch' && (S.bench || S.stage === 'solder')) y -= 38; return toPanel(e.clientX - b.left, y); };
space.addEventListener('pointerdown', e => {
  S.calmT = 0; S.lastTouch = S.time; document.body.classList.remove('still'); if (document.body.classList.contains('menu') && !e.target.closest('#menu,#logo')) menu(false); Sound.unlock(); if (S.stage === 'night') wake(); if (e.target.closest('button,#frontUi,#bedUi,#menu') || e.button > 0) return; try { space.setPointerCapture(e.pointerId); } catch (x) {} fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  if (fingers.size === 2) {
    HANDS[S.stage].cancel(); if ((S.stage === 'draw' || S.stage === 'glass') && marks > marksAtTouch) { step(S.undo, []); S.sel = null; }   // the first finger of a pinch was not a brush stroke
    const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v: { ...S.view }, zoom: S.zoom, off: [...S.off] }; return; }
  if (fingers.size === 1) { marksAtTouch = marks; HANDS[S.stage].down(...at(e), e); } S.dirty = true;
});
space.addEventListener('pointermove', e => {
  if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && fingers.size > 1) { const [a, b] = [...fingers.values()], r = space.getBoundingClientRect(), d = Math.hypot(a[0] - b[0], a[1] - b[1]), k = clamp(d / pinch.d * pinch.v.s, 120, 6000) / pinch.v.s, m = [(a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top]; if (inRoom()) { S.zoom = clamp(pinch.zoom * d / pinch.d, .62, 4.5); const g = S.zoom > 1 ? 1 : 0; S.off = [clamp(pinch.off[0] + m[0] + r.left - pinch.m[0], -400, 400) * g, clamp(pinch.off[1] + m[1] + r.top - pinch.m[1], -400, 400) * g]; S.dirty = true; return; } const o = [pinch.m[0] - r.left, pinch.m[1] - r.top]; S.view = { s: pinch.v.s * k, x: m[0] - (o[0] - pinch.v.x) * k, y: m[1] - (o[1] - pinch.v.y) * k }; S.dirty = true; return; }
  if (pinch) return; { const q = S.hand, n = performance.now(); if (q && !q.hold) { const v = Math.hypot(e.clientX - (q.x ?? e.clientX), e.clientY - (q.y ?? e.clientY)) / Math.max(4, n - (q.t || n - 16)); q.v += (Math.min(1, v / .75) - q.v) * .4; } if (S.hand) Object.assign(S.hand, { x: e.clientX, y: e.clientY, t: n }); }
  for (const c of (e.getCoalescedEvents ? e.getCoalescedEvents() : []).concat(e).slice(-12)) HANDS[S.stage].move(...at(c), c); S.dirty = true;
});
const lift = e => { if (!fingers.delete(e.pointerId)) return; if (pinch) { if (!fingers.size) pinch = null; } else HANDS[S.stage][e.type === 'pointercancel' ? 'cancel' : 'up'](); S.dirty = true; };
space.addEventListener('pointerup', lift); space.addEventListener('pointercancel', lift);
space.addEventListener('wheel', e => { e.preventDefault(); if (inRoom()) { S.lastTouch = S.time; S.wheelAt = S.time; S.zoom = clamp(S.zoom * Math.exp(-e.deltaY * .0014), .62, 4.5); if (S.zoom <= 1) S.off = [0, 0]; S.dirty = true; return; } const b = space.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, k = clamp(S.view.s * Math.exp(-e.deltaY * .0014), 120, 6000) / S.view.s; S.view = { s: S.view.s * k, x: x - (x - S.view.x) * k, y: y - (y - S.view.y) * k }; S.dirty = true; }, { passive: false });
for (const n of ['touchstart', 'touchmove']) space.addEventListener(n, e => { if (!e.target.closest('button')) e.preventDefault(); }, { passive: false });
for (const n of ['pointerup', 'click', 'touchend']) document.addEventListener(n, e => { Sound.unlock(); if (n === 'click' && e.target.closest('button')) Sound.tap(); });
for (const n of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(n, e => { if (!e.target.closest('input,img')) e.preventDefault(); });

/* ================= the dock ================= */
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const TOOLS = [['pen', 'Pen', 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4'], ['line', 'Line', 'M5 19L19 5'], ['curve', 'Curve', 'M4 18C6 6 18 6 20 18'], ['circle', 'Circle', 'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0z'], ['move', 'Adjust', 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3'], ['erase', 'Erase', 'M8 20h12M4 14l9-9 7 7-8 8H8z']];
const chips = (key, list, cur) => list.map(([v, t]) => `<button type="button" class="chip" data-${key}="${v}" aria-pressed="${v === cur}">${t}</button>`).join('');
const tip = () => S.bench ? '' : { draw: { pen: S.work.lines.length ? '' : 'Draw lines from edge to edge, or press Draw it for me', line: '', curve: 'Drag a line, then drag it to bend it', circle: 'Drag out from the middle', move: 'Drag a line, or one end of it', erase: 'Tap a line to remove it' }[S.tool], glass: S.stats && !S.stats.glazed ? 'Choose a sheet, then tap or drag across pieces' : '', cut: 'Swipe across the glass to cut it', solder: 'Sweep the iron over the rings', light: '' }[S.stage] || '';
function brief() { const j = JOBS.find(j => j.id === S.work.job); if (!j) return ''; const s = S.stats, ok = j.asks.filter(a => a.ok(S.work, s)).length; return `<details class="brief"${S.briefOpen ? ' open' : ''}><summary>${j.name}: ${ok} of ${j.asks.length} asks met</summary><ul>${asks(j)}</ul></details>`; }
const asks = j => j.asks.map(a => `<li class="${a.ok(S.work, S.stats) ? 'ok' : ''}">${a.text}${a.now ? `<span>${a.now(S.stats)}</span>` : ''}</li>`).join('');
function live() { S.stats = stats(); const e = $('stat'); if (e) e.innerHTML = statLine(); const b = $('panel').querySelector('.brief'); if (b) { S.briefOpen = b.open; b.outerHTML = brief(); } }
const statLine = () => { const s = S.stats; return { draw: `<span><b>${s.n}</b> ${s.n === 1 ? 'piece' : 'pieces'}</span>${S.loose.length ? `<span class="bad"><b>${S.loose.length}</b> loose ${S.loose.length === 1 ? 'end' : 'ends'}, ringed in red</span>` : ''}`, glass: `<span><b>${s.glazed}</b> of ${s.n} glazed</span><span>Glass <b>£${Math.round(s.cost)}</b></span>`, cut: `<span><b>${s.cut}</b> of ${s.n} cut</span>${s.glazed < s.n ? `<span class="bad">${s.n - s.glazed} still need glass</span>` : ''}`, solder: `<span><b>${s.soldered}</b> of ${s.joints} joints</span>`, light: '' }[S.stage] || ''; };
function dock() {
  if (S.stage === 'home') return; const w = S.work, s = S.stats, P = $('panel'), keepX = [...P.querySelectorAll('.row,.cols')].map(e => e.scrollLeft); let h = '';
  if (S.stage === 'draw') h = `<div class="row">${TOOLS.map(([k, n, d]) => `<button type="button" class="tool" data-tool="${k}" aria-pressed="${k === S.tool}">${icon(d)}${n}</button>`).join('')}</div><div class="row"><span class="lab">Repeat</span>${chips('sym', Object.entries(SYMMETRY), S.sym)}</div><div class="row"><button type="button" class="chip go" data-do="magic">Draw it for me</button><button type="button" class="chip" data-do="grid" aria-pressed="${S.grid}">Snap to grid</button><button type="button" class="chip" data-do="clear" ${w.lines.length ? '' : 'disabled'}>Clear lines</button>${S.loose.length ? '<button type="button" class="chip go" data-do="join">Join loose ends</button>' : ''}</div>`;
  if (S.stage === 'glass') h = `<div class="cols">${COLOURS.map(([n, c]) => `<button type="button" data-col="${c}" aria-label="${n}" title="${n}" aria-pressed="${c === S.sheet.c}" style="background:${c}"></button>`).join('')}<label title="Any colour"><input type="color" id="any" value="${S.sheet.c}" aria-label="Any colour"></label></div><div class="row" id="sheets">${Object.entries(TEXTURES).map(([k, t]) => `<button type="button" class="glass" data-tex="${k}" aria-pressed="${k === S.sheet.t}" title="${t.note}"><canvas></canvas>${t.name}</button>`).join('')}</div><div class="row"><button type="button" class="chip" data-do="pick" aria-pressed="${S.pickUp}">Pick up</button><button type="button" class="chip" data-do="twin" aria-pressed="${S.twin && S.sym !== 'none'}" ${S.sym === 'none' ? 'disabled' : ''}>Match repeats</button><button type="button" class="chip" data-do="fill">Fill the gaps</button><button type="button" class="chip" data-do="surprise">Surprise me</button><button type="button" class="chip" data-do="table" aria-pressed="${!!S.table}">Light table</button></div>`;
  if (S.stage === 'cut') h = S.bench ? `<div class="two"><button type="button" data-do="unbench">Whole window</button><button type="button" class="go" data-do="next" ${S.bench.snap && nextUncut() ? '' : 'disabled'}>Next piece</button></div>` : `<div class="two"><button type="button" data-do="autocut" ${s.cut < s.glazed ? '' : 'disabled'}>Cut the rest for me</button><button type="button" class="go" data-do="next" ${nextUncut() ? '' : 'disabled'}>Cut one by hand</button></div>`;
  if (S.stage === 'solder') h = `<div class="row"><span class="lab">Join with</span>${chips('came', [['lead', 'Lead came'], ['foil', 'Copper foil']], w.came)}</div><div class="row"><span class="lab">Finish</span>${chips('patina', [['antique', 'Antique'], ['bright', 'Bright'], ['black', 'Black'], ['copper', 'Copper']], w.patina)}</div><div class="row"><span class="lab">Weight</span>${[0, .25, .5, .75, 1].map((v, i) => `<button type="button" class="chip bar" data-w="${v}" aria-pressed="${Math.abs(v - w.width) < .13}" aria-label="${['Finest', 'Fine', 'Medium', 'Heavy', 'Heaviest'][i]} line"><i style="height:${3 + v * 11}px"></i></button>`).join('')}</div><div class="two"><button type="button" data-do="autosolder" ${s.soldered < s.joints ? '' : 'disabled'}>Solder the rest for me</button><button type="button" class="go" data-do="hang">Hang it up</button></div>`;
  if (S.stage === 'light') {
    const j = JOBS.find(j => j.id === w.job), rooms = S.tab === 'room', list = rooms ? Object.entries(ROOMS) : Object.entries(VIEWS).map(([k, v]) => [k, v.name]), key = rooms ? 'room' : 'outside', first = rooms ? 0 : Object.keys(ROOMS).length, tiles = Object.keys(ROOMS).length + Object.keys(VIEWS).length;
    h = `<div class="row tabs"><button type="button" class="chip" data-tab="room" aria-pressed="${rooms}">Room</button><button type="button" class="chip" data-tab="outside" aria-pressed="${!rooms}">Outside</button><button type="button" class="chip time" id="clock" data-do="run" aria-pressed="${S.run}" aria-label="Let the day run">${icon(S.run ? 'M8 5v14M16 5v14' : 'M7 4l13 8-13 8z')}<span>${clock(S.hour)}</span></button>${j ? '<button type="button" class="chip go" data-do="deliver">Deliver it</button>' : ''}</div><div class="row">${list.map(([k, n], i) => `<button type="button" class="tileb" data-${key}="${k}" aria-pressed="${k === w[key]}"><i style="background-position:${(i + first) / (tiles - 1) * 100}% 0;background-size:${tiles * 100}% auto"></i>${n}</button>`).join('')}</div>`;
  }
  $('stat').innerHTML = statLine(); P.innerHTML = `${S.stage === 'light' ? '' : brief()}${h}`; P.querySelectorAll('.row,.cols').forEach((e, i) => e.scrollLeft = keepX[i] || 0); if (S.stage === 'glass') swatches();
}
let swT = 0; function swatches() { clearTimeout(swT); swT = setTimeout(() => { const l = [...$('panel').querySelectorAll('[data-tex]')].map(b => [b.firstElementChild, { t: b.dataset.tex, c: S.sheet.c, a: 0 }]); if (l.length && Render.lastSky) { Render.swatches(l); S.dirty = true; } }, 30); }

/* a frame of lines to start from, for anyone who would rather colour than rule. Each press deals a different kind */
const MAGIC = ['sunburst', 'diamonds', 'waves', 'shards', 'rings', 'quilt', 'petals'];
function magic() {
  const w = S.work, a = A(), edge = outline(w.shape), cx = a / 2, R = Math.random, inside = (x, y) => inShape(edge, x, y), out = [], wide = Math.max(a, 1);
  // keep the parts of a path that lie in the frame, ending exactly on its edge
  const meet = (p, q) => { let [ax, ay] = p, [bx, by] = q; for (let i = 0; i < 14; i++) { const mx = (ax + bx) / 2, my = (ay + by) / 2; if (inside(mx, my)) { ax = mx; ay = my; } else { bx = mx; by = my; } } return [ax, ay]; };
  const clip = pts => { let run = null; pts.forEach((q, i) => { const on = inside(...q); if (on) { if (!run) { run = []; if (i) run.push(...meet(q, pts[i - 1])); } run.push(...q); } else if (run) { run.push(...meet(pts[i - 1], q)); if (run.length > 5) out.push(run); run = null; } }); if (run && run.length > 5) out.push(run); };
  const seg = (x0, y0, x1, y1, n = 200) => clip(Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n])), ring = (x, y, r) => clip(Array.from({ length: 181 }, (_, i) => [x + Math.cos(i / 180 * TAU) * r, y + Math.sin(i / 180 * TAU) * r]));
  let kind; do kind = MAGIC[R() * MAGIC.length | 0]; while (kind === S.magic); S.magic = kind;
  if (kind === 'sunburst') { const y0 = R() < .5 ? .5 : .80, n = 8 + (R() * 4 | 0) * 2, a0 = R(), r1 = .09 + R() * .05, two = R() < .6; ring(cx, y0, r1); if (two) ring(cx, y0, r1 * 2.2); for (let i = 0; i < n; i++) { const t = (i + a0) / n * TAU; seg(cx + Math.cos(t) * r1, y0 + Math.sin(t) * r1, cx + Math.cos(t) * 2.4, y0 + Math.sin(t) * 2.4, 400); } }
  if (kind === 'diamonds') { const s = (.17 + R() * .09) * wide, k = .75 + R() * .5; for (let i = -14; i <= 14; i++) { seg(cx + i * s - k, -.5, cx + i * s + k, 1.5, 400); seg(cx + i * s + k, -.5, cx + i * s - k, 1.5, 400); } }
  if (kind === 'waves') { const n = 4 + (R() * 3 | 0), ph = R() * 6, amp = .025 + R() * .03; for (let i = 1; i <= n; i++) clip(Array.from({ length: 301 }, (_, j) => { const x = -.2 + (a + .4) * j / 300; return [x, i / (n + 1) + amp * Math.sin(x * (6 + i) / wide + ph + i * 1.7)]; })); for (let i = 0; i < 3; i++) { const x = a * (.18 + .32 * i + .1 * R()), t = (R() - .5) * .5; seg(x - t, -.2, x + t, 1.2, 300); } }
  if (kind === 'shards') { const n = 6 + (R() * 3 | 0); for (let i = 0; i < n; i++) { const x = cx + (R() - .5) * a * .7, y = .5 + (R() - .5) * .7, t = R() * Math.PI; seg(x - Math.cos(t) * 2.4, y - Math.sin(t) * 2.4, x + Math.cos(t) * 2.4, y + Math.sin(t) * 2.4, 500); } }
  if (kind === 'rings') { const n = 3 + (R() * 2 | 0), dr = .56 * wide / (n + .4), a0 = R(); for (let k = 1; k <= n; k++) ring(cx, .5, k * dr); for (let k = 1; k <= n; k++) { const m = 4 + k * 2; for (let i = 0; i < m; i++) { const t = (i + a0 + (k % 2) * .5) / m * TAU; seg(cx + Math.cos(t) * k * dr, .5 + Math.sin(t) * k * dr, cx + Math.cos(t) * (k === n ? 3 : (k + 1) * dr), .5 + Math.sin(t) * (k === n ? 3 : (k + 1) * dr), k === n ? 400 : 40); } } }
  if (kind === 'quilt') { const rows = 4 + (R() * 3 | 0), h = 1 / rows, cw = (.22 + R() * .12) * wide; for (let r = 1; r < rows; r++) seg(-.2, r * h, a + .2, r * h, 300); for (let r = 0; r < rows; r++) for (let x = (r % 2 ? cw / 2 : 0) + cx % cw - cw * 8; x < a + .2; x += cw) seg(x, r * h, x, (r + 1) * h, 60); }
  if (kind === 'petals') { const m = 6 + (R() * 3 | 0) * 2, r0 = .07, rt = .30 + R() * .08, a0 = R(), at = (r, t) => [cx + Math.cos(t) * r, .5 + Math.sin(t) * r], ro = Math.min(rt + .07, .47 * Math.min(a, 1)); ring(cx, .5, r0); if (ro > rt + .02) ring(cx, .5, ro);
    for (let i = 0; i < m; i++) { const t = (i + a0) / m * TAU, base = at(r0, t), tip = at(rt, t); for (const sd of [-1, 1]) { const c = at(rt * .58, t + sd * Math.PI / m * 1.25); clip(Array.from({ length: 41 }, (_, j) => { const u = j / 40, v = 1 - u; return [v * v * base[0] + 2 * v * u * c[0] + u * u * tip[0], v * v * base[1] + 2 * v * u * c[1] + u * u * tip[1]]; })); } const mid = (i + a0 + .5) / m * TAU; seg(...at(ro > rt + .02 ? ro : rt * .86, ro > rt + .02 ? t : mid), ...at(3, ro > rt + .02 ? t : mid), 400); if (ro > rt + .02) seg(...tip, ...at(ro, t), 12); } }
  if (!out.length) return; mark(); w.lines = out.map(p => ({ p: simplify(p, .0015).map(v => +v.toFixed(4)), s: 'none' })); joinEnds(w); S.sel = null; S.pending = null; rebuild(true); dock(); Sound.line(); hint('Press again for another, or go on to Glass and colour it in', 3600);
}
const ACT = {
  magic,
  join() { mark(); const n = joinEnds(S.work); rebuild(true); dock(); Sound.line(); hint(S.loose.length ? 'Some ends have nothing in reach. Draw on from them' : `Joined ${n} ${n === 1 ? 'end' : 'ends'}`, 2200); },
  grid() { S.grid = !S.grid; dock(); }, clear() { mark(); S.work.lines = []; S.sel = null; rebuild(true); dock(); hint('Lines cleared. Undo brings them back', 2400); },
  pick() { S.pickUp = !S.pickUp; dock(); if (S.pickUp) hint('Tap a piece to copy its glass'); }, twin() { S.twin = !S.twin; dock(); },
  fill() { mark(); let n = 0; for (const p of S.g.pieces) if (p && !p.glass) { p.glass = { ...S.sheet, k: Math.random(), q: 0 }; n++; } keep(); refresh(); live(); Sound.place(); if (!n) hint('No gaps left to fill', 1600); }, surprise,
  autocut: autoCut, unbench: closeBench, next() { const id = nextUncut(); if (id) { S.bench = null; openBench(id); } }, autosolder: autoSolder,
  table() { S.table = !S.table; dock(); }, run() { S.run = !S.run; S.intro = 0; if (!S.run) S.vel = 0; dock(); }, hang() { S.hang = true; go('light'); }, picture, deliver, shelf: () => openShelf()
};
const P0 = () => $('panel').querySelectorAll('.row').forEach(r => r.scrollLeft = 0);
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, w = S.work;
  if (d.tool) { settle(); S.tool = d.tool; S.sel = null; dock(); hint(tip()); } else if (d.sym) { settle(); S.sym = d.sym; dock(); }
  else if (d.col) { S.sheet.c = d.col; S.pickUp = false; dock(); } else if (d.tex) { S.sheet.t = d.tex; S.pickUp = false; dock(); hint(TEXTURES[d.tex].note, 1600); }
  else if (d.came || d.patina) { mark(); if (d.came) w.came = d.came; else w.patina = d.patina; refresh(); dock(); } else if (d.w) { mark(); w.width = +d.w; refresh(); dock(); } else if (d.tab) { S.tab = d.tab; P0(); dock(); } else if (d.room || d.outside) { melt(1100); if (d.room) w.room = d.room; else w.outside = d.outside; w.moodOff = true; tuneIn(); if (d.room) { company(); enter(false); } if (S.touched || Store.works[w.id]) touch(); dock(); Sound.scene({ room: w.room, view: w.outside }); }
  else if (d.stage) go(d.stage); else if (d.do) ACT[d.do](); S.dirty = true;
});
$('panel').addEventListener('input', e => { const v = e.target.value; if (e.target.id === 'any') { S.sheet.c = v; swatches(); } S.dirty = true; });
$('panel').addEventListener('change', e => { if (e.target.id === 'any') dock(); });
$('stages').innerHTML = STAGES.map(([k, n]) => `<button type="button" data-stage="${k}">${n}</button>`).join('');
$('stages').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.stage); });

function go(stage, quiet) {
  S.sceneAt = performance.now();
  const from = S.stage, hung = S.hang; S.hang = false; if (!quiet && S.g && Render.F) melt(stage === 'light' || stage === 'home' || stage === 'night' ? 1500 : 420);
  if (S.stage === 'draw') settle(); if (S.bench) S.bench = null; S.hand = null; S.hand = null; S.sel = null; S.pickUp = false; S.iron = null; fingers.clear(); pinch = null; const was = S.stage; S.stage = stage; document.body.dataset.stage = stage;
  for (const b of $('stages').children) b.setAttribute('aria-current', String(b.dataset.stage === stage)); if (stage !== 'home') $('name').value = S.work.name;
  refresh(); dock(); buttons(); fit(); hint(stage === 'home' ? '' : tip()); S.ins = null; S.bare = false; document.body.classList.remove('bare'); S.run = false; S.vel = 0; if (stage === 'light') { S.intro = 1; S.hour = wrap(S.work.hour - (hung ? 6 : 3.5)); dock(); hint(S.stats.done || S.stats.glazed < S.stats.n ? 'Drag to move the sun. Tap the glass' : 'Drag to move the sun. Still to cut or solder', 3400); if (hung) Sound.dawn(); } if (was === 'home' || stage === 'home') requestAnimationFrame(() => { fit(); }); S.dirty = true;
}
function open(work, stage) { saveNow(); if (S.g && Render.F) melt(1200); S.work = JSON.parse(JSON.stringify(work)); S.g = null; S.undo = []; S.redo = []; S.touched = false; S.sel = null; S.pending = null; const s = S.work.lines.find(l => l.s !== 'none'); S.sym = s ? s.s : 'none'; S.stage = stage; S.canKey = ''; S.pokes = []; rebuild(false); tuneIn(); go(stage, true); if (stage === 'light') enter(); }
/* The front page plays through finished windows, yours among them, each in a place and an hour that suits it. */
const setOf = key => (typeof SETS !== 'undefined' && SETS[key]) || (PATTERNS[key] && { at: PATTERNS[key].at }) || null;
const dress = (w, key) => { const s = setOf(key); if (s && s.at) { w.room = ROOMS[s.at[0]] ? s.at[0] : 'chapel'; w.outside = VIEWS[s.at[1]] ? s.at[1] : 'garden'; w.hour = s.at[2]; w.set = key; w.moodOff = false; } return w; };
/* give the band this window's key, mood and melody. Once you choose your own room or view, the mood follows them but the melody stays. */
function tuneIn() { const w = S.work, s = w.set && setOf(w.set), id = w.set || w.id || 'x'; let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; Sound.setTune({ mood: s && !w.moodOff ? REMOOD[w.set] || s.mood : null, motif: s && s.motif, key: [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5][h % 11], seed: h >>> 5 & 0xffff, fresh: S.stage === 'home' }); S.seed0 = h; if (S.g) company(); }
/* fit for a bedroom: calm moods only, and nothing with teeth */
const UNEASY = ['leviathan', 'teethwood', 'hallway', 'monstera', 'below', 'dragoneye', 'grin', 'bulbs', 'hillhouse', 'curtain', 'slab', 'encore', 'laser', 'duel', 'dominion', 'bayking', 'sandhides', 'machine', 'amber', 'pills'], moodOf = k => REMOOD[k] || (setOf(k) || {}).mood || 'tender', EERIE = ['mystery', 'spooky', 'ominous', 'storm', 'empire', 'neon', 'adventure', 'playful', 'happy'];
/* what may hang at bedtime: only the moods picked for it, and nothing with teeth among the calm ones */
const restful = k => S.night.moods.includes(moodOf(k)) && (!UNEASY.includes(k) || EERIE.includes(moodOf(k)));
const shuffle = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
function exhibit(first, mineToo) {         // a shuffled deck, so nothing repeats until everything has been shown
  const last = S.show && S.show.key, quiet = S.stage === 'night', ok = k => !quiet || restful(k), order = l => { if (!quiet) return l; if (!S.night.shuffle) return l.sort((a, b) => S.night.moods.indexOf(moodOf(b)) - S.night.moods.indexOf(moodOf(a))); const n = {}, at = new Map(l.map(k => [k, (n[moodOf(k)] = (n[moodOf(k)] || 0) + 1) + Math.random() * .95])); return l.sort((a, b) => at.get(b) - at.get(a)); }; /* every mood gets its turn, however many windows it has */ const pool = poolKeys() || Object.keys(PATTERNS); /* the loved ones or a playlist, when one is chosen */ if (!S.deck.length || quiet !== !!S.deckNight) { S.deckNight = quiet; S.deck = order(shuffle(pool).filter(k => k !== last && ok(k))); if (!S.deck.length) S.deck = shuffle(pool).filter(ok); if (!S.deck.length) S.deck = shuffle(pool); } const n = S.show ? S.show.n + 1 : 0, mine = Object.values(Store.works).filter(w => w.glass.length > 3).sort((a, b) => b.at - a.at).slice(0, 5), own = mineToo && !poolKeys() && mine.length && n % 3 === 2 ? mine[(n / 3 | 0) % mine.length] : null; let w, key = null;
  if (own) w = JSON.parse(JSON.stringify(own)); else { key = first || S.deck.pop(); S.deck = S.deck.filter(k => k !== key); demos[key] = demos[key] || fromPattern(key, 560); w = dress(JSON.parse(JSON.stringify(demos[key])), key); w.season = 0; }
  S.show = { n, key, own: own && own.id, t: 0, speed: .16 }; S.work = w; S.hour = w.hour; S.vel = S.show.speed; S.g = null; S.pul = []; S.canKey = ''; S.fx = []; S.pokes = []; S.tugs = []; S.tones = []; S.sceneAt = performance.now(); $('now').textContent = w.name; loveUi(); tuneIn(); enter();
}
const demos = {};
function front() { saveNow(); S.undo = []; S.redo = []; S.touched = false; const had = S.g && Render.F; if (had) melt(1300); S.stage = 'home'; exhibit(S.pin && S.show && S.show.key ? S.show.key : S.show ? null : 'rose', !S.pin); rebuild(false); go('home', true); const last = Object.values(Store.works).sort((a, b) => b.at - a.at)[0]; $('resume').hidden = !last; $('resume').onclick = () => open(Store.works[last.id] || last, 'light'); frontCounts(); }
function nextExhibit(asked) { melt(asked ? 1100 : S.stage === 'night' ? 6000 : 2400); exhibit(null, !asked); if (asked) S.show.t = -10; rebuild(false); Sound.scene({ room: S.work.room, view: S.work.outside }); }
/* everything the next scene needs, fetched and compiled while this one is still up */
const wideScreen = () => { const { w, h } = box(); return w / h > .62; };
function makeReady(k) { const p = setOf(k); if (!p) return; const seed = seedOf(k); Sound.warm(p.at[0], p.at[1], seed >>> 5 & 0xffff, REMOOD[k] || p.mood); S.next = { key: k, args: [p.at[0], lampsFor(p.at[0], seed, (PATTERNS[k] || {}).shape, p.at[1], k)[0], wideScreen() && !!roomArt(p.at[0]).side, p.at[1]] }; Render.prepare(...S.next.args); setTimeout(() => { demos[k] = demos[k] || fromPattern(k, 560); }, 400); }
const nextIsReady = () => !S.next || Render.prepared(...S.next.args);
function frontCounts() { const n = Object.keys(Store.works).length, t = Object.values(Store.stars).reduce((a, b) => a + b, 0); $('count').textContent = n ? `${n} ${n === 1 ? 'window' : 'windows'}` : 'Nothing saved yet'; $('rank').textContent = rank(t); if (S.stage === 'home' && n && $('resume').hidden) { const last = Object.values(Store.works).sort((a, b) => b.at - a.at)[0]; $('resume').hidden = false; $('resume').onclick = () => open(Store.works[last.id] || last, 'light'); } }
const rank = t => RANKS.filter(r => t >= r[0]).pop()[1];

const dlg = $('sheet'), inn = $('sheetIn'); const CLOSE = `<button type="button" class="ic" data-close aria-label="Close">${icon('M6 6l12 12M18 6L6 18')}</button>`;
/* ================= the nightstand: a dim window, the real time, and a slow goodnight ================= */
const pad2 = n => String(n).padStart(2, '0'); let held = null, film = null, held2 = false;
async function stayAwake(on) {
  try { if (!on) { if (held) held.release(); held = null; if (film) { film.pause(); film.remove(); film = null; } held2 = false; return true; } if (navigator.wakeLock) { held = await navigator.wakeLock.request('screen'); held2 = true; return true; } } catch (e) {}
  // browsers that refuse the request often still stay awake for a playing video, so give them a tiny one
  try { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); let k = 0; film = document.createElement('video'); film.muted = true; film.playsInline = true; film.setAttribute('aria-hidden', 'true'); film.style.cssText = 'position:fixed;width:2px;height:2px;opacity:.01;pointer-events:none;bottom:0;left:0'; film.srcObject = c.captureStream(1); document.body.append(film); const beat = () => { if (!film) return; x.fillStyle = k++ % 2 ? '#000' : '#010101'; x.fillRect(0, 0, 16, 16); setTimeout(beat, 1000); }; beat(); await film.play(); } catch (e) {} held2 = false; return false;
}
const clockText = n => S.pref.h24 ? `${pad2(n.getHours())}:${pad2(n.getMinutes())}` : `${n.getHours() % 12 || 12}:${pad2(n.getMinutes())}`;
/* with the timer running the sun can go down with it; otherwise it keeps the real time. A morning call brings it up again */
function nightHour() { const N = S.night, n = new Date(), real = n.getHours() + n.getMinutes() / 60 + n.getSeconds() / 3600; if (N.rise > 0) return 5 + 2.6 * N.rise; if (!N.on) return N.mins && N.sun ? 18.7 : real; if (N.mins && N.sun) return 18.7 + 4.3 * Math.min(1, 1 - Math.max(0, N.left) / (N.mins * 60)); return real; }
function bed() {
  const N = S.night; menu(false); S.deck = []; N.on = false; N.rise = 0; N.view = ''; N.left = N.mins * 60; if (S.stage === 'home') { S.stage = 'night'; if (!setOf(S.show.key || '') || !restful(S.show.key)) { melt(1500); exhibit(null, false); rebuild(false); } S.stage = 'home'; } N.next = N.every * 60; go('night'); S.hour = nightHour(); Sound.bedside = true; Sound.bedMoods = N.moods; Sound.sample = null; N.trying = ''; Render.q = 1; avg = 16; Sound.hushTo(1, .5); bedUi(); wake(true);
}
function sleepNow() { const N = S.night; N.on = true; N.left = N.mins * 60; N.next = N.every * 60; for (const c of S.can) c.man = null; Store.writeLocal(); bedUi(); document.body.classList.remove('awake'); stayAwake(true).then(ok => { if (!ok && S.stage === 'night') hint('If your screen turns off by itself, set auto-lock to Never tonight', 6000); }); try { const r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
function unbed() { Sound.bedside = false; Sound.hushTo(1, 1); stayAwake(false); S.night.on = false; S.night.rise = 0; $('shade').style.opacity = 0; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); front(); }
let uiT = 0; function wake(stay) { document.body.classList.add('awake'); clearTimeout(uiT); if (!stay && S.night.on) uiT = setTimeout(() => document.body.classList.remove('awake'), 7000); }
function bedUi() {
  if (S.night.view === 'moods' && !S.night.on) return moodUi(); const N = S.night, set = (k, list, cur) => list.map(([v, t]) => `<button type="button" class="chip" data-${k}="${v}" aria-pressed="${v === cur}">${t}</button>`).join(''), row = (t, h) => `<div class="setrow"><span>${t}</span><div>${h}</div></div>`, more = $('bedSet').querySelector('details'), openMore = more && more.open;
  $('bedSet').innerHTML = N.on ? `<div class="setrow pair"><button type="button" class="chip" data-bed="more10">10 more minutes</button><button type="button" class="chip" data-bed="next">Another window</button><button type="button" class="chip" data-bed="options">Options</button><button type="button" class="chip go" data-bed="up">Get up</button></div>`
    : `<h2>Goodnight</h2>${row('Sleep timer', set('mins', [[0, 'Off'], [10, '10'], [20, '20'], [30, '30'], [45, '45'], [60, '60'], [90, '90 min']], N.mins))}${N.mins ? row('As it runs down', [['lamps', 'Candles go out'], ['sun', 'Sun goes down'], ['music', 'Sound fades'], ['fade', 'Screen dims']].map(([k, t]) => `<button type="button" class="chip" data-flag="${k}" aria-pressed="${N[k]}">${t}</button>`).join('')) : ''}
    <button type="button" class="moodline" data-bed="moods"><span>Moods</span><b>${moodSum()}</b><i aria-hidden="true">›</i></button>
    ${row('Listen to', set('ears', [['all', 'Music and place'], ['music', 'Music'], ['place', 'Place'], ['none', 'Nothing']], N.ears || 'all'))}<details${openMore ? ' open' : ''}><summary>More</summary>${row('New window', set('every', [[0, 'Stay on this'], [5, '5 min'], [12, '12 min'], [30, '30 min']], N.every))}${row('Brightness', set('dim', [[.2, 'Soft'], [.45, 'Low'], [.72, 'Lowest']], N.dim))}${row('Clock', `<button type="button" class="chip" data-flag="clock" aria-pressed="${N.clock}">${N.clock ? 'Shown' : 'Hidden'}</button><button type="button" class="chip" data-bed="h24" aria-pressed="${S.pref.h24}">24 hour</button>`)}${row('Wake to a sunrise', `<input id="wakeAt" type="time" value="${esc(N.wake)}" aria-label="Wake time">${N.wake ? '<button type="button" class="chip" data-bed="nowake">No alarm</button>' : ''}`)}</details>
    <div class="setrow pair"><button type="button" class="chip" data-bed="next">Another window</button><button type="button" class="chip" data-bed="up">Get up</button><button type="button" class="chip go" data-bed="sleep">Begin</button></div>`;
  $('bedClock').hidden = !N.clock || !N.on; if ($('wakeAt')) $('wakeAt').onchange = e => { N.wake = e.target.value; Store.writeLocal(); bedUi(); }; hearing();
}
const moodList = BED_MOODS.flatMap(g => g[1]), moodSum = () => { const n = moodList.filter(m => S.night.moods.includes(m[0])).map(m => m[1]); return (n.length > 3 ? n.slice(0, 2).join(', ') + ` and ${n.length - 2} more` : n.join(', ')) + (n.length > 1 && S.night.shuffle ? ', shuffled' : ''); };
/* pick tonight's moods. Switching one on shows it at once, so there are no surprises later */
function moodUi() {
  const N = S.night, top = $('bedSet').scrollTop, many = k => Object.keys(PATTERNS).filter(p => moodOf(p) === k).length;
  $('bedSet').innerHTML = `<h2>Tonight's moods</h2><p class="soft">Press shuffle to see and hear a mood, and again for another window from it. Switch on the ones you want tonight. All of them play slower and softer at bedtime.</p>${BED_MOODS.map(([g, l]) => `<h3>${g}</h3><div class="moods">${l.map(([k, n, d]) => `<div class="mood"><button type="button" data-mood="${k}" aria-pressed="${N.moods.includes(k)}"><i></i><span><b>${n}</b>${d}</span><small>${many(k)} ${many(k) === 1 ? 'window' : 'windows'}</small></button><button type="button" class="try" data-try="${k}" aria-label="Shuffle ${n}: show a window from it" aria-pressed="${N.trying === k}">${icon('M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z')}</button></div>`).join('')}</div>`).join('')}
    <div class="setrow pair stick"><button type="button" class="chip" data-flag="shuffle" aria-pressed="${N.shuffle}">Shuffle</button><button type="button" class="chip" data-bed="dice">Surprise me</button><button type="button" class="chip go" data-bed="moodsdone">Done</button></div>`; $('bedSet').scrollTop = top; $('bedClock').hidden = true;
}
function showMood(k, any) { const l = shuffle(Object.keys(PATTERNS)).filter(p => moodOf(p) === k && (any ? !UNEASY.includes(p) || EERIE.includes(k) : restful(p)) && p !== (S.show || {}).key); if (!l.length && moodOf((S.show || {}).key || '') === k) return; melt(900); exhibit(l[0] || Object.keys(PATTERNS).find(p => moodOf(p) === k), false); rebuild(false); Sound.scene({ room: S.work.room, view: S.work.outside }); }
function setMoods(l) { S.night.moods = moodList.map(m => m[0]).filter(k => l.includes(k)); Sound.bedMoods = S.night.moods; S.deck = []; S.next = null; Store.writeLocal(); }
/* what the bedroom listens to, on top of the usual volumes */
function hearing() { const e = S.stage === 'night' ? S.night.ears || 'all' : 'all'; Sound.setVol('bedMusic', e === 'place' || e === 'none' ? 0 : 1); Sound.setVol('bedPlace', e === 'music' || e === 'none' ? 0 : 1); }
function bedside(dt) {
  const N = S.night, n = new Date(), t = clockText(n); if ($('bedTime').textContent !== t) { $('bedTime').textContent = t; $('bedDay').textContent = n.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }); const a = n.getMinutes(); $('bedClock').style.transform = `translate(${Math.sin(a * 1.3) * 7}px,${Math.cos(a * .9) * 6}px)`; }
  // a sunrise over the last ten minutes before the time asked for
  let rise = 0; if (N.on && N.wake) { const [h, m] = N.wake.split(':').map(Number), left = ((h * 60 + m - n.getHours() * 60 - n.getMinutes() - n.getSeconds() / 60) % 1440 + 1440) % 1440; if (left <= 10) rise = Math.max(.02, 1 - left / 10); else if (left > 1410 && N.rise > 0) rise = 1; } if (rise >= .99 && !(N.rise >= .99)) { Sound.dawn(); wake(true); } N.rise = rise;
  const timed = N.on && N.mins > 0; if (timed && N.left > 0) { N.left -= dt; if (N.left <= 0) for (const c of S.can) c.man = null; } const k = timed ? Math.max(0, N.left / (N.mins * 60)) : 1;
  $('bedLeft').textContent = rise ? 'Good morning' : timed ? N.left > 0 ? `${Math.ceil(N.left / 60)} min left` : 'Goodnight' : ''; if (N.on) Sound.hushTo(rise ? .15 + .85 * rise : timed && N.music ? Math.min(1, k * 1.5) ** 1.3 : 1, 3);
  const gone = 1 - k, dim = rise ? N.dim * (1 - rise) : clamp(N.dim + (N.fade ? gone * gone * (.93 - N.dim) : 0), 0, .93), up = document.body.classList.contains('awake'); $('shade').style.opacity = up ? Math.min(dim, .28) : dim; if (N.on && N.every && !rise && !(timed && N.left <= 0) && !up && (N.next -= dt) <= 0) { N.next = N.every * 60; nextExhibit(false); }
}
$('bedUi').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; wake(!S.night.on); const d = b.dataset, N = S.night;
  if (d.try) { N.trying = d.try; Sound.sample = d.try; showMood(d.try, true); buzz(8); return bedUi(); }   // every press deals another window from that mood
  if (d.mood) { const on = N.moods.includes(d.mood); N.trying = on ? '' : d.mood; Sound.sample = on ? null : d.mood; if (on && N.moods.length === 1) { hint('Keep at least one mood on', 1800); return; } setMoods(on ? N.moods.filter(k => k !== d.mood) : [...N.moods, d.mood]); if (!on) showMood(d.mood); else if (moodOf((S.show || {}).key || '') === d.mood) showMood(N.moods[Math.random() * N.moods.length | 0]); buzz(8); return bedUi(); }
  if (d.bed === 'dice') { N.trying = ''; Sound.sample = null; const l = shuffle(moodList.map(m => m[0])).slice(0, 2 + Math.random() * 3 | 0); setMoods(l); showMood(l[0]); return bedUi(); }
  if (d.bed === 'moods') { N.view = 'moods'; bedUi(); $('bedSet').scrollTop = 0; return; } if (d.bed === 'moodsdone') { N.view = ''; N.trying = ''; Sound.sample = null; if (!N.moods.includes(moodOf((S.show || {}).key || ''))) showMood(N.moods[Math.random() * N.moods.length | 0]); bedUi(); $('bedSet').scrollTop = 0; return; } if (d.flag === 'shuffle') { S.deck = []; S.next = null; } if (d.mins) { N.mins = +d.mins; N.left = N.mins * 60; } if (d.every) { N.every = +d.every; N.next = N.every * 60; } if (d.dim) N.dim = +d.dim; if (d.flag) N[d.flag] = !N[d.flag]; if (d.ears) N.ears = d.ears; if (d.bed === 'h24') S.pref.h24 = !S.pref.h24; if (d.bed === 'nowake') N.wake = '';
  if (d.bed === 'next') { N.next = N.every * 60; nextExhibit(true); } if (d.bed === 'more10') { if (N.mins) { N.left += 600; N.mins = Math.max(N.mins, N.left / 60); } else { N.mins = 10; N.left = 600; } } if (d.bed === 'options') N.on = false; if (d.bed === 'sleep') return sleepNow(); if (d.bed === 'up') { hearing(); return unbed(); } Store.writeLocal(); bedUi();
});

/* ================= the name is the menu ================= */
function menu(on) { const b = document.body.classList; if (b.contains('menu') === on) return; b.toggle('menu', on); $('logo').setAttribute('aria-expanded', String(on)); $('menu').inert = !on; S.calmT = 0; if (on) Sound.drop(); }
$('logo').onclick = () => menu(!document.body.classList.contains('menu')); $('menu').inert = true; $('menu').addEventListener('click', e => { if (e.target.closest('button')) setTimeout(() => menu(false), 250); });
function openSettings() {
  const P = S.pref, V = Sound.vol, range = (k, t, v) => `<label class="sl"><span>${t}</span><input type="range" min="0" max="1" step=".05" value="${v}" data-vol="${k}"></label>`, pick = (k, t, list) => `<div class="setrow"><span>${t}</span><div>${list.map(([v, n]) => `<button type="button" class="chip" data-pref="${k}" data-v="${v}" aria-pressed="${String(P[k]) === String(v)}">${n}</button>`).join('')}</div></div>`;
  sheetOpen(`<div class="top"><h2>Settings</h2>${CLOSE}</div><h3>Sound</h3>${range('music', 'Music', V.music)}${range('place', 'Surroundings', V.place)}${range('touch', 'Touches', V.touch)}<h3>Look</h3>${pick('haze', 'Air', [[0, 'Clear'], [.3, 'Soft'], [1, 'Dreamy']])}${pick('detail', 'Picture', [['auto', 'Automatic (' + { phone: 'phone', tablet: 'tablet', desk: 'computer' }[(S.pref.detail === 'auto' ? device() : 'desk')] + ')'], ['quality', 'Quality'], ['performance', 'Performance']])}<p class="speed" id="pace">${Pace.say()}</p><h3>Front page</h3>${pick('every', 'New window', [[18, '18 sec'], [30, '30 sec'], [60, '1 min'], [0, 'Only when I ask']])}<h3>Phone</h3>${pick('buzz', 'Vibration', [[true, 'On'], [false, 'Off']])}${pick('h24', 'Clock', [[false, '12 hour'], [true, '24 hour']])}
    <details><summary>Credits</summary><p>Instruments recorded by Versilian Studios (VCSL and VSCO 2 Community Edition), given to the public domain.</p><p>Places: birds by kvgarlic, stream by gluckose, wind by felix.blume (CC0). Crickets by Lisa Redfern, fireplace by ezwa (public domain). Used under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY</a>: <a href="https://freesound.org/people/alex36917/sounds/524605/" target="_blank" rel="noopener">rain by alex36917</a>, <a href="https://freesound.org/people/digifishmusic/sounds/41739/" target="_blank" rel="noopener">storm by Digifish music</a>, <a href="https://freesound.org/people/Luftrum/sounds/48412/" target="_blank" rel="noopener">waves by Luftrum</a>, <a href="https://freesound.org/people/gezortenplotz/sounds/44796/" target="_blank" rel="noopener">city by gezortenplotz</a>. All were trimmed and looped for this game.</p></details>`);
}
inn.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.vol; if (k) { Sound.setVol(k, +e.target.value); if (Sound.muted) $('sound').click(); Store.writeLocal(); } });
inn.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.vol === 'touch') Sound.touchThing(1, 0); });
inn.addEventListener('click', e => { const b = e.target.closest('[data-pref]'); if (!b) return; const k = b.dataset.pref, v = b.dataset.v; S.pref[k] = v === 'true' ? true : v === 'false' ? false : isNaN(v) ? v : +v; if (k === 'haze') Render.haze = S.pref.haze; if (k === 'detail') Pace.apply(); for (const x of b.parentNode.children) x.setAttribute('aria-pressed', String(x === b)); Store.writeLocal(); if (k === 'buzz') buzz(12); S.dirty = true; });
$('settings').onclick = openSettings;

/* ================= sheets that slide up ================= *//* ================= sheets that slide up ================= */
function sheetOpen(html) { inn.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
/* ---- loved windows and playlists: kept with the other preferences, and the front page can deal from any one of them ---- */
const loved = () => S.pref.loved || (S.pref.loved = []), lists = () => S.pref.lists || (S.pref.lists = []), real = l => (l || []).filter(k => PATTERNS[k]);
const poolKeys = () => { const f = S.pref.from, p = real(f === 'loved' ? loved() : f && f !== 'all' ? (lists().find(l => l.id === f) || {}).keys : null); return p.length ? p : null; };
function loveUi() { const k = S.show && S.show.key, b = $('love'), on = !!k && loved().includes(k), f = S.pref.from, l = lists().find(l => l.id === f), from = poolKeys() ? (f === 'loved' ? 'Loved' : l.name) : ''; b.hidden = !k; b.setAttribute('aria-pressed', String(on)); b.lastElementChild.textContent = on ? 'Loved' : 'Love'; b.setAttribute('aria-label', on ? 'Loved. Press to take it out of your loved windows' : 'Love this window'); $('lists').classList.toggle('on', !!from); $('lists').lastElementChild.textContent = from || 'Lists'; $('lists').setAttribute('aria-label', from ? 'Playlists. Windows are coming from ' + from : 'Your playlists'); }
function redeal() { S.deck = []; S.next = null; Store.writeLocal(); loveUi(); }
function openLists() {
  const k = S.show && S.show.key, L = lists(), f = poolKeys() ? S.pref.from : 'all', esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), src = (v, n, c) => `<button type="button" class="chip" data-pref="from" data-v="${v}" aria-pressed="${f === v}"${c === 0 ? ' disabled' : ''}>${esc(n)}${c == null ? '' : `<small>${c}</small>`}</button>`;
  sheetOpen(`<div class="top"><h2>Playlists</h2>${CLOSE}</div>${k ? `<h3>Put “${esc(PATTERNS[k].name)}” in</h3>${L.length ? `<div class="setrow"><div>${L.map(l => `<button type="button" class="chip" data-list="${l.id}" aria-pressed="${l.keys.includes(k)}">${esc(l.name)}</button>`).join('')}</div></div>` : ''}` : '<h3>A new playlist</h3>'}<form class="newlist"><input name="n" maxlength="22" placeholder="${k ? 'A new playlist for it' : 'Name it'}" aria-label="Name for a new playlist" autocomplete="off" enterkeyhint="done"><button type="submit">Make it</button></form>
    <h3>Windows come from</h3><div class="setrow"><div>${src('all', 'Everything')}${src('loved', 'Loved', real(loved()).length)}${L.map(l => src(l.id, l.name, real(l.keys).length)).join('')}</div></div><p class="soft">Pull the cord for another window from the one you choose. An empty list cannot be chosen.</p>${L.length ? `<details><summary>Remove a playlist</summary><div class="setrow"><div>${L.map(l => `<button type="button" class="chip" data-droplist="${l.id}">Remove ${esc(l.name)}</button>`).join('')}</div></div></details>` : ''}`);
}
$('love').onclick = () => { const k = S.show && S.show.key; if (!k) return; const l = loved(), i = l.indexOf(k); if (i < 0) l.push(k); else l.splice(i, 1); S.calmT = 0; buzz(i < 0 ? [8, 40, 14] : 8); if (S.pref.from === 'loved') { S.deck = []; S.next = null; } Store.writeLocal(); loveUi(); if (i < 0 && l.length === 1) hint('Kept under Lists', 2400); };
$('lists').onclick = () => { S.calmT = 0; openLists(); };
inn.addEventListener('click', e => { const a = e.target.closest('[data-list]'), d = e.target.closest('[data-droplist]'), k = S.show && S.show.key; if (a && k) { const l = lists().find(l => l.id === a.dataset.list); if (!l) return; const i = l.keys.indexOf(k); if (i < 0) l.keys.push(k); else l.keys.splice(i, 1); buzz(8); redeal(); openLists(); } if (d) { S.pref.lists = lists().filter(l => l.id !== d.dataset.droplist); if (S.pref.from === d.dataset.droplist) S.pref.from = 'all'; redeal(); openLists(); } if (e.target.closest('[data-pref=from]')) setTimeout(redeal); });
inn.addEventListener('submit', e => { if (!e.target.classList.contains('newlist')) return; e.preventDefault(); const n = e.target.n.value.trim().slice(0, 22), k = S.show && S.show.key; if (!n) { e.target.n.focus(); return; } if (lists().length >= 24) { hint('That is as many playlists as will fit', 2200); return; } lists().push({ id: 'l' + Date.now().toString(36), name: n, keys: k ? [k] : [] }); buzz([8, 40, 14]); redeal(); openLists(); });
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
const starRow = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'f' : ''}"><path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z"/></svg>`).join('')}</span>`;
function thumb(cv, w, res = 190) {
  const g = partition(w, res), im = new ImageData(g.W, g.H), m = {}; for (const a of w.glass) { const id = pieceAt(g, a.x, a.y); if (id) m[id] = a; }
  const col = g.pieces.map((p, i) => { const a = m[i]; if (!a) return [225, 216, 196]; const c = hexRgb(a.c), d = hexRgb(secondColour(a)), t = TEXTURES[a.t] || {}, k = (t.k || 0) * .35; return c.map((v, j) => (v + (d[j] - v) * k) * 255); });
  const lead = document.createElement('canvas'); lead.width = g.W; lead.height = g.H; const c = lead.getContext('2d'); c.lineWidth = res * .013; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#17131a'; const tr = p => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i] * g.S, p[i + 1] * g.S); c.stroke(); };
  for (let i = 0; i < g.lab.length; i++) { const v = g.lab[i], q = i * 4; if (v) { const k = 1.06 - .22 * ((i / g.W) / g.H) + .05 * Math.sin(i * 12.9898 % 6.28); im.data[q] = col[v][0] * k; im.data[q + 1] = col[v][1] * k; im.data[q + 2] = col[v][2] * k; im.data[q + 3] = 255; } }
  cv.width = g.W; cv.height = g.H; const x = cv.getContext('2d'); x.putImageData(im, 0, 0); x.save(); x.beginPath(); const o = outline(w.shape); for (let i = 0; i < o.length; i += 2) x.lineTo(o[i] * g.S, o[i + 1] * g.S); x.clip(); for (const l of g.lines) tr(l.p); c.lineWidth = res * .03; tr(o); x.drawImage(lead, 0, 0); x.restore();
}
function openNew(job) {
  const j = JOBS.find(j => j.id === job), fix = j && j.asks.some(a => / frame$/.test(a.text)) ? j.shape : null, shapes = Object.entries(SHAPES).filter(([k]) => !fix || k === fix), pats = Object.entries(PATTERNS).filter(([, p]) => !fix || p.shape === fix), ORDER = Object.keys(PATTERNS), group = (kind, title) => { const l = pats.filter(([, p]) => p.kind === kind); return l.length ? `<h3>${title}</h3><div class="tiles">${l.map(([k, p]) => { const i = ORDER.indexOf(k); return `<button type="button" class="tile" data-pat="${k}"><i style="background-position:${(i % 8) / 7 * 100}% ${Math.floor(i / 8) / (Math.ceil(ORDER.length / 8) - 1) * 100}%"></i>${p.name}</button>`; }).join('')}</div>` : ''; };
  sheetOpen(`<div class="top"><h2>${j ? j.name : 'Make a window'}</h2>${CLOSE}</div>${j ? `<p>“${j.brief}”</p>` : ''}<h3>Start with an empty frame</h3><div class="tiles">${shapes.map(([k, s]) => `<button type="button" class="tile" data-shape="${k}"><svg viewBox="-.06 -.06 ${s.A + .12} 1.12" style="stroke-width:.045"><path d="M${outline(k).map(v => v.toFixed(3)).join(' ')}z"/></svg>${s.name}</button>`).join('')}</div>${group('nod', 'Nods to things we love')}${group('simple', 'Quick ones')}${group('more', 'A bit more to them')}${group('grand', 'Showpieces')}`);
  const name = w => { w.job = job || null; if (j) w.name = j.name; return w; };
  inn.querySelectorAll('[data-shape]').forEach(b => b.onclick = () => { dlg.close(); S.tool = 'pen'; const w = name(blank(b.dataset.shape)); open(w, 'draw'); });
  const list = [...inn.querySelectorAll('[data-pat]')]; list.forEach(b => b.onclick = () => { dlg.close(); const w = dress(name(fromPattern(b.dataset.pat)), b.dataset.pat); open(w, 'glass'); touch(); });
}
function openJobs() {
  const t = Object.values(Store.stars).reduce((a, b) => a + b, 0), nx = RANKS.find(r => r[0] > t);
  sheetOpen(`<div class="top"><h2>Commissions</h2>${CLOSE}</div><p>You are ${/^[AEIOU]/.test(rank(t)) ? 'an' : 'a'} <b>${rank(t).toLowerCase()}</b> with ${t} of ${JOBS.length * 3} stars.${nx ? ` ${nx[0] - t} more to make ${nx[1].toLowerCase()}.` : ''} Meet the brief for one star. Cutting and soldering by hand earns the other two.</p>${JOBS.map(j => `<div class="job"><div class="top"><span><b>${j.name}</b><br>${j.who}</span>${starRow(Store.stars[j.id] || 0)}</div><p>“${j.brief}”</p><ul>${j.asks.map(a => `<li>${a.text}</li>`).join('')}</ul><button type="button" class="go" data-job="${j.id}">${Object.values(Store.works).some(w => w.job === j.id) ? 'Continue' : 'Take it on'}</button></div>`).join('')}`);
  inn.querySelectorAll('[data-job]').forEach(b => b.onclick = () => { const w = Object.values(Store.works).filter(w => w.job === b.dataset.job).sort((a, c) => c.at - a.at)[0]; if (w) { dlg.close(); open(w, w.glass.length ? 'glass' : 'draw'); } else openNew(b.dataset.job); });
}
function openShelf() {
  saveNow(); const ws = Object.values(Store.works).sort((a, b) => b.at - a.at);
  sheetOpen(`<div class="top"><h2>My shelf</h2>${CLOSE}</div><p>${ws.length ? Store.state === 'account' ? 'Saved privately to your account.' : 'Saved on this device.' : 'Windows you make are kept here as you work.'}</p><div class="tiles">${ws.map((w, i) => `<div style="position:relative;display:grid"><button type="button" class="tile" data-i="${i}"><canvas></canvas><span></span></button><button type="button" class="ic" data-del="${i}" style="position:absolute;top:0;right:0;background:#211720d0;border-radius:0 10px 0 10px" aria-label="Remove"><svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg></button></div>`).join('')}</div>${ws.length ? '' : '<button type="button" class="go" id="first">Make a window</button>'}`);
  if ($('first')) $('first').onclick = () => openNew();
  const q = [...inn.querySelectorAll('[data-i]')]; q.forEach(b => { b.lastElementChild.textContent = ws[b.dataset.i].name; b.onclick = () => { dlg.close(); open(ws[b.dataset.i], 'light'); }; });
  inn.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Remove?'; b.style.cssText += ';width:auto;padding:0 10px;background:#cf1f45;color:#fff'; return; } const id = ws[b.dataset.del].id; Store.drop(id); if (S.work && S.work.id === id) { S.work.id = newId(); S.touched = false; clearTimeout(saveT); } openShelf(); frontCounts(); });
  (function more() { const b = q.shift(); if (!b || !b.isConnected) return; try { thumb(b.firstElementChild, ws[b.dataset.i]); } catch (e) {} setTimeout(more, 0); })();
}
function deliver() {
  live(); const j = JOBS.find(j => j.id === S.work.job), s = S.stats, miss = j.asks.filter(a => !a.ok(S.work, s));
  if (miss.length || !s.done) { sheetOpen(`<div class="top"><h2>Not ready yet</h2>${CLOSE}</div><ul>${asks(j)}<li class="${s.full ? 'ok' : ''}">Every piece has glass<span>${s.glazed} of ${s.n}</span></li><li class="${s.cut === s.n ? 'ok' : ''}">Every piece is cut<span>${s.cut} of ${s.n}</span></li><li class="${s.soldered === s.joints ? 'ok' : ''}">Every joint is soldered<span>${s.soldered} of ${s.joints}</span></li></ul><button type="button" class="go" data-close>Back to the bench</button>`); return; }
  const n = 1 + (s.craft >= .82) + (s.craft >= .9), before = rank(Object.values(Store.stars).reduce((a, b) => a + b, 0)); Store.star(j.id, n); saveNow(); const after = rank(Object.values(Store.stars).reduce((a, b) => a + b, 0)); Sound.win();
  sheetOpen(`<div class="top"><h2>Delivered</h2>${CLOSE}</div><div class="big">${starRow(n)}</div><p>${j.who} took it away at ${Math.round(s.craft * 100)}% workmanship.${n < 3 ? ` Reach ${n < 2 ? 82 : 90}% for another star by cutting and soldering more of it yourself.` : ' Nobody will find a rough edge on it.'}</p>${before !== after ? `<p><b>You are now ${/^[AEIOU]/.test(after) ? 'an' : 'a'} ${after.toLowerCase()}.</b></p>` : ''}<div class="two" style="padding:0"><button type="button" data-close>Keep looking at it</button><button type="button" class="go" id="moreJobs">More commissions</button></div>`); $('moreJobs').onclick = openJobs;
}
let saver = null;
async function picture() {
  const a = A(), W = a > 1.2 ? 1600 : 1200, H = a > 1.2 ? 1200 : 1500; Render.size(W, H); const f = roomFrame(W, H, { l: 0, t: 0, r: 0, b: 0 }, 1, [0, 0], [0, 0]), sky = skyAt(); wicks(f.o, W, H, { l: 0, t: 0, r: 0, b: 0 }); Render.arrive = 99; Render.drawRoom({ ...f.o, ...light(sky), sky, time: S.time, lamp: lampsOf()[0], side: sideOf(f.o) }); const blob = await new Promise(r => Render.cv.toBlob(r, 'image/png')); S.dirty = true; if (!blob) return;
  const file = (S.work.name.replace(/[^\w -]+/g, '').trim() || 'window') + '.png';
  if (saver) try { await saver.save({ filename: file, data: blob }); hint('Picture saved', 1800); return; } catch (e) {}
  const url = URL.createObjectURL(blob); sheetOpen(`<div class="top"><h2>Your picture</h2>${CLOSE}</div><img alt="Your window"><p>Press and hold the picture, or right-click it, to save it.</p>`); inn.querySelector('img').src = url;
}

/* ================= buttons and keys ================= */
$('another').onclick = () => { const b = $('another'); b.classList.remove('pull'); b.offsetWidth; b.classList.add('pull'); buzz([6, 60, 10]); Sound.cord(); S.calmT = 0; setTimeout(() => nextExhibit(true), calm.matches ? 0 : 230); };
$('take').onclick = () => { const s = S.show; if (s.own && Store.works[s.own]) return open(Store.works[s.own], 'light'); const w = dress(fromPattern(s.key), s.key); open(w, 'glass'); touch(); };
$('bed').onclick = bed;
/* keep this window: nothing changes it but you, and the room plays by itself */
$('keep').onclick = () => { S.pin = !S.pin; const b = $('keep'); b.setAttribute('aria-pressed', String(S.pin)); b.lastElementChild.textContent = S.pin ? 'Staying' : 'Stay'; b.setAttribute('aria-label', S.pin ? 'Staying on this window. Press to let windows change again' : 'Stay on this window'); $('another').classList.toggle('tied', S.pin); S.calmT = 0; S.show.t = 0; S.bars = 1; buzz(S.pin ? [8, 50, 16] : 8); Sound.pin(S.pin); };
$('home').onclick = () => { if (S.bench) closeBench(); else front(); }; $('new').onclick = () => openNew(); $('jobs').onclick = openJobs; $('shelf').onclick = openShelf;
$('undo').onclick = () => { if (S.pending) { S.pending = null; S.dirty = true; hint(tip()); } else step(S.undo, S.redo); }; $('redo').onclick = () => step(S.redo, S.undo); $('fit').onclick = () => { if (S.bench) openBench(S.bench.id); else fit(); };
const ears = () => { $('sound').dataset.ears = Sound.muted ? 'off' : Sound.musicOn ? 'all' : 'quiet'; $('sound').setAttribute('aria-pressed', String(!Sound.muted)); $('sound').setAttribute('aria-label', Sound.muted ? 'Sound is off' : Sound.musicOn ? 'Sound and music are on' : 'Music is off, sounds are on'); };
$('sound').onclick = () => { if (Sound.muted) { Sound.musicOn = true; Sound.mute(false); } else if (Sound.musicOn) { Sound.musicOn = false; } else Sound.mute(true); ears(); hint(Sound.muted ? 'All sound off' : Sound.musicOn ? 'Sound and music on' : 'Music off, sounds stay', 1500); Store.writeLocal(); };
$('eye').onclick = () => { S.bare = !S.bare; document.body.classList.toggle('bare', S.bare); $('eye').setAttribute('aria-pressed', String(S.bare)); S.dirty = true; }; $('snap').onclick = () => picture();
$('name').addEventListener('input', e => { S.work.name = e.target.value || 'Untitled window'; touch(); }); $('name').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input') || dlg.open) return; if (S.stage === 'home') { S.calmT = 0; document.body.classList.remove('still'); if (e.key === 'Escape') menu(false); return; } if (S.stage === 'night') { wake(); if (e.key === 'Escape') unbed(); return; } const k = e.key.toLowerCase(); if (S.stage === 'light' && k.startsWith('arrow')) { e.preventDefault(); if (k === 'arrowleft' || k === 'arrowright') S.work.hour = wrap(S.work.hour + (k === 'arrowright' ? .25 : -.25)); else S.work.season = clamp((S.work.season || 0) + (k === 'arrowup' ? .1 : -.1), -1, 1); S.dial = 1.8; touch(); return; } if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? step(S.redo, S.undo) : step(S.undo, S.redo); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); step(S.redo, S.undo); } else if (S.stage === 'draw' && !e.ctrlKey && !e.metaKey) { const t = { p: 'pen', l: 'line', c: 'curve', o: 'circle', v: 'move', e: 'erase' }[k]; if (t) { settle(); S.tool = t; dock(); hint(tip()); } } });
document.addEventListener('visibilitychange', () => { Sound.sleep(document.hidden); if (!document.hidden && S.stage === 'night' && S.night.on) stayAwake(true); if (document.hidden) { saveNow(); Store.flush(); } }); addEventListener('pagehide', saveNow);

/* ================= loop ================= */
let prev = 0, avg = 16, last = 0, rubbing = '', sceneT = 9;
function frame(now) {
  if (Pace.tick(now)) { requestAnimationFrame(frame); return; } { const rest = S.stage === 'home' && S.time - S.lastTouch > 30 && S.time - S.came > 9 && !fingers.size && S.pref.detail === 'auto' && matchMedia('(pointer: coarse)').matches;      // a phone left showing a window draws half as often: cooler, and kinder to the battery
    const hold = S.stage === 'night' ? 46 : S.pref.detail === 'performance' || Pace.rate > 1 || rest ? 30 : 0; if (hold && now - prev < hold) { requestAnimationFrame(frame); return; } } const gap = now - prev; prev = now; S.mdt = Math.min(.1, gap / 1000); const dt = clamp(gap / 1000, 0, S.stage === 'night' ? .12 : .05); S.time += dt; requestAnimationFrame(frame); if (document.hidden) return;
  Solder.tick(dt); weather(dt); if (inRoom()) { Light.tick(dt); mind(dt); if (S.stage === 'home') { if (!dlg.open && !fingers.size && !document.body.classList.contains('menu') && S.pref.every && !S.pin && S.zoom < 1.05 && S.time - S.lastTouch > 10 && (S.show.t += dt) > S.pref.every && (S.show.t > S.pref.every + 5 || nextIsReady())) nextExhibit(); if ((S.calmT += dt) > 7 && !dlg.open && !document.body.classList.contains('menu')) document.body.classList.add('still'); if (S.time - S.came > 5 && !S.show.warm && S.deck.length) { S.show.warm = 1; const k = S.deck[S.deck.length - 1]; makeReady(k); } } if (S.stage === 'night') bedside(dt); }
  const q = S.hand; if (q) { Sound.rub(q.kind, Math.max(.0, q.v) > .03 ? q.v : 0); if (!q.hold) q.v *= Math.exp(-dt * 7); rubbing = q.kind; } else if (rubbing) { Sound.rub(rubbing, 0); rubbing = ''; }
  if (S.sky && (sceneT += dt) > .3) { sceneT = 0; Sound.scene({ stage: S.stage, room: S.work.room, view: S.work.outside, day: S.sky.day, dark: S.sky.dark, hour: inRoom() ? S.hour : 10.4, sun: inRoom() ? clamp(Math.sin((S.hour - 5.5) / 15 * Math.PI), 0, 1) * (S.hour > 5.5 && S.hour < 20.5 ? 1 : 0) : .7, lift: S.work.season || 0, candles: S.can.length ? S.can.filter(c => c.on).length / S.can.length : 0 }); } Sound.tick(dt);
  if (S.fx.length) { for (const f of S.fx) { f.t += dt; if (f.t < 0) continue; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.kind === 'glint' ? 0 : f.kind === 'smoke' ? 8 : 620) * dt; f.r += f.w * dt; f.vx *= Math.exp(-dt * 1.2); } S.fx = S.fx.filter(f => f.t < f.life); S.dirty = true; } if (S.pul.length) { S.pul = S.pul.filter(p => S.time - p.t < 2.6); S.dirty = true; } if (S.tapped && S.time - S.tapped.t < 2.7) S.dirty = true;
  const b = S.bench;
  if (b && b.snap) { if (b.snap < 1) b.snap = Math.min(1, b.snap + dt * 2.4); for (const c of b.chips) { c.vy += dt * .9; c.x += c.vx * dt; c.y += c.vy * dt; } S.dirty = true; }
  const moving = inRoom() || S.stage === 'solder' || S.stage === 'glass' && !S.table && !calm.matches || S.stage === 'draw' && S.loose.length; if (inRoom() || S.stage === 'glass') Pace.judge(now);
  if (S.dirty || moving && !dlg.open) { S.dirty = false; draw(); Pace.drew = now; Pace.count++; }
}
let booted = false;
function boot(kept) {
  if (booted) return; booted = true; kept = kept || {}; Store.readLocal(); ears();
  try { if (!Render.init($('gl'))) { $('fail').hidden = false; return; } } catch (e) { $('fail').hidden = false; console.error(e); return; }
  Pace.start();
  $('gl').addEventListener('webglcontextlost', e => { e.preventDefault(); Render.ready = false; }); $('gl').addEventListener('webglcontextrestored', () => { Render.B = Render.dt = Render.lt = Render.df = Render.sw = Render.O = Render.et = null; Render.init($('gl')); rebuild(false); S.dirty = true; });
  // nothing is shown until the first room can be drawn whole
  const back = kept.work && valid(kept.work) && kept.stage && kept.stage !== 'home' && kept.stage !== 'night', first = back ? [kept.work.room, kept.work.set || kept.work.id, kept.work.outside] : [setOf('rose').at[0], 'rose', setOf('rose').at[1]]; S.stage = back ? kept.stage : 'home';
  const args = [ROOM_ART[first[0]] ? first[0] : 'chapel', lampsFor(first[0], seedOf(first[1]), back ? kept.work.shape : PATTERNS.rose.shape, first[2], back ? kept.work.set : first[1])[0], wideScreen() && !!roomArt(first[0]).side, VIEWS[first[2]] ? first[2] : 'garden'], from = performance.now(); Render.prepare(...args); for (const k of ['seg', 'bake', 'blur', 'out']) if (!Render.P[k]) Render.soon[k] = Render.start(k);
  (function wait() { if (!Render.prepared(...args) && performance.now() - from < 9000) return setTimeout(wait, 40); opening(kept, back); })();
}
function opening(kept, back) {
  if (back) { open(kept.work, kept.stage); S.touched = true; } else front();
  const ro = new ResizeObserver(() => { if (S.bench) openBench(S.bench.id); else if (S.g) fit(); S.dirty = true; }); ro.observe(space);
  requestAnimationFrame(t => { prev = last = t; frame(t); requestAnimationFrame(() => { S.came = S.time + .01; S.lampsFrom = S.time + .9; document.body.classList.remove('loading'); }); }); Store.connect(); if (window.claude && claude.use) claude.use('downloads').then(d => saver = d).catch(() => {});
}
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ work: S.stage === 'home' || S.stage === 'night' ? null : S.work, stage: S.stage })); if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
}
