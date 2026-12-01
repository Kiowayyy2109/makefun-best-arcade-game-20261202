// VOIDFORGE ARENA — tiny synthesized sound effects: no audio files, just oscillators
// and a noise buffer through one gain node. The context is created lazily on the first
// user gesture (browsers refuse sound before one) and every call is safe when audio is
// unavailable, muted by policy, or the tab is a screenshot scene (no calls happen then).

export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context !== null) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (AC === undefined) return false;
      context = new AC();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freqFrom, freqTo, seconds, type, volume) {
    if (!ensure()) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, volume, lowpass) {
    if (!ensure()) return;
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    unlock() { ensure(); },
    shoot() { tone(880, 320, 0.07, 'square', 0.12); },
    kill() { noise(0.16, 0.5, 1600); tone(210, 60, 0.14, 'sawtooth', 0.2); },
    hit() { noise(0.3, 0.8, 900); tone(140, 40, 0.3, 'sawtooth', 0.35); },
    dash() { noise(0.14, 0.3, 2600); },
    pickup() { tone(660, 990, 0.09, 'sine', 0.3); },
    wave() { tone(392, 392, 0.09, 'triangle', 0.3); setTimeout(() => tone(587, 587, 0.12, 'triangle', 0.3), 95); },
    over() { tone(330, 55, 0.8, 'sawtooth', 0.3); noise(0.6, 0.5, 700); },
  };
}
