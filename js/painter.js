// painter.js: brush, eraser, fill, undo/redo and saving for the open page.
//
// Paint is stored as SVG inside each region's <g class="paint">, so it stays
// inside the lines and moves with animated parts.

const SVGNS = 'http://www.w3.org/2000/svg';
const PAPER = '#ffffff'; // the eraser paints with the paper color
const MAX_HISTORY = 200;

export class Painter {
  constructor(stage, { onChange } = {}) {
    this.stage = stage;
    this.onChange = onChange || (() => {});
    this.tool = 'brush';
    this.color = '#e23b3b';
    this.size = 18; // in page units (the page is 800 units wide)
    this.enabled = true;
    this.svg = null;
    this.history = { undo: [], redo: [] };
    this.stroke = null;

    stage.addEventListener('pointerdown', (e) => this.down(e));
    stage.addEventListener('pointermove', (e) => this.move(e));
    stage.addEventListener('pointerup', (e) => this.up(e));
    stage.addEventListener('pointercancel', (e) => this.up(e));
  }

  attach(svg, history) {
    this.svg = svg;
    this.history = history;
    this.onChange();
  }

  get canUndo() { return this.history.undo.length > 0; }
  get canRedo() { return this.history.redo.length > 0; }

  // ---------- pointer handling ----------

  down(e) {
    if (!this.enabled || !this.svg || e.button > 0) return;
    const region = e.target.closest && e.target.closest('.region');
    if (!region) return;
    e.preventDefault();
    if (this.tool === 'fill') {
      this.fill(region);
      return;
    }
    const paint = region.querySelector(':scope > .paint');
    const path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', this.tool === 'eraser' ? PAPER : this.color);
    path.setAttribute('stroke-width', (this.size / scaleOf(paint)).toFixed(2));
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    paint.appendChild(path);
    this.stroke = { path, paint, id: e.pointerId, points: [toLocal(e, paint)] };
    this.stage.setPointerCapture(e.pointerId);
    this.drawStroke();
  }

  move(e) {
    if (!this.stroke || e.pointerId !== this.stroke.id) return;
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of events.length ? events : [e]) {
      const p = toLocal(ev, this.stroke.paint);
      const last = this.stroke.points[this.stroke.points.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 1) this.stroke.points.push(p);
    }
    this.drawStroke();
  }

  up(e) {
    if (!this.stroke || e.pointerId !== this.stroke.id) return;
    const { path, paint } = this.stroke;
    this.stroke = null;
    this.record({ redo: () => paint.appendChild(path), undo: () => path.remove() });
  }

  // Smooth line through the points: quadratic curves through midpoints.
  drawStroke() {
    const pts = this.stroke.points;
    const f = (v) => v.toFixed(1);
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    if (pts.length === 1) d += 'l0.01 0';
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(mx)} ${f(my)}`;
    }
    if (pts.length > 1) d += `L${f(pts[pts.length - 1][0])} ${f(pts[pts.length - 1][1])}`;
    this.stroke.path.setAttribute('d', d);
  }

  // ---------- actions ----------

  fill(region, color = this.color) {
    this.fillMany([[region, color]]);
  }

  // Fills several regions as one step, so one "undo" takes back a whole voice command
  // ("color the dog brown" fills every region of the dog). pairs: [[region, color], ...]
  fillMany(pairs) {
    const steps = pairs.map(([region, color]) => {
      const paint = region.querySelector(':scope > .paint');
      const shape = region.querySelector(':scope > .fillable');
      const p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', shape.getAttribute('d'));
      p.setAttribute('fill', color);
      return { paint, p, before: [...paint.childNodes] };
    });
    if (!steps.length) return;
    const redo = () => steps.forEach((s) => s.paint.replaceChildren(s.p)); // a fill covers everything under it
    const undo = () => [...steps].reverse().forEach((s) => s.paint.replaceChildren(...s.before));
    redo();
    this.record({ redo, undo });
  }

  clearAll() {
    if (!this.svg) return false;
    const saved = [...this.svg.querySelectorAll('.paint')]
      .map((p) => [p, [...p.childNodes]])
      .filter(([, kids]) => kids.length);
    if (!saved.length) return false;
    const redo = () => saved.forEach(([p]) => p.replaceChildren());
    const undo = () => saved.forEach(([p, kids]) => p.replaceChildren(...kids));
    redo();
    this.record({ redo, undo });
    return true;
  }

  undo() {
    const step = this.history.undo.pop();
    if (!step) return false;
    step.undo();
    this.history.redo.push(step);
    this.onChange();
    return true;
  }

  redo() {
    const step = this.history.redo.pop();
    if (!step) return false;
    step.redo();
    this.history.undo.push(step);
    this.onChange();
    return true;
  }

  // Every change goes through here so undo/redo always works.
  record(step) {
    this.history.undo.push(step);
    if (this.history.undo.length > MAX_HISTORY) this.history.undo.shift();
    this.history.redo = [];
    this.onChange();
  }
}

// Pointer position in the coordinate system of element el
// (this accounts for scaled and rotated parts like arms).
function toLocal(e, el) {
  const m = el.getScreenCTM().inverse();
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
  return [p.x, p.y];
}

// How much el is scaled compared with the page, so brush size looks the same everywhere.
function scaleOf(el) {
  const m = el.getCTM();
  return Math.hypot(m.a, m.b) || 1;
}

// Saves the page as a PNG file (1600 x 1200).
export async function savePNG(svg, filename) {
  const clone = svg.cloneNode(true);
  clone.querySelectorAll('.anim').forEach((a) => a.removeAttribute('transform'));
  clone.setAttribute('width', '1600');
  clone.setAttribute('height', '1200');
  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 1600, 1200);
    ctx.drawImage(img, 0, 0, 1600, 1200);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } finally {
    URL.revokeObjectURL(url);
  }
}
