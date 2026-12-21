// ai.js: asks the app's own server (server.js) what a spoken command means, using a free AI model on Groq.
// It is only used when the keyword rules in commands.js can't handle a sentence, such as
// "make the doggy's ears the color of chocolate" or "make it look like autumn".
//
// The server keeps the Groq API key; the browser never sees it. If the page is opened without
// the server (for example with Live Server), aiAvailable() is false and the app works as before.
//
// The AI can only answer with actions from a fixed list (checked again below). Nothing it
// writes is shown to the child: the status line is made by the app from the actions it ran.

let available = null;

export async function aiAvailable() {
  if (available === null) {
    try {
      const res = await fetch('/api/status');
      available = res.ok && (await res.json()).ai === true;
    } catch {
      available = false;
    }
  }
  return available;
}

// Resolves with { actions: [...] } or { error: '...' }. Never throws.
export async function askAI(payload, timeoutMs = 20000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch('/api/command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.error || `server said ${res.status}` };
    return Array.isArray(data.actions) ? { actions: data.actions } : { error: 'bad reply' };
  } catch (err) {
    return { error: err.name === 'AbortError' ? 'timeout' : String(err) };
  } finally {
    clearTimeout(timer);
  }
}

const HEX = /^#[0-9a-f]{6}$/i;
const TOOLS = ['brush', 'fill', 'eraser'];
const CATEGORIES = ['dolls', 'animals', 'flowers', 'scenes'];
const SIMPLE = { undo: 'undo', redo: 'redo', clear: 'clear', save: 'save', animate: 'animate', stop: 'stop', help: 'help',
  suggest_colors: 'suggest', suggest_pictures: 'suggestPictures' };

// Turns the AI's actions into the app's own actions (the ones run() in main.js knows).
// Anything unknown or out of range is dropped.
export function toActions(list, { resolvePart, nameOf }) {
  const out = [];
  for (const a of list.slice(0, 60)) {
    if (!a || typeof a.type !== 'string') continue;
    const hex = typeof a.color === 'string' && HEX.test(a.color) ? a.color.toLowerCase() : null;
    switch (a.type) {
      case 'fill_part': {
        const hit = typeof a.part === 'string' ? resolvePart(a.part) : null;
        if (hit && hit.regions.length) out.push({ type: 'fillPart', label: hit.label, part: hit.name, regions: hit.regions, hex });
        break;
      }
      case 'set_color':
        if (hex) out.push({ type: 'color', hex, name: nameOf(hex) });
        break;
      case 'set_tool':
        if (TOOLS.includes(a.tool)) out.push({ type: 'tool', tool: a.tool });
        break;
      case 'set_size':
        if (Number.isFinite(a.size)) out.push({ type: 'size', value: Math.max(4, Math.min(60, Math.round(a.size))) });
        break;
      case 'next_page': out.push({ type: 'page', step: 1 }); break;
      case 'previous_page': out.push({ type: 'page', step: -1 }); break;
      case 'open_gallery':
        out.push({ type: 'gallery', cat: CATEGORIES.includes(a.category) ? a.category : null });
        break;
      case 'sound':
        if (typeof a.on === 'boolean') out.push({ type: 'sound', on: a.on });
        break;
      default:
        if (SIMPLE[a.type]) out.push({ type: SIMPLE[a.type] });
    }
  }
  return out;
}
