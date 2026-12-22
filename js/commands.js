// commands.js: turns a spoken sentence into a list of actions.
// It uses simple keyword rules, so it works the same way every time and is easy to
// extend: add a rule, add a line to the help table. Sentences the rules can't handle
// can be passed to the AI helper (see ai.js and wantsAI below).
import { findColor, getCustomColors, colorWords } from './colors.js';
import { findPart, keyWords } from './parts.js';

const NUMBERS = {
  one: 1, first: 1, two: 2, second: 2, three: 3, third: 3, four: 4, fourth: 4, five: 5, fifth: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
};
// Words speech recognition often hears instead of numbers. Only used if no real number is found.
const SOUNDALIKES = { won: 1, to: 2, too: 2, for: 4 };
const CATEGORIES = ['dolls', 'animals', 'flowers', 'scenes'];

// ctx.parts: the named parts of the open page (from readParts), for "color the sun yellow".
export function parseCommand(raw, ctx = {}) {
  let t = ' ' + raw.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  t = t.replace(/^ (hey|hi|ok|okay) jarvis /, ' ');
  const has = (re) => re.test(t);

  // Naming a color: "save this color as sunset", "call this color ocean", "add a color".
  // Checked before "save" (the picture), so "save this color" never downloads the picture.
  const nameIt = t.match(/ (save|name|call|remember|store|keep|add) (?:(this|that|the|my|current|a|it) )?(colou?r )?(.*)$/);
  if (nameIt) {
    const [, verb, which, saidColor, after] = nameIt;
    const rest = after.trim();
    // It's about a color if "color" was said, for "name it ..." / "call this ...", or for "save this as sunset".
    if (saidColor || (which && (verb === 'name' || verb === 'call')) || /^as /.test(rest)) {
      const name = rest
        .replace(/^(as|to|called|named) /, '')
        .replace(/(^| )((to|in|into) )?(my )?colou?rs?$/, '') // "... to my colors" is where it goes, not its name
        .trim();
      const BAD_NAMES = ['as', 'to', 'this', 'the', 'my', 'it', 'a', 'that', 'color', 'colour', 'current'];
      if (name.length < 3 || BAD_NAMES.includes(name)) return [{ type: 'badName' }];
      return [{ type: 'saveColor', name }];
    }
  }

  // Removing a custom name: "forget sunset", "delete the color sunset".
  const forget = t.match(/ (?:forget|delete|remove|reset) (?:the )?(?:colou?r )?(?:called |named )?([a-z0-9 ]+?) $/);
  if (forget && getCustomColors().some(([n]) => n === forget[1].trim())) {
    return [{ type: 'forgetColor', name: forget[1].trim() }];
  }

  // Coloring a named part: "color the sun yellow", "paint the dog's ears brown", "fill the sky".
  if (ctx.parts && ctx.parts.length && has(/ (colou?r|paint|fill|make|turn|do) /)) {
    const hit = findPart(raw, ctx.parts, colorWords());
    if (hit) {
      const color = findColor(hit.rest);
      const part = { type: 'fillPart', label: hit.label, part: hit.name, regions: hit.regions };
      if (color) return [{ ...part, hex: color.hex, colorName: color.name }];
      // "color the sun" with no color uses the current color. If other words were said
      // ("color the sun like a lemon"), unknown marks it so the AI helper can decide instead.
      if (has(/ (colou?r|paint|fill) /) && !has(/ (lighter|darker|brighter|paler|bigger|smaller|mode) /)) {
        return [{ ...part, unknown: keyWords(hit.rest).length > 0 }];
      }
    }
  }

  // Commands that stand alone.
  if (has(/ (unmute|sound on|sounds on|turn the sound on) /)) return [{ type: 'sound', on: true }];
  if (has(/ (mute|be quiet|silence|sound off|sounds off|turn the sound off) /)) return [{ type: 'sound', on: false }];
  // Picture ideas: "suggest a picture", "what should I draw". (Before the color-suggestion rule below.)
  if (has(/ (suggest|recommend)( me)?( a| some| another)? (picture|pictures|drawing|drawings|page|pages) /)
    || has(/ what (should|can) i (draw|paint|color|colour) /)
    || has(/ (picture|drawing) (ideas|suggestions) /)) return [{ type: 'suggestPictures' }];
  // The tutorial: "show tutorial", "take the tour".
  if (has(/ (tutorial|walkthrough) /) || has(/ (show|start|play|replay|take|give)( me)?( the| a)? tour /)) return [{ type: 'tutorial' }];
  if (has(/ (help|what can i say|commands) /)) return [{ type: 'help' }];
  if (has(/ (animate|breathe|bring (it|this|my \w+|the \w+)? ?to life|make it (move|dance)|come alive) /)) return [{ type: 'animate' }];
  if (has(/^ stop( (it|moving|animating|the animation))? $/)) return [{ type: 'stop' }];
  if (has(/ redo /)) return [{ type: 'redo' }];
  if (has(/ (undo|go back|oops|take that back) /)) return [{ type: 'undo' }];
  if (has(/ (clear|start over|erase everything|wipe|clean) /)) return [{ type: 'clear' }];
  if (has(/ (save|download) /)) return [{ type: 'save' }];
  if (has(/ (next|another) (page|picture|one) /)) return [{ type: 'page', step: 1 }];
  if (has(/ (previous|last) (page|picture|one) /)) return [{ type: 'page', step: -1 }];
  const cat = CATEGORIES.find((c) => t.includes(` ${c} `) || t.includes(` ${c.slice(0, -1)} `));
  if (has(/ (show|open|see|pick)\b/) && (cat || has(/ (gallery|pages|pictures) /))) return [{ type: 'gallery', cat }];

  // Using a suggestion: "use number two", "pick the opposite", "use suggestion 3".
  if (has(/ (use|pick|choose|take|apply|try|open) /) && has(/ (suggestion|number|option|opposite|complement|first|second|third|fourth|fifth) /)) {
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
  else if (has(/ (fill|bucket|change the mode to fill) /)) out.push({ type: 'tool', tool: 'fill' });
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

// True when someone asked to color a thing ("paint the dragon purple") but the rules
// didn't find a part for it. Then the AI helper gets a try before the rules' guess is used.
export function wantsAI(raw, actions) {
  // When a part was found but some words weren't understood ("paint the ears chocolate").
  if (actions.some((a) => a.type === 'fillPart' && a.unknown)) return true;
  // Otherwise only when the rules found nothing, or just picked a color (their guess for "paint the dragon purple").
  if (!actions.every((a) => a.type === 'color' || a.type === 'shade')) return false;
  const t = ' ' + raw.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  return / (colou?r|paint|fill|make|turn) (in |up )?(the|my|his|her|its|their|all|every|everything|each) /.test(t)
    || / look like /.test(t);
}
