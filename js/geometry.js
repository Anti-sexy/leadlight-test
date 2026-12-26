/* Panel space: y runs 0..1 downward, x runs 0..A. Lines are flat [x,y,x,y...] arrays. */
const TAU = Math.PI * 2;
const arcPts = (cx, cy, r, a0, a1, n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * (6 + r * 40)))) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } return o; };
const circlePts = (cx, cy, r) => arcPts(cx, cy, r, 0, TAU);

const SHAPES = {
  tall:   { name: 'Tall',    A: .66,  path: A => [0, 0, A, 0, A, 1, 0, 1, 0, 0] },
  gothic: { name: 'Gothic',  A: .6,   path: A => { const h = A * Math.sin(Math.PI / 3); return [0, 1, 0, h, ...arcPts(A, h, A, Math.PI, Math.PI * 4 / 3, 26).slice(2), ...arcPts(0, h, A, -Math.PI / 3, 0, 26).slice(2), A, 1, 0, 1]; } },
  arch:   { name: 'Arch',    A: .7,   path: A => [0, 1, ...arcPts(A / 2, A / 2, A / 2, Math.PI, TAU, 48), A, 1, 0, 1] },
  round:  { name: 'Round',   A: 1,    path: () => arcPts(.5, .5, .5, 0, TAU, 120) },
  square: { name: 'Square',  A: 1,    path: () => [0, 0, 1, 0, 1, 1, 0, 1, 0, 0] },
  wide:   { name: 'Wide',    A: 1.45, path: A => [0, 0, A, 0, A, 1, 0, 1, 0, 0] },
  hex:    { name: 'Hexagon', A: 1.1547, path: A => [A, .5, A * .75, 1, A * .25, 1, 0, .5, A * .25, 0, A * .75, 0, A, .5] },
  oval:   { name: 'Oval',    A: .74,  path: A => { const o = []; for (let i = 0; i <= 110; i++) { const a = i / 110 * TAU; o.push(A / 2 + Math.cos(a) * A / 2, .5 + Math.sin(a) * .5); } return o; } }
};
const aspect = s => SHAPES[s].A;
const outline = s => SHAPES[s].path(SHAPES[s].A);

/* Symmetry: each drawn line keeps its own rule, so moving or erasing it moves every copy. */
const SYMMETRY = { none: 'Off', m: 'Mirror', k2: '×4', k3: '×6', k4: '×8', k6: '×12', k12: '×24', r8: 'Spin 8' };
function symMaps(sym, A) {
  const cx = A / 2, cy = .5, maps = [];
  if (!sym || sym === 'none') return [(x, y) => [x, y]];
  if (sym === 'm') return [(x, y) => [x, y], (x, y) => [A - x, y]];
  const n = +sym.slice(1), mir = sym[0] === 'k';
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a);
    maps.push((x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
    if (mir) maps.push((x, y) => { const X = cx - x; return [cx + X * c - (y - cy) * s, cy + X * s + (y - cy) * c]; });
  }
  return maps;
}
function expand(work) {
  const A = aspect(work.shape), out = [], seen = new Set();
  work.lines.forEach((l, i) => {
    for (const m of symMaps(l.s, A)) {
      const q = []; for (let k = 0; k < l.p.length; k += 2) q.push(...m(l.p[k], l.p[k + 1]));
      const n = q.length, r = v => Math.round(v * 500), a = r(q[0]) + ',' + r(q[1]), b = r(q[n - 2]) + ',' + r(q[n - 1]);
      const key = i + '|' + (a < b ? a + ';' + b : b + ';' + a) + '|' + r(q.reduce((s, v) => s + v, 0) / n);
      if (seen.has(key)) continue; seen.add(key);
      out.push({ p: q, src: i });
    }
  });
  return out;
}

/* Freehand strokes: thin out the points, then round the corners. */
function simplify(p, tol) {
  if (p.length <= 4) return p.slice();
  const keep = new Uint8Array(p.length / 2); keep[0] = keep[keep.length - 1] = 1;
  const go = (a, b) => {
    let best = tol, k = -1;
    for (let i = a + 1; i < b; i++) { const d = segDist(p[i * 2], p[i * 2 + 1], p[a * 2], p[a * 2 + 1], p[b * 2], p[b * 2 + 1]); if (d > best) { best = d; k = i; } }
    if (k > 0) { keep[k] = 1; go(a, k); go(k, b); }
  };
  go(0, keep.length - 1);
  const o = []; keep.forEach((v, i) => v && o.push(p[i * 2], p[i * 2 + 1])); return o;
}
function chaikin(p, times = 2) {
  for (let t = 0; t < times; t++) {
    const o = [p[0], p[1]];
    for (let i = 0; i + 3 < p.length; i += 2) o.push(p[i] * .75 + p[i + 2] * .25, p[i + 1] * .75 + p[i + 3] * .25, p[i] * .25 + p[i + 2] * .75, p[i + 1] * .25 + p[i + 3] * .75);
    o.push(p[p.length - 2], p[p.length - 1]); p = o;
  }
  return p;
}
function segDist(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}
function nearestOn(p, x, y) {            // closest point on a polyline
  let best = { d: 9 };
  for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = p[i], ay = p[i + 1], dx = p[i + 2] - ax, dy = p[i + 3] - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
    const X = ax + dx * t, Y = ay + dy * t, d = Math.hypot(x - X, y - Y); if (d < best.d) best = { d, x: X, y: Y, i: i / 2 + t };
  }
  return best;
}

/* Lines -> pieces. Draw the lines on a small bitmap, flood each enclosed area, and note
   where each piece is widest and where three or more pieces meet (the solder joints). */
function partition(work, res = 900) {
  const A = aspect(work.shape), S = res / Math.max(1, A), W = Math.round(A * S), H = Math.round(S), cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d', { willReadFrequently: true }), trace = p => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i] * S, p[i + 1] * S); };
  c.fillStyle = '#fff'; trace(outline(work.shape)); c.fill();
  c.globalCompositeOperation = 'source-atop'; c.strokeStyle = '#000'; c.lineWidth = Math.max(1.7, 2.3 * res / 900); c.lineCap = c.lineJoin = 'round';
  const lines = expand(work); for (const l of lines) { trace(l.p); c.stroke(); }
  const px = c.getImageData(0, 0, W, H).data, n = W * H, lab = new Int32Array(n);   // 0 outside, -1 line, -2 to fill
  for (let i = 0; i < n; i++) lab[i] = px[i * 4 + 3] < 128 ? 0 : px[i * 4] < 140 ? -1 : -2;
  const pieces = [null], stack = new Int32Array(n * 2), min = n * 6e-5 / Math.max(1, A);
  for (let s = 0; s < n; s++) {
    if (lab[s] !== -2) continue;
    const id = pieces.length; let top = 0, area = 0, start = top; stack[top++] = s; lab[s] = id;
    let q = 0; while (q < top) {
      const i = stack[q++], x = i % W; area++;
      if (x > 0 && lab[i - 1] === -2) { lab[i - 1] = id; stack[top++] = i - 1; }
      if (x < W - 1 && lab[i + 1] === -2) { lab[i + 1] = id; stack[top++] = i + 1; }
      if (i >= W && lab[i - W] === -2) { lab[i - W] = id; stack[top++] = i - W; }
      if (i < n - W && lab[i + W] === -2) { lab[i + W] = id; stack[top++] = i + W; }
    }
    if (area < min || pieces.length > 1000) { for (let k = 0; k < top; k++) lab[stack[k]] = -1; continue; }
    pieces.push({ id, area: area / (S * S), r: 0, x: 0, y: 0, x0: 9, y0: 9, x1: 0, y1: 0 });
  }
  // distance to the nearest line, for the widest point of each piece
  const d = new Float32Array(n);
  for (let i = 0; i < n; i++) d[i] = lab[i] > 0 ? 1e4 : 0;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (d[i]) d[i] = !x || !y || x === W - 1 || y === H - 1 ? 1 : Math.min(d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + 1.41, d[i - W + 1] + 1.41);
  for (let y = H - 1, i = n - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--, i--) if (d[i]) {
    if (x && y && x < W - 1 && y < H - 1) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + 1.41, d[i + W - 1] + 1.41);
    const p = pieces[lab[i]], X = (x + .5) / S, Y = (y + .5) / S;
    if (d[i] / S > p.r) { p.r = d[i] / S; p.x = X; p.y = Y; }
    if (X < p.x0) p.x0 = X; if (X > p.x1) p.x1 = X; if (Y < p.y0) p.y0 = Y; if (Y > p.y1) p.y1 = Y;
  }
  // grow pieces under the lead until they touch
  let q = 0, top = 0;
  for (let i = 0; i < n; i++) if (lab[i] > 0) { const x = i % W; if ((x && lab[i - 1] === -1) || (x < W - 1 && lab[i + 1] === -1) || (i >= W && lab[i - W] === -1) || (i < n - W && lab[i + W] === -1)) stack[top++] = i; }
  while (q < top) {
    const i = stack[q++], x = i % W, id = lab[i];
    if (x > 0 && lab[i - 1] === -1) { lab[i - 1] = id; stack[top++] = i - 1; }
    if (x < W - 1 && lab[i + 1] === -1) { lab[i + 1] = id; stack[top++] = i + 1; }
    if (i >= W && lab[i - W] === -1) { lab[i - W] = id; stack[top++] = i - W; }
    if (i < n - W && lab[i + W] === -1) { lab[i + W] = id; stack[top++] = i + W; }
  }
  for (let i = 0; i < n; i++) if (lab[i] < 0) lab[i] = 0;
  const joints = [], at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : lab[y * W + x];
  if (res > 400) for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
    const a = at(x, y), b = at(x + 1, y), e = at(x, y + 1), f = at(x + 1, y + 1);
    if (a === b && a === e && a === f) continue;
    const m = new Set([a, b, e, f]); if (m.size < 3) continue;
    const X = (x + 1) / S, Y = (y + 1) / S, near = joints.find(j => Math.hypot(j.x - X, j.y - Y) < .02);
    if (near) { near.n++; near.x += (X - near.x) / near.n; near.y += (Y - near.y) / near.n; } else joints.push({ x: X, y: Y, n: 1, q: 0, r: 0 });
  }
  return { A, W, H, S, lab, pieces, joints, lines };
}
const pieceAt = (g, x, y) => { const X = Math.floor(x * g.S), Y = Math.floor(y * g.S); return X < 0 || Y < 0 || X >= g.W || Y >= g.H ? 0 : g.lab[Y * g.W + X]; };

function looseEnds(work, lines) {        // line ends that stop short of anything
  const edge = outline(work.shape), out = [];
  for (const l of lines) {
    const p = l.p, n = p.length; if (Math.hypot(p[0] - p[n - 2], p[1] - p[n - 1]) < .006) continue;
    for (const k of [0, n - 2]) {
      const x = p[k], y = p[k + 1]; if (nearestOn(edge, x, y).d < .012) continue;
      let hit = false;
      for (const o of lines) { if (o === l) { const rest = k ? p.slice(0, Math.max(4, n - 12)) : p.slice(Math.min(12, n - 4)); hit = n > 24 && nearestOn(rest, x, y).d < .005; } else hit = nearestOn(o.p, x, y).d < .008; if (hit) break; }
      if (!hit && inShape(edge, x, y)) out.push({ x, y });
    }
    if (out.length > 60) break;
  }
  return out;
}
/* Finish lines that stop short: trim a stub that overshot, or run the line on until it meets something. */
function joinEnds(work) {
  const edge = outline(work.shape); let fixed = 0;
  const cross = (ax, ay, bx, by, p, skip) => { let best = null; for (let i = 0; i + 3 < p.length; i += 2) { const dx = bx - ax, dy = by - ay, ex = p[i + 2] - p[i], ey = p[i + 3] - p[i + 1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue; const t = ((p[i] - ax) * ey - (p[i + 1] - ay) * ex) / den, u = ((p[i] - ax) * dy - (p[i + 1] - ay) * dx) / den; if (t > skip && t <= 1 && u >= -.0001 && u <= 1.0001 && (!best || t < best)) best = t; } return best; };
  for (let pass = 0; pass < 2; pass++) for (let li = 0; li < work.lines.length; li++) for (const side of [0, 1]) {
    const all = expand(work), me = all.find(l => l.src === li), loose = looseEnds(work, all); let p = work.lines[li].p.slice(); if (side === 0) p = flip(p); const n = p.length, x = p[n - 2], y = p[n - 1];
    if (!loose.some(e => Math.hypot(e.x - x, e.y - y) < .002)) continue; const rest = all.filter(l => l !== me).map(l => l.p).concat([edge]); let done = false, back = 0;
    for (let i = n - 2; i >= 2 && back < .045 && !done; i -= 2) { const ax = p[i], ay = p[i + 1], bx = p[i - 2], by = p[i - 1], len = Math.hypot(bx - ax, by - ay); let t = null; for (const r of rest) { const c = cross(ax, ay, bx, by, r, 0); if (c != null && (t == null || c < t)) t = c; } if (t != null && back + t * len < .045) { p = p.slice(0, i); p.push(ax + (bx - ax) * t, ay + (by - ay) * t); done = true; } back += len; }
    if (!done) { let k = n - 4; while (k > 0 && Math.hypot(p[k] - x, p[k + 1] - y) < .012) k -= 2; const l = Math.hypot(x - p[k], y - p[k + 1]) || 1, dx = (x - p[k]) / l, dy = (y - p[k + 1]) / l; let t = null; for (const r of rest.concat([p.slice(0, Math.max(4, k))])) { const c = cross(x, y, x + dx * .45, y + dy * .45, r, .0005); if (c != null && (t == null || c < t)) t = c; }
      let near = { d: .05 }; for (const r of rest) { const q = nearestOn(r, x, y); if (q.d < near.d) near = q; } if (near.x != null && (t == null || t * .45 > near.d * 2.5)) { p.push(near.x, near.y); done = true; } else if (t != null) { p.push(x + dx * .45 * t, y + dy * .45 * t); done = true; } }
    if (done) { if (side === 0) p = flip(p); work.lines[li].p = p.map(v => +v.toFixed(4)); fixed++; }
  }
  return fixed;
}
const flip = p => { const o = []; for (let i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; };
function inShape(p, x, y) { let c = false; for (let i = 0; i + 3 < p.length; i += 2) if ((p[i + 1] > y) !== (p[i + 3] > y) && x < (p[i + 2] - p[i]) * (y - p[i + 1]) / (p[i + 3] - p[i + 1]) + p[i]) c = !c; return c; }

/* Outline of one piece, for the cutting bench: walk its border, then smooth and space it evenly. */
function contour(g, id) {
  const { W, H, S, lab } = g, is = (x, y) => x >= 0 && y >= 0 && x < W && y < H && lab[y * W + x] === id;
  let sx = -1, sy = 0; const p = g.pieces[id];
  for (let y = Math.max(0, Math.floor(p.y0 * S) - 4); y < H && sx < 0; y++) for (let x = 0; x < W; x++) if (is(x, y)) { sx = x; sy = y; break; }
  const dir = [[1, 0], [0, 1], [-1, 0], [0, -1]], raw = []; let x = sx, y = sy, d = 0, guard = 0;   // walk pixel corners, piece on the right
  do {
    raw.push(x / S, y / S);
    const ahead = [[x, y - 1, x, y], [x, y, x - 1, y], [x - 1, y, x - 1, y - 1], [x - 1, y - 1, x, y - 1]][d];
    const L = is(ahead[0], ahead[1]), R = is(ahead[2], ahead[3]);
    if (L) d = (d + 3) % 4; else if (!R) { d = (d + 1) % 4; raw.length -= 2; if (++guard > 1e6) break; continue; }
    x += dir[d][0]; y += dir[d][1];
  } while ((x !== sx || y !== sy) && ++guard < 1e6);
  raw.push(raw[0], raw[1]);
  const p1 = simplify(raw, 1.3 / S); let len = 0; const cum = [0];
  for (let i = 0; i + 3 < p1.length; i += 2) cum.push(len += Math.hypot(p1[i + 2] - p1[i], p1[i + 3] - p1[i + 1]));
  const n = Math.max(40, Math.min(220, Math.round(len / .008))), out = []; let k = 0;
  for (let i = 0; i < n; i++) { const t = len * i / n; while (cum[k + 1] < t) k++; const f = (t - cum[k]) / (cum[k + 1] - cum[k] || 1); out.push([p1[k * 2] + (p1[k * 2 + 2] - p1[k * 2]) * f, p1[k * 2 + 1] + (p1[k * 2 + 3] - p1[k * 2 + 1]) * f]); }
  return { pts: out, len };
}
