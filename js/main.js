// main.js: connects the screen, the painter, the pages and the voice.
import { pages, CATEGORIES, buildPage } from './pages/catalog.js';
import { Painter, savePNG } from './painter.js';
import { parseCommand } from './commands.js';
import { listenOnce, speechSupported, beep } from './voice.js';
import { WakeWordListener } from './wakeword.js';
import { bringToLife } from './animate.js'; 
import { PALETTE, nameOf, suggest, shade, addCustomColor, getCustomColors } from './colors.js';

const $ = (sel) => document.querySelector(sel);
const stage = $('#stage');

const state = {
  pageId: null,
  open: new Map(), // pages opened this session: id -> { svg, history }
  suggestions: [],
  stopAnim: null,
  galleryCat: 'Dolls',
};

const painter = new Painter(stage, { onChange: refreshButtons });

// ===================== pages =====================

function openPage(id) {
  stopAnimation();
  let entry = state.open.get(id);
  if (!entry) {
    const holder = document.createElement('div');
    holder.innerHTML = buildPage(id);
    entry = { svg: holder.firstElementChild, history: { undo: [], redo: [] } };
    state.open.set(id, entry);
  }
  stage.replaceChildren(entry.svg);
  painter.attach(entry.svg, entry.history);
  state.pageId = id;
  const info = pages.find((p) => p.id === id);
  $('#page-name').textContent = info.title;
  localStorage.setItem('last-page', id);
}

function stepPage(step) {
  const i = pages.findIndex((p) => p.id === state.pageId);
  const next = pages[(i + step + pages.length) % pages.length];
  openPage(next.id);
  return `opened "${next.title}"`;
}

// ===================== gallery =====================

const gallery = $('#gallery');

function showGallery(cat = state.galleryCat) {
  state.galleryCat = cat;
  $('#tabs').replaceChildren(...CATEGORIES.map((c) => {
    const b = document.createElement('button');
    b.className = 'btn tab';
    b.role = 'tab';
    b.textContent = c;
    b.setAttribute('aria-selected', String(c === cat));
    b.onclick = () => showGallery(c);
    return b;
  }));
  $('#grid').replaceChildren(...pages.filter((p) => p.cat === cat).map((p) => {
    const card = document.createElement('button');
    card.className = 'card';
    const img = document.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    // Pages you've painted show your colors; others show the blank page.
    const painted = state.open.get(p.id);
    const markup = painted ? new XMLSerializer().serializeToString(painted.svg) : buildPage(p.id);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
    const label = document.createElement('span');
    label.textContent = p.title;
    card.append(img, label);
    if (p.id === state.pageId) card.classList.add('this-page');
    card.onclick = () => { gallery.close(); openPage(p.id); };
    return card;
  }));
  if (!gallery.open) gallery.showModal();
}

document.querySelectorAll('dialog [data-close]').forEach((b) => { b.onclick = () => b.closest('dialog').close(); });
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

// ===================== tools, size, colors =====================

function setTool(tool) {
  painter.tool = tool;
  document.querySelectorAll('.tool').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === tool)));
  stage.dataset.tool = tool;
  return { brush: 'brush', eraser: 'eraser', fill: 'fill' }[tool] + ' on';
}

function setSize(value) {
  const v = Math.max(4, Math.min(60, Math.round(value)));
  painter.size = v;
  $('#size').value = v;
  $('#size-out').textContent = v;
  const dot = $('#size-dot');
  dot.style.width = dot.style.height = `${v * 0.8}px`;
  return `brush size ${v}`;
}

function setColor(hex, name = nameOf(hex)) {
  painter.color = hex;
  $('#current-swatch').style.background = hex;
  $('#current-name').textContent = name;
  $('#custom-color').value = hex;
  $('#size-dot').style.background = hex;
  document.querySelectorAll('.palette .swatch').forEach((s) => s.setAttribute('aria-pressed', String(s.dataset.hex === hex)));
  if (painter.tool === 'eraser') setTool('brush'); // picking a color means you want to paint
  if ($('#suggestions').childElementCount) showSuggestions(); // keep ideas in step with the color
  return `color ${name}`;
}

function showSuggestions() {
  state.suggestions = suggest(painter.color);
  $('#suggestions').replaceChildren(...state.suggestions.map((s, i) => {
    const b = document.createElement('button');
    b.className = 'suggestion';
    b.innerHTML = `<span class="swatch" style="background:${s.hex}"></span><span>${i + 1}. ${s.label}</span>`;
    b.title = `Use ${nameOf(s.hex)}`;
    b.onclick = () => useSuggestion(i);
    return b;
  }));
  return `${state.suggestions.length} ideas shown. Say "use number 1" to pick one`;
}

function useSuggestion(i) {
  if (!state.suggestions.length) showSuggestions();
  const s = state.suggestions[i];
  if (!s) return `there is no number ${i + 1}`;
  const hex = s.hex;
  $('#suggestions').replaceChildren(); // the old ideas don't match the new color
  return setColor(hex);
}

$('#palette').replaceChildren(...PALETTE.map(([name, hex]) => {
  const b = document.createElement('button');
  b.className = 'swatch';
  b.style.background = hex;
  b.dataset.hex = hex;
  b.title = name;
  b.setAttribute('aria-label', name);
  b.onclick = () => setColor(hex, name);
  return b;
})); 
function renderMyColors() {
  $('#my-colors').replaceChildren(...getCustomColors().map(([name, hex]) => {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.style.background = hex;
    b.dataset.hex = hex;
    b.title = name;
    b.setAttribute('aria-label', name);
    b.onclick = () => setColor(hex, name);
        b.oncontextmenu = (e) => {
      e.preventDefault(); // right-click a saved swatch to delete it
      removeCustomColor(name);
      renderMyColors();
      setColor(painter.color);
    };
    return b;
  }));
}

document.querySelectorAll('.tool').forEach((b) => { b.onclick = () => setTool(b.dataset.tool); });
$('#size').oninput = (e) => setSize(+e.target.value);
$('#custom-color').oninput = (e) => setColor(e.target.value);
$('#suggest').onclick = showSuggestions;
$('#undo').onclick = () => painter.undo();
$('#redo').onclick = () => painter.redo();
$('#clear').onclick = () => painter.clearAll();
$('#open-gallery').onclick = () => showGallery();
$('#save').onclick = savePicture;
$('#animate').onclick = () => (state.stopAnim ? stopAnimation() : animate());
$('#help').onclick = () => $('#help-sheet').showModal();

function refreshButtons() {
  $('#undo').disabled = !painter.canUndo;
  $('#redo').disabled = !painter.canRedo;
}

function savePicture() {
  const info = pages.find((p) => p.id === state.pageId);
  savePNG(stage.querySelector('svg'), `${info.id}.png`);
  return 'picture saved to your Downloads';
}

// ===================== bring it to life =====================

function animate() {
  stopAnimation();
  const svg = stage.querySelector('svg');
  painter.enabled = false;
  stage.classList.add('alive');
  $('#animate').textContent = 'Stop';
  state.stopAnim = bringToLife(svg, { onDone: endAnimation });
  return 'bringing it to life';
}

function stopAnimation() {
  if (state.stopAnim) state.stopAnim(); // calls endAnimation
}

function endAnimation() {
  state.stopAnim = null;
  painter.enabled = true;
  stage.classList.remove('alive');
  $('#animate').textContent = 'Bring it to life';
}

// ===================== brush ring that follows the pointer =====================

const ring = $('#ring');
stage.addEventListener('pointermove', (e) => {
  const svg = stage.querySelector('svg');
  if (!svg || painter.tool === 'fill' || !painter.enabled) { ring.hidden = true; return; }
  const scale = svg.getBoundingClientRect().width / 800;
  const d = painter.size * scale;
  ring.hidden = false;
  ring.style.width = ring.style.height = `${d}px`;
  ring.style.transform = `translate(${e.clientX - d / 2}px, ${e.clientY - d / 2}px)`;
});
stage.addEventListener('pointerleave', () => { ring.hidden = true; });

// ===================== keyboard =====================

document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, dialog')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? painter.redo() : painter.undo(); }
  else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); painter.redo(); }
  else if (e.ctrlKey || e.metaKey || e.altKey) return;
  else if (k === 'b') setTool('brush');
  else if (k === 'e') setTool('eraser');
  else if (k === 'f') setTool('fill');
  else if (k === '-') setSize(painter.size - 4);
  else if (k === '+') setSize(painter.size + 4);
});

// ===================== voice =====================

const light = $('#voice-light');
const statusText = $('#voice-status');
let wake = null;
let listening = false;

function setVoice(stateName, text) {
  light.dataset.state = stateName;
  statusText.textContent = text;
}
const idleState = () => (wake && wake.running ? 'ready' : 'off');
const WAKE_HINT = 'Say "Hey Jarvis", wait for the beep, then a command.';

$('#voice-toggle').onclick = async () => {
  const btn = $('#voice-toggle');
  if (wake && wake.running) {
    wake.stop();
    btn.textContent = 'Turn on voice';
    setVoice('off', 'Voice is off.');
    return;
  }
  if (!speechSupported) {
    setVoice('error', 'This browser can\'t turn speech into text. Please use Chrome or Edge.');
    return;
  }
  if (!window.ort) {
    setVoice('error', 'The wake word engine didn\'t load (no internet?). "Speak a command" still works.');
    return;
  }
  window.ort.env.wasm.numThreads = 1; // multi-threading needs special server headers we don't have
  btn.disabled = true;
  setVoice('busy', 'Loading the wake word models...');
  try {
    wake = wake || new WakeWordListener({ ort: window.ort, onWake: handleWake });
    await wake.start();
    btn.textContent = 'Turn off voice';
    setVoice('ready', WAKE_HINT);
  } catch (err) {
    console.error(err);
    setVoice('error', micProblem(err));
  } finally {
    btn.disabled = false;
  }
};

$('#speak').onclick = () => listenForCommand();

// Called by the wake word listener. listenForCommand pauses and resumes it.
function handleWake() {
  listenForCommand();
}

async function listenForCommand() {
  if (listening) return;
  if (!speechSupported) {
    setVoice('error', 'This browser can\'t turn speech into text. Please use Chrome or Edge.');
    return;
  }
  listening = true;
  wake?.pause();
  beep();
  setVoice('listening', 'Listening...');
  const heard = await listenOnce({ onInterim: (t) => setVoice('listening', `Listening... "${t}"`) });
  listening = false;
  if (wake?.running) wake.resume(); // start listening for "Hey Jarvis" again

  if (heard.error) {
    setVoice(heard.error === 'not-allowed' ? 'error' : idleState(), speechProblem(heard.error));
    return;
  }
  for (const sentence of heard.alternatives) {
    const actions = parseCommand(sentence);
    if (actions.length) {
      const done = actions.map(run).filter(Boolean).join(', ');
      beep(1320, 80);
      setVoice(idleState(), `Heard "${sentence}": ${done}.`);
      return;
    }
  }
  setVoice(idleState(), `Heard "${heard.alternatives[0]}", but that isn't a command I know. Try "What can I say?"`);
}

// Runs one action and returns a few words describing what happened.
function run(a) {
  switch (a.type) {
    case 'color': return setColor(a.hex, a.name); 
    case 'saveColor':
      addCustomColor(a.name, painter.color);
      renderMyColors();
      setColor(painter.color, a.name);
      return `saved this color as "${a.name}"`; 
    case 'forgetColor':
      removeCustomColor(a.name);
      renderMyColors();
      setColor(painter.color); // refreshes the displayed name
      return `forgot the color "${a.name}"`;
    case 'badName': return 'I didn\'t catch a name. Try "save this color as sunset"';
    case 'shade': return setColor(shade(painter.color, a.amount));
    case 'size': return setSize(a.value);
    case 'sizeBy': return setSize(painter.size + a.step);
    case 'tool': return setTool(a.tool);
    case 'suggest': return showSuggestions();
    case 'useSuggestion': return useSuggestion(a.index);
    case 'undo': return painter.undo() ? 'undone' : 'nothing to undo';
    case 'redo': return painter.redo() ? 'redone' : 'nothing to redo';
    case 'clear': return painter.clearAll() ? 'page cleared (say "undo" to get it back)' : 'the page is already clear';
    case 'save': return savePicture();
    case 'animate': return animate();
    case 'stop': stopAnimation(); return 'stopped';
    case 'page': return stepPage(a.step);
    case 'gallery': {
      const cat = a.cat ? CATEGORIES.find((c) => c.toLowerCase() === a.cat) : state.galleryCat;
      showGallery(cat);
      return `showing ${cat.toLowerCase()}`;
    }
    case 'help': $('#help-sheet').showModal(); return 'here are the commands';
    default: return '';
  }
}

function micProblem(err) {
  if (err && err.name === 'NotAllowedError') return 'Microphone is blocked. Click the icon left of the address bar and allow the microphone.';
  if (err && err.name === 'NotFoundError') return 'No microphone was found.';
  return 'Voice could not start. Open the browser console (F12) to see why.';
}

function speechProblem(code) {
  return {
    'not-allowed': 'Microphone is blocked. Click the icon left of the address bar and allow the microphone.',
    'no-speech': 'I didn\'t hear anything. Try again.',
    timeout: 'I didn\'t catch that. Try again.',
    network: 'Speech to text needs an internet connection.',
    'audio-capture': 'No microphone was found.',
    aborted: 'Stopped listening.',
  }[code] || `Speech problem: ${code}`; 
}

// ===================== start =====================

setSize(18);
setColor('#e23b3b', 'red');
setTool('brush');
const saved = localStorage.getItem('last-page');
openPage(pages.some((p) => p.id === saved) ? saved : pages[0].id);
