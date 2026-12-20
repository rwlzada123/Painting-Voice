// onboarding.js: a short tour with dialog boxes for new painters.
// Each step can point at a part of the screen (it gets a dashed red outline)
// and puts the box next to it. The box markup lives in index.html (#tour).

let endCurrent = null; // lets a new tour end an old one that is still open

// The spoken version of each step. Step 1 plays audios/inst1.m4a, step 2 plays audios/inst2.m4a, and so on.
const AUDIO_FOLDER = 'audios';
const AUDIO_EXT = 'm4a';

function buildSteps(name, wake) {
  return [
    { place: 'center', title: `Hi ${name}!`, text: 'Welcome to your Coloring Book. Let\'s take a quick tour.' },
     { target: '.voicebar', place: 'top', title: 'Paint with your voice',
      text: `This is Jarvis! He's your friend! Say "${wake}" to wake him up then ask him to do anything for you. tap on or say "what can I say" to see all the sentences Jarvis understands` },
    { target: '#open-gallery', place: 'bottom', title: 'Pick a picture',
      text: 'Press Pages to choose something to color: dolls, animals, flowers or scenes' },
    { target: '#picture-ideas', place: 'bottom', title: 'Not sure what to color?',
      text: 'When you\'re unsure what to color press Picture ideas or ask Jarvis to suggest a picture for you.' },
    { target: '.tools', place: 'right', title: 'Your tools',
      text: 'Brush paints, Eraser rubs out, and Fill colors a whole shape. Use the slider to make the brush bigger or smaller. Made a mistake? Press or say Undo.' },
    { target: '.colors', place: 'left', title: 'Your colors',
      text: 'Tap a color to paint with it. Custom Color lets you pick any color you like. Colors you name and save show up under My colors.' },
    { target: '#animate', place: 'bottom', title: 'Make it move',
      text: 'When your picture is ready, you can watch it move by saying or pressing "Bring it to life"!' },
    { target: '#settings-open', place: 'bottom', title: 'Make the letters easy to read',
      text: 'Press Settings to pick a different font, bigger letters, or roomier spacing and Jarvis will remember it for you.' },
    { place: 'center', title: 'Ready to paint!', last: 'Done',
      text: 'Your pictures save by themselves, so they will be here next time. Press What can I say? any time to see all the voice commands, or say "Show tutorial" to see this tour again.' },
  ];
}

export function startTour({ name = 'friend', wakePhrase = 'Hey Jarvis', onSpeak = () => {}, onDone = () => {} } = {}) {
  if (endCurrent) endCurrent();

  const box = document.getElementById('tour');
  const steps = buildSteps(name, wakePhrase);
  const q = (sel) => box.querySelector(sel);
  const back = q('#tour-back');
  const next = q('#tour-next');
  const skip = q('#tour-skip');
  let i = 0;
  let spot = null;
  let finished = false;

  // ----- the spoken steps -----
  const hear = q('#tour-hear');
  const voiceBtn = q('#tour-voice');
  let voiceOn = localStorage.getItem('tour-voice') !== 'off'; // the child can turn the voice off
  let player = null;
  let speaking = false;

  function setSpeaking(on) {
    if (speaking !== on) { speaking = on; onSpeak(on); } // lets the app quiet the music while the voice talks
  }

  function stopVoice() {
    if (player) { player.pause(); player = null; }
    setSpeaking(false);
  }

  // Plays the clip for the current step. force = true plays it even if the voice is switched off.
  function playVoice(force = false) {
    stopVoice();
    if (!voiceOn && !force) return;
    const clip = new Audio(`${AUDIO_FOLDER}/inst${i + 1}.${AUDIO_EXT}`);
    player = clip;
    const done = () => { if (player === clip) { player = null; setSpeaking(false); } };
    clip.onplaying = () => { if (player === clip) setSpeaking(true); };
    clip.onended = done;
    clip.onerror = done; // a missing clip: this step is just silent
    clip.play().catch(done); // a blocked start: the "Hear it again" button still works
  }

  function showVoiceButton() {
    voiceBtn.textContent = voiceOn ? 'Voice: on' : 'Voice: off';
    voiceBtn.setAttribute('aria-pressed', String(voiceOn));
  }

  function finish() {
    if (finished) return;
    finished = true;
    endCurrent = null;
    spot?.classList.remove('tour-spot');
    stopVoice();
    if (box.open) box.close();
    onDone();
  }

  // Puts the box next to the highlighted part, kept inside the window.
  function position(where, target) {
    box.style.left = '0px';
    box.style.top = '0px';
    const w = box.offsetWidth, h = box.offsetHeight;
    const vw = window.innerWidth, vh = window.innerHeight, gap = 18;
    if (window.innerWidth < 980 && (where === 'left' || where === 'right')) where = 'bottom';
    let x = (vw - w) / 2, y = (vh - h) / 2;
    if (target && where !== 'center') {
      const r = target.getBoundingClientRect();
      if (where === 'right') { x = r.right + gap; y = r.top + 40; }
      else if (where === 'left') { x = r.left - w - gap; y = r.top + 40; }
      else if (where === 'top') { x = r.left + (r.width - w) / 2; y = r.top - h - gap; }
      else if (where === 'bottom') { x = r.left; y = r.bottom + gap; }
    }
    box.style.left = `${Math.max(10, Math.min(x, vw - w - 10))}px`;
    box.style.top = `${Math.max(10, Math.min(y, vh - h - 10))}px`;
  }

  function show() {
    const s = steps[i];
    spot?.classList.remove('tour-spot');
    spot = s.target ? document.querySelector(s.target) : null;
    if (spot) {
      spot.classList.add('tour-spot');
      spot.scrollIntoView({ block: 'nearest' });
    }
    q('#tour-title').textContent = s.title;
    q('#tour-text').textContent = s.text;
    q('#tour-dots').replaceChildren(...steps.map((_, n) => {
      const d = document.createElement('i');
      if (n === i) d.className = 'on';
      return d;
    }));
    const isLast = i === steps.length - 1;
    // hidden buttons keep their space, so Next, Back and Skip never change places
    back.style.visibility = i === 0 ? 'hidden' : 'visible';
    skip.style.visibility = isLast ? 'hidden' : 'visible';
    next.textContent = isLast ? (s.last || 'Done') : 'Next';
    if (!box.open) box.show(); // not showModal: the page stays visible behind the box
    position(s.place, spot);
    next.focus();
    playVoice();
  }

  next.onclick = () => { if (i === steps.length - 1) finish(); else { i += 1; show(); } };
  back.onclick = () => { if (i > 0) { i -= 1; show(); } };
  skip.onclick = finish;
  q('#tour-x').onclick = finish;
  hear.onclick = () => playVoice(true);
  voiceBtn.onclick = () => {
    voiceOn = !voiceOn;
    localStorage.setItem('tour-voice', voiceOn ? 'on' : 'off');
    showVoiceButton();
    if (voiceOn) playVoice(); else stopVoice();
  };
  showVoiceButton();
  // Pressing Escape also ends the tour. (The check stops the "close" of an old tour from ending a new one
  // that was started straight after it, for example by pressing Show tutorial during a tour.)
  box.onclose = () => { if (!box.open) finish(); };

  endCurrent = finish;
  show();
}