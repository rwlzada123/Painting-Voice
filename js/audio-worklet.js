// audio-worklet.js: runs on the browser's audio thread.
// Collects microphone samples into chunks of 1280 (80 ms at 16 kHz)
// and sends each chunk to the page.
class Chunker extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Float32Array(1280);
    this.filled = 0;
  }

  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (channel) {
      for (let i = 0; i < channel.length; i++) {
        this.buffer[this.filled++] = channel[i];
        if (this.filled === 1280) {
          this.port.postMessage(this.buffer);
          this.buffer = new Float32Array(1280);
          this.filled = 0;
        }
      }
    }
    return true; // keep running
  }
}

registerProcessor('chunker', Chunker);
