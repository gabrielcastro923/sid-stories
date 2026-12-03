// Quiet swamp bed. No music, just mud and a frog.
export class Ambience {
  constructor() {
    this.ctx = null
    this.started = false
    this.muted = true
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return null
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') this.ctx.resume()
    return this.ctx
  }

  start() {
    const ctx = this.ensure()
    if (!ctx || this.started) {
      this.setMuted(false)
      return
    }
    this.started = true
    const bufferSize = ctx.sampleRate * 2
    const noise = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = noise.getChannelData(0)
    let last = 0
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.5
    }
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 280
    const gain = ctx.createGain()
    gain.gain.value = 0.35
    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.master)
    src.start()

    const drone = (freq, detune) => {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = freq
      osc.detune.value = detune
      const g = ctx.createGain()
      g.gain.value = 0.08
      osc.connect(g)
      g.connect(this.master)
      osc.start()
    }
    drone(82, -4)
    drone(123, 6)

    const peep = () => {
      if (!this.ctx || this.muted) return
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(640 + Math.random() * 180, ctx.currentTime)
      o.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + 0.12)
      g.gain.setValueAtTime(0.0001, ctx.currentTime)
      g.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18)
      o.connect(g)
      g.connect(this.master)
      o.start()
      o.stop(ctx.currentTime + 0.2)
    }
    this.frog = setInterval(peep, 2800 + Math.random() * 2200)
    this.setMuted(false)
  }

  setMuted(muted) {
    this.muted = muted
    if (this.master) this.master.gain.value = muted ? 0 : 0.09
  }

  toggle() {
    if (!this.started) this.start()
    else this.setMuted(!this.muted)
    return !this.muted
  }
}
