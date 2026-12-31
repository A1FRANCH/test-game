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
  if (event === 'blast') {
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
