import { AudioEngine } from '../AudioEngine';

type WaveType = 'sine' | 'square' | 'sawtooth' | 'triangle';
type LfoTarget = 'cutoff' | 'pitch';
type FilterType = 'lowpass' | 'highpass' | 'bandpass' | 'notch';

interface ActiveNote {
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  filter: BiquadFilterNode;
  gain: GainNode;
  lfo?: OscillatorNode;
  lfoGain?: GainNode;
}

export class SubtractiveSynth {
  private ctx: AudioContext;
  public readonly output: GainNode;

  public osc1Wave: WaveType = 'sawtooth';
  public osc1Level: number = 0.5;
  public osc1Detune: number = 0;
  public osc2Wave: WaveType = 'square';
  public osc2Level: number = 0.3;
  public osc2Detune: number = 7;

  public filterType: FilterType = 'lowpass';
  public filterCutoff: number = 2000;
  public filterResonance: number = 1;

  public envAttack: number = 0.01;
  public envDecay: number = 0.1;
  public envSustain: number = 0.7;
  public envRelease: number = 0.3;

  public lfoRate: number = 5;
  public lfoDepth: number = 0;
  public lfoTarget: LfoTarget = 'cutoff';

  private activeNotes: Map<number, ActiveNote> = new Map();

  constructor() {
    this.ctx = AudioEngine.getInstance().ctx;
    this.output = this.ctx.createGain();
    this.output.gain.value = 0.5;
  }

  private midiToFreq(note: number): number {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  noteOn(note: number, velocity: number, when: number): void {
    if (this.activeNotes.has(note)) {
      this.noteOff(note, when);
    }

    const freq = this.midiToFreq(note);
    const vel = Math.max(0, Math.min(1, velocity));

    const osc1 = this.ctx.createOscillator();
    osc1.type = this.osc1Wave;
    osc1.frequency.value = freq;
    osc1.detune.value = this.osc1Detune;

    const osc1Gain = this.ctx.createGain();
    osc1Gain.gain.value = this.osc1Level;

    const osc2 = this.ctx.createOscillator();
    osc2.type = this.osc2Wave;
    osc2.frequency.value = freq;
    osc2.detune.value = this.osc2Detune;

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = this.osc2Level;

    const filter = this.ctx.createBiquadFilter();
    filter.type = this.filterType;
    filter.frequency.value = this.filterCutoff;
    filter.Q.value = this.filterResonance;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(vel, when + this.envAttack);
    gain.gain.linearRampToValueAtTime(vel * this.envSustain, when + this.envAttack + this.envDecay);

    osc1.connect(osc1Gain);
    osc2.connect(osc2Gain);
    osc1Gain.connect(filter);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(this.output);

    let lfo: OscillatorNode | undefined;
    let lfoGain: GainNode | undefined;

    if (this.lfoDepth > 0) {
      lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = this.lfoRate;

      lfoGain = this.ctx.createGain();

      if (this.lfoTarget === 'cutoff') {
        lfoGain.gain.value = this.lfoDepth * this.filterCutoff;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
      } else {
        lfoGain.gain.value = this.lfoDepth * 100;
        lfo.connect(lfoGain);
        lfoGain.connect(osc1.detune);
        const lfoGain2 = this.ctx.createGain();
        lfoGain2.gain.value = this.lfoDepth * 100;
        lfo.connect(lfoGain2);
        lfoGain2.connect(osc2.detune);
      }

      lfo.start(when);
    }

    osc1.start(when);
    osc2.start(when);

    this.activeNotes.set(note, { osc1, osc2, filter, gain, lfo, lfoGain });
  }

  noteOff(note: number, when: number): void {
    const active = this.activeNotes.get(note);
    if (!active) return;

    const { osc1, osc2, gain, lfo } = active;

    gain.gain.cancelScheduledValues(when);
    gain.gain.setValueAtTime(gain.gain.value, when);
    gain.gain.linearRampToValueAtTime(0, when + this.envRelease);

    const stopTime = when + this.envRelease + 0.05;
    osc1.stop(stopTime);
    osc2.stop(stopTime);
    if (lfo) {
      lfo.stop(stopTime);
    }

    this.activeNotes.delete(note);
  }
}
