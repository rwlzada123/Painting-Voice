// server.js: serves the coloring book and lets it ask an AI model (on Groq, free plan)
// what a spoken command means.
//
//   1. Make a free key at https://console.groq.com/keys
//   2. Put it in a file called .env next to this file:   GROQ_API_KEY=gsk_...
//   3. npm start, then open http://localhost:8000
//
// The key stays here on the server; the browser never sees it (.env is never served).
// Without a key the app still works, using only its keyword rules.
//
// Settings (in .env or the environment):
//   PORT       default 8000
//   AI_MODEL   models to try in order, comma separated. Each model has its own free daily limit,
//              so when one is used up the next one answers. Default: openai/gpt-oss-120b,openai/gpt-oss-20b

import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8000;
const KEY = process.env.GROQ_API_KEY || '';
const API = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
const MODELS = (process.env.AI_MODEL || 'openai/gpt-oss-120b,openai/gpt-oss-20b').split(',').map((m) => m.trim()).filter(Boolean);

// One call to Groq's API (it follows the OpenAI format). Throws with err.status on failure.
async function groq(pathname, body) {
  const res = await fetch(API + pathname, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((data.error && data.error.message) || `Groq said ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

let aiReady = false; // true once a free test call (listing models) has worked
if (!KEY) {
  console.warn('AI helper off: no GROQ_API_KEY. Put GROQ_API_KEY=... in a .env file, then restart.');
} else {
  groq('/models')
    .then(() => { aiReady = true; console.log(`AI helper on (Groq: ${MODELS.join(', ')})`); })
    .catch((err) => console.warn(`AI helper off: ${err.message}\nCheck GROQ_API_KEY in .env, then restart.`));
}

// ===================== the AI helper =====================

const SYSTEM = `You are the helper inside a voice-controlled coloring book for young children.
A child said something. Speech recognition gives up to three guesses at the words; the first is the most likely.
Turn what the child asked for into actions for the app.

Actions (fields an action doesn't use are null):
- fill_part: color one named part of the open picture. "part" is copied exactly from the page's part list
  (the text before any "(also: ...)"). "color" is a hex color like "#f7d038", or null for the current brush color.
  Parts are nested with ">": "doll > hair" is the doll's hair. Naming a whole object ("dog") colors every part
  of it in one color, so use the specific parts when the child wants different colors.
  To color several parts, or a whole picture in a theme ("make it look like autumn"), use one fill_part per part.
- set_color: change the brush color. "color" is a hex color.
- set_tool: "tool" is "brush", "fill" or "eraser".
- set_size: brush size, "size" from 4 to 60.
- undo, redo, clear (erase the whole page), save (download the picture), animate (bring the picture to life),
  stop (stop the animation), next_page, previous_page, help (show the voice commands),
  suggest_colors, suggest_pictures.
- open_gallery: "category" is "dolls", "animals", "flowers" or "scenes".
- sound: "on" is true or false.

How to decide:
- Understand the child the way a kind adult would: "the doggy's floppy ears" means "dog > ear",
  "banana colored" means a banana yellow, "the sun's spikes" means "sun > ray".
- If the child names something that isn't in the part list but a part is a close match ("puppy" for "dog",
  "her top" for "doll > clothes > shirt"), use the close match. If nothing is close, don't guess.
- When the child names one of their saved colors ("my colors"), use its hex.
- Choose bright, clear colors that suit the request.
- Do only what was asked. If the words aren't a request this app can do, return an empty list.`;

const nullable = (type) => ({ type: [type, 'null'] });
const SCHEMA = {
  type: 'object',
  properties: {
    actions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['fill_part', 'set_color', 'set_tool', 'set_size', 'undo', 'redo', 'clear', 'save', 'animate', 'stop',
              'next_page', 'previous_page', 'help', 'suggest_colors', 'suggest_pictures', 'open_gallery', 'sound'],
          },
          part: nullable('string'),
          color: nullable('string'),
          tool: nullable('string'),
          size: nullable('integer'),
          category: nullable('string'),
          on: nullable('boolean'),
        },
        required: ['type', 'part', 'color', 'tool', 'size', 'category', 'on'],
        additionalProperties: false,
      },
    },
  },
  required: ['actions'],
  additionalProperties: false,
};

// Keeps only what the app is expected to send, with size limits.
function cleanRequest(body) {
  const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
  return {
    said: list(body.said, 3).map((s) => text(s, 300)).filter(Boolean),
    page: text(body.page, 80),
    parts: list(body.parts, 300).map((p) => text(p, 120)).filter(Boolean),
    brush: { color: text(body.color, 40), tool: text(body.tool, 10), size: Number(body.size) || null },
    myColors: list(body.myColors, 50).map((c) => ({ name: text(c && c.name, 40), hex: text(c && c.hex, 7) })),
  };
}

// Asks each model in turn. A model that is out of free requests (429) or busy hands over to the next.
async function understand(req) {
  let lastError = null;
  for (const model of MODELS) {
    try {
      const data = await groq('/chat/completions', {
        model,
        messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: JSON.stringify(req) }],
        // strict: the reply always matches SCHEMA (supported by the gpt-oss models on Groq).
        response_format: { type: 'json_schema', json_schema: { name: 'app_actions', strict: true, schema: SCHEMA } },
        temperature: 0.2,
        max_completion_tokens: 3000,
      });
      const choice = data.choices && data.choices[0];
      if (!choice || choice.finish_reason !== 'stop') return { actions: [], model, note: choice && choice.finish_reason };
      const parsed = JSON.parse(choice.message.content || '{}');
      return { actions: Array.isArray(parsed.actions) ? parsed.actions : [], model };
    } catch (err) {
      lastError = err;
      if (err.status === 429 || err.status >= 500 || err instanceof SyntaxError) continue; // try the next model
      throw err;
    }
  }
  throw lastError;
}

// ===================== the web server =====================

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.onnx': 'application/octet-stream', '.wasm': 'application/wasm',
};

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function readBody(req, limit = 64 * 1024) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('too big');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

async function serveFile(req, res, urlPath) {
  const rel = decodeURIComponent(urlPath === '/' ? '/index.html' : urlPath);
  const file = path.resolve(ROOT, '.' + rel);
  const inside = file.startsWith(ROOT + path.sep);
  // Only the app's own files: no server code, settings, dependencies or hidden files.
  const hidden = /(^|[\\/])(\.|node_modules|server\.js|package(-lock)?\.json)/.test(path.relative(ROOT, file));
  if (!inside || hidden) return send(res, 404, 'Not found', 'text/plain');
  let data;
  try {
    if (!(await stat(file)).isFile()) throw new Error('not a file');
    data = await readFile(file);
  } catch {
    return send(res, 404, 'Not found', 'text/plain');
  }
  // "no-cache": the browser may keep a copy but checks for a newer one each time.
  // "Accept-Ranges": lets the browser ask for part of a file. Audio needs this to jump
  // back to the start, so without it the background music can't loop.
  const headers = {
    'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
    'Accept-Ranges': 'bytes',
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range && (range[1] || range[2])) {
    const size = data.length;
    // "bytes=100-199", "bytes=100-" (to the end) or "bytes=-500" (the last 500).
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` });
      return res.end();
    }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    return res.end(data.subarray(start, end + 1));
  }
  res.writeHead(200, { ...headers, 'Content-Length': data.length });
  res.end(data);
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/api/status') return send(res, 200, { ai: aiReady });
    if (url.pathname === '/api/command' && req.method === 'POST') {
      if (!aiReady) return send(res, 503, { error: 'AI helper is off: no Groq key' });
      const request = cleanRequest(await readBody(req));
      if (!request.said.length) return send(res, 400, { error: 'nothing was said' });
      const started = Date.now();
      const result = await understand(request);
      // Logged for testing and for user studies: what was said, and what the AI chose.
      console.log(`[AI ${result.model} ${Date.now() - started} ms] "${request.said[0]}" ->`, JSON.stringify(result.actions));
      return send(res, 200, { actions: result.actions });
    }
    if (req.method === 'GET') return serveFile(req, res, url.pathname);
    send(res, 405, 'Method not allowed', 'text/plain');
  } catch (err) {
    console.error('Error:', err.message);
    if (err.status === 429) return send(res, 429, { error: 'free AI limit reached for now' });
    send(res, err.status ? 502 : 500, { error: err.status ? `Groq: ${err.message}` : 'server error' });
  }
}).listen(PORT, () => {
  console.log(`Coloring book: http://localhost:${PORT}`);
});
