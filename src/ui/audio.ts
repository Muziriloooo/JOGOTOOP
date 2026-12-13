// Síntese local. O relógio de áudio não avança o tempo da carreira.
export const channels = {
  music: 'Música',
  room: 'Ambiente',
  effects: 'Interações',
  sales: 'Vendas',
  alerts: 'Avisos',
}
export const mix = { sound: true, volume: 65, music: 34, room: 38, effects: 55, sales: 65, alerts: 65 }
type Channel = keyof typeof channels
type Scene = 'menu' | 'city' | 'shop' | 'office' | 'factory'
type Cue = 'click' | 'sale' | 'notice' | 'arrival' | 'machine' | 'build'
let scene: Scene = 'menu',
  prefs = mix,
  context: AudioContext | undefined
let next = 0,
  beat = 0,
  timer: number | undefined,
  lastSale = -1
const outputs = new Map<Channel, GainNode>()
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
function note(
  bus: Channel,
  frequency: number,
  offset: number,
  length: number,
  level: number,
  type: OscillatorType = 'sine',
  end = frequency,
) {
  const ctx = context,
    output = outputs.get(bus)
  if (!ctx || !output || !prefs[bus]) return
  const t = ctx.currentTime + offset,
    osc = ctx.createOscillator(),
    amp = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(frequency, t)
  if (end !== frequency) osc.frequency.exponentialRampToValueAtTime(end, t + length)
  amp.gain.setValueAtTime(0, t)
  amp.gain.linearRampToValueAtTime(level, t + Math.min(0.025, length / 5))
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(amp).connect(output)
  osc.start(t)
  osc.stop(t + length + 0.005)
}
// Dois temas originais em oito compassos, com baixo, arpejo e melodia.
const themes = {
  menu: {
    bass: [48, 45, 41, 43, 40, 45, 38, 43],
    melody: [76, 79, 83, 81, 76, 72, 74, 79, 71, 76, 81, 84, 77, 76, 74, 71],
    step: 0.32,
  },
  game: {
    bass: [41, 40, 38, 43, 48, 45, 41, 43],
    melody: [72, 69, 67, 71, 65, 69, 67, 62, 64, 67, 72, 76, 72, 69, 67, 71],
    step: 0.39,
  },
}
function sequence() {
  if (!context || context.state !== 'running') return
  const time = context.currentTime
  if (next < time) next = time + 0.01
  const song = scene === 'menu' ? themes.menu : themes.game
  while (next < time + 0.18) {
    const dt = next - time,
      bar = Math.floor(beat / 8),
      step = beat % 8,
      bass = song.bass[bar]
    if (step === 0 || step === 5) note('music', hz(bass), dt, 1.15, 0.15, 'triangle')
    if (step === 2 || step === 6) note('music', hz(bass + (step === 2 ? 19 : 12)), dt, 0.7, 0.085)
    if (step === 0 || step === 3)
      note('music', hz(song.melody[bar * 2 + (step === 3 ? 1 : 0)]), dt, 0.95, 0.092)
    if (scene === 'factory' && step % 2 === 0) note('room', 120, dt, 0.17, 0.08, 'triangle', 48)
    if (scene === 'office' && step === 6) {
      note('room', 580, dt, 0.045, 0.038, 'triangle', 240)
      note('room', 690, dt + 0.11, 0.06, 0.03, 'triangle', 310)
    }
    if (scene === 'city' && beat % 16 === 1) note('room', 74, dt, 1.85, 0.078, 'triangle', 145)
    if (scene === 'shop' && beat % 24 === 4) {
      note('room', 988, dt, 0.42, 0.042)
      note('room', 740, dt + 0.14, 0.47, 0.035)
    }
    next += song.step
    beat = (beat + 1) % 64
  }
}
function sync() {
  if (!context) return
  const on = prefs.sound && prefs.volume > 0 && !document.hidden
  for (const [bus, out] of outputs)
    out.gain.setTargetAtTime(on ? (prefs.volume * prefs[bus]) / 10000 : 0, context.currentTime, 0.012)
  window.clearInterval(timer)
  if (on) {
    if (context.state === 'suspended') void context.resume().catch(() => {})
    if (prefs.music || prefs.room) {
      sequence()
      timer = window.setInterval(sequence, 100)
    }
  } else if (context.state === 'running') void context.suspend().catch(() => {})
}
export function unlock() {
  if (!prefs.sound || !prefs.volume || document.hidden) return
  try {
    if (!context) {
      context = new AudioContext()
      for (const name of Object.keys(channels) as Channel[]) {
        const gain = context.createGain()
        gain.gain.value = 0
        gain.connect(context.destination)
        outputs.set(name, gain)
      }
      document.addEventListener('visibilitychange', sync)
      sync()
    } else if (context.state === 'suspended') void context.resume().catch(() => {})
  } catch {
    /* A carreira também funciona sem Web Audio. */
  }
}
export function configure(value: typeof mix) {
  prefs = value
  sync()
}
export function ambience(value: Scene) {
  if (scene === value) return
  if (scene === 'menu' || value === 'menu') {
    beat = 0
    next = 0
  }
  scene = value
}
export function cue(event: Cue) {
  if (!context || !prefs.sound || !prefs.volume || document.hidden) return
  switch (event) {
    case 'click':
      return note('effects', 460, 0, 0.075, 0.09, 'triangle', 295)
    case 'build':
      note('effects', 158, 0, 0.13, 0.23, 'triangle', 54)
      return note('effects', 230, 0.1, 0.12, 0.15, 'triangle', 72)
    case 'sale':
      if (context.currentTime - lastSale < 0.42) return
      lastSale = context.currentTime
      note('sales', 784, 0, 0.17, 0.12)
      return note('sales', 1175, 0.085, 0.24, 0.1)
    case 'notice':
      note('alerts', 523, 0, 0.26, 0.11)
      return note('alerts', 659, 0.12, 0.32, 0.1)
    case 'machine':
      note('room', 180, 0, 0.48, 0.14, 'triangle', 55)
      return note('room', 300, 0.23, 0.17, 0.09, 'triangle', 96)
    case 'arrival':
      note('room', 120, 0, 0.54, 0.16, 'triangle', 60)
      return note('room', 390, 0.28, 0.24, 0.09, 'triangle')
  }
}
