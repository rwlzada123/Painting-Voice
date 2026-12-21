// flowers.js: flower heads, stems, pots, vases and other garden things.
// Flower head functions take the center point (cx, cy) in page coordinates.
import { region, part, line, dot, g, moving, rect, circle, ellipse, poly, smooth, star, capsule, scallop, leaf, petal, heart, tube, polar, wedge } from './svg.js';

// ---------- flower heads ----------

export function daisy(cx, cy, r = 40, n = 12) {
  let f = '';
  for (let i = 0; i < n; i++) f += region(petal(cx, cy, r, r * 0.26, (360 / n) * i));
  return part('petal', f) + part('middle|center', region(circle(cx, cy, r * 0.36)));
}

export function sunflower(cx, cy, r = 60, face = false) {
  let f = '';
  for (let i = 0; i < 16; i++) f += region(petal(cx, cy, r, r * 0.2, 22.5 * i + 11));
  for (let i = 0; i < 16; i++) f += region(petal(cx, cy, r * 0.85, r * 0.18, 22.5 * i));
  f = part('petal', f) + part('middle|center|face', region(circle(cx, cy, r * 0.45)));
  if (face) {
    f += dot(cx - r * 0.15, cy - r * 0.08, 4.5) + dot(cx + r * 0.15, cy - r * 0.08, 4.5) +
      line(`M${cx - r * 0.18} ${cy + r * 0.12}Q${cx} ${cy + r * 0.3} ${cx + r * 0.18} ${cy + r * 0.12}`);
  } else {
    for (let i = 0; i < 7; i++) f += dot(...polar(cx, cy, r * 0.25, i * 51), 2.5);
    f += dot(cx, cy, 2.5);
  }
  return f;
}

export function tulip(cx, cy, s = 1) {
  const P = (pts) => smooth(pts.map(([x, y]) => [cx + x * s, cy + y * s]));
  return part('petal', region(P([[-36, -52], [-8, -28], [4, 26], [-30, 16], [-42, -16]])) +
    region(P([[36, -52], [8, -28], [-4, 26], [30, 16], [42, -16]])) +
    region(P([[0, -48], [22, -16], [18, 18], [0, 28], [-18, 18], [-22, -16]])));
}

export function rose(cx, cy, r = 38) {
  return part('petal', region(scallop(cx, cy, r, r * 0.92, 7, 1.08)) + region(scallop(cx, cy - 2, r * 0.66, r * 0.6, 5, 1.1))) +
    part('middle|center', region(circle(cx, cy - 4, r * 0.32))) +
    line(`M${cx} ${cy - 4}m-4 0a4 4 0 1 1 8 0a8 8 0 1 1 -14 2`);
}

export function bell(cx, cy, s = 1) {
  const P = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${cx + x * s} ${cy + y * s}`);
  return region(P('M-14 0C-16 -26 -8 -32 0 -32C8 -32 16 -26 14 0L22 12L10 8L0 14L-10 8L-22 12Z'));
}

export function lotus(cx, cy, s = 1) {
  let f = '';
  [-150, -120, -60, -30].forEach((a) => { f += region(leaf(cx, cy, 70 * s, 18 * s, a)); });
  f += region(leaf(cx, cy, 80 * s, 20 * s, -90));
  return part('petal', f) + part('middle|center', region(ellipse(cx, cy, 30 * s, 10 * s)));
}

export function fivePetal(cx, cy, r = 14) {
  let f = '';
  for (let i = 0; i < 5; i++) f += region(circle(...polar(cx, cy, r, i * 72 - 90), r * 0.72));
  return part('petal', f) + part('middle|center', region(circle(cx, cy, r * 0.55)));
}

// ---------- stems ----------

// A flower on a stem from (x, gy) up h units. head(cx, cy) draws the flower.
export function stemFlower(x, gy, h, head, o = {}) {
  const { lean = 0, leaves = 2, phase = 0, amp = 4 } = o;
  const top = [x + lean, gy - h];
  let s = part('stem', region(tube([[x, gy], [x + lean * 0.2, gy - h * 0.5], top], 5, 4)));
  if (leaves > 0) s += part('leaf', region(leaf(x + lean * 0.1, gy - h * 0.3, 52, 15, -30)));
  if (leaves > 1) s += part('leaf', region(leaf(x + lean * 0.25, gy - h * 0.55, 48, 14, -150)));
  s += head(top[0], top[1]);
  return moving(s, 'swing', { cx: x, cy: gy, amp, speed: 0.6, phase });
}

// ---------- containers ----------

export function pot(x, gy, w = 130, h = 110, band = true) {
  let p = region(poly([[x - w / 2 + 14, gy - h + 24], [x + w / 2 - 14, gy - h + 24], [x + w / 2 - 28, gy], [x - w / 2 + 28, gy]]));
  if (band) p += part('stripe|band', region(poly([[x - w / 2 + 18, gy - h + 50], [x + w / 2 - 18, gy - h + 50], [x + w / 2 - 22, gy - h + 70], [x - w / 2 + 22, gy - h + 70]])));
  return p + part('rim', region(rect(x - w / 2, gy - h, w, 28, 5)));
}

export function vase(x, gy, s = 1) {
  const P = (pts) => smooth(pts.map(([px, py]) => [x + px * s, gy + py * s]));
  let v = region(P([[-30, 0], [-56, -50], [-52, -110], [-24, -150], [-30, -178], [30, -178], [24, -150], [52, -110], [56, -50], [30, 0]]));
  v += part('stripe|band', region(poly([[x - 54 * s, gy - 90 * s], [x + 54 * s, gy - 90 * s], [x + 56 * s, gy - 66 * s], [x - 56 * s, gy - 66 * s]])));
  return v;
}

export function basket(x, gy, w = 220) {
  let b = part('handle', region(tube([[x - w / 2 + 16, gy - 70], [x - w / 4, gy - 190], [x + w / 4, gy - 190], [x + w / 2 - 16, gy - 70]], 7, 7)));
  b += region(poly([[x - w / 2, gy - 90], [x + w / 2, gy - 90], [x + w / 2 - 24, gy], [x - w / 2 + 24, gy]]));
  b += line(`M${x - w / 2 + 8} ${gy - 60}H${x + w / 2 - 8}M${x - w / 2 + 16} ${gy - 30}H${x + w / 2 - 16}`);
  for (let i = 1; i < 6; i++) b += line(`M${x - w / 2 + (w / 6) * i} ${gy - 90}L${x - w / 2 + 24 + ((w - 48) / 6) * i} ${gy}`);
  return b + part('rim', region(rect(x - w / 2 - 8, gy - 100, w + 16, 16, 6)));
}

export function windowBox(x, gy, w = 360) {
  return region(rect(x - w / 2, gy - 60, w, 60, 6)) + part('rim', region(rect(x - w / 2 - 10, gy - 70, w + 20, 14, 5))) +
    part('panel|square', region(rect(x - w / 2 + 30, gy - 46, 60, 32, 4)) + region(rect(x + w / 2 - 90, gy - 46, 60, 32, 4)));
}

export function wateringCan(x, gy, s = 1) {
  const P = (px, py) => [x + px * s, gy + py * s];
  let c = part('spout', region(tube([P(-60, -80), P(-100, -110), P(-130, -150)], 9 * s, 7 * s)) +
    region(poly([P(-150, -170), P(-120, -140), P(-110, -150), P(-140, -180)])));
  c += part('handle', region(tube([P(30, -140), P(80, -150), P(90, -90), P(60, -50)], 8 * s, 8 * s)));
  c += region(poly([P(-70, 0), P(-60, -140), P(60, -140), P(70, 0)]));
  c += part('rim|top', region(poly([P(-62, -140), P(62, -140), P(60, -120), P(-60, -120)])));
  c += part('heart', region(heart(x, gy - 64 * s, 22 * s)));
  return c;
}

export function cactus(x, gy, s = 1) {
  const P = (px, py) => [x + px * s, gy + py * s];
  let c = part('arm', region(capsule(...P(-50, -120), ...P(-50, -170), 16 * s)) + region(capsule(...P(-50, -110), ...P(-20, -110), 16 * s)) +
    region(capsule(...P(50, -140), ...P(50, -200), 16 * s)) + region(capsule(...P(50, -130), ...P(20, -130), 16 * s)));
  c += part('body|trunk', region(capsule(...P(0, -40), ...P(0, -250), 34 * s)));
  c += line(`M${x} ${gy - 270 * s}V${gy - 60 * s}M${x - 16 * s} ${gy - 250 * s}V${gy - 70 * s}M${x + 16 * s} ${gy - 250 * s}V${gy - 70 * s}`);
  c += part('flower', fivePetal(x, gy - 290 * s, 12 * s));
  return moving(c, 'swing', { cx: x, cy: gy, amp: 3, speed: 0.8 });
}

export function ribbon(x, y) {
  return part('loop', region(poly([[x, y], [x - 46, y - 22], [x - 46, y + 22]])) + region(poly([[x, y], [x + 46, y - 22], [x + 46, y + 22]]))) +
    part('tail|end', region(poly([[x - 6, y + 6], [x - 30, y + 70], [x - 14, y + 64], [x - 8, y + 80], [x + 4, y + 10]])) +
    region(poly([[x + 6, y + 6], [x + 30, y + 70], [x + 14, y + 64], [x + 8, y + 80], [x - 4, y + 10]]))) +
    part('knot|middle', region(circle(x, y, 11)));
}

export function leafPair(x, y, len = 50) {
  return region(leaf(x, y, len, len * 0.3, -40)) + region(leaf(x, y, len, len * 0.3, -140));
}

export function mushroom(x, gy, s = 1) {
  const P = (px, py) => `${x + px * s} ${gy + py * s}`;
  let m = part('stem|stalk', region(`M${P(-18, 0)}L${P(-14, -50)}L${P(14, -50)}L${P(18, 0)}Z`));
  m += part('cap|top', region(`M${P(-56, -46)}Q${P(-56, -110)} ${P(0, -112)}Q${P(56, -110)} ${P(56, -46)}Z`));
  m += part('spot|dot', region(circle(x - 24 * s, gy - 78 * s, 9 * s)) + region(circle(x + 20 * s, gy - 88 * s, 7 * s)) + region(circle(x + 6 * s, gy - 62 * s, 6 * s)));
  return m;
}
