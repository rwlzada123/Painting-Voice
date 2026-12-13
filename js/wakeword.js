// wakeword.js: listens for "Hey Jarvis" in the browser with openWakeWord.
//
// openWakeWord (github.com/dscripka/openWakeWord) is a Python library. Its models are
// ONNX files, so we run them with onnxruntime-web and copy its audio pipeline here:
//   microphone, 16 kHz, in chunks of 1280 samples (80 ms)
//   -> melspectrogram.onnx : 1760 samples (480 earlier + 1280 new) -> 8 frames x 32 values
//   -> embedding_model.onnx: last 76 frames -> 96 numbers
//   -> hey_jarvis_v0.1.onnx: last 16 embeddings -> a score from 0 to 1
// Audio never leaves the computer in this step.

export const WAKE_MODELS = {
  mel: 'models/melspectrogram.onnx',
  embedding: 'models/embedding_model.onnx',
  wake: 'models/hey_jarvis_v0.1.onnx',
};

const CHUNK = 1280;
const CONTEXT = 480; // 160 * 3 extra samples the mel model needs on the left

// The models plus their memory. Works in the browser and in Node (for testing).
export class WakeWordModel {
  constructor(ort, urls = WAKE_MODELS) {
    this.ort = ort;
    this.urls = urls;
    this.ready = false;
  }

  async load() {
    if (this.ready) return;
    const opts = { executionProviders: ['wasm'] };
    [this.mel, this.emb, this.wake] = await Promise.all([
      this.ort.InferenceSession.create(this.urls.mel, opts),
      this.ort.InferenceSession.create(this.urls.embedding, opts),
      this.ort.InferenceSession.create(this.urls.wake, opts),
    ]);
    await this.reset();
    this.ready = true;
  }

  // Clears the memory, the same way openWakeWord starts:
  // mel buffer filled with ones, embeddings from 4 s of quiet random noise.
  async reset() {
    this.tail = new Float32Array(CONTEXT);
    this.frames = Array.from({ length: 76 }, () => new Float32Array(32).fill(1));
    const noise = new Float32Array(16000 * 4);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.floor(Math.random() * 2000) - 1000;
    const noiseFrames = await this.melspec(noise);
    const windows = [];
    for (let end = 76; end <= noiseFrames.length; end += 8) windows.push(noiseFrames.slice(end - 76, end));
    this.features = (await this.embed(windows)).slice(-16);
    this.chunks = 0;
  }

  // samples: Float32Array of 16-bit sized values (-32768..32767), NOT -1..1.
  async melspec(samples) {
    const input = new this.ort.Tensor('float32', samples, [1, samples.length]);
    const out = await this.mel.run({ [this.mel.inputNames[0]]: input });
    const data = out[this.mel.outputNames[0]].data;
    const frames = [];
    for (let i = 0; i < data.length; i += 32) {
      const f = new Float32Array(32);
      for (let j = 0; j < 32; j++) f[j] = data[i + j] / 10 + 2; // openWakeWord's transform
      frames.push(f);
    }
    return frames;
  }

  async embed(windows) {
    const x = new Float32Array(windows.length * 76 * 32);
    windows.forEach((w, n) => w.forEach((frame, i) => x.set(frame, (n * 76 + i) * 32)));
    const input = new this.ort.Tensor('float32', x, [windows.length, 76, 32, 1]);
    const out = await this.emb.run({ [this.emb.inputNames[0]]: input });
    const data = out[this.emb.outputNames[0]].data;
    return windows.map((_, n) => data.slice(n * 96, n * 96 + 96));
  }

  // Feed one 1280-sample chunk; returns the wake word score (0 to 1).
  async process(chunk) {
    const samples = new Float32Array(CONTEXT + CHUNK);
    samples.set(this.tail);
    samples.set(chunk, CONTEXT);
    this.tail = samples.slice(CHUNK);

    this.frames.push(...(await this.melspec(samples)));
    this.frames.splice(0, this.frames.length - 76);
    const [emb] = await this.embed([this.frames]);
    this.features.push(emb);
    this.features.splice(0, this.features.length - 16);

    const x = new Float32Array(16 * 96);
    this.features.forEach((f, i) => x.set(f, i * 96));
    const out = await this.wake.run({ [this.wake.inputNames[0]]: new this.ort.Tensor('float32', x, [1, 16, 96]) });
    const score = out[this.wake.outputNames[0]].data[0];
    this.chunks++;
    return this.chunks <= 5 ? 0 : score; // openWakeWord ignores the first 5 chunks
  }
}

// Connects the microphone to the model and calls onWake when the phrase is heard.
export class WakeWordListener {
  constructor({ ort, onWake, onScore, threshold = 0.5 }) {
    this.model = new WakeWordModel(ort);
    this.onWake = onWake;
    this.onScore = onScore || (() => {});
    this.threshold = threshold;
    this.running = false;
    this.paused = false;
    this.busy = 0;
    this.lastWake = 0;
  }

  async start() {
    await this.model.load();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    this.ctx = new AudioContext({ sampleRate: 16000 }); // the browser resamples the mic to 16 kHz
    await this.ctx.audioWorklet.addModule(new URL('./audio-worklet.js', import.meta.url));
    const source = this.ctx.createMediaStreamSource(this.stream);
    const chunker = new AudioWorkletNode(this.ctx, 'chunker');
    const silent = this.ctx.createGain();
    silent.gain.value = 0; // keep the graph running without playing the mic out loud
    source.connect(chunker).connect(silent).connect(this.ctx.destination);
    this.queue = Promise.resolve();
    chunker.port.onmessage = (ev) => this.receive(ev.data);
    this.running = true;
    this.paused = false;
  }

  receive(floats) {
    if (this.paused || this.busy > 3) return; // skip audio if the computer falls behind
    const chunk = new Float32Array(floats.length);
    for (let i = 0; i < floats.length; i++) chunk[i] = Math.max(-1, Math.min(1, floats[i])) * 32767;
    this.busy++;
    this.queue = this.queue
      .then(async () => {
        if (this.paused) return;
        const score = await this.model.process(chunk);
        this.onScore(score);
        const now = performance.now();
        if (score >= this.threshold && now - this.lastWake > 2000) {
          this.lastWake = now;
          this.onWake();
        }
      })
      .catch((err) => console.error('Wake word error:', err))
      .finally(() => this.busy--);
  }

  // Stop listening for the wake word while a command is being heard.
  pause() { this.paused = true; }

  async resume() {
    await this.queue;
    await this.model.reset(); // forget the last wake word so it doesn't fire twice
    this.paused = false;
  }

  stop() {
    this.running = false;
    this.paused = true;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close();
  }
}
