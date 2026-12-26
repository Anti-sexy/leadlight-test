/* The conductor. In Left 4 Dead a director watches the players and decides when the music should hold its breath and when it should hit; this one does the same for a quieter game.
   It watches how you play (how much, how steadily, how closely in time), keeps a "heat" from that, and moves the band between five levels:
     0 breath   a held chord and a scrap of the theme        1 stir   the moving part joins
     2 sing     the theme itself, and a bass under it        3 glow   a second voice, light percussion
     4 bloom    earned only: a bar of build, then everything opens at once on the "lift" chords, and falls away to a single instrument
   Left alone, it tells the story by itself, lower and slower. What each mood is made of is in score.js; the recordings are listed in bank.js.
   Pitches are semitones above the key note. The grid is eighths, eight or six to a bar, four bars to a loop. */
Object.assign(Sound, {
  QUAL: { M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], M9: [0, 2, 4, 7], m9: [0, 2, 3, 7], s2: [0, 2, 7], s4: [0, 5, 7, 10], d: [0, 3, 6, 9] },
  VIEW_MOOD: { garden: 'tender', sea: 'deep', winter: 'wonder', storm: 'storm', autumn: 'nostalgic', blossom: 'tender', reef: 'deep', city: 'neon', cosmos: 'cosmic', desert: 'mystery', falls: 'adventure' },
  /* tunes for windows that have none of their own yet */
  TUNES: { sacred: '4---3---5-------4---2---1---0---', tender: '2-4-5---4-2-1---2-4-7-5-4---2---', wonder: '0-2-4-7-6---4---5-7-9-7-5---4---', happy: '0-2-4-4-5-4-2---0-2-4-7-5-4-2-0-', adventure: '0--2-4--5--4-2--0--2-4-7-5------', night: '4-------2-------3-----1---------', mystery: '0-----3-2-------0---5---3-------', spooky: '0---2---1-------0---4---3-2-1---', ominous: '0-------1-------0-----3-1-------', empire: '0---0---0--2-4--0--2-4--3-------', sad: '4-----3-2-------5---4-3-2---1---', storm: '5---4-2-3-------5---7-5-4---0---', playful: '0-4-2-5-4-7---5-0-4-2-5-7-5-4---', neon: '0--4--5-7--5--4-2--4--7-9--7--5-', deep: '2-----4---5-----4---2-----0-----', cosmic: '0-------4-------7-----6-4-------', nostalgic: '4-5-4-2---1-2---4-5-7-5---4-----' },
  /* a room lends one voice of its own to whatever is being played in it */
  COLOUR: { chapel: 'organ', cathedral: 'organ', cottage: 'upright', library: 'piano', bath: 'marimba', gallery: 'vibes', open: 'harp', grotto: 'vibes', greenhouse: 'kalimba', observatory: 'vibes', teahouse: 'zither', attic: 'upright' },
  /* kinds of motion. beats: eighths in a bar; pad, low: how much of each; pace: how it sits against the mood's tempo */
  STYLE: {
    flow: { beats: 8, pad: 1, low: 1, pace: 1 }, lullaby: { beats: 6, pad: .7, low: .8, pace: .95 }, waltz: { beats: 6, pad: .45, low: 1, pace: 1.18 }, solo: { beats: 8, pad: .25, low: .3, pace: .90 }, hymn: { beats: 8, pad: 1.3, low: 1.1, pace: .84 }, canon: { beats: 8, pad: .7, low: .8, pace: .97 },
    pulse: { beats: 8, pad: .75, low: .5, pace: 1.06 }, drone: { beats: 8, pad: .8, low: 1.1, pace: .86 }, weave: { beats: 8, pad: .55, low: .6, pace: 1.04 }, duet: { beats: 8, pad: .7, low: .9, pace: .92 }, bounce: { beats: 8, pad: .6, low: 1, pace: 1 }, creep: { beats: 6, pad: .8, low: .9, pace: 1 },
    stalk: { beats: 8, pad: .9, low: 0, pace: 1 }, march: { beats: 8, pad: .7, low: 0, pace: 1 }, tide: { beats: 6, pad: 1.1, low: 1, pace: 1 }, orbit: { beats: 8, pad: 1, low: 1, pace: 1 }, drive: { beats: 8, pad: .8, low: 0, pace: 1 }, lament: { beats: 6, pad: .8, low: 1, pace: .92 }
  },
  FIGURE: [[0, 2, 3, 4, 5, 4, 3, 2], [0, 2, 4, 3, 5, 3, 4, 2], [0, 3, 4, 5, 6, 5, 4, 3], [0, 2, 3, 5, 4, 2, 3, 5]],
  /* loudness trims, so the players sit level with one another */
  TRIM: { piano: 1.0, upright: .82, harp: 1.0, zither: .72, kalimba: .72, marimba: .95, vibes: .72, chimes: .55, glock: .34, glass: .42, strhi: .62, strmid: .80, cello: .85, pizz: .95, organ: .50, flute: .58, violin: .52, clarinet: .58, bells: .55, horn: .62, trombone: .50, tremhi: .42, tremlo: .40, bass: 1.05, oboe: .42, bassoon: .62, psaltery: .34, epiano: .85, harpsi: .42, timpani: .95, drum: .7, shaker: .22, tree: .22, swell: .16, bowed: .13, gong: .22, boom: .60 },

  musicOn: true, bedMoods: null, onNote: null, onReward: null, onBeat: null, onTone: null, onMoment: null, hush: 1, bedside: false,
  tune: { n: 0, at: 0, kept: [], panes: [], chord: [0, 7, 12, 16], root: 0, key: 0, mood: null, motif: null, own: null, next: null, energy: 0, last: -99, taps: [], replies: [], flourish: -99, cascade: false, level: 0, heat: 0, plan: null, since: 0, bar: 0, b: 0, loop: 0, beats: 8, groove: 0 },

  hz(semi) { return 146.83 * Math.pow(2, (semi + this.tune.key) / 12); },
  isNight() { const h = this.place_.hour ?? 10; return h >= 20.6 || h < 5.2; },
  moodName(m) { const v = this.place_.view; let n = m || this.VIEW_MOOD[v] || (VIEWS[v] || {}).mood || 'tender'; if (this.bedside && this.bedMoods && !this.bedMoods.includes(n) && n !== this.sample) n = this.bedMoods.includes('night') ? 'night' : this.bedMoods[0]; return SCORE[n] ? n : 'tender'; },
  feel() { const T = this.tune, name = this.moodName(T.mood), m = SCORE[name], seed = T.seed || 0; return { ...m, name, beat: m.beat || 0, bpm: m.bpm * (this.isNight() ? .96 : 1) * (.94 + .12 * ((seed % 17) / 16)) * (this.STYLE[T.kind] || this.STYLE.flow).pace * (.97 + .06 * (this.place_.sun ?? .5)) * (T.lean || 1) * (this.bedside ? m.bpm > 80 ? .80 : .92 : 1) * (T.rit || 1) }; },
  castFor(room, seed, mood) { const M = SCORE[mood] || SCORE.tender, at = (l, k) => l[Math.floor(seed / k) % l.length]; let fig = at(M.fig, 1), sing = at(M.sing, 3), gem = at(M.gem, 7); const own = this.COLOUR[room]; if (own && seed % 5 < 2 && !['spooky', 'ominous', 'empire', 'cosmic', 'neon'].includes(mood)) fig = own === 'organ' ? 'harp' : own; if (gem === fig) gem = M.gem.find(g => g !== fig) || 'chimes'; if (sing === fig) sing = M.sing.find(g => g !== fig) || 'flute'; return { fig, sing, gem, low: at(M.low, 11), second: M.sing.find(g => g !== sing && g !== fig) || 'clarinet', pad: M.pad, drums: M.drums || null, air: M.air || [] }; },
  band() { const T = this.tune, r = T.room || this.place_.room, k = r + T.seed + this.moodName(T.mood); if (!T.cast || T.castOf !== k) { T.castOf = k; T.cast = this.castFor(r, T.seed || 0, this.moodName(T.mood)); } return T.cast; },
  style() { const T = this.tune, n = this.moodName(T.mood), k = n + T.seed + T.bump; if (T.styleOf !== k) { T.styleOf = k; const l = SCORE[n].kinds; T.kind = l[(Math.floor((T.seed || 0) / 13) + (T.bump || 0)) % l.length]; } return T.kind; },
  degree(i) { const sc = this.feel().sc; return sc[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5) + 12; },
  /* nudge a note off anything it would grate against in the chord of the moment */
  fit(semi) { const pc = this.tune.chord.map(c => ((c % 12) + 12) % 12), s = ((semi % 12) + 12) % 12; if (pc.includes(s)) return semi; if (pc.includes((s + 1) % 12)) return semi + 1; if (pc.includes((s + 11) % 12)) return semi - 1; return semi; },
  noteOf(pane) { return this.hz(this.fit(this.degree(pane.note))); },

  /* move each voice of the last chord as little as possible to reach the next one */
  voicing(spec) {
    const m = spec.match(/^(\d+)(.+)$/), root = +m[1], q = this.QUAL[m[2]] || this.QUAL.M, pcs = q.map(x => (root + x) % 12); while (pcs.length < 4) pcs.push(pcs[0]); const last = this.tune.chord; let best = null, cost = 1e9;
    const near = (pc, at) => { let v = pc + 12 * Math.round((at - pc) / 12); if (v < -2) v += 12; if (v > 21) v -= 12; return v; }, go = (left, out, c) => { if (c >= cost) return; if (!left.length) { const s = out.slice().sort((a, b) => a - b); for (let i = 1; i < 4; i++) c += s[i] - s[i - 1] < 2 ? 5 : 0; if (c < cost) { cost = c; best = out; } return; } const i = out.length; left.forEach((pc, k) => { const v = near(pc, last[i] * .8 + [0, 7, 12, 16][i] * .2); go(left.filter((_, j) => j !== k), [...out, v], c + Math.abs(v - last[i])); }); };
    go(pcs, [], 0); this.tune.root = root > 7 ? root - 12 : root; return best.sort((a, b) => a - b);
  },

  /* ---- the recordings ---- */
  store: new Map(),
  fetchSound(file, then) {
    const S = this.store; if (S.has(file)) { const e = S.get(file); S.delete(file); S.set(file, e); return e; } const e = { ready: false, buf: null, shift: 0 }; S.set(file, e);
    fetch('audio/' + file + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => { const p = this.ac.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); })).then(buf => {
      e.buf = buf; if (BANK[file]) { const d = buf.getChannelData(0), first = Math.min(...BANK[file].map(n => n[1])); let i = 0; while (i < d.length && Math.abs(d[i]) < .012) i++; e.shift = Math.max(-.02, Math.min(.12, i / buf.sampleRate - first)); } e.ready = true;
      const [most, keep] = this.small ??= ((navigator.deviceMemory || 8) <= 4 || matchMedia('(pointer: coarse)').matches) ? [16, 12] : [34, 28];      // a recording in memory is large: a phone keeps the band that is playing and the next one, not every instrument it has ever heard
      if (S.size > most) for (const [k, v] of S) { if (S.size <= keep) break; if (v.ready && !this.inUse(k)) S.delete(k); } }).catch(() => { e.failed = true; });
    return e;
  },
  crew(room, seed, mood) { const T = this.tune, N = T.next || T, B = this.castFor(room, seed ?? N.seed ?? 0, mood || (T.next ? this.moodName(T.next.mood) : this.feel().name)), X = B.air.flatMap(a => ({ toll: ['bells'], bow: ['bowed'], gong: ['gong'], heart: ['boom'], shake: ['shaker'], dust: ['tree'], deepcall: ['horn'] }[a] || [])); return [...new Set([B.fig, B.sing, B.low, B.gem, B.second, ...Object.keys(B.pad), ...X, 'swell', B.drums])].filter(k => k && k in BANK); },
  inUse(k) { return this.tune.cast && Object.values(this.tune.cast).includes(k) || this.crew(this.place_.room).includes(k) || Object.keys(this.wants || {}).some(n => n.split(':')[0] === k); },
  warm(room, view, seed, mood) { if (!this.ac) return; this.crew(room, seed, mood).forEach(k => this.fetchSound(k)); if (view) for (const h of [11, 23]) for (const k in this.surroundings(view, room, h)) this.fetchSound(k.split(':')[0]); },
  ready(room) { return this.crew(room).every(k => { const e = this.fetchSound(k); return e.ready || e.failed; }); },
  /* one note. hold: seconds to sustain for bowed and blown players; plucked and struck ones simply ring */
  note(name, f, v, wait = 0, o = {}) {
    if (!this.live() || this.busy > 84) return; const e = this.fetchSound(name), T = BANK[name]; if (!e.ready || !T) return; let b = T[0], c = 9; for (const n of T) { const d = Math.abs(Math.log2(f / n[0])); if (d < c) { c = d; b = n; } }
    const a = this.ac, rate = T[0][0] ? f / b[0] : (o.rate || 1), t = a.currentTime + Math.max(0, wait), s = a.createBufferSource(), g = a.createGain(), p = this.pan(o.pan || 0), full = b[2] / rate, held = o.hold, len = held ? Math.min(full - .05, held + (o.rel ?? .5)) : Math.min(full - .02, o.len || 99), atk = held ? Math.min(o.atk ?? .12, len * .5) : .002, vol = v * (this.TRIM[name] || .7) * 7.4;
    s.buffer = e.buf; s.playbackRate.value = rate; g.gain.setValueAtTime(held ? .0001 : vol, t); if (held) { g.gain.linearRampToValueAtTime(vol, t + atk); const off = Math.max(atk, len - (o.rel ?? .5)); g.gain.setValueAtTime(vol, t + off); g.gain.linearRampToValueAtTime(.0001, t + len); } else if (o.len) { g.gain.setValueAtTime(vol, t + len * .6); g.gain.linearRampToValueAtTime(.0001, t + len); }
    this.busy++; s.onended = () => { this.busy--; try { p.disconnect(); } catch (x) {} }; s.connect(g).connect(p); p.connect(o.bus || this.song); s.start(t, Math.max(0, b[1] + e.shift), len * rate + .03); s.stop(t + len + .05);
  },
  hit(name, i, v, wait = 0, o = {}) { const T = BANK[name]; if (!T || !this.live()) return; const e = this.fetchSound(name); if (!e.ready) return; const a = this.ac, n = T[i % T.length], t = a.currentTime + wait, s = a.createBufferSource(), g = a.createGain(); s.buffer = e.buf; g.gain.value = v * this.TRIM[name] * 5; s.connect(g).connect(o.bus || this.song); s.start(t, n[1] + e.shift, n[2]); },

  /* two voices made rather than recorded, for space and for neon: a slow warm chord, and a round bass */
  synth(f, v, wait, hold) { if (!this.live()) return; const a = this.ac, t = a.currentTime + Math.max(0, wait), g = a.createGain(), q = a.createBiquadFilter(), end = t + hold + 1.6; q.type = 'lowpass'; q.Q.value = .5; q.frequency.setValueAtTime(Math.min(900, f * 2), t); q.frequency.linearRampToValueAtTime(Math.min(2600, f * (4 + 4 * this.tune.heat)), t + hold * .6); q.frequency.linearRampToValueAtTime(Math.min(800, f * 2), end); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .55, t + Math.min(1.2, hold * .35)); g.gain.setValueAtTime(v * .55, t + hold); g.gain.linearRampToValueAtTime(.0001, end); for (const [d, w] of [[-7, 'sawtooth'], [6, 'sawtooth'], [0, 'triangle']]) { const o = a.createOscillator(); o.type = w; o.frequency.value = f; o.detune.value = d; o.connect(q); o.start(t); o.stop(end + .05); } q.connect(g).connect(this.song); },
  synthbass(f, v, wait, hold) { if (!this.live()) return; const a = this.ac, t = a.currentTime + Math.max(0, wait), g = a.createGain(), q = a.createBiquadFilter(), o = a.createOscillator(), u = a.createOscillator(); while (f > 110) f /= 2; o.type = 'sawtooth'; u.type = 'sine'; o.frequency.value = u.frequency.value = f; q.type = 'lowpass'; q.frequency.setValueAtTime(f * 7, t); q.frequency.exponentialRampToValueAtTime(f * 2.2, t + hold); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * 1.5, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + hold + .12); o.connect(q).connect(g); u.connect(g); g.connect(this.song); for (const x of [o, u]) { x.start(t); x.stop(t + hold + .2); } },

  /* ---- a window arrives with a key, a mood and a melody. The old music is drawn down with the old picture, and the new one begins with the new ---- */
  setTune(o) { const T = this.tune, N = T.next = { mood: o.mood || null, motif: this.read(o.motif) || null, key: o.key ?? 0, seed: o.seed || 0, bump: 0 }, l = SCORE[this.moodName(N.mood)].kinds; if (o.fresh && l[Math.floor(N.seed / 13) % l.length] === T.kind) N.bump = 1; T.asked = undefined; if (!this.near || !this.live()) this.changeOver(); },
  read(m) { return m && /^[\d-]{32}$/.test(m) ? [...m].map(c => c === '-' ? null : +c) : null; },
  changeOver() { const T = this.tune; if (!T.next) return; Object.assign(T, T.next, { next: null, own: null, kept: [], replies: [], echo: null, start: T.n, room: this.place_.room, plan: null, level: 0, bar: 0, b: 0, loop: 0, cascade: false, rit: 1, chord: [0, 7, 12, 16] }); T.heat *= .35; T.beats = this.STYLE[this.style()].beats; if (this.duck) this.duck.gain.setTargetAtTime(1, this.ac.currentTime, .05); },
  /* no melody given: read one off the window itself, left to right */
  ownTune() { const T = this.tune; if (T.own && T.ownFor === T.panes) return T.own; T.ownFor = T.panes; const p = T.panes, base = this.read(this.TUNES[this.feel().name] || this.TUNES.tender); if (p.length < 5) return T.own = base; let i = 0; return T.own = base.map((v, s) => v == null ? null : Math.max(0, Math.min(9, Math.round(v * .6 + .4 * (p[(i++ * 7 + s) % p.length].note + 3) * .7)))); },
  /* the theme never comes back quite the same: plain, then lifted a step, then in pieces, then broadened out at the end of a story */
  themeAt(s, form) { const m = this.tune.motif || this.ownTune(); if (!m) return null; if (form === 'rise') { const v = m[s]; return v == null ? null : v + (s < 16 ? 0 : 1); } if (form === 'scrap') return s < 12 ? m[s] : null; if (form === 'broad') return s % 2 ? null : m[s >> 1]; return m[s]; },
  /* the pane that best matches a pitch, so that what lights up is what you hear */
  paneFor(i, salt) { const p = this.tune.panes; let b = null, c = 99; p.forEach((q, k) => { const d = Math.abs(q.note - i) + ((k * 13 + salt * 7) % 11) * .16; if (d < c) { c = d; b = q; } }); return b; },

  /* ---- watching the player ---- */
  excite(k) { const T = this.tune, now = this.ac.currentTime, top = this.bedside ? .35 : 1; T.heat = Math.min(top, T.heat + k * .55 * (1.08 - T.heat)); T.energy = T.heat; T.last = now; T.taps = T.taps.filter(t => now - t < 3.2); T.taps.push(now); const d = 30 / this.feel().bpm, off = Math.abs(((now - T.at) / d) - Math.round((now - T.at) / d)); T.groove += ((off < .20 ? 1 : 0) - T.groove) * .22; if (T.taps.length >= 5 && now - T.flourish > 12 && !this.bedside) { T.flourish = now; T.replies.push({ n: T.n + 1, run: true }); } },
  touchPane(pane, v = 1) {
    if (!this.live()) return; const T = this.tune, semi = this.fit(this.degree(pane.note)), f = this.hz(semi), now = this.ac.currentTime, B = this.band(), quick = T.taps.filter(t => now - t < .9).length, who = B.fig === 'cello' || B.fig === 'bass' || B.fig === 'organ' ? B.gem : B.fig;
    this.note(who, f, .078 * v * (1 - Math.min(.35, quick * .08)), 0, { pan: pane.pan }); if (!this.musicOn) return; if (quick < 2) this.note(B.gem, f * 2, .024 * v, .015, { pan: -pane.pan }); if (T.groove > .6 && quick < 3) this.note(who, this.hz(this.fit(semi + 4)), .034 * v, .02, { pan: -pane.pan * .6 });
    // remembered on the nearest eighth, and answered by the band a moment later
    const d = 30 / this.feel().bpm, r = Math.round((now - T.at) / d), n = T.n + r, N = T.beats || 8, at = (((T.bar * N + T.b + r) % (4 * N)) + 4 * N) % (4 * N), s = Math.floor(at / N) * 8 + Math.floor(at % N * 8 / N), same = T.kept.filter(k => k.s === s); if (same.length) T.kept.splice(T.kept.indexOf(same[0]), 1); T.kept = T.kept.filter(k => k.pane.id !== pane.id); T.kept.push({ pane, s, v: .9 * v, from: n + 1 }); if (T.kept.length > 10) T.kept.shift();
    if (now - T.last > 1.6 && !T.replies.length) T.replies.push({ n: Math.max(T.n + 1, n + 2), semi: semi + (pane.note > 7 ? -5 : 4), pan: -pane.pan }, { n: Math.max(T.n + 3, n + 4), semi: semi + (pane.note > 7 ? -9 : 7), pan: -pane.pan }); this.excite(.20 * v); this.follow();
  },
  /* lamps, walls and water are in tune as well, and quieter still */
  touchThing(i, pan, up = true, v = 1) { if (!this.live()) return; const c = this.tune.chord, a = c[((i % 4) + 4) % 4] + 12, b = c[(((i + (up ? 1 : 3)) % 4) + 4) % 4] + 12 + (up && i % 4 === 3 ? 12 : 0) - (!up && i % 4 === 0 ? 12 : 0), g = this.band().gem; this.note(g, this.hz(a + 12), .034 * v, 0, { pan }); this.note(g, this.hz(b + 12), .026 * v, .13, { pan }); if (this.musicOn) this.excite(.07 * v); },
  glide(height, x) { if (!this.live() || !this.musicOn) return; const B = this.band(); this.note(B.fig === 'cello' || B.fig === 'bass' ? B.gem : B.fig, this.hz(this.fit(this.degree(Math.round(height * 11) - 1))), .040, 0, { pan: x }); this.excite(.03); },
  say(role, semi, v, w) { if (this.onTone) this.onTone(role, Math.max(0, Math.min(1, (semi + 2) / 34)), v, w); },
  /* play at a steady pace and the band leans towards yours, at your speed or half or double it, then drifts home */
  follow() { const T = this.tune, now = this.ac.currentTime; T.pace = (T.pace || []).filter(t => now - t < 4); T.pace.push(now); if (T.pace.length < 4) return; const g = T.pace.slice(1).map((t, i) => t - T.pace[i]).sort((a, b) => a - b), mid = g[g.length >> 1]; if (mid < .07 || g[g.length - 1] > mid * 2.6) return; const own = 30 / (this.feel().bpm / (T.lean || 1)); let best = null; for (const k of [.25, .5, 1, 2, 4]) { const r = own / (mid * k); if (best === null || Math.abs(Math.log(r)) < Math.abs(Math.log(best))) best = r; } T.leanTo = Math.max(.78, Math.min(1.32, best)); T.leanAt = now; },
  /* a thing going back to its place on the beat: the same note, an octave up and far quieter, like an echo of your own run */
  thingBack(note, pan) { if (!this.live() || !this.musicOn || note == null) return; const x = this.fit(this.degree(Math.round(note * 12) - 2)); this.note(this.band().gem, this.hz(x + 12), .020, 0, { pan }); },
  pin(on) { if (!this.live()) return; const c = this.tune.chord, g = this.band().gem; (on ? [0, 2] : [2, 0]).forEach((i, k) => this.note(g, this.hz(c[i] + 12), .040, k * .11)); },
  /* something in the room, pulled, pressed or brushed: its own small sound, and a note from the band's own hands */
  thing(kind, note, pan, sliding) { if (!this.live()) return; const B = this.band(), x = this.fit(this.degree(Math.round(note * 12) - 2)); this.note(B.fig === 'cello' || B.fig === 'bass' || B.fig === 'organ' ? B.gem : B.fig, this.hz(x), sliding ? .060 : .070, 0, { pan }); if (!sliding || Math.random() < .5) this.knock(kind, pan, .35); if (this.musicOn) { this.excite(sliding ? .07 : .10); this.follow(); } },

  /* ---- deciding what happens next, once a bar ---- */
  conduct(on, show) {
    const T = this.tune, now = this.ac.currentTime, M = this.feel(), top = (M.ceiling || 1) * (this.bedside ? .45 : 1), quiet = now - T.last, P = T.plan; T.since++;
    if (P) { P.bars--; if (P.kind === 'build' && P.bars <= 0) { T.plan = { kind: 'bloom', bars: 8, own: P.own }; T.cascade = true; T.reward = T.since; if (this.onReward && show) this.onReward(30 / M.bpm * T.beats * 8 * 1000); if (this.onMoment) this.onMoment('bloom'); } else if (P.kind === 'bloom' && P.bars <= 0) { T.plan = { kind: 'after', bars: 4 }; T.cascade = false; T.heat *= .45; } else if (P.kind === 'after' && P.bars <= 0) { T.plan = null; T.arc = 0; } }
    // the bar before a phrase turns over is the place to start a build, so that it lands on the one
    else if (show && on && !this.bedside && T.bar === 3 && T.since - (T.reward ?? -20) > 14 && T.since > 6 && (T.heat > .62 || T.lit && T.heat > .35)) { T.plan = { kind: 'build', bars: 1 }; T.lit = false; }
    else if (show && on && T.bar === 3 && quiet > 24 && T.since - (T.reward ?? -4) > 26 && top > .6 && !this.bedside) T.plan = { kind: 'build', bars: 1, own: true };
    // with no plan running, the level follows the heat, or tells a slow story of its own
    const tale = T.since < 2 ? 1 : [2, 2, 2, 3, 3, 2, 1, 2, 2, 3, 2, 0][((T.since - 2) >> 1) % 12], want = T.plan ? { build: 2, bloom: T.plan.own ? 3 : 4, after: 0 }[T.plan.kind] : Math.max(quiet < 14 ? Math.min(3, 1 + Math.floor(T.heat * 3.6)) : 0, quiet < 5 ? Math.min(tale, 2) : tale); T.level = Math.min(want, this.bedside ? 2 : 4); T.rit = 1;
  },
  sequence(dt) {
    const T = this.tune, now = this.ac.currentTime, { stage } = this.place_, show = ['light', 'home', 'night'].includes(stage), on = this.musicOn && (show || stage === 'glass'); if (T.at < now - .3) T.at = now + .08; T.heat *= Math.exp(-dt / (now - T.last < 6 ? 45 : 14)); T.energy = T.heat;
    { const to = now - (T.leanAt ?? -99) < 5 ? T.leanTo : 1; T.lean = (T.lean || 1) + (to - (T.lean || 1)) * Math.min(1, dt * (to === 1 ? .25 : 1.3)); }
    // the old scene's music bows out as the new scene's players are ready
    if (T.next) { T.asked ??= now; const ready = this.ready(this.place_.room) || now - T.asked > 7; if (!T.bow) { T.bow = now; this.duck.gain.setTargetAtTime(.0001, now, .28); } if (ready && now - T.bow > .95) { T.bow = 0; this.changeOver(); T.at = now + .12; } } else T.bow = 0;
    while (T.at < now + .22) { this.step(T.n, Math.max(0, T.at - now), on, show); T.at += 30 / this.feel().bpm; T.n++; }
  },
  step(n, w, on, show) {
    const T = this.tune; if (!T.room) T.room = this.place_.room; const kind = this.style(), Y = this.STYLE[kind], N = Y.beats; if (T.beats !== N) { T.beats = N; T.bar = 0; T.b = 0; } const b = T.b % N, bar = T.bar % 4, loop = T.loop; if (b === 0) this.conduct(on, show);
    const s = bar * 8 + Math.floor(b * 8 / N), F = this.feel(), B = this.band(), d = 30 / F.bpm, L = T.level, P = T.plan, bloom = !!P && P.kind === 'bloom', build = !!P && P.kind === 'build', after = !!P && P.kind === 'after', quiet = this.ac.currentTime - T.last, lit = this.place_.candles ?? .5, H = Math.random, late = () => (H() - .35) * .020, swell = [.90, .97, 1.04, .94][bar] * (bloom ? .96 : after ? .84 : 1), seed = T.seed || 0;
    T.b = b + 1; if (T.b >= N) { T.b = 0; T.bar = bar + 1; if (T.bar > 3) { T.bar = 0; T.loop++; } } if (F.sigh && bar === 3 && b >= N - 3 && !build) T.rit = 1 - .05 * F.sigh * (b - N + 4);
    if (b === 0) { const h = bloom ? F.lift : (loop + (L > 1 ? 1 : 0)) % 3 === 2 ? F.away : loop & 1 && seed % 3 === 0 ? F.away : F.home; T.chord = this.voicing(h.split(' ')[bar]); }
    const m = T.motif || this.ownTune(); if (this.onBeat && show) this.onBeat(b, N, !!(m && m[s] != null), w); if (!on) return;
    const soft = show ? 1 : .5, C = T.chord, root = T.root, spread = [root - 12, C[0], C[1], C[2], C[3], C[0] + 12, C[1] + 12, C[2] + 12, C[3] + 12], Q = this.note.bind(this), hz = x => this.hz(x), under = ['cello', 'bass', 'trombone'].includes(B.fig), up = ['marimba', 'vibes', 'zither', 'kalimba', 'glock'].includes(B.fig) ? 12 : under ? -12 : 0, held = under || B.fig === 'organ', strong = b === 0 || b === N / 2;
    const figure = (k, v, o = {}) => { const x = hz(spread[Math.max(0, Math.min(8, k))] + up + (o.oct || 0)); Q(o.who || B.fig, x, v * swell * soft * (.94 + .02 * L), w + late() + (o.late || 0), { pan: (k - 3.5) * .09, ...(held && !o.who ? { hold: d * (o.len || 1.1), atk: .05, rel: .25 } : {}) }); }, bass = (x, v, len) => { if (B.low === 'synthbass') this.synthbass(hz(x), v * .35, w, len); else if (B.low === 'pizz') Q('pizz', hz(x), v * 1.35, w + late(), { pan: -.12 }); else Q(B.low, hz(x + (B.low === 'cello' && x < -14 ? 12 : 0)), v, w, { hold: len, atk: Math.min(.35, len * .2), rel: Math.min(1, len * .4), pan: -.15 }); };
    const full = bloom ? 1 : [.2, .45, .7, .9, 1][L], hush = quiet < 1.1;
    // ---- held harmony: bowed, blown or made, always overlapping
    if (b === 0 && Y.pad) { const hold = d * N; for (const p in B.pad) { const k = B.pad[p] * Y.pad * (.72 + .22 * lit + .16 * full) * swell * soft * (build ? .55 : 1); if (p === 'synth') { C.forEach((c, i) => this.synth(hz(c - (i ? 0 : 12)), .020 * k, w + i * .03, hold)); continue; } C.forEach((c, i) => { if (p === 'glass' && i === 0 || L === 0 && i === 3 && !after || p.startsWith('trem') && i > 2) return; Q(p, hz(c + (p === 'strhi' || p === 'tremhi' ? 12 : p === 'tremlo' ? -12 : 0)), .034 * k * (i === 3 ? .8 : 1), w + i * .018, { hold: hold + .4, atk: Math.min(1.3, hold * .30), rel: 1.5, pan: (i - 1.5) * .28 }); }); } if (bloom) C.forEach((c, i) => Q('strhi', hz(c + 12), .019 * swell, w + i * .02, { hold: hold + .3, atk: .5, rel: 1.4, pan: (1.5 - i) * .3 })); }
    // ---- the bass
    if (show && Y.low && b === 0 && (L > 1 || bloom) && !build) { bass(root - 12, .056 * Y.low * swell * (.7 + .4 * full), d * N * .94); this.say('bass', root, .4 + .6 * full, w); }
    // ---- the moving part: what makes one kind of piece unlike another
    const go = (L > 0 || kind === 'solo' || kind === 'orbit') && !build && !after, alt = bar + loop + seed;
    if (go) {
      if (kind === 'flow' || kind === 'duet' || kind === 'canon') { const k = this.FIGURE[(seed >> 4) % 4][b]; if (!(kind !== 'flow' && b % 2) && !(L < 2 && b % 2) && !(hush && b % 2)) figure(k + (alt & 1 && b > 3 ? 1 : 0), .064 * (b === 0 ? 1.12 : b === 4 ? .95 : .74 + H() * .14)); }
      if (kind === 'lullaby') { const k = [[0, 2, 4, 3, 4, 2], [0, 3, 5, 4, 5, 3], [1, 3, 4, 5, 4, 3]][alt % 3][b]; if (!(L < 2 && b % 3) && !(hush && b % 3)) figure(k, .060 * (b === 0 ? 1.15 : b === 3 ? .9 : .66)); }
      if (kind === 'lament') { const k = [0, null, 3, 4, null, 3][b]; if (k != null) figure(k, .056 * (b === 0 ? 1.1 : .7)); }
      if (kind === 'waltz') { if (b === 2 || b === 4) { figure(3, .042); figure(4, .038, { late: .012 }); if (L > 2) figure(5, .028, { late: .022 }); } else if (b === 0 && L > 1) figure(1, .046); else if (b === 5 && bar === 3) figure(6, .034); }
      if (kind === 'creep') { const k = [0, null, 3, null, 4, null][b], j = [null, 5, null, 6, null, 5][b]; if (k != null) figure(k, .046 * (b ? .75 : 1)); if (j != null && L > 1 && alt % 2) figure(j, .024, { who: B.gem }); if (bar === 3 && b > 2) figure(4 + b, .026, { who: B.gem }); }
      if (kind === 'solo') { const k = [[0, null, 2, 3, null, 4, 3, null], [0, 2, null, 4, null, 3, null, 2]][alt & 1][b]; if (k != null && !(hush && b % 2)) figure(k, .068 * (b === 0 ? 1.15 : .70)); }
      if (kind === 'hymn') { if (b === 0 || b === 4 && bar === 3) [1, 2, 3, 4].forEach((k, i) => figure(k, .036, { late: i * .055, len: 4 })); else if (L > 2 && b % 2 === 0) figure(b / 2 + 2, .034); }
      if (kind === 'pulse') { const low = [0, 0, 7, 0, 0, 7, 0, 12][b], v = (b === 0 || b === 3 || b === 6 ? .066 : .040); if (!(L < 2 && b % 2)) Q('pizz', hz(root - 12 + (root > 4 && low ? low - 12 : low)), v * swell, w + late(), { pan: -.15 }); if (L > 1 && (b === 2 || b === 5 || b === 7 && L > 2)) figure([4, 3, 5][(b + bar) % 3], .048); }
      if (kind === 'bounce') { if (b === 0 || b === 4) bass(root - 12 + (b ? (root > 4 ? -5 : 7) : 0), .044, d * .8); if (b === 2 || b === 6) { figure(3, .044); figure(4, .040, { late: .010 }); } else if (L > 1 && (b === 3 || b === 7) && alt % 3) figure(5 + (b === 7 ? 1 : 0), .034); if (L > 2 && b === 5) figure(2, .030); }
      if (kind === 'drone') { if ((n * 7 + seed) % 11 === 0 || b === 0 && bar % 2 === 1) figure(4 + (n * 3 + seed) % 4, .046, under ? { who: B.gem } : {}); if (under && b === 0) figure(0, .050, { len: N }); }
      if (kind === 'stalk') { if (b === 0 || b === 3) figure(0, .062 * (b ? .7 : 1), { len: 1.4 }); if (L > 1 && b === 6 && bar % 2) figure(2, .050, { len: 1.6 }); if (L > 2 && b % 2 === 0) Q('pizz', hz(root - 12), .046, w, { pan: .1 }); }
      if (kind === 'march') { const hit = [1, 0, 0, .55, .9, 0, .5, .5][b]; if (hit) { figure(0, .050 * hit, { len: .7 }); figure(1, .036 * hit, { len: .7, late: .004 }); if (L > 1) Q('pizz', hz(root), .046 * hit, w, { pan: .15 }); } }
      if (kind === 'tide') { const wave = alt % 2 ? [1, 2, 3, 5, 6, 7] : [7, 6, 5, 4, 3, 1], k = wave[b]; if (!(L < 2 && b % 2)) figure(k, .050 * (.6 + .55 * Math.sin((b + .5) / 6 * Math.PI))); if (L > 2 && b % 2) figure(k + 1, .030, { late: d * .5 }); }
      if (kind === 'orbit') { const t = bar * 8 + b; if (t % 3 === 0) figure([1, 3, 5, 4, 6, 3][(t / 3 | 0) % 6], .046); if (L > 0 && t % 5 === 2) figure([4, 6, 7][(t / 5 | 0) % 3], .030, { who: B.gem }); if (L > 2 && t % 4 === 1) figure(2, .028, { oct: 12 }); }
      if (kind === 'weave') { const a = [1, 3, 2, 4, 3, 5][(bar * N + b) % 6], c = [0, null, 3, null, 2, 4, null, 3][(b + bar * 3) % 8]; if (!(L < 2 && b % 2) && !(hush && b % 2)) figure(a, .050 * (b % 3 === 0 ? 1.1 : .72)); if (c != null && L > 1) figure(c + 1, .030, { who: B.gem, oct: 12 }); }
      if (kind === 'drive') { this.synthbass(hz(root - 12), .017 * (b % 2 ? .8 : 1), w, d * .55); const k = [1, 3, 4, 3, 5, 3, 4, 6][(b + (alt & 1 ? 2 : 0)) % 8]; if (L > 0 && !(L < 2 && b % 2)) figure(k, .040); }
    }
    if (after && b === 0) [1, 2, 3, 4].forEach((k, i) => figure(k, .040, { late: i * .09, len: 5 }));
    // ---- the build: the floor drops out, everything leans forward
    if (build && show) { if (b === 0) { this.hit('swell', d * N < 3 ? 0 : d * N < 5 ? 1 : 2, P.own ? .26 : .42, Math.max(0, w + d * N - [2, 4, 7.4][d * N < 3 ? 0 : d * N < 5 ? 1 : 2])); } const k = b / N; figure(1 + Math.floor(k * 8), .036 + .030 * k, held ? { who: B.gem } : {}); if (b >= N / 2) figure(1 + Math.floor(k * 8), .022 + .026 * k, { who: B.gem, late: d * .5, oct: 12 }); if (!P.own && B.drums && b >= N / 2) Q('timpani', hz(root - 12), .016 + .026 * k, w); }
    if (bloom && b === 0 && P.bars === 8 && show) { if (!P.own) { this.hit('boom', 1, .15, w); if (B.drums) Q('timpani', hz(root - 12), .050, w); } spread.slice(1).forEach((x, i) => Q(held ? B.gem : B.fig, hz(x + up + (up ? 0 : 12)), .044, w + i * .035, { pan: (i - 3.5) * .16 })); this.hit('tree', 1, .22, w); this.say('bass', root, 1.2, w); }
    // ---- your own notes come round again, and the band answers
    for (const k of T.kept) if (k.s === s && n >= k.from) { Q(held ? B.gem : B.fig, this.noteOf(k.pane), .066 * k.v, w + late(), { pan: k.pane.pan }); this.light(k.pane, w, false); k.v *= .84; k.from = n + N * 2; } T.kept = T.kept.filter(k => k.v > .2);
    for (const r of T.replies.filter(r => r.n <= n)) {
      if (r.run) { const q0 = T.panes; if (q0.length > 3) for (let i = 0; i < 8; i++) { const q = q0[Math.min(q0.length - 1, Math.floor(i / 7 * (q0.length - 1)))]; Q(held ? B.gem : B.fig, hz(C[i % 4] + 12 * (1 + (i >> 2))), .046 + i * .003, w + i * d * .25, { pan: q.pan }); this.light(q, w + i * d * .25, false); } }
      else Q(B.gem, hz(this.fit(r.semi)), .046, w + late(), { pan: r.pan });
    } T.replies = T.replies.filter(r => r.n > n);
    // ---- the theme, sung rather than ticked: each note held into the next. It makes room while you play
    if (show && !build) {
      const form = after ? 'broad' : L === 0 ? 'scrap' : bloom ? '' : loop % 4 === 1 ? 'rise' : '', fresh = N === 8 || Math.floor((b - 1) * 8 / N) !== Math.floor(b * 8 / N), at = x => this.themeAt(x, form), i = fresh ? at(s) ?? (N === 6 ? at(s + 1) : null) : null, singing = L > 1 || after || L === 0 || bloom;
      const sing = (who, semi, v, after_, gap, pan) => { const struck = !['cello', 'violin', 'flute', 'clarinet', 'oboe', 'bassoon', 'horn', 'trombone', 'psaltery', 'strhi', 'organ'].includes(who), low = ['cello', 'trombone', 'horn', 'bassoon'].includes(who) ? -12 : who === 'psaltery' ? 12 : 0; Q(who, hz(semi + low), v, w + .012 + late() + after_, struck ? { pan } : { hold: Math.min(4.2, gap * d * 1.02), atk: gap > 2 ? .13 : .07, rel: .28 + Math.min(.6, gap * d * .2), pan }); };
      if (i != null && singing) {
        let gap = 1; while (gap < 9 && at((s + gap) % 32) == null) gap++; gap *= N / 8; const semi = this.fit(this.degree(i)), v = .062 * swell * (quiet < 2.2 ? .66 : 1) * (.98 + .02 * L) * (b === 0 ? 1.06 : .94), who = after || kind === 'solo' && !bloom || L === 0 ? (held ? B.gem : B.fig) : B.sing;
        sing(who, semi, v * (who === B.fig ? 1.2 : 1) * (L === 0 ? .7 : 1), 0, gap, .12); this.say('tune', semi, Math.min(1, .40 + gap * .07 + (b === 0 ? .2 : 0) + full * .25), w);
        if ((kind === 'duet' || L > 2) && !after) sing(B.second, this.fit(semi + (i > 5 ? -4 : 4) - (bloom ? 0 : 0)), v * .56, .02, gap, -.3);
        if (bloom && !P.own) sing('strhi', semi + 12, v * .42, .01, gap, -.05); if (bloom && !P.own && gap > 1.4) Q(B.gem, hz(semi + 12), .026, w + .03, { pan: -.3 });
        if (kind === 'canon' && L > 1) T.echo = [...(T.echo || []), { n: n + N, semi, v: v * .55, gap }]; if (kind === 'hymn' && strong) sing(B.sing, this.fit(semi - 5), v * .45, .02, gap, -.2); if (kind === 'march' && L > 2) sing('horn', this.fit(semi + 7), v * .55, .01, gap, -.25);
        const q = this.paneFor(i, s); if (q && quiet > 2.2 && (bloom || L > 1 && strong)) this.light(q, w, !bloom);
      }
      if (T.echo) { for (const r of T.echo.filter(r => r.n <= n)) sing(B.second, this.fit(r.semi), r.v, 0, r.gap, -.35); T.echo = T.echo.filter(r => r.n > n); }
    }
    // ---- drums, and what belongs to the mood alone
    if (show && !this.bedside) {
      if (F.beat && L > 2 && !build && kind !== 'march') { if (b === 0 || b === N - 3 && bar % 2) this.hit('drum', b ? 1 : 0, (b ? .035 : .055) * F.beat, w + late()); if (b % 2 && L > 2 && F.beat > .6) this.hit('shaker', b >> 1, .026, w); }
      if (kind === 'march' && L > 0) { if (b === 0) Q('timpani', hz(root - 12), .036, w); if (b === 4 && L > 1) Q('timpani', hz(root - 5), .028, w); if (L > 2 && b > 5 && bar === 3) Q('timpani', hz(root - 12), .024, w); } if (kind === 'drive' && L > 1) { if (b % 4 === 0) this.hit('boom', 0, .12, w); if (b % 2) this.hit('shaker', b >> 1, .024, w); }
      for (const a of B.air) {
        if (a === 'toll' && b === 0 && bar === 0 && loop % 2 === 0) Q('bells', hz(root), .034, w, { pan: .3, bus: this.songHall || this.song }); if (a === 'heart' && L > 0 && (b === 0 || b === 1) && bar % 2 === 0) this.hit('boom', 0, b ? .06 : .10, w); if (a === 'gong' && b === 0 && bar === 0 && loop % 3 === 1) this.hit('gong', 0, .22, w);
        if (a === 'bow' && b === 0 && bar === 2 && H() < .4) this.hit('bowed', H() * 3 | 0, .55, w); if (a === 'whisper' && b === 3 && H() < .10) this.hit('gong', 2, .22, w); if (a === 'shake' && L > 1 && b % 2 === 1 && !build) this.hit('shaker', b >> 1, .020 * (b === 3 || b === 7 ? 1.3 : 1), w); if (a === 'dust' && b === 0 && bar === 3 && H() < .3) this.hit('tree', 0, .22, w);
        if (a === 'deepcall' && b === 0 && bar === 0 && loop % 2 && B.sing !== 'horn' && L < 3) Q('horn', hz(root - 12), .030, w, { hold: d * N * 1.4, atk: 1.1, rel: 1.6, pan: -.4 }); if (a === 'sub' && b === 0) this.tone(hz(root) / 4 < 32 ? hz(root) / 2 : hz(root) / 4, d * N * 1.05, .10 * (.6 + .4 * full), { wait: w, atk: .4, bus: this.song }); if (a === 'signal' && b === 2 && bar === 1 && H() < .35) [0, 1, 2].forEach(i => Q('glock', hz(C[(i * 2) % 4] + 24), .016 / (i + 1), w + i * .16, { pan: .6 - i * .5 }));
        if (a === 'crackle' && H() < .10) this.puff('crackle', .02, 3000, .6, .05, { wait: w, pan: H() - .5, bus: this.song });
      }
    }
  },
  /* every lamp is lit: the window's own signature, its first notes over a full chord. Every one out: the same, falling away */
  allLit(on) { if (!this.live()) return; const T = this.tune, c = T.chord, B = this.band(), who = ['cello', 'bass', 'organ', 'trombone'].includes(B.fig) ? B.gem : B.fig, m = (T.motif || this.ownTune() || []).filter(v => v != null).slice(0, 4), d = 30 / this.feel().bpm; if (on) { c.forEach((x, i) => { this.note(who, this.hz(x), .056, i * .04, { pan: (i - 1.5) * .2 }); this.note('strmid', this.hz(x), .044, 0, { hold: 2.8, atk: .4, rel: 1.8 }); }); m.forEach((v, i) => { const x = this.fit(this.degree(v)); this.note(B.gem, this.hz(x + 12), .046, .10 + i * d * .5, { pan: i * .2 - .3 }); this.note(who, this.hz(x), .050, .10 + i * d * .5); }); this.hit('tree', 1, .28, .1); T.lit = true; this.excite(.30); } else { m.reverse().forEach((v, i) => this.note(who, this.hz(this.fit(this.degree(v))), .048, i * .22)); T.heat *= .5; } },
  /* lamps lit one after another climb the scale */
  climb(i, on, pan) { if (!this.live()) return; const B = this.band(), x = this.fit(this.degree(on ? i % 10 : 9 - i % 10)); this.note(B.gem === 'glock' || B.gem === 'bells' ? 'vibes' : B.gem, this.hz(x + (i > 9 ? 12 : 0)), on ? .050 : .030, .02, { pan }); },
  light(pane, wait, soft) { if (this.onNote) setTimeout(() => this.onNote && this.onNote(pane, soft), wait * 1000); },
  greetSun() { this.tune.chord.forEach((c, i) => { this.note(this.band().gem, this.hz(c + 12), .060, i * .08); this.note(this.band().gem, this.hz(c + 24), .026, .35 + i * .1); }); this.excite(.2); },
  greetMoon() { this.excite(.12); this.tune.chord.forEach((c, i) => this.note('chimes', this.hz(c + 12), .05, i * .22)); },

  /* ---- where you are: real recordings, always behind the music ---- */
  surroundings(view, room, hour) {
    const n = hour >= 20.4 || hour < 5.4, w = { garden: n ? { crickets: .50, wind: .10 } : { birds: .55, wind: .10 }, sea: { waves: .62 }, winter: { wind: .55 }, storm: { rain: .40, storm: .20 }, autumn: n ? { wind: .32, crickets: .28 } : { wind: .38, birds: .16 }, blossom: n ? { stream: .30, crickets: .24 } : { stream: .30, birds: .26 }, reef: { 'waves:deep': .75, 'stream:deep': .30 }, city: { city: .46 }, cosmos: { 'wind:deep': .30 }, desert: n ? { wind: .30, crickets: .34 } : { wind: .42 }, falls: n ? { stream: .42, crickets: .22 } : { stream: .44, birds: .22 } }[view] || { ...((VIEWS[view] || {}).sound || {})[n ? 'night' : 'day'] };
    if (room === 'cottage') w.fireplace = .42; if (room === 'library') w.fireplace = .16; if (room === 'bath' || room === 'teahouse' || room === 'greenhouse') w['stream:near'] = room === 'bath' ? .16 : .11; if (room === 'grotto') w['waves:near'] = .16; return w;
  }

});
Sound.pads = {};
