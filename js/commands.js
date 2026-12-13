// commands.js: turns a spoken sentence into a list of actions.
// It uses simple keyword rules (no AI service), so it works the same way every
// time and is easy to extend: add a rule, add a line to the help table.
import { findColor } from './colors.js';

const NUMBERS = {
  one: 1, first: 1, two: 2, second: 2, three: 3, third: 3, four: 4, fourth: 4, five: 5, fifth: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
};
// Words speech recognition often hears instead of numbers. Only used if no real number is found.
const SOUNDALIKES = { won: 1, to: 2, too: 2, for: 4 };
const CATEGORIES = ['dolls', 'animals', 'flowers', 'scenes'];

export function parseCommand(raw) {
  let t = ' ' + raw.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  t = t.replace(/^ (hey|hi|ok|okay) jarvis /, ' ');
  const has = (re) => re.test(t);

  // Commands that stand alone.
  if (has(/ (help|what can i say|commands) /)) return [{ type: 'help' }];
  if (has(/ (animate|bring (it|this|my \w+|the \w+)? ?to life|make it (move|dance)|come alive) /)) return [{ type: 'animate' }];
  if (has(/^ stop( (it|moving|animating|the animation))? $/)) return [{ type: 'stop' }];
  if (has(/ redo /)) return [{ type: 'redo' }];
  if (has(/ (undo|go back|oops|take that back) /)) return [{ type: 'undo' }];
  if (has(/ (clear|start over|erase everything|wipe|clean) /)) return [{ type: 'clear' }];
  if (has(/ (save|download) /)) return [{ type: 'save' }];
  if (has(/ next (page|picture|one) /)) return [{ type: 'page', step: 1 }];
  if (has(/ (previous|last) (page|picture|one) /)) return [{ type: 'page', step: -1 }];
  const cat = CATEGORIES.find((c) => t.includes(` ${c} `) || t.includes(` ${c.slice(0, -1)} `));
  if (has(/ (show|open|see|pick)\b/) && (cat || has(/ (gallery|pages|pictures) /))) return [{ type: 'gallery', cat }];

  // Using a suggestion: "use number two", "pick the opposite", "use suggestion 3".
  if (has(/ (use|pick|choose|take|apply|try) /) && has(/ (suggestion|number|option|opposite|complement|first|second|third|fourth|fifth) /)) {
    if (has(/ (opposite|complement) /)) return [{ type: 'useSuggestion', index: 0 }];
    const n = numberIn(t);
    if (n) return [{ type: 'useSuggestion', index: n - 1 }];
  }
  if (has(/ (suggest|suggestion|suggestions|matching|match|goes with|go with|ideas) /)) return [{ type: 'suggest' }];

  // Commands that can be combined: "fill with blue", "bigger brush in red".
  const out = [];
  if (has(/ (lighter|brighter|paler) /)) out.push({ type: 'shade', amount: 0.12 });
  else if (has(/ darker /)) out.push({ type: 'shade', amount: -0.12 });

  if (has(/ (biggest|largest|huge) /)) out.push({ type: 'size', value: 60 });
  else if (has(/ (smallest|tiniest|tiny) /)) out.push({ type: 'size', value: 4 });
  else if (has(/ (bigger|larger|thicker|increase|grow|wider) /)) out.push({ type: 'sizeBy', step: 8 });
  else if (has(/ (smaller|thinner|decrease|shrink|narrower) /)) out.push({ type: 'sizeBy', step: -8 });
  else if (has(/ size /)) {
    const n = numberIn(t);
    if (n) out.push({ type: 'size', value: n });
  }

  if (has(/ (eraser|erase|rubber) /)) out.push({ type: 'tool', tool: 'eraser' });
  else if (has(/ (fill|bucket) /)) out.push({ type: 'tool', tool: 'fill' });
  else if (has(/ (brush|pen|pencil|draw|paint mode|marker|crayon) /) && !out.some((a) => a.type.startsWith('size'))) {
    out.push({ type: 'tool', tool: 'brush' });
  }

  const color = findColor(t);
  if (color) out.push({ type: 'color', ...color });

  return out;
}

function numberIn(t) {
  const digits = t.match(/ (\d+) /);
  if (digits) return parseInt(digits[1], 10);
  const words = t.trim().split(' ');
  for (const w of words) if (NUMBERS[w]) return NUMBERS[w];
  // "use number to" -> 2, but only right after "number"/"suggestion"/"option"
  const i = words.findIndex((w) => /^(number|suggestion|option)$/.test(w));
  if (i >= 0 && SOUNDALIKES[words[i + 1]]) return SOUNDALIKES[words[i + 1]];
  return null;
}
