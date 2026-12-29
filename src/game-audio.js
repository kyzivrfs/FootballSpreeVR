export function createGameAudio() {
  let audioContext = null;
  let masterGain = null;

  function getContext() {
    if (audioContext) return audioContext;
    try {
      const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioContext = new AudioContextClass();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0.2;
      masterGain.connect(audioContext.destination);
      return audioContext;
    } catch {
      return null;
    }
  }

  function note(frequency, endFrequency, duration, waveform = 'sine', level = 0.25, delay = 0) {
    const context = getContext();
    if (!context || !masterGain) return;
    try {
      if (context.state === 'suspended') context.resume().catch(() => {});
      const start = context.currentTime + delay;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = waveform;
      oscillator.frequency.setValueAtTime(Math.max(1, frequency), start);
      if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), start + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope);
      envelope.connect(masterGain);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.025);
    } catch {
      // Audio is an optional enhancement; it must never interrupt gameplay.
    }
  }

  return {
    unlock() {
      const context = getContext();
      if (context?.state === 'suspended') return context.resume().catch(() => {});
      return Promise.resolve();
    },
    kick(power = 0.5) {
      const strength = Math.max(0.12, Math.min(1, Number(power) || 0.12));
      note(105 + strength * 55, 48, 0.12, 'triangle', 0.16 + strength * 0.18);
    },
    goal() {
      note(523.25, 523.25, 0.24, 'sine', 0.22, 0);
      note(659.25, 659.25, 0.28, 'sine', 0.2, 0.11);
      note(783.99, 783.99, 0.42, 'sine', 0.22, 0.23);
    },
    save() {
      note(240, 105, 0.2, 'triangle', 0.24, 0);
      note(520, 310, 0.13, 'sine', 0.1, 0.07);
    },
    menu() { note(620, 780, 0.075, 'sine', 0.07); },
    whistle() { note(1320, 1080, 0.25, 'sine', 0.1); }
  };
}
