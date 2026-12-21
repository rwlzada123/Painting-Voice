// main.js: connects the screen, the painter, the pages, the voice and the painters (accounts).
import { pages, CATEGORIES, buildPage } from './pages/catalog.js';
import { Painter, savePNG } from './painter.js';
import { parseCommand, wantsAI } from './commands.js';
import { readParts, describeParts, partByLabel } from './parts.js';
import { aiAvailable, askAI, toActions } from './ai.js';
import { listenOnce, speechSupported, beep } from './voice.js';
import { WakeWordListener } from './wakeword.js';
import { bringToLife } from './animate.js';
import { PALETTE, nameOf, suggest, shade, addCustomColor, removeCustomColor, getCustomColors, reloadCustom } from './colors.js';
import { AVATARS, listProfiles, getActive, setActive, createProfile, deleteProfile, userGet, userSet } from './accounts.js';
import { startTour } from './onboarding.js';
import { setMuted, isMuted } from './sounds.js';
import { armMusic, setMusicMuted, setMusicDuck } from './music.js';
import { pickThree, countsFromArt } from './recommend.js';

const $ = (sel) => document.querySelector(sel);
const stage = $('#stage');

// The phrase shown to the child in messages and in the tour.
// (Changing the real wake word needs a new model; see wakeword.js.)
const WAKE_PHRASE = 'Hey Jarvis';

const state = {
  pageId: null,
  open: new Map(), // pages opened this session: id -> { svg, history }
  counts: {}, // how many paintings were started in each kind (Dolls, Animals, ...)
  picks: [], // the 3 pictures being suggested
  art: {}, // saved paint for the current painter: pageId -> one string per paint layer
  suggestions: [],
  stopAnim: null,
  galleryCat: 'Dolls',
  attaching: false,
  wakePaused: false,
  tourWakePaused: false,
};

const painter = new Painter(stage, { onChange: onPaintChange });

// ===================== saving each painter's pictures =====================

let saveTimer = null;

function onPaintChange() {
  refreshButtons();
  if (!state.attaching) scheduleSave();
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveArt, 700);
}

// Saves right now if a save is waiting (used before switching pages or painters).
function flushSave() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveArt();
  }
}

function saveArt() {
  saveTimer = null;
  const entry = state.open.get(state.pageId);
  if (!entry || !getActive()) return;
  const layers = [...entry.svg.querySelectorAll('.paint')].map((p) => p.innerHTML);
  const hadPaint = !!state.art[state.pageId];
  if (layers.every((s) => !s)) delete state.art[state.pageId];
  else state.art[state.pageId] = layers;
  if (!hadPaint && state.art[state.pageId]) countPainting(state.pageId); // a new painting was started
  if (!userSet('art', state.art)) {
    setVoice('error', 'Your last changes could not be saved because the browser storage is full.');
  }
}

// Adds one to the count for this kind of picture (used for picture ideas).
function countPainting(id) {
  const info = pages.find((p) => p.id === id);
  if (!info) return;
  state.counts[info.cat] = (state.counts[info.cat] || 0) + 1;
  userSet('counts', state.counts);
}

// Puts saved paint back into a freshly built page.
function restoreArt(svg, layers) {
  if (!layers) return;
  const paints = svg.querySelectorAll('.paint');
  if (paints.length !== layers.length) return; // the page changed since it was saved
  paints.forEach((p, i) => { p.innerHTML = layers[i]; });
}

// ===================== pages =====================

function getEntry(id) {
  let entry = state.open.get(id);
  if (!entry) {
    const holder = document.createElement('div');
    holder.innerHTML = buildPage(id);
    const svg = holder.firstElementChild;
    restoreArt(svg, state.art[id]);
    entry = { svg, history: { undo: [], redo: [] } };
    state.open.set(id, entry);
  }
  return entry;
}

function openPage(id) {
  flushSave(); // keep the last strokes of the page we are leaving
  stopAnimation();
  const entry = getEntry(id);
  stage.replaceChildren(entry.svg);
  state.attaching = true;
  painter.attach(entry.svg, entry.history);
  state.attaching = false;
  state.pageId = id;
  const info = pages.find((p) => p.id === id);
  $('#page-name').textContent = info.title;
  userSet('last-page', id);
}

function stepPage(step) {
  const i = pages.findIndex((p) => p.id === state.pageId);
  const next = pages[(i + step + pages.length) % pages.length];
  openPage(next.id);
  return `opened "${next.title}"`;
}

// ===================== gallery =====================

const gallery = $('#gallery');

// A small picture of a page, showing the painter's colors if they have painted it.
function thumbnail(id) {
  const painted = state.art[id] ? getEntry(id) : state.open.get(id);
  const markup = painted ? new XMLSerializer().serializeToString(painted.svg) : buildPage(id);
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
}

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
    img.src = thumbnail(p.id);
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
// Clicking outside a box closes it, except boxes marked data-lock.
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => {
  if (e.target === d && !d.hasAttribute('data-lock')) d.close();
}));

// ===================== picture ideas =====================

const picksDialog = $('#picks');

// Suggests 3 pictures: 2 of the kind this painter likes and 1 of a different kind.
function showPicks() {
  const me = getActive();
  state.picks = pickThree({
    pages,
    categories: CATEGORIES,
    counts: state.counts,
    pref: me ? me.pref ?? null : null,
    painted: new Set(Object.keys(state.art)),
    currentId: state.pageId,
  });
  $('#picks-grid').replaceChildren(...state.picks.map(({ page, kind }, i) => {
    const card = document.createElement('button');
    card.className = 'card';
    const img = document.createElement('img');
    img.alt = '';
    img.src = thumbnail(page.id);
    const label = document.createElement('span');
    label.textContent = `${i + 1}. ${page.title}`;
    card.append(img, label);
    if (kind === 'new') {
      const tag = document.createElement('small');
      tag.className = 'tag';
      tag.textContent = 'Something new!';
      card.append(tag);
    }
    card.onclick = () => openPick(i);
    return card;
  }));
  if (!picksDialog.open) picksDialog.showModal();
  return `${state.picks.length} picture ideas. Say "use number 1" to open one`;
}

function openPick(i) {
  const pick = state.picks[i];
  if (!pick) return `there is no number ${i + 1}`;
  picksDialog.close();
  openPage(pick.page.id);
  return `opened "${pick.page.title}"`;
}

$('#picks-more').onclick = showPicks;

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

// The painter's own named colors. Right-click a swatch to delete it.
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
      e.preventDefault();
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
$('#picture-ideas').onclick = showPicks;
$('#save').onclick = savePicture;
$('#animate').onclick = () => (state.stopAnim ? stopAnimation() : animate());
$('#help').onclick = () => $('#help-sheet').showModal();
$('#replay-tour').onclick = () => runTour();

// ===================== sound on/off (remembered for each painter) =====================

// Sound effects and the background music share one on/off switch.
function applyMute(muted) {
  setMuted(muted);
  setMusicMuted(muted);
}

// The music gets quieter while the animation plays and much quieter while the app listens to the child.
const duckFor = { anim: false, voice: false, tour: false };
function updateMusicLevel() {
  setMusicDuck(duckFor.voice || duckFor.tour ? 0.25 : duckFor.anim ? 0.5 : 1);
}

function syncSoundButton() {
  const on = !isMuted();
  $('#sound-toggle').textContent = on ? 'Sound: on' : 'Sound: off';
  $('#sound-toggle').setAttribute('aria-pressed', String(on));
}

function setSound(on) {
  applyMute(!on);
  userSet('muted', !on);
  syncSoundButton();
  return `sound ${on ? 'on' : 'off'}`;
}

$('#sound-toggle').onclick = () => setSound(isMuted());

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
  duckFor.anim = true;
  updateMusicLevel();
  // The wake word listener sleeps while sounds play, so it can't mistake them for speech.
  if (!isMuted() && wake && wake.running && !listening) { wake.pause(); state.wakePaused = true; }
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
  duckFor.anim = false;
  updateMusicLevel();
  if (state.wakePaused) {
    state.wakePaused = false;
    if (wake && wake.running && !listening) wake.resume();
  }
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
  else if (k === '+' || k === '=') setSize(painter.size + 4);
});

// ===================== painters (accounts) =====================

const profilesDialog = $('#profiles');
let pickedAvatar = AVATARS[0];

function showProfiles() {
  $('#profiles-cancel').hidden = !getActive(); // a painter must be chosen first
  renderProfileList();
  renderAvatarPicker();
  $('#new-profile').reset();
  if (!profilesDialog.open) profilesDialog.showModal();
}

function renderProfileList() {
  const profiles = listProfiles();
  const active = getActive();
  const list = $('#profile-list');
  list.hidden = !profiles.length;
  $('#profiles-intro').textContent = profiles.length
    ? 'Tap your name to start painting.'
    : 'Welcome! Make your painter below to get started.';
  list.replaceChildren(...profiles.map((p) => {
    const row = document.createElement('div');
    row.className = 'profile';
    const pick = document.createElement('button');
    pick.className = 'btn pick';
    pick.setAttribute('aria-pressed', String(!!active && active.id === p.id));
    const face = document.createElement('span');
    face.className = 'avatar-big';
    face.textContent = p.avatar;
    const label = document.createElement('span');
    label.textContent = p.name;
    pick.append(face, label);
    pick.onclick = () => chooseProfile(p.id);
    const del = document.createElement('button');
    del.className = 'btn btn-quiet';
    del.textContent = 'Remove';
    del.setAttribute('aria-label', `Remove ${p.name}`);
    del.onclick = () => removeProfile(p);
    row.append(pick, del);
    return row;
  }));
}

function renderAvatarPicker() {
  $('#avatar-pick').replaceChildren(...AVATARS.map((a) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn avatar';
    b.textContent = a;
    b.setAttribute('aria-pressed', String(a === pickedAvatar));
    b.onclick = () => {
      pickedAvatar = a;
      document.querySelectorAll('#avatar-pick .avatar').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    };
    return b;
  }));
}

function removeProfile(p) {
  if (!confirm(`Remove ${p.name} and all of their paintings? This can't be undone.`)) return;
  if (getActive() && getActive().id === p.id) { // don't save into a painter who is going away
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  deleteProfile(p.id);
  $('#profiles-cancel').hidden = !getActive();
  renderProfileList();
}

function chooseProfile(id) {
  flushSave(); // save the painter we are leaving
  setActive(id);
  profilesDialog.close();
  loadProfile();
}

// Loads everything that belongs to the painter who is active now.
function loadProfile() {
  const me = getActive();
  if (!me) return;
  stopAnimation();
  reloadCustom();
  state.open.clear();
  state.art = userGet('art', {});
  state.counts = userGet('counts', null) || countsFromArt(state.art, pages);
  state.picks = [];
  state.suggestions = [];
  $('#suggestions').replaceChildren();
  $('#who-avatar').textContent = me.avatar;
  $('#who-name').textContent = me.name;
  applyLook(userGet('look', null) || DEFAULT_LOOK);
  renderMyColors();
  applyMute(userGet('muted', false));
  syncSoundButton();
  setSize(18);
  setColor('#e23b3b', 'red');
  setTool('brush');
  const last = userGet('last-page', null);
  openPage(pages.some((p) => p.id === last) ? last : pages[0].id);
  if (!userGet('toured', false)) setTimeout(runTour, 250); // new painters get the tour
}

function runTour() {
  const me = getActive();
  startTour({
    name: me ? me.name : 'friend',
    wakePhrase: WAKE_PHRASE,
    // While the tutorial voice talks: quiet the music, and let the wake word listener sleep
    // (the voice says "Hey Jarvis" in one step, which would wake it).
    onSpeak: (on) => {
      duckFor.tour = on;
      updateMusicLevel();
      if (on && wake && wake.running && !listening && !state.wakePaused && !state.tourWakePaused) {
        wake.pause();
        state.tourWakePaused = true;
      } else if (!on && state.tourWakePaused) {
        state.tourWakePaused = false;
        if (wake && wake.running && !listening && !state.wakePaused) wake.resume();
      }
    },
    onDone: () => userSet('toured', true),
  });
}

$('#new-profile').onsubmit = (e) => {
  e.preventDefault();
  const name = $('#new-name').value.trim();
  if (!name) return;
  flushSave();
  const pref = document.querySelector('#new-profile input[name="pref"]:checked')?.value || null;
  chooseProfile(createProfile(name, pickedAvatar, pref).id);
};
$('#who').onclick = showProfiles;
// Escape can't close the "Who's painting?" box until a painter is chosen.
profilesDialog.addEventListener('cancel', (e) => { if (!getActive()) e.preventDefault(); });

// ===================== reading settings (letters, size, spacing) =====================

const DEFAULT_LOOK = { font: 'hand', size: 'normal', space: 'normal' };
let look = { ...DEFAULT_LOOK };

function applyLook(next, save = true) {
  look = { ...DEFAULT_LOOK, ...next };
  const root = document.documentElement;
  root.dataset.font = look.font;
  root.dataset.size = look.size;
  root.dataset.space = look.space;
  document.querySelectorAll('#settings input').forEach((i) => { i.checked = look[i.name] === i.value; });
  if (save) {
    userSet('look', look);
    localStorage.setItem('cb:last-look', JSON.stringify(look)); // also used on the "Who's painting?" screen
  }
}

function lastLook() {
  try { return JSON.parse(localStorage.getItem('cb:last-look')) || DEFAULT_LOOK; } catch { return DEFAULT_LOOK; }
}

$('#settings-open').onclick = () => $('#settings').showModal();
$('#settings').addEventListener('change', (e) => {
  if (e.target.name) applyLook({ ...look, [e.target.name]: e.target.value });
});

// Keeps the page as large as fits, whatever size the top and bottom bars are.
function fitPaper() {
  const bars = $('.topbar').offsetHeight + $('.voicebar').offsetHeight;
  document.documentElement.style.setProperty('--chrome', `${bars + 74}px`);
}
const barWatcher = new ResizeObserver(fitPaper);
barWatcher.observe($('.topbar'));
barWatcher.observe($('.voicebar'));

// OpenDyslexic needs a font file in the "fonts" folder. Hide the choice if it isn't there.
const hideDyslexic = () => { $('#font-dyslexic').hidden = true; };
document.fonts.load('16px OpenDyslexic').then((faces) => { if (!faces.length) hideDyslexic(); }).catch(hideDyslexic);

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
const WAKE_HINT = `Say "${WAKE_PHRASE}", wait for the beep, then a command.`;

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
  duckFor.voice = true;
  updateMusicLevel();
  wake?.pause();
  beep();
  setVoice('listening', 'Listening...');
  const heard = await listenOnce({ onInterim: (t) => setVoice('listening', `Listening... "${t}"`) });
  listening = false;
  duckFor.voice = false;
  updateMusicLevel();
  if (wake?.running) wake.resume(); // start listening for the wake word again

  if (heard.error) {
    setVoice(heard.error === 'not-allowed' ? 'error' : idleState(), speechProblem(heard.error));
    return;
  }
  await handleHeard(heard.alternatives);
}

// Works out what was said and does it. The keyword rules go first (fast, offline).
// If they find nothing, or only guessed a color for "paint the dragon purple",
// the AI helper gets a try (only when the app was started with npm start; see ai.js).
async function handleHeard(alternatives) {
  const parts = readParts(painter.svg);
  let local = null;
  for (const sentence of alternatives) {
    const actions = parseCommand(sentence, { parts });
    if (actions.length) { local = { sentence, actions }; break; }
  }
  const finish = (sentence, actions) => {
    const done = runActions(actions);
    beep(1320, 80);
    setVoice(idleState(), `Heard "${sentence}": ${done}.`);
  };
  if (local && !wantsAI(local.sentence, local.actions)) return finish(local.sentence, local.actions);

  if (await aiAvailable()) {
    setVoice('busy', `Heard "${alternatives[0]}". Thinking...`);
    const reply = await askAI({
      said: alternatives,
      page: $('#page-name').textContent,
      parts: describeParts(parts),
      color: nameOf(painter.color),
      tool: painter.tool,
      size: painter.size,
      myColors: getCustomColors().map(([name, hex]) => ({ name, hex })),
    });
    const actions = reply.actions ? toActions(reply.actions, { resolvePart: (label) => partByLabel(label, parts), nameOf }) : [];
    if (actions.length) return finish(alternatives[0], actions);
    if (reply.error) console.warn('AI helper:', reply.error);
  }
  if (local) return finish(local.sentence, local.actions);
  setVoice(idleState(), `Heard "${alternatives[0]}", but that isn't a command I know. Try "What can I say?"`);
}

// Runs a command's actions. Fills are done together, so one "undo" takes them all back.
function runActions(actions) {
  const fills = actions.filter((a) => a.type === 'fillPart');
  const words = [];
  if (fills.length) words.push(fillParts(fills));
  for (const a of actions) if (a.type !== 'fillPart') words.push(run(a));
  return words.filter(Boolean).join(', ');
}

function fillParts(fills) {
  if (!painter.svg) return 'open a page first';
  const pairs = fills.flatMap((f) => f.regions.map((r) => [r, f.hex || painter.color]));
  painter.fillMany(pairs);
  if (fills.length > 3) return `colored ${fills.length} parts`;
  return fills.map((f) => `colored the ${f.part} ${f.colorName || nameOf(f.hex || painter.color)}`).join(', ');
}

// Runs one action and returns a few words describing what happened.
function run(a) {
  switch (a.type) {
    case 'color': return setColor(a.hex, a.name);
    case 'fillPart': return fillParts([a]);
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
    case 'sound': return setSound(a.on);
    case 'tutorial': runTour(); return 'starting the tutorial';
    case 'shade': return setColor(shade(painter.color, a.amount));
    case 'size': return setSize(a.value);
    case 'sizeBy': return setSize(painter.size + a.step);
    case 'tool': return setTool(a.tool);
    case 'suggest': return showSuggestions();
    case 'useSuggestion': return picksDialog.open ? openPick(a.index) : useSuggestion(a.index);
    case 'suggestPictures': return showPicks();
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

armMusic(); // the music starts on the first click
applyLook(lastLook(), false);
if (getActive()) loadProfile();
else showProfiles(); // first visit, or nobody picked yet