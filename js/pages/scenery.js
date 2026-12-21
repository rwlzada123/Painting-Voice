// scenery.js: backgrounds and props shared by many pages.
// All coordinates are in the 800 x 600 page space unless a function says otherwise.
import {
  region, part, line, dot, g, place, moving, rect, circle, ellipse, poly, polyline, smooth,
  star, polar, capsule, scallop, band, wedge, heart, moon, drop, wavyTop, hill, leaf,
  ellipseSlice, ellipseHSlice, petal,
} from './svg.js';

// ---------- skies and ground ----------

export const sky = () => region(rect(-10, -10, 820, 620));
export const ground = (y = 470, rise = 30) => region(hill(y, rise));
export const backHill = (y = 420) =>
  region(`M-10 ${y + 30}C150 ${y - 40} 330 ${y - 30} 470 ${y + 20}L470 620L-10 620Z`);
export const floor = (y = 470) => region(rect(-10, y, 820, 140));
export const wall = (y = 470) => region(rect(-10, -10, 820, y + 10)) + line(`M-10 ${y}H810`);

export function sun(cx, cy, r = 40, face = true) {
  let rays = '';
  for (let i = 0; i < 10; i++) {
    const a = i * 36;
    rays += region(poly([polar(cx, cy, r + 6, a - 10), polar(cx, cy, r + 30, a), polar(cx, cy, r + 6, a + 10)]));
  }
  let s = part('ray|sunbeam', moving(rays, 'spin', { cx, cy, speed: 0.12 })) + region(circle(cx, cy, r));
  if (face) s += dot(cx - r * 0.33, cy - r * 0.15, 3.5) + dot(cx + r * 0.33, cy - r * 0.15, 3.5) +
    line(`M${cx - r * 0.35} ${cy + r * 0.25}Q${cx} ${cy + r * 0.55} ${cx + r * 0.35} ${cy + r * 0.25}`);
  return s;
}

export function cloud(cx, cy, s = 1, phase = 0) {
  return moving(region(scallop(cx, cy, 70 * s, 32 * s, 9)), 'drift', { amp: 25, speed: 0.25, phase });
}

export function moonAndStars(seed = 0) {
  const spots = [[90, 80], [210, 140], [330, 60], [470, 120], [560, 50], [700, 150], [150, 230], [620, 220]];
  let s = part('moon', region(moon(680, 90, 45)));
  spots.forEach(([x, y], i) => {
    if ((i + seed) % 5 === 4) return;
    const r = 10 + ((i * 7 + seed) % 3) * 4;
    s += part('star', moving(region(star(x, y, r, r * 0.45)), 'pulse', { cx: x, cy: y, amp: 0.25, speed: 1.2, phase: i }));
  });
  return s;
}

export function grassTufts(y, xs) {
  return xs.map((x) => line(`M${x - 8} ${y}L${x - 3} ${y - 14}L${x} ${y}L${x + 4} ${y - 16}L${x + 8} ${y}`)).join('');
}

// ---------- trees and plants ----------

export function tree(x, gy, s = 1, kind = 'round', phase = 0) {
  let t = part('trunk', region(poly([[-16, 0], [-10, -95], [10, -95], [16, 0]])));
  if (kind === 'pine') {
    t += part('leaves|leaf|treetop', region(poly([[-60, -60], [0, -150], [60, -60]])) +
      region(poly([[-50, -110], [0, -190], [50, -110]])) +
      region(poly([[-38, -160], [0, -230], [38, -160]])));
  } else {
    t += part('leaves|leaf|treetop', region(scallop(0, -160, 78, 70, 11, 1.1)));
    if (kind === 'apple' || kind === 'blossom') {
      const spots = [[-35, -175], [20, -195], [40, -140], [-10, -130], [-45, -125], [5, -165]];
      spots.forEach(([ax, ay]) => {
        t += kind === 'apple' ? part('apple|fruit', region(circle(ax, ay, 10))) : part('blossom|flower', region(scallop(ax, ay, 11, 11, 5, 1.3)));
      });
    }
  }
  return place(moving(t, 'swing', { cx: 0, cy: 0, amp: 2.5, speed: 0.6, phase }), x, gy, s);
}

export function bush(x, gy, s = 1) {
  return place(region(scallop(0, -30, 55, 32, 8, 1.15)) + part('box|planter', region(rect(-58, -12, 116, 14, 4))), x, gy, s);
}

export function palm(x, gy, s = 1) {
  let trunk = '';
  for (let i = 0; i < 6; i++) {
    trunk += region(poly([[-14 + i * 4, -i * 40], [-10 + (i + 1) * 4, -(i + 1) * 40], [12 + (i + 1) * 4, -(i + 1) * 40], [16 + i * 4, -i * 40]]));
  }
  let fronds = '';
  [200, 235, 270, 305, 340].forEach((a) => { fronds += region(leaf(28, -245, 120, 26, a)); });
  fronds = part('leaves|leaf', fronds);
  [-40, 15].forEach((dx) => { fronds += part('coconut', region(circle(28 + dx * 0.4, -232, 11))); });
  return place(part('trunk', trunk) + moving(fronds, 'swing', { cx: 28, cy: -245, amp: 6, speed: 0.6 }), x, gy, s);
}

export function seaweed(x, gy, h = 160, phase = 0) {
  const pts = [];
  for (let i = 0; i <= 6; i++) pts.push([x + (i % 2 ? 14 : -6), gy - (h / 6) * i]);
  const right = pts.map(([px, py]) => [px + 18, py]).reverse();
  return moving(region(smooth([...pts, ...right])), 'swing', { cx: x + 6, cy: gy, amp: 6, speed: 0.5, phase });
}

export function smallFlower(x, y, r = 12) {
  let s = '';
  for (let i = 0; i < 5; i++) s += region(circle(...polar(x, y, r, i * 72 - 90), r * 0.7));
  return part('petal', s) + part('middle|center', region(circle(x, y, r * 0.55)));
}

// ---------- buildings ----------

export function house(x, gy, s = 1, opts = {}) {
  const { smoke = true, door = 'round' } = opts;
  let h = part('chimney', region(rect(50, -210, 30, 70))); // chimney (behind roof)
  if (smoke) {
    h += part('smoke', moving(region(circle(66, -232, 12)) + region(circle(78, -262, 16)) + region(circle(92, -298, 20)),
      'bob', { amp: 8, speed: 0.6 }));
  }
  h += part('wall', region(rect(-110, -150, 220, 150)));
  h += part('roof', region(poly([[-130, -145], [0, -250], [130, -145]])));
  h += part('window', region(circle(0, -185, 18))) + line('M-18 -185H18M0 -203V-167');
  h += door === 'round'
    ? part('door', region('M-24 0V-70A24 24 0 0 1 24 -70V0Z')) + dot(14, -38, 3.5)
    : part('door', region(rect(-24, -85, 48, 85))) + dot(14, -40, 3.5);
  [[-90, -120], [44, -120]].forEach(([wx, wy]) => {
    h += part('window', region(rect(wx, wy, 46, 46, 2))) + line(`M${wx + 23} ${wy}V${wy + 46}M${wx} ${wy + 23}H${wx + 46}`);
    h += part('window sill|sill', region(rect(wx - 6, wy + 46, 58, 9, 2)));
  });
  return place(h, x, gy, s);
}

export function barn(x, gy, s = 1) {
  let b = part('wall', region(poly([[-120, 0], [-120, -150], [-90, -205], [0, -250], [90, -205], [120, -150], [120, 0]])));
  b += part('roof', region(poly([[-135, -145], [-95, -215], [0, -265], [95, -215], [135, -145], [120, -150], [90, -205], [0, -250], [-90, -205], [-120, -150]])));
  b += part('door', region(rect(-50, -110, 100, 110))) + line('M-50 -110L50 0M50 -110L-50 0M0 -110V0');
  b += part('window', region(rect(-24, -200, 48, 40))) + line('M0 -200V-160');
  return place(b, x, gy, s);
}

export function castle(x, gy, s = 1) {
  const crenel = (x0, y0, w) => {
    const pts = [[x0, y0 + 26]];
    const n = Math.round(w / 20);
    for (let i = 0; i < n; i++) {
      const a = x0 + (w / n) * i, b = x0 + (w / n) * (i + 0.5), c = x0 + (w / n) * (i + 1);
      pts.push([a, y0], [b, y0], [b, y0 + 10], [c, y0 + 10]);
    }
    pts.push([x0 + w, y0], [x0 + w, y0 + 26]);
    return pts;
  };
  let c = '';
  // flags behind tower roofs
  [[-130, -330], [130, -330], [0, -410]].forEach(([fx, fy], i) => {
    c += line(`M${fx} ${fy + 30}V${fy - 40}`);
    c += part('flag', moving(region(poly([[fx, fy - 40], [fx + 46, fy - 28], [fx, fy - 16]])), 'flap', { cx: fx, cy: fy - 28, amp: 0.45, speed: 1.4, phase: i }));
  });
  c += part('wall', region(rect(-110, -230, 220, 230)));
  c += part('wall top|battlement', region(poly(crenel(-110, -250, 220).map(([px, py]) => [px, py])))) ;
  [-130, 130].forEach((tx) => {
    c += part('tower', region(rect(tx - 40, -290, 80, 290)));
    c += part('tower roof|roof', region(poly([[tx - 50, -285], [tx, -350], [tx + 50, -285]])));
    c += part('window', region(rect(tx - 12, -240, 24, 40, 12)));
  });
  c += part('tower', region(rect(-40, -320, 80, 90)));
  c += part('tower roof|roof', region(poly([[-50, -315], [0, -420], [50, -315]])));
  c += part('window', region(rect(-12, -295, 24, 40, 12)));
  c += part('door|gate', region('M-45 0V-80A45 45 0 0 1 45 -80V0Z')) + line('M-15 -115V0M15 -115V0');
  return place(c, x, gy, s);
}

export function lighthouse(x, gy, s = 1) {
  let l = '';
  const w = (y) => 46 - (-y) * 0.06; // half width at height y
  const bands = [[0, -70], [-70, -140], [-140, -210], [-210, -270]];
  bands.forEach(([a, b], i) => { l += part(i % 2 ? 'stripe|tower' : 'tower', region(poly([[-w(a), a], [-w(b), b], [w(b), b], [w(a), a]]))); });
  l += part('balcony', region(rect(-38, -300, 76, 30, 3)));
  l += part('lamp room|window', region(rect(-28, -350, 56, 50))) + line('M0 -350V-300');
  l += part('roof', region(poly([[-36, -350], [0, -385], [36, -350]])));
  l += part('light|beam', moving(region(poly([[28, -335], [180, -380], [180, -290]])) + region(poly([[-28, -335], [-180, -380], [-180, -290]])),
    'pulse', { cx: 0, cy: -335, amp: 0.15, speed: 1.2 }));
  l += part('door', region('M-14 0V-36A14 14 0 0 1 14 -36V0Z'));
  return place(l, x, gy, s);
}

export function windmill(x, gy, s = 1) {
  let w = part('tower|wall', region(poly([[-60, 0], [-38, -220], [38, -220], [60, 0]])));
  w += part('roof', region(poly([[-50, -215], [0, -270], [50, -215]])));
  w += part('door', region('M-20 0V-50A20 20 0 0 1 20 -50V0Z')) + part('window', region(circle(0, -140, 16)));
  let blades = '';
  for (let i = 0; i < 4; i++) {
    const a = i * 90 + 20;
    const p = (r, off) => polar(0, -230, r, a + off);
    blades += region(poly([p(20, -6), p(160, -6), p(165, 10), p(30, 12)]));
  }
  blades = part('blade|sail', blades) + part('middle|center', region(circle(0, -230, 16)));
  w += moving(blades, 'spin', { cx: 0, cy: -230, speed: 0.25 });
  return place(w, x, gy, s);
}

export function tent(x, gy, s = 1) {
  let t = region(poly([[-150, 0], [0, -190], [150, 0]]));
  t += part('door|flap', region(poly([[-60, 0], [0, -130], [20, 0]])) + region(poly([[0, -130], [60, 0], [20, 0]])));
  t += line('M0 -190V-215');
  t += part('flag', moving(region(poly([[0, -215], [34, -206], [0, -197]])), 'flap', { cx: 0, cy: -206, amp: 0.4, speed: 1.5 }));
  return place(t, x, gy, s);
}

export function campfire(x, gy, s = 1) {
  let f = part('log|wood', region(capsule(-50, -8, 50, -22, 10)) + region(capsule(-50, -22, 50, -8, 10)));
  f += part('flame|fire', moving(region(drop(0, -40, 26, 110)) + region(drop(-20, -32, 14, 60)) + region(drop(20, -32, 14, 60)) +
    region(drop(0, -36, 12, 55)), 'flicker', { cx: 0, cy: -22, amp: 0.12, speed: 3 }));
  [-70, -40, 40, 70].forEach((sx, i) => { f += part('stone|rock', region(ellipse(sx, -6, 18, 10))); });
  return place(f, x, gy, s);
}

// ---------- water and sea ----------

export const sea = (y, phase = 0) =>
  region(wavyTop(-60, 860, y, 12, 8, 620)) +
  moving(region(wavyTop(-60, 860, y + 40, 10, 7, 620)), 'drift', { amp: 20, speed: 0.4, phase });

export const sand = (y) => region(`M-10 ${y}Q200 ${y - 25} 420 ${y + 5}T810 ${y - 10}L810 620L-10 620Z`);

export function boat(x, y, s = 1, phase = 0) {
  let b = line('M0 -20V-230');
  b += part('sail', region(poly([[6, -225], [6, -40], [130, -40]])) + region(poly([[-6, -200], [-6, -50], [-100, -50]])));
  b += part('flag', moving(region(poly([[0, -230], [40, -220], [0, -210]])), 'flap', { cx: 0, cy: -220, amp: 0.4, speed: 1.6 }));
  b += part('hull|bottom', region(poly([[-150, -30], [150, -30], [110, 35], [-110, 35]])));
  b += part('deck|stripe', region(poly([[-150, -30], [150, -30], [142, -18], [-142, -18]])));
  [-80, -40, 0, 40, 80].forEach((cx) => { b += part('window|porthole', region(circle(cx, 5, 9))); });
  return place(moving(b, 'swing', { cx: 0, cy: 35, amp: 4, speed: 0.6, phase }), x, y, s);
}

export function bubbles(list) {
  return list.map(([x, y, r], i) =>
    moving(region(circle(x, y, r)) + line(`M${x - r * 0.4} ${y - r * 0.2}A${r * 0.5} ${r * 0.5} 0 0 1 ${x - r * 0.1} ${y - r * 0.5}`),
      'bob', { amp: 10, speed: 0.8, phase: i })).join('');
}

export function shell(x, y, s = 1) {
  let sh = region(`M-40 0Q-48 -40 0 -50Q48 -40 40 0Q0 14 -40 0Z`);
  sh += line('M0 -50V4M-20 -44L-14 4M20 -44L14 4M-34 -30L-28 2M34 -30L28 2');
  sh += region(rect(-12, 0, 24, 10, 3));
  return place(sh, x, y, s);
}

export function starfish(x, y, s = 1) {
  return place(region(star(0, 0, 40, 18, 5, -90)) + dot(-5, -4, 2) + dot(5, -4, 2), x, y, s);
}

export function rock(x, y, w = 80, h = 40) {
  return region(smooth([[x - w / 2, y], [x - w * 0.4, y - h * 0.7], [x - w * 0.1, y - h], [x + w * 0.3, y - h * 0.85], [x + w / 2, y - h * 0.2], [x + w * 0.45, y]]));
}

// ---------- vehicles and sky things ----------

export function rocket(x, y, s = 1) {
  let r = part('flame|fire', moving(region(drop(0, 160, 24, 90)) + region(drop(0, 150, 12, 50)), 'flicker', { cx: 0, cy: 110, amp: 0.2, speed: 4 }));
  r += part('fin|wing', region(poly([[-45, 60], [-85, 130], [-40, 115]])) + region(poly([[45, 60], [85, 130], [40, 115]])));
  r += part('body', region(`M-45 120V-30C-45 -110 -10 -160 0 -175C10 -160 45 -110 45 -30V120Z`));
  r += part('nose|tip|top', region(`M-34 -80C-28 -120 -10 -150 0 -164C10 -150 28 -120 34 -80Z`));
  r += part('window', region(circle(0, -10, 22)) + region(circle(0, -10, 14)));
  r += part('stripe|band', region(rect(-45, 70, 90, 20)));
  r += part('fin', region(poly([[-8, 90], [8, 90], [0, 140]])));
  return place(moving(r, 'bob', { amp: 10, speed: 0.8 }), x, y, s);
}

export function planet(cx, cy, r, ring = false) {
  let p = '';
  if (ring) p += part('ring', region(ellipse(cx, cy, r * 1.9, r * 0.45)));
  p += region(circle(cx, cy, r));
  if (ring) {
    const R = r * 1.9, ry = r * 0.45, ri = r * 1.25, riy = r * 0.25;
    p += part('ring', region(`M${cx - R} ${cy}A${R} ${ry} 0 0 0 ${cx + R} ${cy}L${cx + ri} ${cy}A${ri} ${riy} 0 0 1 ${cx - ri} ${cy}Z`));
  } else {
    p += part('crater|spot', region(circle(cx - r * 0.3, cy - r * 0.2, r * 0.22)) + region(circle(cx + r * 0.35, cy + r * 0.3, r * 0.15)));
  }
  return moving(p, 'bob', { amp: 6, speed: 0.4, phase: cx });
}

export function hotAirBalloon(x, y, s = 1, phase = 0) {
  const rx = 80, ry = 95;
  let b = '';
  for (let i = 0; i < 5; i++) b += region(ellipseSlice(0, 0, rx, ry, -rx + (2 * rx / 5) * i, -rx + (2 * rx / 5) * (i + 1)));
  b = part('stripe', b) + region(`M-62 60Q-40 100 -22 112H22Q40 100 62 60Q0 90 -62 60Z`);
  b += line('M-22 112L-24 150M22 112L24 150M0 112V150');
  b += part('basket', region(rect(-28, 150, 56, 40, 4))) + line('M-28 162H28');
  return place(moving(b, 'bob', { amp: 14, speed: 0.4, phase }), x, y, s);
}

export function car(x, gy, s = 1) {
  let c = part('body', region(`M-140 -30V-70Q-140 -82 -128 -82H-80L-40 -140H70L110 -82H128Q140 -82 140 -70V-30Z`));
  c += part('window', region(poly([[-30, -128], [-4, -128], [-4, -86], [-64, -86]])) + region(poly([[8, -128], [62, -128], [92, -86], [8, -86]])));
  c += part('light|headlight', region(rect(128, -72, 16, 14, 4)) + region(rect(-148, -70, 14, 12, 3)));
  [-80, 80].forEach((wx, i) => {
    let wheel = part('wheel|tire|tyre', region(circle(wx, -30, 32))) + part('hubcap|middle of the wheel', region(circle(wx, -30, 14)));
    for (let k = 0; k < 3; k++) wheel += line(`M${polar(wx, -30, 14, k * 120).join(' ')}L${polar(wx, -30, 30, k * 120).join(' ')}`);
    c += moving(wheel, 'spin', { cx: wx, cy: -30, speed: 0.8 });
  });
  return place(moving(c, 'bob', { amp: 3, speed: 2 }), x, gy, s);
}

export function train(x, gy, s = 1) {
  let t = part('smoke', moving(region(circle(-90, -230, 14)) + region(circle(-70, -262, 20)) + region(circle(-40, -300, 26)), 'bob', { amp: 10, speed: 0.7 }));
  t += part('chimney|smokestack', region(rect(-110, -200, 30, 50)) + region(poly([[-120, -205], [-70, -205], [-80, -195], [-110, -195]])));
  t += part('engine|boiler', region(rect(-160, -150, 150, 90, 8)));
  t += part('cab', region(rect(-10, -210, 90, 150, 6))) + part('window', region(rect(10, -190, 50, 40, 4)));
  t += part('base|bottom', region(rect(-180, -80, 270, 24, 4)));
  t += part('cowcatcher|front', region(poly([[-180, -60], [-210, -20], [-180, -20]])));
  [-130, -60, 40].forEach((wx) => {
    t += moving(part('wheel', region(circle(wx, -30, 30))) + part('hubcap|middle of the wheel', region(circle(wx, -30, 8))), 'spin', { cx: wx, cy: -30, speed: 0.8 });
  });
  // wagon
  t += part('wagon|carriage', region(rect(110, -150, 140, 90, 6)) + part('window', region(rect(126, -136, 40, 36, 4)) + region(rect(190, -136, 40, 36, 4))));
  [140, 220].forEach((wx) => { t += moving(part('wheel', region(circle(wx, -30, 26))) + part('hubcap|middle of the wheel', region(circle(wx, -30, 7))), 'spin', { cx: wx, cy: -30, speed: 0.8 }); });
  t += line('M90 -70H110');
  return place(moving(t, 'bob', { amp: 2, speed: 2.5 }), x, gy, s);
}

export function kite(x, y, s = 1) {
  let k = region(poly([[0, -80], [-50, 0], [0, 0]])) + region(poly([[0, -80], [50, 0], [0, 0]]));
  k += region(poly([[-50, 0], [0, 100], [0, 0]])) + region(poly([[50, 0], [0, 100], [0, 0]]));
  k += line('M0 100Q-20 140 10 180Q30 220 0 250');
  [[-6, 150], [16, 200], [4, 240]].forEach(([bx, by]) => {
    k += part('bow|tail', region(poly([[bx, by], [bx - 16, by - 9], [bx - 16, by + 9]])) + region(poly([[bx, by], [bx + 16, by - 9], [bx + 16, by + 9]])));
  });
  return place(moving(k, 'swing', { cx: 0, cy: 250, amp: 7, speed: 0.6 }), x, y, s);
}

export function rainbow(cx, cy, r) {
  let s = '';
  const names = ['top stripe|first stripe|outside stripe', 'second stripe', 'third stripe', 'fourth stripe', 'fifth stripe', 'bottom stripe|last stripe|inside stripe'];
  for (let i = 0; i < 6; i++) s += part(`${names[i]}|stripe`, region(band(cx, cy, r - i * 22, r - (i + 1) * 22, 180, 360)));
  return s;
}

export function balloon(x, y, phase = 0, len = 90) {
  return moving(line(`M${x} ${y + 42}Q${x - 10} ${y + 42 + len / 2} ${x} ${y + 42 + len}`) +
    region(ellipse(x, y, 30, 38)) + region(poly([[x, y + 36], [x - 7, y + 46], [x + 7, y + 46]])),
  'bob', { amp: 9, speed: 0.6, phase });
}

export function bunting(x0, x1, y, n = 7) {
  let s = line(`M${x0} ${y}Q${(x0 + x1) / 2} ${y + 40} ${x1} ${y}`);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const px = x0 + (x1 - x0) * t;
    const py = y + 80 * t * (1 - t); // point on the string's curve
    s += moving(region(poly([[px - 18, py], [px + 18, py], [px, py + 36]])), 'swing', { cx: px, cy: py, amp: 6, speed: 0.9, phase: i });
  }
  return s;
}

export function fence(y, x0 = -10, x1 = 810) {
  let f = part('rail', region(rect(x0, y - 70, x1 - x0, 14)) + region(rect(x0, y - 34, x1 - x0, 14)));
  for (let x = x0 + 10; x < x1; x += 46) f += part('post|picket', region(poly([[x, y], [x, y - 90], [x + 15, y - 105], [x + 30, y - 90], [x + 30, y]])));
  return f;
}

export function windowFrame(x, y, w = 200, h = 160) {
  let s = part('glass|window', region(rect(x, y, w, h, 4))) + line(`M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}`);
  s += part('window sill|sill', region(rect(x - 12, y + h, w + 24, 14, 3)));
  s += part('curtain', moving(region(`M${x - 30} ${y - 20}H${x + 30}Q${x + 10} ${y + 80} ${x + 30} ${y + h + 20}H${x - 30}Z`), 'swing', { cx: x, cy: y - 20, amp: 2, speed: 0.6 }));
  s += part('curtain', moving(region(`M${x + w + 30} ${y - 20}H${x + w - 30}Q${x + w - 10} ${y + 80} ${x + w - 30} ${y + h + 20}H${x + w + 30}Z`), 'swing', { cx: x + w, cy: y - 20, amp: 2, speed: 0.6, phase: 1 }));
  s += part('curtain rod|rod', region(rect(x - 50, y - 30, w + 100, 12, 6)));
  return s;
}

export function rug(cx, y, w = 300) {
  return part('edge|border', region(ellipse(cx, y, w / 2, 30))) + part('middle|center', region(ellipse(cx, y, w / 2 - 30, 18)));
}

export function snowflakes(list) {
  return list.map(([x, y, r], i) => moving(region(star(x, y, r, r * 0.4, 6)), 'bob', { amp: 12, speed: 0.5, phase: i })).join('');
}

export function cake(x, gy, s = 1) {
  let c = part('plate', region(ellipse(0, 0, 170, 22)));
  c += part('bottom layer|layer', region(rect(-140, -90, 280, 90, 10)));
  c += part('icing|frosting', region(`M-140 -90H140V-70Q125 -50 110 -70T80 -70T50 -70T20 -70T-10 -70T-40 -70T-70 -70T-100 -70T-140 -70Z`));
  c += part('top layer|layer', region(rect(-100, -170, 200, 80, 10)));
  c += part('icing|frosting', region(`M-100 -170H100V-150Q85 -132 70 -150T40 -150T10 -150T-20 -150T-50 -150T-80 -150T-100 -150Z`));
  [-60, 0, 60].forEach((cx, i) => {
    c += part('candle', region(rect(cx - 9, -235, 18, 65, 3))) + line(`M${cx - 9} ${-215}L${cx + 9} ${-225}M${cx - 9} ${-195}L${cx + 9} ${-205}`);
    c += part('flame|fire', moving(region(drop(cx, -244, 9, 36)), 'flicker', { cx, cy: -236, amp: 0.25, speed: 3, phase: i }));
  });
  [-110, -60, 0, 60, 110].forEach((cx) => { c += part('dot|cherry|sprinkle', region(circle(cx, -40, 10))); });
  return place(c, x, gy, s);
}

export function picnic(x, y) {
  let p = part('blanket', region(poly([[x - 180, y + 70], [x - 130, y - 30], [x + 150, y - 30], [x + 200, y + 70]])));
  for (let i = 1; i < 4; i++) p += line(`M${x - 180 + i * 95} ${y + 70}L${x - 130 + i * 70} ${y - 30}`);
  p += line(`M${x - 155} ${y + 20}H${x + 175}`);
  // basket
  p += part('basket', part('handle', region(`M${x + 20} ${y - 50}A50 50 0 0 1 ${x + 120} ${y - 50}`)) +
    region(rect(x + 10, y - 50, 120, 60, 8))) + line(`M${x + 10} ${y - 30}H${x + 130}M${x + 10} ${y - 10}H${x + 130}`);
  return p;
}

export function swingSet(x, gy, s = 1) {
  let w = part('frame|pole|leg', region(capsule(-150, 0, -110, -260, 9)) + region(capsule(-70, 0, -110, -260, 9)) +
    region(capsule(150, 0, 110, -260, 9)) + region(capsule(70, 0, 110, -260, 9)));
  w += part('frame|top bar|bar', region(capsule(-125, -262, 125, -262, 10)));
  const seat = line('M-30 -252V-70M30 -252V-70') + part('seat', region(rect(-45, -72, 90, 16, 5)));
  w += moving(seat, 'swing', { cx: 0, cy: -252, amp: 22, speed: 0.6 });
  return place(w, x, gy, s);
}

export function snowman(x, gy, s = 1) {
  let m = part('body|snow', region(circle(0, -70, 75)) + region(circle(0, -185, 55))) + part('head|face|snow', region(circle(0, -275, 42)));
  m += dot(0, -195, 5) + dot(0, -170, 5) + dot(0, -90, 6) + dot(0, -60, 6);
  m += dot(-14, -285, 4.5) + dot(14, -285, 4.5);
  m += part('nose|carrot', region(poly([[0, -272], [38, -264], [0, -260]])));
  m += line('M-18 -252Q0 -242 18 -252');
  m += part('scarf', region(rect(-46, -238, 92, 16, 6)) + region(poly([[22, -226], [44, -170], [26, -166], [12, -226]])));
  m += part('hat', region(rect(-50, -318, 100, 12, 3)) + region(rect(-32, -380, 64, 64, 4)) + part('hat band|band|ribbon', region(rect(-32, -332, 64, 12))));
  const armL = line('M-50 -195L-130 -240M-110 -229L-125 -262M-110 -229L-140 -220');
  const armR = line('M50 -195L130 -240M110 -229L125 -262M110 -229L140 -220');
  m += armL + moving(armR, 'swing', { cx: 50, cy: -195, amp: 18, speed: 1 });
  return place(m, x, gy, s);
}

export function sandcastle(x, gy, s = 1) {
  const top = (x0, y0, w) => poly([[x0, y0 + 20], [x0, y0], [x0 + w / 5, y0], [x0 + w / 5, y0 + 8], [x0 + 2 * w / 5, y0 + 8], [x0 + 2 * w / 5, y0], [x0 + 3 * w / 5, y0], [x0 + 3 * w / 5, y0 + 8], [x0 + 4 * w / 5, y0 + 8], [x0 + 4 * w / 5, y0], [x0 + w, y0], [x0 + w, y0 + 20]]);
  let c = region(rect(-90, -80, 180, 80)) + region(top(-90, -100, 180));
  c += region(rect(-120, -140, 60, 140)) + region(top(-120, -160, 60));
  c += region(rect(60, -140, 60, 140)) + region(top(60, -160, 60));
  c += part('door', region('M-22 0V-40A22 22 0 0 1 22 -40V0Z'));
  c += line('M-90 -160V-200') + part('flag', moving(region(poly([[-90, -200], [-58, -192], [-90, -184]])), 'flap', { cx: -90, cy: -192, amp: 0.4, speed: 1.5 }));
  return place(c, x, gy, s);
}

export function bucket(x, gy, s = 1) {
  return place(region(poly([[-40, -70], [40, -70], [30, 0], [-30, 0]])) + part('rim', region(rect(-44, -78, 88, 12, 4))) +
    line('M-40 -74Q0 -140 40 -74'), x, gy, s);
}

export function beachBall(x, y, r = 40) {
  let b = region(circle(x, y, r));
  b += part('stripe', region(`M${x} ${y - r}Q${x - r * 0.75} ${y} ${x} ${y + r}Q${x - r * 0.25} ${y} ${x} ${y - r}Z`) +
    region(`M${x} ${y - r}Q${x + r * 0.75} ${y} ${x} ${y + r}Q${x + r * 0.25} ${y} ${x} ${y - r}Z`));
  return moving(b, 'hop', { amp: 18, speed: 1.2 });
}

export function umbrellaBeach(x, gy, s = 1) {
  let u = part('pole|stick', region(rect(-5, -230, 10, 230, 3)));
  for (let i = 0; i < 4; i++) {
    const a0 = 180 + i * 45, a1 = a0 + 45;
    u += part(i % 2 ? 'stripe|top' : 'top', region(`M0 -230L${polar(0, -200, 140, a0).join(' ')}A140 140 0 0 1 ${polar(0, -200, 140, a1).join(' ')}Z`));
  }
  return place(moving(u, 'swing', { cx: 0, cy: 0, amp: 1.5, speed: 0.8 }), x, gy, s);
}

export function lilyPad(x, y, s = 1) {
  return place(region(`M0 0L40 -14A60 28 0 1 1 30 12Z`), x, y, s);
}

export function heartShape(x, y, s) { return region(heart(x, y, s)); }
export { petal };
