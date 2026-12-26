/* Every sound is synthesised: no recordings. Nothing plays until the first tap.
   Three paths run to the speakers: near (the bench), hall (through the echo of the room) and far (the outside, muffled by the wall). */
const Sound = {
  ac: null, muted: false, vol: { music: 1, place: .7, touch: .6, bedMusic: 1, bedPlace: 1 }, layers: {}, wants: {}, place_: { room: 'chapel', view: 'garden', day: 1, dark: 0, stage: 'home' }, next: {}, gain: 1,
  unlock() {
    if (this.muted) { if (this.ac && this.ac.state === 'running') this.ac.suspend().catch(() => {}); return; }
    try { if (!this.ac) { this.ac = new (window.AudioContext || window.webkitAudioContext)(); this.build(); } if (this.ac.state !== 'running') this.ac.resume().catch(() => {}); } catch (e) { this.ac = null; }
  },
  live() { return !this.muted && this.ac && this.ac.state === 'running' && this.near; },
  sleep(yes) { if (this.ac && !this.muted) (yes ? this.ac.suspend() : this.ac.resume()).catch(() => {}); },
  mute(m) { this.muted = m; if (this.ac) (m ? this.ac.suspend() : this.ac.resume()).catch(() => {}); if (!m) this.unlock(); },

  /* ---- the desk ---- */
  build() {
    const a = this.ac, G = (v, to) => { const g = a.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const lim = a.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; lim.attack.value = .004; lim.release.value = .22; lim.connect(a.destination);
    this.out = G(.9, lim); this.near = G(.5, this.out); this.echo = G(1); this.hall = G(.4, this.echo); this.nearSend = G(.12, this.echo); this.near.connect(this.nearSend);
    this.wall = a.createBiquadFilter(); this.wall.type = 'lowpass'; this.wall.frequency.value = 1500; this.wall.Q.value = .3; this.far = G(1, this.wall); this.farDry = G(.75, this.out); this.farWet = G(.5, this.echo); this.wall.connect(this.farDry); this.wall.connect(this.farWet);
    const N = a.sampleRate * 4, mk = f => { const b = a.createBuffer(1, N, a.sampleRate), d = b.getChannelData(0); f(d); const m = 2000; for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * k + d[N - m + i] * (1 - k); } return b; };
    this.white = mk(d => { for (let i = 0; i < N; i++) d[i] = Math.random() * 2 - 1; });
    this.brown = mk(d => { let v = 0; for (let i = 0; i < N; i++) { v = (v + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.2; } });
    this.grit = mk(d => { let e = 0; for (let i = 0; i < N; i++) { if (Math.random() < .012) e = .25 + Math.random() * .75; e *= .90; d[i] = (Math.random() * 2 - 1) * (e + .10); } });            // a wheel crushing a line in glass
    this.crackle = mk(d => { let e = 0; for (let i = 0; i < N; i++) { if (Math.random() < .0004) e = Math.random() ** 2; e *= .985; d[i] = (Math.random() * 2 - 1) * e; } });               // fire, sizzle, vinyl-like ticks
    this.drops = mk(d => { let e = 0, f = .2, p = 0; for (let i = 0; i < N; i++) { if (Math.random() < .0016) { e = .15 + .85 * Math.random() ** 3; f = .10 + Math.random() * .35; p = 0; } e *= .9955; p += f; d[i] = Math.sin(p) * e * .5 + (Math.random() * 2 - 1) * e * .4; } });
    // the tune has its own path, opened and closed by the height of the sun
    this.sunlight = a.createBiquadFilter(); this.sunlight.type = 'lowpass'; this.sunlight.frequency.value = 6000; this.sunlight.Q.value = .4; this.duck = G(1, this.sunlight); this.song = G(1, this.duck); this.songNear = G(1.05, this.out); this.songHall = G(.50, this.echo); this.places = G(1, this.far); this.placesNear = G(.5, this.out); this.fxIn = this.near; this.sunlight.connect(this.songNear); this.sunlight.connect(this.songHall);
    // thunder is driven hard so that its overtones carry on a small speaker
    const dr = a.createWaveShaper(), cv = new Float32Array(513); for (let i = 0; i < 513; i++) cv[i] = Math.tanh((i / 256 - 1) * 4.5); dr.curve = cv; const mid = a.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 420; mid.Q.value = .6; mid.gain.value = 9; const top = a.createBiquadFilter(); top.type = 'lowpass'; top.frequency.value = 1500; this.sky = G(1, dr); dr.connect(mid).connect(top); this.skyDry = G(.17, this.out); this.skyWet = G(.20, this.echo); top.connect(this.skyDry); top.connect(this.skyWet);
    this.setRoom(this.place_.room, true);
  },
  /* the echo of each room, grown from noise. The old room rings on underneath while the new one opens up. */
  ROOMS_: { cathedral: [5.2, 2600, 1.05], chapel: [3.4, 3200, .95], bath: [2.6, 4600, .95], grotto: [3.8, 3000, 1.05], observatory: [2.4, 3600, .85], greenhouse: [1.2, 4200, .6], gallery: [1.7, 4600, .75], cottage: [.8, 3000, .55], library: [.9, 2000, .55], teahouse: [1.0, 3200, .55], attic: [.8, 2400, .5], open: [1.8, 1800, .45] },
  WALLS: { gallery: 3000, cottage: 2800, bath: 2600, library: 2000, chapel: 2200, cathedral: 2200, grotto: 2600, observatory: 2400, greenhouse: 6500, teahouse: 6500, attic: 3600, open: 16000 }, irs: {},
  setRoom(room, now) {
    this.place_.room = room; if (!this.near) return; const a = this.ac, [len, bright, wet] = (ROOM_ART[room] || {}).reverb || this.ROOMS_[room] || this.ROOMS_.open, t = a.currentTime; if (this.nowRoom === room) return; this.nowRoom = room;
    const b = this.irs[room] = this.irs[room] || (() => { const n = Math.floor(a.sampleRate * len), b = a.createBuffer(2, n, a.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n, cut = Math.min(1, 6.28 * bright * (1 - .75 * t) / a.sampleRate); y += ((Math.random() * 2 - 1) - y) * cut; d[i] = y * Math.exp(-6.2 * t) * Math.min(1, i / 300); } for (let k = 0; k < 6; k++) d[Math.floor(a.sampleRate * (.009 + .013 * k + .006 * Math.random()))] += .5 / (k + 1); } return b; })();
    const send = a.createGain(), con = a.createConvolver(), g = a.createGain(); con.buffer = b; send.gain.value = now ? 1 : 0; g.gain.value = wet; this.echo.connect(send); send.connect(con).connect(g).connect(this.out); if (!now) send.gain.setTargetAtTime(1, t, .7);
    const old = this.oldRoom; this.oldRoom = { send, con, g }; if (old) { old.send.gain.cancelScheduledValues(t); old.send.gain.setTargetAtTime(0, t, .7); setTimeout(() => { try { this.echo.disconnect(old.send); old.g.disconnect(); } catch (e) {} }, 9500); }
    const open = room === 'open', tc = now ? .05 : 1.1; this.wall.frequency.setTargetAtTime(this.WALLS[room] || 1700, t, tc); this.farDry.gain.setTargetAtTime(open ? 1 : .72, t, tc); this.farWet.gain.setTargetAtTime(open ? .12 : .55, t, tc);
  },

  /* ---- building blocks ---- */
  env(v, t, len, atk = .003) { const g = this.ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + atk + len); return g; },
  pan(x) { const p = this.ac.createStereoPanner ? this.ac.createStereoPanner() : this.ac.createGain(); if (p.pan) p.pan.value = x; return p; },
  busy: 0,
  tone(f, len, vol, o = {}) {
    if (!this.live() || this.busy > 84 && vol < .022 || this.busy > 120) return; this.busy++;      // when it is crowded, the faintest overtones go first
 const a = this.ac, t = a.currentTime + (o.wait || 0), s = a.createOscillator(), g = this.env(vol, t, len, o.atk || .003), p = this.pan(o.pan || 0);
    s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || len)); if (o.vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = o.vib; lg.gain.value = f * (o.depth || .01); l.connect(lg).connect(s.frequency); l.start(t); l.stop(t + len + .1); }
    s.onended = () => { this.busy--; try { p.disconnect(); } catch (e) {} }; s.connect(g).connect(p); p.connect(o.bus || this.near); s.start(t); s.stop(t + len + (o.atk || 0) + .05);
  },
  puff(buf, len, f, q, vol, o = {}) {
    if (!this.live()) return; const a = this.ac, t = a.currentTime + (o.wait || 0), s = a.createBufferSource(), b = a.createBiquadFilter(), g = this.env(vol, t, len, o.atk || .002), p = this.pan(o.pan || 0);
    s.buffer = this[buf]; s.playbackRate.value = o.rate || 1; b.type = o.shape || 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + len); b.Q.value = q; s.connect(b).connect(g).connect(p); p.connect(o.bus || this.near); s.start(t, Math.random() * 3); s.stop(t + len + (o.atk || 0) + .06);
  },
  /* struck glass: a plate rings at uneven overtones, small panes high, large panes low */
  chime(f, vol, len = 1, o = {}) { [[1, 1, 1], [2.32, .55, .62], [4.25, .30, .38], [6.63, .16, .22], [9.38, .08, .14]].forEach(([r, v, d]) => { if (f * r < 15000) this.tone(f * r * (1 + (Math.random() - .5) * .004), len * d, vol * v, o); }); },
  bell(f, vol, bus, len = 5) { [[.5, .55, 1.25], [1, .8, 1], [1.183, .5, .7], [1.506, .35, .55], [2, .75, .6], [2.514, .28, .35], [2.662, .22, .3], [3.011, .22, .26], [4.166, .14, .16]].forEach(([r, v, d]) => this.tone(f * r, len * d, vol * v * .5, { bus, atk: .004 })); this.puff('white', .04, f * 5, 1, vol * .3, { bus }); },

  /* ---- steady layers, faded in and out ---- */
  layer(name, vol) {
    let l = this.layers[name]; const a = this.ac, t = a.currentTime;
    if (!l) { if (vol <= .0002) return; const g = a.createGain(); g.gain.value = 0; l = this.layers[name] = { g, stop: [] }; this.loopOf(name, g, l.stop, a); }
    if (l.off) { clearTimeout(l.off); l.off = 0; } l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(vol, t, vol > .0002 ? 1.6 : 1.3);
    if (vol <= .0002) l.off = setTimeout(() => { l.stop.forEach(s => { try { s.stop(); } catch (e) {} }); try { l.g.disconnect(); } catch (e) {} delete this.layers[name]; }, 7500);
  },
  loopOf(name, g, stop, a) {
    const [file, how] = name.split(':'), e = this.fetchSound(file), s = a.createBufferSource(), b = a.createBiquadFilter(); s.buffer = e.buf; s.loop = true; const lead = Math.max(0, e.buf.duration - PLACE[file]) / 2; s.loopStart = lead; s.loopEnd = lead + PLACE[file]; b.type = 'lowpass'; b.frequency.value = how === 'deep' ? 420 : how === 'near' ? 2600 : 16000; if (how === 'deep') s.playbackRate.value = .72;
    s.connect(b).connect(g); g.connect(how === 'near' || file === 'fireplace' || how === 'deep' ? this.placesNear : this.places); s.start(0, lead + Math.random() * PLACE[file]); stop.push(s);
  },
  noiseTo(g, stop, buf, type, f, q, v, wob) {
    const a = this.ac, s = a.createBufferSource(), b = a.createBiquadFilter(), k = a.createGain(); s.buffer = this[buf]; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; k.gain.value = v; s.connect(b).connect(k).connect(g); s.start(0, Math.random() * 3); stop.push(s);
    for (const [rate, depth, pitch] of wob || []) { const o = a.createOscillator(), og = a.createGain(); o.frequency.value = rate; og.gain.value = v * depth; o.connect(og).connect(k.gain); o.start(0); stop.push(o); if (pitch) { const fg = a.createGain(); fg.gain.value = pitch; o.connect(fg).connect(b.frequency); } }
  },
  voice(g, stop, freqs, type, v, filt) { const a = this.ac; let to = g; if (filt) { const m = a.createGain(); for (const [f, q, k] of filt) { const b = a.createBiquadFilter(), bg = a.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; bg.gain.value = k; m.connect(b).connect(bg).connect(g); } to = m; } return freqs.map((f, i) => { const o = a.createOscillator(), k = a.createGain(), l = a.createOscillator(), lg = a.createGain(); o.type = type; o.frequency.value = f; k.gain.value = v; l.frequency.value = 4.2 + (i * .37) % 1.3; lg.gain.value = f * .0045; l.connect(lg).connect(o.frequency); o.connect(k).connect(to); o.start(); l.start(); stop.push(o, l); return o; }); },
  /* ---- where we are: called whenever the room, the view, the hour or the step changes ---- */
  scene(p) { if (p.room && p.room !== this.place_.room) this.setRoom(p.room); Object.assign(this.place_, p); },
  mix() {
    const { room, view, hour = 10, stage, dark } = this.place_, bench = !['light', 'home', 'night'].includes(stage), V0 = this.vol, V = { music: V0.music * V0.bedMusic, place: V0.place * V0.bedPlace, touch: V0.touch }, t = this.ac.currentTime, W = this.surroundings(view, room, hour), k = (bench ? .45 : 1) * (this.bedside ? .85 : 1);
    this.near.gain.setTargetAtTime((bench ? .85 : .50) * V.touch * 1.5, t, .2); this.hall.gain.setTargetAtTime((bench ? .5 : .34) * V.touch * 1.5, t, .2); this.songNear.gain.setTargetAtTime(1.05 * V.music, t, .3); this.songHall.gain.setTargetAtTime(.50 * V.music, t, .3); this.places.gain.setTargetAtTime(V.place * 1.35, t, .4); this.skyDry.gain.setTargetAtTime(.24 * V.place, t, .4); this.skyWet.gain.setTargetAtTime(.28 * V.place, t, .4); this.placesNear.gain.setTargetAtTime(V.place * .7, t, .4);
    for (const n in this.wants) if (!(n in W)) { this.layer(n, 0); delete this.wants[n]; } for (const n in W) { const e = this.fetchSound(n.split(':')[0]), v = W[n] * k; if (e.ready && Math.abs(v - (this.wants[n] ?? -1)) > .004) { this.wants[n] = v; this.layer(n, v); } }
  },
  /* the small, unplanned sounds: each has an average gap in seconds */
  tick(dt) {
    if (!this.live()) return; this.clock_ = (this.clock_ || 0) + dt; if (this.clock_ > .4) { this.clock_ = 0; this.mix(); } this.sequence(dt);
    { const s = this.place_.sun ?? .6, k = this.place_.lift || 0; this.sunlight.frequency.setTargetAtTime(3400 + 9500 * s * (1 + .3 * k), this.ac.currentTime, .6); }
    const { room, stage } = this.place_; if (this.bedside || !['light', 'home'].includes(stage)) return; const church = room === 'chapel' || room === 'cathedral'; this.next.bell = this.next.bell ?? 30; if (church && (this.next.bell -= dt) <= 0) { this.next.bell = 55 + Math.random() * 70; const f = this.hz(this.tune.chord[0]); for (let i = 0; i < 3; i++) this.note('bells', f, .05, i * 2.6, { bus: this.places, pan: .4 }); this.note('bells', f, 0, 0); }
  },
  bird(kind) {
    const f = this.far, p = Math.random() * 1.8 - .9, v = .05 + Math.random() * .045, b = 2300 + Math.random() * 1500; if (kind === 0) for (let i = 0; i < 5; i++) this.tone(b * (1 + i * .02), .07, v, { wait: i * .11, atk: .008, to: b * 1.32, bus: f, pan: p });
    else if (kind === 1) { this.tone(b * 1.2, .22, v, { atk: .02, to: b * .86, bus: f, pan: p }); this.tone(b * .92, .30, v, { wait: .30, atk: .02, to: b * .74, bus: f, pan: p }); } else if (kind === 2) this.tone(b, .65, v * .8, { atk: .05, bus: f, pan: p, vib: 27, depth: .06 });
    else if (kind === 3) for (let i = 0; i < 3; i++) { this.tone(b * 1.4, .06, v, { wait: i * .26, atk: .006, to: b, bus: f, pan: p }); this.tone(b, .09, v, { wait: i * .26 + .08, atk: .006, to: b * 1.5, bus: f, pan: p }); }
    else [1, 1.19, .94, 1.33, 1.12].forEach((r, i) => this.tone(b * .72 * r, .13, v, { wait: i * .16, atk: .015, to: b * .72 * r * 1.05, bus: f, pan: p }));
  },
  thunder(near) {                       // the crack, the roll, and the hills sending it back
    if (!this.live()) return; const soft = this.bedside ? .35 : 1, v = (.55 + .45 * near) * soft, S = this.sky, R = Math.random; if (near > .35) { for (let i = 0; i < 5; i++) this.puff('white', .05 + R() * .07, 1800 + R() * 2200, .5, .30 * near * soft, { wait: i * .045 + R() * .03, bus: this.sky, pan: R() * .8 - .4 }); this.puff('white', .34, 700, .4, .55 * near * soft, { bus: S, shape: 'lowpass' }); }
    const boom = (at, k, len) => { this.puff('brown', len, 420, .4, 2.6 * v * k, { wait: at, atk: .03 + at * .05, to: 130, bus: S, shape: 'lowpass', pan: R() * 1.2 - .6 }); this.tone(96, len * .7, .5 * v * k, { wait: at, atk: .02, to: 46, bus: S }); }; const d = near > .35 ? .10 : 0; boom(d, 1, 1.5); for (let i = 0; i < 6; i++) boom(d + .28 + i * .30 + R() * .22, .72 * Math.pow(.80, i), .8 + R() * .6); boom(d + 2.5 + R() * .5, .34, 2.4); boom(d + 3.9 + R() * .7, .18, 2.8);
    if (this.songNear) { const t = this.ac.currentTime; this.songNear.gain.setTargetAtTime(.8, t, .05); this.songNear.gain.setTargetAtTime(1.05 * this.vol.music, t + 1.1, .9); }
  },
  hour() {},
  snuff(pan = 0) { if (!this.live()) return; this.puff('white', .16, 900, .5, .16, { atk: .012, to: 260, pan, shape: 'lowpass' }); this.puff('white', .5, 5200, .7, .022, { wait: .10, atk: .05, to: 2400, pan }); },
  /* every sort of lamp has its own voice, and all of them are in the chord */
  lamp(kind, on, pan, i) {
    if (kind === 'candle') on ? this.flame(pan) : this.snuff(pan); if (kind === 'paper') { this.puff('white', .10, 1300, .8, .16, { atk: .02, to: on ? 2400 : 700, pan }); } if (kind === 'bulb') { this.puff('white', .010, 3400, 3, .22, { pan }); this.tone(on ? 1900 : 1200, .025, .05, { pan }); } if (kind === 'crystal') this.puff('white', .5, 6400, 1.2, .025, { atk: .08, pan, bus: this.hall }); if (kind === 'flower') this.puff('white', .22, 2600, .7, .07, { atk: .07, to: on ? 4800 : 1200, pan }); if (kind === 'world') this.puff('brown', .5, 420, 1.2, .5, { atk: .12, pan, bus: this.hall });
    this.climb(i, on, pan);
  },
  knock2() { if (!this.live()) return; for (let i = 0; i < 4; i++) { const f = 330 + Math.random() * 380; this.tone(f, .11, .035, { wait: i * .06, to: f * 2, bus: this.hall, pan: Math.random() - .5 }); } },
  cord() { for (let i = 0; i < 5; i++) this.puff('white', .012, 2600 + i * 260, 5, .10, { wait: i * .026, pan: .6 }); this.tone(240, .09, .12, { wait: .15, to: 180, pan: .6 }); if (this.live()) this.touchThing(Math.random() * 4 | 0, .5, true, 1); },
  /* a new window opens on its own first notes, played by whoever has already arrived */
  arrival() { if (!this.live() || !this.musicOn) return; const T = this.tune, N = T.next || T, mood = this.moodName(N.mood), cast = this.castFor(this.place_.room, N.seed || 0, mood), here = [cast.gem, cast.fig, 'harp', 'vibes', 'piano'].find(k => { const e = this.store.get(k); return e && e.ready && !['cello', 'bass', 'organ', 'trombone', 'bells'].includes(k); }), sc = SCORE[mood].sc, m = (N.motif || []).filter(v => v != null).slice(0, 3), f = x => 146.83 * Math.pow(2, (x + (N.key || 0)) / 12); if (!here) return; m.forEach((v, i) => this.note(here, f(sc[v % 5] + 12 * Math.floor(v / 5) + 12), .036 + i * .004, .5 + i * .46, { pan: -.3 + i * .3, bus: this.sunlight })); },
  drop() { for (let i = 0; i < 4; i++) this.puff('white', .012, 2400 + i * 300, 5, .08, { wait: i * .03 }); if (this.live()) this.hit('tree', 1, .05, .06); },
  setVol(k, v) { this.vol[k] = v; if (this.near) this.mix(); },
  hushTo(v, tc) { if (this.near) this.out.gain.setTargetAtTime(.9 * v, this.ac.currentTime, tc); },
  /* knuckles on whatever the room is made of. Each has a pitched part, taken from the chord. */
  knock(kind, pan, soft) {
    if (soft && ['book', 'wood', 'paper', 'stone', 'leaf'].includes(kind)) { if (kind === 'wood' || kind === 'stone') this.puff('brown', .05, 320, 1, .30, { pan }); else this.puff('white', .11, kind === 'book' ? 1500 : 2600, .8, .045, { atk: .03, to: 2600, pan }); return; } if (soft) return;
    const h = this.hall, R = Math.random; if (kind === 'stone') { this.puff('brown', .08, 260, .8, 1.5, { pan }); this.puff('brown', .12, 240, .8, 1.0, { pan, bus: h }); this.puff('white', .015, 1500, 1.2, .12, { pan }); }
    if (kind === 'wood') { const f = 190 + R() * 60; this.tone(f, .11, .20, { pan, to: f * .92 }); this.tone(f * 2.4, .06, .10, { pan }); this.puff('white', .014, 1200, 1, .12, { pan }); } if (kind === 'tile' || kind === 'crystal') { const f = this.hz(this.tune.chord[R() * 4 | 0] + 24); this.chime(f, .055, kind === 'crystal' ? 1.8 : .9, { pan }); this.chime(f, .04, 1.2, { pan, bus: h }); }
    if (kind === 'book') { this.puff('white', .20, 1700, .7, .13, { atk: .06, to: 3000, pan }); this.puff('brown', .07, 300, 1, .9, { wait: .24, pan }); } if (kind === 'concrete') { this.puff('brown', .06, 300, 1, 1.2, { pan }); this.puff('white', .02, 2400, 1, .10, { pan, bus: h }); } if (kind === 'leaf') for (let i = 0; i < 6; i++) this.puff('white', .08, 2400 + R() * 2600, .9, .08, { wait: i * .04, atk: .015, pan }); if (kind === 'paper') { this.puff('white', .05, 900, 1.2, .22, { pan }); this.tone(230, .07, .10, { pan, to: 200 }); }
    if (kind === 'splash') { for (let i = 0; i < 6; i++) { const f = 420 + R() * 900; this.tone(f, .10, .06, { wait: i * .045 + R() * .03, to: f * 1.9, pan, bus: i % 2 ? h : this.near }); } this.puff('white', .28, 1500, .6, .14, { atk: .01, to: 500, pan }); } this.touchThing(R() * 4 | 0, pan, true, .7);
  },
  /* the view answers too */
  answer(view, pan) {
    view = (typeof VIEWS !== 'undefined' && VIEWS[view] && VIEWS[view].taps) || view;   // a newer view answers a touch with the voice of the old one it is nearest to
    const f = this.place_.room === 'open' ? this.near : this.far, h = this.hall, R = Math.random, c = this.tune.chord, up = (i, o = 2) => this.hz(c[i % 4] + 12 * o); this.touchThing(R() * 4 | 0, pan, true, .7);
    if (view === 'garden') { for (let i = 0; i < 7; i++) this.puff('white', .05, 900 + R() * 500, 1.2, .16, { wait: i * .065, atk: .012, pan, bus: f }); this.bird(R() * 5 | 0); }
    if (view === 'sea') { this.puff('white', .9, 900, .5, .30, { atk: .03, to: 320, pan, bus: f }); for (let i = 0; i < 5; i++) this.tone(500 + R() * 700, .09, .04, { wait: .1 + R() * .4, to: 1100 + R() * 600, pan, bus: f }); }
    if (view === 'winter') for (let i = 0; i < 7; i++) this.chime(up(R() * 4 | 0, 3), .016, .9, { wait: i * .06, pan, bus: h });
    if (view === 'autumn') for (let i = 0; i < 9; i++) this.puff('white', .10, 2600 + R() * 2600, .8, .09, { wait: i * .05 + R() * .04, atk: .02, pan, bus: f });
    if (view === 'blossom') [0, 2, 4, 3, 1].forEach((d, i) => this.chime(up(d), .035, 1.5, { wait: i * .085, pan, bus: h }));
    if (view === 'reef') for (let i = 0; i < 10; i++) this.tone(240 + R() * 520, .07, .07, { wait: i * .05 + R() * .04, to: 800 + R() * 900, pan, bus: h });
    if (view === 'city') { this.puff('brown', .14, 170, .8, 1.5, { pan, bus: f }); this.puff('brown', .5, 120, .6, 1.0, { wait: .03, pan, bus: h }); for (let i = 0; i < 12; i++) this.puff('white', .03, 3500 + R() * 3000, 1.5, .12, { wait: .25 + R() * .8, pan: R() * 1.6 - .8, bus: f }); }
    if (view === 'desert') { this.puff('white', .7, 1500, .5, .16, { atk: .08, to: 500, pan, bus: f }); [0, 1, 2].forEach(i => this.chime(up(i), .03, 1.6, { wait: i * .12, pan, bus: h })); }
    if (view === 'falls') { this.puff('white', .8, 1300, .4, .28, { atk: .03, to: 420, pan, bus: f }); this.bird(R() * 5 | 0); for (let i = 0; i < 4; i++) this.tone(600 + R() * 700, .08, .05, { wait: R() * .4, to: 1500, pan, bus: f }); }
    if (view === 'cosmos') { this.tone(1760, 1.1, .06, { to: 330, pan, bus: h }); [0, 2, 4].forEach((d, i) => this.tone(up(d), 2.2, .04, { wait: .1 + i * .12, atk: .1, pan, bus: h })); }
  },
  flame() { this.puff('crackle', .12, 3200, .6, .8); this.puff('white', .30, 1100, .5, .13, { wait: .05, atk: .05, to: 420 }); },

  /* ---- hands at work. rub: a continuous sound that follows the speed of the finger ---- */
  rub(kind, speed) {
    const K = { score: ['grit', 3600, 1.1, .85, .55], pencil: ['white', 2300, 1.0, .10, .9], sizzle: ['crackle', 4200, .5, 1.2, 1] }[kind]; let l = this.layers['rub_' + kind];
    if (!this.live() || !speed) { if (l) { const t = this.ac.currentTime; l.g.gain.setTargetAtTime(0, t, .035); if (l.g2) l.g2.gain.setTargetAtTime(0, t, .035); l.stop.forEach(s => { try { s.stop(t + .3); } catch (e) {} }); delete this.layers['rub_' + kind]; } return; }
    const a = this.ac, t = a.currentTime, v = Math.min(1, speed);
    if (!l) {
      const s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(); s.buffer = this[K[0]]; s.loop = true; b.type = 'bandpass'; b.frequency.value = K[1]; b.Q.value = K[2]; g.gain.value = 0; s.connect(b).connect(g).connect(this.near); s.start(0, Math.random() * 3); l = this.layers['rub_' + kind] = { g, s, b, stop: [s] };
      if (kind === 'score') { const o = a.createBufferSource(), r = a.createBiquadFilter(), g2 = a.createGain(); o.buffer = this.white; o.loop = true; r.type = 'bandpass'; r.frequency.value = 2900; r.Q.value = 26; g2.gain.value = 0; o.connect(r).connect(g2).connect(this.near); g2.connect(this.hall); o.start(); Object.assign(l, { r, g2 }); l.stop.push(o); }
      if (kind === 'sizzle') { const o = a.createBufferSource(), r = a.createBiquadFilter(), g2 = a.createGain(); o.buffer = this.white; o.loop = true; r.type = 'highpass'; r.frequency.value = 5200; g2.gain.value = 0; o.connect(r).connect(g2).connect(this.near); o.start(); Object.assign(l, { g2 }); l.stop.push(o); }
    }
    l.g.gain.setTargetAtTime(K[3] * (.18 + .82 * v), t, .03); l.s.playbackRate.setTargetAtTime(K[4] + v * .85, t, .04); l.b.frequency.setTargetAtTime(K[1] * (.72 + .65 * v), t, .04);
    if (kind === 'score') { l.g2.gain.setTargetAtTime(.05 + .30 * v, t, .04); l.r.frequency.setTargetAtTime(2300 + 2600 * v + Math.random() * 260, t, .03); } if (kind === 'sizzle') l.g2.gain.setTargetAtTime(.05 * v, t, .05);
  },
  pitch(area) { return 620 / Math.pow(Math.max(area, .0008) / .01, .33); },
  place(area = .01) { const f = this.pitch(area) * (.98 + Math.random() * .04); this.chime(f * 1.5, .065, .55); this.puff('brown', .06, 240, 1, .5); this.puff('white', .015, 5200, .8, .12); },
  line() { this.puff('white', .07, 2100, .9, .05, { atk: .01 }); },
  tap() { this.puff('white', .012, 2600, 1.4, .10); this.tone(1250, .05, .018); },
  snap(area = .01) {                                    // the run of the crack, the break, then chips landing
    const f = this.pitch(area); for (let i = 0; i < 9; i++) this.puff('white', .010, 3200 + i * 420, 2.4, .16 + i * .02, { wait: i * .010 }); this.puff('white', .07, 5200, .6, .75, { wait: .095 }); this.puff('brown', .09, 210, .8, 1.0, { wait: .095 }); this.chime(f, .17, 1.5, { wait: .098 }); this.chime(f * 1.34, .08, 1.1, { wait: .104, bus: this.hall });
    for (let i = 0; i < 11; i++) { const w = .20 + Math.random() ** 1.6 * .75; this.chime(2600 + Math.random() * 4200, .016 + Math.random() * .022, .20 + Math.random() * .25, { wait: w, pan: Math.random() * 1.4 - .7 }); }
  },
  /* each joint closed in one sweep sounds a step higher than the last */
  bead(n = 0) { const k = Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][n % 8] / 12); this.puff('white', .30, 6200, .5, .11, { atk: .01, to: 2600 }); this.tone(660 * k, .10, .05, { to: 1180 * k }); this.chime(1480 * k, .018, .5, { wait: .05 }); },
  /* a piece cut free with a swipe: short and bright, and the band counts them up the scale */
  crack(area = .01, n = 0) { const f = this.pitch(area); this.puff('white', .05, 5600, .9, .17, { atk: .002 }); this.puff('white', .10, 2600, 1.4, .06, { wait: .03 }); this.chime(f * 2, .05, .4); this.tone(f * 3.02, .05, .03, { to: f * 2.3 }); if (this.live()) this.climb(n, true, 0); },
  bad() { this.tone(170, .24, .10, { type: 'triangle', to: 105 }); this.puff('brown', .12, 260, 1, .5); },
  dawn() { const c = this.tune.chord; c.concat(c.map(x => x + 12)).forEach((x, i) => this.note('harp', this.hz(x), .07 + i * .004, .4 + i * .19)); c.forEach(x => this.note('strhi', this.hz(x + 12), .05, 0, { hold: 5, atk: 2.4, rel: 2 })); this.hit('tree', 1, .06, 1.6); },
  win() { this.tune.chord.concat(this.tune.chord.map(x => x + 12)).forEach((x, i) => this.note('harp', this.hz(x + 12), .09, i * .075)); this.hit('tree', 1, .07, .3); }
};
