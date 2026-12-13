// voice.js: hears one command with the Web Speech API (speech to text).
// Chrome and Edge support it. Chrome sends this audio to Google to turn it into text,
// which is why we only start it after the wake word.

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
export const speechSupported = Boolean(Recognition);

// Resolves with { alternatives: [...] } or { error: 'no-speech' | 'not-allowed' | ... }.
export function listenOnce({ onInterim, timeoutMs = 7000, lang = 'en-US' } = {}) {
  return new Promise((resolve) => {
    if (!Recognition) {
      resolve({ error: 'not-supported' });
      return;
    }
    const rec = new Recognition();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 3; // try the 2nd/3rd guess if the 1st isn't a command

    let done = false;
    const finish = (result) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { rec.abort(); } catch { /* already stopped */ }
      resolve(result);
    };
    const timer = setTimeout(() => finish({ error: 'timeout' }), timeoutMs);

    rec.onresult = (ev) => {
      const result = ev.results[ev.results.length - 1];
      if (result.isFinal) finish({ alternatives: Array.from(result, (a) => a.transcript.trim()) });
      else if (onInterim) onInterim(result[0].transcript);
    };
    rec.onerror = (ev) => finish({ error: ev.error });
    rec.onend = () => finish({ error: 'no-speech' });
    rec.start();
  });
}

// A short beep so the user knows the app is listening.
let beepCtx = null;
export function beep(freq = 880, ms = 120) {
  try {
    beepCtx = beepCtx || new AudioContext();
    const osc = beepCtx.createOscillator();
    const gain = beepCtx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, beepCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, beepCtx.currentTime + ms / 1000);
    osc.connect(gain).connect(beepCtx.destination);
    osc.start();
    osc.stop(beepCtx.currentTime + ms / 1000);
  } catch { /* sound is optional */ }
}
