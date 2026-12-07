// Sound, made from nothing: every sound is synthesised with WebAudio, so the game ships no
// audio files at all. Waves are looped filtered noise, a click is a short blip, progress is a
// small chime, and the lighting is a low foghorn swell. Audio starts on the first gesture
// (browsers demand it) and never blocks the game when it is unavailable.
export function createSound() {
  let context = null;
  let master = null;
  let waveGain = null;
  let on = true;

  function ensure() {
    if (context !== null) return true;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (AC === undefined) return false;
      context = new AC();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      startWaves();
      return true;
    } catch {
      context = null;
      return false;
    }
  }

  function startWaves() {
    // Two seconds of noise, looped through a low filter, breathing slowly: the bay at night.
    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    waveGain = context.createGain();
    waveGain.gain.value = 0.05;
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(waveGain.gain);
    source.connect(filter);
    filter.connect(waveGain);
    waveGain.connect(master);
    source.start();
    lfo.start();
  }

  function blip(frequency, seconds, type, volume) {
    if (!ensure() || !on) return;
    try {
      const osc = context.createOscillator();
      osc.type = type;
      osc.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.setValueAtTime(volume, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + seconds);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(context.currentTime + seconds);
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  return {
    /** Unlock audio on a user gesture; safe to call any time. */
    unlock() {
      ensure();
      if (context !== null && context.state === 'suspended') context.resume().catch(() => {});
    },
    isOn() {
      return on;
    },
    toggle() {
      on = !on;
      if (master !== null) master.gain.value = on ? 0.5 : 0;
      return on;
    },
    click() {
      blip(660, 0.07, 'triangle', 0.12);
    },
    chime() {
      blip(523, 0.4, 'sine', 0.14);
      setTimeout(() => blip(659, 0.4, 'sine', 0.12), 90);
      setTimeout(() => blip(784, 0.6, 'sine', 0.12), 180);
    },
    horn() {
      if (!ensure() || !on) return;
      try {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(98, context.currentTime);
        osc.frequency.linearRampToValueAtTime(92, context.currentTime + 1.6);
        const gain = context.createGain();
        gain.gain.setValueAtTime(0.001, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.22, context.currentTime + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 1.8);
        osc.connect(gain);
        gain.connect(master);
        osc.start();
        osc.stop(context.currentTime + 1.9);
      } catch {
        // Garnish only.
      }
    },
  };
}
