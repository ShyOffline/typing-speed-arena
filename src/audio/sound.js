export const SOUND_PROFILES = ['off', 'subtle', 'tactile', 'typewriter'];

export function createSoundEngine(initialProfile = 'off') {
  let profile = SOUND_PROFILES.includes(initialProfile) ? initialProfile : 'off';
  let ctx = null;
  let noiseBuffer = null;

  function ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
        const sampleRate = ctx.sampleRate;
        const length = Math.floor(sampleRate * 0.04);
        noiseBuffer = ctx.createBuffer(1, length, sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.25));
        }
      } catch {
        ctx = null;
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setProfile(nextProfile) {
    profile = SOUND_PROFILES.includes(nextProfile) ? nextProfile : 'off';
  }

  function getProfile() {
    return profile;
  }

  function playKey({ isCorrect = true, isSpace = false, isBackspace = false, isEnter = false } = {}) {
    if (profile === 'off') return;
    const audio = ensureContext();
    if (!audio || !noiseBuffer) return;

    const now = audio.currentTime;
    const jitter = (Math.random() - 0.5) * 0.08;

    try {
      if (profile === 'subtle') {
        const gain = audio.createGain();
        const filter = audio.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = isCorrect ? (isSpace || isEnter ? 900 : 1450 * (1 + jitter)) : 520;
        filter.Q.value = 1.6;

        const src = audio.createBufferSource();
        src.buffer = noiseBuffer;

        const peak = isCorrect ? 0.045 : 0.06;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(audio.destination);
        src.start(now);
        src.stop(now + 0.026);
        return;
      }

      if (profile === 'typewriter') {
        // Crisp striker snap
        const snapSrc = audio.createBufferSource();
        snapSrc.buffer = noiseBuffer;
        const snapFilter = audio.createBiquadFilter();
        snapFilter.type = 'highpass';
        snapFilter.frequency.value = isCorrect ? (isSpace ? 1350 : 2800 * (1 + jitter)) : 650;

        const snapGain = audio.createGain();
        snapGain.gain.setValueAtTime(0.0001, now);
        snapGain.gain.linearRampToValueAtTime(isCorrect ? 0.085 : 0.07, now + 0.0012);
        snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

        snapSrc.connect(snapFilter);
        snapFilter.connect(snapGain);
        snapGain.connect(audio.destination);
        snapSrc.start(now);
        snapSrc.stop(now + 0.028);

        // Mechanical carriage bar body
        const strikeOsc = audio.createOscillator();
        const strikeGain = audio.createGain();
        strikeOsc.type = 'sine';
        const strikeFreq = isSpace ? 115 : isCorrect ? 235 * (1 + jitter) : 95;
        strikeOsc.frequency.setValueAtTime(strikeFreq, now);
        strikeOsc.frequency.exponentialRampToValueAtTime(52, now + 0.028);

        strikeGain.gain.setValueAtTime(0.0001, now);
        strikeGain.gain.linearRampToValueAtTime(0.075, now + 0.002);
        strikeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

        strikeOsc.connect(strikeGain);
        strikeGain.connect(audio.destination);
        strikeOsc.start(now);
        strikeOsc.stop(now + 0.035);

        // Carriage return bell ping on Enter
        if (isEnter && isCorrect) {
          const bellOsc = audio.createOscillator();
          const bellGain = audio.createGain();
          bellOsc.type = 'sine';
          bellOsc.frequency.setValueAtTime(1760, now);
          bellGain.gain.setValueAtTime(0.0001, now);
          bellGain.gain.linearRampToValueAtTime(0.032, now + 0.005);
          bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
          bellOsc.connect(bellGain);
          bellGain.connect(audio.destination);
          bellOsc.start(now);
          bellOsc.stop(now + 0.25);
        }
        return;
      }

      // Tactile profile: warm mechanical thock + crisp top switch click
      const bodyOsc = audio.createOscillator();
      const bodyGain = audio.createGain();
      bodyOsc.type = 'triangle';

      const baseFreq = !isCorrect
        ? 98
        : isSpace || isEnter
          ? 122
          : isBackspace
            ? 148
            : 172 * (1 + jitter);

      bodyOsc.frequency.setValueAtTime(baseFreq, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(Math.max(48, baseFreq * 0.45), now + 0.036);

      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.linearRampToValueAtTime(isCorrect ? 0.095 : 0.11, now + 0.003);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

      bodyOsc.connect(bodyGain);
      bodyGain.connect(audio.destination);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.046);

      // Transient click
      const clickSrc = audio.createBufferSource();
      clickSrc.buffer = noiseBuffer;
      const clickFilter = audio.createBiquadFilter();
      clickFilter.type = 'bandpass';
      clickFilter.frequency.value = isCorrect ? (isSpace ? 1800 : 2550 * (1 + jitter)) : 700;
      clickFilter.Q.value = 2.0;

      const clickGain = audio.createGain();
      clickGain.gain.setValueAtTime(0.0001, now);
      clickGain.gain.linearRampToValueAtTime(isCorrect ? 0.055 : 0.04, now + 0.0015);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

      clickSrc.connect(clickFilter);
      clickFilter.connect(clickGain);
      clickGain.connect(audio.destination);
      clickSrc.start(now);
      clickSrc.stop(now + 0.022);
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  function playComplete() {
    if (profile === 'off') return;
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    const notes = profile === 'typewriter' ? [1318.5, 1760] : [523.25, 659.25];
    notes.forEach((freq, idx) => {
      try {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const t = now + idx * 0.08;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(profile === 'typewriter' ? 0.036 : 0.045, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(t);
        osc.stop(t + 0.26);
      } catch {
        // Ignore
      }
    });
  }

  return {
    setProfile,
    getProfile,
    playKey,
    playComplete,
  };
}

