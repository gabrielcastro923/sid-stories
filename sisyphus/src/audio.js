const MOODS = {
  dawn: { a: 98, b: 146, detune: 4, pad: 0.018, wind: 0.012 },
  rage: { a: 87, b: 130, detune: 18, pad: 0.024, wind: 0.016 },
  numb: { a: 78, b: 116, detune: 2, pad: 0.01, wind: 0.008 },
  own: { a: 110, b: 165, detune: 3, pad: 0.02, wind: 0.014 },
};

export function createAudio() {
  let ctx = null;
  let master = null;
  let padGain = null;
  let windGain = null;
  let pushGain = null;
  let slipGain = null;
  let oscA = null;
  let oscB = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    padGain = ctx.createGain();
    padGain.gain.value = MOODS.dawn.pad;
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 420;
    oscA = ctx.createOscillator();
    oscB = ctx.createOscillator();
    oscA.type = "sine";
    oscB.type = "sine";
    oscA.frequency.value = MOODS.dawn.a;
    oscB.frequency.value = MOODS.dawn.b;
    oscB.detune.value = MOODS.dawn.detune;
    oscA.connect(padFilter);
    oscB.connect(padFilter);
    padFilter.connect(padGain);
    padGain.connect(master);
    oscA.start();
    oscB.start();

    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;

    const wind = ctx.createBufferSource();
    wind.buffer = noise;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 480;
    windFilter.Q.value = 0.35;
    windGain = ctx.createGain();
    windGain.gain.value = MOODS.dawn.wind;
    wind.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    wind.start();

    const scrape = ctx.createBufferSource();
    scrape.buffer = noise;
    scrape.loop = true;
    const scrapeFilter = ctx.createBiquadFilter();
    scrapeFilter.type = "bandpass";
    scrapeFilter.frequency.value = 860;
    scrapeFilter.Q.value = 0.8;
    pushGain = ctx.createGain();
    pushGain.gain.value = 0;
    scrape.connect(scrapeFilter);
    scrapeFilter.connect(pushGain);
    pushGain.connect(master);
    scrape.start();

    const rumble = ctx.createBufferSource();
    rumble.buffer = noise;
    rumble.loop = true;
    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = "lowpass";
    rumbleFilter.frequency.value = 160;
    slipGain = ctx.createGain();
    slipGain.gain.value = 0;
    rumble.connect(rumbleFilter);
    rumbleFilter.connect(slipGain);
    slipGain.connect(master);
    rumble.start();
  }

  function fadeIn() {
    if (!ctx || started) return;
    started = true;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(0, now);
    master.gain.linearRampToValueAtTime(muted ? 0 : 0.85, now + 0.6);
  }

  function level(gain, value) {
    if (!ctx || !gain) return;
    gain.gain.setTargetAtTime(value, ctx.currentTime, 0.08);
  }

  return {
    resume() {
      try {
        ensure();
        if (!ctx) return;
        if (ctx.state === "suspended") ctx.resume();
        fadeIn();
      } catch {
        ctx = null;
      }
    },
    toggleMute() {
      muted = !muted;
      if (master && ctx) {
        master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.05);
      }
      return muted;
    },
    get muted() {
      return muted;
    },
    setMood(name) {
      const mood = MOODS[name] || MOODS.dawn;
      if (!ctx) return;
      const now = ctx.currentTime;
      oscA.frequency.setTargetAtTime(mood.a, now, 0.4);
      oscB.frequency.setTargetAtTime(mood.b, now, 0.4);
      oscB.detune.setTargetAtTime(mood.detune, now, 0.4);
      padGain.gain.setTargetAtTime(mood.pad, now, 0.5);
      windGain.gain.setTargetAtTime(mood.wind, now, 0.5);
    },
    setPush(amount) {
      level(pushGain, muted ? 0 : Math.max(0, amount) * 0.045);
    },
    setRumble(amount) {
      level(slipGain, muted ? 0 : Math.max(0, amount) * 0.07);
    },
    chime(kind, mood) {
      try {
        ensure();
        if (!ctx || muted) return;
        if (ctx.state === "suspended") ctx.resume();
        const now = ctx.currentTime;
        const pair =
          kind === "end"
            ? [262, 392]
            : mood === "rage"
              ? [196, 233]
              : mood === "numb"
                ? [174, 208]
                : [220, 330];
        const peak = kind === "end" ? 0.035 : 0.028;
        pair.forEach((freq, index) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(peak / (index + 1), now + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === "end" ? 2.4 : 1.5));
          osc.connect(gain);
          gain.connect(master);
          osc.start(now);
          osc.stop(now + 2.6);
        });
      } catch {
        /* sound is optional */
      }
    },
  };
}
