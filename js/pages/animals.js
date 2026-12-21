// animals.js: one function per animal. Each draws around (0, 0), where (0, 0)
// is the point the animal stands or sits on (or its center, for swimmers and flyers).
// Use place(cat(), x, y, scale) to put it on a page.
import { region, part, line, dot, g, moving, rect, circle, ellipse, poly, smooth, star, capsule, scallop, leaf, heart, tube, ellipseSlice, polar } from './svg.js';

const whiskers = (x, y, side) =>
  line(`M${x} ${y}l${side * 42} -8M${x} ${y + 6}l${side * 44} 4M${x} ${y + 12}l${side * 40} 14`);

export function cat(o = {}) {
  const { collar = true, stripes = false } = o;
  let c = part('tail', moving(region(tube([[40, -18], [80, -30], [100, -70], [92, -115], [74, -130]], 11, 8)),
    'swing', { cx: 40, cy: -18, amp: 16, speed: 1.3 }));
  c += part('body', region(smooth([[-55, 0], [-64, -50], [-44, -112], [0, -128], [44, -112], [64, -50], [55, 0]])));
  c += part('belly|tummy', region(ellipse(0, -52, 30, 42)));
  c += part('paw|foot', region(ellipse(-26, -6, 19, 11)) + region(ellipse(26, -6, 19, 11)));
  c += part('ear', region(poly([[-56, -186], [-50, -248], [-12, -214]])) + region(poly([[56, -186], [50, -248], [12, -214]])));
  c += part('head|face', region(ellipse(0, -166, 64, 52)));
  c += part('inner ear|inside of the ear', region(poly([[-46, -206], [-46, -232], [-24, -214]])) + region(poly([[46, -206], [46, -232], [24, -214]])));
  c += dot(-24, -172, 6) + dot(24, -172, 6);
  c += part('nose', region(poly([[-8, -156], [8, -156], [0, -146]])));
  c += line('M0 -146Q-8 -136 -17 -142M0 -146Q8 -136 17 -142');
  c += whiskers(-30, -152, -1) + whiskers(30, -152, 1);
  if (stripes) c += line('M-10 -214L-6 -200M10 -214L6 -200M0 -217V-202');
  if (collar) c += part('collar', region('M-42 -118Q0 -104 42 -118L42 -106Q0 -92 -42 -106Z')) + part('bell|tag', region(circle(0, -92, 9)));
  return c;
}

export function dog(o = {}) {
  const { spot = true } = o;
  let d = part('tail', moving(region(tube([[40, -24], [78, -42], [96, -78]], 10, 7)), 'swing', { cx: 40, cy: -24, amp: 22, speed: 2.4 }));
  d += part('body', region(smooth([[-58, 0], [-66, -55], [-46, -115], [0, -130], [46, -115], [66, -55], [58, 0]])));
  d += part('belly|tummy', region(ellipse(0, -55, 32, 44)));
  d += part('paw|foot', region(ellipse(-28, -6, 20, 12)) + region(ellipse(28, -6, 20, 12)));
  d += part('head|face', region(circle(0, -172, 56)));
  if (spot) d += part('spot|patch', region(ellipse(24, -184, 20, 18)));
  d += part('snout|muzzle', region(ellipse(0, -146, 32, 24)));
  d += part('nose', region(ellipse(0, -160, 11, 8)));
  d += line('M0 -152V-140M0 -140Q-10 -130 -18 -136M0 -140Q10 -130 18 -136');
  d += part('tongue', region('M-6 -134Q0 -118 6 -134Z'));
  d += dot(-20, -184, 6) + dot(22, -184, 6);
  const ear = (side) => part('ear', moving(region(smooth([[side * 40, -214], [side * 70, -206], [side * 76, -160], [side * 64, -130], [side * 48, -150], [side * 44, -190]])),
    'swing', { cx: side * 50, cy: -212, amp: 7, speed: 1.5, phase: side }));
  d += ear(-1) + ear(1);
  d += part('collar', region('M-44 -120Q0 -104 44 -120L44 -108Q0 -92 -44 -108Z')) + part('tag', region(heart(0, -92, 9)));
  return d;
}

export function fish(o = {}) {
  const { stripes = true, spots = false } = o;
  let f = part('tail', moving(region(poly([[70, 0], [132, -48], [118, 0], [132, 48]])), 'swing', { cx: 72, cy: 0, amp: 14, speed: 2 }));
  f += part('fin', region(poly([[-26, -44], [16, -78], [42, -40]])));
  f += part('fin', region(poly([[-6, 44], [24, 66], [30, 40]])));
  f += part('body', region(ellipse(0, 0, 82, 50)));
  if (stripes) f += part('stripe', region(ellipseSlice(0, 0, 82, 50, 0, 18)) + region(ellipseSlice(0, 0, 82, 50, 36, 52)));
  if (spots) f += part('spot', region(circle(10, -18, 8)) + region(circle(30, 12, 7)) + region(circle(-6, 18, 6)));
  f += part('fin', region(leaf(-10, 8, 34, 11, 150)));
  f += part('eye', region(circle(-46, -10, 13))) + dot(-49, -10, 5.5);
  f += line('M-80 8Q-70 14 -64 10');
  return moving(f, 'bob', { amp: 8, speed: 0.8 });
}

export function bird(o = {}) {
  const { flying = false } = o;
  let b = part('tail', region(poly([[-48, -8], [-98, -34], [-92, 8]])));
  if (!flying) b += line('M-10 42V68M-18 70H0M10 42V68M2 70H20');
  b += part('body', region(ellipse(0, 0, 56, 45)));
  b += part('belly|tummy|chest', region(ellipse(8, 16, 34, 22)));
  b += part('head', region(circle(40, -40, 32)));
  b += part('beak', region(poly([[68, -48], [98, -38], [68, -28]])));
  b += dot(50, -48, 5);
  const wing = part('wing', region(smooth([[-6, -14], [-40, -20], [-60, 6], [-30, 20], [6, 10]])));
  b += moving(wing, 'swing', { cx: -2, cy: -12, amp: flying ? 34 : 18, speed: flying ? 2.2 : 1.2 });
  return flying ? moving(b, 'bob', { amp: 12, speed: 0.6 }) : b;
}

export function butterfly() {
  const side = (s) =>
    part('wing', region(smooth([[s * 8, -30], [s * 58, -96], [s * 130, -86], [s * 126, -14], [s * 12, -2]])) +
    region(smooth([[s * 8, 6], [s * 98, 8], [s * 112, 70], [s * 54, 94], [s * 10, 40]]))) +
    part('spot', region(circle(s * 82, -54, 16)) + region(circle(s * 62, 46, 12)) + region(circle(s * 104, -28, 8)));
  let b = moving(side(-1) + side(1), 'flap', { cx: 0, cy: 0, amp: 0.55, speed: 2 });
  b += part('body', region(capsule(0, -56, 0, 70, 11))) + part('head', region(circle(0, -72, 15)));
  b += line('M-5 -84Q-14 -112 -30 -122M5 -84Q14 -112 30 -122') + dot(-30, -122, 5) + dot(30, -122, 5);
  return moving(b, 'bob', { amp: 10, speed: 0.7 });
}

export function turtle() {
  let t = part('tail', region(poly([[-92, 0], [-118, 8], [-92, 14]])));
  t += part('leg|foot', region(rect(-72, -4, 30, 34, 12)) + region(rect(40, -4, 30, 34, 12)));
  t += moving(part('neck', region(capsule(78, -8, 112, -22, 15))) + part('head', region(circle(124, -28, 26))) + dot(132, -34, 5) +
    line('M128 -16Q138 -12 146 -20'), 'drift', { amp: 8, speed: 0.7 });
  t += part('shell', region('M-92 0A92 78 0 0 1 92 0Z'));
  const hex = (cx, cy, r) => poly([0, 60, 120, 180, 240, 300].map((a) => polar(cx, cy, r, a)));
  t += part('shell pattern|spot|hexagon', region(hex(0, -42, 24)) + region(hex(-50, -24, 18)) + region(hex(50, -24, 18)) + region(hex(-24, -66, 12)) + region(hex(26, -66, 12)));
  t += part('shell edge|rim', region('M-102 0H102Q102 16 86 16H-86Q-102 16 -102 0Z'));
  return t;
}

export function owl() {
  let o = part('ear|tuft', region(poly([[-56, -196], [-60, -240], [-26, -206]])) + region(poly([[56, -196], [60, -240], [26, -206]])));
  o += part('body', region(ellipse(0, -100, 72, 100)));
  o += part('belly|tummy|chest', region(ellipse(0, -72, 46, 60)));
  o += line('M-20 -90q6 8 12 0q6 8 12 0q6 8 12 0M-26 -60q6 8 12 0q6 8 12 0q6 8 12 0q6 8 12 0M-20 -30q6 8 12 0q6 8 12 0q6 8 12 0');
  const wing = (s) => part('wing', moving(region(smooth([[s * 62, -150], [s * 84, -100], [s * 74, -40], [s * 56, -60], [s * 52, -120]])),
    'swing', { cx: s * 60, cy: -150, amp: 14, speed: 1.2, phase: s }));
  o += wing(-1) + wing(1);
  o += part('eye', region(circle(-28, -148, 25)) + region(circle(28, -148, 25)));
  o += part('iris|middle of the eye', region(circle(-28, -148, 12)) + region(circle(28, -148, 12)));
  o += dot(-28, -148, 5.5) + dot(28, -148, 5.5);
  o += part('beak', region(poly([[-9, -126], [9, -126], [0, -108]])));
  o += part('foot|feet|claw', region(ellipse(-20, -2, 14, 7)) + region(ellipse(20, -2, 14, 7)));
  return o;
}

export function bunny(o = {}) {
  const { carrot = false } = o;
  const ear = (s) => part('ear', region(ellipse(s * 22, -246, 17, 54))) + part('inner ear|inside of the ear', region(ellipse(s * 22, -240, 8, 38)));
  let b = moving(ear(-1), 'swing', { cx: -20, cy: -196, amp: 9, speed: 1.1 }) +
    moving(ear(1), 'swing', { cx: 20, cy: -196, amp: 9, speed: 1.1, phase: 1.5 });
  b += part('body', region(smooth([[-52, 0], [-60, -50], [-40, -108], [0, -120], [40, -108], [60, -50], [52, 0]])));
  b += part('belly|tummy', region(ellipse(0, -50, 30, 40)));
  b += part('foot|feet|paw', region(ellipse(-26, -6, 22, 11)) + region(ellipse(26, -6, 22, 11)));
  b += part('head|face', region(circle(0, -158, 48)));
  b += part('cheek', region(circle(-28, -144, 8)) + region(circle(28, -144, 8)));
  b += dot(-17, -166, 5.5) + dot(17, -166, 5.5);
  b += part('nose', region(heart(0, -150, 7)));
  b += line('M0 -143V-136M0 -136Q-8 -128 -14 -133M0 -136Q8 -128 14 -133');
  b += part('tooth|teeth', region(rect(-6, -134, 12, 10, 2))) + line('M0 -134V-124');
  b += whiskers(-26, -150, -1) + whiskers(26, -150, 1);
  if (carrot) {
    b += part('carrot top|leaf', region(leaf(40, -84, 30, 10, -100)) + region(leaf(40, -84, 30, 10, -60)));
    b += part('carrot', region(poly([[28, -84], [52, -84], [40, -14]]))) + line('M33 -66l8 -3M36 -50l7 -3M38 -34l5 -2');
  }
  return b;
}

export function elephant() {
  let e = line('M120 -120Q140 -90 136 -60') + part('tail', region(scallop(136, -56, 8, 8, 5)));
  e += part('leg', region(rect(-36, -70, 40, 70, 10)) + region(rect(60, -70, 40, 70, 10)));
  e += part('body', region(ellipse(30, -120, 112, 74)));
  e += part('leg', region(rect(-60, -70, 40, 70, 10)) + region(rect(30, -70, 40, 70, 10)));
  e += part('trunk', moving(region(tube([[-130, -128], [-160, -100], [-170, -60], [-160, -34], [-144, -38]], 17, 10)),
    'swing', { cx: -130, cy: -128, amp: 12, speed: 0.8 }));
  e += part('head|face', region(circle(-100, -150, 58)));
  e += part('ear', moving(region(smooth([[-60, -196], [-12, -190], [0, -140], [-18, -96], [-56, -100], [-70, -150]])),
    'swing', { cx: -62, cy: -190, amp: 10, speed: 1 }));
  e += part('tusk', region(poly([[-136, -116], [-124, -108], [-150, -90]])));
  e += dot(-112, -166, 6);
  return e;
}

export function frog() {
  let f = part('leg', region(ellipse(-62, -18, 36, 22)) + region(ellipse(62, -18, 36, 22)));
  f += part('body', region(ellipse(0, -55, 74, 52)));
  f += part('belly|tummy', region(ellipse(0, -48, 44, 34)));
  f += part('head|face', region(ellipse(0, -112, 68, 42)));
  f += part('eye', region(circle(-36, -146, 24)) + region(circle(36, -146, 24)));
  f += part('iris|middle of the eye', region(circle(-36, -146, 13)) + region(circle(36, -146, 13)));
  f += dot(-36, -146, 6) + dot(36, -146, 6);
  f += line('M-36 -104Q0 -80 36 -104');
  f += part('cheek', region(circle(-48, -110, 8)) + region(circle(48, -110, 8)));
  f += part('foot|feet', region(ellipse(-26, -6, 18, 10)) + region(ellipse(26, -6, 18, 10)));
  return moving(f, 'hop', { amp: 30, speed: 0.9 });
}

export function snail() {
  let s = part('body', region('M-110 0Q-118 -24 -96 -30L-96 -70Q-96 -92 -76 -92Q-58 -92 -58 -70L-58 -24Q40 -24 96 -6Q110 0 96 6Q0 14 -100 10Q-112 8 -110 0Z'));
  s += line('M-88 -90L-96 -126M-70 -92L-66 -128') + part('antenna|feeler', region(circle(-96, -130, 7)) + region(circle(-66, -132, 7)));
  s += dot(-84, -70, 4) + line('M-88 -52Q-78 -46 -70 -52');
  s += part('shell', region(circle(20, -76, 58)) + region(circle(20, -76, 34)));
  s += line('M20 -76m-10 0a10 10 0 1 1 20 0a18 18 0 1 1 -32 4');
  return moving(s, 'drift', { amp: 14, speed: 0.4 });
}

export function bee() {
  let b = part('wing', moving(region(ellipse(-12, -54, 20, 32)) + region(ellipse(16, -50, 18, 28)), 'swing', { cx: 0, cy: -26, amp: 22, speed: 3 }));
  b += part('stinger', region(poly([[60, -6], [84, 0], [60, 6]])));
  b += part('body', region(ellipse(0, 0, 62, 40)));
  b += part('stripe', region(ellipseSlice(0, 0, 62, 40, -22, -6)) + region(ellipseSlice(0, 0, 62, 40, 10, 26)) + region(ellipseSlice(0, 0, 62, 40, 40, 52)));
  b += part('head|face', region(circle(-64, -4, 28)));
  b += dot(-74, -10, 4.5) + line('M-80 6Q-72 14 -62 8');
  b += line('M-66 -30Q-74 -54 -86 -60M-56 -30Q-52 -54 -42 -64') + dot(-86, -60, 4) + dot(-42, -64, 4);
  return moving(b, 'bob', { amp: 10, speed: 1 });
}

export function ladybug() {
  let l = line('M-50 -30l-24 -10M-56 4h-26M-50 36l-24 12M50 -30l24 -10M56 4h26M50 36l24 12');
  l += part('head', region(circle(0, -58, 30)));
  l += line('M-10 -84Q-18 -106 -30 -110M10 -84Q18 -106 30 -110') + dot(-30, -110, 4) + dot(30, -110, 4);
  l += dot(-11, -66, 4.5) + dot(11, -66, 4.5);
  l += part('body', region('M0 -50A58 62 0 0 0 0 74A58 62 0 0 0 0 -50Z'));
  l += part('wing|shell|back', region('M0 -50A58 62 0 0 0 -6 74A58 62 0 0 1 -50 12A58 62 0 0 1 0 -50Z') +
    region('M0 -50A58 62 0 0 1 6 74A58 62 0 0 0 50 12A58 62 0 0 0 0 -50Z'));
  l += part('spot|dot', [[-26, -10, 10], [-30, 30, 8], [-12, 52, 7], [26, -10, 10], [30, 30, 8], [12, 52, 7]].map(([x, y, r]) => region(circle(x, y, r))).join(''));
  return moving(l, 'drift', { amp: 10, speed: 0.5 });
}

export function whale() {
  let w = part('tail', moving(region(smooth([[110, -20], [150, -62], [176, -60], [146, -16], [176, 22], [150, 24]])), 'swing', { cx: 110, cy: -20, amp: 12, speed: 0.9 }));
  w += part('body', region(smooth([[-140, 10], [-130, -60], [-60, -96], [40, -86], [116, -30], [100, 10], [0, 40], [-110, 40]])));
  w += part('belly|tummy', region('M-138 14Q-60 44 0 40Q60 32 100 10Q20 62 -60 58Q-120 52 -138 14Z'));
  w += line('M-100 34L-96 48M-70 40L-68 54M-40 42L-40 56M-10 41L-12 55');
  w += dot(-88, -20, 6) + line('M-130 0Q-110 10 -90 4');
  w += part('water|spout|splash', moving(line('M-40 -96V-120') + region(drop2(-60, -138)) + region(drop2(-40, -150)) + region(drop2(-20, -138)),
    'bob', { amp: 8, speed: 1.2 }));
  return moving(w, 'bob', { amp: 6, speed: 0.5 });
}
const drop2 = (x, y) => `M${x} ${y - 16}C${x + 8} ${y - 4} ${x + 10} ${y + 2} ${x + 10} ${y + 6}A10 10 0 0 1 ${x - 10} ${y + 6}C${x - 10} ${y + 2} ${x - 8} ${y - 4} ${x} ${y - 16}Z`;

export function lion() {
  let l = part('tail', moving(region(tube([[44, -20], [96, -24], [118, -60]], 7, 5)) + region(scallop(120, -66, 14, 14, 6)),
    'swing', { cx: 44, cy: -20, amp: 14, speed: 1.2 }));
  l += part('body', region(smooth([[-56, 0], [-64, -55], [-44, -110], [0, -120], [44, -110], [64, -55], [56, 0]])));
  l += part('paw|foot', region(ellipse(-26, -6, 20, 12)) + region(ellipse(26, -6, 20, 12)));
  l += part('mane|hair', moving(region(scallop(0, -176, 94, 88, 14, 1.2)), 'pulse', { cx: 0, cy: -176, amp: 0.04, speed: 1.5 }));
  l += part('ear', region(circle(-44, -222, 14)) + region(circle(44, -222, 14)));
  l += part('head|face', region(circle(0, -172, 58)));
  l += part('muzzle|cheek|snout', region(ellipse(-15, -146, 18, 15)) + region(ellipse(15, -146, 18, 15)));
  l += part('nose', region(poly([[-10, -164], [10, -164], [0, -152]])));
  l += dot(-22, -186, 6) + dot(22, -186, 6);
  l += line('M-8 -132Q0 -126 8 -132');
  return l;
}

export function duck(o = {}) {
  const { swim = true } = o;
  let d = part('body', region(smooth([[-74, 0], [-92, -36], [-64, -44], [10, -40], [62, -16], [70, 6], [40, 24], [-44, 24]])));
  d += part('wing', moving(region(smooth([[-40, -26], [0, -30], [22, -8], [-20, 6], [-52, -8]])), 'swing', { cx: -30, cy: -24, amp: 10, speed: 1.2 }));
  d += part('head', region(circle(56, -64, 30)));
  d += part('beak|bill', region(smooth([[80, -66], [108, -62], [104, -52], [80, -52]])));
  d += dot(62, -72, 5);
  return swim ? moving(d, 'bob', { amp: 5, speed: 0.8 }) : d;
}

export function penguin() {
  const flipper = (s) => part('flipper|wing', moving(region(leaf(s * 52, -140, 80, 16, s > 0 ? 70 : 110)), 'swing', { cx: s * 52, cy: -140, amp: 20, speed: 1.6, phase: s }));
  let p = flipper(-1) + flipper(1);
  p += part('foot|feet', region(ellipse(-22, -4, 22, 10)) + region(ellipse(22, -4, 22, 10)));
  p += part('body', region(ellipse(0, -110, 62, 108)));
  p += part('belly|tummy', region(ellipse(0, -90, 42, 82)));
  p += part('face', region(smooth([[0, -190], [24, -206], [36, -180], [20, -158], [0, -150], [-20, -158], [-36, -180], [-24, -206]])));
  p += dot(-16, -184, 5) + dot(16, -184, 5);
  p += part('beak', region(poly([[-10, -170], [10, -170], [0, -154]])));
  return moving(p, 'dance', { cx: 0, cy: 0, amp: 5, speed: 1.2 });
}

export function mouse(o = {}) {
  const { cheese = true } = o;
  let m = line('M60 -10Q110 0 120 -40Q126 -70 104 -70');
  m += part('body', region(smooth([[-70, -30], [-30, -70], [30, -72], [70, -30], [60, 0], [-60, 0]])));
  m += moving(part('ear', region(circle(-40, -100, 26))) + part('inner ear|inside of the ear', region(circle(-40, -100, 15))), 'swing', { cx: -50, cy: -78, amp: 8, speed: 1.3 });
  m += part('head|face', region(smooth([[-40, -84], [-70, -70], [-110, -40], [-92, -28], [-50, -26], [-30, -50]])));
  m += part('nose', region(circle(-110, -40, 7)));
  m += dot(-62, -60, 4.5);
  m += line('M-100 -36l-24 -10M-100 -32l-26 0M-100 -28l-24 10');
  m += part('foot|feet|paw', region(ellipse(-34, -2, 16, 8)) + region(ellipse(34, -2, 16, 8)));
  if (cheese) {
    m += part('cheese', region(poly([[150, 0], [150, -60], [230, -30], [230, 0]])) + region(poly([[150, -60], [190, -80], [262, -50], [230, -30]])) +
      region(poly([[230, -30], [262, -50], [262, -20], [230, 0]])));
    m += part('cheese hole|hole', region(circle(172, -28, 9)) + region(circle(204, -14, 7)) + region(circle(200, -42, 5)));
  }
  return m;
}

export function seaStar() {
  return region(star(0, 0, 40, 18)) + dot(-6, -4, 2.5) + dot(6, -4, 2.5);
}

export function branch(x0, x1, y) {
  return part('branch|stick', region(`M${x0} ${y}Q${(x0 + x1) / 2} ${y - 16} ${x1} ${y - 6}L${x1} ${y + 10}Q${(x0 + x1) / 2} ${y} ${x0} ${y + 16}Z`)) +
    part('leaf', region(leaf(x0 + (x1 - x0) * 0.7, y - 6, 40, 12, -40)) + region(leaf(x0 + (x1 - x0) * 0.3, y + 10, 40, 12, 40)));
}

export function yarn(x, y, r = 34) {
  return region(circle(x, y, r)) + line(`M${x - r * 0.8} ${y - r * 0.3}Q${x} ${y - r * 0.9} ${x + r * 0.7} ${y + r * 0.2}M${x - r * 0.9} ${y + r * 0.1}Q${x} ${y - r * 0.4} ${x + r * 0.5} ${y + r * 0.7}M${x - r * 0.5} ${y + r * 0.75}Q${x + r * 0.2} ${y} ${x + r * 0.2} ${y - r * 0.95}`) +
    line(`M${x + r} ${y + 6}Q${x + r + 40} ${y + 30} ${x + r + 80} ${y + 20}`);
}

export function ballToy(x, y, r = 30) {
  return moving(region(circle(x, y, r)) + part('stripe', region(`M${x - r} ${y}Q${x} ${y - r * 0.6} ${x + r} ${y}Q${x} ${y + r * 0.6} ${x - r} ${y}Z`)),
    'hop', { amp: 20, speed: 1.4 });
}

export function carrotPatch(x, y) {
  return part('carrot top|leaf', region(leaf(x, y, 34, 10, -110)) + region(leaf(x, y, 34, 10, -70))) + part('carrot', region(poly([[x - 14, y], [x + 14, y], [x, y + 50]])));
}
