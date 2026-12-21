# AI features

Two additions to the voice commands.

## 1. Color a part by name

Say "color the sun yellow", "paint the doll's hair brown", "fill the sky" (uses the current color),
or "color the ears pink" (every ear on the page). One "undo" takes the whole command back.

This works offline with the keyword rules. Every picture part has a name:

- `part('roof', ...)` in `js/pages/svg.js` wraps regions in `<g data-part="roof">`.
  Names that mean the same thing go together: `part('ground|grass', ...)`.
- Parts can sit inside parts, so "the dog's ear" finds `dog > ear`.
- In `js/pages/catalog.js`, `nameAll()` names every drawing helper after itself
  (`S.house` -> "house", `A.cat` -> "cat|kitty|kitten"). Finer names (roof, door, petals, ears...)
  are inside `scenery.js`, `animals.js`, `flowers.js` and `dolls.js`.
- `js/parts.js` reads the names from the open page and finds the part a sentence means.

To name something new, wrap its regions in `part('name', ...)`. The wrapper draws nothing and keeps the
order of regions, so saved paintings still load.

## 2. AI helper for everything else (free, with Groq)

When the rules can't handle a sentence ("make the dog look like autumn", "paint the ears chocolate",
"the doggy's floppy ears"), the app sends it to a free AI model on Groq, together with the list of parts
on the page. The model answers with actions from a fixed list (fill a part, set the color, undo, next page, ...),
and `js/ai.js` checks each one again before running it. Nothing the model writes is shown to the child.

The API key must stay off the web page, so a small server (`server.js`, no packages needed) holds it:

1. Make a free account and key at https://console.groq.com/keys (no card needed).
2. Make a file called `.env` in this folder containing one line: `GROQ_API_KEY=gsk_...your key...`
   (`.env` is in `.gitignore`, so it won't be committed, and the server never sends it to the browser.)
3. `npm start`, then open http://localhost:8000 (needs Node.js 22.9 or newer).

- Free plan limits are per model, roughly 10 requests a minute and 100 a day (check your own numbers at
  https://console.groq.com/settings/limits). The server tries `openai/gpt-oss-120b` first and switches to
  `openai/gpt-oss-20b` when the first one is used up. Change the list with `AI_MODEL=` in `.env`.
- When the limit is reached, or without a key, or when the page is opened another way (Live Server),
  the AI helper is off and the keyword rules still work.
- The server prints every AI request: what was heard, which model answered, how long it took, and what it chose.
  That log is useful for a user study (for example: how many spoken commands worked before and after).

Privacy: with the AI helper on, the words a child says (not the audio) and the page's part names are sent to Groq.
Groq says it doesn't keep inference data by default (https://console.groq.com/docs/your-data).
Speech-to-text already sends the audio to Google in Chrome (see `voice.js`).
