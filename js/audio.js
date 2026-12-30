// Tiny synthesized sound effects (no audio files needed)
let ac = null, master = null;
export const Sfx = {
  muted: false,
  init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
    } catch (e) { ac = null; }
  },
  _tone(freq, dur, type = 'sine', vol = 0.3, slideTo = null, delay = 0) {
    if (!ac || this.muted) return;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  },
  _noise(dur, vol = 0.3, freq = 1200, q = 1) {
    if (!ac || this.muted) return;
    const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ac.createBufferSource(); s.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master); s.start();
  },
  hit(q) { this._noise(0.12, 0.6, 900, 0.8); this._tone(180, 0.18, 'triangle', 0.5, 60); if (q >= 2) this._tone(880, 0.25, 'sine', 0.2, 1760, 0.03); },
  whiff() { this._noise(0.2, 0.25, 2500, 0.5); },
  boing() { this._tone(220, 0.35, 'sine', 0.35, 660); },
  bounce() { this._noise(0.08, 0.25, 500, 1); this._tone(140, 0.1, 'sine', 0.2, 90); },
  coin() { this._tone(1320, 0.08, 'square', 0.08); this._tone(1760, 0.12, 'square', 0.08, null, 0.06); },
  flap() { this._noise(0.12, 0.25, 1800, 2); this._tone(500, 0.12, 'triangle', 0.15, 900); },
  kick() { this._noise(0.1, 0.5, 400, 1); this._tone(120, 0.2, 'square', 0.2, 50); },
  rocket() { this._noise(0.6, 0.3, 300, 0.4); },
  slow() { this._noise(0.25, 0.4, 300, 0.6); },
  pop() { this._tone(600, 0.06, 'square', 0.15, 200); },
  win() { [523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.25, 'triangle', 0.2, null, i * 0.1)); },
  click() { this._tone(700, 0.05, 'triangle', 0.15); },
  count() { this._tone(660, 0.12, 'square', 0.12); },
  go() { this._tone(990, 0.3, 'square', 0.15); },
};
