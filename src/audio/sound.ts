/**
 * Ton über die Web Audio API: ein leiser Hintergrundklang, im Browser erzeugt, und die
 * Klänge aus dem All (data/sounds.ts), sobald ein Körper mit Aufnahme gewählt wird.
 *
 * Browser lassen Ton erst nach einer Eingabe zu. Ist der Ton vom letzten Besuch her an,
 * beginnt er deshalb mit dem ersten Klick oder Tastendruck.
 */
import { clipById } from '../data/sounds';
import { useSim } from '../store';

/** Lautstärke des Hintergrundklangs; während eine Aufnahme spielt, nur ein Viertel davon. */
const AMBIENT_LEVEL = 0.1;
const DUCKED_LEVEL = AMBIENT_LEVEL * 0.25;
const FADE_SECONDS = 1.5;

interface Graph {
  ctx: AudioContext;
  ambient: GainNode;
  clips: GainNode;
}

let graph: Graph | null = null;
let ambientStarted = false;
const buffers = new Map<string, Promise<AudioBuffer>>();
let current: { id: string; source: AudioBufferSourceNode; gain: GainNode } | null = null;
/** Zählt jeden Start und Stopp; ein Clip, der zu spät geladen ist, spielt dann nicht mehr. */
let playToken = 0;

function audio(): Graph {
  if (!graph) {
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    const ambient = ctx.createGain();
    ambient.gain.value = 0;
    ambient.connect(master);
    const clips = ctx.createGain();
    clips.connect(master);
    graph = { ctx, ambient, clips };
  }
  if (graph.ctx.state === 'suspended') void graph.ctx.resume();
  return graph;
}

/**
 * Leerer Raum als Klang: tiefe Quinten, die langsam atmen, durch einen Tiefpass, der
 * sich öffnet und schließt, und darunter ein Rauschen wie fernes Wehen.
 */
function buildAmbient({ ctx, ambient }: Graph) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.Q.value = 0.8;
  filter.connect(ambient);

  const sweep = ctx.createOscillator();
  sweep.frequency.value = 0.031;
  const sweepDepth = ctx.createGain();
  sweepDepth.gain.value = 220;
  sweep.connect(sweepDepth).connect(filter.frequency);
  sweep.start();

  // A, E, A, E: offene Quinten, leicht verstimmt, damit sie schweben
  const voices: [number, OscillatorType, number, number][] = [
    [55, 'sine', 0, 0.32],
    [82.41, 'sine', 4, 0.22],
    [110, 'triangle', -5, 0.14],
    [164.81, 'sine', 7, 0.08],
  ];
  voices.forEach(([frequency, type, detune, level], k) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    osc.detune.value = detune;
    const gain = ctx.createGain();
    gain.gain.value = level;
    // Jede Stimme schwillt in ihrem eigenen Tempo an und ab
    const breath = ctx.createOscillator();
    breath.frequency.value = 0.043 + k * 0.017;
    const breathDepth = ctx.createGain();
    breathDepth.gain.value = level * 0.6;
    breath.connect(breathDepth).connect(gain.gain);
    osc.connect(gain).connect(filter);
    osc.start();
    breath.start();
  });

  // Braunes Rauschen, vier Sekunden in Schleife, schmal um 300 Hz
  const seconds = 4;
  const noise = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = noise.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const wind = ctx.createBufferSource();
  wind.buffer = noise;
  wind.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 300;
  band.Q.value = 0.6;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.35;
  wind.connect(band).connect(windGain).connect(ambient);
  wind.start();
}

function fadeAmbient(level: number) {
  if (!graph) return;
  const { ctx, ambient } = graph;
  ambient.gain.cancelScheduledValues(ctx.currentTime);
  ambient.gain.setTargetAtTime(level, ctx.currentTime, FADE_SECONDS / 3);
}

function ambientLevel(): number {
  if (!useSim.getState().soundOn) return 0;
  return current ? DUCKED_LEVEL : AMBIENT_LEVEL;
}

function startAmbient() {
  const g = audio();
  if (!ambientStarted) {
    buildAmbient(g);
    ambientStarted = true;
  }
  fadeAmbient(ambientLevel());
}

function load(ctx: AudioContext, file: string): Promise<AudioBuffer> {
  let buffer = buffers.get(file);
  if (!buffer) {
    buffer = fetch(`${import.meta.env.BASE_URL}audio/${file}`)
      .then((response) => {
        if (!response.ok) throw new Error(`${file}: ${response.status}`);
        return response.arrayBuffer();
      })
      .then((bytes) => ctx.decodeAudioData(bytes));
    // Nach einem Fehler beim nächsten Mal neu versuchen
    buffer.catch(() => buffers.delete(file));
    buffers.set(file, buffer);
  }
  return buffer;
}

/** Spielt den Klang eines Körpers; ein anderer, der noch läuft, endet. */
export async function playClip(id: string): Promise<void> {
  const clip = clipById.get(id);
  if (!clip) return;
  const g = audio();
  stopClip();
  const token = ++playToken;
  useSim.getState().setPlayingClip(id);
  let buffer: AudioBuffer;
  try {
    buffer = await load(g.ctx, clip.file);
  } catch {
    if (token === playToken) useSim.getState().setPlayingClip(null);
    return;
  }
  if (token !== playToken) return;
  const source = g.ctx.createBufferSource();
  source.buffer = buffer;
  const gain = g.ctx.createGain();
  source.connect(gain).connect(g.clips);
  source.onended = () => {
    if (current?.source !== source) return;
    current = null;
    useSim.getState().setPlayingClip(null);
    fadeAmbient(ambientLevel());
  };
  current = { id, source, gain };
  fadeAmbient(ambientLevel());
  source.start();
}

/** Laufenden Klang kurz ausblenden und beenden. */
export function stopClip() {
  playToken++;
  if (useSim.getState().playingClip !== null) useSim.getState().setPlayingClip(null);
  if (!current || !graph) return;
  const { source, gain } = current;
  const now = graph.ctx.currentTime;
  gain.gain.setTargetAtTime(0, now, 0.08);
  source.stop(now + 0.4);
  current = null;
  fadeAmbient(ambientLevel());
}

let initialized = false;

/** Verbindet den Ton mit dem Zustand. Einmal beim Start aufrufen. */
export function initSound() {
  if (initialized || typeof window === 'undefined' || !('AudioContext' in window)) return;
  initialized = true;

  useSim.subscribe((s, prev) => {
    if (s.soundOn !== prev.soundOn) {
      if (s.soundOn) {
        startAmbient();
        if (s.selectedId && clipById.has(s.selectedId)) void playClip(s.selectedId);
      } else {
        stopClip();
        fadeAmbient(0);
      }
    }
    if (s.selectedId !== prev.selectedId) {
      // Ein neuer Körper: sein Klang, wenn der Ton an ist; der alte endet so oder so
      if (s.soundOn && s.selectedId && clipById.has(s.selectedId)) void playClip(s.selectedId);
      else if (current || s.playingClip) stopClip();
    }
  });

  if (useSim.getState().soundOn) {
    const unlock = () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      if (useSim.getState().soundOn) startAmbient();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }
}
