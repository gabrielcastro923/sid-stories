export function createAudio() {
  let ctx = null;
  let master = null;
  let riverGain = null;
  let started = false;
  let muted = false;
  let birdIn = 5;

  function start() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.4;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const low = ctx.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 380;
      riverGain = ctx.createGain();
      riverGain.gain.value = 0.1;
      source.connect(low);
      low.connect(riverGain);
      riverGain.connect(master);
      source.start();

      const shimmer = ctx.createBufferSource();
      shimmer.buffer = buffer;
      shimmer.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 860;
      band.Q.value = 0.6;
      const shimmerGain = ctx.createGain();
      shimmerGain.gain.value = 0.02;
      shimmer.connect(band);
      band.connect(shimmerGain);
      shimmerGain.connect(master);
      shimmer.start();

      const pad = ctx.createGain();
      pad.gain.value = 0.012;
      pad.connect(master);
      [110, 164.81, 220].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = i === 2 ? 0.35 : 0.7;
        osc.connect(g);
        g.connect(pad);
        osc.start();
      });
      started = true;
    }
    if (ctx.state === 'suspended') ctx.resume();
    const target = muted ? 0 : 0.9;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(target, ctx.currentTime + 1.3);
  }

  function setMuted(next) {
    muted = next;
    if (!master || !ctx) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(next ? 0 : 0.9, ctx.currentTime + 0.15);
  }

  function toggle() {
    setMuted(!muted);
    return muted;
  }

  function setWater(closeness) {
    if (!riverGain || !ctx || muted) return;
    const value = 0.05 + closeness * 0.16;
    riverGain.gain.setTargetAtTime(value, ctx.currentTime, 0.25);
  }

  function tone(freq, seconds, gainValue) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainValue, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function chime() {
    tone(392, 1.5, 0.03);
    tone(587, 1.8, 0.016);
  }

  function chirp() {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(2100, now + 0.12);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.012, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  function tick(dt) {
    if (!started || muted) return;
    birdIn -= dt;
    if (birdIn <= 0) {
      chirp();
      birdIn = 7 + Math.random() * 9;
    }
  }

  return {
    start,
    toggle,
    setWater,
    chime,
    tick,
    get muted() {
      return muted;
    },
  };
}
