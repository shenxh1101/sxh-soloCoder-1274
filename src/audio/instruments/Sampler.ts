import { AudioEngine } from '../AudioEngine';

interface ActiveNote {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

export class Sampler {
  private ctx: AudioContext;
  public readonly output: GainNode;
  private sampleMap: Map<number, AudioBuffer> = new Map();

  public envAttack: number = 0.01;
  public envDecay: number = 0.1;
  public envSustain: number = 0.8;
  public envRelease: number = 0.3;

  private activeNotes: Map<number, ActiveNote> = new Map();

  constructor() {
    this.ctx = AudioEngine.getInstance().ctx;
    this.output = this.ctx.createGain();
    this.output.gain.value = 0.8;
  }

  loadSample(audioBuffer: AudioBuffer, rootNote: number): void {
    this.sampleMap.set(rootNote, audioBuffer);
  }

  private findNearestRootNote(note: number): number | null {
    if (this.sampleMap.size === 0) return null;
    if (this.sampleMap.has(note)) return note;

    let nearest: number | null = null;
    let minDiff = Infinity;

    for (const rootNote of this.sampleMap.keys()) {
      const diff = Math.abs(rootNote - note);
      if (diff < minDiff) {
        minDiff = diff;
        nearest = rootNote;
      }
    }

    return nearest;
  }

  noteOn(note: number, velocity: number, when: number): void {
    if (this.activeNotes.has(note)) {
      this.noteOff(note, when);
    }

    const rootNote = this.findNearestRootNote(note);
    if (rootNote === null) return;

    const buffer = this.sampleMap.get(rootNote);
    if (!buffer) return;

    const semitones = note - rootNote;
    const playbackRate = Math.pow(2, semitones / 12);
    const vel = Math.max(0, Math.min(1, velocity));

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = playbackRate;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(vel, when + this.envAttack);
    gain.gain.linearRampToValueAtTime(vel * this.envSustain, when + this.envAttack + this.envDecay);

    source.connect(gain);
    gain.connect(this.output);
    source.start(when);

    this.activeNotes.set(note, { source, gain });
  }

  noteOff(note: number, when: number): void {
    const active = this.activeNotes.get(note);
    if (!active) return;

    const { source, gain } = active;

    gain.gain.cancelScheduledValues(when);
    gain.gain.setValueAtTime(gain.gain.value, when);
    gain.gain.linearRampToValueAtTime(0, when + this.envRelease);

    const stopTime = when + this.envRelease + 0.05;
    source.stop(stopTime);

    this.activeNotes.delete(note);
  }
}
