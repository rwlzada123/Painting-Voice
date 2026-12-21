// colors.js: the palette, color names for voice commands, and color suggestions.
import { userGet, userSet } from './accounts.js';

// The swatches shown on screen.
export const PALETTE = [
  ['black', '#2b2622'], ['gray', '#8d8a85'], ['white', '#ffffff'], ['brown', '#8b5a2b'], ['tan', '#d9b48f'], ['peach', '#ffc8a2'],
  ['red', '#e23b3b'], ['orange', '#f28c28'], ['yellow', '#f7d038'], ['light green', '#a3d65c'], ['green', '#3fa34d'], ['teal', '#2a9d8f'],
  ['sky blue', '#6ec6f0'], ['blue', '#2f6fd6'], ['navy', '#1d3557'], ['purple', '#7b4fc4'], ['lavender', '#c3a6e8'], ['pink', '#f48fb1'],
];

// Extra names people might say. Longer names are checked first,
// so "light blue" wins over "blue".
const EXTRA = [
  ['grey', '#8d8a85'], ['light blue', '#9fd3f5'], ['dark blue', '#1d3557'], ['dark green', '#24693a'], ['lime', '#b5e04a'],
  ['mint', '#9ee6c5'], ['turquoise', '#3cc7c0'], ['cyan', '#3cc7e0'], ['violet', '#9b5de5'], ['magenta', '#d63aa8'],
  ['hot pink', '#ff4f9a'], ['light pink', '#ffc2d8'], ['rose', '#e8577a'], ['coral', '#ff7f6a'], ['maroon', '#7a1f2b'],
  ['dark red', '#9e1b1b'], ['gold', '#e0b13a'], ['silver', '#c4c4c4'], ['beige', '#efe0c4'], ['cream', '#fff4d6'],
  ['olive', '#7d8a2e'], ['indigo', '#3d348b'], ['light purple', '#c3a6e8'], ['dark purple', '#4a2c82'], ['light gray', '#cfcbc5'],
  ['dark gray', '#55514c'], ['light grey', '#cfcbc5'], ['dark grey', '#55514c'], ['lilac', '#c8a2c8'], ['skin', '#f1c9a5'],
];

// ---------- custom colors (saved per painter) ----------
// Each painter keeps their own list. reloadCustom() loads it when a painter is picked.
let custom = [];
let NAMES = [];

function rebuildNames() {
  // Custom colors come first, so they win over built-in colors of the same length.
  NAMES = [...custom, ...PALETTE, ...EXTRA].sort((a, b) => b[0].length - a[0].length);
}
rebuildNames();

export function reloadCustom() {
  custom = userGet('colors', []);
  rebuildNames();
}

function saveCustom() { userSet('colors', custom); }

export function getCustomColors() { return custom; }

export function addCustomColor(name, hex) {
  name = name.trim().toLowerCase();
  custom = custom.filter(([n]) => n !== name); // same name again = replace the old one
  custom.push([name, hex]);
  saveCustom();
  rebuildNames();
}

export function removeCustomColor(name) {
  custom = custom.filter(([n]) => n !== name.trim().toLowerCase());
  saveCustom();
  rebuildNames();
}

// Finds a color name inside spoken text, e.g. "change color to light blue".
// Every word used in a color name ("sky", "blue", "rose", ...), so a part name can win over it.
export function colorWords() {
  return new Set(NAMES.flatMap(([name]) => name.split(' ')));
}

export function findColor(text) {
  for (const [name, hex] of NAMES) {
    if (new RegExp(`\\b${name}\\b`).test(text)) return { name, hex };
  }
  return null;
}

// The closest named color, for showing "Color: sky blue".
export function nameOf(hex) {
  // Custom colors only match the exact color you saved.
  const exact = custom.find(([, h]) => h.toLowerCase() === hex.toLowerCase());
  if (exact) return exact[0];

  const [r, g, b] = hexToRgb(hex);
  let best = null, bestD = Infinity;
  for (const [name, h] of [...PALETTE, ...EXTRA]) {
    const [r2, g2, b2] = hexToRgb(h);
    const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
    if (d < bestD) { bestD = d; best = name; }
  }
  return best;
}

// ---------- suggestions from the color wheel ----------
// Complement: the opposite side of the wheel (hue + 180 degrees).
// Split complement: the two neighbors of the complement (hue + 150, hue + 210).
// Triad: three colors evenly spaced (hue + 120, hue + 240).
export function suggest(hex) {
  const [h, s, l] = rgbToHsl(...hexToRgb(hex));
  if (s < 0.12) {
    // Black, white and gray have no hue, so there is no "opposite".
    // They go with everything; offer three bright basics instead.
    return [
      { label: 'Red', hex: '#e23b3b' }, { label: 'Yellow', hex: '#f7d038' }, { label: 'Blue', hex: '#2f6fd6' },
    ];
  }
  const L = Math.min(0.72, Math.max(0.38, l)); // keep suggestions visible on white paper
  const at = (deg) => hslToHex((h + deg) % 360, Math.max(s, 0.45), L);
  return [
    { label: 'Opposite', hex: at(180) },
    { label: 'Split 1', hex: at(150) },
    { label: 'Split 2', hex: at(210) },
    { label: 'Triad 1', hex: at(120) },
    { label: 'Triad 2', hex: at(240) },
  ];
}

// Makes a color lighter (amount > 0) or darker (amount < 0).
export function shade(hex, amount) {
  const [h, s, l] = rgbToHsl(...hexToRgb(hex));
  return hslToHex(h, s, Math.min(0.95, Math.max(0.08, l + amount)));
}

// ---------- conversions ----------

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

export function hslToHex(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}