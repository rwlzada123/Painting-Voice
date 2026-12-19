// animate.js: "Bring it to life". Moves every <g class="anim"> part of the page.
// Each part says how it moves in its data-* attributes (see moving() in pages/svg.js).
// The user's paint is inside those groups, so the colors move along with the drawing.

import { playEffect, chime } from './sounds.js';

const DURATION = 6; // seconds

// Counts how many "beats" a part has made so far. When the count goes up, the part
// has just landed / swung / flapped, so its sound plays (see sounds.js).
const BEATS = {
  hop: (p, t) => Math.floor(p.speed * t + p.phase / Math.PI), // every landing
  swing: (p, t) => Math.floor((2 * Math.PI * p.speed * t + p.phase) / Math.PI), // every change of direction
  flap: (p, t) => Math.floor(p.speed * t + p.phase / (2 * Math.PI)),
  spin: (p) => Math.floor(p.angle / 360), // every full turn
  bob: (p, t) => Math.floor((2 * Math.PI * p.speed * t + p.phase) / (2 * Math.PI)),
  drift: (p, t) => Math.floor((2 * Math.PI * p.speed * t + p.phase) / (2 * Math.PI)),
  pulse: (p, t) => Math.floor((2 * Math.PI * p.speed * t + p.phase) / (2 * Math.PI)),
  dance: (p, t) => Math.floor((2 * Math.PI * p.speed * t + p.phase) / Math.PI), // every bounce
  flicker: (p, t) => Math.floor(p.speed * t * 2),
};

export function bringToLife(svg, { onDone } = {}) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const length = calm ? 3 : DURATION;
  const gentle = calm ? 0.4 : 1; // smaller movements for people who asked their system for less motion

  const parts = [...svg.querySelectorAll('.anim')].map((el) => ({
    el,
    type: el.dataset.anim,
    cx: +el.dataset.cx, cy: +el.dataset.cy,
    amp: +el.dataset.amp * gentle,
    speed: +el.dataset.speed,
    phase: +el.dataset.phase,
    angle: 0,
    beat: null,
  }));

  let start = null, last = null, frame = 0, stopped = false;

  function tick(now) {
    if (stopped) return;
    start ??= now;
    const t = (now - start) / 1000;
    const dt = last === null ? 0 : (now - last) / 1000;
    last = now;
    // Ease in over 0.5 s and out over the last 0.8 s so parts start and stop smoothly.
    const ease = Math.max(0, Math.min(1, t / 0.5, (length - t) / 0.8));
    for (const p of parts) {
      p.el.setAttribute('transform', transformFor(p, t, dt, ease));
      const n = BEATS[p.type]?.(p, t);
      if (n !== undefined) {
        if (p.beat !== null && n !== p.beat && ease > 0.15) playEffect(p.type, ease);
        p.beat = n;
      }
    }
    if (t < length) frame = requestAnimationFrame(tick);
    else { chime('end'); finish(); }
  }

  function finish() {
    stopped = true;
    cancelAnimationFrame(frame);
    parts.forEach((p) => p.el.removeAttribute('transform'));
    if (onDone) onDone();
  }

  chime('start');
  frame = requestAnimationFrame(tick);
  return finish; // call this to stop early
}

function transformFor(p, t, dt, ease) {
  const { cx, cy, amp, speed, phase } = p;
  const wave = Math.sin(2 * Math.PI * speed * t + phase);
  const about = (inner) => `translate(${cx} ${cy}) ${inner} translate(${-cx} ${-cy})`;
  switch (p.type) {
    case 'swing': // rotate back and forth around a pivot (arms, tails, stems)
      return `rotate(${(amp * wave * ease).toFixed(2)} ${cx} ${cy})`;
    case 'flap': // squeeze sideways (wings, flags)
      return about(`scale(${(1 - amp * ease * (0.5 - 0.5 * Math.cos(2 * Math.PI * speed * t + phase))).toFixed(3)} 1)`);
    case 'spin': // keep turning (sun rays, wheels, windmill)
      p.angle += 360 * speed * dt * ease;
      return `rotate(${p.angle.toFixed(2)} ${cx} ${cy})`;
    case 'bob': // up and down (boats, balloons, bubbles)
      return `translate(0 ${(amp * wave * ease).toFixed(2)})`;
    case 'drift': // side to side (clouds, crawling)
      return `translate(${(amp * wave * ease).toFixed(2)} 0)`;
    case 'hop': // jump up, land, jump again
      return `translate(0 ${(-amp * Math.abs(Math.sin(Math.PI * speed * t + phase)) * ease).toFixed(2)})`;
    case 'pulse': // grow and shrink (stars, hearts, light)
      return about(`scale(${(1 + amp * wave * ease).toFixed(3)})`);
    case 'dance': // sway and bounce (dolls, penguin)
      return `translate(0 ${(-12 * Math.abs(wave) * ease).toFixed(2)}) rotate(${(amp * wave * ease).toFixed(2)} ${cx} ${cy})`;
    case 'flicker': { // flames
      const f = Math.sin(2 * Math.PI * speed * t + phase) + 0.5 * Math.sin(2 * Math.PI * speed * 2.3 * t);
      return about(`scale(${(1 + amp * 0.3 * f * ease).toFixed(3)} ${(1 + amp * f * ease).toFixed(3)})`);
    }
    default:
      return '';
  }
}