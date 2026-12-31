import type { GameSound } from './meadow/game'
// Short, generated game effects. Create audio only after a user gesture.
let audio: AudioContext | undefined
export function enableAudio() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
  } catch {
    // Browsers that block audio can still run the game.
  }
}
export function playSound(event: GameSound) {
  const ctx = audio
  if (!ctx || ctx.state !== 'running') return
  function sweep(
    delay: number,
    from: number,
    to: number,
    length: number,
    volume: number,
    type: OscillatorType = 'sine',
  ) {
    const start = ctx!.currentTime + delay
    const wave = ctx!.createOscillator()
    const gain = ctx!.createGain()
    wave.type = type
    wave.frequency.setValueAtTime(from, start)
    wave.frequency.exponentialRampToValueAtTime(to, start + length)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    wave.connect(gain).connect(ctx!.destination)
    wave.start(start)
    wave.stop(start + length)
  }
  if (event === 'crack') {
    const noise = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * 0.14),
      ctx.sampleRate,
    )
    const samples = noise.getChannelData(0)
    for (const offset of [0, 0.015, 0.042, 0.083]) {
      const start = Math.floor(offset * ctx.sampleRate)
      for (let i = start; i < samples.length; i++) {
        const t = (i - start) / ctx.sampleRate
        samples[i] +=
          (Math.random() - 0.5) * 0.65 * Math.exp(-160 * t - 19 * offset)
      }
    }
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.connect(ctx.destination)
    source.start()
    sweep(0, 430, 78, 0.09, 0.14, 'triangle')
  } else if (event === 'blast') {
    sweep(0, 190, 32, 0.43, 0.12, 'sawtooth')
  } else if (event === 'catch') {
    sweep(0, 370, 1050, 0.14, 0.17)
    sweep(0.025, 1250, 660, 0.09, 0.055)
  } else if (event === 'chick') {
    sweep(0, 1750, 2650, 0.105, 0.046)
    sweep(0.14, 2180, 1590, 0.14, 0.045)
  } else if (event === 'duck') {
    for (const delay of [0, 0.26]) {
      sweep(delay, 390, 192, 0.21, 0.042, 'sawtooth')
      sweep(delay, 865, 565, 0.16, 0.038, 'triangle')
    }
  } else if (event === 'bunny') {
    sweep(0, 1080, 650, 0.12, 0.045, 'triangle')
    sweep(0.17, 145, 52, 0.18, 0.11)
  } else if (event === 'hatch') {
    sweep(0, 740, 100, 0.045, 0.055, 'triangle')
    sweep(0.045, 970, 170, 0.055, 0.045, 'triangle')
    sweep(0, 520, 90, 0.07, 0.14)
    sweep(0.09, 1180, 2480, 0.16, 0.08)
    sweep(0.23, 1520, 2920, 0.2, 0.07)
  }
}

// Quiet, original plucked synth loop. Effects stay on a separate path.
let timer: number | undefined, bus: GainNode | undefined
export function music(on: boolean) {
  const ctx = audio
  if (!ctx) return
  if (!on) {
    window.clearInterval(timer)
    timer = undefined
    const old = bus
    old?.gain.setTargetAtTime(0, ctx.currentTime, 0.025)
    if (old) window.setTimeout(() => old.disconnect(), 300)
    bus = undefined
    return
  }
  if (timer !== undefined) return
  const mix = (bus = ctx.createGain())
  mix.gain.value = 0.045
  mix.connect(ctx.destination)
  let next = ctx.currentTime,
    step = 0
  const harmony = [
    [50, 57, 61, 66, 76],
    [45, 52, 59, 64, 73],
    [47, 54, 62, 69, 73],
    [43, 50, 59, 66, 69],
  ]
  const pattern = [0, 2, 3, 1, 4, 2, 1, 3, 0, 1, 3, 4, 2, 3, 1, 2]
  function schedule() {
    if (!ctx || ctx.state !== 'running') return
    next = Math.max(next, ctx.currentTime)
    while (next < ctx.currentTime + 0.2) {
      const chord = harmony[Math.floor(step / 8) % 4],
        note = chord[pattern[step % 16]]
      const voice = ctx.createOscillator(),
        env = ctx.createGain()
      voice.frequency.value = 440 * 2 ** ((note - 69) / 12)
      env.gain.setValueAtTime(0, next)
      env.gain.linearRampToValueAtTime(
        step % 8 === 0 ? 0.9 : 0.48,
        next + 0.024,
      )
      env.gain.exponentialRampToValueAtTime(0.001, next + 1.45)
      voice.connect(env).connect(mix)
      voice.start(next)
      voice.stop(next + 1.5)
      next += 0.365
      step++
    }
  }
  schedule()
  timer = window.setInterval(schedule, 100)
}
