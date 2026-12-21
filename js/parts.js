// parts.js: finds the named parts of the open page, for commands like "color the roof red".
//
// Pages mark parts with <g data-part="roof"> (see part() in pages/svg.js). Parts sit inside
// parts, so a doll's hair is "doll > hair". Saying "the doll's hair", "hair" or "the hair of
// the doll" all find it. When several parts match equally well ("the ears"), all of them are used.

// Words that never name a part.
const STOP = new Set(['the', 'a', 'an', 'my', 'his', 'her', 'its', 'their', 'your', 'of', 'on', 'in', 'with', 'and',
  'to', 'it', 'all', 'this', 'that', 'please', 'color', 'colour', 'paint', 'fill', 'make', 'turn', 'can', 'you', 'now']);

// Simple plural -> singular, so "ears" finds "ear" and "leaves" finds "leaf".
export function stem(w) {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && w.endsWith('ves')) return w.slice(0, -3) + 'f';
  if (/(ses|xes|zes|ches|shes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

const clean = (text) => text.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
export const keyWords = (text) => clean(text).filter((w) => !STOP.has(w)).map(stem);

const cache = new WeakMap();

// All parts of a page: [{ label: 'doll > hair', aliases: [...], phrases: [[words]], regions: [...] }].
// Parts with the same label (a dog's two ears) are joined into one.
export function readParts(svg) {
  if (!svg) return [];
  if (cache.has(svg)) return cache.get(svg);
  const byLabel = new Map();
  for (const el of svg.querySelectorAll('[data-part]')) {
    const own = el.dataset.part.split('|');
    const owners = [];
    for (let up = el.parentElement && el.parentElement.closest('[data-part]'); up; up = up.parentElement && up.parentElement.closest('[data-part]')) {
      owners.unshift(up.dataset.part.split('|'));
    }
    const label = [...owners.map((o) => o[0]), own[0]].join(' > ');
    let t = byLabel.get(label);
    if (!t) {
      // A part is found by its own name, or by its name together with an owner's name.
      const phrases = [];
      for (const name of own) {
        phrases.push(keyWords(name));
        for (const o of owners) for (const oname of o) phrases.push([...keyWords(oname), ...keyWords(name)]);
      }
      t = { label, name: own[0], aliases: own.slice(1), phrases: phrases.filter((p) => p.length), regions: new Set() };
      byLabel.set(label, t);
    }
    el.querySelectorAll('.region').forEach((r) => t.regions.add(r));
  }
  const list = [...byLabel.values()].map((t) => ({ ...t, regions: [...t.regions] }));
  cache.set(svg, list);
  return list;
}

// Finds the part a sentence talks about. colorWords lets a color like "rose" or "sky blue"
// lose to a real part name when both are said ("color the dress rose").
// Returns { label, name, regions, rest } or null. rest is the sentence without the part's words,
// so the color can be looked for in what is left.
export function findPart(sentence, parts, colorWords = new Set()) {
  const said = new Set(keyWords(sentence));
  let best = [], bestScore = 0, bestIsColor = true;
  for (const t of parts) {
    for (const phrase of t.phrases) {
      if (!phrase.every((w) => said.has(w))) continue;
      const score = phrase.length;
      const isColor = phrase.every((w) => colorWords.has(w));
      // A real part name beats a word that could also be a color; then longer phrases win.
      if ((bestIsColor && !isColor) || (isColor === bestIsColor && score > bestScore)) {
        best = [{ t, phrase }]; bestScore = score; bestIsColor = isColor;
      } else if (isColor === bestIsColor && score === bestScore && !best.some((b) => b.t === t)) {
        best.push({ t, phrase });
      }
    }
  }
  if (!best.length) return null;
  const used = new Set(best.flatMap((b) => b.phrase));
  const regions = [...new Set(best.flatMap((b) => b.t.regions))];
  const rest = ' ' + clean(sentence).filter((w) => !used.has(stem(w))).join(' ') + ' ';
  const names = [...new Set(best.map((b) => b.t.name))];
  return { label: best.length === 1 ? best[0].t.label : names.join(', '), name: names.join(' and '), regions, rest };
}

// The exact part the AI named, by its label ("doll > hair"). Falls back to word matching.
export function partByLabel(label, parts) {
  const want = String(label).toLowerCase().replace(/\s*\(.*\)\s*$/, '').trim();
  const exact = parts.find((t) => t.label === want);
  if (exact) return { label: exact.label, name: exact.name, regions: exact.regions };
  return findPart(want.replace(/>/g, ' '), parts);
}

// The list of parts sent to the AI: "doll > hair", "sun > ray (also: sunbeam)".
export function describeParts(parts) {
  return parts.map((t) => (t.aliases.length ? `${t.label} (also: ${t.aliases.join(', ')})` : t.label));
}
