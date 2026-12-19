// recommend.js: chooses which pictures to suggest.
//
// A painter's favorite kind of picture comes from two things:
//   1. what they chose when their account was made (counts like 3 paintings at first), and
//   2. how many paintings they have started in each kind (Dolls, Animals, Flowers, Scenes).
// So the sign-up choice leads at first, and what they actually paint takes over later.
//
// Each time we suggest 3 pictures: 2 from the favorite kind and 1 from the kind
// they paint least, so they get to try something new. Pictures they haven't
// painted yet come first.

const PREF_BONUS = 3;

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// The category with the highest (or lowest) score. Ties are broken at random.
function pickCategory(cats, score, higher) {
  const values = cats.map(score);
  const target = higher ? Math.max(...values) : Math.min(...values);
  return shuffle(cats.filter((_, i) => values[i] === target))[0];
}

export function favoriteCategory(categories, counts, pref) {
  return pickCategory(categories, (c) => (counts[c] || 0) + (c === pref ? PREF_BONUS : 0), true);
}

// Counts painted pages per category from saved art (used for painters who
// already had paintings before counting existed).
export function countsFromArt(art, pages) {
  const counts = {};
  for (const id of Object.keys(art)) {
    const page = pages.find((p) => p.id === id);
    if (page) counts[page.cat] = (counts[page.cat] || 0) + 1;
  }
  return counts;
}

// Returns up to 3 of { page, kind }: kind is 'like' (their kind of picture) or 'new' (something different).
export function pickThree({ pages, categories, counts = {}, pref = null, painted = new Set(), currentId = null }) {
  const fav = favoriteCategory(categories, counts, pref);

  // Pages of one category, not yet painted ones first.
  const queue = (cat) => {
    const list = pages.filter((p) => p.cat === cat && p.id !== currentId);
    return [...shuffle(list.filter((p) => !painted.has(p.id))), ...shuffle(list.filter((p) => painted.has(p.id)))];
  };

  const out = [];
  const used = new Set();
  const take = (cat, n, kind) => {
    for (const page of queue(cat)) {
      if (n <= 0) break;
      if (used.has(page.id)) continue;
      used.add(page.id);
      out.push({ page, kind });
      n -= 1;
    }
  };

  take(fav, 2, 'like');
  const others = categories.filter((c) => c !== fav);
  const different = others.length ? pickCategory(others, (c) => counts[c] || 0, false) : fav;
  take(different, 1, 'new');

  // If a category ran short, fill the rest from anywhere.
  for (const cat of shuffle(categories)) {
    if (out.length >= 3) break;
    take(cat, 3 - out.length, cat === fav ? 'like' : 'new');
  }
  return out;
}