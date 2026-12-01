// Gilded Tide — synthesized sound, no audio files.
// One job: every boom, splash, coin and shanty note, made with WebAudio.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    shantyOn: false,
    shantyTimer: null,
    enabled: false,
  };

  function ensure() {
    if (!audio.ctx) {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        audio.ctx = new Ctx();
        audio.enabled = true;
      } catch {
        audio.enabled = false;
      }
    }
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.enabled;
  }

  // A short burst of filtered noise: the body of booms and splashes.
  function noiseBurst(duration, filterFreq, gainValue, type = 'lowpass') {
    if (!ensure() || audio.muted) return;
    const ctx = audio.ctx;
    const len = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  }

  function tone(freq, duration, gainValue, type = 'sine', when = 0, slideTo = 0) {
    if (!ensure() || audio.muted) return;
    const ctx = audio.ctx;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  audio.unlock = function unlock() {
    ensure();
  };

  audio.cannon = function cannon() {
    noiseBurst(0.5, 320, 0.5);
    tone(90, 0.45, 0.4, 'sine', 0, 38);
  };

  audio.splash = function splash(big = false) {
    noiseBurst(big ? 0.7 : 0.35, 900, big ? 0.3 : 0.16, 'bandpass');
  };

  audio.hit = function hit() {
    noiseBurst(0.25, 180, 0.35);
    tone(140, 0.2, 0.25, 'square', 0, 70);
  };

  audio.coin = function coin() {
    tone(1320, 0.12, 0.16, 'sine');
    tone(1760, 0.22, 0.16, 'sine', 0.09);
  };

  audio.dig = function dig() {
    tone(520, 0.1, 0.14, 'triangle');
    tone(660, 0.1, 0.14, 'triangle', 0.08);
    tone(880, 0.28, 0.18, 'triangle', 0.16);
  };

  audio.creak = function creak() {
    tone(68, 0.9, 0.05, 'sawtooth', 0, 52);
  };

  audio.victory = function victory() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 0.16, 'triangle', i * 0.14));
  };

  audio.defeat = function defeat() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, 0.14, 'triangle', i * 0.18));
  };

  // A short original shanty loop: low drone under a simple sailing melody.
  const SHANTY = [
    [392, 0.22], [523, 0.22], [659, 0.22], [523, 0.22],
    [587, 0.22], [659, 0.44], [523, 0.22], [392, 0.44],
    [330, 0.22], [392, 0.22], [523, 0.44], [392, 0.22],
    [330, 0.44], [262, 0.66],
  ];

  audio.startShanty = function startShanty() {
    if (audio.shantyOn || !ensure()) return;
    audio.shantyOn = true;
    let step = 0;
    const barMs = SHANTY.reduce((s, [, d]) => s + d, 0) * 1000;
    const playBar = () => {
      if (!audio.shantyOn) return;
      let when = 0;
      for (const [freq, dur] of SHANTY) {
        tone(freq, dur * 0.9, 0.045, 'triangle', when);
        when += dur;
      }
      tone(131, barMs / 1000, 0.03, 'sine', 0);
      step += 1;
      audio.shantyTimer = setTimeout(playBar, barMs + 350);
    };
    playBar();
  };

  audio.stopShanty = function stopShanty() {
    audio.shantyOn = false;
    if (audio.shantyTimer) clearTimeout(audio.shantyTimer);
  };

  return audio;
}
