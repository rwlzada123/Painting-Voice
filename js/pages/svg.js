// svg.js: small helpers that build the SVG markup for coloring pages.
//
// Every colorable area is a "region":
//   <g class="region">
//     <clipPath>  keeps paint inside the region
//     <path class="fillable">  the white area you click or paint on
//     <g class="paint">  brush strokes and fills go in here
//     <path class="ink">  the black outline, drawn on top so paint never covers it
//   </g>
// Paint lives inside its region, so if the region sits in a moving group
// (an arm, a wing, a tail), the paint moves with it.

let count = 0;
let prefix = 'p';

export function startPage(id) {
  count = 0;
  prefix = id;
}

// Round numbers so the markup stays short.
const r1 = (v) => Math.round(v * 10) / 10;
const pt = (p) => `${r1(p[0])} ${r1(p[1])}`;

// ---------- page building blocks ----------

export function region(d) {
  const id = `${prefix}-${++count}`;
  return `<g class="region"><clipPath id="c-${id}"><path d="${d}"/></clipPath>` +
    `<path class="fillable" d="${d}"/>` +
    `<g class="paint" clip-path="url(#c-${id})"></g>` +
    `<path class="ink" d="${d}"/></g>`;
}

// Gives part of the picture a name, so it can be colored by voice: "color the roof red".
// Names that mean the same thing go in one string with "|": part('ground|grass', ...).
// Parts can sit inside parts (a doll's hair), so "the doll's hair" finds the right regions.
// The wrapper draws nothing and keeps the order of regions (saved paint relies on that order).
export const part = (names, content) => (content ? `<g data-part="${names}">${content}</g>` : '');

// An outline that is not colorable (whiskers, smiles, folds).
export const line = (d) => `<path class="ink thin" d="${d}"/>`;
// A solid black dot (eyes, buttons).
export const dot = (cx, cy, r) => `<circle class="dot" cx="${r1(cx)}" cy="${r1(cy)}" r="${r}"/>`;

// A plain group, optionally with a transform.
export const g = (content, transform = '') =>
  transform ? `<g transform="${transform}">${content}</g>` : `<g>${content}</g>`;

// Place something at (x, y) and scale it. --k keeps outlines the same
// thickness however much the drawing is scaled.
export const place = (content, x, y, s = 1, flip = false) =>
  `<g transform="translate(${r1(x)} ${r1(y)}) scale(${flip ? -s : s} ${s})" style="--k:${s}">${content}</g>`;

// A group that moves when the page is brought to life.
// anim: swing | flap | spin | bob | drift | hop | pulse | dance | flicker
// (cx, cy) is the pivot point, amp is how far it moves, speed is cycles per second.
export function moving(content, anim, { cx = 0, cy = 0, amp = 10, speed = 1, phase = 0 } = {}) {
  return `<g class="anim" data-anim="${anim}" data-cx="${r1(cx)}" data-cy="${r1(cy)}" ` +
    `data-amp="${amp}" data-speed="${speed}" data-phase="${phase}">${content}</g>`;
}

const PAGE_STYLE =
  '.fillable{fill:#fff}' +
  '.ink{fill:none;stroke:#2b2622;stroke-width:calc(3px / var(--k,1));stroke-linejoin:round;stroke-linecap:round;pointer-events:none}' +
  '.ink.thin{stroke-width:calc(2px / var(--k,1))}' +
  '.dot{fill:#2b2622;pointer-events:none}' +
  '.paint{pointer-events:none}';

// Wraps page content in an 800 x 600 SVG with a frame.
export function page(id, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" data-page="${id}">` +
    `<style>${PAGE_STYLE}</style>` +
    `<clipPath id="frame-${id}"><rect x="6" y="6" width="788" height="588"/></clipPath>` +
    `<g clip-path="url(#frame-${id})">${content}</g>` +
    `<rect class="ink" x="6" y="6" width="788" height="588" style="stroke-width:4px"/></svg>`;
}

// ---------- path shapes (each returns a path "d" string) ----------

export function ellipse(cx, cy, rx, ry = rx) {
  return `M${r1(cx - rx)} ${r1(cy)}A${r1(rx)} ${r1(ry)} 0 1 0 ${r1(cx + rx)} ${r1(cy)}` +
    `A${r1(rx)} ${r1(ry)} 0 1 0 ${r1(cx - rx)} ${r1(cy)}Z`;
}
export const circle = (cx, cy, r) => ellipse(cx, cy, r, r);

export function rect(x, y, w, h, r = 0) {
  r = Math.min(r, w / 2, h / 2);
  if (!r) return `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}Z`;
  return `M${r1(x + r)} ${r1(y)}h${r1(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${r1(h - 2 * r)}` +
    `a${r} ${r} 0 0 1 ${-r} ${r}h${r1(-(w - 2 * r))}a${r} ${r} 0 0 1 ${-r} ${-r}` +
    `v${r1(-(h - 2 * r))}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
}

export const poly = (pts) => 'M' + pts.map(pt).join('L') + 'Z';
export const polyline = (pts) => 'M' + pts.map(pt).join('L');

// Smooth curve through points (Catmull-Rom spline turned into Bezier curves).
export function smooth(pts, closed = true) {
  const n = pts.length;
  const get = (i) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${pt(pts[0])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return closed ? d + 'Z' : d;
}

const rad = (deg) => (deg * Math.PI) / 180;
export const polar = (cx, cy, r, deg) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];

export function star(cx, cy, ro, ri, n = 5, rot = -90) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) pts.push(polar(cx, cy, i % 2 ? ri : ro, rot + (180 / n) * i));
  return poly(pts);
}

// Rounded teardrop petal from (cx, cy) pointing outward at angle deg.
export function petal(cx, cy, len, w, deg) {
  const rot = (x, y) => {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    return [cx + x * c - y * s, cy + x * s + y * c];
  };
  return `M${pt(rot(0, 0))}C${pt(rot(len * 0.2, -w))} ${pt(rot(len * 1.05, -w * 0.9))} ${pt(rot(len, 0))}` +
    `C${pt(rot(len * 1.05, w * 0.9))} ${pt(rot(len * 0.2, w))} ${pt(rot(0, 0))}Z`;
}

// Pointed leaf from (cx, cy) at angle deg.
export function leaf(cx, cy, len, w, deg) {
  const rot = (x, y) => {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    return [cx + x * c - y * s, cy + x * s + y * c];
  };
  return `M${pt(rot(0, 0))}Q${pt(rot(len / 2, -w))} ${pt(rot(len, 0))}Q${pt(rot(len / 2, w))} ${pt(rot(0, 0))}Z`;
}

// Stadium shape (a thick line with round ends) from (x1,y1) to (x2,y2).
export function capsule(x1, y1, x2, y2, r) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const nx = -Math.sin(a) * r, ny = Math.cos(a) * r;
  return `M${pt([x1 + nx, y1 + ny])}L${pt([x2 + nx, y2 + ny])}` +
    `A${r} ${r} 0 0 0 ${pt([x2 - nx, y2 - ny])}L${pt([x1 - nx, y1 - ny])}` +
    `A${r} ${r} 0 0 0 ${pt([x1 + nx, y1 + ny])}Z`;
}

// Bumpy ellipse (clouds, curly hair, manes, bushes).
export function scallop(cx, cy, rx, ry, bumps, depth = 1.15) {
  const pts = [];
  for (let i = 0; i < bumps; i++) pts.push(polar(0, 0, 1, (360 / bumps) * i - 90));
  const P = pts.map(([x, y]) => [cx + x * rx, cy + y * ry]);
  let d = `M${pt(P[0])}`;
  for (let i = 0; i < bumps; i++) {
    const a = P[i], b = P[(i + 1) % bumps];
    const chord = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const r = r1((chord / 2) * depth);
    d += `A${r} ${r} 0 0 1 ${pt(b)}`;
  }
  return d + 'Z';
}

// Ring segment (rainbow bands, wheel parts). Angles in degrees, 0 = right, clockwise.
export function band(cx, cy, rOut, rIn, a0, a1) {
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${pt(polar(cx, cy, rOut, a0))}A${rOut} ${rOut} 0 ${large} 1 ${pt(polar(cx, cy, rOut, a1))}` +
    `L${pt(polar(cx, cy, rIn, a1))}A${rIn} ${rIn} 0 ${large} 0 ${pt(polar(cx, cy, rIn, a0))}Z`;
}

// Pie slice.
export function wedge(cx, cy, r, a0, a1) {
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${r1(cx)} ${r1(cy)}L${pt(polar(cx, cy, r, a0))}A${r} ${r} 0 ${large} 1 ${pt(polar(cx, cy, r, a1))}Z`;
}

// Vertical slice of an ellipse between x1 and x2 (stripes on bees, fish, balloons).
export function ellipseSlice(cx, cy, rx, ry, x1, x2) {
  const yAt = (x) => ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
  const t1 = yAt(x1), t2 = yAt(x2);
  return `M${r1(x1)} ${r1(cy - t1)}A${rx} ${ry} 0 0 1 ${r1(x2)} ${r1(cy - t2)}` +
    `L${r1(x2)} ${r1(cy + t2)}A${rx} ${ry} 0 0 1 ${r1(x1)} ${r1(cy + t1)}Z`;
}

// Horizontal slice of an ellipse between y1 and y2.
export function ellipseHSlice(cx, cy, rx, ry, y1, y2) {
  const xAt = (y) => rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));
  const a = xAt(y1), b = xAt(y2);
  return `M${r1(cx - a)} ${r1(y1)}L${r1(cx + a)} ${r1(y1)}A${rx} ${ry} 0 0 1 ${r1(cx + b)} ${r1(y2)}` +
    `L${r1(cx - b)} ${r1(y2)}A${rx} ${ry} 0 0 1 ${r1(cx - a)} ${r1(y1)}Z`;
}

export function heart(cx, cy, s) {
  return `M${r1(cx)} ${r1(cy + s * 0.9)}C${r1(cx - s * 1.4)} ${r1(cy)} ${r1(cx - s * 0.9)} ${r1(cy - s * 1.1)} ` +
    `${r1(cx)} ${r1(cy - s * 0.45)}C${r1(cx + s * 0.9)} ${r1(cy - s * 1.1)} ${r1(cx + s * 1.4)} ${r1(cy)} ` +
    `${r1(cx)} ${r1(cy + s * 0.9)}Z`;
}

export function moon(cx, cy, r) {
  return `M${r1(cx)} ${r1(cy - r)}A${r} ${r} 0 1 0 ${r1(cx)} ${r1(cy + r)}` +
    `A${r1(r * 0.78)} ${r} 0 1 1 ${r1(cx)} ${r1(cy - r)}Z`;
}

// Teardrop pointing up (flames, drops, balloons on strings).
export function drop(cx, cy, r, h) {
  return `M${r1(cx)} ${r1(cy - h)}C${r1(cx + r * 0.6)} ${r1(cy - h * 0.55)} ${r1(cx + r)} ${r1(cy - r * 0.4)} ` +
    `${r1(cx + r)} ${r1(cy)}A${r} ${r} 0 0 1 ${r1(cx - r)} ${r1(cy)}` +
    `C${r1(cx - r)} ${r1(cy - r * 0.4)} ${r1(cx - r * 0.6)} ${r1(cy - h * 0.55)} ${r1(cx)} ${r1(cy - h)}Z`;
}

// Wavy top edge from x0 to x1 at height y, closed down to yBottom (water, snow, grass).
export function wavyTop(x0, x1, y, waves, amp, yBottom) {
  const step = (x1 - x0) / waves;
  let d = `M${r1(x0)} ${r1(y)}`;
  for (let i = 0; i < waves; i++) {
    const xa = x0 + step * i;
    d += `Q${r1(xa + step / 4)} ${r1(y - amp)} ${r1(xa + step / 2)} ${r1(y)}` +
      `T${r1(xa + step)} ${r1(y)}`;
  }
  return d + `L${r1(x1)} ${r1(yBottom)}L${r1(x0)} ${r1(yBottom)}Z`;
}

// A bendy tube along a center line (tails, trunks, stems). Width goes from w0 to w1.
export function tube(pts, w0, w1 = w0) {
  const L = [], R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const w = w0 + ((w1 - w0) * i) / (pts.length - 1);
    L.push([p[0] - Math.sin(ang) * w, p[1] + Math.cos(ang) * w]);
    R.push([p[0] + Math.sin(ang) * w, p[1] - Math.cos(ang) * w]);
  });
  return smooth([...L, ...R.reverse()]);
}

// Gentle hill from the left edge to the right edge.
export function hill(y, rise = 30, yBottom = 600) {
  return `M-10 ${y}C200 ${y - rise} 420 ${y - rise} 560 ${y - rise / 3}S760 ${y + rise / 4} 810 ${y}` +
    `L810 ${yBottom}L-10 ${yBottom}Z`;
}
