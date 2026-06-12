export type InstrumentType = 'synth' | 'sampler' | 'drum';

export type EffectType = 'reverb' | 'delay' | 'distortion' | 'compressor' | 'eq' | 'filter';

export type ToolType = 'select' | 'pencil' | 'eraser' | 'cut';

export type PanelType = 'synth' | 'drum' | 'sampler' | 'effects' | 'mixer';

export interface SynthParams {
  osc1Type: OscillatorType;
  osc1Level: number;
  osc1Detune: number;
  osc2Type: OscillatorType;
  osc2Level: number;
  osc2Detune: number;
  filterType: BiquadFilterType;
  filterCutoff: number;
  filterResonance: number;
  envAttack: number;
  envDecay: number;
  envSustain: number;
  envRelease: number;
  lfoRate: number;
  lfoDepth: number;
  lfoTarget: 'cutoff' | 'pitch';
}

export type DrumSound = 'Kick' | 'Snare' | 'HatC' | 'HatO' | 'Tom1' | 'Tom2' | 'Clap' | 'Ride';

export interface DrumPadParams {
  volume: number;
  pitch: number;
}

export interface DrumParams {
  pads: Record<DrumSound, DrumPadParams>;
  pattern: boolean[][];
}

export interface SamplerSample {
  id: string;
  name: string;
  rootNote: number;
  buffer: AudioBuffer | null;
}

export interface SamplerParams {
  sampleStart: number;
  sampleEnd: number;
  pitchShift: number;
  loop: boolean;
  samples: SamplerSample[];
}

export interface OscillatorParams {
  type: OscillatorType;
  detune: number;
  mix: number;
}

export interface FilterParams {
  type: BiquadFilterType;
  frequency: number;
  q: number;
  gain: number;
}

export interface EnvelopeParams {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
}

export interface LfoParams {
  type: OscillatorType;
  frequency: number;
  depth: number;
  target: 'filter' | 'pitch' | 'amp';
}

export interface SynthPresetParams {
  oscillators: OscillatorParams[];
  filter: FilterParams;
  envelope: EnvelopeParams;
  lfo: LfoParams;
  masterVolume: number;
}

export interface DrumPad {
  id: string;
  name: string;
  midiNote: number;
  sampleUrl?: string;
  volume: number;
  pan: number;
}

export interface DrumPatternStep {
  velocity: number;
  active: boolean;
}

export interface DrumPattern {
  id: string;
  name: string;
  steps: DrumPatternStep[][];
  stepCount: number;
  tempo: number;
}

export interface Note {
  id: string;
  pitch: number;
  startBeat: number;
  lengthBeats: number;
  velocity: number;
}

export interface AutomationPoint {
  beat: number;
  value: number;
}

export interface Clip {
  id: string;
  startBeat: number;
  lengthBeats: number;
  notes: Note[];
  automation: Record<string, AutomationPoint[]>;
}

export interface Effect {
  id: string;
  type: EffectType;
  params: Record<string, string | number | boolean>;
  enabled: boolean;
}

export interface Track {
  id: string;
  name: string;
  color: string;
  volume: number;
  pan: number;
  muted: boolean;
  solo: boolean;
  armed: boolean;
  instrumentType: InstrumentType;
  instrumentParams: SynthParams | DrumParams | SamplerParams;
  effects: Effect[];
  clips: Clip[];
}

export interface Instrument {
  id: string;
  name: string;
  type: InstrumentType;
  volume: number;
  pan: number;
  muted: boolean;
  soloed: boolean;
  params: SynthPresetParams | DrumPad[];
  effects: Effect[];
}

export interface Automation {
  id: string;
  parameter: string;
  points: AutomationPoint[];
}

export interface Project {
  name: string;
  bpm: number;
  sampleRate: number;
  tracks: Track[];
}

export interface ProjectPreset {
  id: string;
  name: string;
  tempo: number;
  timeSignature: [number, number];
  tracks: Track[];
  masterVolume: number;
  masterEffects: Effect[];
  createdAt: number;
  updatedAt: number;
}
