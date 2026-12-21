// music.js: quiet background music that loops for as long as sound is on.
// The file is audio/bg_music.mp3 (the audio folder sits next to index.html).
// If the file is missing, the app simply stays quiet.

const SRC = 'audios/bg_music.mp3';

// How loud the music is, from 0 (silent) to 1 (full volume). Make it smaller for quieter music.
const VOLUME = 0.13;

let audio = null;
let ctx = null;
let gain = null;
let muted = false;
let unlocked = false; // true after the first click or key press (browsers don't allow sound before that)
let factor = 1;       // 1 = normal. Lower = quieter, so something else can be heard

const level = () => VOLUME * factor;

function setup() {
  if (audio) return;
  audio = new Audio(SRC);
  audio.loop = true;
  audio.preload = 'auto';
  // Backup for loop: some servers don't let the browser jump back to the start,
  // and then the song just ends. Load it again from the beginning instead.
  audio.addEventListener('ended', () => { audio.load(); play(); });
  // The volume goes through Web Audio, because iPads and iPhones ignore audio.volume.
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) {
    try {
      ctx = new AC();
      gain = ctx.createGain();
      gain.gain.value = level();
      ctx.createMediaElementSource(audio).connect(gain);
      gain.connect(ctx.destination);
    } catch {
      ctx = null;
      gain = null;
    }
  }
  if (!gain) audio.volume = Math.min(1, level());
}

function applyLevel() {
  if (!audio) return;
  if (gain) gain.gain.setTargetAtTime(level(), ctx.currentTime, 0.15); // a smooth fade
  else audio.volume = Math.min(1, level());
}

function play() {
  if (muted || !unlocked) return;
  setup();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  audio.play().catch(() => {}); // missing file or a blocked start: stay quiet
}

// Sound on or off. The same switch controls the sound effects.
export function setMusicMuted(value) {
  muted = !!value;
  if (muted) { if (audio) audio.pause(); } else play();
}

// Makes the music quieter (0.25 = a quarter as loud) while something else must be heard,
// like the child's voice. Use 1 to go back to normal.
export function setMusicDuck(value) {
  factor = value;
  applyLevel();
}

// Call once at the start. Browsers only allow sound after a click or key press,
// so the music begins on the first one.
export function armMusic() {
  const begin = () => { unlocked = true; play(); };
  ['pointerdown', 'keydown', 'touchstart'].forEach((type) => {
    document.addEventListener(type, begin, { once: true, capture: true });
  });
  // No music while the tab is in the background.
  document.addEventListener('visibilitychange', () => {
    if (!audio) return;
    if (document.hidden) audio.pause(); else play();
  });
}