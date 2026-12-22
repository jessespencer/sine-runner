// Four tapes feed one clock. A short lookahead keeps percussion off the frame timer.
const music = (() => {
  let ctx,
    output,
    noise,
    timer,
    next,
    step = 0,
    origin,
    beat = 0.46,
    enabled = true,
    mode = 'off'
  let mix = 0,
    fast = false,
    zone = 0
  const loop = Array(16).fill(null)
  const defaultJamBpm = 110
  const chords = [
    [50, 57, 62, 65, 69, 72],
    [46, 53, 58, 62, 65, 69],
    [41, 48, 57, 60, 65, 69],
    [48, 55, 60, 64, 67, 72],
    [50, 57, 60, 65, 69, 74],
    [46, 53, 57, 62, 65, 72],
    [43, 50, 58, 62, 65, 70],
    [45, 52, 57, 61, 64, 69],
  ]
  const lead = [
    [4, -1, 3, 2, -1, 3, 4, 5],
    [4, -1, 2, -1, 3, -1, -1, 4],
    [5, -1, 4, 3, 2, -1, 3, -1],
    [4, -1, -1, 3, 2, -1, -1, -1],
    [5, -1, 4, 3, -1, 2, 3, 4],
    [5, -1, 4, -1, 3, -1, 2, -1],
    [3, 4, 5, -1, 4, -1, 3, -1],
    [2, -1, 3, 4, -1, 5, -1, -1],
  ]
  function wake() {
    if (!window.AudioContext && !window.webkitAudioContext) return
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      const comp = ctx.createDynamicsCompressor()
      output = ctx.createGain()
      output.gain.value = enabled ? 0.69 : 0
      output.connect(comp)
      comp.connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate)
      const a = noise.getChannelData(0)
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    }
    if (ctx.state !== 'running') ctx.resume()
  }
  function voice(src, t, len, v, attack = 0.006) {
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(v, t + attack)
    env.gain.setValueAtTime(v, t + len * 0.34)
    env.gain.exponentialRampToValueAtTime(0.0001, t + len)
    src.connect(env)
    env.connect(output)
  }
  const hz = (n) => 440 * 2 ** ((n - 69) / 12)
  function tone(n, t, len, v, wave = 'triangle', bend = 0) {
    if (!ctx || !enabled) return
    const osc = ctx.createOscillator()
    osc.type = wave
    osc.frequency.setValueAtTime(hz(n), t)
    if (bend) osc.frequency.exponentialRampToValueAtTime(hz(n + bend), t + len * 0.7)
    voice(osc, t, len, v)
    osc.start(t)
    osc.stop(t + len + 0.01)
  }
  function hiss(t, len, v, f) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    src.buffer = noise
    filter.type = 'highpass'
    filter.frequency.value = f
    src.connect(filter)
    voice(filter, t, len, v, 0.002)
    src.start(t)
    src.stop(t + len)
  }
  function playStep(s, t) {
    const i = s % 16,
      bar = Math.floor(s / 16) % 8,
      ch = chords[bar]
    const finale = mode === 'jam',
      battle = mode === 'boss',
      active = fast || battle || finale
    if (!enabled) return
    if (loop[i] !== null && mode !== 'preview') {
      const n = ch[loop[i]] + 12
      tone(n, t, beat * 0.61, 0.068, 'sine')
      tone(n + 12, t + 0.009, beat * 0.28, 0.026, 'triangle')
    }
    // The city hums its chords before Milo finds a single tape.
    if (i === 0 || i === 10) {
      for (const n of ch.slice(2, 5)) tone(n, t, i ? beat * 1.55 : beat * 2.8, 0.047, 'sine')
      tone(ch[0] - 12, t, beat * 2, 0.075)
    }
    if (!mix && i % 4 === 0) tone(ch[[4, 3, 5, 4][i / 4]] + 12, t, beat * 1.45, 0.085, 'sine')
    if (mix >= 1) {
      if ([0, 6, 8].includes(i) || (active && i === 14)) tone(51, t, 0.19, 0.31, 'sine', -25)
      if (i === 4 || i === 12) {
        hiss(t, 0.14, 0.13, 1300)
        tone(48, t, 0.09, 0.12, 'triangle', -5)
      }
      if (i % 2 === 0 || (active && i === 15))
        hiss(t, i === 10 ? 0.104 : 0.043, i % 4 ? 0.058 : 0.035, 6300)
    }
    if (mix >= 2 && [0, 3, 6, 8, 10, 14].includes(i)) {
      const n = ch[i === 6 || i === 14 ? 1 : 0] - 12 + (i === 3 || i === 10 ? 12 : 0)
      tone(n, t, beat * (i === 0 ? 1.15 : 0.73), 0.2)
      tone(n + 12, t, beat * 0.49, 0.023, 'square')
    }
    if (mix >= 3 && (active || i % 2 === 0)) {
      const n = ch[[2, 3, 4, 5, 3, 4, 5, 4][i % 8]] + 12
      tone(n, t, 0.123, 0.025, 'square')
      tone(n, t + beat * 0.75, 0.14, 0.019, 'sine')
    }
    if (mix >= 4 && i % 2 === 0) {
      const d = lead[bar][i / 2]
      if (d >= 0) {
        const n = ch[d] + (battle ? 0 : 12)
        tone(n, t, beat * 0.82, 0.047, 'square')
        tone(n, t, beat * 0.95, 0.075)
        tone(n, t + beat * 0.75, beat * 0.62, 0.041, 'triangle')
      }
    }
  }
  function schedule() {
    while (next < ctx.currentTime + 0.09) {
      if (next >= ctx.currentTime - 0.025) playStep(step, next)
      step++
      next += beat / 4
    }
  }
  function stop() {
    clearInterval(timer)
    mode = 'off'
    if (ctx) output.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
  }
  function start(track, level, layers) {
    wake()
    if (!ctx) return
    clearInterval(timer)
    mode = track
    zone = level
    mix = layers
    output.gain.setTargetAtTime(enabled ? 0.69 : 0, ctx.currentTime, 0.02)
    beat = 60 / (track === 'boss' ? 120 : track === 'jam' ? defaultJamBpm : [100, 105, 115][zone])
    step = 0
    next = origin = ctx.currentTime + 0.045
    schedule()
    timer = setInterval(schedule, 25)
  }
  function setJamTempo(bpm) {
    if (mode !== 'jam') return
    // Keep the current fractional beat and resume at the first unscheduled step.
    const now = ctx.currentTime
    const position = (now - origin) / beat
    beat = 60 / bpm
    origin = now - position * beat
    next = origin + (step * beat) / 4
  }
  function phase() {
    return ctx && mode !== 'off' ? ((ctx.currentTime - origin) / beat + 1) % 1 : 0
  }
  function chord() {
    return chords[Math.floor(Math.max(0, ctx.currentTime - origin) / beat / 4) % 8]
  }
  function effect(name, n = 0) {
    if (!ctx || !enabled) return
    const t = ctx.currentTime,
      ch = chord(),
      key = ch[2]
    switch (name) {
      case 'jump':
        tone(key, t, 0.14, 0.085, 'square', 7)
        break
      case 'double':
        tone(ch[3] + 7, t, 0.17, 0.08, 'square', 12)
        tone(ch[4] + 12, t + 0.06, 0.14, 0.09)
        break
      case 'land':
        hiss(t, 0.045, 0.05, 850)
        tone(42, t, 0.09, 0.09, 'sine', -11)
        break
      case 'shot':
        tone(key + 12, t, 0.112, 0.052, 'square', -12)
        tone(ch[4] + 12, t, 0.115, 0.06)
        break
      case 'note':
        tone(ch[2 + (n % 4)] + 12, t, 0.31, 0.155)
        tone(ch[2 + (n % 4)] + 24, t + 0.05, 0.19, 0.045, 'sine')
        break
      case 'dash':
        hiss(t, 0.16, 0.12, 2500)
        tone(ch[4] + 12, t, 0.18, 0.08, 'triangle', -17)
        break
      case 'hurt':
        hiss(t, 0.19, 0.18, 370)
        tone(52, t, 0.21, 0.085, 'sawtooth', -18)
        break
      case 'tune':
        ch.slice(2, 5).forEach((v, i) => tone(v + 12, t + i * 0.06, 0.18, 0.127))
        break
      case 'hit':
        tone(49, t, 0.09, 0.13, 'triangle', -8)
        hiss(t, 0.065, 0.085, 900)
        break
      case 'unlock':
      case 'win':
        ;[0, 2, 3, 4, 5, 4, 5].forEach((d, i) =>
          tone(ch[d] + (i === 6 ? 24 : 12), t + i * 0.085, 0.35, 0.072, 'square'),
        )
        break
      case 'key':
        tone([62, 64, 65, 67, 69, 70, 72, 74][n] + 12, t, 0.42, 0.097, 'square')
        break
    }
  }
  function sequence() {
    const cursor = ctx ? Math.max(0, Math.floor(((ctx.currentTime - origin) * 4) / beat)) % 16 : 0
    return { loop, cursor }
  }
  function collect(x, y) {
    const degree = Math.abs(Math.round(x / 11 - y / 24)) % 4
    loop[sequence().cursor] = degree + 2
    effect('note', degree)
  }
  return {
    start,
    defaultJamBpm,
    setJamTempo,
    stop,
    wake,
    phase,
    effect,
    collect,
    sequence,
    clearLoop: () => loop.fill(null),
    update: (layers, moving) => {
      mix = layers
      fast = moving
    },
    mute: (muted) => {
      enabled = !muted
      if (ctx) output.gain.setTargetAtTime(muted ? 0 : 0.69, ctx.currentTime, 0.015)
    },
  }
})()
